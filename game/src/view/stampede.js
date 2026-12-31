// What only the stampede has on its ground: the lane, everybody that runs along it, the bait, and what the ship is pointed at.
// It is told how far each column has got, and never decides anything.
import { TAU, rand } from '../core/math.js';
import { stampede as rules } from '../rules/index.js';
import { bodyOf } from '../body/index.js';
import { SLANT, WIDE, readable } from './layout.js';
import { GLOW } from './visitor.js';
import { Actor } from './actor.js';
import { shade, wide, NIGHT } from './soft.js';
import { frame } from './badges.js';

const { STAMPEDE } = rules, LOW = 10;       // how far below the middle of a place its beast stands
const ROWS = 12, GAP = 1.75, NOSE = 0.35;      // how many run in each column, how far apart, in places, and how much of the first one is past the front
const RED = '#cf3a10';

// One of the herd. All of them look alike, and nothing is drawn of those that are out of sight
class Runner extends Actor { draw(ctx) { if (this.seen) super.draw(ctx); } drawShadow(ctx) { if (this.seen) super.drawShadow(ctx); } }

export function createHerd(world) {
  const { layout, camera, settings } = world;
  // at: how far each column has got. going: which ones run. show: how much of the lane is seen, 0 to 1. there: how much of the herd is
  const herd = { lane: null, at: [0, 0, 0], going: [false, false, false], show: 0, there: 0, bait: null, aim: null };
  let all = [], t = 0, face = 1;      // the way they run
  const px = ({ x, y }) => ({ x: x * WIDE, y: y * WIDE * SLANT });
  herd.lead = k => all.find(m => m.k === k && !m.j)?.a;
  // whoever of the herd is closest to a point of the ground, and in sight
  herd.closest = p => all.filter(m => m.a.seen && !m.a.tazed).sort((m, n) => Math.hypot(m.a.x - p.x, m.a.y - p.y) - Math.hypot(n.a.x - p.x, n.a.y - p.y))[0];
  // how far along the lane a place is
  herd.along = hex => rules.along(herd.lane, hex);

  herd.set = (lane, fronts) => {
    herd.clear(); Object.assign(herd, { lane, at: [...fronts], going: [false, false, false], there: 1 });
    face = rules.ground(lane, 1).x >= rules.ground(lane, 0).x ? 1 : -1;
    for (let k = 0; k < 3; k++) for (let j = 0; j < ROWS; j++) {
      const a = new Runner({ key: `h${k}-${j}`, kind: 'restless', side: 1 }); a.face = a.flip = face; a.seen = false;
      all.push({ a, k, j, back: j * GAP + (j ? rand(-0.3, 0.3) : 0), side: k - 1 + (j ? rand(-0.16, 0.16) : 0), dx: 0, dy: 0 }); world.actors.set(a.key, a);
    }
    place(0);
  };
  herd.clear = () => { for (const { a } of all) world.actors.delete(a.key); all = []; Object.assign(herd, { lane: null, show: 0, there: 0, bait: null, aim: null }); };

  function place(dt) {
    const { charge } = bodyOf('restless', settings.get('body')).shown.gaits;
    // only some of them raise dust and are heard, or there would be nothing else
    const loud = { ...charge, beats: [0, 0.42] }, dusty = { ...charge, beats: [0], step: { fx: 'dust', n: 1 } }, quiet = { ...charge, beats: [] };
    for (const m of all) {
      const { a, k, j } = m, p = px(rules.ground(herd.lane, herd.at[k] - NOSE - m.back, m.side));
      if (!dt) { a.px = p.x; a.py = p.y; }
      if (!a.clip) a.face = face;      // nobody looks back while they run
      a.x = p.x + m.dx; a.y = p.y + m.dy; a.alpha = herd.there; a.seen = herd.there > 0.02 && camera.sees(a.x, a.y, 120);
      a.gait = !herd.going[k] || a.tazed ? null : j === 0 ? loud : j % 3 ? quiet : dusty;
    }
  }
  herd.update = real => { t += real; if (herd.lane) place(real); };

  // --- on the ground, under everybody ---
  const onGround = (ctx, draw) => { const o = px(rules.ground(herd.lane, 0)), u = px(rules.ground(herd.lane, 1)), v = px(rules.ground(herd.lane, 0, 1)); ctx.save(); ctx.transform(u.x - o.x, u.y - o.y, v.x - o.x, v.y - o.y, o.x, o.y + LOW); draw(ctx); ctx.restore(); };
  function drawLane(ctx) {
    const { from, to } = rules.ends(herd.lane), a = from - 1.4, b = to + 1.4, calm = settings.calm?.(), STEP = 1.7, on = herd.aim?.column ?? -1;
    onGround(ctx, () => {
      const fade = (color, k) => { const g = ctx.createLinearGradient(a, 0, b, 0), hex = n => Math.round(255 * n * k * herd.show).toString(16).padStart(2, '0'); g.addColorStop(0, color + hex(0.5)); g.addColorStop(0.08, color + hex(1)); g.addColorStop(0.92, color + hex(1)); g.addColorStop(1, color + '00'); return g; };
      ctx.fillStyle = fade(RED, 0.3); ctx.fillRect(a, -1.5, b - a, 3);
      if (on >= 0) { ctx.fillStyle = fade(GLOW, 0.55); ctx.fillRect(a, on - 1.5, b - a, 1); }
      ctx.fillStyle = fade(RED, 0.95); for (const y of [-1.5, 1.5]) ctx.fillRect(a, y - 0.045, b - a, 0.09);
      ctx.lineWidth = 0.13; ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = fade(RED, 0.8);
      const shift = calm ? 0 : t / 900 * STEP % STEP;
      ctx.beginPath(); for (let k = -1; k <= 1; k++) for (let x = a + 0.3 + shift; x < b - 0.5; x += STEP) { ctx.moveTo(x - 0.24, k - 0.2); ctx.lineTo(x + 0.16, k); ctx.lineTo(x - 0.24, k + 0.2); } ctx.stroke();
    });
  }
  const round = (ctx, { x, y }, r) => { ctx.beginPath(); ctx.ellipse(x, y + LOW, r, r * SLANT, 0, 0, TAU); };
  // what yours stand on. lit: the bait would reach them
  function ring(ctx, a, on, lit) {
    if (a.sink > 0.5) return;
    const f = a.foot(), pulse = on || lit ? 2 * Math.sin(t / 180) : 0;
    ctx.save(); ctx.beginPath(); ctx.ellipse(f.x - a.ox, f.y - a.oy, (on ? 50 : 45) + pulse, (on ? 22 : 19) + pulse * 0.6, 0, 0, TAU);
    ctx.fillStyle = lit ? GLOW + '90' : on ? '#ffffffa6' : '#ffffff66'; ctx.fill(); if (on || lit) shade(ctx, lit ? { ink: NIGHT } : {});
    ctx.lineWidth = on || lit ? 8 : 5; ctx.strokeStyle = lit ? GLOW : '#fff'; ctx.stroke(); ctx.restore();
  }
  herd.under = (ctx, selected) => {
    if (herd.lane && herd.show > 0.01) drawLane(ctx);
    const at = herd.aim?.bait, near = at !== undefined && at >= 0;
    // how far the bait is noticed from
    if (near) { ctx.save(); round(ctx, layout.spot(at), wide(STAMPEDE.lure)); ctx.fillStyle = GLOW + '30'; ctx.fill(); ctx.setLineDash([16, 13]); ctx.lineDashOffset = -t / 40; ctx.lineWidth = 5; ctx.strokeStyle = GLOW; ctx.stroke(); ctx.restore(); }
    for (const a of world.side(0)) ring(ctx, a, a.key === selected, near && world.map.dist(a.hex, at) <= STAMPEDE.lure);
    if (herd.bait) drawBait(ctx, herd.bait, 1);
  };
  // --- and over everything ---
  herd.over = ctx => {
    if (herd.aim?.bait >= 0) drawBait(ctx, { ...layout.spot(herd.aim.bait), z: 0 }, 0.7);
    if (herd.aim?.leads) for (let k = 0; k < 3; k++) { const a = herd.lead(k); if (!a?.seen || !herd.aim.leads.includes(k)) continue; const f = a.foot(); ctx.save(); ctx.translate(f.x, f.y); frame(ctx, t, a.rig.tall, herd.aim.column === k); ctx.restore(); }
  };
  // Something round and lit from inside, that the ship has grown. Its smell goes up in curls
  function drawBait(ctx, { x, y, z }, k) {
    const big = readable(camera.scale, 26, 9);
    ctx.save(); ctx.translate(x, y + LOW); ctx.scale(big, big); ctx.globalAlpha = k; ctx.fillStyle = '#22124f50'; ctx.beginPath(); ctx.ellipse(0, 0, 25, 8, 0, 0, TAU); ctx.fill(); ctx.translate(0, -z / big);
    for (const [bx, by, r] of [[-12, -9, 11], [12, -9, 11], [0, -21, 12]]) { const g = ctx.createRadialGradient(bx - 3, by - 4, 1, bx, by, r); g.addColorStop(0, '#fff'); g.addColorStop(0.35, GLOW); g.addColorStop(1, '#5a35d6'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill(); }
    if (!z) { ctx.lineCap = 'round'; ctx.strokeStyle = GLOW; ctx.lineWidth = 4; for (let i = 0; i < 3; i++) { const q = (t / 1500 + i / 3) % 1, up = -34 - q * 46, sx = (i - 1) * 16; ctx.globalAlpha = k * Math.sin(q * Math.PI) * 0.9; ctx.beginPath(); ctx.moveTo(sx, up); ctx.bezierCurveTo(sx + 11, up - 7, sx - 11, up - 15, sx, up - 22); ctx.stroke(); } }
    ctx.restore();
  }
  return herd;
}
