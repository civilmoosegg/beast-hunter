import { TUNE } from '../tuning.js';

// Once a round it provokes somebody into charging it, from a place where stepping aside sends them into something: one of their own,
// or a tree or the boulder. Beasts that charge by nature hear it from farther away, and those that never attack don't care.
// Mocking is what gets it ready to step aside, so it does that once a round too. From then on it bites whoever it mocked.
// Without such a place within reach, it goes down a burrow if that takes it to one. If not, it bites whoever
// it can get to, but only once, and with nobody that close it walks to the best place there is.
// If its last chance comes and it has provoked nobody, it does it anyway, only to waste somebody's beat.
export function cheeky(u, R) {
  const { map } = R, walk = R.steps(u, 2), foes = R.foes(u), mark = foes.find(f => f.key === u.mocked);
  // runs up to the closest of them and bites, if it gets there in this beat
  const nip = (list, once) => {
    const [to] = [...R.within(u, u.pos, walk)].flatMap(([p, path]) => list.filter(f => map.dist(p, f.pos) === 1).map(f => ({ f, path }))).sort((a, b) => a.path.length - b.path.length), from = u.pos;
    if (!to) return false;
    if (to.path.length) u.pos = to.path.at(-1);
    R.bites(u, to.f, u.stats.bite, { ...(once && { once }), ...(to.path.length && { from, path: to.path }) });
    return true;
  };
  if (u.mocked) {
    if (mark?.taunted === u) return R.log(u, 'wait');      // it hasn't come yet, and up close it couldn't
    if (mark && nip([mark]) || nip(R.softer(u, foes), true)) return;
    return R.walk(u, 2, p => (mark ? map.dist(p, mark.pos) : R.gap(u, p)));
  }

  const marks = foes.filter(f => f.hears && !f.fooled && !f.dazed), left = TUNE.beats - 1 - R.beat;      // on the last beat nobody would answer
  // the best place to taunt from, up to n steps away from a hex. least: what the charge has to run into, 0 for nothing
  const spot = (from, { n = walk, least = 1, step = 1 } = {}) => {
    let pick = null;
    for (const [p, path] of R.within(u, from, n)) for (const f of marks) {
      const worth = R.wreck(f, p, u) ?? -1, score = worth * 10 - path.length * step;
      if (worth >= least && (!pick || score > pick.score)) pick = { path, f, score };
    }
    return pick;
  };
  const here = left > 0 && (spot(u.pos) || (left === 1 && spot(u.pos, { least: 0 })));
  if (here) return R.taunt(u, here.f, here.path);

  const out = map.burrows.filter(b => R.free(b)).map(b => ({ b, at: spot(b) })).filter(x => x.at).sort((a, b) => b.at.score - a.at.score)[0];
  if (out) return R.tunnel(u, out.b);
  if (nip(R.softer(u, foes), true)) return;
  const far = spot(u.pos, { n: 9, step: 10 });      // the closest one, whatever it is worth
  if (far) return R.walk(u, 2, p => (p === far.path[walk - 1] ? 0 : 1));
  // nobody can be fooled from anywhere right now: it stays near them, ready
  const close = p => Math.min(99, ...(marks.length ? marks : foes).map(f => map.dist(p, f.pos)));
  R.walk(u, 2, p => Math.abs(close(p) - TUNE.goad), 'walk', true);
}
