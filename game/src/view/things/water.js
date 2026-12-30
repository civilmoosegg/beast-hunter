// Water: ponds and a river, drawn like everything on the map, with what grows in it. Only looks: no rule knows of it.
import { TAU, dice } from '../../core/math.js';
import { WIDE, SLANT } from '../layout.js';
import { blob } from '../soft.js';
import { blade, fill, line, oval, within } from './brush.js';

// Any group of places makes one piece of water. balls: as in soft.js. ways: how a river runs, as [[x, y], ...]
function wet(balls, { ways = [], seed = 3, glints = 14 } = {}) {
  const probe = document.createElement('canvas').getContext('2d');
  const shape = blob(balls, 9, 8), deep = blob(balls.map(b => ({ ...b, r: Math.max(8, b.r - 19) })), 9, 8), r = dice(seed), xs = balls.flatMap(b => [b.a.x, (b.b ?? b.a).x]), ys = balls.flatMap(b => [b.a.y, (b.b ?? b.a).y]), left = Math.min(...xs) - 60, top = Math.min(...ys) - 40, w = Math.max(...xs) + 60 - left, h = Math.max(...ys) + 50 - top, marks = [];
  if (!ways.length) for (let i = 0; i < 900 && marks.length < glints; i++) { const x = left + r() * w, y = top + r() * h, l = 9 + r() * 13; if ([-l, 0, l].every(d => probe.isPointInPath(deep, x + d, y)) && marks.every(m => Math.hypot(m.x - x, (m.y - y) * 2.4) > 36)) marks.push({ x, y, l }); }
  const draw = c => {
    c.save(); line(c, '#d99a2f', 24, shape); line(c, '#b9761f', 11, shape);
    fill(c, '#7c4715', shape);      // the bank at the back, in the shade
    within(c, shape, () => {
      c.translate(0, 9); fill(c, '#7cc3bf', shape); c.translate(0, 3); fill(c, '#4fa3a8', shape); c.translate(0, 1); fill(c, '#388a95', deep); c.translate(0, -13);
      for (const way of ways) for (const [off, color, width, dash, shift] of [[-17, '#a9dcd5', 3, [34, 46], 0], [-4, '#7cc3bf', 3.4, [54, 40], 30], [10, '#a9dcd5', 2.6, [22, 58], 62], [21, '#7cc3bf', 3, [40, 52], 12]]) { c.setLineDash(dash); c.lineDashOffset = shift; line(c, color, width, along(way, off)); }
      c.setLineDash([]);
      for (const { x, y, l } of marks) line(c, l > 15 ? '#a9dcd5' : '#7cc3bf', 2.8, new Path2D(`M${x - l} ${y}q${l / 2}-4 ${l} 0t${l} 0`));
    });
    c.restore();
  };
  // whether a point is in the water
  draw.has = (x, y) => probe.isPointInPath(shape, x, y);
  return draw;
}
// a line that follows a river, `off` to one side
function along(points, off) {
  const p = new Path2D(), s = points.map(([x, y], i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - (b[1] - a[1]) / l * off, y + 10 + (b[0] - a[0]) / l * off * SLANT]; });
  p.moveTo(...s[0]); for (let i = 1; i < s.length - 1; i++) p.quadraticCurveTo(...s[i], (s[i][0] + s[i + 1][0]) / 2, (s[i][1] + s[i + 1][1]) / 2); p.lineTo(...s.at(-1)); return p;
}
// spots: the places it covers. Those next to each other run together
export const pond = (spots, o) => wet(spots.flatMap((a, i) => [{ a, r: 47 }, ...spots.slice(i + 1).filter(b => Math.hypot(a.x - b.x, (a.y - b.y) / SLANT) < WIDE * 1.1).map(b => ({ a, b, r: 40 }))]), o);
export const river = (spots, o) => wet(spots.slice(1).map((b, i) => ({ a: spots[i], b, r: 39 })), { ...o, ways: [spots.map(s => [s.x, s.y])] });

export const cattails = (c, x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); for (const [a, l, h, color] of [[-14, -9, 44, '#5d7a26'], [-7, -3, 58, '#4d6a22'], [0, 3, 50, '#6d8a2d'], [8, 8, 60, '#5d7a26'], [14, 13, 40, '#7f9c36'], [-2, -14, 36, '#7f9c36']]) blade(c, a, 4, h, l, 5, color); for (const [a, h] of [[-5, 62], [4, 54], [11, 66]]) { line(c, '#4d6a22', 2.2, new Path2D(`M${a * 0.6} 4L${a} ${-h}`)); line(c, '#6b3b1a', 7, new Path2D(`M${a} ${-h + 5}V${-h + 17}`)); } c.restore(); };
export const lilies = (c, x, y) => { for (const [a, b, r, t] of [[0, 0, 13, 0.4], [21, 8, 10, 2.4], [-17, 10, 9, 4]]) { c.save(); c.translate(x + a, y + b); c.scale(1, 0.5); c.fillStyle = '#3f6821'; c.beginPath(); c.moveTo(0, 3); c.arc(0, 3, r, t, t + TAU - 0.7); c.fill(); c.fillStyle = '#7ba03a'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, t, t + TAU - 0.7); c.fill(); c.restore(); } for (const [a, color] of [[-6, '#f3dfe4'], [6, '#f3dfe4'], [0, '#fffaf0']]) oval(c, color, x + a, y - 5, 4.5, 6, a / 9); oval(c, '#f3b62f', x, y - 3, 2.6, 2); };
// a stone to cross on, with the water parting around it
export const steppingStone = (c, x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); oval(c, '#1f5f6b', 0, 6, 18, 8); oval(c, '#5c4a3f', 0, 3, 16, 8); oval(c, '#a8968a', -1, 0, 14, 6); c.restore(); };
