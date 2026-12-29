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
import { RIGS } from '../src/view/rigs/index.js';
import { ALL } from '../src/text/index.js';
import { rng } from './helpers.js';
import { run } from './stage.js';

const store = () => { const all = {}; return { getItem: k => all[k] ?? null, setItem: (k, v) => { all[k] = v; } }; };
const breathe = () => new Promise(r => setImmediate(r));

test('holding on to a beast fills the bar, and it runs out slowly when it gets away', () => {
  const g = createGaze(), go = (ms, held) => { const news = []; for (let t = 0; t < ms; t += 20) { const n = g.update(20, held); if (n) news.push(n); } return news; };
  assert.deepEqual(go(GAZE.fill - 100, 'a'), []); assert.ok(!g.on);
  assert.deepEqual(go(1000, null), [], 'it got away for a moment, and nothing is lost'); assert.ok(g.level > 0.85);
  assert.deepEqual(go(1200, 'a'), ['full']); assert.ok(g.on);
  go(GAZE.turn - 60, 'b'); assert.equal(g.key, 'a', 'a slip of the finger doesn\'t let go of it');
  assert.deepEqual(go(GAZE.last - 1000, null), []); assert.ok(g.on && g.level < 0.1);
  go(2000, 'a'); assert.ok(g.on && g.level > 0.3, 'holding on again fills it again');
  assert.deepEqual(go(GAZE.last, null), ['lost']); assert.equal(g.key, null);
  go(1000, 'a'); go(1000, 'b'); assert.equal(g.key, 'b', 'only one at a time');
});

test('what has been caught and registered is remembered, and a broken memory doesn\'t matter', () => {
  const s = store(), j = createJournal(s), [a, b] = j.settle([{ kind: 'wary', side: 0 }, { kind: 'cheeky', side: 1 }]);
  assert.notEqual(a.key, b.key);
  j.note(a.key, 'watch'); j.note(a.key, 'watch'); j.note(a.key, 'bellow'); j.catch('nimble'); j.leave([b.key]);
  const again = createJournal(s);
  assert.deepEqual([again.caught, again.herd], [['nimble'], [{ key: a.key, kind: 'wary', side: 0, seen: ['watch', 'bellow'] }]]);
  assert.ok(![a.key, b.key].includes(again.settle([{ kind: 'wary', side: 0 }])[0].key), 'a key is never used twice');
  for (const bad of ['{', 'null', '{"caught":3,"herd":[null,{"key":"e1"}]}']) { const x = createJournal({ getItem: () => bad, setItem() { throw new Error('full'); } }); assert.deepEqual([x.caught, x.herd], [[], []]); x.catch('wary'); assert.ok(x.has('wary')); }
});

test('every behavior has a card: a name in each language, and a picture made of movements its beast has', () => {
  for (const [kind, traits] of Object.entries(TRAITS)) for (const t of Object.keys(traits)) {
    const act = ACTS[t], { shown } = bodyOf(kind, true); assert.ok(act, `no picture for ${t}`);
    for (const l in ALL) assert.ok(ALL[l].TRAIT[t], `${l}.TRAIT.${t}`);
    if (act.clip) assert.ok(shown.clips[act.clip], `a ${kind} has no movement ${act.clip}`); if (act.gait) assert.ok(shown.gaits[act.gait], `a ${kind} has no gait ${act.gait}`); if (act.state) assert.ok(shown.states[act.state], `a ${kind} has no state ${act.state}`);
  }
  for (const l in ALL) for (const kind in TRAITS) { const names = Object.keys(TRAITS[kind]).map(t => ALL[l].TRAIT[t]); assert.equal(new Set(names).size, names.length, `${l}: two cards of a ${kind} say the same`); }
  for (const species in RIGS) assert.ok(kindsOf(species).every(k => bodyOf(k, true).shown.states.graze), `a ${species} that does nothing says what it is`);
});

