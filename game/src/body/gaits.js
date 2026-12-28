// Ways of moving four legs. Feet push back while they are down and swing forward while they are up.
const foot = (p, i, a, reach, lift) => { p['f' + i] += -Math.cos(a) * reach; p['l' + i] += Math.max(0, Math.sin(a)) * lift; };

export function gallop(p, a, { reach = 35, lift = 19, bound = 12, pitch = 0.13 } = {}) {
  foot(p, 0, a, reach, lift); foot(p, 2, a - 0.55, reach, lift);
  foot(p, 1, a - 2.7, reach, lift); foot(p, 3, a - 3.2, reach, lift);
  p.y += Math.max(0, Math.sin(a + 0.4)) * bound;
  p.pitch += Math.sin(a - 0.5) * pitch;
  p.head += Math.sin(a - 1.4) * pitch * 1.3;
  p.sq *= 1 + Math.cos(a - 0.5) * 0.045;             // stretches out and gathers itself
}
export function trot(p, a, { reach = 12, lift = 12, bound = 4 } = {}) {
  foot(p, 0, a, reach, lift); foot(p, 3, a, reach, lift);
  foot(p, 1, a + Math.PI, reach, lift); foot(p, 2, a + Math.PI, reach, lift);
  p.y += Math.abs(Math.sin(a)) * bound;
}
export function walk(p, a, { reach = 19, lift = 12, sway = 4 } = {}) {
  [0, 3, 2, 1].forEach((i, n) => foot(p, i, a - n * Math.PI / 2, reach, lift));
  p.y += Math.sin(a * 2) * sway * 0.6; p.pitch += Math.sin(a) * 0.02 * sway; p.head += Math.sin(a * 2 + 0.7) * 0.03 * sway;
}
