import { TUNE } from '../tuning.js';

// Works itself up on the boulder. Once challenged or worked up enough, it hunts whoever has fought the least
// and strikes in place. The strike spends what it had built up.
export function dominant(u, R) {
  const { s, map } = R, worked = s.worked[u.key] || 0, foes = R.foes(u);
  const byRock = p => map.next[map.boulder].includes(p), near = f => map.dist(u.pos, f.pos);
  const [calm] = foes.sort((a, b) => a.strikes - b.strikes || near(a) - near(b)), close = foes.find(f => near(f) === 1);
  const prey = u.taunted && !u.taunted.air ? u.taunted : calm;      // a taunt draws it away from whoever it wanted
  const challenged = (u.w ? u.w.angry : u.hurt) || u.taunted || close || foes.some(f => byRock(f.pos));

  if (worked && close) {
    s.worked[u.key] = 0; u.taunted = null;
    if (u.w) u.w.angry = false;
    return R.strike(u, close, TUNE.strike + worked, 'strike', undefined, { worked: 0 });
  }
  if (worked >= TUNE.rouse || (worked && challenged)) return R.walk(u, 2, p => map.dist(p, prey.pos));
  if (byRock(u.pos) || challenged) {
    s.worked[u.key] = Math.min(TUNE.worked, worked + 1);
    return R.log(u, 'horn', { worked: s.worked[u.key], ...(byRock(u.pos) && { into: map.boulder }) });     // away from the boulder it paws the ground
  }
  R.walk(u, 2, p => map.dist(p, map.boulder) * 2 + map.dist(p, prey.pos) / 9);
}
