import { TUNE } from '../tuning.js';

// Charges the nearest target in a clear line, or whoever it takes for one that braces, because a charge breaks that.
// After a charge it must run before the next one.
export function restless(u, R) {
  if (!u.turned) {
    const l = R.foes(u).map(t => ({ ...R.clearLine(u, u.pos, t), t })).filter(x => x.path).sort((a, b) => R.braced(u, b.t) - R.braced(u, a.t) || a.path.length - b.path.length)[0];
    if (l) return R.charge(u, l.d, TUNE.charge);
  }
  u.turned = false;
  // the longest straight run, and better if it ends lined up with a target
  let best = null, bs = -1e9;
  for (let d = 0; d < 6; d++) {
    const path = [];
    for (let p = R.map.next[u.pos][d]; R.free(p) && path.length < R.steps(u, 4); p = R.map.next[p][d]) {
      path.push(p);
      const v = path.length + (R.foes(u).some(t => R.clearLine(u, p, t)) ? 4 : 0);
      if (path.length > 1 && v > bs) { bs = v; best = [...path]; }
    }
  }
  if (!best) return R.walk(u, 1, p => -R.gap(u, p), 'run');
  const from = u.pos;
  u.pos = best.at(-1);
  R.log(u, 'run', { from, path: best });
}
