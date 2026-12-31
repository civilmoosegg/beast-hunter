// The stampede: which lane the herd takes, what stops it, what each tool does, and that every one of them ends.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER, STATS, TUNE, KINDS, stampede as S } from '../src/rules/index.js';
import { rng } from './helpers.js';

const { STAMPEDE, range } = S, at = (c, r) => r * range.cols + c, IDS = ROSTER.map(b => b.id);
const pick = (l, rand) => l[Math.floor(rand() * l.length)];
function someone(rand, n = STAMPEDE.field) {
  const ids = [...IDS], who = [], where = new Set();
  while (who.length < n) who.push(...ids.splice(Math.floor(rand() * ids.length), 1));
  while (where.size < n) { const p = Math.floor(rand() * range.cells); if (S.canStand(p)) where.add(p); }
  return S.newStampede(who, [...where]);
}
// Everybody on the middle row, on bare ground unless it says otherwise. Way 0 is from left to right
function field(who, solids = []) {
  const s = S.newStampede(Object.keys(who), Object.values(who));
  s.solids = solids.map(([what, pos, left = STAMPEDE.lasts[what]]) => ({ what, pos, left }));
  const lane = { way: 0, mid: S.spot(at(0, 6)).y };
  s.lane = lane; s.fronts = [0, 1, 2].map(() => ({ at: -0.5, held: 0 }));
  return s;
}
const go = (s, ...acts) => { const all = acts.map(a => S.use(s, a)), { round } = s; while (!s.over && s.round === round) all.push(...S.beat(s)); return all; };
const hits = (events, key) => events.filter(e => e.type === 'trample' && (!key || e.key === key));

test('the lane is straight, three columns wide, and with nothing in the way it always catches two of those on the ground', () => {
  for (let seed = 1; seed < 150; seed++) {
    const rand = rng(seed), s = someone(rand); s.solids = [];
    const ground = s.mine.filter(u => !KINDS[u.kind].flies), { lane } = S.plan(s, rand);
    assert.ok(ground.filter(u => S.columnOf(lane, u.pos) >= 0).length >= 2, `seed ${seed}`);
    for (let p = 0; p < range.cells; p++) assert.ok([-1, 0, 1, 2].includes(S.columnOf(lane, p)));
    // and the herd gets to the other side before the round is over
    const last = Math.max(...Array.from({ length: range.cells }, (_, p) => p).filter(p => S.columnOf(lane, p) >= 0).map(p => S.along(lane, p)));
    assert.ok(s.fronts[0].at + STAMPEDE.pace * (STAMPEDE.beats - STAMPEDE.comes) >= last, `seed ${seed}: it falls short`);
  }
});

test('what the plan says will happen is what happens when the player does nothing, and planning changes nobody', () => {
  for (let seed = 1; seed < 120; seed++) {
    const rand = rng(seed), s = someone(rand), before = JSON.stringify([s.mine, s.solids, s.bravery]);
    s.bravery = 1e6; const e = S.plan(s, rand); s.bravery = STAMPEDE.bravery;
    assert.equal(JSON.stringify([s.mine, s.solids, s.bravery]), before);
    s.bravery = 1e6; s.repaired = -1e6;
    assert.deepEqual(hits(go(s)).map(x => x.key).sort(), [...e.after].sort(), `seed ${seed}`);
  }
});

test('nobody runs on the first beat. Then the front goes the same way every beat, and hurts each one once and throws it out of the lane', () => {
  const s = field({ r: at(2, 6), d: at(12, 6) }), { lane } = s, events = go(s);
  assert.deepEqual(events.filter(e => e.type === 'rush').map(e => e.beat), [1, 2, 3, 4]);
  assert.deepEqual(hits(events).map(e => [e.key, e.beat, e.dmg]), [['r', 1, STAMPEDE.hurt], ['d', 3, STAMPEDE.hurt]]);
  for (const u of s.mine) assert.equal(S.columnOf(lane, u.pos), -1);
  assert.equal(s.bravery, STAMPEDE.bravery - 2 * STAMPEDE.hurt);
});

test('an obstacle holds only its own column, for as many beats as it lasts, and keeps its cracks', () => {
  // it stands two places in, so it is met on the first beat of running
  for (const [what, beats] of Object.entries(STAMPEDE.lasts)) {
    const s = field({ r: at(3, 6), d: at(3, 5) }, [[what, at(2, 6)]]), events = go(s), runs = STAMPEDE.beats - STAMPEDE.comes;
    assert.equal(hits(events, 'd')[0]?.beat, 1, `${what}: beside it nobody is safe`);
    assert.equal(hits(events, 'r')[0]?.beat, beats < runs ? 1 + beats : undefined, `${what}: behind it, until it breaks`);
    assert.equal(s.solids[0].left, Math.max(0, beats - runs), what);
  }
  assert.ok(STAMPEDE.lasts.boulder > STAMPEDE.lasts.tree && STAMPEDE.lasts.tree > STAMPEDE.lasts.stone);
});

