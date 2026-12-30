// Things for the map, drawn the way game/src/view/scenery.js does: flat shapes, two or three tones, light from the left and a soft shadow.
// What the game uses is drawn in game/src/view/things/. Here is only what it doesn't: water, brambles, grass that has been eaten, a burrow nobody uses and low stones.
import { TAU, dice } from './src/core/math.js';
import { WIDE, SLANT, HEX } from './src/view/layout.js';
import { blob } from './src/view/soft.js';
import { blade, fill, line, oval, shadow, within } from './src/view/things/brush.js';
import { BURROWS } from './src/view/things/burrows.js';
import { TREES } from './src/view/things/trees.js';
import { STONES } from './src/view/things/stones.js';
import { GRASS, FLOWERS, LUSH, STEM, plume, bed, sward } from './src/view/things/meadow.js';

// Solid things stand on the lower part of their place, like the trees and the boulder there are
const stands = draw => c => { c.save(); c.translate(0, 28); draw(c); c.restore(); };
const digs = draw => c => { c.save(); c.translate(0, 12); draw(c); c.restore(); };
const all = (list, how) => Object.fromEntries(Object.entries(list).map(([k, x]) => [k, how(x)]));
const whole = x => stands(c => { x.ground(c); (x.trunk ?? x.body)(c); x.crown?.(c); });

export const trees = all(TREES, whole);
export const burrows = { ...all(BURROWS, digs),
  // nobody comes out of this one
  caved: digs(c => {
    oval(c, '#b9731c', 0, 0, 39, 17); oval(c, '#cf8a2c', -4, -3, 33, 12); oval(c, '#7a4214', 0, 1, 24, 10);
    fill(c, '#a5611a', 'M-23 2Q-16-8-4-5 4-12 14-5 23-2 23 3 14 11 0 11-16 10-23 2z'); fill(c, '#c07a24', 'M-19 1Q-13-6-4-4 4-9 11-4 4 2-4 3-14 5-19 1z');
    for (const [x, y, r] of [[13, 4, 4.5], [-9, 6, 3.4], [3, 7, 2.6]]) { oval(c, '#7d4611', x, y + 1, r * 1.3, r); oval(c, '#d09036', x - 0.8, y - 0.6, r, r * 0.7); }
  }),
};
export const stones = { ...all(STONES, whole),
  // low enough to walk over
  pebbles: digs(c => { for (const [x, y, s] of [[-26, -6, 0.8], [14, -10, 0.6], [30, 6, 0.95], [-6, 10, 1.15], [-36, 12, 0.5], [44, -6, 0.4]]) { c.save(); c.translate(x, y); c.scale(s, s); oval(c, '#2a150b30', 2, 8, 19, 6); fill(c, '#7d6a5c', 'M-17 6L-12-9 3-14 16-5 15 7-1 11z'); fill(c, '#5c4a3f', 'M3-14L16-5 15 7-1 11 6-3z'); fill(c, '#a8968a', 'M-12-9L3-14 6-3-8-1z'); c.restore(); } }),
};

