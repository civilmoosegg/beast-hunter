// Small signs drawn over the beasts. Bravery is always the round dial of dials.js, so nothing here may look like it:
// hitting harder is a red plate with claw marks, and the order they act in is a light disc.
import { TAU } from '../core/math.js';
import { CLAWS } from '../core/shapes.js';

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

// Whose turn it is on the first beat.
export function turn(ctx, n) {
  ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fillStyle = PAPER; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.font = '400 21px "Alfa Slab One", Rockwell, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; ctx.fillText(n, 0, 1.5);
}
