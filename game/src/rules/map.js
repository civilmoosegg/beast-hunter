// Hex geometry. A place is a single number: row * cols + column.
import { AREAS } from './areas.js';

const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const made = {};

export function mapOf(area) {
  return made[area] ??= build(AREAS[area]);
}

function build(a) {
  const { cols, rows } = a, cells = cols * rows;
  const at = ([c, r]) => r * cols + c;
  const boulder = at(a.boulder), trees = a.trees.map(at), burrows = a.burrows.map(at);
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
  return {
    cols, rows, cells, boulder, trees, burrows, next, dist, line,
    solid: p => p === boulder || trees.includes(p),
    wildStart: a.wildStart.map(at), myStart: a.myStart.map(at),
  };
}
