// The harder a fight is, the stranger the herd's answer to each break. And being broken teaches the player something.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newFight, playRound, opening, told, beyond, breaksIn, bravery, most, guarded, learned, might, threatened, lanes, groundOf, kindOf, KINDS, charges, LEVELS, AREAS, TUNE } from '../src/rules/index.js';
import { HERDS as ROAD } from '../src/core/road.js';
import { rng, randomChoice, randomNames, randomTurn, HERDS, SQUADS, ENOUGH } from './helpers.js';

const PLACE = new Set(['strike', 'nip', 'peck', 'counter']), kinds = Object.keys(KINDS);
// every round of many fights at each level
const ROUNDS = Object.fromEntries(Object.keys(LEVELS).map((level, l) => {
  const rand = rng(31 + l), out = [];
  for (let i = 0; i < 260; i++) {
    const s = newFight(HERDS[(i * 7) % HERDS.length], SQUADS[(i * 5) % SQUADS.length], { limit: ENOUGH, level, spare: LEVELS[level].joins ? kinds[i % kinds.length] : null });
    s.breaks[1] = i % 2;      // half of them well under way, because random choices seldom get far
    while (!s.over) {
      s.names = randomNames(s, rand);
      const mine = randomChoice(s, rand), turn = randomTurn(s, mine, rand), before = structuredClone(s), events = playRound(s, mine, turn);
      out.push({ before, mine, turn, events, after: structuredClone(s), kind: Object.fromEntries([...before.wild.map(w => [w.key, w.kind]), ...mine.map(m => [m.id, kindOf(m.id)])]) });
    }
  }
  return [level, out];
}));
const ALL = Object.values(ROUNDS).flat(), often = (n, what, least = 40) => assert.ok(n >= least, `${what} was only seen ${n} times, so this test proves little`);

test('each break makes the herd hit harder from that moment on, and the bar says how much', () => {
  let grew = 0;
  for (const r of ALL) {
    const { rage } = LEVELS[r.before.level], full = TUNE.breaks[1] - 1; let was = r.before.breaks[1], shown = might(r.before)[1];
    for (const e of r.events) {
      if (e.breaks[1] > was) { was = e.breaks[1]; if (was <= full) { grew++; assert.equal(e.might[1], shown + rage); } else if (was > full) assert.ok(e.might[1] <= shown, 'the break that wins makes it stronger'); }
      shown = e.might[1];
    }
    assert.deepEqual(r.events.at(-1).might, might(r.after));
  }
  often(grew, 'a herd that gets stronger');
});

test('being broken says for certain what one of them is: the one that did it, or another nobody was sure of', () => {
  let told = 0, own = 0;
  for (const r of ALL) {
    let was = r.before.breaks[0]; const sure = new Set(Object.keys(r.before.known).filter(k => r.before.known[k]));
    for (const e of r.events) {
      const fell = e.breaks[0] > was; was = e.breaks[0];
      if (e.type === 'scan') sure.add(e.target);
      assert.equal(!!e.shows, fell && was < TUNE.breaks[0] && e.breaks[1] < TUNE.breaks[1] && r.before.wild.some(w => !sure.has(w.key)));
      if (!e.shows) continue;
      told++; assert.ok(!sure.has(e.shows.key), 'it was already certain'); assert.equal(e.shows.kind, r.kind[e.shows.key]);
      if (e.side === 1 && !sure.has(e.key)) { own++; assert.equal(e.shows.key, e.key); }
      sure.add(e.shows.key);
    }
    for (const w of r.after.wild) { assert.equal(!!r.after.known[w.key], sure.has(w.key)); if (sure.has(w.key)) assert.equal(r.after.names[w.key], w.kind, 'a certain one has the wrong name'); }
  }
  often(told, 'a lesson'); often(own, 'a lesson about whoever did it');
});