// ---------- water ----------
const probe = document.createElement('canvas').getContext('2d');
// Any group of places makes one piece of water. balls: as in soft.js. ways: how a river runs, as [[x, y], ...]
function wet(balls, { ways = [], seed = 3, glints = 14 } = {}) {
  const shape = blob(balls, 9, 8), deep = blob(balls.map(b => ({ ...b, r: Math.max(8, b.r - 19) })), 9, 8), r = dice(seed), xs = balls.flatMap(b => [b.a.x, (b.b ?? b.a).x]), ys = balls.flatMap(b => [b.a.y, (b.b ?? b.a).y]), left = Math.min(...xs) - 60, top = Math.min(...ys) - 40, w = Math.max(...xs) + 60 - left, h = Math.max(...ys) + 50 - top, marks = [];
  if (!ways.length) for (let i = 0; i < 900 && marks.length < glints; i++) { const x = left + r() * w, y = top + r() * h, l = 9 + r() * 13; if ([-l, 0, l].every(d => probe.isPointInPath(deep, x + d, y)) && marks.every(m => Math.hypot(m.x - x, (m.y - y) * 2.4) > 36)) marks.push({ x, y, l }); }
  return c => {
    c.save(); line(c, '#d99a2f', 24, shape); line(c, '#b9761f', 11, shape);
    fill(c, '#7c4715', shape);      // the bank at the back, in the shade
    within(c, shape, () => {
      c.translate(0, 9); fill(c, '#7cc3bf', shape); c.translate(0, 3); fill(c, '#4fa3a8', shape); c.translate(0, 1); fill(c, '#388a95', deep); c.translate(0, -13);
      for (const w of ways) for (const [off, color, width, dash, shift] of [[-17, '#a9dcd5', 3, [34, 46], 0], [-4, '#7cc3bf', 3.4, [54, 40], 30], [10, '#a9dcd5', 2.6, [22, 58], 62], [21, '#7cc3bf', 3, [40, 52], 12]]) { c.setLineDash(dash); c.lineDashOffset = shift; line(c, color, width, along(w, off)); }
      c.setLineDash([]);
      for (const { x, y, l } of marks) line(c, l > 15 ? '#a9dcd5' : '#7cc3bf', 2.8, new Path2D(`M${x - l} ${y}q${l / 2}-4 ${l} 0t${l} 0`));
    });
    c.restore();
  };
}
// a line that follows a river, `off` to one side
function along(points, off) { const p = new Path2D(), s = points.map(([x, y], i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - (b[1] - a[1]) / l * off, y + 10 + (b[0] - a[0]) / l * off * SLANT]; }); p.moveTo(...s[0]); for (let i = 1; i < s.length - 1; i++) p.quadraticCurveTo(...s[i], (s[i][0] + s[i + 1][0]) / 2, (s[i][1] + s[i + 1][1]) / 2); p.lineTo(...s.at(-1)); return p; }
export const pond = (spots, o) => wet(spots.flatMap((a, i) => [{ a, r: 47 }, ...spots.slice(i + 1).filter(b => Math.hypot(a.x - b.x, (a.y - b.y) / SLANT) < WIDE * 1.1).map(b => ({ a, b, r: 40 }))]), o);
export const river = (spots, o) => wet(spots.slice(1).map((b, i) => ({ a: spots[i], b, r: 39 })), { ...o, ways: [spots.map(s => [s.x, s.y])] });
export const cattails = (c, x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); for (const [a, l, h, color] of [[-14, -9, 44, '#5d7a26'], [-7, -3, 58, '#4d6a22'], [0, 3, 50, '#6d8a2d'], [8, 8, 60, '#5d7a26'], [14, 13, 40, '#7f9c36'], [-2, -14, 36, '#7f9c36']]) blade(c, a, 4, h, l, 5, color); for (const [a, h] of [[-5, 62], [4, 54], [11, 66]]) { line(c, '#4d6a22', 2.2, new Path2D(`M${a * 0.6} 4L${a} ${-h}`)); line(c, '#6b3b1a', 7, new Path2D(`M${a} ${-h + 5}V${-h + 17}`)); } c.restore(); };
export const lilies = (c, x, y) => { for (const [a, b, r, t] of [[0, 0, 13, 0.4], [21, 8, 10, 2.4], [-17, 10, 9, 4]]) { c.save(); c.translate(x + a, y + b); c.scale(1, 0.5); c.fillStyle = '#3f6821'; c.beginPath(); c.moveTo(0, 3); c.arc(0, 3, r, t, t + TAU - 0.7); c.fill(); c.fillStyle = '#7ba03a'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, t, t + TAU - 0.7); c.fill(); c.restore(); } for (const [a, color] of [[-6, '#f3dfe4'], [6, '#f3dfe4'], [0, '#fffaf0']]) oval(c, color, x + a, y - 5, 4.5, 6, a / 9); oval(c, '#f3b62f', x, y - 3, 2.6, 2); };
const at = (q, r) => ({ x: (q + r / 2) * WIDE, y: r * HEX * 1.5 * SLANT });
const steps = c => { oval(c, '#7cc3bf', 0, 13, 56, 25); oval(c, '#a9dcd5', -2, 14, 40, 16); for (const [x, y, s] of [[-4, -14, 0.8], [18, 0, 0.9], [-12, 11, 1], [14, 24, 1.05], [-14, 38, 1.1]]) { c.save(); c.translate(x, y); c.scale(s, s); oval(c, '#1f5f6b', 0, 6, 18, 8); oval(c, '#5c4a3f', 0, 3, 16, 8); oval(c, '#a8968a', -1, 0, 14, 6); c.restore(); } };
const P1 = pond([at(0, 0)], { glints: 4 }), P3 = pond([at(0, 0), at(1, 0), at(0, 1)], { glints: 9, seed: 8 }), P7 = pond([at(0, 0), at(1, 0), at(-1, 1), at(0, 1), at(1, 1), at(-1, 2), at(0, 2)], { glints: 22, seed: 4 });
const R1 = river([at(-3, 0), at(-2, 0), at(-1, 0), at(0, 0), at(1, 0), at(2, 0), at(3, 0)]), R2 = river([at(-3, 0), at(-2, 0), at(-1, 0), at(0, 0), at(0, 1), at(0, 2), at(1, 2), at(2, 2), at(3, 2)]);
export const water = {
  small: c => P1(c),
  medium: c => { P3(c); lilies(c, 96, 10); cattails(c, -44, 20, 0.85); },
  large: c => { P7(c); lilies(c, 128, 58); lilies(c, -6, 116); cattails(c, -28, 40, 0.9); cattails(c, 180, 126, 1); cattails(c, 206, 132, 0.8); },
  straight: c => R1(c),
  bend: c => { R2(c); cattails(c, 84, 38, 0.8); },
  ford: c => { R1(c); steps(c); },
};

