// What the map shows while placing: it has to be true, and it may not say anything about the herd.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, KINDS, charges, TUNE, ROSTER, canPlace, kindOf, mapOf, lanes, newFight, playRound, reach, threatened } from '../src/rules/index.js';
import { REACH } from '../src/rules/reach.js';
import { rng, randomChoice, HERDS, SQUADS, ENOUGH } from './helpers.js';

const map = mapOf('plains'), cells = [...Array(map.cells).keys()], wild = AREAS.plains.wild;
const herds = HERDS.filter(h => h.every(k => wild.includes(k)));

// The boards of many fights against the herds that live here, each before a round.
const BOARDS = [];
{
  const rand = rng(23);
  for (let i = 0; i < 300; i++) {
    const s = newFight(herds[i % herds.length], SQUADS[(i * 5) % SQUADS.length], { limit: ENOUGH });
    while (!s.over) { const mine = randomChoice(s, rand); BOARDS.push({ before: structuredClone(s), mine }); playRound(s, mine); }
  }
}
const all = (s, mine) => s.squad.map(id => reach(s, id, mine, mine.find(m => m.id === id)?.pos));

test('every kind of beast says what it reaches', () => assert.deepEqual(Object.keys(REACH).sort(), Object.keys(KINDS).sort()));

test('what the map shows is the same whatever the wild beasts are', () => {
  for (const { before, mine } of BOARDS.slice(0, 500)) {
    const shown = all(before, mine), s = structuredClone(before), orange = threatened(before);
    for (const h of herds) { s.wild.forEach((w, i) => { if (!s.known[w.key]) w.kind = h[i]; }); assert.deepEqual(all(s, mine), shown); assert.deepEqual(threatened(s), orange); }
    // what a wild beast has been through doesn't show either
    s.wild.forEach(w => { s.worked[w.key] = 3; if (!s.known[w.key]) s.raging[w.key] = true; });
    assert.deepEqual(all(s, mine), shown); assert.deepEqual(threatened(s), orange);
  }
});

test('a wild one shows where it can charge once it is certain that it does, and a name says nothing', () => {
  let seen = 0, angry = 0;
  for (const { before } of BOARDS.slice(0, 200)) for (const w of before.wild) {
    const s = structuredClone(before); s.known = {};
    for (const k of [undefined, ...wild]) { s.names = k ? { [w.key]: k } : {}; assert.equal(threatened(s).size, 0); }
    s.known = { [w.key]: true }; s.names = { [w.key]: w.kind };
    const from = new Set(lanes(s).map(l => l.from)); assert.ok([...from].every(p => p === w.pos));
    if (!charges(s, w.key, w.kind)) assert.equal(from.size, 0); else { seen += from.size; angry += !KINDS[w.kind].charges && from.size; }
  }
  assert.ok(seen > 40 && angry > 5, `${seen}, and ${angry} enraged`);
});

test('a shadow runs only at the first one in the way, and never at one right beside it', () => {
  const grounded = mine => mine.filter(m => !KINDS[kindOf(m.id)].flies).map(m => m.pos); let theirs = 0, yours = 0, dashes = 0;
  for (const { before, mine } of BOARDS) {
    const s = structuredClone(before), there = grounded(mine), herd = s.wild.map(w => w.pos); s.known = Object.fromEntries(s.wild.map(w => [w.key, true])); s.wild[0].kind = 'nimble';
    for (const l of lanes(s, mine)) {
      assert.equal(l.hit, l.path.findIndex(p => there.includes(p))); assert.ok(l.hit === -1 || l.hit >= TUNE.runup - 1); assert.equal(l.kind, s.wild.find(w => w.pos === l.from).kind);
      if (l.dash) assert.ok(l.path.length <= TUNE.dash + (s.span.e0 || 0)); theirs += l.hit > 0; dashes += l.dash && l.hit > 0;
    }
    for (const id of s.squad) { const { lines, hits } = reach(s, id, mine, mine.find(m => m.id === id)?.pos); lines.forEach((path, i) => { const at = path.findIndex(p => herd.includes(p)); assert.equal(hits[i], at >= TUNE.runup - 1 ? at : -1); yours += hits[i] > 0; }); }
  }
  assert.ok(theirs > 40 && yours > 40 && dashes > 10, `${theirs} of theirs, ${dashes} of them dashes, and ${yours} of yours`);
});

test('a nimble wild one shows where it can dash once it is certain, and that is not a charge', () => {
  const s = newFight(['nimble', 'wary', 'wary'], ['r']); s.wild[0].pos = 5 * map.cols + 5;
  assert.equal(lanes(s).length, 0); s.names = { e0: 'nimble' }; assert.equal(lanes(s).length, 0);
  s.known = { e0: true }; assert.ok(lanes(s).length > 2 && lanes(s).every(l => l.dash)); assert.equal(threatened(s).size, 0);
});

