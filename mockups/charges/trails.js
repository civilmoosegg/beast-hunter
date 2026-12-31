// Ways to show on the ground where a beast can charge, instead of the wide arrows. Each one draws the ways it is given:
//   { from, path, clear, wild, hit }    clear: how many places at the start of the path it can't hit anybody on    hit: which place of the path has somebody it would hit, or -1
// Everything is worked out from the time, so nothing is kept.
import { TAU, clamp, dice, hump, mix } from '../../game/src/core/math.js';
import { SLANT } from '../../game/src/view/layout.js';
import { shade } from '../../game/src/view/soft.js';
import { RIGS } from '../../game/src/view/rigs/index.js';
import { gallop } from '../../game/src/body/gaits.js';

const LOW = 10, STEP = 100.46;      // how far below the middle of a place a beast stands, and from one place to the next
const MINE = { print: '#6b431b', dust: ['#fffaf0', '#fff0cd', '#f6dfae'], arrow: '#fffaf0', shadow: '#2a150b' };
const WILD = { print: '#8f1f08', dust: ['#f0956a', '#e8693c', '#f6b592'], arrow: '#cf3a10', shadow: '#8f1f08' };
const EVERY = 5200, PACE = 430;      // how often something runs along each way, in ms, and how fast it goes

// a way as a line on the ground: at(along, across) says where that is on the screen. i, of: its turn, so they don't all run at once
function line(layout, { from, path, clear, wild, hit }, i, of, big) {
  const a = layout.spot(from), b = layout.spot(path[0]), ux = b.x - a.x, uy = (b.y - a.y) / SLANT, d = Math.hypot(ux, uy), cos = ux / d, sin = uy / d;
  return { cos, sin, big, hit, seed: 1 + from * 131 + i * 17, ink: wild ? WILD : MINE, side: wild ? -1 : 1, late: i / of * EVERY, begins: STEP * 0.55, hits: STEP * (clear + 0.5), ends: hit < 0 ? STEP * (path.length + 0.38) : STEP * (hit + 1) - 58,
    at: (s, v = 0) => [a.x + s * cos - v * sin, a.y + LOW + (s * sin + v * cos) * SLANT] };
}
const sure = (l, s) => clamp((s - l.hits + 26) / 40);      // 0 where it can't hit anybody, 1 where it can
const since = (l, now) => (now + EVERY - l.late) % EVERY;
const flat = (ctx, l) => ctx.transform(l.cos, l.sin * SLANT, -l.sin, l.cos * SLANT, 0, 0);

// One cloven hoof seen from above, pointing along the way
function hoof(ctx, l, s, v, size, alpha) {
  ctx.save(); ctx.translate(...l.at(s, v)); flat(ctx, l); ctx.scale(size, size); ctx.globalAlpha = alpha; ctx.fillStyle = l.ink.print;
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(15, k * 2.5); ctx.bezierCurveTo(10, k * 13, -5, k * 15, -12, k * 9); ctx.bezierCurveTo(-14, k * 4, -8, k * 2, 15, k * 2.5); ctx.fill(); }
  ctx.restore();
}
function puff(ctx, [x, y], r, alpha, color) { if (alpha < 0.01) return; ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.72, 0, 0, TAU); ctx.fill(); ctx.restore(); }

// Faint hoofprints. Now and then somebody who can't be seen gallops over them, and each one is pressed again
function prints(ctx, l, now, calm) {
  const run = calm ? -1e4 : l.begins + since(l, now) / 1000 * PACE, gap = 34 * l.big; let n = 0;
  for (let s = l.begins + 8; s < l.ends - 6; s += gap, n++) {
    const k = l.hit < 0 ? sure(l, s) : 1, v = (n % 2 ? 1 : -1) * 10 * mix(1, l.big, 0.6), gone = run - s, fresh = gone > 0 ? Math.exp(-gone / 170) : 0;
    hoof(ctx, l, s, v, 0.78 * l.big * mix(0.8, 1, k) * (1 + 0.14 * fresh), mix(0.14, 0.38, k) + 0.34 * fresh * k);
    if (fresh > 0.05) { const [x, y] = l.at(s - 12 - (1 - fresh) * 14, v); puff(ctx, [x, y - (1 - fresh) * 10], mix(4, 11, 1 - fresh), fresh * 0.4 * k, l.ink.dust[n % 3]); }
  }
}
// A small arrow at its feet for each way it can go. Stronger if it would hit somebody there
function hint(ctx, l) {
  const on = l.hit >= 0, size = l.big * (on ? 1.35 : 1.05), out = l.sin < -0.1 ? 124 : l.sin > 0.1 ? 84 : 78;      // farther up, or its own body hides it
  ctx.save(); ctx.translate(...l.at(out + 5 * l.big)); flat(ctx, l); ctx.scale(size, size); ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-6, -11); ctx.lineTo(-2, 0); ctx.lineTo(-6, 11); ctx.closePath();
  shade(ctx, { k: on ? 1 : 0.4, blur: 4, down: 2 }); ctx.globalAlpha = on ? 1 : 0.62; ctx.fillStyle = l.ink.arrow; ctx.fill(); ctx.restore();
}