// A field with these species in it, watched for a while.
async function roaming(caught, seed, beats, body) {
  const rand = rng(seed), clock = new Clock(), settings = createSettings(null), said = new Set(), heard = new Set(); settings.set('body', body);
  const world = createWorld({ clock, sound: { play: n => heard.add(n), hush() {} }, settings, area: 'wilds', heeds: () => 1 }); world.camera.resize(900, 700);
  const herd = missing(caught, [], rand).map((h, i) => ({ ...h, key: 'e' + i })), field = createField(herd, { rand }), watched = herd[seed % herd.length].key;
  for (const h of field.here) world.add({ key: h.key, kind: h.kind, side: 1, hex: h.pos });
  world.fx.word = (x, y, t) => said.add(t);
  const roam = createRoam(world, { watched: () => watched }), seen = new Set();
  for (let i = 0; i < beats; i++) {
    const events = field.step(watched); let began = 0;
    const took = await run(world, clock, roam.play(events, e => { began++; if (shows(herd.find(h => h.key === watched).kind, watched, e)) seen.add(e.type); }));
    assert.equal(began, events.length, 'something was never seen'); assert.ok(took < 12000, `a beat took ${took} ms`);
    for (const h of field.here) { const a = world.get(h.key), to = world.spot(h.pos); assert.ok(Math.hypot(a.x - to.x, a.y - to.y) < 32, `the ${h.kind} isn't where the rules say`); assert.equal(a.air, field.air(h.key) || !!KINDS[h.kind].hovers, `the ${h.kind} is${a.air ? '' : ' not'} in the air`); }
  }
  // nothing on the stage may tell what they are, or who is with whom
  for (const a of world.actors.values()) assert.ok(a.look === a.rig.looks.wild && a.side === 1 && !a.sure && !a.name);
}
const BISON = kindsOf('bison'), DOGS = kindsOf('dog');
for (const [name, caught] of [['bison and prairie dogs', []], ['prairie dogs and vultures', BISON], ['bison and vultures', DOGS]]) for (const body of [true, false]) test(`everything in a beat is seen at once, and ends where the rules say: ${name}, body language ${body ? 'on' : 'off'}`, async () => { for (const seed of (process.env.SEEDS || '3,8').split(',').map(Number)) await roaming(caught, seed, 14, body); });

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
  return { wild, world, journal, told, heard, live, at, go, hold, free, tap, token, identify, send, s, has: name => told.some(x => x[0] === name), here: kind => wild.field.here.filter(h => !kind || h.kind === kind) };
}

test('a beast is observed, identified with three behaviors, bet on, and caught for good', async () => {
  const v = visit(), one = v.here('restless')[0].key, mine = v.here('restless').map(h => h.key);
  assert.equal(v.here().length, WILDS.each * WILDS.species);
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
  await v.live(60000, () => v.has('caught')); assert.ok(v.wild.field.beat <= beat + 1, 'time goes on while the answers come');
  assert.deepEqual(v.told.filter(x => x[0] === 'answer'), [['answer', 0, true], ['answer', 1, true], ['answer', 2, false]]);
  assert.ok(v.journal.has('restless') && createJournal(v.s).has('restless')); for (const k of [one, ...same]) assert.ok(!v.world.get(k) && !v.journal.who(k)); assert.ok(v.world.get(other) && !v.world.get(other).sure);
  await v.live(60000, () => v.here().length === 20 && !v.wild.state.away.length); assert.equal(v.here().length, 20, 'others come in');
  // one of a kind that has been caught is recognized at once, and nothing else has to be done
  const again = v.here('restless')[0]; if (again) { await v.go(again.key); await v.live(30000, () => v.world.get(again.key).sure, v.hold(again.key)); v.free(again.key); assert.ok(v.world.get(again.key).sure); await v.live(500); assert.equal(v.wild.mode, 'watch'); }
});

test('a lost bet sends all four away, and they come back like any other with their cards kept', async () => {
  const v = visit({ seed: 9 }), one = v.here('wary')[0].key; await v.identify(one);
  const three = v.here().filter(h => h.kind !== 'wary').slice(0, 3).map(h => h.key); for (const k of three) await v.token(k);
  v.wild.judge(); await v.live(60000, () => v.has('lost')); assert.ok(!v.journal.has('wary'));
  await v.live(20000, () => [one, ...three].every(k => !v.world.get(k))); for (const k of [one, ...three]) assert.ok(!v.world.get(k), 'it stayed');
  assert.equal(v.journal.who(one).seen.length, ENOUGH);
  await v.live(120000, () => !v.wild.state.away.length && [one, ...three].every(k => v.wild.field.has(k))); await v.live(3000);
  for (const k of [one, ...three]) assert.ok(v.wild.field.has(k) && !v.world.get(k).sure && v.world.get(k).look === v.world.get(k).rig.looks.wild, 'it came back with its name on');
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
  assert.deepEqual(v.journal.herd.map(h => h.key), before); assert.deepEqual(v.journal.who(one).seen, seen); assert.equal(v.here().length, 20); assert.equal(v.wild.mode, 'watch');
  // and they are alive: time goes on, and whoever was busy when the player left can be identified
  const { beat } = v.wild.field; await v.live(30000); assert.ok(v.wild.field.beat >= beat + 5, 'everybody is frozen'); await v.identify(one);
});

test('when a species is complete it leaves, and the next one comes', async () => {
  const v = visit({ seed: 6, caught: ['restless', 'wary'] }), one = v.here('dominant')[0].key; await v.identify(one);
  for (const h of v.here('dominant').filter(h => h.key !== one).slice(0, 3)) await v.token(h.key);
  v.wild.judge(); await v.live(60000, () => v.has('caught')); await v.live(200000, () => v.here().length === 20 && !v.wild.state.away.length && v.here().every(h => KINDS[h.kind].species !== 'bison'));
  assert.deepEqual([...new Set(v.here().map(h => KINDS[h.kind].species))].sort(), ['dog', 'vulture']); assert.equal(v.here().length, 20);
});

test('nobody stands waiting for a long fight between others', async () => {
  for (const caught of [BISON, DOGS]) { const v = visit({ seed: 31, caught }), from = v.wild.field.beat; await v.live(60000); const beats = v.wild.field.beat - from; assert.ok(beats >= 12 && beats <= 30, `${beats} beats in a minute`); }
});
