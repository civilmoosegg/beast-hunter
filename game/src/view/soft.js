// Soft shapes on the ground, so nobody sees the hexes underneath: a patch for one place, circles and bars for whatever reaches
// somewhere, and a smooth border for the clearing. And the shadow that sets every mark apart from the ground.
import { TAU, mix, clamp } from '../core/math.js';
import { CORNERS, ACROSS, SLANT, WIDE } from './layout.js';

const FLAT = 0.6, LOW = 10;      // how squashed a circle on the ground looks, and how far below the middle of a place its beast stands

// Whatever is drawn next drops a soft shadow, half see-through. Marks have this instead of a dark border, which is tiring to look at.
// k: how much of it. ink: its color, as in `rgb()`. It lasts until the next ctx.restore(), or until bare()
export const INK = '42 21 11', NIGHT = '34 18 79';      // NIGHT is for what belongs to the ship
export function shade(ctx, { k = 1, ink = INK, blur = 7, down = 4 } = {}) {
  const { a, b } = ctx.getTransform(), size = Math.hypot(a, b);       // a shadow is measured in pixels, whatever the scale is
  ctx.shadowColor = `rgb(${ink} / ${0.5 * k})`; ctx.shadowBlur = blur * size; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = down * size;
}
export const bare = ctx => { ctx.shadowColor = 'transparent'; };

// One place, right where a beast would stand.
export function patch(ctx, { x, y }, k = 1) { ctx.beginPath(); ctx.ellipse(x, y + LOW, 49 * k, 49 * FLAT * k, 0, 0, TAU); }

// Circles and bars that melt into each other, as one shape to fill or draw. balls: { a, b, r }: round at a, or long from a to b.
// Inside is wherever the closest one, more or less, is nearer than its size. The edge is found on a net of points `step` apart.
export function blob(balls, soft = 11, step = 13) {
  const all = balls.map(({ a, b = a, r }) => ({ x: a.x, y: (a.y + LOW) / SLANT, dx: b.x - a.x, dy: (b.y - a.y) / SLANT, r })), pad = 3 * step + soft * 2;
  const least = f => Math.min(...all.map(f)), left = least(c => Math.min(c.x, c.x + c.dx) - c.r) - pad, top = least(c => Math.min(c.y, c.y + c.dy) - c.r) - pad;
  const n = Math.ceil((pad - least(c => -Math.max(c.x, c.x + c.dx) - c.r) - left) / step), m = Math.ceil((pad - least(c => -Math.max(c.y, c.y + c.dy) - c.r) - top) / step);
  const far = (x, y) => { let sum = 1e-99; for (const c of all) { const l = c.dx * c.dx + c.dy * c.dy, k = l && clamp(((x - c.x) * c.dx + (y - c.y) * c.dy) / l); sum += Math.exp((c.r - Math.hypot(x - c.x - k * c.dx, y - c.y - k * c.dy)) / soft); } return -soft * Math.log(sum); };
  const v = Float64Array.from({ length: n * m }, (_, i) => far(left + (i % n) * step, top + Math.floor(i / n) * step)), next = new Map(), shape = new Path2D();
  // where the edge crosses between two neighbors on the net. The same number from both sides
  const cross = (p, q) => { if (p > q) [p, q] = [q, p]; const k = v[p] / (v[p] - v[q]), down = q - p > 1; return { id: 2 * p + down, x: left + (p % n + (down ? 0 : k)) * step, y: (top + (Math.floor(p / n) + (down ? k : 0)) * step) * SLANT }; };
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) {
    const p = j * n + i, around = [p, p + 1, p + 1 + n, p + n], found = [];
    around.forEach((a, k) => { const b = around[(k + 1) % 4]; if (v[a] < 0 !== v[b] < 0) found.push({ ...cross(a, b), enters: v[b] < 0 }); });
    found.forEach((e, k) => { if (e.enters) next.set(e.id, { x: e.x, y: e.y, to: found[(k + 1) % found.length].id }); });
  }
  while (next.size) {
    const loop = []; let k = next.keys().next().value;
    for (let e; (e = next.get(k)); k = e.to) { loop.push(e); next.delete(k); }
    smooth(shape, loop);
  }
  return shape;
}
// Closed, and through the middle of every side
function smooth(shape, loop) {
  const m = half(loop), end = m.at(-1);
  shape.moveTo(end.x, end.y); loop.forEach((c, i) => shape.quadraticCurveTo(c.x, c.y, m[i].x, m[i].y)); shape.closePath();
}
const half = l => l.map((a, i) => { const b = l[(i + 1) % l.length]; return { x: mix(a.x, b.x, 0.5), y: mix(a.y, b.y, 0.5) }; });

// How big a circle has to be to hold every place up to n steps away, and none farther.
export const wide = n => WIDE * (n + (n + 1) * Math.sqrt(3) / 2) / 2;

// The border of an area, as closed lines of points. It follows the edges between a hex inside and one outside, in order.
export function borders(map, layout, hexes) {
  const inside = new Set(hexes), from = new Map(), key = (x, y) => Math.round(x) + ' ' + Math.round(y), loops = [];
  for (const p of inside) {
    const { x, y } = layout.spot(p);
    CORNERS.forEach(([a, b], i) => { if (inside.has(map.next[p][ACROSS[i]])) return; const [c, d] = CORNERS[(i + 1) % 6]; from.set(key(x + a, y + b), { x: x + a, y: y + b, to: key(x + c, y + d) }); });
  }
  while (from.size) {
    const loop = []; let k = from.keys().next().value;
    for (let e; (e = from.get(k)); k = e.to) { loop.push({ x: e.x, y: e.y }); from.delete(k); }
    loops.push(loop);
  }
  return loops;
}
// The same, with the corners worn off, ready to fill or draw. soft: how many times they are
export function area(map, layout, hexes, soft = 2) {
  const shape = new Path2D();
  for (let l of borders(map, layout, hexes)) { for (let i = 0; i < soft; i++) l = half(l); smooth(shape, l); }
  return shape;
}
