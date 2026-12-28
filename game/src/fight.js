// Runs a fight: takes the player's choices, asks the rules for a round, and has it performed.
// This is the only place where the rules, the stage and the screen meet.
import { newFight, playRound, canPlace, resting, threatened, kindOf, mapOf, AREAS } from './rules/index.js';
import { playback } from './cues/index.js';
import { SPEEDS } from './core/settings.js';
import { short, letter } from './ui/text.js';

const TOLD = new Set(['charge', 'dive', 'nip', 'bellow', 'horn', 'taunt', 'recover']);   // worth a line in the recap

export function createFight({ world, stage, sound, settings, area = 'plains' }) {
  const map = mapOf(area), cells = [...Array(map.cells).keys()], { board } = stage;
  let hud, st = null, busy = false, turn = 0;

  const open = (p, i) => canPlace(st.fight, p) && st.mine.every((m, j) => j === i || m.pos !== p);
  const planning = () => st && !busy && !st.fight.over;

  function label() {
    st.fight.wild.forEach((w, i) => { world.get(w.key).label = st.fight.over && !busy ? short(w.kind) : st.guess[i] ? st.guess[i] + '?' : letter(w.key); });
  }
  // Swaps out tired beasts and moves anyone standing where they no longer can.
  function tidy() {
    st.mine.forEach((m, i) => {
      if (resting(st.fight, m.id)) { const id = st.squad.find(x => !resting(st.fight, x) && !st.mine.some(y => y.id === x)); swap(i, id); }
      if (!open(m.pos, i)) { m.pos = cells.filter(p => open(p, i)).sort((a, b) => map.dist(a, m.pos) - map.dist(b, m.pos))[0]; arrive(m); }
    });
  }
  function arrive(m) { const a = world.get(m.id); world.put(a, m.pos); world.perform(a, 'arrive', { wait: false }); }
  function enter(m) { world.add({ key: m.id, kind: kindOf(m.id), side: 0, hex: m.pos, label: short(kindOf(m.id)) }); arrive(m); }
  function swap(i, id) { world.remove(st.mine[i].id); st.mine[i].id = id; enter(st.mine[i]); }

  // Shows the board the player plans on.
  function plan() {
    tidy(); label();
    world.clock.speed = 1;
    for (const a of world.actors.values()) if (a.rig.rest.flap !== undefined) { a.air = true; a.missing = 1 - st.fight.pool[1 - a.side] / 20; }
    hud.round(st.fight.round); hud.bravery(st.fight.pool, st.fight.breaks); hud.plan(st);
    hud.message(st.fight.round === 1 ? 'Place your two beasts, then pick a plan. Orange hexes are in the path of a possible charge.' : '');
    refresh();
  }
  function refresh() {
    const on = planning();
    board.danger = on ? threatened(st.fight) : null;
    board.open = on ? new Set(cells.filter(p => open(p, st.selected))) : null;
    board.selected = on ? st.mine[st.selected].id : null;
    if (!on) board.cursor = board.hover = -1;
    world.camera.insets = hud.insets(busy);
  }

  async function go(name) {
    if (!planning()) return;
    const me = ++turn;
    sound.play('plan'); busy = true;
    const before = { pool: [...st.fight.pool], breaks: [...st.fight.breaks] };
    const events = playRound(st.fight, st.mine.map(m => ({ ...m })), name);
    st.last = events.filter(e => TOLD.has(e.type));
    st.mine = st.fight.mine.map(m => ({ ...m }));
    world.clock.speed = SPEEDS[settings.get('speed')];
    hud.hidePlan(); hud.message(''); refresh();
    await world.clock.wait(520);
    await playback(world, hud, events, before);
    await world.clock.wait(250);
    if (me !== turn) return;
    busy = false;
    if (st.fight.over) finish(); else plan();
  }
  function finish() {
    world.clock.speed = 1; label(); refresh(); hud.message('');
    sound.play(st.fight.over === 'won' ? 'won' : 'lost', { power: 0.8 });
    hud.end(st);
  }

  const fight = {
    set hud(h) { hud = h; },
    get state() { return st; },
    start({ herd, squad }) {
      turn++; busy = false; world.clear();
      const kinds = AREAS[area].wild, any = () => kinds[Math.floor(Math.random() * kinds.length)];
      const wild = herd ? (Math.random() < 0.5 ? herd : [...herd].reverse()) : [any(), any()];
      st = { chosen: { herd, squad }, squad, fight: newFight(wild, squad, { area }), mine: map.myStart.map((pos, i) => ({ id: squad[i], pos })), selected: 0, guess: ['', ''], last: [] };
      st.fight.wild.forEach(w => world.add({ key: w.key, kind: w.kind, side: 1, hex: w.pos }));
      hud.show(true); hud.hideEnd();
      st.mine.forEach(enter);
      plan();
    },
    again() { fight.start(st.chosen); },
    leave() { turn++; busy = false; st = null; world.clear(); board.danger = board.open = board.selected = null; hud.show(false); },
    plan: go,
    pick(id) {
      if (!planning()) return;
      const i = st.mine.findIndex(m => m.id === id);
      if (i >= 0) { st.selected = i; sound.play('tap'); } else if (!resting(st.fight, id)) swap(st.selected, id);
      hud.plan(st); refresh();
    },
    guess(i) { const g = ['', ...AREAS[area].wild]; st.guess[i] = g[(g.indexOf(st.guess[i]) + 1) % g.length]; sound.play('tap'); label(); hud.plan(st); refresh(); },
    // a hex was clicked, or chosen with the keyboard
    choose(hex) {
      if (!planning() || hex < 0) return;
      const i = st.mine.findIndex(m => m.pos === hex);
      if (i >= 0) { if (i !== st.selected) { st.selected = i; sound.play('tap'); hud.plan(st); } } else if (open(hex, st.selected)) { const m = st.mine[st.selected]; m.pos = hex; arrive(m); } else return;
      refresh();
    },
    hover(hex) { board.hover = planning() ? hex : -1; return planning() && (board.open.has(hex) || st.mine.some(m => m.pos === hex)); },
    // arrow keys walk a cursor over the map
    steer(key) {
      if (!planning()) return false;
      const { cols, rows } = map; let p = board.cursor < 0 ? st.mine[st.selected].pos : board.cursor, c = p % cols, r = Math.floor(p / cols);
      if (key === 'ArrowLeft') c--; else if (key === 'ArrowRight') c++; else if (key === 'ArrowUp') r--; else if (key === 'ArrowDown') r++; else if (key === 'Enter' || key === ' ') { fight.choose(p); return true; } else return false;
      if (c >= 0 && c < cols && r >= 0 && r < rows) board.cursor = r * cols + c;
      return true;
    },
    refit() { if (st) world.camera.insets = hud.insets(busy); },
    words() { if (st && planning()) hud.plan(st); },
  };
  return fight;
}
