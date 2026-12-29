import { TUNE } from '../tuning.js';

// Lives on the ground next to trees and the boulder. It takes off with something heavy, drops it on somebody a beat later,
// and comes down beside a tree or the boulder again.
export function thrower(u, R) {
  const { map } = R, beside = p => map.next[p].find(q => q >= 0 && R.solid(q)), prey = R.nearest(u, R.foes(u));
  if (u.air && u.loaded) {
    if (prey && map.dist(u.pos, prey.pos) <= TUNE.lob) return R.drop(u, prey, TUNE.stone);
    return prey ? R.walk(u, 2, p => map.dist(p, prey.pos), 'fly') : R.log(u, 'wait');
  }
  if (u.air) return R.settle(u);
  if (beside(u.pos) !== undefined) { u.air = u.loaded = true; return R.log(u, 'rise', { from: beside(u.pos) }); }
  R.walk(u, 2, p => R.cover(p));
}
