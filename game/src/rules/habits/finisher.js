import { TUNE } from '../tuning.js';
import { bravery } from '../levels.js';

// Circles, and dives once a round. The more bravery the other side is missing, the harder it hits, see weigh(). It dives as soon as that
// would break them, on any beat, or else on the last one. If it lands with beats to spare it cowers away from whoever is close. If somebody
// slipped it, it only takes part of that, and it stays where it fell, within reach.
export function finisher(u, R) {
  const { s } = R;
  if (!u.air) return u.landed && !u.missed ? cower(u, R) : R.log(u, 'grounded');
  const sum = side => weigh(u, s, side), open = R.foes(u).filter(t => R.landing(u, t) >= 0);      // it needs room to come down beside them
  const dive = t => { const w = sum(t.side); R.dive(u, t, w.base + w.more, R.landing(u, t), w); };
  if (s.training) return open.length && R.beat + 1 >= TUNE.hunt ? dive(R.nearest(u, open)) : R.circle(u);      // nobody breaks there, so there is nothing to wait for
  const prey = R.nearest(u, open.filter(t => { if (s.safe?.[t.side]) return false; const w = sum(t.side); return R.expect(u, t, w.base + w.more) >= s.pool[t.side]; }));
  if (prey) return dive(prey);
  if (R.beat === TUNE.beats - 1 && open.length) return dive(R.nearest(u, open));
  R.circle(u);
}
function cower(u, R) {
  const e = R.walk(u, TUNE.flees, p => -R.gap(u, p), 'back', true);
  if (e?.type === 'wait') e.type = 'grounded';      // it is already as far as it can get
}
// What its dive is made of, so it can be shown. base: against a side with all its bravery. more: one for each `each` of it that are missing,
// up to `most`. full and left: how much it can have, and how much it has.
// up: against the dummy, that counts what it has taken, and not what it has left. Of two teams, only what its own has done
export function weigh(u, s, side) {
  const base = u.stats.graze, left = s.score ? TUNE.dummy.full - s.score[u.side] : s.safe?.[side] || s.pool[side], made = (each, full, most) => {
    const more = Math.max(0, Math.min(most, Math.floor((full - left) / each)));
    // won: the bravery it wins, 1 for the smallest dive and up to `spoils` for the biggest, in step with what it takes
    return { base, more, each, most, full, left, won: 1 + (most > 0 ? Math.round((u.stats.spoils - 1) * more / most) : 0) };
  };
  if (s.training) return { ...made(TUNE.dummy.grows, TUNE.dummy.full, TUNE.dummy.dive - base), up: true };
  return made(TUNE.grows, s.open ? TUNE.max[0] : bravery(s.area, 'max', side), u.stats.dive - base);      // in an open field everybody has as much as yours would
}
