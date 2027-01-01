// Small signs drawn over the beasts. Bravery is always the round dial of dials.js, so nothing here may look like it:
// hitting harder is a red plate with claw marks, and the order they act in is a light disc.
import { TAU } from '../core/math.js';
import { CLAWS, SIGNS, signed } from '../core/shapes.js';
import { DEEP, GLOW, VIOLET } from './visitor.js';
import { shade, bare, NIGHT } from './soft.js';

const INK = '#2a150b', PAPER = '#fffaf0', FURY = '#c81f12', WILD = '#a31f08';
let claws, arrows, calls; const drawn = new Map();

// It hits harder. text: how much, or nothing if the player may not know. It is drawn around 0, 0, and returns how wide it is.
// charges: arrows instead of claws, because it is enraged and will charge
export function plate(ctx, text = '', charges = false) {
  claws ??= new Path2D(CLAWS); arrows ??= new Path2D(SIGNS.restless.line);
  ctx.font = '400 26px "Alfa Slab One", Rockwell, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const w = 42 + (text ? ctx.measureText(text).width + 8 : 0), h = 38, cut = 9;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + cut, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2 - cut, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath();     // it leans forward
  shade(ctx); ctx.fillStyle = FURY; ctx.fill(); bare(ctx);
  ctx.fillStyle = '#fff';
  ctx.save(); ctx.translate(-w / 2 + 8, -14); ctx.scale(1.16, 1.16);
  if (charges) { ctx.lineWidth = 3; ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.stroke(arrows); } else ctx.fill(claws);
  ctx.restore();
  if (text) ctx.fillText(text, -w / 2 + 38, 1.5);
  return w;
}

// What a beast wears at its feet: its symbol on a disc, or a letter for a wild one nobody has named. It grows into a pill for `text`.
// open: how much of that shows, 0 to 1. It is drawn around 0, 0, and returns how wide it is.
export function emblem(ctx, { sign, wild = false, sure = false, text = '', open = 1 }) {
  const R = 16, ink = sure ? GLOW : wild ? '#fff' : INK, d = SIGNS[sign];
  ctx.font = '800 18px Archivo, system-ui, sans-serif';
  const w = 2 * R + (text ? (ctx.measureText(text).width + 9) * open : 0), x = R - w / 2;
  ctx.beginPath(); ctx.roundRect(-w / 2, -R, w, 2 * R, R); shade(ctx, sure ? { ink: NIGHT } : {}); ctx.fillStyle = sure ? DEEP : wild ? WILD : PAPER; ctx.fill(); bare(ctx);
  if (sure) { ctx.lineWidth = 2.5; ctx.strokeStyle = GLOW; ctx.stroke(); }
  ctx.fillStyle = ctx.strokeStyle = ink; ctx.textBaseline = 'middle';
  if (d) {
    if (!drawn.has(sign)) drawn.set(sign, { line: d.line && new Path2D(d.line), solid: d.solid && new Path2D(d.solid) });
    const { line, solid } = drawn.get(sign);
    ctx.save(); ctx.translate(x, 0); ctx.scale(0.86, 0.86); ctx.translate(-12, -12); ctx.lineWidth = 2.8; ctx.lineCap = ctx.lineJoin = 'round'; if (line) ctx.stroke(line); if (solid) ctx.fill(solid); ctx.restore();
  } else { ctx.textAlign = 'center'; ctx.fillText(sign, x, 1); }
  if (text && open > 0.05) { ctx.save(); ctx.beginPath(); ctx.rect(x + R - 5, -R, w - 2 * R + 1, 2 * R); ctx.clip(); ctx.globalAlpha *= open; ctx.textAlign = 'left'; ctx.fillText(text, x + R - 3, 1); ctx.restore(); }
  return w;
}

// Food the ship has grown: three berries, lit from inside. Around 0, 0, where they lie
export function berries(ctx) {
  for (const [x, y, r] of [[-12, -9, 11], [12, -9, 11], [0, -21, 12]]) { const g = ctx.createRadialGradient(x - 3, y - 4, 1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(0.35, GLOW); g.addColorStop(1, VIOLET); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
}
// How many it has eaten and kept: what it does counts that many times more
export function fed(ctx, n) {
  ctx.beginPath(); ctx.roundRect(-30, -16, 60, 32, 16); shade(ctx, { ink: NIGHT }); ctx.fillStyle = DEEP; ctx.fill(); bare(ctx); ctx.lineWidth = 3; ctx.strokeStyle = GLOW; ctx.stroke();
  ctx.save(); ctx.translate(-14, 9); ctx.scale(0.56, 0.56); berries(ctx); ctx.restore();
  ctx.font = '800 20px Archivo, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = GLOW; ctx.fillText('×' + (n + 1), 11, 1);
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
// It does more or less than its kind always does, and the ship has found out: a round pill with claws, or with its call when what it does is
// giving bravery, because claws never mean that. n: how much, of any size, and 0 when it is the same as always
export const differsWide = n => 42 + 12 * Math.max(2, signed(n).length);
export function differs(ctx, n, gives = false) {
  const w = differsWide(n), h = 34;
  claws ??= new Path2D(CLAWS); calls ??= new Path2D(SIGNS.wary.line);
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); shade(ctx, { ink: NIGHT }); ctx.fillStyle = DEEP; ctx.fill(); bare(ctx); ctx.lineWidth = 3; ctx.strokeStyle = GLOW; ctx.stroke();
  ctx.fillStyle = GLOW; ctx.save(); ctx.translate(-w / 2 + 7, -11.5); ctx.scale(0.96, 0.96); ctx.lineWidth = 2.8; ctx.lineCap = 'round'; if (gives) ctx.stroke(calls); else ctx.fill(claws); ctx.restore();
  ctx.font = '800 21px Archivo, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(signed(n), 14, 1);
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
  shade(ctx, { ink: NIGHT }); ctx.lineWidth = 6; ctx.strokeStyle = GLOW; ctx.stroke();
  ctx.restore();
}

// Something the ship can be pointed at: brackets that close in on it, on the ground. on: the pointer is over it
// place: a hex something can be left on, so there are many of them and each one is only a dot
export function reticle(ctx, t, on = false, place = false) {
  const r = place && !on ? 17 + 2 * Math.sin(t / 240) : (on ? 47 : 54) + 3 * Math.sin(t / 170);
  ctx.save(); ctx.scale(1, 0.46); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = on ? '#74f1ff70' : place ? '#74f1ffb8' : '#74f1ff33'; if (place && !on) shade(ctx, { ink: NIGHT }); ctx.fill();
  if (!place || on) { shade(ctx, { ink: NIGHT }); ctx.lineWidth = 8; ctx.strokeStyle = GLOW; for (let i = 0; i < 4; i++) { const a = t / 900 + i * TAU / 4; ctx.beginPath(); ctx.arc(0, 0, r, a - 0.42, a + 0.42); ctx.stroke(); } }
  ctx.restore();
}
