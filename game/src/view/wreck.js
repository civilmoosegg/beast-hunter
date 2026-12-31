// The ship when it is broken: on the ground, crooked and smoking, with nobody in it. Its lights come back as it gets fixed, and in the end it takes off.
// It is drawn in the bar that says how it is going, and in the scene before a stampede.
import { TAU, clamp, ease } from '../core/math.js';
import { drawShip, GLOW } from './visitor.js';

const SMOKE = ['#3a2f4a', '#5a4c6b', '#7d6e8f'];
// Around the middle of its hull, 150 wide. t: seconds. fixed: 0 to 1. jolt: something has just been fixed, or it was hit, 1 to 0
export function drawWreck(ctx, { t, fixed, jolt = 0, calm = false }) {
  const whole = fixed >= 1, up = whole ? 10 + 3 * Math.sin(t * 2.2) : 0, tilt = whole ? 0 : (1 - fixed) * -0.2 - 0.05;
  ctx.save();
  if (!whole) { ctx.fillStyle = '#00000038'; ctx.beginPath(); ctx.ellipse(0, 28, 70, 11, 0, 0, TAU); ctx.fill(); }
  ctx.translate(calm ? 0 : Math.sin(t * 60) * 4 * jolt, -up); ctx.rotate(tilt); drawShip(ctx, { t, fixed, lit: jolt, crew: false }); ctx.restore();
  if (whole) return;
  const n = Math.ceil((1 - fixed) * 5);
  for (let i = 0; i < n; i++) { const q = (t * 0.42 + i / n) % 1; ctx.globalAlpha = 0.75 * Math.sin(q * Math.PI); ctx.fillStyle = SMOKE[i % 3]; ctx.beginPath(); ctx.arc(34 + Math.sin(i * 7 + t) * 6 + q * 16, -14 - q * 52, 6 + q * 13, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1;
  if (jolt > 0.05) for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4, r = 24 + (1 - jolt) * 58; ctx.globalAlpha = jolt; ctx.strokeStyle = i % 2 ? '#fff' : GLOW; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.6 - 6); ctx.lineTo(Math.cos(a) * (r + 13), Math.sin(a) * (r + 13) * 0.6 - 6); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
// Fills a canvas with it, as big as it fits. ground: how far down it stands, 0 to 1
export function wreckOn(canvas, draw) {
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  const ctx = canvas.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw(ctx, w, h);
}
// how far along something is that goes from one moment to another, in seconds
export const over = (t, from, to) => ease.both(clamp((t - from) / (to - from)));