test('whoever flies is never touched, and a nimble one gets into a burrow, once a round. The others are hurt by what they are', () => {
  const s = field({ v: at(3, 6), p1: at(4, 6), p2: at(5, 6), w: at(6, 6), s: at(8, 6) }), events = go(s);
  assert.deepEqual(events.filter(e => e.type === 'slip').map(e => e.key), ['p1']);
  assert.ok(range.burrows.includes(s.mine.find(u => u.key === 'p1').pos));
  const takes = id => { const k = KINDS[ROSTER.find(b => b.id === id).kind]; return STAMPEDE.hurt + (k.frail ? TUNE.frail : 0) + (k.braces ? TUNE.shatter : 0); };
  assert.deepEqual(hits(events).map(e => [e.key, e.dmg]), ['p2', 'w', 's'].map(id => [id, takes(id)])); assert.ok(takes('w') > takes('s'));
});

test('whoever flies close by or gets into a burrow may be kicked: it hurts as much, once a round, and nobody moves', () => {
  const who = { v: at(3, 6), p1: at(4, 6), r: at(6, 6) }, all = Object.keys(who), s = field(who); s.kicks = all;
  const events = go(s), kicks = events.filter(e => e.type === 'kick');
  assert.deepEqual(kicks.map(e => e.key).sort(), ['p1', 'v'], 'whoever is run over isn\'t kicked too');
  assert.deepEqual(kicks.map(e => [e.key, e.dmg]).sort(), [['p1', STAMPEDE.hurt + (KINDS.nimble.frail ? TUNE.frail : 0)], ['v', STAMPEDE.hurt]]);
  assert.equal(s.mine[0].pos, who.v); assert.ok(range.burrows.includes(s.mine[1].pos));
  const far = field({ v: at(3, 1) }); far.kicks = ['v']; assert.ok(!go(far).some(e => e.type === 'kick'), 'they run too far away');
});

test('who will be kicked is chance, about half of the time, and nothing the player can see gives it away', () => {
  let told = 0; const N = 300;
  for (let seed = 1; seed <= N; seed++) {
    const rand = rng(seed), s = someone(rand), e = S.plan(s, rand); told += s.kicks.length / s.mine.length;
    assert.ok(!JSON.stringify(e).includes('kick')); assert.deepEqual(S.unsuspecting(s).kicks, []);
    assert.deepEqual(S.doomed(S.unsuspecting(s)), e.after);
  }
  assert.ok(Math.abs(told / N - STAMPEDE.kick) < 0.06, `${told / N}`);
});

test('a burrow falls in once it has been used up, and then nobody gets into it', () => {
  const s = field({ p1: at(4, 6), r: at(8, 0) }), used = [];
  for (let i = 0; i < range.burrows.length * STAMPEDE.digs + 1; i++) {
    s.repaired = 0; s.bravery = STAMPEDE.bravery; s.mine[0].pos = at(4, 6); s.lane = { way: 0, mid: S.spot(at(0, 6)).y }; s.fronts = [0, 1, 2].map(() => ({ at: -0.5, held: 0 }));
    const e = go(s).find(x => x.type === 'slip'); if (e) used.push(e.to);
  }
  const fits = range.burrows.filter(b => S.columnOf({ way: 0, mid: S.spot(at(0, 6)).y }, b) < 0);
  assert.equal(used.length, fits.length * STAMPEDE.digs); for (const b of fits) assert.equal(used.filter(x => x === b).length, STAMPEDE.digs);
});

test('the herd breaks any burrow it runs over, and it doesn\'t stop anybody', () => {
  const hole = at(10, 5), s = field({ r: at(12, 5), p1: at(0, 0) }), { lane } = s, events = go(s), caves = events.filter(e => e.type === 'cave');
  assert.ok(range.burrows.includes(hole) && S.columnOf(lane, hole) >= 0);
  assert.deepEqual(caves.map(e => e.pos), [hole], 'only the one in the lane'); assert.equal(s.burrows.find(b => b.pos === hole).left, 0);
  assert.equal(hits(events, 'r').length, 1); assert.ok(!go(Object.assign(s, { lane, fronts: [0, 1, 2].map(() => ({ at: -0.5, held: 0 })) })).some(e => e.type === 'cave'), 'it can only fall in once');
});

test('a tazed column stands still for a while, and the others don\'t', () => {
  const s = field({ r: at(3, 6), d: at(3, 5) }), k = S.columnOf(s.lane, at(3, 6)), events = go(s, { type: 'taze', target: k });
  assert.equal(hits(events, 'd')[0].beat, 1); assert.equal(hits(events, 'r')[0].beat, 1 + STAMPEDE.hold);
});

