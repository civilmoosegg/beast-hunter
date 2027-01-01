// The wild area as it is played: what holding, tapping and betting do, and that what is seen is what the rules say.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENOUGH, KINDS, TRAITS, WILDS, createField, kindsOf, missing, shows } from '../src/rules/index.js';
import { GAZE, createGaze } from '../src/core/gaze.js';
import { createJournal } from '../src/core/journal.js';
import { Clock } from '../src/core/clock.js';
import { createSettings } from '../src/core/settings.js';
import { createWorld } from '../src/view/world.js';
import { createSignals } from '../src/view/signals.js';
import { createRoam } from '../src/cues/roam.js';
import { createWild } from '../src/wild.js';
import { bodyOf } from '../src/body/index.js';
import { ACTS } from '../src/ui/acts.js';
import { MOVES, move } from '../src/ui/moves.js';
import { RIGS } from '../src/view/rigs/index.js';
import { ALL } from '../src/text/index.js';
import { rng } from './helpers.js';
import { run, watch } from './stage.js';

test('one of a kind that has been caught fills the bar much faster', () => {
  const g = createGaze(key => key === 'a'), hold = (ms, key) => { for (let t = 0; t < ms; t += 20) g.update(20, key); return g.on; };
  assert.ok(GAZE.known < GAZE.fill / 2); assert.ok(hold(GAZE.known + 40, 'a'));
  g.drop(); assert.ok(!hold(GAZE.known + 40, 'b'), 'one that hasn\'t been caught fills as fast');
});

const store = () => { const all = {}; return { getItem: k => all[k] ?? null, setItem: (k, v) => { all[k] = v; } }; };
const breathe = () => new Promise(r => setImmediate(r));

test('holding on to a beast fills the bar, and it runs out slowly when it gets away', () => {
  const g = createGaze(), go = (ms, held) => { const news = []; for (let t = 0; t < ms; t += 20) { const n = g.update(20, held); if (n) news.push(n); } return news; };
  assert.deepEqual(go(GAZE.fill - 100, 'a'), []); assert.ok(!g.on);
  assert.deepEqual(go(1000, null), [], 'it got away for a moment, and nothing is lost'); assert.ok(g.level > 0.85);
  assert.deepEqual(go(1200, 'a'), ['full']); assert.ok(g.on);
  // another one gets in the way: for a whole second nothing changes for the first one, however many times it happens
  assert.ok(GAZE.turn >= 1000); const had = g.level;
  for (const o of ['b', 'c', 'b']) { go(GAZE.turn - 60, o); assert.deepEqual([g.key, g.on, g.level, g.next], ['a', true, had, o], 'a slip of the finger lets go of it'); assert.ok(g.turning > 0.9 && g.turning < 1); }
  go(40, null); assert.deepEqual([g.next, g.turning], [null, 0]);
  assert.deepEqual(go(GAZE.last - 1000, null), []); assert.ok(g.on && g.level < 0.1);
  go(2000, 'a'); assert.ok(g.on && g.level > 0.3, 'holding on again fills it again');
  assert.deepEqual(go(GAZE.last, null), ['lost']); assert.equal(g.key, null);
  go(1000, 'a'); go(GAZE.turn + 200, 'b'); assert.equal(g.key, 'b', 'only one at a time'); assert.ok(g.level < 0.1 && !g.on);
});

test('what has been caught and registered is remembered, and a broken memory doesn\'t matter', () => {
  const s = store(), j = createJournal(s), [a, b] = j.settle([{ kind: 'wary', side: 0 }, { kind: 'cheeky', side: 1 }]);
  assert.notEqual(a.key, b.key);
  j.note(a.key, 'watch'); j.note(a.key, 'watch'); j.note(a.key, 'bellow'); j.catch('nimble'); j.leave([b.key]);
  const again = createJournal(s), mine = { key: a.key, kind: 'wary', side: 0, seen: ['watch', 'bellow'] };
  assert.deepEqual([again.caught, again.herd], [['nimble'], [mine]]);
  // one that goes away with something registered is remembered, and comes back when one of its kind is missing. One with nothing isn't
  const [c] = again.settle([{ kind: 'wary', side: 2 }]); again.part([a.key, c.key]); assert.deepEqual([again.herd, again.away.map(h => h.key)], [[], [a.key]]); assert.deepEqual(createJournal(s).away, [mine]);
  assert.notEqual(again.settle([{ kind: 'wary', side: 1 }], () => false)[0].key, a.key, 'it came back too soon'); assert.notEqual(again.settle([{ kind: 'cheeky', side: 1 }])[0].key, a.key);
  assert.deepEqual(again.settle([{ kind: 'wary', side: 1 }]), [{ ...mine, side: 1 }]); assert.deepEqual(again.away, []); again.leave(again.herd.map(h => h.key).filter(k => k !== a.key));
  assert.ok(![a.key, b.key].includes(again.settle([{ kind: 'wary', side: 0 }])[0].key), 'a key is never used twice');
  for (const bad of ['{', 'null', '{"caught":3,"herd":[null,{"key":"e1"}]}']) { const x = createJournal({ getItem: () => bad, setItem() { throw new Error('full'); } }); assert.deepEqual([x.caught, x.herd], [[], []]); x.catch('wary'); assert.ok(x.has('wary')); }
});

