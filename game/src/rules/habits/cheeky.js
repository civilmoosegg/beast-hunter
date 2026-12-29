import { TUNE } from '../tuning.js';

// Taunts beasts that charge, from a place where stepping aside sends them into something: one of their own, or a tree or the boulder.
// If there is no such place within reach, it spends the beat going down a burrow to look for a better one.
export function cheeky(u, R) {
  const { map } = R, foes = R.foes(u), marks = foes.filter(f => f.charges && !f.dazed && !f.taunted);
  const best = from => {
    let pick = null;
    for (const [p, path] of R.within(u, from, 2)) for (const f of marks) {
      const worth = R.wreck(f, p, u);
      if (worth && (!pick || worth * 10 - path.length > pick.score)) pick = { path, f, score: worth * 10 - path.length };
    }
    return pick;
  };
  const late = R.beat === TUNE.beats - 1, spot = !late && best(u.pos);      // on the last beat nobody would answer
  if (spot) return R.taunt(u, spot.f, spot.path);

  const close = p => Math.min(99, ...(marks.length ? marks : foes).map(f => map.dist(p, f.pos))), holes = map.burrows.filter(b => R.free(b));
  if (foes.some(f => f.charges)) {
    const out = holes.map(b => ({ b, score: (best(b)?.score ?? 0) * 10 - close(b) })).sort((a, b) => b.score - a.score)[0];
    if (!out || (map.burrows.includes(u.pos) && out.score <= -close(u.pos))) return R.log(u, 'wait');
    return R.tunnel(u, out.b);
  }
  // nobody here charges: it draws whoever does attack after itself, and keeps out of reach
  const prey = R.nearest(u, foes.filter(f => f.attacks && !f.taunted));
  if (prey && !late && map.dist(u.pos, prey.pos) > 1) {
    const from = [...R.within(u, u.pos, 2)].map(([p, path]) => ({ path, d: map.dist(p, prey.pos) })).filter(o => o.d <= TUNE.goad).sort((a, b) => b.d - a.d || a.path.length - b.path.length)[0];
    if (from) return R.taunt(u, prey, from.path);
  }
  R.walk(u, 2, p => (prey ? map.dist(p, prey.pos) : -close(p)), 'walk', true);
}
