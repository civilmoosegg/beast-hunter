import { TUNE } from '../tuning.js';

// Stays near its partner, close enough to call, and bellows: that gives its side bravery for itself and for each of its own that hears it, and never anything else.
// On beat 1 it always gets its brace ready, and after a bellow it rests for a beat. So it bellows on beats 2 and 4, or 3 and 5 if it had to walk first.
// Its brace wears out after stopping a few attacks, and that changes nothing in what it does. Once a charge, a dive or a stone breaks it, it runs back to its partner and stays quiet for the rest of the round.
export function wary(u, R) {
  const { map } = R, a = R.ally(u), far = a ? map.dist(u.pos, a.pos) : 0, back = p => map.dist(p, a.pos);
  if (u.quiet) return far > 1 ? R.walk(u, 2, back, 'back', true) : R.log(u, 'wait');
  if (R.beat === 0) return R.log(u, 'watch', { ready: true });
  if (far > TUNE.call) return R.walk(u, 2, back, 'walk', true);
  if (R.beat < u.rests) return R.log(u, 'watch');
  u.rests = R.beat + 1 + TUNE.breath;
  const heard = R.allies(u).filter(x => map.dist(u.pos, x.pos) <= TUNE.call);
  R.log(u, 'bellow', { heard: heard.map(x => x.key), heal: R.gain(u.side, u.stats.own + (heard.length && Math.max(0, u.stats.rally * heard.length + u.shift))) });
}
