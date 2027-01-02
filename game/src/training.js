// Runs the training: seven rounds with the dummy, from placing to how each one went. The rules play every round, and this has it performed one beat at a time,
// so the screen can say whose turn it is and what each one did with it. What the training is for: docs/modes.md.
import { TRAINING, DUMMY, SPAR, TUNE, KINDS, newTraining, tallied, reset, dealt, visited, spars, invite, doer, together, report, playRound, opening, canPlace, reach, aims, whole, shows, kindOf, mapOf, ROSTER } from './rules/index.js';
import { playback, settle } from './cues/index.js';
import { bring, sprout, surprise } from './cues/yard.js';
import { SPEEDS } from './core/settings.js';
import { createFingers } from './ui/fingers.js';
import { text } from './text/index.js';

const ALONE = 0.82;      // whoever plays alone is seen a little slower
const idOf = kind => ROSTER.find(b => b.kind === kind).id;
const orderly = ids => [...ids].sort((a, b) => KINDS[kindOf(a)].order - KINDS[kindOf(b)].order), kindIn = key => (key === SPAR ? 'sparring' : key === DUMMY ? 'dummy' : kindOf(key));

// panel: the screen around the map, see ui/training.js. light: what goes dark around whoever plays alone. records: every training that was finished. leave: back to the menu
export function createTraining({ canvas, world, stage, light, sound, settings, steps, panel, records, leave }) {
  const { clock, visitor } = world, { board } = stage, map = mapOf('yard'), home = map.wildStart[0];
  // st: { s: the fight, squad: the three that play, shown: who has already played alone, log: how each round went, met: whether the round has stopped before }
  let turn = 0, st = null, placing = null, visiting = null, watch = null, active = false;
  const beep = (name, power = 1) => sound.play(name, { power }), pace = (k = 1) => { clock.speed = k * SPEEDS[settings.get('speed')]; };
  const refit = () => { if (st) world.camera.insets = panel.insets(st.s.round); };

  // --- placing ---
  const at = hex => placing.mine.find(m => m.pos === hex), free = hex => hex >= 0 && canPlace(st.s, hex);
  // alone, a round goes as soon as yours is on the map. With more there is something to arrange, so there is a button
  const place = () => new Promise(then => {
    const { deal, need } = dealt(st.s, st.shown);
    placing = { deal, need, auto: need === 1, mine: [], hand: deal.length === 1 || need > 1 ? deal[0] : null, then }; panel.team(placing); look(); panel.say(text.TRAINS.place);
  });
  function look() {
    if (visiting) return aim();
    const p = placing, hex = board.hover >= 0 ? board.hover : board.cursor, id = p?.hand, trying = !!id && free(hex) && (at(hex)?.id ?? id) === id, pos = trying ? hex : p?.mine.find(m => m.id === id)?.pos;
    board.selected = id ?? null; board.open = trying || !!p && !!at(hex);
    board.outlook = id ? { from: pos, ...reach(st.s, id, p.mine, pos) } : null;
    world.ghost('try', trying && at(hex)?.id !== id && { kind: kindOf(id), hex, alpha: 0.7 });
  }
  function put(id, hex) {
    const kind = kindOf(id), { s } = st, p = placing;
    if (!world.get(id)) Object.assign(world.add({ key: id, kind, side: 0, hex }), { sign: kind, name: text.SHORT[kind], worked: s.worked[id] || 0, raging: !!s.raging[id] });
    p.mine = [...p.mine.filter(m => m.id !== id), { id, pos: hex }]; world.put(world.get(id), hex); world.perform(world.get(id), 'arrive', { wait: false });
    p.hand = p.mine.length < p.need ? p.deal.find(d => !p.mine.some(m => m.id === d)) ?? null : id;
    panel.team(p); look(); if (p.auto) placed();
  }
  function placed() { const { mine, then } = placing; placing = null; world.ghost('try'); Object.assign(board, { outlook: null, selected: null, open: false, hover: -1, cursor: -1 }); panel.team(null); then(mine); }

  // --- the round stops, and it is your turn in person ---
  const visit = s => new Promise(then => { visiting = { s, act: null, then }; panel.kit(visiting); aim(); panel.say(text.TRAINS.tools); });
  function aim() {
    const { s, act } = visiting, hex = board.hover >= 0 ? board.hover : board.cursor;
    board.aims = act ? aims(s, act).map(a => a.hex) : null; board.after = act ? { haul: 'things' }[act.type] ?? 'wild' : null; board.open = false;
    board.held = act?.target === undefined ? null : board.after === 'things' ? s.solids[act.target] : s.now.find(u => u.key === act.target).pos;
    board.lift = act?.type === 'haul' && act.target !== undefined && board.aims.includes(hex) ? { kind: map.what(act.target), hex } : null;
  }
  function point(hex) {
    const { s, act } = visiting; if (!act) return;
    const find = a => aims(s, a).find(x => x.hex === hex), hit = find(act) ?? find({ type: act.type }); if (!hit) return;
    if (whole(hit.act)) return decide(hit.act);
    visiting.act = hit.act; beep('blip'); panel.kit(visiting); aim();
  }
  function decide(act) { const { then } = visiting; beep(act ? 'blip' : 'tap'); visiting = null; Object.assign(board, { lift: null, aims: null, after: null, held: null, hover: -1, cursor: -1 }); panel.kit(null); then(act); }

  // --- a round, seen one beat at a time ---
  // events: all of them, or up to where it stops. had: the bravery of both sides before. Returns what they have after
  async function perform(events, ids, had, ok, { last }) {
    const solo = ids.length === 1, ties = together(events), all = [SPAR, ...ids, DUMMY], took = pool => TUNE.dummy.full - pool[1];
    for (const b of [...new Set(events.map(e => e.beat))].sort((p, q) => p - q)) {
      const now = events.filter(e => e.beat === b), slot = Math.min(b, TUNE.beats - 1), done = new Set(), trait = (e, key) => shows(kindIn(key), key, e);
      if (b < TUNE.beats) panel.beat(b);
      // what it did stays on its place in the order. Only once it has been seen, so nothing is told before
      const mark = e => {
        if (!e.key || done.has(e)) return; done.add(e);
        const t = trait(e, e.key), by = doer(e), tie = ties.get(e);
        if (b < TUNE.beats) panel.stamp(slot, e.key, e.key === DUMMY ? undefined : t, e.how);
        if (t && e.side === 0 && solo) panel.light(t);
        if (by && e.dmg && e.target === DUMMY) panel.hurt(slot, by, e.dmg);
        if (e.type === 'bellow' && e.heal) panel.gave(slot, e.key, e.heal);
        if (tie && !solo) { const both = tie.map(x => ({ ...x, kind: kindIn(x.id) })); panel.duo(both); panel.tie(slot, tie.filter(x => x.trait).map(x => x.id), both); }
        // getting out of the way, or holding: it is somebody else's turn, and it is one of its cards
        if (e.key === SPAR) for (const id of ids) {
          const own = trait(e, id); if (!own) continue;
          const both = [{ id: SPAR, kind: 'sparring', trait: e.type === 'charge' ? 'charge' : 'bite' }, { id, kind: kindOf(id), trait: own }];
          panel.because(slot, SPAR, both, 'to'); if (solo) panel.light(own); else panel.duo(both, 'to');
        }
      };
      // whoever acts is lit on its place. What does nothing to anybody is told as it begins, and a hit once it lands
      let lit = null, pool = [...had];
      watch = () => {
        const key = all.find(k => world.get(k)?.acts) ?? null;
        if (key !== lit) {
          if (lit) panel.acts(slot, lit, false);
          lit = key; if (!key) return;
          panel.acts(slot, key, true); const e = now.find(x => x.key === key && !['peck', 'counter'].includes(x.type));
          if (e && !e.dmg && (key !== SPAR || e.type === 'walk')) mark(e); else if (e && solo && e.side === 0) panel.light(trait(e, key));
        }
      };
      const hud = { beat() {}, broke() {}, might() {}, judge() {}, tell: mark, bravery(p) { pool = [Math.max(pool[0], p[0]), Math.min(pool[1], p[1])]; panel.took(took(pool)); panel.brave(pool[0]); } };
      await playback(world, hud, now, { pool: had, breaks: [0, 0], keeps: true }, { more: true }); if (!ok()) return had;
      watch(); watch = null; if (lit) panel.acts(slot, lit, false); now.forEach(mark);
      had = [...now.at(-1).pool]; panel.took(took(had)); panel.brave(had[0]);
      await clock.wait(solo ? 300 : 90); if (!ok()) return had; panel.dark();
    }
    if (last) settle(world);
    return had;
  }

  async function round(ok) {
    const { s, squad, shown } = st, n = s.round, { need } = dealt(s, shown), solo = need === 1, first = n === 1;
    reset(s); panel.round(n, tallied(s)); pace(); light.follow(null);
    for (const a of [...world.side(0), world.get(SPAR)]) if (a) { const f = a.foot(); world.fx.dust(f.x, f.y, { n: 4, power: 0.4 }); world.remove(a.key); }
    refit(); visitor.come();
    if (!world.get(DUMMY)) { await bring(world, home); if (!ok()) return; world.get(DUMMY).name = text.SHORT.dummy; } else Object.assign(world.get(DUMMY), { state: null, tazed: false });
    steps.band('place', { on: text.ROUND(n, TRAINING.rounds), title: text.STEP.place, sub: first ? text.STEP.tap : '', ms: first ? 1900 : 1200, sound: 'whoosh' });
    // with more than one, whoever spars is there from the start, so it counts when choosing where to put them
    if (!solo && dealt(s, shown).deal.some(spars)) sprout(world, invite(s));
    const mine = await place(); if (!ok()) return;
    if (solo) { shown.push(mine[0].id); if (spars(mine[0].id)) { await sprout(world, invite(s, mine.map(m => m.pos))); if (!ok()) return; } }
    const ids = orderly(mine.map(m => m.id)), was = tallied(s);
    visitor.go(); refit(); await clock.wait(320); if (!ok()) return;

    // when each of them is going to move: slowly the first time, and again the first one with two and with all of them
    await panel.order([...(s.wild[1] ? [SPAR] : []), ...ids, DUMMY].map(key => ({ key, kind: kindIn(key) })), { slow: first || need !== dealt({ ...s, round: n - 1 }, shown).need, ok }); if (!ok()) return;
    if (solo) { panel.cards(kindOf(ids[0])); light.follow(ids[0]); beep('whoosh', 0.4); refit(); }
    await clock.wait(first ? 900 : solo ? 600 : 200); if (!ok()) return;

    pace(solo ? ALONE : 1);
    let had = [...s.pool], act = null, seen = 0;
    if (visited(s)) {
      const { events, s: half } = opening(s, mine); seen = events.length;
      had = await perform(events, ids, had, ok, { last: !half.now }); if (!ok()) return; panel.alone();
      if (half.now) {
        panel.beat(TUNE.pause); pace(); visitor.come(true); beep('arrive');
        steps.band('turn', { title: text.STEP.turn, sub: st.met ? '' : text.STEP.pick, ms: st.met ? 1200 : 1800, sound: 'turn' }); st.met = true;
        act = await visit(half); if (!ok()) return;
        // there is nothing to find out about a dummy. But somebody lives in there
        if (act?.type === 'scan') { s.used.scan = true; act = null; await surprise(world); if (!ok()) return; } else if (!act) visitor.go();
      }
    }
    const events = playRound(s, mine, act ? { act } : {}), per = report(events, ids);
    if (events.length > seen) await perform(events.slice(seen), ids, had, ok, { last: true }); if (!ok()) return;
    panel.alone(); panel.beat(-1); light.follow(null); visitor.go(); await clock.wait(500); if (!ok()) return;
    clock.speed = 1; st.log.push(per);
    await panel.result(n, ids.map(id => ({ kind: kindOf(id), ...per[id] })), was, tallied(s), ok);
  }

  async function start(kinds) {
    stop(); const me = turn, ok = () => me === turn, squad = orderly(kinds.map(idOf));
    st = { s: newTraining(squad), squad, shown: [], log: [], met: false }; active = true; panel.show(true); stage.fit();
    while (!st.s.over) { await round(ok); if (!ok()) return; }
    const sum = (id, f) => st.log.reduce((n, per) => n + (per[id] ? f(per[id]) : 0), 0), end = tallied(st.s);
    await panel.over(squad.map(id => ({ kind: kindOf(id), took: sum(id, p => p.hits.reduce((a, b) => a + b, 0)), won: sum(id, p => p.won) })), end, ok); if (!ok()) return;
    const run = records.add(end.total, squad.map(kindOf), !!settings.get('all')); panel.scores(records.top, run, { again: () => start(kinds), leave });
  }
  function stop() {
    turn++; active = false; steps.skip(); placing = visiting = watch = st = null; world.clear(); light.clear(); clock.speed = 1; panel.show(false);
    Object.assign(board, { aims: null, held: null, after: null, lift: null, outlook: null, selected: null, open: false, hover: -1, cursor: -1 });
  }

  const training = {
    get active() { return active; }, get started() { return !!st && !st.s.over && (st.log.length > 0 || st.shown.length > 0); }, get state() { return st && { ...st, placing, visiting }; }, world,
    // mine: the kinds that can play. With just enough of them there is nothing to choose
    enter(mine) {
      stop(); active = true; stage.fit(); const { brings } = TRAINING, last = records.last?.kinds.filter(k => mine.includes(k)) ?? [];
      if (mine.length <= brings) start(mine); else panel.choose(mine, last.length === brings ? last : mine.slice(0, brings), start);
    },
    // for the fingers, as in a fight
    get yours() { return !!(placing || visiting); }, get held() { return placing?.hand ?? null; }, own: hex => (placing ? at(hex)?.id ?? null : null),
    leave: stop, refit() { stage.fit(); refit(); },
    // the button: with everybody placed the round begins, and when it has stopped it goes on
    begin() { if (panel.press()) return; if (visiting) decide(null); else if (placing && !placing.auto && placing.mine.length === placing.need) { beep('tap'); placed(); } },
    pick(id) { if (!placing) return; placing.hand = id; beep('tap'); panel.team(placing); look(); },
    tool(t) { if (!visiting) return; visiting.act = visiting.act?.type === t ? null : { type: t }; beep('blip'); panel.kit(visiting); aim(); },
    choose(hex) {
      if (hex < 0) return; if (visiting) return point(hex); if (!placing) return;
      const here = at(hex); if (here) return training.pick(here.id);
      if (!placing.hand) return panel.nudge();
      if (free(hex)) return put(placing.hand, hex);
      const p = world.props.at(hex); if (p) p.jolt = 0.7;
    },
    hover(hex) {
      if (!placing && !visiting) return false;
      if (hex >= 0) board.cursor = -1; if (hex !== board.hover) { board.hover = hex; look(); }
      return hex >= 0 && (board.open || !!board.aims?.includes(hex));
    },
    // arrow keys walk a cursor over the map, as in a fight
    steer(key) {
      if (!placing && !visiting) return false;
      const { cols, rows } = map; let p = board.cursor < 0 ? home - 2 : board.cursor, c = p % cols, r = Math.floor(p / cols);
      if (key === 'ArrowLeft') c--; else if (key === 'ArrowRight') c++; else if (key === 'ArrowUp') r--; else if (key === 'ArrowDown') r++; else if (key === 'Enter' || key === ' ') { training.choose(p); return true; } else return false;
      if (c >= 0 && c < cols && r >= 0 && r < rows) { board.cursor = r * cols + c; board.hover = -1; look(); }
      return true;
    },
    // another language
    words() { if (!st) return; for (const a of world.actors.values()) if (a.name) a.name = text.SHORT[a.kind]; panel.words(); if (placing) panel.team(placing); if (visiting) panel.kit(visiting); },
    update(real) { fingers.update(); const dt = clock.tick(real); world.update(dt, real); light.update(real); watch?.(); stage.draw(); },
  };
  const fingers = createFingers({ canvas, stage, camera: world.camera, layout: () => world.layout, game: training, cards: globalThis.document?.getElementById('team') });
  canvas.onkeydown = e => { if (training.steer(e.key)) e.preventDefault(); };
  return training;
}
