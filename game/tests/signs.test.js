// The signs a player reads during a round: who goes first, who hits harder, and that a break belongs to the whole side.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newFight, playRound, kindOf, boost, KINDS } from '../src/rules/index.js';
import { playback } from '../src/cues/index.js';
import { lineUp } from '../src/ui/order.js';
import { SOUNDS } from '../src/audio/sounds.js';
import { bodyOf } from '../src/body/index.js';
import { rng, randomChoice, randomNames, HERDS, SQUADS } from './helpers.js';
import { setup, run } from './stage.js';

test('the bar has everybody in the order they act, and a wild one only in the place of the name you gave it', async t => {
  t.mock.method(console, 'warn', m => assert.fail(m));
  const rand = rng(9), { world, clock } = setup(true), silent = { beat() {}, tell() {}, broke() {}, bravery() {}, might() {}, judge() {} }, keys = l => l.map(a => a.key); let seen = 0, named = 0;
  for (let i = 0; i < 12; i++) {
    const s = newFight(HERDS[(i * 13) % HERDS.length], SQUADS[(i * 5) % SQUADS.length]), mine = randomChoice(s, rand), names = s.names = i % 3 ? randomNames(s, rand) : {}, said = { ...names };      // the round corrects the ones it teaches
    world.clear();
    // each one wears what it does on the map: its symbol, or a letter while nobody has said what it is
    mine.forEach(m => Object.assign(world.add({ key: m.id, kind: kindOf(m.id), side: 0, hex: m.pos }), { sign: kindOf(m.id) }));
    s.wild.forEach(w => Object.assign(world.add({ key: w.key, kind: w.kind, side: 1, hex: w.pos }), { sign: names[w.key] ?? w.key, guess: !!names[w.key] }));
    const { line, rest } = lineUp(world), place = a => KINDS[a.side ? names[a.key] : a.kind].order;
    assert.deepEqual(keys(rest), keys(world.side(1).filter(a => !names[a.key])), 'one without a name has a place, or one with a name has none');
    assert.deepEqual(keys(line.filter(a => !a.side)), mine.map(m => m.id).sort((a, b) => KINDS[kindOf(a)].order - KINDS[kindOf(b)].order));
    line.slice(1).forEach((a, n) => assert.ok(place(line[n]) <= place(a), 'a wrong name has the place of what it really is'));
    named += line.length - mine.length;
    // whoever acts is lit, and nobody else. If every name was right, on the first beat they light up in the order of the bar
    const before = { pool: [...s.pool], breaks: [...s.breaks] }, events = playRound(s, mine), lit = [], on = new Set(); let beat = 0;
    await run(world, clock, playback(world, { ...silent, beat: b => { beat = b; } }, events, before), () => { for (const a of world.actors.values()) { if (a.acts && !on.has(a.key)) { on.add(a.key); lit.push([beat, a.key]); } else if (!a.acts) on.delete(a.key); } });
    const acted = new Set(events.filter(e => e.key && !['peck', 'counter'].includes(e.type)).map(e => e.key)), first = lit.filter(([b, k]) => !b && line.some(a => a.key === k)).map(([, k]) => k);
    assert.deepEqual(new Set(lit.map(([, k]) => k)), acted, 'somebody acted and wasn\'t lit, or the other way around'); seen += lit.length;
    if (s.wild.every(w => !said[w.key] || said[w.key] === w.kind)) assert.deepEqual(first, keys(line).filter(k => first.includes(k)));
    assert.ok([...world.actors.values()].every(a => !a.acts && !a.waits && !a.spends));
    // being broken teaches what one of them is, and it takes its place at that moment
    for (const { shows } of events) if (shows) { const now = lineUp(world).line.find(a => a.key === shows.key); assert.ok(now && now.sign === shows.kind && !now.guess); }
  }
  assert.ok(seen > 100 && named > 8, `${seen} lit, ${named} named`);
});

