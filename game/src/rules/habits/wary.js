import { TUNE } from '../tuning.js';

// Keeps its distance, stays near its partner and bellows. Once spooked, it charges.
export function wary(u, go, R) {
  const { s, map } = R;
  if (go || u.spooked) return R.hunt(u, R.nearest(u, R.foes(u)), TUNE.wary);
  const a = R.ally(u);
  if (R.gap(u, u.pos) <= 2) {
    const before = u.pos;
    R.walk(u, 2, p => -R.gap(u, p) * 3 + (a ? map.dist(p, a.pos) : 0), 'back', true);
    if (u.pos === before) u.spooked = true;      // cornered
    return;
  }
  if (a && map.dist(u.pos, a.pos) > 3) return R.walk(u, 2, p => map.dist(p, a.pos) + (R.gap(u, p) <= 2 ? 5 : 0), 'walk', true);
  if (R.beat === 0) return R.log(u, 'watch');
  s.roar[u.side] = Math.min(TUNE.roar, s.roar[u.side] + 1);
  R.log(u, 'bellow');
}
