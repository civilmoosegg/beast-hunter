// Runs in and nips.
export function dog(u, go, R) {
  const t = R.nearest(u, R.foes(u));
  if (R.map.dist(u.pos, t.pos) !== 1) return R.walk(u, 2, p => R.map.dist(p, t.pos));
  const sl = R.slip(t, 0, false);
  if (sl) { u.strikes++; return R.log(u, 'nip', { target: t.key, slips: [sl] }); }
  R.log(u, 'nip', { target: t.key, ...R.wound(u, t, 1, 2) });
}
