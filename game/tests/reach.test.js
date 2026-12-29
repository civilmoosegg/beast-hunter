// What the map shows while placing: it has to be true, and it may not say anything about the herd.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, KINDS, TUNE, ROSTER, canPlace, kindOf, mapOf, newFight, playRound, reach } from '../src/rules/index.js';
import { REACH } from '../src/rules/reach.js';
import { rng, randomChoice, HERDS, SQUADS } from './helpers.js';

const map = mapOf('plains'), cells = [...Array(map.cells).keys()], wild = AREAS.plains.wild;
const herds = HERDS.filter(h => h.every(k => wild.includes(k)));

// The boards of many fights against the herds that live here, each before a round.
const BOARDS = [];
{
  const rand = rng(23);
  for (let i = 0; i < 300; i++) {
    const s = newFight(herds[i % herds.length], SQUADS[(i * 5) % SQUADS.length]);
    while (!s.over) { const mine = randomChoice(s, rand); BOARDS.push({ before: structuredClone(s), mine }); playRound(s, mine); }
  }
}
const all = (s, mine) => s.squad.map(id => reach(s, id, mine, mine.find(m => m.id === id)?.pos));

test('every kind of beast says what it reaches', () => assert.deepEqual(Object.keys(REACH).sort(), Object.keys(KINDS).sort()));

test('what the map shows is the same whatever the wild beasts are', () => {
  for (const { before, mine } of BOARDS.slice(0, 500)) {
    const shown = all(before, mine), s = structuredClone(before);
    for (const h of herds) { s.wild.forEach((w, i) => { w.kind = h[i]; }); assert.deepEqual(all(s, mine), shown); }
    // what a wild beast has been through doesn't show either
    s.wild.forEach(w => { w.angry = !w.angry; s.worked[w.key] = 3; });
    assert.deepEqual(all(s, mine), shown);
  }
});

test('the places it recommends are places the beast can be put', () => {
  for (const { before, mine } of BOARDS.slice(0, 500)) for (const id of before.squad) for (const p of reach(before, id, mine).spots) {
    assert.ok(canPlace(before, p));
    assert.ok(!mine.some(m => m.pos === p && m.id !== id && !KINDS[kindOf(m.id)].flies));
  }
});

// Wary bison close to each other stand still at first, so against three of them the border can be checked exactly:
// by the given beat a beast attacks, if and only if one of them stood inside. The nimble one may miss a few: it runs at
// whoever is closest, and a tree can be in between.
const BY = { restless: 0, territorial: 0, nimble: 1, thrower: 1 }, AT_HOME = new Set(['territorial', 'thrower']);
for (const [kind, by] of Object.entries(BY)) test(`the border of a ${kind} one is where it attacks by beat ${by + 1}`, () => {
  const rand = rng(5), { id } = ROSTER.find(b => b.kind === kind); let inside = 0, outside = 0, late = 0;
  for (let i = 0; i < 160; i++) {
    const s = newFight(['wary', 'wary', 'wary'], [id]), open = cells.filter(p => !map.solid(p)), one = open[Math.floor(rand() * open.length)];
    const near = open.filter(p => p !== one && map.dist(p, one) <= 2);
    [one, near[Math.floor(rand() * near.length)]].forEach((p, j) => { s.wild[j].pos = p; });
    s.wild[2].pos = near.filter(p => p !== s.wild[1].pos)[0];
    for (const pos of cells.filter(p => canPlace(s, p))) {
      const { range, spots } = reach(s, id, [{ id, pos }], pos);
      if (AT_HOME.has(kind) && !spots.includes(pos)) continue;       // elsewhere it walks home first
      const within = s.wild.filter(w => range.includes(w.pos)).map(w => w.key), e = playRound(structuredClone(s), [{ id, pos }]).find(e => e.key === id && e.target && e.beat <= by);
      if (within.length) inside++; else outside++;
      if (within.length && !e) late++;
      assert.ok(!e || within.length, `it reached outside the border from ${pos}, against ${s.wild.map(w => w.pos)}`);
      if (e) assert.ok(within.includes(e.target));
    }
  }
  assert.ok(inside > 40 && outside > 40, `${inside} inside, ${outside} outside`);
  assert.ok(late <= (kind === 'nimble' ? inside * 0.05 : 0), `${late} of ${inside} times it didn't attack whoever was inside`);
});

test('beside the boulder, a dominant one works itself up at once', () => {
  const s = newFight(['wary', 'wary', 'wary'], ['d']);
  for (const pos of reach(s, 'd', []).spots) assert.equal(playRound(structuredClone(s), [{ id: 'd', pos }]).find(e => e.key === 'd').type, 'horn');
});

test('a charge at a place recommended to a cheeky one runs into something', () => {
  let n = 0;
  for (const { before } of BOARDS.slice(0, 300)) for (const pos of reach(before, 'p3', []).spots) {
    const lines = before.wild.map(w => map.line(w.pos, pos)).filter(l => l && l.path.length >= TUNE.runup && l.path.length <= TUNE.goad);
    n++; assert.ok(lines.some(l => { for (let p = map.next[pos][l.d]; p >= 0; p = map.next[p][l.d]) if (map.solid(p) || before.wild.some(w => w.pos === p)) return true; return false; }));
  }
  assert.ok(n > 40);
});