test('in a medium fight a fourth one joins after the second break, once, where there is room, and nobody knows what it is', () => {
  let came = 0, played = 0;
  for (const level in ROUNDS) for (const r of ROUNDS[level]) {
    const more = r.after.wild.length - r.before.wild.length, due = level === 'medium' && r.before.wild.length === 3 && r.after.breaks[1] >= LEVELS.medium.joins && !r.after.over;
    assert.equal(more, +due); played += r.before.wild.length === 4;
    if (!due) continue;
    const w = r.after.wild.at(-1), { solid, burrows } = groundOf(r.after); came++;
    assert.ok(!solid(w.pos) && !burrows.includes(w.pos) && r.after.wild.every(x => x === w || x.pos !== w.pos), 'it came in on top of something');
    assert.ok(!r.after.names[w.key] && !r.after.known[w.key]);
  }
  often(came, 'a newcomer'); often(played, 'a round against four');
});

test('a boss learns one thing after each of the first breaks, and only from the next round on', () => {
  let rushed = 0, held = 0;
  for (const level in ROUNDS) for (const r of ROUNDS[level]) {
    const all = learned(r.before), open = new Set(), taunted = new Set();
    assert.deepEqual(all, (LEVELS[level].learns || []).slice(0, r.before.breaks[1]));
    for (const e of r.events) {
      if (e.type === 'taunt') taunted.add(e.target);
      const never = e.side === 1 && e.type === 'charge' && !charges(r.before, e.key, r.kind[e.key]) && !taunted.has(e.key);
      if (never) { rushed++; assert.ok(e.beat === 0 && all.includes('stampede'), `a ${r.kind[e.key]} one charged`); }
      // whoever has no brace of its own only stops an attack once all of them do
      if (!e.guard || r.kind[e.target] === 'wary' || !r.before.wild.some(w => w.key === e.target)) continue;
      assert.ok(all.includes('brace') && !open.has(e.target)); held += e.guard === 'held'; if (e.guard === 'broken' || e.spent) open.add(e.target);
    }
  }
  often(rushed, 'a charge from one that never charges'); often(held, 'a brace from one that has none', 15);
});

test('once all of them have learned to charge, whoever is certain shows where, also one that never did', () => {
  let more = 0;
  for (const r of ROUNDS.boss) if (learned(r.before).includes('stampede')) {
    const s = structuredClone(r.before); s.known = {}; assert.equal(threatened(s).size, 0);
    for (const w of s.wild) if (!charges(s, w.key, w.kind)) { s.known = { [w.key]: true }; more += lanes(s).length > 0; }
  }
  often(more, 'a danger');
});

test('what the round does up to where it stops is the same at every level', () => {
  for (const r of ALL.filter((_, i) => i % 7 === 0)) { const { events, s } = opening(r.before, r.mine); assert.deepEqual(events, r.events.filter(e => (s.now ? e.beat < TUNE.pause : true))); }
});


test('a side that breaks cannot be hurt until it has its bravery back, and hitting it still wins some', () => {
  const s = newFight(['restless', 'restless', 'restless'], SQUADS[0]);
  let shut = 0, back = 0;
  for (let i = 0; i < 400; i++) {
    const f = newFight(HERDS[i % HERDS.length], SQUADS[(i * 5) % SQUADS.length], { limit: ENOUGH }), rand = rng(i);
    while (!f.over) {
      let was = [...f.safe], pool = [...f.pool];
      for (const e of playRound(f, randomChoice(f, rand))) {
        e.pool.forEach((n, side) => { if (was[side] && e.safe[side]) { assert.ok(n >= pool[side], 'a protected side lost bravery'); shut++; } if (was[side] && !e.safe[side]) { assert.ok(n >= was[side]); back++; } });
        was = e.safe; pool = e.pool;
      }
    }
  }
  assert.ok(shut > 40 && back > 10, `${shut} ${back}`); assert.equal(s.safe.join(), '0,0');
});

