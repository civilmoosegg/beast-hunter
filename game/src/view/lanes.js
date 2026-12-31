// Where a beast can run at somebody in a straight line: a small arrow at its feet for each way, and wherever there is somebody to hit,
// its own shadow runs ahead of it, up to them. A trail or a wide arrow on every way filled the map, and here it only fills up when it matters.
import { TAU, clamp, mix, dice } from '../core/math.js';
import { KINDS } from '../rules/index.js';
import { bodyOf } from '../body/index.js';
import { RIGS } from './rigs/index.js';
import { SLANT, WIDE } from './layout.js';
import { shade } from './soft.js';

const LOW = 10, SHORT = 70;      // how far below the middle of a place its beast stands, and how far before whoever it would hit the shadow stops
const MINE = { arrow: '#fffaf0', shadow: '#2a150b', dust: ['#fffaf0', '#fff0cd', '#f6dfae'] }, WILD = { arrow: '#cf3a10', shadow: '#8f1f08', dust: ['#f0956a', '#e8693c', '#f6b592'] };
const EVERY = 5200, LEAVES = 850, STAYS = 1500, GOES = 500, THUD = 520;      // how often one runs, how long it takes, how long it waits there, and how long it takes to fade
const SOON = 120, APART = 700;                                               // a new one waits this long, so passing over a place starts nothing, and this long after the one before it
const DARK = 0.42, SMALL = 0.58, TRAILS = [2, 1], BEHIND = 34;                             // how dark it is, a small animal's more, and the fainter ones it leaves behind while it runs
const SHEET = { w: 260, h: 200, foot: 170, sharp: 2 };

