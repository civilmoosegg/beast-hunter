// Runs a fight: takes the player's choices, asks the rules for a round, and has it performed.
// This is the only place where the rules, the stage and the screen meet.
import { newFight, deals, told, playRound, opening, aims, says, whole, canPlace, resting, strolls, lanes, reach, kindOf, mapOf, strew, anyBattle, lanesOn, mayBe, learned, might, most, guarded, breaksIn, AREAS, KINDS, LEVELS, TUNE } from './rules/index.js';
import { playback, crumble, gather, escape, rejoice } from './cues/index.js';
import { SPEEDS } from './core/settings.js';
import { HARD } from './core/road.js';
import { screen } from './core/screen.js';
import { text, letter, seat } from './text/index.js';

const TOLD = new Set(['charge', 'dive', 'drop', 'taunt', 'strike', 'nip', 'peck', 'counter', 'bellow', 'horn', 'chatter', 'enrage', 'scan', 'taze', 'pull', 'haul', 'cheer']);   // worth a line in the recap

// over: told how each fight ended, with what it was started with
export function createFight({ world, stage, sound, settings, steps, over }) {
  const { board } = stage;
  let area = 'plains', map = mapOf(area);      // of the fight there is
  let hud, st = null, busy = false, turn = 0, grazing = 0;

  const planning = () => st && !busy && !st.fight.over;
  // While a round is stopped st.visit is { s: the fight as it is now, act: what is decided so far, like { type } or { type, target }, or null, done: goes on with what was decided }.
  // The names belong to it then, because the beats before have already been played with the old ones.
  const visiting = () => st?.visit, now = () => visiting()?.s ?? st.fight;
  const placed = id => st.mine.find(m => m.id === id);
  const ready = () => st.mine.length === TUNE.field;

  function label() {
    const { wild, names, known } = now(), end = st.fight.over && !busy;
    for (const w of wild) { const a = world.get(w.key), as = names[w.key], certain = known[w.key] || end; if (!a) continue; if (certain) a.reveal(text.SHORT[w.kind]); else Object.assign(a, { sign: as ?? letter(w.key), guess: !!as, name: as ? text.GUESS(as) : text.UI.which }); a.sure = certain && !end; a.shift = told(now(), w.key); }
    world.side(0).forEach(a => { a.sign = a.kind; a.name = text.SHORT[a.kind]; });
  }
  const any = l => l[Math.floor(Math.random() * l.length)];
  const bars = s => { hud.round(s.round, s.limit); hud.needs(breaksIn(s.area)); hud.most(most(s.area)); hud.bravery(s.pool, s.breaks); hud.safe(guarded(s)); world.guard(guarded(s), { still: true }); hud.might(might(s), learned(s)); };
  const shuffle = list => { const l = [...list]; return list.map(() => l.splice(Math.floor(Math.random() * l.length), 1)[0]); };

  // --- placing: every round starts with none of your beasts on the map ---
  // What choosing a hex would do right now: { id } puts that beast there, `instead` takes that one's place,
  // `select` only selects it, `name` is a wild one that gets the next name, and `why` says why nothing would happen. The pointer shows it before it is done.
  function intent(hex) {
    const here = st.mine.find(m => m.pos === hex), me = st.selected, on = !!placed(me), wild = st.fight.wild.findIndex(w => w.pos === hex);
    if (wild >= 0) return { name: wild };
    if (here) return me && !on ? { id: me, instead: here.id } : { id: here.id, select: true };
    const last = st.before.find(g => g.pos === hex && !placed(g.id)), tired = last && resting(st.fight, last.id), back = last && !tired && !ready() && (!me || on);
    if (!back && !me) return { why: tired ? 'resting' : 'pick' };
    if (!canPlace(st.fight, hex)) return { why: 'solid' };
    if (back) return { id: last.id };
    return !on && ready() ? { why: 'full' } : { id: me };
  }
  const after = (o, hex) => [...st.mine.filter(m => m.id !== o.id && m.id !== o.instead), { id: o.id, pos: hex }];
  function put(o, hex) {
    if (o.instead) world.remove(o.instead);
    if (!placed(o.id)) Object.assign(world.add({ key: o.id, kind: kindOf(o.id), side: 0, hex }), { sign: kindOf(o.id), name: text.SHORT[kindOf(o.id)], worked: st.fight.worked[o.id] || 0, raging: !!st.fight.raging[o.id], span: st.fight.span[o.id] || 0 });
    st.mine = after(o, hex); st.selected = o.id;
    const a = world.get(o.id);
    world.put(a, hex); world.perform(a, 'arrive', { wait: false });
  }
  function take(id) { world.remove(id); st.mine = st.mine.filter(m => m.id !== id); }

  // Shows the board the player plans on.
  function plan() {
    world.side(0).forEach(a => { const f = a.foot(); world.fx.dust(f.x, f.y, { n: 4, power: 0.4 }); world.remove(a.key); });
    st.mine = []; st.selected = null; st.walks = new Map();
    const joined = st.fight.wild.filter(w => !world.get(w.key)); joined.forEach(joins);
    label();
    world.clock.speed = 1;
    for (const a of [...world.side(0), ...world.side(1)]) { a.air = !!(KINDS[a.kind].flies || KINDS[a.kind].hovers); a.missing = 1 - st.fight.pool[1 - a.side] / most(area)[1 - a.side]; a.worked = st.fight.worked[a.key] || 0; a.raging = !!st.fight.raging[a.key]; a.span = st.fight.span[a.key] || 0; }
    bars(st.fight);
    world.visitor.come(); if (st.fight.round === 1) sound.play('arrive');
    // what took root in the last round is gone, and others wait at the edge
    world.brambles.seen().forEach(o => { if (o.rooted) crumble(world, o.i); });
    strew(st.fight, Math.random); world.brambles.set(st.fight.brambles);
    // and so does a herd that is nobody's, where its lane begins
    const { lane } = st.fight; if (lane) st.walks.set('herd', gather(world, world.herd, lane, Array(3).fill(lanesOn(map).mouth(lane))));
    refresh(); graze();
    if (joined.length) hud.message(text.JOINS);
    const all = learned(st.fight); if (all.length > st.tricks) { st.tricks = all.length; rehearse(all.at(-1)); }
    announce();
  }
  // The goal when the fight begins, and the name of the step in every round. What to do goes under it only the first time.
  async function announce() {
    const me = turn, first = st.fight.round === 1;
    if (first) { await steps.goal(area); if (me !== turn) return; }
    steps.band('place', { on: text.ROUND(st.fight.round, st.fight.limit), title: text.STEP.place, sub: first ? text.STEP.tap : '', ms: first ? 1900 : 1200, sound: 'whoosh' });
  }
  // Another one comes in from outside the map.
  function joins(w) {
    const a = world.add({ key: w.key, kind: w.kind, side: 1, hex: w.pos }); a.x += 330; a.px = a.x;
    st.walks.set(w.key, world.travel(a, [world.spot(w.pos)], 2100, { by: 'both' }).then(() => { st?.walks.delete(w.key); world.perform(a, 'arrive', { wait: false }); }));
  }
  // What all of them have just learned, shown by all of them at once before they ever use it.
  const REHEARSAL = { stampede: ['windup', 'charge'], brace: ['brace', 'braces'] };
  async function rehearse(trick) {
    const me = turn, [clip, word] = REHEARSAL[trick];
    await world.clock.wait(450); if (me !== turn) return;
    for (const a of world.side(1)) { if (trick === 'brace') a.state = 'brace'; world.perform(a, clip, { wait: false }); world.say(a, text.SAY[word]); }
    await world.clock.wait(1100); if (me !== turn) return;
    for (const a of world.side(1)) if (a.state === 'brace') a.state = null;
  }
  // The herd wanders while the player places, all of them at the same pace whatever they are, so when to start is a choice too.
  async function graze() {
    const me = ++grazing, home = Object.fromEntries(st.fight.wild.map(w => [w.key, w.pos]));
    for (;;) {
      await world.clock.wait(700 + Math.random() * 900);
      if (me !== grazing || !planning()) return;
      const steps = strolls(st.fight, st.mine, home).filter(o => !st.walks.has(o.key)), key = any([...new Set(steps.map(o => o.key))]), step = any(steps.filter(o => o.key === key)), walks = st.walks;
      if (!step) continue;
      st.fight.wild.find(w => w.key === key).pos = world.get(key).hex = step.to;
      walks.set(key, world.travel(world.get(key), [world.spot(step.to)], 1500, { by: 'line' }).then(() => { walks.delete(key); if (me === grazing && planning()) look(); }));
      look();        // not refresh(): the cards don't change, and a finger may be on one
    }
  }
  // why: the player just tried something that isn't possible
  function refresh(why) {
    const on = planning(), v = visiting();
    if (v) { hud.visit(v.s, v.act?.type); ask(v); hud.message(v.act ? text.USE[v.act.type] : text.VISIT); board.cursor = board.hover = -1; }
    else if (on) { hud.plan(st); hud.hint(st.selected && !placed(st.selected) ? kindOf(st.selected) : null); hud.message(why ? text.WHY[why] : st.selected ? text.PLACE[kindOf(st.selected)] : st.before.some(b => !placed(b.id) && !resting(st.fight, b.id) && canPlace(st.fight, b.pos)) ? text.GOAL.again : text.GOAL.place); }
    else board.cursor = board.hover = -1;
    board.aims = v?.act ? aims(v.s, v.act).map(a => a.hex) : null;
    board.after = v?.act ? { haul: 'things', pull: 'mine' }[v.act.type] ?? 'wild' : null;
    board.held = v?.act?.target === undefined ? null : board.after !== 'things' ? v.s.now.find(u => u.key === v.act.target).pos : v.s.solids[v.act.target];
    board.selected = on ? st.selected : null;
    look();
    world.camera.insets = hud.insets();
  }
  // Someone has been chosen to be investigated: what is it?
  function ask({ s, act }) {
    const kinds = act ? says(s, act).map(a => a.as) : [];
    if (kinds.length) { hud.bet.open(act.target, kinds, s.names[act.target]); st.bet = act.target; follow(); } else hud.bet.close();
  }
  // The pictures stay beside it, wherever the camera goes.
  function follow() {
    const a = st && hud.bet.opened && world.get(st.bet); if (!a) return;
    const f = a.foot(), { camera } = world, low = camera.toScreen(f.x, f.y), { top, bottom } = camera.view;
    hud.bet.place({ x: low.x, top: camera.toScreen(f.x, f.y - a.rig.tall).y, bottom: low.y + 34 * camera.scale, half: 78 * camera.scale }, { top: top + 4, bottom: screen.h - bottom - 4 });
  }
  // Nothing happens there, and whatever is in the way shows it.
  function refuse(why, hex) {
    if (why === 'solid') world.props.at(hex).jolt = 0.7;
    if (why === 'full') st.mine.forEach(m => world.perform(world.get(m.id), 'arrive', { wait: false }));
    if (why === 'pick') hud.nudge();
    if (why === 'resting') hud.nudge(st.before.find(g => g.pos === hex).id);
  }
  // What the beast in hand reaches from the hex under the pointer, or from where it stands.
  function look() {
    if (visiting()) {
      const { act, s } = visiting(), hex = board.hover >= 0 ? board.hover : board.cursor, aimed = hex >= 0 && board.aims?.includes(hex);
      board.open = hex >= 0 && !aimed && wildAt(hex) >= 0 && !act;
      // where what it holds would go
      const mine = aimed && act.type === 'pull' && act.target;
      world.ghost('try', mine && { kind: kindOf(mine), hex, alpha: 0.7 });
      board.lift = aimed && act.type === 'haul' && act.target !== undefined ? { kind: map.what(act.target), hex } : null;
      return;
    }
    const on = planning(), hex = board.hover >= 0 ? board.hover : board.cursor, o = on && hex >= 0 ? intent(hex) : {}, trying = o.id && !o.select;
    const id = on ? o.id ?? st.selected : null, mine = trying ? after(o, hex) : st?.mine, from = id ? mine.find(m => m.id === id)?.pos : undefined;
    board.open = !!o.id;
    board.danger = on ? lanes(st.fight, mine).filter(l => !st.walks.has(l.key)) : null;      // with the one in hand where it would go, so the danger shows before it is placed. Whoever is walking has to get there first
    board.outlook = id ? { from, ...reach(st.fight, id, mine, from) } : null;
    // see-through beasts: where each one was placed last round, and where the one in hand would go
    const busyAt = p => trying && p === hex || st.mine.some(m => m.pos === p);
    st?.squad.forEach(k => {
      const g = on && !placed(k) && st.before.find(b => b.id === k), tired = g && resting(st.fight, k);
      world.ghost(k, g && !busyAt(g.pos) && { kind: kindOf(k), hex: g.pos, alpha: tired || !canPlace(st.fight, g.pos) ? 0.22 : 0.42, sign: tired ? 'rest' : kindOf(k), name: tired ? text.LEFT(0) : text.SHORT[kindOf(k)] });     // fainter when it can't go back
    });
    world.ghost('try', trying && placed(o.id)?.pos !== hex && { kind: kindOf(o.id), hex, alpha: 0.7 });
  }

  async function begin() {
    if (visiting()) return decide(null);
    if (!planning() || !ready()) return;
    const me = ++turn, mine = st.mine.map(m => ({ ...m })), had = s => ({ pool: [...s.pool], breaks: [...s.breaks] }), go = () => { world.clock.speed = SPEEDS[settings.get('speed')]; hud.hidePlan(); hud.message(''); refresh(); };
    busy = true;
    st.before = st.mine.map(m => ({ ...m }));
    world.visitor.go(); go();
    await Promise.all(st.walks.values());      // whoever was on its way gets there first
    if (me !== turn) return;
    await steps.band('fight', st.hard ? { title: text.STEP.fight, ms: 1550, sound: 'drums', hard: true } : { title: text.STEP.fight, ms: 1050, sound: 'bell' });
    if (me !== turn) return;
    // up to where it stops, which is the same whatever the player does then
    const { events: first, s } = opening(st.fight, mine), stops = !!s.now;
    await playback(world, hud, first, had(st.fight), { more: stops });
    if (me !== turn) return;
    let does = {};
    if (stops) { does = await visit(s); if (me !== turn) return; go(); }
    const events = playRound(st.fight, mine, does);
    // with nothing used, the ship stays for a moment to cheer yours on
    if (stops && !does.act && !events.some(e => e.type === 'cheer')) world.visitor.go();
    st.last = events.filter(e => TOLD.has(e.type));
    if (stops) await playback(world, hud, events.slice(first.length), had(s));
    await world.clock.wait(250);
    if (me !== turn) return;
    if (!st.fight.over) {
      for (const { id } of mine) Object.assign(world.get(id), { raging: !!st.fight.raging[id], state: resting(st.fight, id) ? 'asleep' : null });      // the map says the same as the cards
      await steps.review(st.fight, mine.map(m => m.id), { on: text.ROUND(st.fight.round - 1, st.fight.limit), title: text.STEP.over, ...(st.hard && { sound: 'drumsOver' }) });
      if (me !== turn) return;
    }
    busy = false;
    if (st.fight.over) finish(); else plan();
  }
  // --- the round stops, and it is the player's turn in person ---
  const wildAt = hex => now().now.findIndex(u => u.side === 1 && u.pos === hex) - st.mine.length;
  function visit(s) {
    world.clock.speed = 1; world.visitor.come(true); sound.play('arrive');
    steps.band('turn', { title: text.STEP.turn, sub: st.met ? '' : text.STEP.pick, ms: st.met ? 1200 : 1800, sound: 'turn' }); st.met = true;
    return new Promise(done => { st.visit = { s, act: null, done }; label(); refresh(); });
  }
  function decide(act) {
    const { s, done } = st.visit;
    sound.play(act ? 'blip' : 'tap'); st.visit = null; board.lift = null; if (act?.as) hud.bet.lay(act.as); else hud.bet.close(); world.ghost('try');
    done({ names: { ...s.names }, ...(act && { act }) });
  }
  function point(hex) {
    const { s, act } = st.visit, tool = act?.type, at = a => aims(s, a).find(x => x.hex === hex), aim = act && (at(act) ?? at({ type: tool })), i = wildAt(hex);
    if (aim && whole(aim.act)) return decide(aim.act);
    if (aim) { st.visit.act = aim.act; sound.play('blip'); return refresh(); }
    if (i >= 0 && !tool) fight.guess(i);
  }

  // The ones that lost run off, and then it says who they were. The ones that won go on celebrating behind it.
  async function finish() {
    const me = turn, won = st.fight.over === 'won';
    world.clock.speed = 1; label(); refresh(); hud.message(''); world.guard([0, 0], { still: true }); hud.safe([0, 0]);
    sound.play(won ? 'won' : 'lost', { power: 0.8 });
    over?.(st.chosen, st.fight.over);
    rejoice(world, won ? 0 : 1, () => me === turn);
    await Promise.all([escape(world, won ? 1 : 0), won && world.clock.wait(2300)]);      // yours get a moment to themselves
    if (me !== turn) return;
    st.ended = true; hud.end(st); fight.refit();
  }

  const fight = {
    set hud(h) { hud = h; },
    get state() { return st; },
    // whether leaving now would lose something
    get started() { return !!st && !st.fight.over && (busy || st.fight.round > 1); },
    // for the fingers: whether it is the player's turn, whom they have in hand, and which of theirs stands on a hex and can be carried
    get yours() { return !!(planning() || visiting()); }, get held() { return st?.selected ?? null; }, own: hex => (planning() ? st.mine.find(m => m.pos === hex)?.id ?? null : null),
    start({ herd, squad, level = 'regular', id, free = false, area: ground = 'plains' }) {
      area = ground; map = mapOf(area);
      turn++; busy = false; steps.skip(); world.use(area); world.clear();
      // a place in a herd can be a list: any one of those
      const fixed = herd ? shuffle(herd.map(k => (Array.isArray(k) ? any(k) : k))) : null, { herd: wild, hazard } = fixed ? { herd: fixed } : anyBattle(area, Math.random), spare = LEVELS[level].joins ? any(AREAS[area].wild) : null;
      // mine: where the player has placed beasts this round. before: where they were placed last round
      st = { chosen: { herd, squad, level, id, free, area }, hard: HARD.some(n => n.id === id), squad, fight: newFight(wild, squad, { area, level, spare, hazard, shifts: any(deals(spare ? [...wild, spare] : wild)) }), tricks: 0, mine: [], before: [], selected: null, visit: null, last: [] }; hud.bet.close();
      seat(st.fight.wild);
      st.fight.wild.forEach(w => world.add({ key: w.key, kind: w.kind, side: 1, hex: w.pos }));
      hud.show(true); hud.hideEnd();
      plan();
    },
    again() { fight.start(st.chosen); },
    leave() { turn++; busy = false; steps.skip(); st = null; world.clear(); board.danger = board.outlook = board.selected = board.aims = board.lift = null; board.held = null; hud.bet.close(); hud.show(false); },
    begin,
    // a card was tapped: takes that beast in hand, or puts it back if it already was
    pick(id) {
      if (!planning() || resting(st.fight, id)) return;
      if (st.selected !== id) st.selected = id; else if (placed(id)) take(id); else st.selected = null;
      sound.play('tap'); refresh();
    },
    // the next name for a wild one, until it is certain
    guess(i) {
      const { wild, names, known } = now(), { key, kind } = wild[i], all = ['', ...mayBe(area, kind)];
      if (!planning() && !visiting()) return;
      if (visiting()?.act?.type === 'scan') return point(now().now.find(u => u.key === key).pos);      // that one is the one to investigate
      if (known[key]) return;
      names[key] = all[(all.indexOf(names[key] ?? '') + 1) % all.length]; if (!names[key]) delete names[key];
      sound.play('tap'); label(); refresh();
    },
    // takes a tool in hand, or puts it back
    tool(t) { const v = visiting(); if (!v) return; v.act = v.act?.type === t ? null : { type: t }; sound.play('blip'); refresh(); },
    // says what the one being investigated is, and finds out
    say(kind) { const v = visiting(), act = v?.act && says(v.s, v.act).find(a => a.as === kind); if (act) decide(act); },
    follow,
    // a hex was clicked, or chosen with the keyboard
    choose(hex) {
      if (hex < 0) return;
      if (visiting()) return point(hex);
      if (!planning()) return;
      const o = intent(hex);
      if (o.name !== undefined) return fight.guess(o.name);
      if (o.select) { if (o.id !== st.selected) sound.play('tap'); st.selected = o.id; } else if (o.id) put(o, hex);
      refresh(o.why);
      if (o.why) refuse(o.why, hex);
    },
    hover(hex) {
      const p = planning() || visiting() ? hex : -1;
      if (p >= 0) board.cursor = -1;
      if (p !== board.hover) { board.hover = p; if (st) look(); }
      return p >= 0 && (board.open || !!board.aims?.includes(p));
    },
    // arrow keys walk a cursor over the map
    steer(key) {
      if (!planning() && !visiting()) return false;
      const { cols, rows } = map; let p = board.cursor < 0 ? placed(st.selected)?.pos ?? Math.floor(rows / 2) * cols + 2 : board.cursor, c = p % cols, r = Math.floor(p / cols);
      if (key === 'ArrowLeft') c--; else if (key === 'ArrowRight') c++; else if (key === 'ArrowUp') r--; else if (key === 'ArrowDown') r++; else if (key === 'Enter' || key === ' ') { fight.choose(p); if (hud.bet.opened) hud.bet.focus(); return true; } else return false;
      if (c >= 0 && c < cols && r >= 0 && r < rows) { board.cursor = r * cols + c; board.hover = -1; look(); }
      return true;
    },
    refit() { if (st) world.camera.insets = hud.insets(); },
    // the words changed: another language, or they were switched on or off
    words() {
      if (!st) return;
      label();
      if (busy) return visiting() && refresh();       // the bars say it again when the round ends
      bars(st.fight);
      if (st.ended) hud.end(st); else refresh();
    },
  };
  return fight;
}
