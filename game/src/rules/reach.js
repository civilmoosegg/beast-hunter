// What the map shows about your own beasts while you place them: only what is certain from where they stand.
// It never predicts a move, and it never looks at what a wild beast is, so it can't give a personality away.
import { TUNE } from './tuning.js';
import { kindOf, KINDS } from './kinds.js';
import { mapOf } from './map.js';
import { canPlace } from './fight.js';
import { wreck, shelters } from './lines.js';

// For each kind, from a hex (`pos`, or undefined before it is on the map):
//   spots    hexes where it does best
//   range    every hex its attack or its call reaches
//   lines    straight ways it can charge, each a list of hexes
export const REACH = {
  restless: ({ map, pos, mineAt, wildAt }) => {
    const lines = [];
    if (pos !== undefined) for (let d = 0; d < 6; d++) {
      const path = [];
      for (let p = map.next[pos][d]; p >= 0 && path.length < TUNE.reach && !map.solid(p) && !mineAt(p); p = map.next[p][d]) { path.push(p); if (wildAt(p)) break; }
      if (path.length >= TUNE.runup) lines.push(path);
    }
    return { lines, range: lines.flatMap(l => l.slice(TUNE.runup - 1)) };
  },
  wary: () => ({}),
  dominant: ({ map, around }) => ({ spots: map.next[map.boulder], range: around(1) }),
  finisher: () => ({}),
  scavenger: ({ around }) => ({ range: around(TUNE.scraps) }),
  thrower: ({ map, around }) => ({ spots: shelters(map), range: around(TUNE.lob) }),
  // it runs one beat and bites on the next
  nimble: ({ map, pos, free }) => {
    let edge = pos === undefined ? [] : [pos]; const there = new Set(edge);
    for (let i = 0; i < 2; i++) edge = edge.flatMap(p => map.next[p].filter(q => free(q) && !there.has(q) && there.add(q)));
    return { range: [...there].flatMap(p => [p, ...map.next[p]]) };
  },
  // a burrow with something on it is plugged
  territorial: ({ map, pos, free }) => ({ spots: map.burrows, range: map.burrows.filter(b => b === pos || free(b)).flatMap(b => [b, ...map.next[b]]) }),
  cheeky: ({ map, s, unitAt, me, around }) => ({ spots: map.next.flatMap((_, p) => (s.wild.some(w => wreck(map, unitAt, { pos: w.pos, side: 1 }, p, me)) ? [p] : [])), range: around(TUNE.goad) }),
};

// mine: the beasts placed so far, [{ id, pos }]. pos: the hex to ask about, or nothing for a beast that isn't on the map yet.
export function reach(s, id, mine, pos) {
  const map = mapOf(s.area), me = { side: 0 }, grounded = mine.filter(m => m.id !== id && !KINDS[kindOf(m.id)].flies);
  const mineAt = p => grounded.some(m => m.pos === p), wildAt = p => s.wild.some(w => w.pos === p);
  const unitAt = p => (wildAt(p) ? { side: 1 } : mineAt(p) ? { side: 0 } : null), free = p => p >= 0 && !map.solid(p) && !unitAt(p);
  const around = n => (pos === undefined ? [] : map.next.flatMap((_, p) => (map.dist(p, pos) <= n ? [p] : [])));
  const { lines = [], range = [], spots = [] } = REACH[kindOf(id)]({ s, map, pos, me, mineAt, wildAt, unitAt, free, around });
  return { lines, range: [...new Set(range)].filter(p => p >= 0), spots: spots.filter(p => canPlace(s, p) && !mineAt(p)) };
}