test('every behavior has a card: a name in each language, a symbol of its own, and something for the portrait to do made of movements its beast has', () => {
  for (const [kind, traits] of Object.entries(TRAITS)) for (const t of Object.keys(traits)) {
    const act = ACTS[t], { shown } = bodyOf(kind, true); assert.ok(act, `no picture for ${t}`); assert.ok(MOVES.includes(t), `no symbol for ${t}`);
    for (const l in ALL) assert.ok(ALL[l].TRAIT[t], `${l}.TRAIT.${t}`);
    if (act.clip) assert.ok(shown.clips[act.clip], `a ${kind} has no movement ${act.clip}`); if (act.gait) assert.ok(shown.gaits[act.gait], `a ${kind} has no gait ${act.gait}`); if (act.state) assert.ok(shown.states[act.state], `a ${kind} has no state ${act.state}`);
  }
  for (const l in ALL) for (const kind in TRAITS) { const names = Object.keys(TRAITS[kind]).map(t => ALL[l].TRAIT[t]); assert.equal(new Set(names).size, names.length, `${l}: two cards of a ${kind} say the same`); }
  assert.equal(new Set(MOVES.map(move)).size, MOVES.length, 'two behaviors have the same symbol');
  // what the idle ones do is the same for every kind of a species, and with body language switched off
  for (const species of new Set(Object.values(KINDS).map(K => K.species))) for (const s of ['graze', 'asleep', 'calm']) assert.equal(new Set(kindsOf(species).flatMap(k => [true, false].map(on => bodyOf(k, on).shown.states[s]))).size, 1, `a ${species} that does nothing says what it is`);
});

// A field with these species in it, watched for a while.
async function roaming(caught, seed, beats, body) {
  const rand = rng(seed), clock = new Clock(), settings = createSettings(null), said = new Set(), heard = new Set(); settings.set('body', body);
  const world = createWorld({ clock, sound: { play: n => heard.add(n), hush() {} }, settings, area: 'wilds', heeds: () => 1 }); world.camera.resize(900, 700);
  const herd = missing(caught, [], rand).map((h, i) => ({ ...h, key: 'e' + i })), field = createField(herd, { rand }), watched = herd[seed % herd.length].key;
  for (const h of field.here) world.add({ key: h.key, kind: h.kind, side: 1, hex: h.pos });
  world.fx.word = (x, y, t) => said.add(t);
  const roam = createRoam(world, { watched: () => watched }), seen = new Set(), eye = watch(world);
  for (let i = 0; i < beats; i++) {
    const events = field.step(watched); let began = 0;
    const took = await run(world, clock, roam.play(events, e => { began++; if (shows(herd.find(h => h.key === watched).kind, watched, e)) seen.add(e.type); }));
    assert.equal(began, events.length, 'something was never seen'); assert.ok(took < 12000, `a beat took ${took} ms`);
    for (const h of field.here) { const a = world.get(h.key), to = world.spot(h.pos); assert.ok(Math.hypot(a.x - to.x, a.y - to.y) < 32, `the ${h.kind} isn't where the rules say`); assert.equal(a.air, field.air(h.key), `the ${h.kind} is${a.air ? '' : ' not'} in the air`); assert.equal(a.sink > 0.1, field.under(h.key), `the ${h.kind} is${a.sink ? '' : ' not'} in a burrow`); }
  }
  assert.ok(eye.together() < 400, `two of them stood in the same spot for ${eye.together()} ms`);
  // nothing on the stage may tell what they are, or who is with whom
  for (const a of world.actors.values()) assert.ok(a.look === a.rig.looks.wild && a.side === 1 && !a.sure && !a.name);
}
const BISON = kindsOf('bison'), DOGS = kindsOf('dog');
for (const [name, caught] of [['nothing caught', []], ['the bison caught', BISON], ['the prairie dogs caught', DOGS]]) for (const body of [true, false]) test(`everything in a beat is seen at once, and ends where the rules say: ${name}, body language ${body ? 'on' : 'off'}`, async () => { for (const seed of (process.env.SEEDS || '3,8').split(',').map(Number)) await roaming(caught, seed, 14, body); });

