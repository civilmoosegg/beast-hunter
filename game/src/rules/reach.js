// What the map shows about your own beasts while you place them: only what is certain from where they stand.
// It never predicts a move, and it never looks at what a wild beast is, so it can't give a personality away.
import { TUNE } from './tuning.js';
import { kindOf, KINDS } from './kinds.js';
import { groundOf } from './map.js';
import { canPlace } from './fight.js';
import { wreck, swoop, shelters } from './lines.js';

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
// where it charges if it does, and along which part of it somebody can be hit
const rush = o => { const lines = straight(o, TUNE.reach); return { lines, bars: lines.map(l => l.slice(TUNE.runup - 1)) }; };
// For each kind, from a hex (`pos`, or undefined before it is on the map):
//   spots    hexes where it does best
//   lines    straight ways it can charge, each a list of hexes
//   rings    where its attack or its call reaches: everything up to n hexes from a place, each { at, n }
//   bars     and along which lines, each a list of hexes
//   hits     for each of the lines, which place of it has the wild one it would hit, or -1. One right beside it needs no run
// range, every hex in those rings and bars, comes from them.
export const REACH = {
  restless: rush,
  wary: ({ ring }) => ({ rings: ring(TUNE.call) }),
  dominant: o => ({ spots: shelters(o.map), rings: o.ring(1), ...(o.raging && rush(o)) }),
  finisher: () => ({}),
  scavenger: ({ ring }) => ({ rings: ring(TUNE.scraps) }),
  thrower: ({ map, ring }) => ({ spots: shelters(map), rings: ring(TUNE.lob) }),
  // next to it, and as far as it dashes
  nimble: o => { const lines = straight(o, TUNE.dash); return { lines, rings: o.ring(1), bars: lines }; },
  // a burrow with something on it is plugged
  territorial: ({ map, pos, free }) => ({ spots: map.burrows, rings: map.burrows.filter(b => b === pos || free(b)).map(at => ({ at, n: 1 })) }),
  cheeky: ({ map, s, unitAt, me, ring, free }) => ({ spots: map.next.flatMap((_, p) => (s.wild.some(w => (KINDS[w.kind]?.flies ? swoop : wreck)(map, unitAt, { pos: w.pos, side: 1, span: s.span[w.key] }, p, me, TUNE.tease, free)) ? [p] : [])), rings: ring(TUNE.tease) }),
};

// mine: the beasts placed so far, [{ id, pos }]. pos: the hex to ask about, or nothing for a beast that isn't on the map yet. also: whoever else is in the way, as [{ kind, pos }]
export function reach(s, id, mine, pos, also = []) {
  const map = groundOf(s), span = s.span[id] || 0, me = { side: 0 }, others = [...mine.filter(m => m.id !== id).map(m => ({ kind: kindOf(m.id), pos: m.pos })), ...also], grounded = others.filter(m => !KINDS[m.kind].flies);
  const mineAt = p => grounded.some(m => m.pos === p), wildAt = p => s.wild.some(w => w.pos === p);
  const unitAt = p => (wildAt(p) ? { side: 1 } : mineAt(p) ? { side: 0 } : null), taken = p => others.some(m => m.pos === p), free = p => p >= 0 && !map.solid(p) && !unitAt(p) && !taken(p);
  const ring = n => (pos === undefined ? [] : [{ at: pos, n }]);
  const { lines = [], bars = [], rings = [], spots = [] } = REACH[kindOf(id)]({ s, map, pos, span, raging: s.raging[id], me, mineAt, wildAt, unitAt, free, ring });
  return { kind: kindOf(id), lines, bars, rings, hits: lines.map(l => (l.length >= TUNE.runup && wildAt(l.at(-1)) ? l.length - 1 : -1)), range: map.next.flatMap((_, p) => (rings.some(r => map.dist(p, r.at) <= r.n) || bars.some(l => l.includes(p)) ? [p] : [])), spots: spots.filter(p => canPlace(s, p) && !taken(p)) };
}