// ---------- brambles ----------
// Arches of thorny cane, one over another, in a circle of r
function tangle(c, x, y, r, tones, seed, { n = 26, leaf = true, squash = 1 } = {}) {
  const rnd = dice(seed); c.save(); c.translate(x, y); c.scale(1, squash);
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, b = a + 1.5 + rnd() * 2, far = r * (0.8 + rnd() * 0.24), x1 = Math.cos(a) * far, y1 = Math.sin(a) * far, x2 = Math.cos(b) * far, y2 = Math.sin(b) * far, m = (a + b) / 2, cx = Math.cos(m) * r * (1 + rnd() * 0.5), cy = Math.sin(m) * r * (1 + rnd() * 0.5), color = tones[Math.min(tones.length - 1, Math.floor(i / n * tones.length))];
    c.strokeStyle = color; c.lineWidth = 4.4 - i / n * 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(cx, cy, x2, y2); c.stroke();
    c.fillStyle = color; for (const k of [0.25, 0.5, 0.75]) { const u = 1 - k, px = u * u * x1 + 2 * u * k * cx + k * k * x2, py = u * u * y1 + 2 * u * k * cy + k * k * y2, l = Math.hypot(px, py) || 1, nx = px / l, ny = py / l; c.beginPath(); c.moveTo(px - ny * 2.6, py + nx * 2.6); c.lineTo(px + nx * 8, py + ny * 8); c.lineTo(px + ny * 2.6, py - nx * 2.6); c.fill(); }
  }
  if (leaf) for (let i = 0; i < 13; i++) { const a = rnd() * TAU, d = r * (0.25 + rnd() * 0.75); oval(c, i % 2 ? '#5d7a26' : '#86a23a', Math.cos(a) * d, Math.sin(a) * d, 6.5, 3.8, rnd() * 3); }
  c.restore();
}
const berry = (c, x, y) => { for (const [a, b] of [[-2.6, 0], [2.6, 0], [0, 3], [0, -2.4]]) oval(c, '#4b1b3f', x + a, y + b, 3.2, 3.2); oval(c, '#a8648f', x - 1.6, y - 2.4, 1.2, 1.2); };
const CANE = ['#3a2115', '#5a3722', '#85593a'], DRY = ['#6b451f', '#8d6230', '#b98a4c'];
const ball = (c, x, y, tones, seed, o) => { oval(c, tones === DRY ? '#5f3d1ccc' : '#2c190fd0', x, y, 31, 31); tangle(c, x, y, 35, tones, seed, o); };
const puff = (c, spots) => { for (const [x, y, r] of spots) oval(c, '#fff0cda0', x, y, r, r * 0.72); };
export const brambles = {
  ball: stands(c => { shadow(c, 40, 11); ball(c, 0, -34, CANE, 17); for (const [x, y] of [[-14, -46], [12, -24], [18, -50], [-20, -20]]) berry(c, x, y); }),
  // on its way to another place
  rolling: stands(c => { oval(c, '#2a150b2a', 6, 2, 34, 8); puff(c, [[-62, -6, 13], [-46, -3, 10], [-80, -2, 8], [-34, 3, 7]]); line(c, '#fff0cdc0', 4, 'M-92-58H-54M-104-38H-58M-86-20H-50'); c.save(); c.translate(6, -48); c.rotate(0.9); ball(c, 0, 0, CANE, 17); for (const [x, y] of [[-14, -12], [12, 10], [18, -16], [-20, 14]]) berry(c, x, y); c.restore(); }),
  // where it stops for longer it takes root
  rooted: stands(c => { shadow(c, 62, 14); oval(c, '#2c190fd0', 0, -18, 48, 21); tangle(c, -26, -20, 28, CANE, 9, { n: 18 }); tangle(c, 28, -19, 27, CANE, 31, { n: 18 }); tangle(c, 0, -30, 32, CANE, 5, { n: 22 }); line(c, '#85593a', 3, 'M-44-16Q-70-54-78-8M46-18Q66-52 80-6'); for (const [x, y] of [[-30, -28], [-6, -44], [24, -30], [8, -14], [-48, -12], [46, -12]]) berry(c, x, y); }),
  // tumbleweed: the same, with no thorns to fear
  dry: stands(c => { shadow(c, 38, 10); ball(c, 0, -32, DRY, 23, { leaf: false, n: 32 }); }),
  // what a charge leaves of it
  broken: digs(c => { const r = dice(12); oval(c, '#2a150b22', 0, 4, 50, 17); for (let i = 0; i < 17; i++) { const a = r() * TAU, d = 10 + r() * 38, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.45 + 2, t = r() * 3, l = 9 + r() * 12; line(c, CANE[i % 3], 3.6, new Path2D(`M${x - Math.cos(t) * l} ${y - Math.sin(t) * l * 0.5}q${l * 0.6} ${-8 - r() * 6} ${Math.cos(t) * l * 2} ${Math.sin(t) * l}`)); } for (const [x, y] of [[-26, 6], [10, 12], [32, -2]]) berry(c, x, y); for (const [x, y, t] of [[-12, -8, 0.5], [22, 10, 2], [-38, -2, 1], [44, 8, 0.2]]) oval(c, '#86a23a', x, y, 6.5, 3.4, t); }),
};

