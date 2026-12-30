import { TUNE } from '../tuning.js';

// Goes for whatever is closer: an enemy to strike, or a tree or the boulder to work itself up on. On a tie, the enemy.
// It can only work itself up beside something solid. Worked up enough, it goes for the closest enemy, wherever they are.
// Enraged, it also charges like a restless one, for that round.
// It is never dazed: a brace or a crash only costs it one of its work-ups.
// A strike spends what it had built up. It stays away from whoever it takes for one that braces, unless there is nobody else.
export function dominant(u, R) {
  if (u.raging && R.rush(u)) return;
  const { s, map } = R, worked = s.worked[u.key] || 0, foes = R.softer(u, R.foes(u)), near = f => map.dist(u.pos, f.pos);
  const closest = R.nearest(u, foes), roused = worked >= TUNE.rouse, post = R.cover(u.pos) + 1;      // how far the nearest solid thing with room beside it is

  if (near(closest) === 1) {
    // a strike spends all it had built up, unless a brace stops it: then it only loses one
    const left = s.worked[u.key] = closest.brace ? Math.max(0, worked - 1) : 0;
    return R.strike(u, closest, u.stats.strike + R.boost(u.kind, worked), 'strike', undefined, { worked: left });
  }
  if (roused || near(closest) <= post) return R.walk(u, 2, p => map.dist(p, closest.pos));
  if (post === 1) {
    s.worked[u.key] = Math.min(TUNE.worked, worked + 1);
    const into = map.next[u.pos].find(q => q >= 0 && R.solid(q));
    return R.log(u, 'horn', { worked: s.worked[u.key], into, on: R.what(into) });
  }
  R.walk(u, 2, p => R.cover(p));
}
