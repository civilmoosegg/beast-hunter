// Small signs drawn over the beasts. Bravery is always the round dial of dials.js, so nothing here may look like it:
// hitting harder is a red plate with claw marks, and the order they act in is a light disc.
import { TAU } from '../core/math.js';
import { CLAWS } from '../core/shapes.js';
import { DEEP, GLOW, VIOLET } from './visitor.js';

const INK = '#2a150b', PAPER = '#fffaf0', FURY = '#c81f12';
let claws;

// It hits harder. text: how much, or nothing if the player may not know. It is drawn around 0, 0, and returns how wide it is.
export function plate(ctx, text = '') {
  claws ??= new Path2D(CLAWS);
  ctx.font = '400 26px "Alfa Slab One", Rockwell, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const w = 42 + (text ? ctx.measureText(text).width + 8 : 0), h = 38, cut = 9;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + cut, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2 - cut, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath();     // it leans forward
  ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = FURY; ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.save(); ctx.translate(-w / 2 + 8, -14); ctx.scale(1.16, 1.16); ctx.fill(claws); ctx.restore();
  if (text) ctx.fillText(text, -w / 2 + 38, 1.5);
  return w;
}

// Whose turn it is on the first beat. wild: one of the herd, by the name it was given
export function turn(ctx, n, wild = false) {
  ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fillStyle = PAPER; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = wild ? '#a31f08' : INK; ctx.stroke();
  ctx.font = '400 21px "Alfa Slab One", Rockwell, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; ctx.fillText(n, 0, 1.5);
}

// It goes farther, or not as far, since the ship has had it: a round pill with arrows. It returns how wide it is
export function stride(ctx, n) {
  const w = 62, h = 32, way = n < 0 ? -1 : 1;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = DEEP; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = GLOW; ctx.stroke();
  ctx.lineWidth = 4; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath();
  for (const x of [-19, -11]) { ctx.moveTo(x - 3 * way, -6); ctx.lineTo(x + 3 * way, 0); ctx.lineTo(x - 3 * way, 6); }
  ctx.stroke();
  ctx.font = '800 19px Archivo, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = GLOW; ctx.fillText(n > 0 ? '+' + n : '−' + -n, 11, 1);
  return w;
}
// What a bolt leaves behind: small arcs that jump around a body. 0, 0 is where it stands
export function sparks(ctx, t, tall) {
  const tick = Math.floor(t / 90), at = i => ((Math.sin(tick * 12.9 + i * 78.2) * 43758.5) % 1 + 1) % 1;
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    let x = (at(i) - 0.5) * 84, y = -at(i + 5) * tall; const points = [[x, y]];
    for (let k = 0; k < 3; k++) points.push([x += (at(i * 7 + k) - 0.5) * 34, y += (at(i * 3 + k + 9) - 0.5) * 30]);
    for (const [w, c] of [[7, VIOLET], [3, GLOW]]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); points.forEach(([a, b], k) => ctx[k ? 'lineTo' : 'moveTo'](a, b)); ctx.stroke(); }
  }
  ctx.restore();
}

// The same around a whole beast, standing up, so nothing in front hides it. 0, 0 is where it stands
export function frame(ctx, t, tall, on = false, wide = 56) {
  const x = (on ? wide - 6 : wide) + 2.5 * Math.sin(t / 170), top = -tall - 10, low = 16, c = 17;
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath();
  for (const [sx, y, d] of [[-1, top, 1], [1, top, 1], [1, low, -1], [-1, low, -1]]) { ctx.moveTo(sx * (x - c), y); ctx.lineTo(sx * x, y); ctx.lineTo(sx * x, y + d * c); }
  for (const [w, col] of [[11, DEEP], [5, GLOW]]) { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); }
  ctx.restore();
}

// Something the ship can be pointed at: brackets that close in on it, on the ground. on: the pointer is over it
// place: a hex something can be left on, so there are many of them and each one is only a dot
export function reticle(ctx, t, on = false, place = false) {
  const r = place && !on ? 17 + 2 * Math.sin(t / 240) : (on ? 47 : 54) + 3 * Math.sin(t / 170);
  ctx.save(); ctx.scale(1, 0.46); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = on ? '#74f1ff70' : place ? '#74f1ffb8' : '#74f1ff33'; ctx.fill();
  if (place && !on) { ctx.lineWidth = 5; ctx.strokeStyle = DEEP; ctx.stroke(); } else for (const [w, c] of [[13, DEEP], [7, GLOW]]) { ctx.lineWidth = w; ctx.strokeStyle = c; for (let i = 0; i < 4; i++) { const a = t / 900 + i * TAU / 4; ctx.beginPath(); ctx.arc(0, 0, r, a - 0.42, a + 0.42); ctx.stroke(); } }
  ctx.restore();
}
