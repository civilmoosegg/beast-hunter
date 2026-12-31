// Hex geometry. A place is a single number: row * cols + column.
import { AREAS } from './areas.js';

const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const made = {};

export function mapOf(area) {
  return made[area] ??= build(AREAS[area]);
}

// The map as it is in a fight, with its trees and its boulders wherever they are by now.
export function groundOf(s) {
  const base = mapOf(s.area);
  if (s.solids.every((p, i) => p === base.solids[i])) return base;
  return made[`${s.area} ${s.solids}`] ??= stand(base, [...s.solids]);
}
// solids: the boulders first, then the trees, and then the small stones, which only the stampede has. what: which of them the one in that place of the list is
const stand = (map, solids) => ({ ...map, solids, boulders: solids.slice(0, map.rocks), trees: solids.slice(map.rocks, map.woods), stones: solids.slice(map.woods), solid: p => solids.includes(p) });

export function build(a) {
  const { cols, rows } = a, cells = cols * rows;
  const at = ([c, r]) => r * cols + c;
  const burrows = a.burrows.map(at);
  const axial = p => { const r = Math.floor(p / cols), c = p % cols; return [c - (r - (r & 1)) / 2, r]; };
  // next[p][d] is the hex one step away in direction d, or -1 off the map
  const next = Array.from({ length: cells }, (_, p) => DIRS.map(([dq, dr]) => {
    const [q, r0] = axial(p), r = r0 + dr, c = q + dq + (r - (r & 1)) / 2;
    return r < 0 || r >= rows || c < 0 || c >= cols ? -1 : at([c, r]);
  }));
  const dist = (p1, p2) => {
    const [q, r] = axial(p1), [Q, R] = axial(p2);
    return (Math.abs(q - Q) + Math.abs(r - R) + Math.abs(q + r - Q - R)) / 2;
  };
  // Straight line between two hexes, or null: the direction, and every hex up to and including the end.
  const line = (from, to) => {
    for (let d = 0; d < 6; d++) {
      const path = [];
      for (let p = next[from][d]; p >= 0; p = next[p][d]) { path.push(p); if (p === to) return { d, path }; }
    }
    return null;
  };
  const { stones = [] } = a, rocks = a.boulders.length, woods = rocks + a.trees.length, what = i => (i < rocks ? 'boulder' : i < woods ? 'tree' : 'stone');
  return stand({ cols, rows, cells, burrows, next, dist, line, rocks, woods, what, wildStart: a.wildStart.map(at) }, [...a.boulders, ...a.trees, ...stones].map(at));
}
