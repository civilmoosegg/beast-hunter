import { TUNE } from '../tuning.js';

// Circles, and dives as soon as that would break the other side. If the last beat comes and it never did, it dives anyway,
// for much less. After a dive it is on the ground, within reach.
export function finisher(u, R) {
  if (!u.air) return R.log(u, 'grounded');
  const open = R.foes(u).filter(t => R.landing(u, t) >= 0);      // it needs room to come down beside them
  const dive = (t, base) => { R.dive(u, t, base, R.landing(u, t)); };
  const prey = R.beat + 1 >= TUNE.hunt && R.nearest(u, open.filter(t => R.expect(u, t, u.stats.dive) >= R.s.pool[t.side]));
  if (prey) return dive(prey, u.stats.dive);
  if (R.beat === TUNE.beats - 1 && open.length) return dive(R.nearest(u, open), u.stats.graze);
  R.circle(u);
}
