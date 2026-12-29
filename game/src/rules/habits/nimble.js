import { TUNE } from '../tuning.js';

// Bites twice. In a straight line it dashes up to whoever it bites in the same beat, and otherwise it runs closer first.
// The dash only brings it there: the bites are still an attack in place.
export function nimble(u, R) {
  const { map } = R, foes = R.foes(u), t = R.nearest(u, foes), line = (from, f) => R.clearLine(u, from, f, TUNE.dash);
  const bite = (f, also) => R.strike(u, f, TUNE.bite, 'nip', { hits: 2 }, also);
  if (map.dist(u.pos, t.pos) === 1) return bite(t);
  const mark = R.nearest(u, foes.filter(f => line(u.pos, f))), l = mark && line(u.pos, mark);
  if (l) { const from = u.pos, path = l.path.slice(0, -1); u.pos = path.at(-1); return bite(mark, { from, path }); }
  R.walk(u, 2, p => map.dist(p, t.pos) - (line(p, t) ? 0.5 : 0));
}
