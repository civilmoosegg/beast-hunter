// The signs a player reads during a round: who goes first, who hits harder, and that a break belongs to the whole side.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newFight, playRound, kindOf, KINDS } from '../src/rules/index.js';
import { playback, lineUp } from '../src/cues/index.js';
import { rng, randomChoice, HERDS, SQUADS } from './helpers.js';
import { setup, run } from './stage.js';

test('on the first beat your beasts wear the order they act in, and a wild one never does', async t => {
  t.mock.method(console, 'warn', m => assert.fail(m));
  const rand = rng(9), { world, clock } = setup(true), silent = { beat() {}, tell() {}, broke() {}, bravery() {}, might() {} }; let seen = 0;
  for (let i = 0; i < 12; i++) {
    const s = newFight(HERDS[(i * 13) % HERDS.length], SQUADS[(i * 5) % SQUADS.length]), mine = randomChoice(s, rand), popped = [], turn = world.fx.turn;
    world.clear();
    mine.forEach(m => world.add({ key: m.id, kind: kindOf(m.id), side: 0, hex: m.pos })); s.wild.forEach(w => world.add({ key: w.key, kind: w.kind, side: 1, hex: w.pos }));
    const before = { pool: [...s.pool], breaks: [...s.breaks] }, events = playRound(s, mine), acted = events.filter(e => e.beat === 0 && e.side === 0 && e.type !== 'peck').map(e => e.key);
    lineUp(world);
    assert.deepEqual(world.side(0).filter(a => a.turn).sort((a, b) => a.turn - b.turn).map(a => a.key), [...mine.map(m => m.id)].sort((a, b) => KINDS[kindOf(a)].order - KINDS[kindOf(b)].order));
    assert.ok(world.side(1).every(a => !a.turn));
    world.fx.turn = (x, y, n, o) => { popped.push(n); assert.ok(world.side(1).every(a => !a.turn)); return turn(x, y, n, o); };
    await run(world, clock, playback(world, silent, events, before));
    world.fx.turn = turn;
    // the numbers go in order, and they are the order the rules really followed
    assert.deepEqual(popped, acted.map((_, n) => n + 1)); seen += popped.length;
    assert.ok([...world.actors.values()].every(a => !a.turn && !a.spends));
  }
  assert.ok(seen > 30);
});

test('a break is said once for the whole side, and hitting harder never looks like bravery', async t => {
  t.mock.method(console, 'warn', m => assert.fail(m));
  const { world, clock } = setup(true), broke = [], words = [], plates = [], gains = [];
  const hud = { beat() {}, tell() {}, broke: i => broke.push(i), bravery() {}, might() {} }, { word, power } = world.fx, { show } = world.dials;
  world.fx.word = (x, y, text, o) => { words.push(text); return word.call(world.fx, x, y, text, o); }; world.fx.power = (x, y, text, o) => { plates.push(text); return power.call(world.fx, x, y, text, o); };
  world.dials.show = (side, at, o) => { gains.push([side, o.text]); return show.call(world.dials, side, at, o); };
  for (const [events, before] of [
    [[{ beat: 0, key: 'w', side: 0, type: 'bellow', roar: 1, pool: [20, 20], breaks: [0, 0] }], { pool: [20, 20], breaks: [0, 0] }],
    [[{ beat: 0, key: 'w', side: 0, type: 'bellow', heal: 2, pool: [12, 20], breaks: [0, 0] }], { pool: [10, 20], breaks: [0, 0] }],
    [[{ beat: 0, key: 'r', side: 0, type: 'charge', path: [10, 11], slips: [], end: 'hit', target: 'e0', dmg: 4, gain: 1, broke: true, pool: [11, 21], breaks: [0, 1] }], { pool: [10, 4], breaks: [0, 0] }],
  ]) {
    world.clear(); plates.length = gains.length = 0;
    for (const [key, kind, side, hex] of [['w', 'wary', 0, 0], ['r', 'restless', 0, 9], ['e0', 'restless', 1, 12], ['e1', 'wary', 1, 30]]) world.add({ key, kind, side, hex });
    await run(world, clock, playback(world, hud, events, before));
    if (events[0].roar) { assert.deepEqual(plates, ['+1']); assert.deepEqual(gains, []); }
    if (events[0].heal) { assert.deepEqual(plates, []); assert.deepEqual(gains, [[0, '+2']]); }
    if (events[0].broke) { assert.deepEqual(broke, [1]); assert.ok(!words.some(x => /broken/i.test(x)), 'the break is said over a beast'); }
  }
});
