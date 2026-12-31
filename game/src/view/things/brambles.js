// Brambles: arches of thorny cane, one over another. What they do in a fight is in rules/hazards.js.
import { TAU, dice } from '../../core/math.js';
import { line, oval, shadow } from './brush.js';

function tangle(c, x, y, r, tones, seed, n = 26) {
  const rnd = dice(seed); c.save(); c.translate(x, y);
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, b = a + 1.5 + rnd() * 2, far = r * (0.8 + rnd() * 0.24), x1 = Math.cos(a) * far, y1 = Math.sin(a) * far, x2 = Math.cos(b) * far, y2 = Math.sin(b) * far, m = (a + b) / 2, cx = Math.cos(m) * r * (1 + rnd() * 0.5), cy = Math.sin(m) * r * (1 + rnd() * 0.5), color = tones[Math.min(tones.length - 1, Math.floor(i / n * tones.length))];
    c.strokeStyle = color; c.lineWidth = 4.4 - i / n * 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(cx, cy, x2, y2); c.stroke();
    c.fillStyle = color; for (const k of [0.25, 0.5, 0.75]) { const u = 1 - k, px = u * u * x1 + 2 * u * k * cx + k * k * x2, py = u * u * y1 + 2 * u * k * cy + k * k * y2, l = Math.hypot(px, py) || 1, nx = px / l, ny = py / l; c.beginPath(); c.moveTo(px - ny * 2.6, py + nx * 2.6); c.lineTo(px + nx * 8, py + ny * 8); c.lineTo(px + ny * 2.6, py - nx * 2.6); c.fill(); }
  }
  for (let i = 0; i < 13; i++) { const a = rnd() * TAU, d = r * (0.25 + rnd() * 0.75); oval(c, i % 2 ? '#5d7a26' : '#86a23a', Math.cos(a) * d, Math.sin(a) * d, 6.5, 3.8, rnd() * 3); }
  c.restore();
}
const berry = (c, x, y) => { for (const [a, b] of [[-2.6, 0], [2.6, 0], [0, 3], [0, -2.4]]) oval(c, '#4b1b3f', x + a, y + b, 3.2, 3.2); oval(c, '#a8648f', x - 1.6, y - 2.4, 1.2, 1.2); };
const CANE = ['#3a2115', '#5a3722', '#85593a'];
const ball = (c, x, y, tones, seed) => { oval(c, '#2c190fd0', x, y, 31, 31); tangle(c, x, y, 35, tones, seed); };

const berries = (c, all) => { for (const [x, y] of all) berry(c, x, y); };
// Around its own middle, so it can turn, and without a shadow, because that stays on the ground
export const ROLLING = { box: [54, 54, 54, 54], draw: c => { ball(c, 0, 0, CANE, 17); berries(c, [[-14, -12], [12, 10], [18, -16], [-20, 14]]); } };
// Each is drawn around the point of the ground it stands on. box: as in view/stamp.js
export const BRAMBLES = [
  { box: [70, 70, 90, 30], draw: c => { shadow(c, 40, 11); ball(c, 0, -34, CANE, 17); for (const [x, y] of [[-14, -46], [12, -24], [18, -50], [-20, -20]]) berry(c, x, y); } },
  // where it stops for longer it takes root
  { box: [95, 95, 90, 30], draw: c => { shadow(c, 62, 14); oval(c, '#2c190fd0', 0, -18, 48, 21); tangle(c, -26, -20, 28, CANE, 9, 18); tangle(c, 28, -19, 27, CANE, 31, 18); tangle(c, 0, -30, 32, CANE, 5, 22); line(c, '#85593a', 3, 'M-44-16Q-70-54-78-8M46-18Q66-52 80-6'); for (const [x, y] of [[-30, -28], [-6, -44], [24, -30], [8, -14], [-48, -12], [46, -12]]) berry(c, x, y); } },
];