test('what a regular herd adds to its hits is only said once it has been investigated, and the colony adds nothing', () => {
  const herd = ['restless', 'wary', 'dominant'], f = newFight(herd, SQUADS[0], { shifts: { restless: 1, wary: 0, dominant: 2 } });
  assert.equal(told(f, 'e0'), null); f.known.e0 = f.read.restless = true;
  assert.equal(told(f, 'e0'), 1); assert.equal(beyond(f, 'wary'), 0);
  assert.equal(beyond(newFight(['nimble', ...Array(5).fill('territorial')], SQUADS[0], { area: 'colony', shifts: { nimble: 1, territorial: 1 } }), 'territorial'), 1);
  assert.deepEqual([breaksIn('plains'), breaksIn('colony'), breaksIn('rocks')], [[3, 3], [3, 3], [3, 2]]);
});

test('the first fight is on even ground: the same bravery for both sides, and a herd that is just like its kind always is', () => {
  const { area, of } = ROAD.each, s = newFight(of, SQUADS[0], { area, shifts: { restless: 1, wary: 0, dominant: 2 } });
  assert.equal(s.pool[0], s.pool[1]); for (const n of ['start', 'reset', 'max']) assert.equal(bravery(area, n, 1), bravery(area, n, 0), n);
  assert.equal(most(area)[1], TUNE.max[0]); assert.deepEqual(breaksIn(area), [3, 3]); assert.equal(might(s)[1], 0);
  for (const k of of) assert.equal(beyond(s, k), null, `the ${k} one differs`);
  // and a hit takes the same from either side
  for (let i = 0, n = 0; n < 40; i++) {
    const f = newFight(of, SQUADS[i % SQUADS.length], { area });
    for (const e of playRound(f, randomChoice(f, rng(i)))) if (e.type === 'charge' && e.end === 'hit' && e.dmg && !e.guard && !KINDS[f.wild.find(w => w.key === e.target)?.kind ?? kindOf(e.target)].frail) { n++; assert.equal(e.dmg, 4); }
  }
  assert.equal(Object.values(ROAD).filter(h => AREAS[h.area].even).length, 1, 'another fight got even too');
  const { extra, rage, even, ...ground } = AREAS[area]; assert.deepEqual(ground, AREAS.meadow);
});

test('a side that breaks is protected for the next two beats, and no longer', () => {
  let n = 0, whole = 0;
  for (let i = 0; i < 250; i++) {
    const f = newFight(HERDS[i % HERDS.length], SQUADS[(i * 5) % SQUADS.length], { limit: ENOUGH }), rand = rng(i); let beat = 0; const since = [null, null], was = [0, 0];
    while (!f.over) {
      const events = playRound(f, randomChoice(f, rand));
      for (const e of events) {
        const left = guarded(e), now = beat + e.beat;
        left.forEach((k, side) => {
          assert.ok(k >= 0 && k <= TUNE.refill, `${k} beats left`);
          if (k > was[side]) { assert.equal(k, 2); since[side] = now; n++; }
          if (!k && was[side]) { assert.ok(now - since[side] <= 2, 'it was protected for too long'); whole += now - since[side] === 2; }
          was[side] = k;
        });
      }
      beat += TUNE.beats;
    }
  }
  assert.ok(n > 100 && whole > 40, `${n} ${whole}`);
});

test('the throwers have a wood of their own and never hit harder', () => {
  const s = newFight(['thrower', 'thrower', 'thrower'], SQUADS[0], { area: 'throwers', shifts: { thrower: 1 } });
  assert.equal(beyond(s, 'thrower'), 1); s.breaks[1] = 2; assert.equal(might(s)[1], 0);
  assert.ok(groundOf(s).trees.length > groundOf(newFight([], SQUADS[0])).trees.length);
});

test('the colony never hits harder', () => {
  const s = newFight(['nimble', ...Array(5).fill('territorial')], SQUADS[0], { area: 'colony' });
  s.breaks[1] = 2; assert.equal(might(s)[1], 0);
});
