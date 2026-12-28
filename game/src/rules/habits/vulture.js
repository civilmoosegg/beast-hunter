import { TUNE } from '../tuning.js';

// Circles, dives on beat 4, and is on the ground and reachable on beat 5.
export function vulture(u, go, R) {
  u.air = true;
  const t = R.nearest(u, R.foes(u)), { dist, next } = R.map;
  if (!t) return R.log(u, 'wait');
  if (R.beat !== 3) return R.walk(u, 2, p => Math.abs(dist(p, t.pos) - 1), 'fly');
  const land = [...next[t.pos], u.pos].filter(R.free).sort((a, b) => dist(a, u.pos) - dist(b, u.pos))[0], from = u.pos;
  if (land === undefined) return R.log(u, 'wait');
  u.pos = land;
  const sl = R.slip(t, 0, false), miss = TUNE.max - R.s.pool[t.side];
  u.air = false;
  R.log(u, 'dive', { from, path: [land], target: t.key, ...(sl ? { slips: [sl] } : R.wound(u, t, 2 + Math.floor(miss * TUNE.dive))) });
}