// ---------- grass and flowers ----------
export const grass = {
  sweet: digs(GRASS.sweet(5)), tall: digs(GRASS.tall(14)),
  sweetHalf: digs(c => { sward(c, { n: 34, tall: 6, tones: ['#a39a3a', '#8f8a34', '#b9a848'], seed: 8, ground: '#d3a63a', lean: 4, w: 5 }); c.save(); c.translate(-20, 1); sward(c, { n: 40, tall: 23, tones: LUSH, seed: 5, ground: '#a3a03a', rx: 25, ry: 19 }); c.restore(); }),
  sweetEaten: digs(c => sward(c, { n: 46, tall: 6, tones: ['#a39a3a', '#8f8a34', '#b9a848'], seed: 8, ground: '#d3a63a', lean: 4, w: 5 })),
  tallHalf: digs(c => { sward(c, { n: 34, tall: 8, tones: ['#a8863a', '#947534', '#bf9a48'], seed: 4, ground: '#d6a43a', lean: 3, w: 5 }); c.save(); c.translate(20, 0); sward(c, { n: 24, tall: 44, tones: STEM, seed: 14, ground: '#b9983a', lean: 11, w: 5, heads: { often: 0.34, draw: plume }, rx: 24, ry: 16 }); c.restore(); }),
  tallEaten: digs(c => sward(c, { n: 40, tall: 8, tones: ['#a8863a', '#947534', '#bf9a48'], seed: 4, ground: '#d6a43a', lean: 3, w: 5 })),
};
export const flowers = Object.fromEntries([...Object.keys(FLOWERS).map((k, i) => [k, digs(bed([k], 3 + i))]), ['mixed', digs(bed(['blazingStar', 'sunflower', 'butterflyWeed', 'yarrow'], 6))]]);
