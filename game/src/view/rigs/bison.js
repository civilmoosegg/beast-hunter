// A jointed bison, drawn facing right with its feet at 0,0. It only knows how to draw a pose, never why.
// To replace it (sprites, Spine, 3D), keep `scale`, `tall`, `mouth`, `rest`, `face(pose)` and `draw(ctx, pose, look)`.
import { TAU } from '../../core/math.js';

const paths = {};
const P = d => paths[d] ??= new Path2D(d);
const LEG = 23.5, MID = -52;   // half a leg, and the height the body turns around
//            hip x, hip y, knee bends toward
const HIPS = [[-55, -49, -1], [18, -48, 1], [-36, -50, -1], [35, -49, 1]];   // rear near, front near, rear far, front far

const COAT = 'M18 70Q20 44 58 42 86 10 122 14q34 6 34 46 0 34-34 38-60 8-88 0-18-8-16-28z';
const BELLY = 'M19 78q30 14 72 10 42 0 62-14-8 22-31 24-60 8-88 0-12-6-15-20z';
const SHINE = 'M60 42Q88 13 120 16 92 24 78 46z';
const MANE = 'M86 24q18-13 40-9 32 8 32 46 0 28-20 38l-3 11-7-7-5 10-7-9-7 7-3-11q-28-24-20-76z';
const SKULL = 'M130 40q30-9 44 12 14 22 8 42-6 12-18 8-28-8-36-32z', TUFT = 'M126 38q10-16 32-6 8 6 8 14-16-8-40 4z';
const BEARD = 'M150 94q0 22-12 28-3-14-7-34z', NOSE = 'M170 78q14 2 13 14-4 10-16 8-8-8 3-22z';
const HORN = 'M146 44q-8-18 7-28-1 15 10 24z', FAR_HORN = 'M160 42q-2-14 9-21 0 11 5 20z', EAR = 'M0 0q-16-8-22 3 8 10 22 5z';