// A player with a pointer and nothing else. The panel only takes note of what it is told.
function visit({ seed = 5, caught = [], s = store() } = {}) {
  const clock = new Clock(), settings = createSettings(null), journal = createJournal(s), told = [], heard = [], sound = { play: n => heard.push(n), hush() {} };
  for (const k of caught) if (!journal.has(k)) journal.catch(k);
  const canvas = { style: {}, getBoundingClientRect: () => ({ left: 0, top: 0 }) };
  const world = createWorld({ clock, sound, settings, area: 'wilds', heeds: at => wild?.heeds(at) ?? 0 }), signals = createSignals(world); let wild = null;
  world.camera.resize(900, 700);
  const panel = new Proxy({}, { get: (_, name) => (name === 'insets' ? () => ({ top: 50, bottom: 150 }) : (...o) => { if (!['level', 'charge'].includes(name)) told.push([name, ...o]); }) });
  wild = createWild({ canvas, world, stage: { fit() {}, draw() {}, ask() {} }, signals, sound, settings, journal, panel, rand: rng(seed) });
  const send = (type, at) => canvas['onpointer' + type]({ type: 'pointer' + type, pointerId: 1, button: 0, pointerType: 'touch', clientX: at.x, clientY: at.y, preventDefault() {} });
  const live = async (ms, until, each) => { for (let t = 0; t < ms; t += 20) { if (until?.()) return true; each?.(); wild.update(20); await breathe(); } return !!until?.(); };
  const at = key => { const a = world.get(key), f = a.foot(); return world.camera.toScreen(f.x, f.y - a.z - a.rig.tall * 0.45); };
  const go = async key => { const a = world.get(key); world.camera.go(a.x, a.y); await live(500); };
  let down = false;
  const hold = key => () => {
    if (!world.get(key)) return; const { mark } = wild.state, p = at(key), a = world.get(key);
    if (mark && !mark.hit && mark.t > 300) { if (down) send('up', p); send('down', p); send('up', p); down = false; return; }
    world.camera.go(a.x, a.y); if (!down) { send('down', p); down = true; } else send('move', p);
  };
  const free = key => { if (down) { send('up', at(key)); down = false; } };
  const tap = async key => { await go(key); const p = at(key); send('down', p); send('up', p); await live(40); };
  const token = async key => { for (let i = 0; i < 12 && !wild.state.tokens.includes(key); i++) await tap(key); assert.ok(wild.state.tokens.includes(key), 'a token can\'t be put on it'); };
  // from nothing to its three behaviors
  const identify = async key => { await go(key); await live(400000, () => wild.mode === 'bet', hold(key)); free(key); assert.equal(wild.mode, 'bet', `a ${journal.who(key).kind} couldn't be identified`); };
  wild.enter();
  return { wild, world, canvas, journal, told, heard, live, at, go, hold, free, tap, token, identify, send, s, has: name => told.some(x => x[0] === name), here: kind => wild.field.here.filter(h => !kind || h.kind === kind) };
}

test('a beast is observed, identified with three behaviors, bet on, and caught for good', async () => {
  const v = visit(), one = v.here('restless')[0].key, mine = v.here('restless').map(h => h.key);
  assert.equal(v.here().length, WILDS.herd);
  await v.tap(one); await v.live(300); assert.equal(v.wild.gaze.on, false); assert.ok(v.has('nudge'), 'a tap isn\'t enough');
  assert.ok(await v.live(20000, () => v.wild.gaze.on, v.hold(one)), 'it was never observed');
  assert.ok(!v.world.get(one).sure, 'observing it already said what it is');
  await v.identify(one);
  assert.equal(v.journal.who(one).seen.length, ENOUGH); assert.ok(v.world.get(one).sure);
  assert.deepEqual([...v.world.actors.values()].filter(a => a.sure).map(a => a.key), [one], 'it said what another one is');
  const same = mine.filter(k => k !== one).slice(0, 2), other = v.here('nimble')[0].key;
  await v.token(other); await v.tap(other); for (let i = 0; i < 6 && v.wild.state.tokens.length; i++) await v.tap(other); assert.deepEqual(v.wild.state.tokens, [], 'a token can be taken back');
  for (const k of same) await v.token(k);
  v.wild.judge(); assert.equal(v.wild.mode, 'bet', 'it needs all three'); await v.token(other); v.wild.undo(); assert.equal(v.wild.state.tokens.length, 2); await v.token(other);
  const beat = v.wild.field.beat; v.wild.judge(); assert.equal(v.wild.mode, 'judge');
  const up = new Set(); await v.live(60000, () => v.has('caught'), () => v.wild.signals.rising.forEach(a => up.add(a.key))); assert.ok(v.wild.field.beat <= beat + 1, 'time goes on while the answers come');
  assert.deepEqual(v.told.filter(x => x[0] === 'answer'), [['answer', 0, true], ['answer', 1, true], ['answer', 2, false]]);
  assert.ok(v.journal.has('restless') && createJournal(v.s).has('restless')); assert.ok(v.world.get(other) && !v.world.get(other).sure);
  // a squad has one of each, so the ship takes one: the one that was identified. The others it was right about stay, and show what they are
  assert.deepEqual([...up], ['up ' + one]); assert.ok(!v.world.get(one) && !v.journal.who(one)); for (const k of same) assert.ok(v.world.get(k)?.sure && v.wild.field.has(k) && v.journal.who(k), 'one with a right token was taken too');
  assert.ok(await v.live(12000, () => v.here().length === WILDS.herd && !v.wild.state.coming.length), 'nobody comes in their place');
  // one of a kind that has been caught is recognized at once, and nothing else has to be done. On the next visit all of them look alike again
  await v.live(4000); v.wild.leave(); v.wild.enter(); await v.live(4000); const again = v.here('restless')[0]; assert.ok(!v.world.get(again.key).sure); await v.go(again.key); await v.live(30000, () => v.world.get(again.key).sure, v.hold(again.key)); v.free(again.key); assert.ok(v.world.get(again.key).sure); await v.live(500); assert.equal(v.wild.mode, 'watch');
});

