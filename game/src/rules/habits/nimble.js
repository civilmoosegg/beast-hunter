import { TUNE } from '../tuning.js';

// Once a round its burrow takes it somewhere: away from a charge, or up beside somebody, to bite from below. That is whoever it
// takes for one that never attacks, because no brace stops it there, and otherwise the closest.
// The rest of the time it bites twice. In a straight line it dashes up to whoever it bites in the same beat, and otherwise it
// runs closer first. The dash only brings it there: those bites are still an attack in place.
export function nimble(u, R) {
  const { map } = R, foes = R.foes(u), t = R.nearest(u, R.softer(u, foes)), line = (from, f) => { const l = R.clearLine(u, from, f, TUNE.dash); return l && R.free(l.path.at(-2), u) ? l : null; };      // and room to stop
  const bite = (f, also) => R.strike(u, f, u.stats.bite, 'nip', { hits: 2 }, also);

  if (u.evade && R.beat + 1 >= TUNE.dig) {
    const door = f => R.nearest(u, map.burrows.filter(b => R.free(b) && map.dist(b, f.pos) === 1).map(pos => ({ pos })))?.pos;
    const open = foes.filter(f => door(f) !== undefined), prey = R.nearest(u, open.filter(f => R.seems(u, f)?.supports)) ?? R.nearest(u, open);
    if (prey) { const from = u.pos, out = door(prey); u.evade = false; u.pos = out; return bite(prey, { from, out }); }
  }
  if (map.dist(u.pos, t.pos) === 1) return bite(t);
  const mark = R.nearest(u, R.softer(u, foes.filter(f => line(u.pos, f)))), l = mark && line(u.pos, mark);
  if (l) { const from = u.pos, path = l.path.slice(0, -1); u.pos = path.at(-1); return bite(mark, { from, path }); }
  R.walk(u, 2, p => map.dist(p, t.pos) - (line(p, t) ? 0.5 : 0));
}
