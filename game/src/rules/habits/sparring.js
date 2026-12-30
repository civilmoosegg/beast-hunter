import { KINDS } from '../kinds.js';
import { TUNE } from '../tuning.js';

// Only in the training, in a round with somebody that dodges or braces, so there is something to dodge or to brace against. It goes for that one, and
// knows two things: biting once, and charging. A brace is bitten first, so it is seen holding, and charged later, so it is seen breaking.
const FAR = 3;      // how far it runs in a beat
export function sparring(u, R) {
  const { map } = R, foes = R.foes(u), skilled = foes.filter(f => KINDS[f.kind].braces || KINDS[f.kind].evades), t = R.nearest(u, skilled.length ? skilled : foes);
  const beside = [...R.within(u, u.pos, FAR)].filter(([p]) => map.dist(p, t.pos) === 1).sort((a, b) => a[1].length - b[1].length)[0], line = p => R.clearLine(u, p, t);
  const bite = () => { const from = u.pos, path = beside[1]; if (path.length) u.pos = path.at(-1); R.bites(u, t, u.stats.bite, { once: true, ...(path.length && { from, path }) }); };
  if (t.brace && !u.tested) { if (!beside) return R.walk(u, FAR, p => map.dist(p, t.pos)); u.tested = true; return bite(); }
  // one that has to mock first gets the time to do it
  const early = KINDS[t.kind].evades === 'taunt' && !t.mocked && R.beat < 3, l = !early && !u.turned && line(u.pos);
  u.turned = false;
  if (l) return R.charge(u, l.d, u.stats.charge);
  if (beside && !beside[1].length && !early && !t.brace) return bite();
  if (KINDS[t.kind].burrows && R.beat === 0) return ambush(u, t, R);
  // a place to charge from, not too close
  R.walk(u, FAR, p => (line(p) ? Math.abs(map.dist(p, t.pos) - 3) * 0.1 : 5 + Math.abs(map.dist(p, t.pos) - 2)), 'walk', true);
}
// A nimble one is about to run up to the dummy, and in its second turn it already spends its burrow on it. So this one goes to where it will have
// a clear line to it by then, or it would never be seen vanishing.
function ambush(u, t, R) {
  const { map } = R, d = R.ally(u), near = map.dist(t.pos, d.pos) === 1, dash = R.clearLine(t, t.pos, d, TUNE.dash), stop = dash?.path.at(-2);
  const reach = [...R.within(t, t.pos, 2).keys()].filter(p => p !== t.pos), gap = p => map.dist(p, d.pos) - (R.clearLine(t, p, d, TUNE.dash) ? 0.5 : 0), least = Math.min(...reach.map(gap));
  const there = near ? [t.pos] : dash && R.free(stop, t) ? [stop] : reach.filter(p => gap(p) === least);
  // its own place doesn't get in the way, because it will have left it
  const clear = p => p === t.pos || p === u.pos || R.free(p), sees = (p, q) => { const l = map.line(p, q); return p !== q && !!l && l.path.length >= TUNE.runup && l.path.length <= TUNE.reach && l.path.slice(0, -1).every(clear); };
  R.walk(u, FAR, p => -there.filter(q => sees(p, q)).length / there.length + map.dist(p, u.pos) * 0.01, 'walk', true);
}