test('the one that ran out is easy to find again: it has a shadow, and an arrow when it is out of the window', async () => {
  const v = visit({ seed: 12 }), one = v.here('wary')[0].key, { signals } = v.wild, { camera, layout } = v.world;
  await v.go(one); await v.live(30000, () => v.wild.gaze.on, v.hold(one)); assert.equal(signals.last, null); v.free(one);
  await v.live(GAZE.last + 5000, () => !v.wild.gaze.key); await v.live(40);
  assert.equal(v.wild.state.last, one); assert.equal(signals.last, v.world.get(one)); assert.ok(!v.world.get(one).sure && !v.world.get(one).sign, 'it said what it is');
  // from the other side of the field, its arrow takes the player there
  const a = v.world.get(one); camera.zoom(3, 450, 300); camera.go(a.x > layout.width / 2 ? 0 : layout.width, a.y > layout.height / 2 ? 0 : layout.height); await v.live(1500);
  let at = null; for (let y = 60; y < 550 && !at; y += 12) for (let x = 6; x < 900 && !at; x += 12) if (signals.arrowAt({ x, y })) at = { x, y };
  assert.ok(at, 'it has no arrow'); v.send('down', at); v.send('up', at); await v.live(1500); assert.ok(camera.sees(a.x, a.y, 60), 'the arrow doesn\'t take there');
  // holding it hides the shadow, and observing another one forgets it
  const two = v.here('wary')[1].key; await v.go(two); await v.live(60000, () => v.wild.gaze.on, v.hold(two)); v.free(two); assert.equal(v.wild.state.last, null);
});

test('each step says its name when it begins, and nothing is missed meanwhile', async () => {
  const v = visit({ seed: 5 }), steps = () => v.told.filter(x => x[0] === 'step' && x[2] > 0).map(x => x[1]), { state } = { get state() { return v.wild.state; } }, now = () => v.wild.state, one = v.here('restless')[0].key;
  assert.equal(state.step, 1); assert.deepEqual(steps(), [1]); assert.ok(v.heard.includes('turn'));
  // time almost stops for everybody, and goes on by itself
  await v.live(300); let was = v.world.clock.now; const left = now().hush; await v.live(1000); assert.ok(now().hush > 0 && v.world.clock.now - was < 150, 'time goes by behind it');
  await v.live(left); assert.equal(now().hush, 0); was = v.world.clock.now; await v.live(1000); assert.ok(v.world.clock.now - was > 800, 'time doesn\'t go on'); assert.deepEqual(v.told.filter(x => x[0] === 'step').at(-1), ['step', 1, 0], 'it stays there');
  // observing one: the bar waits too, even if the player lets go
  await v.go(one); await v.live(20000, () => v.wild.gaze.on, v.hold(one)); const finger = v.at(one); v.free(one); assert.deepEqual(steps(), [1, 2]);
  // the name of this one goes above the finger that is on it, and above the animal. The others, across the middle
  const said = v.told.filter(x => x[0] === 'step' && x[2] > 0), a = v.world.get(one), head = v.world.camera.toScreen(a.x, a.foot().y - a.z - a.rig.tall), [, , , over] = said[1]; assert.ok(!said[0][3] && over);
  assert.ok(Math.abs(over.x - finger.x) < 30 && over.y <= finger.y - 40 && over.y < head.y && over.y > finger.y - 140, `it is at ${Math.round(over.x)}, ${Math.round(over.y)}, with the finger at ${Math.round(finger.x)}, ${Math.round(finger.y)}`);
  // something new may go by right then. Its mark waits too, or it would close behind it
  const had = v.wild.gaze.level; await v.live(now().hush - 100); assert.equal(v.wild.gaze.level, had, 'the bar goes down behind it'); assert.ok(!now().mark?.t, 'a mark closes behind it');
  // it runs out: back to the first one. Holding another is part of the first one, so it isn't said again
  await v.live(GAZE.last + 5000, () => !v.wild.gaze.key); await v.live(40); assert.deepEqual(steps(), [1, 2, 1]);
  await v.live(3000); await v.live(20000, () => v.wild.gaze.on, v.hold(one)); await v.live(4000, null, v.hold(one)); v.free(one); const two = v.here('nimble')[0].key; await v.go(two); await v.live(12000, () => v.wild.gaze.key === two, v.hold(two)); v.free(two); assert.equal(now().step, 1); assert.deepEqual(steps(), [1, 2, 1, 2]);
  await v.identify(one); assert.equal(steps().at(-1), 3); assert.equal(steps().filter(n => n === 3).length, 1); assert.ok(!v.told.findLast(x => x[0] === 'step' && x[1] === 3)[3]);
  // a tap takes it away, and still does what it does
  const three = v.here().filter(h => h.key !== one && h.kind === 'restless').map(h => h.key).slice(0, 2); three.push(v.here('nimble')[0].key); await v.live(100); assert.ok(now().hush > 0); await v.token(three[0]); assert.equal(now().hush, 0);
  for (const k of three.slice(1)) await v.token(k); v.wild.judge(); await v.live(40000, () => v.has('caught')); const before = steps().length; await v.live(1500); assert.equal(steps().length, before, 'it covers what has been won');
  await v.live(6000); assert.equal(steps().at(-1), 1); assert.equal(steps().length, before + 1);
  // there is nothing to read but the name, so it is always as short
  const long = v.told.filter(x => x[0] === 'step' && x[2] > 0).map(x => x[2]); assert.ok(long.every(ms => ms === long[0] && ms <= 1500));
  v.wild.leave(); assert.deepEqual([now().step, now().hush, v.world.hush], [0, 0, false]);
});

