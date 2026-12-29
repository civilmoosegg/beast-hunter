import { TUNE } from '../tuning.js';

// Goes for whatever is closer: an enemy to strike, or a tree or the boulder to work itself up on. On a tie, the enemy.
// It can only work itself up beside something solid. Worked up enough, it hunts whoever has fought the least, wherever they are.
// A strike spends what it had built up.
export function dominant(u, R) {
  const { s, map } = R, worked = s.worked[u.key] || 0, foes = R.foes(u), near = f => map.dist(u.pos, f.pos);
  const closest = R.nearest(u, foes), roused = worked >= TUNE.rouse, post = R.cover(u.pos) + 1;      // how far the nearest solid thing with room beside it is

  if (near(closest) === 1) {
    s.worked[u.key] = 0;
    return R.strike(u, closest, TUNE.strike + R.boost(u.kind, worked), 'strike', undefined, { worked: 0 });
  }
  if (roused || near(closest) <= post) {
    const prey = roused ? [...foes].sort((a, b) => a.strikes - b.strikes || near(a) - near(b))[0] : closest;
    return R.walk(u, 2, p => map.dist(p, prey.pos));
  }
  if (post === 1) {
    s.worked[u.key] = Math.min(TUNE.worked, worked + 1);
    return R.log(u, 'horn', { worked: s.worked[u.key], into: map.next[u.pos].find(q => q >= 0 && R.solid(q)) });
  }
  R.walk(u, 2, p => R.cover(p));
}