// Its shadow runs ahead of it, up to whoever it would hit, and waits there for a moment
const SHEET = { w: 260, h: 200, foot: 170, sharp: 2 }, LEAVES = 850, STAYS = 1500, GOES = 500;
let sheet;
function shadow(ctx, l, s, phase, alpha) {
  if (alpha < 0.01) return;
  sheet ??= Object.assign(document.createElement('canvas'), { width: SHEET.w * SHEET.sharp, height: SHEET.h * SHEET.sharp });
  const g = sheet.getContext('2d'), rig = RIGS.bison, p = { ...rig.rest }; if (phase !== null) { gallop(p, phase); p.head += 0.45; } else p.head += 0.3;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, sheet.width, sheet.height);
  g.setTransform(SHEET.sharp * rig.scale, 0, 0, SHEET.sharp * rig.scale, SHEET.w / 2 * SHEET.sharp, SHEET.foot * SHEET.sharp); rig.draw(g, p, rig.looks.wild);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = l.ink.shadow; g.fillRect(0, 0, sheet.width, sheet.height);
  const [x, y] = l.at(s), face = l.cos < -0.01 ? -1 : 1;
  // laid down on the ground, away from whoever looks
  ctx.save(); ctx.globalAlpha = alpha; ctx.transform(face, 0, -0.35, 0.6, x, y + 6); ctx.drawImage(sheet, -SHEET.w / 2, -SHEET.foot, SHEET.w, SHEET.h); ctx.restore();
}
function ahead(ctx, l, now, calm) {
  const stop = l.ends - 12, t = calm ? LEAVES + 400 : since(l, now), k = clamp(t / LEAVES), s = stop * k ** 1.5, after = t - LEAVES;
  if (after > STAYS + GOES) return;
  // a few faint ones behind it while it runs, so a glance is enough to see which way
  if (k < 1) for (const n of [2, 1]) { const back = s - n * 34; if (back > 20) shadow(ctx, l, back, (back / 132) * TAU, 0.11 * clamp(back / 60)); }
  shadow(ctx, l, s, k < 1 ? (s / 132) * TAU : null, 0.42 * clamp(s / 50) * clamp(1 - (after - STAYS) / GOES));
  if (after > 0 && after < 520 && !calm) { const rnd = dice(l.seed), u = after / 520; for (let i = 0; i < 9; i++) { const a = rnd() * TAU, far = mix(14, 40, rnd()) * (0.4 + u), [x, y] = l.at(stop + 34); puff(ctx, [x + Math.cos(a) * far, y + Math.sin(a) * far * 0.5 - u * 10], mix(5, 11, rnd()) * (0.7 + u), 0.6 * (1 - u), l.ink.dust[i % 3]); } }
}

const landing = f => (ctx, l, now, calm) => { hint(ctx, l); if (l.hit >= 0) f(ctx, l, now, calm); };
export const TRAILS = { 'Quiet prints': prints, 'Prints on a hit': landing(prints), 'Shadow on a hit': landing(ahead) };
// big: how much bigger prints and arrows are on a small screen
export function draw(name, ctx, layout, list, now, calm, big = 1) {
  const runs = name === 'Quiet prints' ? list : list.filter(l => l.hit >= 0);
  ctx.save(); for (const l of list) TRAILS[name](ctx, line(layout, l, Math.max(0, runs.indexOf(l)), runs.length || 1, big), now, calm); ctx.restore();
}