test('with every kind caught there are no steps to announce', async () => {
  const v = visit({ seed: 5, caught: Object.keys(KINDS) }), one = v.here()[0].key;
  await v.go(one); await v.live(30000, () => v.world.get(one).sure, v.hold(one)); v.free(one); await v.live(4000);
  assert.ok(v.world.get(one).sure, 'it was never recognized'); assert.equal(v.wild.state.hush, 0); assert.ok(!v.told.some(x => x[0] === 'step' && x[2] > 0), 'a step was announced'); assert.ok(!v.heard.includes('turn'));
});

test('whoever does nothing is shown what to do, and on whom, whatever they have caught', async () => {
  const v = visit({ seed: 5, caught: ['wary', 'cheeky'] }), { signals } = v.wild, one = v.here('restless')[0].key, says = () => v.told.findLast(x => x[0] === 'remind')?.[1];
  await v.live(10000); assert.ok(!signals.ask && !says(), 'it comes too soon');
  await v.live(8000, () => signals.ask); assert.ok(says() && v.wild.field.has(signals.ask.key), 'it never comes');
  // it goes away while there is a finger on the screen. A tap on an animal isn't enough, so it comes back at once
  await v.go(one); const p = v.at(one); v.send('down', p); await v.live(40); assert.ok(!signals.ask && !says()); v.send('up', p); await v.live(40); assert.ok(says());
  assert.equal(signals.ask, v.world.get(one), 'it is about the one that was just touched');
  // while one is observed it only comes when something new goes by, and until something is tapped
  await v.live(30000, () => v.wild.gaze.on, v.hold(one)); await v.live(40); assert.ok(!says());
  const still = () => { v.world.camera.go(v.world.get(one).x, v.world.get(one).y); v.send('move', v.at(one)); }; v.send('down', v.at(one)); const seen = () => v.journal.who(one).seen.length, had = seen();      // a mark may be there already
  assert.ok(await v.live(90000, () => says(), still), 'a mark went by and it said nothing'); assert.equal(seen(), had); assert.equal(signals.ask, null);
  v.send('up', v.at(one)); await v.live(90000, () => seen() > had, v.hold(one)); await v.live(40); assert.ok(!says());
  // comparing them for the tokens takes long, and that isn't doing nothing
  await v.identify(one); const told = v.told.length; await v.live(30000); assert.ok(!says() && !v.told.slice(told).some(x => x[0] === 'remind' && x[1]), 'it hurries whoever is comparing them');
  v.free(one); v.wild.leave(); assert.ok(!says() && !signals.ask);
});

test('the tokens go from the name of the step to the panel, and then a ring says which animals they can go on', async () => {
  for (const [kind, seed] of [['cheeky', 8], ['finisher', 14]]) {
    const v = visit({ seed, caught: kind === 'cheeky' ? [] : ['thrower'] }), one = v.here(kind)[0].key, { signals } = v.wild, { species } = KINDS[kind], deals = () => v.told.filter(x => x[0] === 'deal').length;
    await v.identify(one); assert.equal(v.wild.state.step, 3); assert.equal(deals(), 0); assert.equal(signals.spots, null);
    let ringed = 0, all = null, left = null; await v.live(6000, null, () => { if (deals() && left === null) left = v.wild.state.hush; if (signals.spots) { ringed += 20; all = signals.spots.all; } });
    assert.equal(deals(), 1); assert.ok(left > 200, 'the name had gone before its tokens left it'); assert.ok(ringed >= 1000 && ringed <= 1500, `the rings last ${ringed} ms`); assert.equal(signals.spots, null);
    // all that look like it and nobody else, so a ring never says what anybody is
    assert.deepEqual(all.map(a => a.key).sort(), v.here().filter(h => KINDS[h.kind].species === species && h.key !== one && !v.world.get(h.key).sure).map(h => h.key).sort()); assert.ok(new Set(all.map(a => a.kind)).size > 1);
  }
  // a tap that takes the name away doesn't take the tokens with it
  const v = visit({ seed: 8 }), one = v.here('cheeky')[0].key; await v.identify(one); await v.live(200); v.wild.skip(); assert.equal(v.told.filter(x => x[0] === 'deal').length, 1); await v.live(1000); assert.ok(v.wild.signals.spots);
  v.wild.leave(); assert.equal(v.wild.signals.spots, null); assert.equal(v.told.filter(x => x[0] === 'deal').length, 1);
});

