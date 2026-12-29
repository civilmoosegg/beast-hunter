import { TUNE } from '../tuning.js';

// Runs in and bites twice.
export function nimble(u, R) {
  const t = R.nearest(u, R.foes(u));
  if (R.map.dist(u.pos, t.pos) === 1) return R.strike(u, t, TUNE.bite, 'nip', { hits: 2 });
  R.walk(u, 2, p => R.map.dist(p, t.pos));
}
