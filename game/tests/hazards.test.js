// Brambles: what they hurt, what breaks them, and that nothing about them is unfair or a secret but where one takes root.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, KINDS, TUNE, anyBattle, kindOf, lanesOn, mapOf, newFight, playRound, stampede, strew, unsuspecting, waysOf } from '../src/rules/index.js';
import { HERDS as ROAD } from '../src/core/road.js';
import { rng, randomChoice, randomTurn, follow, SQUADS, ENOUGH } from './helpers.js';

const { of: HERD, area } = ROAD.hard1, map = mapOf(area), at = (c, r) => r * map.cols + c;
const ROUNDS = [];
{
  const rand = rng(23);
  for (let i = 0; i < 260; i++) {
    const s = newFight(i % 2 ? HERD : ['restless', 'cheeky', 'territorial', 'finisher', 'scavenger'], SQUADS[(i * 7) % SQUADS.length], { area, limit: ENOUGH });
    while (!s.over) {
      strew(s, rand);
      const mine = randomChoice(s, rand), turn = randomTurn(s, mine, rand), before = structuredClone(s), events = playRound(s, mine, turn);
      ROUNDS.push({ before, mine, turn, events, after: structuredClone(s), kind: Object.fromEntries([...s.wild.map(w => [w.key, w.kind]), ...mine.map(m => [m.id, kindOf(m.id)])]) });
    }
  }
}
const rolls = ROUNDS.flatMap(r => r.events.filter(e => e.type === 'roll').map(e => [e, r])), hits = rolls.flatMap(([e, r]) => e.hits.map(h => [h, r, e]));
// the way that goes through one place in one direction. A board of its own: who stands where, and one bramble
const way = (d, p) => waysOf(area)[d].find(w => w.includes(p));
const board = (wild, mine, bramble) => { const s = newFight(wild.map(w => w[0]), mine.map(m => m[0]), { area }); s.wild.forEach((w, i) => { w.pos = at(...wild[i].slice(1)); }); s.brambles = [{ root: 0, ...bramble }]; return { s, events: playRound(s, mine.map(([id, c, r]) => ({ id, pos: at(c, r) }))) }; };

test('as the round starts, before anybody acts, each of them crosses the whole map once', () => {
  let whole = 0;
  for (const { before, events, after } of ROUNDS) {
    const crossing = events.filter(e => e.type === 'roll' && e.way.length); assert.ok(events.slice(0, crossing.length).every(e => crossing.includes(e) || e.type === 'peck'), 'somebody acted before');
    assert.equal(new Set(crossing.map(e => e.bramble)).size, crossing.length);
    for (const e of crossing) { const { way } = before.brambles[e.bramble]; assert.deepEqual(e.way, way.slice(0, e.way.length)); if (e.end === 'out' && !after.over) { whole++; assert.equal(e.way.length, way.length); } }
    if (!after.over) assert.equal(crossing.length, before.brambles.length);
  }
  assert.ok(whole > 100);
});

test('they come from every side, in a straight line from one edge to another, and between all of them they pass every place', () => {
  const passed = new Set(); assert.equal(waysOf(area).length, 6);
  waysOf(area).forEach((ways, d) => { assert.ok(ways.length > 3); for (const w of ways) { w.forEach((p, i) => { passed.add(p); assert.equal(map.next[p][d], w[i + 1] ?? -1); }); assert.equal(map.next[w[0]][(d + 3) % 6], -1); } });
  assert.equal(passed.size, map.cells);
});

test('it takes the same from anybody, a brace breaks it, whoever leaps is never hurt, and whoever is not on the ground never meets it', () => {
  const seen = { hurt: 0, held: 0, leaps: 0, immune: 0 };
  for (const [h, r, e] of hits) {
    const K = KINDS[r.kind[h.target]];
    assert.ok(!K.hovers, 'it reached somebody that hovers');
    if (K.leaps) { seen.leaps++; assert.deepEqual(h, { after: h.after, target: h.target, leaps: true }); } else if (h.guard) { seen.held++; assert.ok(K.braces && h.dmg === 0 && e.end === 'held'); } else if (h.immune) seen.immune++; else { seen.hurt++; assert.equal(h.dmg, TUNE.thorns); }
  }
  for (const k of ['hurt', 'held', 'leaps']) assert.ok(seen[k] > 40, `${k}: ${seen[k]}`);
  for (const r of ROUNDS) follow(r, (e, { air }) => { if (e.type === 'roll') for (const h of e.hits) assert.ok(!air.has(h.target), 'it reached somebody in the air'); });
});

test('a brace is still up after a bramble', () => {
  const { events } = board([['wary', 3, 5], ['wary', 4, 5]], [['w', 10, 8]], { way: way(0, at(3, 5)) }), e = events.find(x => x.type === 'roll' && x.hits.length);
  assert.deepEqual([e.end, e.hits[0].guard, e.hits[0].spent], ['held', 'held', undefined]); assert.ok(!events.some(x => x.type === 'back'), 'it cowers');
});