test('while the player bets nobody of that species is idle, whatever it is, so all of them soon show something', async () => {
  for (const [kind, seed] of [['restless', 3], ['scavenger', 6], ['cheeky', 8]]) {
    const v = visit({ seed }), one = v.here(kind)[0].key, { species } = KINDS[kind], { field } = v.wild, like = h => KINDS[h.kind].species === species, idle = l => l.filter(h => field.idle(h.key)).length;
    await v.go(one); await v.live(400000, () => v.wild.state.step === 2, v.hold(one)); assert.ok(idle(v.here().filter(like)) > 2, 'they were awake before');
    await v.identify(one); await v.live(9000);      // the name of the step, and two beats
    assert.equal(idle(v.here().filter(like)), 0, 'somebody still sleeps'); for (const h of v.here().filter(like)) assert.ok(!['asleep', 'graze', 'calm'].includes(field.stance(h.key)) && !field.under(h.key));
    const rest = v.here().filter(h => !like(h)); assert.ok(idle(rest) > rest.length / 2, 'the other species woke up too');
    v.wild.leave();
  }
});

test('the answers come at once, wherever everybody is, and then whatever they were doing goes on', async () => {
  for (const [seed, wait] of [[21, 300], [22, 900], [23, 1500]]) {
    const v = visit({ seed }), one = v.here('dominant')[0].key; await v.identify(one);
    const three = v.here('dominant').filter(h => h.key !== one).slice(0, 2).map(h => h.key); three.push(v.here('nimble')[0].key); for (const k of three) await v.token(k);
    const { beat } = v.wild.field; await v.live(20000, () => v.wild.field.beat > beat); await v.live(wait);      // in the middle of a beat
    const now = v.wild.field.beat; v.wild.judge(); assert.ok(await v.live(3500, () => v.has('answer')), 'it takes too long to answer');
    const { clock } = v.world, was = clock.now; assert.ok(await v.live(8000, () => v.told.filter(x => x[0] === 'answer').length === 3));
    assert.ok(clock.now - was < 600, `${clock.now - was} ms went by for the beasts while the answers came`);
    assert.equal(v.wild.field.beat, now); await v.live(9000, () => v.has('caught')); assert.ok(v.has('caught'));
    await v.live(12000); assert.ok(v.wild.field.beat > now + 2, 'nothing goes on'); assert.ok(![...v.world.actors.keys()].some(k => k.startsWith('up ')));
  }
});

test('a lost bet sends all four away, others come at once, and the one with cards can come back with them', async () => {
  const v = visit({ seed: 9 }), one = v.here('wary')[0].key; await v.identify(one);
  const three = v.here().filter(h => h.kind !== 'wary').slice(0, 3).map(h => h.key); for (const k of three) await v.token(k);
  const { signals } = v.wild, were = new Set(v.world.actors.keys()); v.wild.judge(); await v.live(60000, () => v.has('lost')); assert.ok(!v.journal.has('wary'));
  const came = v.here().filter(h => !were.has(h.key)); assert.equal(came.length, 4, 'nobody comes in their place');
  // an arrow on the border says where each one comes in, before it can be seen. It is gone in a few seconds, so this can't wait until the others have left
  for (const h of came) { const to = v.world.spot(h.pos); assert.ok(signals.coming.some(c => Math.hypot(c.x - to.x, c.y - to.y) < 41), 'no arrow for one that comes'); assert.equal(v.world.get(h.key).alpha, 0, 'it is seen before its arrow'); }
  await v.live(20000, () => [one, ...three].every(k => !v.world.get(k))); for (const k of [one, ...three]) assert.ok(!v.world.get(k), 'it stayed');
  assert.equal(v.journal.who(one).seen.length, ENOUGH);
  await v.live(9000, () => !v.wild.state.coming.length); await v.live(4000); assert.deepEqual(signals.coming, [], 'an arrow stays there');
  assert.deepEqual(v.journal.away.map(h => h.key), [one]); for (const k of three) assert.ok(!v.journal.who(k), 'one with nothing registered is remembered');
  // it comes back in the place of another of its kind, on the next visit at the latest
  v.journal.leave([v.here('wary')[0].key]); v.wild.leave(); v.wild.enter(); await v.live(500); assert.ok(v.wild.field.has(one) && v.here().length === WILDS.herd); assert.ok(!v.world.get(one).sure && v.world.get(one).look === v.world.get(one).rig.looks.wild, 'it came back with its name on');
  // it is known as soon as it is observed again
  await v.go(one); const from = v.told.length; await v.live(40000, () => v.wild.mode === 'bet', v.hold(one)); v.free(one); assert.equal(v.wild.mode, 'bet'); assert.ok(!v.told.slice(from).some(x => x[0] === 'cards' && x[3]), 'it had to be registered again');
});

