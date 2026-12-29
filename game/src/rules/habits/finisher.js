import { TUNE } from '../tuning.js';

// Circles, and dives only if that would break the other side. After a dive it is on the ground, within reach.
export function finisher(u, R) {
  if (!u.air) return R.log(u, 'grounded');
  const foe = 1 - u.side, base = TUNE.dive[0] + Math.floor(TUNE.dive[1] * (1 - R.s.pool[foe] / TUNE.max[foe]));
  const prey = R.beat + 1 >= TUNE.hunt && R.nearest(u, R.foes(u).filter(t => R.damage(u, t, base, true) >= R.s.pool[t.side]));
  const land = prey ? R.landing(u, prey) : -1;
  if (land < 0) return R.circle(u);
  R.dive(u, prey, base, land);
}