// Remembers what it has drawn, so what changes fades in and out, and each shadow keeps its own time.
export function createLanes(layout, { calm = () => false } = {}) {
  const arrows = new Map(), runs = new Map(); let last = 0, begun = -1e9, sheet;

  // a way as a line on the ground: at(along) says where that is
  function line({ from, path, wild }) {
    const a = layout.spot(from), b = layout.spot(path[0]), ux = b.x - a.x, uy = (b.y - a.y) / SLANT, d = Math.hypot(ux, uy), cos = ux / d, sin = uy / d;
    return { cos, sin, ink: wild ? WILD : MINE, at: s => [a.x + s * cos, a.y + LOW + s * sin * SLANT] };
  }
  function arrow(ctx, { l, on, hot }, big) {
    const size = big * mix(1.05, 1.35, hot), out = l.sin < -0.1 ? 124 : l.sin > 0.1 ? 84 : 78;      // farther up, or its own body hides it
    ctx.save(); ctx.translate(...l.at(out + 5 * big)); ctx.transform(l.cos, l.sin * SLANT, -l.sin, l.cos * SLANT, 0, 0); ctx.scale(size, size);
    ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-6, -11); ctx.lineTo(-2, 0); ctx.lineTo(-6, 11); ctx.closePath();
    shade(ctx, { k: mix(0.4, 1, hot), blur: 4, down: 2 }); ctx.globalAlpha = on * mix(0.62, 1, hot); ctx.fillStyle = l.ink.arrow; ctx.fill(); ctx.restore();
  }
  // the beast itself in one color, running, and laid down on the ground
  function shadow(ctx, { l, kind }, s, stride, alpha) {
    if (alpha < 0.01) return;
    sheet ??= Object.assign(document.createElement('canvas'), { width: SHEET.w * SHEET.sharp, height: SHEET.h * SHEET.sharp });
    const g = sheet.getContext('2d'), rig = RIGS[KINDS[kind].species], p = { ...rig.rest }, k = SHEET.sharp * rig.scale;
    bodyOf(kind).shown.gaits.charge.pose(p, stride * TAU, { pose: p, air: false, tight: 0, missing: 0, worked: 0 });
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, sheet.width, sheet.height);
    g.setTransform(k, 0, 0, k, SHEET.w / 2 * SHEET.sharp, SHEET.foot * SHEET.sharp); rig.draw(g, p, rig.looks.wild);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = l.ink.shadow; g.fillRect(0, 0, sheet.width, sheet.height);
    const [x, y] = l.at(s);
    ctx.save(); ctx.globalAlpha = alpha; ctx.transform(l.cos < -0.01 ? -1 : 1, 0, -0.35, 0.6, x, y + 6); ctx.drawImage(sheet, -SHEET.w / 2, -SHEET.foot, SHEET.w, SHEET.h); ctx.restore();
  }
  function run(ctx, r, still) {
    const t = still ? LEAVES + THUD : r.t, k = clamp(t / LEAVES), s = r.stop * k ** 1.5, after = t - LEAVES, { stride } = bodyOf(r.kind).shown.gaits.charge;
    if (t < 0 || after > STAYS + GOES) return;
    const legs = at => (at - r.stop) / stride + 0.1;      // so it always ends in the same moment of its run
    if (k < 1) for (const n of TRAILS) { const back = s - n * BEHIND; if (back > 20) shadow(ctx, r, back, legs(back), 0.11 * clamp(back / 60) * r.on); }
    shadow(ctx, r, s, legs(s), (RIGS[KINDS[r.kind].species].tall < 90 ? SMALL : DARK) * clamp(s / 50) * clamp(1 - (after - STAYS) / GOES) * r.on);
    if (after <= 0 || after >= THUD) return;
    // the dust of the hit there would be
    const rnd = dice(r.seed), u = after / THUD, [x, y] = r.l.at(r.stop + 34);
    ctx.save();
    for (let i = 0; i < 9; i++) { const a = rnd() * TAU, far = mix(14, 40, rnd()) * (0.4 + u), size = mix(5, 11, rnd()) * (0.7 + u); ctx.globalAlpha = 0.6 * (1 - u) * r.on; ctx.fillStyle = r.l.ink.dust[i % 3]; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * far, y + Math.sin(a) * far * 0.5 - u * 10, size, size * 0.72, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  }

  // list: each way as { from, path, kind, wild, hit }. wild: one of the herd's    hit: which place of the path has whoever it would hit, or -1
  // big: how much to enlarge the arrows on a small screen
  return (ctx, list, now, big = 1) => {
    const dt = Math.min(80, now - last), near = 1 - Math.exp(-dt / 110), still = calm(), ways = new Set(), hits = new Set(); last = now;
    for (const r of runs.values()) { r.t += dt; if (r.t > EVERY) r.t -= EVERY; }
    for (const o of list) {
      const id = `${o.wild ? 'w' : 'm'} ${o.from} ${o.path[0]}`, a = arrows.get(id) ?? { l: line(o), on: 0, hot: 0 };
      ways.add(id); arrows.set(id, a); a.hot = mix(a.hot, o.hit >= 0 ? 1 : 0, near);
      if (o.hit < 0) continue;
      const to = `${id} ${o.path[o.hit]} ${o.kind}`; hits.add(to);
      if (!runs.has(to)) { begun = Math.max(now + SOON, begun + APART); runs.set(to, { l: a.l, kind: o.kind, stop: WIDE * (o.hit + 1) - SHORT, seed: 1 + o.from * 131 + o.path[0], t: now - begun, on: 0 }); }
    }
    const fade = (all, there) => { for (const [id, x] of all) { x.on = mix(x.on, there.has(id) ? 1 : 0, near); if (x.on < 0.02 && !there.has(id)) all.delete(id); } };
    for (const [id, r] of runs) if (r.t < 0 && !hits.has(id)) runs.delete(id);      // it hadn't left yet
    fade(arrows, ways); fade(runs, hits);
    for (const r of runs.values()) run(ctx, r, still);
    for (const a of arrows.values()) arrow(ctx, a, big);
  };
}