test('the taze keeps one still, and takes long to be ready again', async () => {
  const v = visit({ seed: 2 }), one = v.here('nimble')[0].key; await v.live(2500);
  v.wild.arm(); assert.ok(v.wild.update(20) === undefined && v.world); for (let i = 0; i < 8 && !v.wild.field.out(one); i++) await v.tap(one);
  assert.ok(v.wild.field.out(one)); const { pos } = v.here().find(h => h.key === one), { beat } = v.wild.field;
  await v.live(60000, () => v.wild.field.beat >= beat + WILDS.nap - 1); assert.equal(v.here().find(h => h.key === one).pos, pos); assert.ok(v.wild.field.charge < 1);
  await v.live(120000, () => v.wild.field.charge >= 1); assert.ok(v.wild.field.beat - beat >= WILDS.recharge - 1);
});

test('leaving in the middle of anything stops it, and coming back finds the same ones', async () => {
  const v = visit({ seed: 4 }), one = v.here('cheeky')[0].key; await v.go(one); await v.live(9000, null, v.hold(one)); v.free(one);
  const before = v.journal.herd.map(h => h.key), seen = [...v.journal.who(one).seen];
  v.wild.leave(); assert.ok(!v.wild.active && !v.world.actors.size); await v.live(3000); v.wild.enter(); await v.live(4000);
  assert.deepEqual(v.journal.herd.map(h => h.key), before); assert.deepEqual(v.journal.who(one).seen, seen); assert.equal(v.here().length, WILDS.herd); assert.equal(v.wild.mode, 'watch');
  // and they are alive: time goes on, and whoever was busy when the player left can be identified
  const { beat } = v.wild.field; await v.live(30000); assert.ok(v.wild.field.beat >= beat + 5, 'everybody is frozen'); await v.identify(one);
});

test('some wander off and others come in, but nobody like the one that is observed, that ran out, or with something registered', async () => {
  const v = visit({ seed: 6 }), like = kind => v.here(kind).map(h => h.key).sort(), one = v.here('territorial')[0].key, were = v.here().map(h => h.key);
  const [mine] = v.here('cheeky'); v.journal.note(mine.key, 'taunt');
  await v.go(one); await v.live(20000, () => v.wild.gaze.on, v.hold(one)); const same = like('territorial');
  // holding on to it, without registering anything
  const look = v.hold(one), stay = () => { const { mark } = v.wild.state; if (mark) mark.t = 1e9; else look(); };
  await v.live(170000, () => were.filter(k => !v.wild.field.has(k)).length >= 6, stay); assert.deepEqual(like('territorial'), same, 'one like it went away, or came'); assert.equal(v.wild.gaze.key, one);
  const gone = were.filter(k => !v.wild.field.has(k)); assert.ok(gone.length >= 6, `only ${gone.length} went away`); assert.ok(v.wild.field.has(mine.key), 'one with something registered went away');
  assert.ok(Math.abs(v.here().length + v.wild.state.coming.length - WILDS.herd) <= 1); for (const k of gone) assert.ok(!v.journal.who(k));
  v.free(one); await v.live(GAZE.last + 1000, () => !v.wild.gaze.key); assert.equal(v.wild.state.last, one); await v.live(100000, () => v.wild.field.beat % WILDS.every === WILDS.every - 1); assert.deepEqual(like('territorial'), same, 'one like the one that ran out went away');
});

test('the arrow of whoever comes in points into the field from its border, and to the border when that is out of the window', async () => {
  const v = visit({ seed: 17 }), { signals } = v.wild, { camera, layout } = v.world, seen = new Set(); let out = 0;
  const lines = [], ctx = new Proxy({}, { get: (_, k) => (k === 'rotate' ? a => lines.push(a) : k === 'getTransform' ? () => ({ a: 1, b: 0 }) : () => ({})), set: () => true });
  await v.live(260000, () => seen.size >= 8, () => {
    const c = signals.coming.find(x => !seen.has(x) && v.world.clock.now - x.from > 400); if (!c) return; seen.add(c); signals.coming = [c]; signals.last = signals.ask = null;
    for (const [x, y] of [[c.x, c.y], [layout.width / 2, layout.height / 2]]) {
      camera.roam({ x, y, scale: 1 }); camera.update(20); lines.length = 0; signals.draw(ctx); const [turn] = lines, p = camera.toScreen(c.x, c.y), { view } = camera, visible = p.x > 0 && p.x < view.w && p.y > view.top && p.y < view.h - view.bottom;
      if (visible) assert.equal(turn, c.turn, 'it doesn\'t point in'); else { out++; const at = signals.arrowAt({ x: Math.min(view.w - 34, Math.max(34, p.x)), y: Math.min(view.h - view.bottom - 34, Math.max(view.top + 34, p.y)) }); assert.equal(at, c, 'its arrow isn\'t at the edge'); }
    }
    assert.ok(Math.abs(c.turn) < 0.01 && c.x < 20 || Math.abs(Math.abs(c.turn) - Math.PI) < 0.01 && c.x > layout.width - 60 || Math.abs(c.turn + Math.PI / 2) < 0.01 && c.y > layout.height, `from ${Math.round(c.x)}, ${Math.round(c.y)} it points to ${c.turn}`);
  });
  assert.ok(seen.size >= 8 && out > 2, `${seen.size} arrows, ${out} at the edge of the window`);
});

