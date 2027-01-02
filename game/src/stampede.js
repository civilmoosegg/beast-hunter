// Runs a stampede, from placing five of yours to the ship being fixed, or not. The rules say what happens in each beat, and this asks the player for
// what goes in it and has it performed. What it is for: docs/stampede.md.
import { stampede as rules, kindOf } from './rules/index.js';
import { createRush } from './cues/stampede.js';
import { SPEEDS } from './core/settings.js';
import { createFingers } from './ui/fingers.js';
import { text } from './text/index.js';

const { STAMPEDE, range } = rules;

// herd: view/stampede.js. panel: the screen around the map, see ui/stampede.js. over: told how each one ended, with what it was started with
export function createStampede({ canvas, world, stage, herd, sound, settings, steps, panel, over, rand = Math.random }) {
  const { clock, visitor } = world, { board } = stage;
  // placing: { mine: id → place, hand }. visiting: { tool, target: what is being lifted, ready: a whole act that only has to be confirmed, then }
  let turn = 0, st = null, placing = null, visiting = null, active = false, met = false;      // met: the scene that says what it is about has been seen
  const pace = (k = 1) => { clock.speed = k * SPEEDS[settings.get('speed')]; }, beep = (name, power = 1) => sound.play(name, { power });
  const mended = leap => panel.mend(st.s ? st.s.repaired / STAMPEDE.repairs : 0, leap), refit = () => { if (st) world.camera.insets = panel.insets(); };
  const rush = createRush(world, herd, { brave: n => panel.brave(n), mended });
  const pointed = () => (board.hover >= 0 ? board.hover : board.cursor);
  let aim = null;      // the point of the ground the mouse is over, that may be outside of the map

  // --- placing, once and for all ---
  const at = hex => Object.keys(placing.mine).find(id => placing.mine[id] === hex) ?? null, waiting = () => st.squad.find(id => placing.mine[id] === undefined) ?? null;
  const place = () => new Promise(then => { placing = { mine: {}, hand: st.squad[0], then }; panel.team(st.squad, placing); refit(); look(); panel.say(text.STAMPEDE.place); });
  function put(id, hex) {
    const kind = kindOf(id); if (!world.get(id)) Object.assign(world.add({ key: id, kind, side: 0, hex }), { sign: kind, name: text.SHORT[kind] });
    world.put(world.get(id), hex); world.perform(world.get(id), 'arrive', { wait: false }); placing.mine[id] = hex; placing.hand = waiting(); panel.team(st.squad, placing); look();
  }
  function placed() { const { mine, then } = placing; placing = null; clean(); panel.team(null); then(mine); }

  // --- the player's turn, before they come. They never quite stop: they gather, and then they go very slowly ---
  const visit = () => new Promise(then => { visiting = { tool: null, target: null, ready: null, then }; panel.kit(st.s, visiting); look(); panel.say(text.STAMPEDE.tools); });
  // what pointing at a place would do with the tool in hand: a whole act, only what to lift, or nothing
  // at: the same place as a point of the ground. A column can be touched anywhere, also where they come from, outside of the map
  function means(hex, at = hex >= 0 ? world.spot(hex) : null) {
    const { s } = st, { tool, target } = visiting; if (!tool) return null;
    if (tool === 'taze') { const k = at ? herd.columnAt(at) : -1; return ahead().includes(k) ? { type: tool, target: k } : null; }
    if (hex < 0) return null;
    if (tool === 'bait') return rules.choices(s).find(a => a.type === tool && a.to === hex) ?? null;
    const i = s.solids.findIndex(o => o.left > 0 && o.pos === hex); if (i >= 0) return { lifts: i };
    return target === null ? null : rules.choices(s).find(a => a.type === tool && a.target === target && a.to === hex) ?? null;
  }
  // the columns that still have somewhere to run
  const ahead = () => { const { to } = rules.ends(st.s.lane); return [0, 1, 2].filter(k => st.s.fronts[k].at < to); };
  function decide(act) { const { then } = visiting; beep(act ? 'blip' : 'tap'); visiting = null; clean(); panel.kit(null); then(act); }
  // The first tap with a finger shows what it would do, and the second one does it. A mouse shows it on the way there
  function point(hex, at) {
    const act = means(hex, at); if (!act) return;
    if (act.lifts !== undefined) { Object.assign(visiting, { target: act.lifts, ready: null }); beep('blip'); } else if (same(act, shown()) || same(act, visiting.ready)) return decide(act); else { visiting.ready = act; beep('tap'); }
    panel.kit(st.s, visiting); look();
  }
  const shown = () => means(pointed(), aim ?? undefined);      // what the mouse or the arrow keys are already showing
  const same = (a, b) => !!b && a.type === b.type && a.target === b.target && a.to === b.to;

  function clean() { aim = null; world.ghost('try'); herd.aim = null; Object.assign(board, { aims: null, held: null, after: null, lift: null, selected: null, open: false, hover: -1, cursor: -1 }); }
  // what is shown on the map while it is the player's turn
  function look() {
    const hex = pointed();
    if (placing) {
      const { hand } = placing, trying = !!hand && rules.canStand(hex) && [null, hand].includes(at(hex)) && placing.mine[hand] !== hex;
      board.selected = hand; board.open = hex >= 0 && (trying || !!at(hex)); world.ghost('try', trying && { kind: kindOf(hand), hex, alpha: 0.7 });
    } else if (visiting) {
      const { s } = st, { tool, target, ready } = visiting, act = shown() ?? ready, lifting = tool === 'haul';
      herd.aim = { bait: tool === 'bait' ? act?.to ?? -1 : -1, column: tool === 'taze' ? act?.target ?? -1 : -1, leads: tool === 'taze' ? ahead() : null };
      board.after = lifting ? 'things' : null; board.held = lifting && target !== null ? s.solids[target].pos : null; board.open = !!shown();
      board.aims = !lifting ? null : target === null ? s.solids.filter(o => o.left > 0).map(o => o.pos) : rules.choices(s).filter(a => a.type === tool && a.target === target).map(a => a.to);
      board.lift = lifting && act?.to !== undefined ? { kind: s.solids[target].what, hex: act.to } : null;
    }
  }

  // how far each column may creep while the player thinks: never into anybody, or anything
  const room = ({ lane, fronts, mine, solids }) => fronts.map(({ at, held }, k) => (held ? 0 : Math.max(0, Math.min(1, ...[...mine, ...solids.filter(o => o.left > 0)].filter(o => rules.columnOf(lane, o.pos) === k).map(o => rules.along(lane, o.pos) - at).filter(far => far > 0).map(far => far - 0.9)))));
  async function round(ok) {
    const { s } = st, plan = rules.plan(s, rand), had = s.repaired;
    refit(); if (s.round === 1) steps.band('fight', { title: text.STAMPEDE.name, ms: 1300, hard: true, sound: 'drums' });
    const there = rush.gather(plan.lane, s.fronts); rush.waits(true); beep('arrive', 0.6);
    // everything the player does in the round, one tool after the other. After this it plays out
    while (rules.spare(s)) {
      herd.room = room(s); const act = await visit(); if (!ok()) return;
      if (!act) break;
      const e = rules.use(s, act); if (!rules.spare(s)) rush.waits(false);
      await rush.act(e); if (!ok()) return;
    }
    refit(); rush.waits(false); await there; if (!ok()) return;
    if (rules.spare(s)) { rush.spare(); mended(true); }
    while (!s.over && s.lane) { const events = rules.beat(s); if (events.length) await rush.beat(events); if (!ok()) return; }
    // how far the ship is, and how little is left. The last of them go by while yours get up and take heart
    [0.5, 0.75].forEach((k, i) => { const at = k * STAMPEDE.repairs; if (!s.over && had < at && s.repaired >= at) steps.band('mend', { on: text.STAMPEDE.ship, title: k * 100 + '%', sub: text.STAMPEDE.done[i], ms: i ? 1700 : 1400, sound: 'drums', hard: true }); });
    await Promise.all([rush.settle(), rush.pass()]);
  }

  async function start(o) {
    stop(); const me = turn, ok = () => me === turn; pace();
    st = { o, squad: o.squad.slice(0, STAMPEDE.field), s: null, met: false }; active = true; panel.show(true); panel.brave(STAMPEDE.bravery, { quiet: true }); stage.fit(); rush.start();
    visitor.come(); mended(); refit();
    if (!met) { await steps.mission(panel.hull); if (!ok()) return; met = true; }
    steps.band('place', { title: text.STEP.place, sub: text.STEP.tap, ms: 1500, sound: 'whoosh' });
    const mine = await place(); if (!ok()) return;
    refit(); st.s = rules.newStampede(st.squad, st.squad.map(id => mine[id])); await clock.wait(250); if (!ok()) return;
    while (!st.s.over) { await round(ok); if (!ok()) return; }
    const won = st.s.over === 'won'; beep(won ? 'won' : 'lost');
    if (won) { panel.mend(1); await clock.wait(700); if (!ok()) return; const dock = panel.dock(true); await rush.leave(dock && world.camera.toWorld(dock.x, dock.y)); } else await rush.flee();
    if (!ok()) return;
    over(o, st.s.over); panel.end(won);
  }
  function stop() { turn++; active = false; steps.skip(); placing = visiting = st = null; herd.clear(); world.clear(); clean(); clock.speed = 1; panel.show(false); }

  const run = {
    get active() { return active; }, get started() { return !!st?.s && !st.s.over; }, get state() { return st && { ...st, placing, visiting }; }, world, herd,
    start, leave() { met = false; stop(); }, again() { if (st) start(st.o); }, refit() { stage.fit(); refit(); },
    // for the fingers, as in a fight
    get yours() { return !!(placing || visiting); }, get held() { return placing?.hand ?? null; }, own: hex => (placing && hex >= 0 ? at(hex) : null),
    // the button: everybody is there, or go on, or do what the first tap showed
    begin() { if (visiting) decide(visiting.ready); else if (placing && !waiting()) { beep('tap'); placed(); } },
    pick(id) { if (!placing) return; placing.hand = id; beep('tap'); panel.team(st.squad, placing); look(); },
    tool(t) { if (!visiting || st.s.used[t]) return; Object.assign(visiting, { tool: visiting.tool === t ? null : t, target: null, ready: null }); beep('blip'); panel.kit(st.s, visiting); look(); },
    choose(hex, spot) {
      if (visiting) return point(hex, spot); if (hex < 0 || !placing) return;
      const here = at(hex); if (here && here !== placing.hand) return run.pick(here);
      if (!placing.hand) return panel.nudge();
      if (rules.canStand(hex)) return put(placing.hand, hex);
      const p = world.props.at(hex); if (p) p.jolt = 0.7;
    },
    hover(hex, spot = null) { if (!placing && !visiting) return false; if (hex >= 0 || spot) board.cursor = -1; aim = spot; if (hex !== board.hover || spot && visiting?.tool === 'taze') { board.hover = hex; look(); } return board.open; },
    // arrow keys walk a cursor over the map, as in a fight
    steer(key) {
      if (!placing && !visiting) return false;
      const { cols, rows, cells } = range; let p = board.cursor < 0 ? cells >> 1 : board.cursor, c = p % cols, r = Math.floor(p / cols);
      if (key === 'ArrowLeft') c--; else if (key === 'ArrowRight') c++; else if (key === 'ArrowUp') r--; else if (key === 'ArrowDown') r++; else if (key === 'Enter' || key === ' ') { run.choose(p); return true; } else return false;
      if (c >= 0 && c < cols && r >= 0 && r < rows) { board.cursor = r * cols + c; board.hover = -1; aim = null; look(); }
      return true;
    },
    // another language
    words() { if (!st) return; for (const a of world.side(0)) a.name = text.SHORT[a.kind]; panel.words(); if (placing) panel.team(st.squad, placing); if (visiting) panel.kit(st.s, visiting); },
    update(real) {
      fingers.update(); const dt = clock.tick(real); herd.update(dt); world.update(dt, real);
      if (active) panel.update(real);
      stage.draw();
    },
  };
  const fingers = createFingers({ canvas, stage, camera: world.camera, layout: () => world.layout, game: run, cards: globalThis.document?.getElementById('five') });
  canvas.onkeydown = e => { if (run.steer(e.key)) e.preventDefault(); };
  return run;
}