test('nobody wins bravery for what a bramble takes', () => {
  for (const { before, events } of ROUNDS) events.forEach((e, i) => {
    if (e.type !== 'roll' || e.broke) return;
    const had = i ? events[i - 1].pool : before.pool; for (const side of [0, 1]) assert.ok(e.pool[side] <= had[side]);
  });
});

test('trees and boulders break it, wherever they are by then, and it never goes through one', () => {
  let crashed = 0;
  for (const r of ROUNDS) follow(r, (e, { map: now }) => {
    if (e.type !== 'roll') return;
    if (e.end === 'crash') { crashed++; assert.ok(now.solid(e.into)); if (e.way.length) assert.equal(e.way.at(-1), e.into); }
    for (const p of e.way.slice(0, e.end === 'crash' ? -1 : undefined)) assert.ok(!now.solid(p), 'it went through something');
  });
  assert.ok(crashed > 40);
  // the ship can put one on what took root
  const s = newFight(['wary', 'wary'], ['r'], { area }), mine = [{ id: 'r', pos: at(0, 8) }], free = w => w.every(p => !map.solid(p) && !map.burrows.includes(p));
  let done = 0;
  for (const w of waysOf(area).flat().filter(free)) w.forEach((spot, n) => {
    s.brambles = [{ way: w, root: n + 1 }]; if (playRound(structuredClone(s), mine)[0].end !== 'root') return;
    const i = s.solids.findIndex(p => map.dist(p, spot) <= TUNE.haul); if (i < 0) return;
    const events = playRound(structuredClone(s), mine, { act: { type: 'haul', target: i, to: spot } });
    if (events.some(e => e.type === 'haul')) { done++; assert.ok(events.some(e => e.type === 'roll' && !e.way.length && (e.end === 'crash' || e.at === spot))); }
  });
  assert.ok(done > 0);
});

test('one that takes root stays there for the rest of the round, hurts whoever steps on it, and is gone by the next', () => {
  let rooted = 0, stepped = 0;
  for (const { events } of ROUNDS) {
    const there = new Map();
    for (const e of events) if (e.type === 'roll') {
      if (e.at !== undefined) { stepped++; assert.equal(e.at, there.get(e.bramble)); }
      if (e.end === 'root' && e.way.length) { rooted++; there.set(e.bramble, e.way.at(-1)); assert.ok(!map.burrows.includes(e.way.at(-1)), 'over a burrow'); } else if (e.end !== 'root') there.delete(e.bramble);
    }
  }
  assert.ok(rooted > 40 && stepped > 5, `${rooted} ${stepped}`);
});

test('about three in ten are sent to take root, and nobody can tell which', () => {
  const rand = rng(4), s = newFight(HERD, SQUADS[0], { area }); let roots = 0, all = 0; const from = new Set();
  for (let i = 0; i < 3000; i++) {
    strew(s, rand); assert.equal(s.brambles.length, AREAS[area].brambles); assert.equal(new Set(s.brambles.map(b => b.way[0])).size, s.brambles.length, 'two come in at the same place');
    assert.equal(new Set(s.brambles.map(b => [...b.way].sort().join())).size, s.brambles.length, 'two on the same line');
    for (const b of s.brambles) { all++; roots += b.root > 0; assert.ok(b.root <= b.way.length); from.add(map.next[b.way[0]].indexOf(b.way[1])); }
  }
  assert.ok(Math.abs(roots / all - TUNE.roots) < 0.03); assert.equal(from.size, 6);
  assert.ok(unsuspecting(s).brambles.every(b => !b.root));
});

test('a thrower comes down somewhere even when there is no room beside the few things that stand there', () => {
  let far = 0;
  for (const r of [0, 1, 2, 3]) {
    const s = newFight(['restless', 'restless', 'wary', 'wary'], ['t', 'w', 'd'], { area }); s.solids = [0, map.cols - 1]; s.wild.forEach((w, i) => { w.pos = [1, map.cols, map.cols - 2, 2 * map.cols - 1][i]; });
    for (const e of playRound(s, [{ id: 't', pos: at(4 + r % 2, 1) }, { id: 'w', pos: at(2, 1) }, { id: 'd', pos: at(3, 2) }])) if (e.type === 'land') { assert.ok(Number.isInteger(e.path[0])); far += !s.solids.some(p => map.dist(p, e.path[0]) === 1); }
    assert.ok([...s.wild, ...[]].every(w => Number.isInteger(w.pos)));
  }
});

// a stampede over a board of its own. Way 0 is from left to right, with its middle on row r
const field = mapOf('meadow'), on = lanesOn(field);
const stampedes = (wild, mine, r, solids = [[0, 0]]) => { const s = newFight(wild.map(w => w[0]), mine.map(m => m[0]), { area: 'meadow' }); s.wild.forEach((w, i) => { w.pos = at(...wild[i].slice(1)); }); s.solids = solids.map(p => at(...p)); s.lane = { way: 0, mid: on.spot(at(0, r)).y }; const before = structuredClone(s); return { s, before, e: playRound(s, mine.map(([id, c, q]) => ({ id, pos: at(c, q) })))[0] }; };