test('nobody wanders off while the player bets, or whoever left couldn\'t be of that kind', async () => {
  const v = visit({ seed: 13 }), one = v.here('thrower')[0].key; await v.identify(one); const were = v.here().map(h => h.key).sort(); await v.live(90000); assert.deepEqual(v.here().map(h => h.key).sort(), were);
});

test('nobody stands waiting for a long fight between others', async () => {
  for (const caught of [BISON, DOGS]) { const v = visit({ seed: 31, caught }), from = v.wild.field.beat; await v.live(60000); const beats = v.wild.field.beat - from; assert.ok(beats >= 12 && beats <= 30, `${beats} beats in a minute`); }
});

test('the map is dragged, pinched, scrolled and steered, and never leaves the field', async () => {
  const v = visit({ seed: 7 }), { camera, layout } = v.world, c = v.canvas; await v.live(300);
  const ground = () => { for (let y = 120; y < 520; y += 20) for (let x = 60; x < 840; x += 20) if ([...v.world.actors.values()].every(a => { const p = v.at(a.key); return Math.hypot(p.x - x, p.y - y) > 130; })) return { x, y }; };
  const ev = (type, x, y, id = 1) => c['onpointer' + type]({ type: 'pointer' + type, pointerId: id, button: 0, pointerType: 'touch', clientX: x, clientY: y, preventDefault() {} });
  // what is under the finger stays under it
  const g = ground(), was = camera.toWorld(g.x, g.y), dx = g.x > 450 ? -60 : 60, dy = g.y > 320 ? -40 : 40; ev('down', g.x, g.y); ev('move', g.x + dx, g.y + dy); const now = camera.toWorld(g.x + dx, g.y + dy); ev('up', g.x + dx, g.y + dy);
  assert.ok(Math.hypot(now.x - was.x, now.y - was.y) < 1, 'it slipped'); assert.equal(v.wild.gaze.key, null);
  const s = camera.scale; ev('down', 400, 300); ev('down', 500, 300, 2); ev('move', 350, 300); ev('move', 550, 300, 2); assert.ok(camera.scale > s * 1.5, 'two fingers don\'t bring it closer'); ev('up', 350, 300); ev('up', 550, 300, 2);
  const wheel = d => c.onwheel({ deltaY: d, clientX: 450, clientY: 300, preventDefault() {} }), at = camera.toWorld(450, 300), z = camera.scale; wheel(100); assert.ok(camera.scale < z); assert.ok(Math.hypot(camera.toWorld(450, 300).x - at.x, camera.toWorld(450, 300).y - at.y) < 40);
  for (let i = 0; i < 60; i++) wheel(120); assert.ok(layout.width * camera.scale <= 900 && layout.height * camera.scale <= 520, 'the whole field can\'t be seen'); for (let i = 0; i < 90; i++) wheel(-120); assert.ok(camera.scale <= 1.5);
  for (const [x, y] of [[4000, 4000], [-9000, -9000]]) { camera.pan(x, y); await v.live(100); const p = camera.toWorld(450, 300); assert.ok(p.x > -200 && p.x < layout.width + 200 && p.y > -300 && p.y < layout.height + 300, 'it was lost'); }
  // the keyboard: the arrows move it, and the space bar holds whoever is in the middle
  const key = (type, k) => c['onkey' + type]({ key: k, repeat: false, preventDefault() {} }), one = v.here()[0].key; for (let i = 0; i < 40; i++) key('down', '-'); for (let i = 0; i < 12; i++) key('down', '+');
  assert.ok(await v.live(60000, () => v.wild.gaze.on, () => { const { view } = camera, p = v.at(one), x = p.x - view.w / 2, y = p.y - (view.top + (view.h - view.top - view.bottom) / 2); if (Math.abs(x) > 40) key('down', x > 0 ? 'ArrowRight' : 'ArrowLeft'); if (Math.abs(y) > 40) key('down', y > 0 ? 'ArrowDown' : 'ArrowUp'); if (!v.wild.gaze.key) key('down', ' '); }), 'it can\'t be played with the keyboard'); key('up', ' ');
});
