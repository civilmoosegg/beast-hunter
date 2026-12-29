// Runs a fight: takes the player's choices, asks the rules for a round, and has it performed.
// This is the only place where the rules, the stage and the screen meet.
import { newFight, playRound, canPlace, resting, threatened, reach, kindOf, mapOf, fairHerd, AREAS, KINDS, TUNE } from './rules/index.js';
import { playback, lineUp } from './cues/index.js';
import { SPEEDS } from './core/settings.js';
import { text, letter } from './text/index.js';

const TOLD = new Set(['charge', 'dive', 'drop', 'taunt', 'strike', 'nip', 'peck', 'bellow', 'horn', 'chatter', 'recover']);   // worth a line in the recap

export function createFight({ world, stage, sound, settings, area = 'plains' }) {
  const map = mapOf(area), { board } = stage;
  let hud, st = null, busy = false, turn = 0;

  const planning = () => st && !busy && !st.fight.over;
  const placed = id => st.mine.find(m => m.id === id);
  const ready = () => st.mine.length === TUNE.field;

  function label() {
    st.fight.wild.forEach((w, i) => { world.get(w.key).label = st.fight.over && !busy ? text.SHORT[w.kind] : st.guess[i] ? text.GUESS(st.guess[i]) : letter(w.key); });
    world.side(0).forEach(a => { a.label = text.SHORT[a.kind]; });
  }
  const shuffle = list => { const l = [...list]; return list.map(() => l.splice(Math.floor(Math.random() * l.length), 1)[0]); };
  function anyHerd() {
    const kinds = AREAS[area].wild; let h;
    do h = Array.from({ length: map.wildStart.length }, () => kinds[Math.floor(Math.random() * kinds.length)]); while (!fairHerd(h, area));
    return h;
  }

  // --- placing: every round starts with none of your beasts on the map ---
  // What choosing a hex would do right now: { id } puts that beast there, `instead` takes that one's place,
  // `select` only selects it, and `why` says why nothing would happen. The pointer shows it before it is done.
  function intent(hex) {
    const here = st.mine.find(m => m.pos === hex), me = st.selected, on = !!placed(me);
    if (here) return me && !on ? { id: me, instead: here.id } : { id: here.id, select: true };
    const last = st.before.find(g => g.pos === hex && !placed(g.id)), tired = last && resting(st.fight, last.id), back = last && !tired && !ready() && (!me || on);
    if (!back && !me) return { why: tired ? 'resting' : 'pick' };
    if (!canPlace(st.fight, hex)) return { why: map.solid(hex) ? 'solid' : 'near' };
    if (back) return { id: last.id };
    return !on && ready() ? { why: 'full' } : { id: me };
  }
  const after = (o, hex) => [...st.mine.filter(m => m.id !== o.id && m.id !== o.instead), { id: o.id, pos: hex }];
  function put(o, hex) {
    if (o.instead) world.remove(o.instead);
    if (!placed(o.id)) world.add({ key: o.id, kind: kindOf(o.id), side: 0, hex, label: text.SHORT[kindOf(o.id)] }).worked = st.fight.worked[o.id] || 0;
    st.mine = after(o, hex); st.selected = o.id;
    const a = world.get(o.id);
    world.put(a, hex); world.perform(a, 'arrive', { wait: false });
  }
  function take(id) { world.remove(id); st.mine = st.mine.filter(m => m.id !== id); }

  // Shows the board the player plans on.
  function plan() {
    world.side(0).forEach(a => { const f = a.foot(); world.fx.dust(f.x, f.y, { n: 4, power: 0.4 }); world.remove(a.key); });
    st.mine = []; st.selected = null;
    label();
    world.clock.speed = 1;
    for (const a of world.actors.values()) { a.air = !!(KINDS[a.kind].flies || KINDS[a.kind].hovers); a.missing = 1 - st.fight.pool[1 - a.side] / TUNE.max[1 - a.side]; a.worked = st.fight.worked[a.key] || 0; }
    hud.round(st.fight.round); hud.bravery(st.fight.pool, st.fight.breaks); hud.might(st.fight.roar);
    refresh();
  }
  // why: the player just tried something that isn't possible
  function refresh(why) {
    const on = planning();
    if (on) { hud.plan(st); hud.hint(st.selected && !placed(st.selected) ? kindOf(st.selected) : null); hud.message(why ? text.WHY[why] : st.selected ? text.PLACE[kindOf(st.selected)] : st.before.some(b => !placed(b.id) && !resting(st.fight, b.id) && canPlace(st.fight, b.pos)) ? text.GOAL.again : text.GOAL.place); }
    else board.cursor = board.hover = -1;
    board.danger = on ? threatened(st.fight) : null;
    board.selected = on ? st.selected : null;
    look();
    world.camera.insets = hud.insets();
  }
  // Nothing happens there, and whatever is in the way shows it.
  function refuse(why, hex) {
    if (why === 'solid') world.props.at(hex).jolt = 0.7;
    if (why === 'near') board.no = { hexes: [...new Set(st.fight.wild.flatMap(w => [w.pos, ...map.next[w.pos]]))].filter(p => p >= 0 && !map.solid(p)), at: performance.now() };
    if (why === 'full') st.mine.forEach(m => world.perform(world.get(m.id), 'arrive', { wait: false }));
    if (why === 'pick') hud.nudge();
    if (why === 'resting') hud.nudge(st.before.find(g => g.pos === hex).id);
  }
  // What the beast in hand reaches from the hex under the pointer, or from where it stands.
  function look() {
    const on = planning(), hex = board.hover >= 0 ? board.hover : board.cursor, o = on && hex >= 0 ? intent(hex) : {}, trying = o.id && !o.select;
    const id = on ? o.id ?? st.selected : null, mine = trying ? after(o, hex) : st?.mine, from = id ? mine.find(m => m.id === id)?.pos : undefined;
    board.open = !!o.id;
    board.outlook = id ? { from, ...reach(st.fight, id, mine, from) } : null;
    // see-through beasts: where each one was placed last round, and where the one in hand would go
    const busyAt = p => trying && p === hex || st.mine.some(m => m.pos === p);
    st?.squad.forEach(k => {
      const g = on && !placed(k) && st.before.find(b => b.id === k), tired = g && resting(st.fight, k);
      world.ghost(k, g && !busyAt(g.pos) && { kind: kindOf(k), hex: g.pos, alpha: tired || !canPlace(st.fight, g.pos) ? 0.22 : 0.42, label: tired ? text.LEFT(0) : text.SHORT[kindOf(k)] });     // fainter when it can't go back
    });
    world.ghost('try', trying && placed(o.id)?.pos !== hex && { kind: kindOf(o.id), hex, alpha: 0.7 });
  }

  async function begin() {
    if (!planning() || !ready()) return;
    const me = ++turn;
    sound.play('plan'); busy = true;
    const before = { pool: [...st.fight.pool], breaks: [...st.fight.breaks] };
    st.before = st.mine.map(m => ({ ...m }));
    const events = playRound(st.fight, st.mine.map(m => ({ ...m })));
    st.last = events.filter(e => TOLD.has(e.type));
    world.clock.speed = SPEEDS[settings.get('speed')];
    hud.hidePlan(); hud.message(''); refresh();
    lineUp(world);
    await world.clock.wait(1000);      // enough to read three numbers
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
      const wild = herd ? shuffle(herd) : anyHerd();
      // mine: where the player has placed beasts this round. before: where they were placed last round
      st = { chosen: { herd, squad }, squad, fight: newFight(wild, squad, { area }), mine: [], before: [], selected: null, guess: wild.map(() => ''), last: [] };
      st.fight.wild.forEach(w => world.add({ key: w.key, kind: w.kind, side: 1, hex: w.pos }));
      hud.show(true); hud.hideEnd();
      plan();
    },
    again() { fight.start(st.chosen); },
    leave() { turn++; busy = false; st = null; world.clear(); board.danger = board.outlook = board.selected = null; hud.show(false); },
    begin,
    // a card was tapped: takes that beast in hand, or puts it back if it already was
    pick(id) {
      if (!planning() || resting(st.fight, id)) return;
      if (st.selected !== id) st.selected = id; else if (placed(id)) take(id); else st.selected = null;
      sound.play('tap'); refresh();
    },
    guess(i) { const g = ['', ...AREAS[area].wild]; st.guess[i] = g[(g.indexOf(st.guess[i]) + 1) % g.length]; sound.play('tap'); label(); refresh(); },
    // a hex was clicked, or chosen with the keyboard
    choose(hex) {
      if (!planning() || hex < 0) return;
      const o = intent(hex);
      if (o.select) { if (o.id !== st.selected) sound.play('tap'); st.selected = o.id; } else if (o.id) put(o, hex);
      refresh(o.why);
      if (o.why) refuse(o.why, hex);
    },
    hover(hex) {
      const p = planning() ? hex : -1;
      if (p >= 0) board.cursor = -1;
      if (p !== board.hover) { board.hover = p; if (st) look(); }
      return p >= 0 && board.open;
    },
    // arrow keys walk a cursor over the map
    steer(key) {
      if (!planning()) return false;
      const { cols, rows } = map; let p = board.cursor < 0 ? placed(st.selected)?.pos ?? Math.floor(rows / 2) * cols + 2 : board.cursor, c = p % cols, r = Math.floor(p / cols);
      if (key === 'ArrowLeft') c--; else if (key === 'ArrowRight') c++; else if (key === 'ArrowUp') r--; else if (key === 'ArrowDown') r++; else if (key === 'Enter' || key === ' ') { fight.choose(p); return true; } else return false;
      if (c >= 0 && c < cols && r >= 0 && r < rows) { board.cursor = r * cols + c; board.hover = -1; look(); }
      return true;
    },
    refit() { if (st) world.camera.insets = hud.insets(); },
    // the words changed: another language, or they were switched on or off
    words() {
      if (!st) return;
      label();
      if (busy) return;       // the bars say it again when the round ends
      hud.round(st.fight.round); hud.bravery(st.fight.pool, st.fight.breaks); hud.might(st.fight.roar);
      if (st.fight.over) hud.end(st); else refresh();
    },
  };
  return fight;
}
