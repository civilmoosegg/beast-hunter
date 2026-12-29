import { TUNE } from '../tuning.js';

// Never attacks. It provokes others into charging it, from a place where stepping aside sends them into something: one of their own,
// or a tree or the boulder. Beasts that charge by nature hear it from farther away, and those that never attack don't care.
// Nobody falls for it twice in a round.
// Without such a place within reach, it spends the beat getting to one: down a burrow if that takes it there, or on foot.
// If its last chance comes and it has provoked nobody, it does it anyway, only to waste somebody's beat.
export function cheeky(u, R) {
  const { map } = R, walk = R.steps(u, 2), marks = R.foes(u).filter(f => f.hears && !f.fooled && !f.dazed), left = TUNE.beats - 1 - R.beat;      // on the last beat nobody would answer
  // the best place to taunt from, up to n steps away from a hex. least: what the charge has to run into, 0 for nothing
  const spot = (from, { n = walk, least = 1, step = 1 } = {}) => {
    let pick = null;
    for (const [p, path] of R.within(u, from, n)) for (const f of marks) {
      const worth = R.wreck(f, p, u) ?? -1, score = worth * 10 - path.length * step;
      if (worth >= least && (!pick || score > pick.score)) pick = { path, f, score };
    }
    return pick;
  };
  const here = left > 0 && (spot(u.pos) || (left === 1 && !u.mocked && spot(u.pos, { least: 0 })));
  if (here) return R.taunt(u, here.f, here.path);

  const out = map.burrows.filter(b => R.free(b)).map(b => ({ b, at: spot(b) })).filter(x => x.at).sort((a, b) => b.at.score - a.at.score)[0];
  if (out) return R.tunnel(u, out.b);
  const far = spot(u.pos, { n: 9, step: 10 });      // the closest one, whatever it is worth
  if (far) return R.walk(u, 2, p => (p === far.path[walk - 1] ? 0 : 1));
  // nobody can be fooled from anywhere right now: it stays near them, ready
  const close = p => Math.min(99, ...(marks.length ? marks : R.foes(u)).map(f => map.dist(p, f.pos)));
  R.walk(u, 2, p => Math.abs(close(p) - TUNE.goad), 'walk', true);
}
