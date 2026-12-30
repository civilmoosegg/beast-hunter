// Grass and flowers for one place, around its middle. They are only to look at.
import { TAU, dice, mix } from '../../core/math.js';
import { blade, line, oval, tuft } from './brush.js';

// n blades over a place, the ones at the back first
export function sward(c, { n, tall, tones, seed, ground, lean = 9, w = 5.4, heads = null, rx = 47, ry = 25 }) {
  const r = dice(seed); oval(c, ground, 0, 0, rx + 2, ry + 2); const all = [];
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()); all.push([Math.cos(a) * d * rx, Math.sin(a) * d * ry, tall * (0.7 + r() * 0.5), (r() - 0.35) * lean * 2, tones[Math.floor(r() * tones.length)], r()]); }
  for (const [x, y, l, s, color, k] of all.sort((a, b) => a[1] - b[1])) { blade(c, x, y + 5, l, s, w, color); if (heads && k < heads.often) heads.draw(c, x + s, y + 5 - l, k); }
}
export const LUSH = ['#6f9430', '#88ad3c', '#a5c652', '#5c7f28'], STEM = ['#8a8f3a', '#a89a42', '#73803a', '#a8703f'];
export const plume = (c, x, y) => { for (const a of [-0.75, 0, 0.75]) { c.save(); c.translate(x, y + 5); c.rotate(a); oval(c, '#8c3f4a', 0, -7, 2, 7.5); c.restore(); } };
export const GRASS = {
  sweet: seed => c => sward(c, { n: 95, tall: 23, tones: LUSH, seed, ground: '#a3a03a' }),
  tall: seed => c => sward(c, { n: 62, tall: 46, tones: STEM, seed, ground: '#b9983a', lean: 11, w: 5, heads: { often: 0.3, draw: plume } }),
};

const petals = (c, x, y, n, long, wide, color, tilt = 0.72, turn = 0) => { c.save(); c.translate(x, y); c.scale(1, tilt); for (let i = 0; i < n; i++) { c.save(); c.rotate(turn + i / n * TAU); oval(c, color, 0, -long * 0.62, wide, long * 0.55); c.restore(); } c.restore(); };
const stem = (c, x, y, tx, ty, color = '#5d7a26') => line(c, color, 2.8, new Path2D(`M${x} ${y}Q${x} ${mix(y, ty, 0.6)} ${tx} ${ty}`));
// each kind: how tall it grows, how many heads there are on a place, and one head
export const FLOWERS = {
  coneflower: { tall: 32, n: 9, head(c, x, y) { for (const [a, t] of [[-10, 0.95], [-5, 0.45], [0, 0], [5, -0.45], [10, -0.95]]) oval(c, a % 2 ? '#a24fb0' : '#bd6cc9', x + a, y + 5 - Math.abs(a) * 0.16, 3.4, 8, t); oval(c, '#6b2f1a', x, y - 1, 7, 5.6); oval(c, '#b9582a', x - 1, y - 2.6, 4.6, 3); } },
  blazingStar: { tall: 46, n: 8, head(c, x, y, r) { for (let i = 0; i < 9; i++) { const k = i / 8, w = 6.6 - k * 3.4; oval(c, i % 2 ? '#8b46b5' : '#aa66d0', x + (i % 2 ? 1.6 : -1.6), y + 24 - i * 3.9, w, 3.8); } oval(c, '#c98fe6', x - 1, y - 8, 2.2, 3); } },
  butterflyWeed: { tall: 26, n: 8, head(c, x, y) { for (const [a, b, d] of [[-9, 2, 0], [9, 2, 0], [0, 4, 0], [-5, -3, 1], [5, -3, 1], [0, -6, 1], [-12, -1, 1], [12, -1, 1]]) { oval(c, d ? '#fb8b24' : '#d95f0e', x + a, y + b, 4.4, 3.6); oval(c, '#ffc069', x + a - 0.8, y + b - 1, 1.6, 1.3); } } },
  globemallow: { tall: 34, n: 8, head(c, x, y) { for (const [a, b, s] of [[-5, 13, 1], [6, 7, 1], [-3, 0, 0.9], [3, -7, 0.7]]) { petals(c, x + a, y + b, 5, 7.6 * s, 3.8 * s, '#f2772b', 0.85); oval(c, '#ffd98a', x + a, y + b, 2 * s, 1.8 * s); } } },
  sunflower: { tall: 40, n: 6, head(c, x, y) { petals(c, x, y, 12, 14, 3.2, '#e08e0b', 0.86, 0.26); petals(c, x, y, 12, 13, 3, '#ffd21f', 0.86); oval(c, '#4a2412', x, y, 6.6, 5.8); oval(c, '#7a4322', x - 1, y - 1.4, 3.8, 2.8); } },
  goldenrod: { tall: 38, n: 8, head(c, x, y) { for (const [a, b, w, t] of [[-8, 9, 9, 0.5], [8, 6, 9, -0.5], [-6, 0, 7.4, 0.5], [6, -3, 6.6, -0.5], [0, -8, 4.6, 0]]) { oval(c, '#dd9f00', x + a, y + b + 1.6, w, 3.8, t); oval(c, '#ffe14a', x + a, y + b, w * 0.88, 2.9, t); } } },
  yarrow: { tall: 28, n: 8, head(c, x, y) { oval(c, '#cfc7ae', x, y + 2.6, 14, 5); for (const [a, b] of [[-10, 0], [10, 0], [-5, 2.4], [5, 2.4], [0, -2], [-6, -3], [6, -3]]) { oval(c, '#fffdf4', x + a, y + b, 4.4, 3.2); oval(c, '#f0d88a', x + a, y + b, 1.2, 1); } } },
  fleabane: { tall: 24, n: 10, head(c, x, y) { petals(c, x, y, 13, 11.5, 1.9, '#fffdf4', 0.8); oval(c, '#e0980f', x, y + 0.6, 4.4, 3.7); oval(c, '#ffd21f', x - 0.4, y - 0.4, 3.4, 2.6); } },
};
// one, two or three kinds growing together
export const bed = (names, seed) => c => {
  const r = dice(seed), heads = [], n = Math.round(names.reduce((s, k) => s + FLOWERS[k].n, 0) / names.length);
  oval(c, '#a3a03a99', 0, 2, 46, 22);
  for (let i = 0; i < n; i++) { const kind = FLOWERS[names[i % names.length]], a = i * 2.4 + seed, d = Math.sqrt((i + 0.35) / n); heads.push({ kind, x: Math.cos(a) * d * 37, y: Math.sin(a) * d * 18 + 4, h: kind.tall * (0.86 + r() * 0.3), s: (r() - 0.5) * 9 }); }
  for (const f of heads.sort((a, b) => a.y - b.y)) { tuft(c, f.x, f.y + 2, 0.95, '#6f9430'); stem(c, f.x, f.y, f.x + f.s, f.y - f.h); oval(c, '#86ad3c', f.x + 4, f.y - f.h * 0.35, 5.5, 2.4, -0.6); f.kind.head(c, f.x + f.s, f.y - f.h); }
};