test('bait brings whoever is close enough, a little each beat, and nobody else', () => {
  const s = field({ r: at(8, 6), d: at(1, 12) }), events = go(s, { type: 'bait', to: at(8, 9) });
  assert.equal(hits(events).length, 0, 'it was out of there before they came');
  assert.ok(events.filter(e => e.type === 'lured').every(e => e.key === 'r' && e.path.length <= STAMPEDE.trot));
  assert.equal(range.dist(s.mine[0].pos, at(8, 9)), 0); assert.equal(s.mine[1].pos, at(1, 12));
  assert.equal(s.bait, null, 'it is gone when the round is over');
});

test('something can be lifted into the lane, and once they run nothing can be done', () => {
  const s = field({ r: at(8, 6) }, [['boulder', at(6, 9)]]), act = S.choices(s).find(a => a.type === 'haul' && a.to === at(7, 6));
  assert.ok(act); assert.equal(hits(go(structuredClone(s), act)).length, 0);
  S.beat(s); assert.equal(S.choices(s).length, 0); assert.throws(() => S.use(s, act));
});

test('two tools can be used before the herd comes, each of them once a round, and there is no pull', () => {
  assert.deepEqual(Object.keys(S.HANDS), ['bait', 'taze', 'haul']);
  const s = someone(rng(3)); S.plan(s, rng(3)); assert.equal(S.spare(s), STAMPEDE.uses);
  S.use(s, S.choices(s)[0]); assert.equal(S.spare(s), 1); assert.ok(S.choices(s).length && !S.choices(s).some(a => a.type === 'bait')); assert.throws(() => S.use(s, { type: 'bait', to: 0 }));
  S.use(s, S.choices(s)[0]); assert.equal(S.spare(s), 0); assert.equal(S.choices(s).length, 0); assert.throws(() => S.use(s, { type: 'haul', target: 0, to: 0 }));
  const { bravery } = s; s.bravery = 1e6; go(s); s.bravery = bravery; assert.equal(s.round, 2); assert.equal(S.spare(s), STAMPEDE.uses); assert.deepEqual(s.used, {});
});

test('the ship gets fixed a beat at a time, and faster for each tool that isn\'t used. It leaves on the beat it is ready', () => {
  const far = { r: at(8, 0) }, idle = field(far), busy = field(far);
  const both = [{ type: 'taze', target: 0 }, { type: 'bait', to: at(0, 12) }], one = field(far);
  go(idle); go(busy, ...both); go(one, both[0]); assert.equal(one.repaired, STAMPEDE.beats + STAMPEDE.spare);
  assert.equal(busy.repaired, STAMPEDE.beats); assert.equal(idle.repaired, STAMPEDE.beats + 2 * STAMPEDE.spare);
  const s = field(far); s.repaired = STAMPEDE.repairs - 3; const events = go(s, ...both);
  assert.equal(s.over, 'won'); assert.equal(events.at(-1).beat, 2);
});

test('a wary one calls once a round, for each friend that hears it, and never above the most there can be', () => {
  const s = field({ w: at(8, 0), r: at(9, 0), d: at(0, 12) }); s.bravery = 20;
  const e = go(s).filter(x => x.type === 'bellow');
  assert.equal(e.length, 1); assert.deepEqual(e[0].heard, ['r']); assert.equal(e[0].heal, STATS.wary.own + STAMPEDE.rally); assert.equal(s.bravery, 20 + e[0].heal);
  const full = field({ w: at(8, 0), r: at(9, 0) }); go(full); assert.equal(full.bravery, STAMPEDE.bravery);
});

test('with any choices at all, nobody ends inside anything, bravery adds up, and it always ends', () => {
  let won = 0, lost = 0;
  for (let seed = 1; seed < 120; seed++) {
    const rand = rng(seed), s = someone(rand); let had = s.bravery;
    if (seed % 2) s.repaired = STAMPEDE.repairs - 12;      // choosing at random never gets the whole ship fixed
    while (!s.over) {
      assert.ok(s.round < 40, 'it never ends');
      if (s.beat === 0) S.plan(s, rand);
      while (S.spare(s) && rand() < 0.6) { const all = S.choices(s), { type } = pick(all, rand); S.use(s, pick(all.filter(a => a.type === type), rand)); }
      for (const e of S.beat(s)) { if (e.type === 'trample' || e.type === 'kick') had = Math.max(0, had - e.dmg); if (e.type === 'bellow') had += e.heal; }
      assert.equal(s.bravery, had); assert.ok(had <= STAMPEDE.bravery);
      const where = [...s.mine.map(u => u.pos), ...s.solids.filter(o => o.left > 0).map(o => o.pos)];
      assert.equal(new Set(where).size, where.length, `seed ${seed}: two in the same place`);
    }
    if (s.over === 'won') won++; else { lost++; assert.equal(s.bravery, 0); }
  }
  assert.ok(won && lost, `${won} won and ${lost} lost`);
});
