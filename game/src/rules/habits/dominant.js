import { TUNE } from '../tuning.js';

// Horns the boulder to work itself up. Once challenged, it hunts whoever has fought the least.
export function dominant(u, go, R) {
  const { s, map } = R, worked = s.worked[u.key] || 0, foes = R.foes(u);
  const byRock = p => map.next[map.boulder].includes(p);
  if (go || (u.w ? u.w.angry : u.hurt) || foes.some(f => byRock(f.pos))) {
    const t = [...foes].sort((a, b) => (b.brace - a.brace) || a.strikes - b.strikes || map.dist(u.pos, a.pos) - map.dist(u.pos, b.pos))[0];
    const before = u.strikes;
    R.hunt(u, t, TUNE.dominant + worked, { through: true });
    if (u.strikes > before) s.worked[u.key] = 0;
    return;
  }
  if (byRock(u.pos)) { s.worked[u.key] = Math.min(TUNE.worked, worked + 1); return R.log(u, 'horn', { into: map.boulder }); }
  R.walk(u, 2, p => map.dist(p, map.boulder) * 2 + map.dist(p, R.nearest(u, foes).pos) / 9);
}
