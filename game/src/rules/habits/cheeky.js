import { TUNE } from '../tuning.js';

// It never attacks. Twice a round it runs up to where somebody can hear it and provokes them into charging it, all in the same beat, and each
// time it gets ready to step aside once. It would rather do it where that sends them into something: one of their own, or a tree or the boulder.
// Beasts that charge by nature hear it from farther away, those that never attack don't care, and nobody falls for it twice.
// It waits for one to come before it goes for the next. With nobody within reach it takes a burrow to where there is, or walks there.
// One in the air can be taunted too, and it dives at it.
// Once there is nobody left to mock, it runs off.
export function cheeky(u, R) {
  const { map } = R, walk = R.steps(u, 2), foes = [...R.foes(u), ...R.flyers(u)], left = TUNE.beats - 1 - R.beat;      // on the last beat nobody would answer
  if (foes.some(f => f.taunted === u)) return R.log(u, 'wait');      // it hasn't come yet
  const marks = left > 0 && u.mocks < TUNE.mocks ? foes.filter(f => f.hears && !f.fooled && !f.dazed) : [];
  // the best place to taunt from, up to n steps away from a hex. What the charge would run into counts most, and then how close it is
  const spot = (from, { n = walk, step = 1 } = {}) => {
    let pick = null;
    for (const [p, path] of R.within(u, from, n)) for (const f of marks) {
      const worth = R.wreck(f, p, u) ?? -1, score = worth * 10 - path.length * step;
      if (worth >= 0 && (!pick || score > pick.score)) pick = { path, f, score };
    }
    return pick;
  };
  const here = spot(u.pos);
  if (here) return R.taunt(u, here.f, here.path);

  const out = map.burrows.filter(b => R.free(b)).map(b => ({ b, at: spot(b) })).filter(x => x.at).sort((a, b) => b.at.score - a.at.score)[0];
  if (out) return R.tunnel(u, out.b);
  const far = spot(u.pos, { n: 9, step: 10 });      // the closest one, whatever it is worth
  if (far) return R.walk(u, 2, p => (p === far.path[walk - 1] ? 0 : 1));
  // somebody could still be fooled, but from nowhere right now: it stays near them, ready
  if (marks.length) { const close = p => Math.min(...marks.map(f => map.dist(p, f.pos))); return R.walk(u, 2, p => Math.abs(close(p) - TUNE.goad), 'walk', true); }
  R.walk(u, 2, p => -R.gap(u, p), 'back', true);
}
