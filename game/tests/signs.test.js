// The signs a player reads during a round: who goes first, who hits harder, and that a break belongs to the whole side.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newFight, playRound, kindOf, boost, KINDS } from '../src/rules/index.js';
import { playback, lineUp } from '../src/cues/index.js';
import { SOUNDS } from '../src/audio/sounds.js';
import { bodyOf } from '../src/body/index.js';
import { rng, randomChoice, randomNames, HERDS, SQUADS } from './helpers.js';
import { setup, run } from './stage.js';

test('on the first beat your beasts wear the order they act in, and a wild one only the one of the name you gave it', async t => {
  t.mock.method(console, 'warn', m => assert.fail(m));
  const rand = rng(9), { world, clock } = setup(true), silent = { beat() {}, tell() {}, broke() {}, bravery() {}, might() {}, judge() {} }; let seen = 0, wild = 0;
  for (let i = 0; i < 12; i++) {
    const s = newFight(HERDS[(i * 13) % HERDS.length], SQUADS[(i * 5) % SQUADS.length]), mine = randomChoice(s, rand), popped = [], turn = world.fx.turn, names = s.names = i % 3 ? randomNames(s, rand) : {}, said = a => KINDS[a.side ? names[a.key] : a.kind];
    world.clear();
    mine.forEach(m => world.add({ key: m.id, kind: kindOf(m.id), side: 0, hex: m.pos })); s.wild.forEach(w => world.add({ key: w.key, kind: w.kind, side: 1, hex: w.pos }));
    const before = { pool: [...s.pool], breaks: [...s.breaks] }, events = playRound(s, mine);
    lineUp(world, names);
    const worn = Object.fromEntries([...world.actors.values()].map(a => [a.key, a.turn])), acted = events.filter(e => e.beat === 0 && worn[e.key] && !['peck', 'counter'].includes(e.type)).map(e => worn[e.key]);
    assert.deepEqual(world.side(0).filter(a => a.turn).sort((a, b) => a.turn - b.turn).map(a => a.key), [...mine.map(m => m.id)].sort((a, b) => KINDS[kindOf(a)].order - KINDS[kindOf(b)].order));
    // all of them, by what the player takes them for. One without a name wears nothing, and a wrong name wears the wrong number
    const order = [...world.actors.values()].filter(said).sort((a, b) => said(a).order - said(b).order || a.side - b.side).map(a => a.key);
    assert.deepEqual(order.map(k => worn[k]), order.map((_, n) => n + 1)); wild += world.side(1).filter(a => a.turn).length;
    assert.ok(world.side(1).every(a => !!a.turn === !!names[a.key]));
    world.fx.turn = (x, y, n, o) => { popped.push(n); return turn(x, y, n, o); };
    await run(world, clock, playback(world, silent, events, before));
    world.fx.turn = turn;
    // each one loses its number when it really acts. They only go in order if every name was right
    assert.deepEqual(popped, acted); seen += popped.length;
    if (s.wild.every(w => !names[w.key] || names[w.key] === w.kind)) assert.deepEqual(popped, popped.map((_, n) => n + 1));
    assert.ok([...world.actors.values()].every(a => !a.turn && !a.spends));
  }
  assert.ok(seen > 30 && wild > 8);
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

test('a wild one that encourages its side and one that gets enraged look and sound the same until it is certain what they are', async t => {
  t.mock.method(console, 'warn', m => assert.fail(m));
  // everything that can be seen and heard of it, and how long each movement takes. bar: what the bar was told
  const watch = async (kind, event, sure, body) => {
    const { world, clock } = setup(body), seen = [], bar = [], hud = { beat() {}, tell() {}, broke() {}, bravery: (pool, breaks, o) => bar.push([pool[1], !!o?.quiet]), might() {}, judge() {} };
    for (const [key, k, side, hex] of [['e0', kind, 1, 12], ['e1', 'restless', 1, 30], ['e2', 'restless', 1, 34], ['r', 'restless', 0, 9]]) world.add({ key, kind: k, side, hex }).rest = 1e9;
    const a = world.get('e0'), note = (of, name, what = (...o) => o.filter(x => typeof x === 'string')) => { const was = of[name]; of[name] = (...o) => { seen.push([name, ...what(...o)]); return was.apply(of, o); }; };
    if (sure) a.reveal('');
    for (const n of ['word', 'power', 'motes', 'ring', 'waves', 'dust', 'steam']) note(world.fx, n);
    note(world, 'play'); note(world.dials, 'show', () => []); note(world.camera, 'shake'); note(world, 'perform', (x, clip) => [x.key, clip, bodyOf(x.kind, body).shown.clips[clip].ms]);
    await run(world, clock, playback(world, hud, [{ beat: 0, key: 'e0', side: 1, ...event, breaks: [0, 0] }], { pool: [20, 10], breaks: [0, 0] }));
    return { seen, bar, raging: a.raging };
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
    const word = x => x.seen.find(y => y[0] === 'word')[1]; assert.equal(new Set([a, c, d].map(word)).size, 3);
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