export const bison = {
  scale: 0.68, tall: 91, mouth: { x: 52, z: 35 },
  // Every number a pose can set. Lengths are in the bison's own units, turns in radians, positive means forward or down.
  rest: {
    x: 0, y: 0, pitch: 0, sq: 1, br: 0,                   // body: shift, lift, tilt, squash, breath
    head: 0, hx: 0, hy: 0, ear: 0, lid: 0, eye: 0, jaw: 0, tail: 0,
    f0: 0, f1: 0, f2: 0, f3: 0, l0: 0, l1: 0, l2: 0, l3: 0,   // feet: forward, lifted
  },
  looks: {
    wild: { coat: '#8f5227', mane: '#472313', leg: '#3b1d10' },
    restless: { coat: '#c4602a', mane: '#6e2c12', leg: '#5a230e' },
    wary: { coat: '#d3a468', mane: '#7f5730', leg: '#694625' },
    dominant: { coat: '#5d4336', mane: '#23130c', leg: '#1d0f09' },
  },

  // where its face is in a pose, and half of what a portrait shows around it
  face(p) { const c = Math.cos(p.pitch), s = Math.sin(p.pitch), x = 37 + p.hx, y = -15 + p.hy; return { x: p.x + x * c - y * s, y: MID - p.y + x * s + y * c, r: 52 }; },

  draw(ctx, p, look) {
    ctx.scale(1 / Math.sqrt(p.sq), p.sq);
    const c = Math.cos(p.pitch), s = Math.sin(p.pitch), turn = (x, y) => [p.x + x * c - (y - MID) * s, MID - p.y + x * s + (y - MID) * c];
    this.leg(ctx, p, 2, turn, look, 0.3); this.leg(ctx, p, 3, turn, look, 0.3);

    ctx.save();
    ctx.translate(p.x, MID - p.y); ctx.rotate(p.pitch); ctx.scale(1 + p.br * 0.5, 1 + p.br); ctx.translate(-100, -77);
    ctx.save(); ctx.translate(21, 60); ctx.rotate(p.tail);
    ctx.strokeStyle = look.mane; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke(P('M0 0Q-13 10-9 28')); ctx.fillStyle = look.mane; ctx.fill(P('M-13 24q-3 16 4 20 9-6 5-20z')); ctx.restore();
    ctx.fillStyle = look.coat; ctx.fill(P(COAT));
    if (!look.plain) { ctx.fillStyle = '#00000024'; ctx.fill(P(BELLY)); ctx.fillStyle = '#ffffff1f'; ctx.fill(P(SHINE)); }
    ctx.restore();

    this.leg(ctx, p, 0, turn, look); this.leg(ctx, p, 1, turn, look);

    ctx.save();
    ctx.translate(p.x, MID - p.y); ctx.rotate(p.pitch); ctx.scale(1 + p.br * 0.4, 1 + p.br * 0.8); ctx.translate(-100, -77);
    ctx.fillStyle = look.mane; ctx.fill(P(MANE));
    ctx.translate(p.hx, p.hy); ctx.translate(134, 54); ctx.rotate(p.head); ctx.translate(-134, -54);
    ctx.fillStyle = look.plain ? look.mane : '#d9cdb4'; ctx.fill(P(FAR_HORN));
    if (p.jaw > 0.02) { ctx.fillStyle = look.plain || '#5a1410'; ctx.beginPath(); ctx.ellipse(166, 99, 12, 4 + 11 * p.jaw, 0.2, 0, TAU); ctx.fill(); ctx.fillStyle = look.mane; ctx.beginPath(); ctx.ellipse(161, 104 + 10 * p.jaw, 12, 6, 0.25, 0, TAU); ctx.fill(); }
    ctx.fillStyle = look.mane; ctx.fill(P(BEARD)); ctx.fill(P(SKULL));
    if (!look.plain) { ctx.fillStyle = '#ffffff14'; ctx.fill(P(TUFT)); }
    ctx.fillStyle = look.plain || '#1a0c06'; ctx.fill(P(NOSE));
    ctx.fillStyle = look.plain || '#fff'; ctx.fill(P(HORN));
    ctx.save(); ctx.translate(140, 50); ctx.rotate(p.ear); ctx.fillStyle = look.plain || look.coat; ctx.fill(P(EAR)); ctx.restore();
    if (!look.plain) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(163, 64, 5, 5 * (1 - p.lid), 0, 0, TAU); ctx.fill();
      if (p.lid < 0.8) { ctx.fillStyle = '#1a0c06'; ctx.beginPath(); ctx.arc(164 + p.eye * 2.2, 64.5, 2.5, 0, TAU); ctx.fill(); }
      else { ctx.strokeStyle = '#1a0c06'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(158, 64); ctx.lineTo(168, 65); ctx.stroke(); }
    }
    ctx.restore();
  },

  // Feet go where the pose says and the joint works itself out, so they stay planted while the body moves.
  leg(ctx, p, i, turn, look, shade = 0) {
    const [hx, hy, bend] = HIPS[i], [x, y] = turn(hx, hy), fx = hx + p['f' + i], fy = -4 - p['l' + i];
    let dx = fx - x, dy = fy - y;
    const d = Math.hypot(dx, dy) || 1, reach = Math.min(d, LEG * 2 - 0.5);
    dx *= reach / d; dy *= reach / d;
    const a = Math.atan2(dy, dx) - bend * Math.acos(reach / 2 / LEG), kx = x + Math.cos(a) * LEG, ky = y + Math.sin(a) * LEG, ex = x + dx, ey = y + dy;
    const draw = (color, extra) => {
      ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.lineWidth = 17 + extra; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(kx, ky); ctx.stroke();
      ctx.lineWidth = 10 + extra; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(ex, ey); ctx.stroke();
    };
    draw(look.leg, 0);
    if (shade && !look.plain) { ctx.globalAlpha *= shade; draw('#000', 0.5); ctx.globalAlpha /= shade; }
    if (!look.plain) { ctx.fillStyle = '#170a05'; ctx.beginPath(); ctx.ellipse(ex + 1.5, ey + 1.5, 7, 4, 0, 0, TAU); ctx.fill(); }
  },
};
