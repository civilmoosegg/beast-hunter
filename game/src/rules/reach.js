// What the map shows about your own beasts while you place them: only what is certain from where they stand.
// It never predicts a move, and it never looks at what a wild beast is, so it can't give a personality away.
import { TUNE } from './tuning.js';
import { kindOf, KINDS } from './kinds.js';
import { groundOf } from './map.js';
import { canPlace } from './fight.js';
import { wreck, shelters } from './lines.js';

// the straight ways out of a hex, up to whoever is in the way
const straight = ({ map, pos, span, mineAt, wildAt }, reach) => {
  const lines = [], far = reach + span;
  if (pos !== undefined) for (let d = 0; d < 6; d++) {
    const path = [];
    for (let p = map.next[pos][d]; p >= 0 && path.length < far && !map.solid(p) && !mineAt(p); p = map.next[p][d]) { path.push(p); if (wildAt(p)) break; }
    if (path.length >= TUNE.runup) lines.push(path);
  }
  return lines;
};
// For each kind, from a hex (`pos`, or undefined before it is on the map):
//   spots    hexes where it does best
//   range    every hex its attack or its call reaches
//   lines    straight ways it can charge, each a list of hexes
export const REACH = {
  restless: o => { const lines = straight(o, TUNE.reach); return { lines, range: lines.flatMap(l => l.slice(TUNE.runup - 1)) }; },
  wary: () => ({}),
  dominant: ({ map, around }) => ({ spots: shelters(map), range: around(1) }),
  finisher: () => ({}),
  scavenger: ({ around }) => ({ range: around(TUNE.scraps) }),
  thrower: ({ map, around }) => ({ spots: shelters(map), range: around(TUNE.lob) }),
  // next to it, and as far as it dashes
  nimble: o => { const lines = straight(o, TUNE.dash); return { lines, range: [...o.around(1), ...lines.flat()] }; },
  // a burrow with something on it is plugged
  territorial: ({ map, pos, free }) => ({ spots: map.burrows, range: map.burrows.filter(b => b === pos || free(b)).flatMap(b => [b, ...map.next[b]]) }),
  cheeky: ({ map, s, unitAt, me, around }) => ({ spots: map.next.flatMap((_, p) => (s.wild.some(w => wreck(map, unitAt, { pos: w.pos, side: 1, span: s.span[w.key] }, p, me, TUNE.tease)) ? [p] : [])), range: around(TUNE.tease) }),
};

// mine: the beasts placed so far, [{ id, pos }]. pos: the hex to ask about, or nothing for a beast that isn't on the map yet.
export function reach(s, id, mine, pos) {
  const map = groundOf(s), span = s.span[id] || 0, me = { side: 0 }, grounded = mine.filter(m => m.id !== id && !KINDS[kindOf(m.id)].flies);
  const mineAt = p => grounded.some(m => m.pos === p), wildAt = p => s.wild.some(w => w.pos === p);
  const unitAt = p => (wildAt(p) ? { side: 1 } : mineAt(p) ? { side: 0 } : null), free = p => p >= 0 && !map.solid(p) && !unitAt(p);
  const around = n => (pos === undefined ? [] : map.next.flatMap((_, p) => (map.dist(p, pos) <= n ? [p] : [])));
  const { lines = [], range = [], spots = [] } = REACH[kindOf(id)]({ s, map, pos, span, me, mineAt, wildAt, unitAt, free, around });
  return { lines, range: [...new Set(range)].filter(p => p >= 0), spots: spots.filter(p => canPlace(s, p) && !mineAt(p)) };
}
