import { TUNE } from '../tuning.js';

// Once a round its burrow takes it somewhere: away from a charge, or up beside whoever has fought the least, to bite from below.
// The rest of the time it bites twice. In a straight line it dashes up to whoever it bites in the same beat, and otherwise it
// runs closer first. The dash only brings it there: those bites are still an attack in place.
export function nimble(u, R) {
  const { map } = R, foes = R.foes(u), t = R.nearest(u, foes), line = (from, f) => R.clearLine(u, from, f, TUNE.dash);
  const bite = (f, also) => R.strike(u, f, TUNE.bite, 'nip', { hits: 2 }, also);

  if (u.evade && R.beat + 1 >= TUNE.dig) {
    const least = Math.min(...foes.map(f => f.strikes)), door = f => R.nearest(u, map.burrows.filter(b => R.free(b) && map.dist(b, f.pos) === 1).map(pos => ({ pos })))?.pos;
    const calm = R.nearest(u, foes.filter(f => f.strikes === least && door(f) !== undefined));
    if (calm) { const from = u.pos, out = door(calm); u.evade = false; u.pos = out; return bite(calm, { from, out }); }
  }
  if (map.dist(u.pos, t.pos) === 1) return bite(t);
  const mark = R.nearest(u, foes.filter(f => line(u.pos, f))), l = mark && line(u.pos, mark);
  if (l) { const from = u.pos, path = l.path.slice(0, -1); u.pos = path.at(-1); return bite(mark, { from, path }); }
  R.walk(u, 2, p => map.dist(p, t.pos) - (line(p, t) ? 0.5 : 0));
}