test('a break is said once for the whole side, and hitting harder never looks like bravery', async t => {
  t.mock.method(console, 'warn', m => assert.fail(m));
  const { world, clock } = setup(true), broke = [], words = [], plates = [], gains = [];
  const hud = { beat() {}, tell() {}, broke: i => broke.push(i), bravery() {}, might() {}, judge() {} }, { word, power } = world.fx, { show } = world.dials;
  world.fx.word = (x, y, text, o) => { words.push(text); return word.call(world.fx, x, y, text, o); }; world.fx.power = (x, y, text, o) => { plates.push(text); return power.call(world.fx, x, y, text, o); };
  world.dials.show = (side, at, o) => { gains.push([side, o.text]); return show.call(world.dials, side, at, o); };
  for (const [events, before] of [
    [[{ beat: 0, key: 'd', side: 0, type: 'horn', into: 49, on: 'boulder', worked: 1, pool: [20, 20], breaks: [0, 0] }], { pool: [20, 20], breaks: [0, 0] }],
    [[{ beat: 0, key: 'w', side: 0, type: 'bellow', heard: ['r', 'd'], heal: 2, pool: [12, 20], breaks: [0, 0] }], { pool: [10, 20], breaks: [0, 0] }],
    [[{ beat: 0, key: 'r', side: 0, type: 'charge', path: [10, 11], slips: [], end: 'hit', target: 'e0', dmg: 4, gain: 1, broke: true, pool: [11, 21], breaks: [0, 1] }], { pool: [10, 4], breaks: [0, 0] }],
  ]) {
    world.clear(); plates.length = gains.length = 0;
    for (const [key, kind, side, hex] of [['w', 'wary', 0, 0], ['r', 'restless', 0, 9], ['d', 'dominant', 0, 48], ['e0', 'restless', 1, 12], ['e1', 'wary', 1, 30]]) world.add({ key, kind, side, hex });
    await run(world, clock, playback(world, hud, events, before));
    if (events[0].worked) { assert.deepEqual(plates, ['+' + boost('dominant', 1)]); assert.deepEqual(gains, []); }
    if (events[0].heal) { assert.deepEqual(plates, []); assert.deepEqual(gains, [[0, '+2']]); }
    if (events[0].broke) { assert.deepEqual(broke, [1]); assert.ok(!words.some(x => /broken/i.test(x)), 'the break is said over a beast'); }
  }
});

test('bellows in a row are heard together, and the bar only goes up while they last', async t => {
  t.mock.method(console, 'warn', m => assert.fail(m));
  for (const sure of [false, true]) {
    const { world, clock } = setup(true), bars = [], said = []; let both = 0;
    const hud = { beat() {}, tell: e => said.push(e.key), broke() {}, bravery: ([, n]) => bars.push(n), might() {}, judge() {} };
    world.clear();
    for (const [key, kind, hex] of [['e0', 'nimble', 12], ['e1', 'wary', 20], ['e2', 'wary', 30]]) world.add({ key, kind, side: 1, hex }).sure = sure;
    const call = (key, heard, n) => ({ beat: 1, key, side: 1, type: 'bellow', heard, heal: 5, pool: [20, n], breaks: [0, 0] });
    await run(world, clock, playback(world, hud, [call('e1', ['e0', 'e2'], 10), call('e2', ['e0', 'e1'], 15)], { pool: [20, 5], breaks: [0, 0] }), () => { if (world.get('e1').acts && world.get('e2').acts) both++; });
    assert.ok(both > 10, `together for ${both} frames`);
    assert.deepEqual(said, ['e1', 'e2']);
    assert.ok(bars.every((n, i) => !i || n >= bars[i - 1]) && bars.at(-1) === 15, bars.join());
  }
});

test('a wild one that encourages its side and one that gets enraged look and sound the same until it is certain what they are, and so do a taunt and a call', async t => {
  t.mock.method(console, 'warn', m => assert.fail(m));
  // everything that can be seen and heard of it, and how long each movement takes. bar: what the bar was told
  const watch = async (kind, event, sure, body) => {
    const { world, clock } = setup(body), seen = [], bar = [], hud = { beat() {}, tell() {}, broke() {}, bravery: (pool, breaks, o) => bar.push([pool[1], !!o?.quiet]), might() {}, judge() {} };
    for (const [key, k, side, hex] of [['e0', kind, 1, 12], ['e1', 'restless', 1, 30], ['e2', 'restless', 1, 34], ['r', 'restless', 0, 9]]) world.add({ key, kind: k, side, hex }).rest = 1e9;
    const a = world.get('e0'), note = (of, name, what = (...o) => o.filter(x => typeof x === 'string')) => { const was = of[name]; of[name] = (...o) => { seen.push([name, ...what(...o)]); return was.apply(of, o); }; };
    let provoked = false; const r = world.get('r'); Object.defineProperty(r, 'state', { get() { return this.now ?? null; }, set(x) { this.now = x; provoked ||= x === 'provoked'; } });      // it lets go of it when the round ends
    if (sure) a.reveal('');
    for (const n of ['word', 'power', 'motes', 'ring', 'waves', 'dust', 'steam']) note(world.fx, n);
    note(world, 'play'); note(world.dials, 'show', () => []); note(world.camera, 'shake'); note(world, 'perform', (x, clip) => [x.key, clip, bodyOf(x.kind, body).shown.clips[clip].ms]);
    await run(world, clock, playback(world, hud, [{ beat: 0, key: 'e0', side: 1, ...event, breaks: [0, 0] }], { pool: [20, 10], breaks: [0, 0] }));
    return { seen, bar, raging: a.raging, provoked };
  };
  const heals = { type: 'bellow', heard: ['e1'], heal: 1, pool: [20, 11] }, rages = { type: 'enrage', pool: [20, 10] };
  for (const body of [true, false]) {
    const [a, b, full] = [await watch('wary', heals, false, body), await watch('dominant', rages, false, body), await watch('wary', { ...heals, heal: 0, pool: [20, 10] }, false, body)];
    assert.ok(a.seen.some(x => x[0] === 'word') && a.seen.some(x => x[0] === 'play'), 'nobody noticed it');
    assert.deepEqual(a.seen, b.seen); assert.deepEqual(a.seen, full.seen);
    assert.ok(!a.seen.some(x => ['motes', 'ring', 'show', 'power'].includes(x[0])), 'something gives it away');
    // the number is right at once, and nothing calls attention to it
    assert.equal(a.bar.at(-1)[0], 11); assert.ok(a.bar.find(([n]) => n === 11)[1]); assert.ok(b.raging && !a.raging);
    const [c, d] = [await watch('wary', heals, true, body), await watch('dominant', rages, true, body)];
    assert.ok(c.seen.some(x => x[0] === 'motes') && c.seen.some(x => x[0] === 'show'), 'it is certain, and nobody sees what it gives');
    assert.deepEqual(c.seen.filter(x => x[0] === 'perform' && x[2] === 'recover').map(x => x[1]), ['e1'], 'only whoever hears it takes heart');
    const word = x => x.seen.find(y => y[0] === 'word')?.[1]; assert.equal(new Set([a, c, d].map(word)).size, 3);
    // mocking somebody, and working itself up
    const mocks = { type: 'taunt', path: [], target: 'r', pool: [20, 10] }, works = { type: 'chatter', worked: 1, pool: [20, 10] };
    const [e, f] = [await watch('cheeky', mocks, false, body), await watch('territorial', works, false, body)];
    assert.ok(e.seen.some(x => x[0] === 'word') && e.seen.some(x => x[0] === 'play' && x[1] === 'yip'), 'nobody noticed it'); assert.deepEqual(e.seen, f.seen);
    assert.ok(!e.seen.some(x => x[0] === 'power' || x[1] === 'r'), 'something gives it away'); assert.ok(!e.provoked);
    const [g, h] = [await watch('cheeky', mocks, true, body), await watch('territorial', works, true, body)];
    assert.ok(g.provoked && g.seen.some(x => x[1] === 'r'), 'it is certain, and nobody sees whom it mocks'); assert.ok(h.seen.some(x => x[0] === 'power'), 'it is certain, and nobody sees that it hits harder'); assert.notEqual(word(g), word(e));
  }
});