test('the places it recommends are places the beast can be put', () => {
  for (const { before, mine } of BOARDS.slice(0, 500)) for (const id of before.squad) for (const p of reach(before, id, mine).spots) {
    assert.ok(canPlace(before, p));
    assert.ok(!mine.some(m => m.pos === p && m.id !== id && !KINDS[kindOf(m.id)].flies));
  }
});

// Wary bison close to each other stand still at first, so against three of them the border can be checked exactly:
// by the given beat a beast attacks, if and only if one of them stood inside.
const BY = { restless: 0, dominant: 0, territorial: 0, nimble: 0, thrower: 1 }, AT_HOME = new Set(['territorial', 'thrower']);
for (const [kind, by] of Object.entries(BY)) test(`the border of a ${kind} one${kind === 'dominant' ? ', once it is enraged,' : ''} is where it attacks by beat ${by + 1}`, () => {
  const rand = rng(5), { id } = ROSTER.find(b => b.kind === kind); let inside = 0, outside = 0;
  for (let i = 0; i < 160; i++) {
    const s = newFight(['wary', 'wary', 'wary'], [id]), open = cells.filter(p => !map.solid(p)), one = open[Math.floor(rand() * open.length)];
    const near = open.filter(p => p !== one && map.dist(p, one) <= 2);
    [one, near[Math.floor(rand() * near.length)]].forEach((p, j) => { s.wild[j].pos = p; });
    s.wild[2].pos = near.filter(p => p !== s.wild[1].pos)[0]; s.raging[id] = kind === 'dominant';
    for (const pos of cells.filter(p => canPlace(s, p))) {
      const { range, spots } = reach(s, id, [{ id, pos }], pos);
      if (AT_HOME.has(kind) && !spots.includes(pos)) continue;       // elsewhere it walks home first
      const within = s.wild.filter(w => range.includes(w.pos)).map(w => w.key), e = playRound(structuredClone(s), [{ id, pos }]).find(e => e.key === id && e.target && e.beat <= by);
      if (within.length) inside++; else outside++;
      assert.ok(e || !within.length, `it didn't attack whoever was inside, from ${pos}, against ${s.wild.map(w => w.pos)}`);
      assert.ok(!e || within.length, `it reached outside the border from ${pos}, against ${s.wild.map(w => w.pos)}`);
      if (e) assert.ok(within.includes(e.target));
    }
  }
  assert.ok(inside > 40 && outside > 40, `${inside} inside, ${outside} outside`);
});

test('a wary one gets ready first, and then it can bellow at once if a friend is inside its border, and otherwise it has to walk', () => {
  const rand = rng(8), open = cells.filter(p => !map.solid(p)); let near = 0, far = 0;
  for (let i = 0; i < 400; i++) {
    const s = newFight(['wary', 'wary', 'wary'], ['w', 'd']), [pos, friend] = Array.from({ length: 2 }, () => open.filter(p => canPlace(s, p))[Math.floor(rand() * open.filter(p => canPlace(s, p)).length)]);
    if (pos === friend) continue;
    const mine = [{ id: 'w', pos }, { id: 'd', pos: friend, still: TUNE.beats }], inside = reach(s, 'w', mine, pos).range.includes(friend), did = playRound(structuredClone(s), mine).filter(e => e.key === 'w').map(e => e.type);
    if (inside) near++; else far++;
    assert.deepEqual(did.slice(0, 2), ['watch', inside ? 'bellow' : 'walk']);
  }
  assert.ok(near > 40 && far > 40, `${near} inside, ${far} outside`);
});

test('on its marked hexes, a dominant one works itself up at once, unless somebody to strike is right there', () => {
  const s = newFight(['wary', 'wary', 'wary'], ['d']);
  for (const pos of reach(s, 'd', []).spots) assert.equal(playRound(structuredClone(s), [{ id: 'd', pos }]).find(e => e.key === 'd').type, s.wild.some(w => map.dist(w.pos, pos) === 1) ? 'strike' : 'horn');
});

test('a charge at a place recommended to a cheeky one runs into something', () => {
  let n = 0;
  for (const { before } of BOARDS.slice(0, 300)) for (const pos of reach(before, 'p3', []).spots) {
    const lines = before.wild.map(w => map.line(w.pos, pos)).filter(l => l && l.path.length >= TUNE.runup && l.path.length <= TUNE.tease);
    n++; assert.ok(lines.some(l => { for (let p = map.next[pos][l.d]; p >= 0; p = map.next[p][l.d]) if (map.solid(p) || before.wild.some(w => w.pos === p)) return true; return false; }));
  }
  assert.ok(n > 40);
});
