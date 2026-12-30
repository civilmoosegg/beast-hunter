// What everything on the map is drawn with: flat shapes, two or three tones, light from the left and a soft shadow.
import { TAU } from '../../core/math.js';

const ART = {};
export const path = d => ART[d] ??= new Path2D(d);
export const fill = (c, color, d) => { c.fillStyle = color; c.fill(typeof d === 'string' ? path(d) : d); };
export const oval = (c, color, x, y, rx, ry, turn = 0) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, TAU); c.fill(); };
export const line = (c, color, w, d) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(typeof d === 'string' ? path(d) : d); };
export const shadow = (c, rx, ry = rx * 0.25, x = 4) => oval(c, '#2a150b38', x, 0, rx, ry);
export const within = (c, shape, draw) => { c.save(); c.clip(typeof shape === 'string' ? path(shape) : shape); draw(); c.restore(); };
// a leaf of grass, from its foot to its tip
export const blade = (c, x, y, long, lean, w, color) => { const tx = x + lean, ty = y - long; c.fillStyle = color; c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x - w / 2 + lean * 0.15, y - long * 0.6, tx, ty); c.quadraticCurveTo(x + w / 2 + lean * 0.3, y - long * 0.5, x + w / 2, y); c.fill(); };
export const tuft = (c, x, y, s, color, n = 5) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2; blade(c, x + a * 5 * s, y, (15 - Math.abs(a) * 5) * s, a * 11 * s, 3.6 * s, color); } };