test('a stampede comes once, in a round nobody chose, along a lane that crosses the middle of the map and is there to be seen', () => {
  const rand = rng(8), ways = new Set();
  for (let i = 0; i < 300; i++) {
    const comes = 1 + i % 3, s = newFight(['wary', 'restless'], SQUADS[0], { area: 'meadow', hazard: { stampede: comes } });
    for (s.round = 1; s.round < 6; s.round++) { strew(s, rand); assert.equal(!!s.lane, s.round === comes); assert.deepEqual(s.brambles, []); if (s.lane) { ways.add(s.lane.way); assert.ok([...Array(field.cells).keys()].some(p => field.dist(p, field.cells >> 1) <= 1 && on.columnOf(s.lane, p) === 1)); const { from, to } = on.ends(s.lane); assert.ok(to - from > 6); } }
  }
  assert.ok(ways.size > 50);
});

test('it runs over both sides alike before anybody acts, throws them out of the lane, and nobody wins anything for it', () => {
  const { s, before, e } = stampedes([['wary', 6, 4], ['restless', 8, 5], ['dominant', 8, 0]], [['r', 3, 4], ['w', 1, 3], ['v', 4, 5]], 4), hurt = stampede.STAMPEDE.hurt, by = Object.fromEntries(e.hits.map(h => [h.target, h]));
  assert.equal(e.type, 'overrun'); assert.deepEqual(e.hits.map(h => h.target), ['w', 'r', 'e0', 'e1'], 'in the order it gets to them, and never whoever flies');
  assert.deepEqual([by.r.dmg, by.e1.dmg, by.w.dmg, by.w.guard, by.e0.guard], [hurt, hurt, hurt + TUNE.shatter, 'broken', 'broken']);
  for (const h of e.hits) { assert.ok(on.columnOf(e.lane, h.from) >= 0 && on.columnOf(e.lane, h.to) < 0); }
  assert.deepEqual(e.pool, before.pool.map((n, side) => n - e.hits.filter(h => (h.target[0] === 'e') === !!side).reduce((a, h) => a + h.dmg, 0)));
  strew(s, rng(1)); assert.equal(s.lane, null, 'it came twice');
});

test('a tree or a boulder stops its column and shelters whoever is behind it, and a nimble one gets into a burrow', () => {
  const behind = stampedes([['restless', 9, 0]], [['r', 6, 4], ['d', 6, 5], ['w', 2, 4]], 4, [[4, 4]]).e;
  assert.deepEqual(behind.hits.map(h => h.target), ['w', 'd']); assert.equal(behind.moves[1].into, at(4, 4)); assert.ok(behind.moves[0].into === undefined && behind.moves[2].into === undefined);
  const dug = stampedes([['restless', 9, 0]], [['p1', 6, 4], ['p3', 3, 4], ['w', 2, 8]], 4).e, [cheeky, nimble] = dug.hits;
  assert.ok(nimble.burrow && nimble.dmg === undefined && field.burrows.includes(nimble.to)); assert.equal(cheeky.dmg, stampede.STAMPEDE.hurt + TUNE.frail);
});

test('a random battle is four beasts, sometimes of any species, and sometimes with a single bramble or a single stampede, never both', () => {
  const rand = rng(12), n = 4000, seen = { any: 0, brambles: 0, stampede: 0 }, kinds = new Set(), rounds = new Set();
  for (let i = 0; i < n; i++) {
    const { herd, hazard } = anyBattle('meadow', rand); assert.equal(herd.length, TUNE.random.field); assert.ok(new Set(herd).size > 1 && herd.some(k => !KINDS[k].supports)); herd.forEach(k => kinds.add(k));
    seen.any += herd.some(k => KINDS[k].species !== 'bison'); assert.ok(Object.keys(hazard).length < 2); for (const k in hazard) seen[k]++;
    if (hazard.stampede) rounds.add(hazard.stampede);
    const s = newFight(herd, SQUADS[0], { area: 'meadow', hazard }); strew(s, rand); assert.equal(s.brambles.length, hazard.brambles ? 1 : 0);
  }
  assert.deepEqual(kinds, new Set(Object.keys(KINDS))); assert.deepEqual(rounds, new Set(TUNE.random.comes));
  assert.ok(Math.abs(seen.any / n - TUNE.random.mixed) < 0.04 && Math.abs(seen.brambles / n - TUNE.random.bramble) < 0.04 && Math.abs(seen.stampede / n - TUNE.random.stampede) < 0.04, JSON.stringify(seen));
});

test('only the grounds that say so have brambles, and the same choices always give the same round', () => {
  const s = newFight(HERD, SQUADS[0], { area: 'meadow' }); strew(s, rng(1)); assert.deepEqual(s.brambles, []);
  for (const r of ROUNDS.slice(0, 200)) assert.deepEqual(playRound(structuredClone(r.before), r.mine, r.turn), r.events);
});
