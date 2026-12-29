import { TUNE } from '../tuning.js';

// Taunts beasts that charge, from a place where stepping aside sends them into something: one of their own, or a tree or the boulder.
// Anyone else who attacks has to be closer to hear it, and goes after it: then it runs, and leads them around.
// If there is nobody to taunt within reach, it spends the beat going down a burrow to look for a better place.
export function cheeky(u, R) {
  const { map } = R, foes = R.foes(u), open = foes.filter(f => f.attacks && !f.dazed && !f.taunted), marks = open.filter(f => f.charges);
  const wreck = from => {
    let pick = null;
    for (const [p, path] of R.within(u, from, 2)) for (const f of marks) {
      const worth = R.wreck(f, p, u);
      if (worth && (!pick || worth * 10 - path.length > pick.score)) pick = { path, f, score: worth * 10 - path.length };
    }
    return pick;
  };
  // from as far as they can hear it
  const tease = from => {
    let pick = null;
    for (const [p, path] of R.within(u, from, 2)) for (const f of open) {
      const d = map.dist(p, f.pos);
      if (!f.charges && d <= TUNE.tease && (!pick || d * 10 - path.length > pick.score)) pick = { path, f, score: d * 10 - path.length };
    }
    return pick;
  };
  const late = R.beat === TUNE.beats - 1, spot = !late && (wreck(u.pos) || tease(u.pos));      // on the last beat nobody would answer
  if (spot) return R.taunt(u, spot.f, spot.path);

  const close = p => Math.min(99, ...(marks.length ? marks : foes).map(f => map.dist(p, f.pos))), holes = map.burrows.filter(b => R.free(b));
  if (marks.length) {
    const out = holes.map(b => ({ b, score: (wreck(b)?.score ?? 0) * 10 - close(b) })).sort((a, b) => b.score - a.score)[0];
    if (!out || (map.burrows.includes(u.pos) && out.score <= -close(u.pos))) return R.log(u, 'wait');
    return R.tunnel(u, out.b);
  }
  const chaser = foes.some(f => f.taunted === u), prey = !chaser && !late && R.nearest(u, open);
  R.walk(u, 2, p => (prey ? map.dist(p, prey.pos) : -close(p)), 'walk', true);
}
