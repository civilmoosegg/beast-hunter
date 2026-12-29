import { TUNE } from '../tuning.js';

// Stays near its partner, close enough to call, and bellows: that heals when its side is low, and strengthens every hit otherwise.
// Once a charge or a dive breaks its brace, it runs back to its partner and stays quiet for the rest of the round.
export function wary(u, R) {
  const { s, map } = R, a = R.ally(u), far = a ? map.dist(u.pos, a.pos) : 0, back = p => map.dist(p, a.pos);
  if (u.quiet) return far > 1 ? R.walk(u, 2, back, 'back', true) : R.log(u, 'wait');
  if (far > TUNE.call) return R.walk(u, 2, back, 'walk', true);
  if (R.beat === 0) return R.log(u, 'watch');
  if (s.pool[u.side] <= TUNE.max[u.side] * TUNE.low) return R.log(u, 'bellow', { heal: R.gain(u.side, TUNE.mend) });
  s.roar[u.side] = Math.min(TUNE.roar, s.roar[u.side] + 1);
  R.log(u, 'bellow', { roar: s.roar[u.side] });
}