// every part of a sound, as [when it is loudest, how loud]
const parts = name => { const out = [], hear = ({ at = 0, attack = 0.005, gain = 0.5 }) => out.push([at + attack, gain]); SOUNDS[name].play({ tone: hear, noise: hear }, 1); return out; };
const loudest = name => parts(name).sort((a, b) => b[1] - a[1])[0][0];

test('breaking the herd climbs and bursts, being broken hits and fades, and both last the same at any speed', async t => {
  t.mock.method(console, 'warn', m => assert.fail(m));
  assert.ok(Math.abs(loudest('break') - 0.46) < 0.01 && loudest('broken') < 0.01);
  const { world, clock, heard } = setup(true), { update } = world, lasts = { break: [], broken: [] };
  for (const speed of [0.6, 1, 2]) for (const [name, key, foe] of [['break', 'r', 'e0'], ['broken', 'e0', 'r']]) {
    const side = +(key === 'e0'), pool = side ? [15, 21] : [11, 21], breaks = side ? [1, 0] : [0, 1], before = side ? { pool: [4, 20], breaks: [0, 0] } : { pool: [10, 4], breaks: [0, 0] };
    let real = 0, sign, burst, end;      // real time, which is what a sound runs on
    world.clear(); heard.clear(); clock.speed = speed;
    world.add({ key: 'r', kind: 'restless', side: 0, hex: side ? 12 : 9 }); world.add({ key: 'e0', kind: 'restless', side: 1, hex: side ? 9 : 12 });
    world.update = (dt, ms) => { real += ms; return update(dt, ms); };
    const perform = world.perform; world.perform = (a, clip, o) => { if (clip === 'stagger') burst ??= real; return perform(a, clip, o); };
    clock.wait = ms => { const mine = burst !== undefined && end === undefined; if (mine) end = null; return clock.tween(ms).then(() => { if (mine) end = real; }); };      // the first wait after the burst is the break's own
    const hud = { beat() {}, tell() {}, bravery() {}, might() {}, judge() {}, broke: i => { assert.equal(i, 1 - side); sign = real; } };
    await run(world, clock, playback(world, hud, [{ beat: 0, key, side, type: 'charge', path: [10, 11], slips: [], end: 'hit', target: foe, dmg: 4, gain: 1, broke: true, pool, breaks }], before));
    world.perform = perform; world.update = update; delete clock.wait;
    assert.ok(heard.has(name) && !heard.has(name === 'break' ? 'broken' : 'break'));
    assert.ok(Math.abs(burst - sign - (side ? 0 : 460)) <= 48, `${name} bursts ${burst - sign} ms after its sign, at speed ${speed}`);
    lasts[name].push(end - sign);
  }
  for (const [name, l] of Object.entries(lasts)) assert.ok(Math.min(...l) > 1500 && Math.max(...l) - Math.min(...l) < 70, `${name} takes ${l}`);
});
