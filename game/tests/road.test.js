// The road across the map: what is open, what a win opens, and what is remembered of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIGHTS, HARD, HERDS, NODES, states } from '../src/core/road.js';
import { createProgress } from '../src/core/progress.js';
import { createRecords } from '../src/core/records.js';
import { createMedals, LEVELS } from '../src/core/medals.js';
import { KINDS, RIVALS, TRAINING, WILDS } from '../src/rules/index.js';

const memory = () => { const kept = {}; return { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }; };
const at = o => states({ free: false, caught: 0, trained: false, won: new Set(), seen: new Set(), brings: TRAINING.brings, squad: WILDS.squad, ...o });
const openFights = s => FIGHTS.filter(n => ['new', 'open'].includes(s[n.id])).map(n => n.id);

test('the road is the wild area, the training, three fights, a hard one, two, a hard one, two and the boss', () => {
  assert.deepEqual(NODES.filter(n => !n.from).map(n => n.type), ['wild', 'training', 'fight', 'fight', 'fight', 'hard', 'fight', 'fight', 'hard', 'fight', 'fight', 'boss']);
  for (const n of NODES.filter(n => n.type === 'fight' || n.type === 'anomaly')) assert.ok(HERDS[n.id], n.id);
  for (const { of } of Object.values(HERDS)) for (const k of (of ?? []).flat()) assert.ok(KINDS[k], k);
});

test('at the start only the wild area is open', () => {
  const s = at({});
  assert.equal(s.wild, 'open');
  assert.equal(s.training, 'locked'); assert.equal(s.unknown, 'locked'); assert.deepEqual(openFights(s), []);
});

test('the fights take a finished training and enough kinds', () => {
  assert.equal(at({ caught: TRAINING.brings }).training, 'new');
  assert.deepEqual(openFights(at({ caught: WILDS.squad })), []);
  assert.deepEqual(openFights(at({ trained: true, caught: WILDS.squad - 1 })), []);
  const s = at({ trained: true, caught: WILDS.squad });
  assert.equal(s.training, 'won'); assert.equal(s.unknown, 'new'); assert.deepEqual(openFights(s), ['each']);
});

test('each win opens the next two, and passes the places that have nobody yet', () => {
  const after = (...won) => openFights(at({ trained: true, caught: WILDS.squad, won: new Set(won) }));
  assert.deepEqual(after('each'), ['colony', 'throwers']);
  assert.deepEqual(after('each', 'colony'), ['throwers', 'mixed']);
  assert.deepEqual(after('each', 'colony', 'throwers'), ['mixed', 'stampede']);
  assert.deepEqual(after('each', 'colony', 'throwers', 'stampede'), ['mixed', 'shelter', 'tricksters']);
});

test('the race opens with every kind of bison caught, whatever else is done, and is never over', () => {
  assert.equal(at({ trained: true, caught: 6 }).race, 'locked');
  assert.equal(at({ caught: 3, bison: true }).race, 'new');
  assert.equal(at({ caught: 3, bison: true, seen: new Set(['race']) }).race, 'open');
  assert.equal(at({ caught: 3, bison: true, won: new Set(['race']) }).race, 'open');
});

test('each bison keeps a medal for each level it has won, once', () => {
  const store = memory(), m = createMedals(store);
  assert.ok(m.win('wary', 'hard')); assert.ok(m.win('wary', 'easy')); assert.ok(!m.win('wary', 'hard'));
  assert.deepEqual(createMedals(store).of('wary'), ['easy', 'hard']); assert.deepEqual(createMedals(store).of('restless'), []);
  assert.deepEqual(LEVELS, Object.keys(RIVALS));
});

test('a hard fight opens with the one that comes after it, and nobody needs it to go on', () => {
  const after = (...won) => at({ trained: true, caught: WILDS.squad, won: new Set(won) });
  assert.deepEqual(HARD.map(n => n.id), ['hard1']);
  assert.equal(after().hard1, 'locked'); assert.equal(after('each').hard1, 'locked'); assert.equal(after('throwers').hard1, 'new'); assert.equal(after('colony').hard1, 'new');
  assert.equal(after('colony', 'hard1').hard1, 'won');
  assert.deepEqual(openFights(after('each', 'colony', 'hard1')), openFights(after('each', 'colony')));
  assert.equal(at({ caught: WILDS.squad, won: new Set(['colony']) }).hard1, 'locked');
});

test('the second hard fight, the boss and the game with the dummy are not ready, not even in free roam, which opens everything else', () => {
  const s = at({ free: true });
  for (const n of NODES) assert.equal(s[n.id], ['hard2', 'boss', 'dummy'].includes(n.id) ? 'soon' : 'open', n.id);
});

test('what was won and looked at is remembered, and the random fight is counted', () => {
  const store = memory(), p = createProgress(store);
  p.win('each'); p.win('unknown'); p.win('unknown'); p.see('colony');
  const q = createProgress(store);
  assert.deepEqual([...q.won], ['each']); assert.equal(q.random, 2); assert.ok(q.seen.has('colony'));
  assert.equal(at({ trained: true, caught: WILDS.squad, won: q.won, seen: q.seen }).colony, 'open');
});

test('a training finished in free roam is a high score, and opens nothing', () => {
  const store = memory(), r = createRecords(store);
  r.add(50, ['wary', 'finisher', 'nimble'], true);
  assert.equal(r.trained, false); assert.equal(r.top.length, 1);
  r.add(40, ['wary', 'finisher', 'nimble']);
  assert.equal(createRecords(store).trained, true);
});
