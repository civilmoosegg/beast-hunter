import { TAU } from '../../core/math.js';

// The dummy of the match: a walking machine on three legs, with a big eye that shoots. Nobody's: pale, and lit in pink, so it isn't the violet one of the
// training, nor of either ship. It takes up three places, and each foot stands on one of them. 0, 0 is the middle of the three.
const DARK = '#2b1b45', SHELL = '#efe6ff', SHADE = '#bba9e3', JOINT = '#6f5a9f', LIT = '#ff5fa8', HOT = '#ffd0e6';
export const FEET = [[0, -41], [-50, 20], [50, 20]];      // the one behind, and the two in front
export const giant = {
  scale: 1, tall: 232, base: true, wide: 108, deep: 46, mouth: { x: 0, z: 128 },
  // wince: it was just hit    fried: tazed    charge: how much it has gathered for a shot    low: how far down it squats    tuck: how far up its legs are, in the air    look: where its eye goes, -1 to 1    lid: how closed
  rest: { x: 0, y: 0, pitch: 0, low: 0, tuck: 0, charge: 0, wince: 0, fried: 0, look: 0, gaze: 0, lid: 0, glow: 0.7 },
  looks: { wild: { body: SHELL }, giant: { body: SHELL } },
  draw(ctx, p, look) {
    const flash = look.plain, C = c => flash || c, ball = (x, y, rx, ry, c) => { ctx.fillStyle = C(c); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); };
    const hip = -92 + 30 * p.low - p.y, at = p.x * 0.6;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const leg = ([fx, fy], back) => {
      const x = fx * (1 - 0.42 * p.tuck), y = fy - 46 * p.tuck, hx = at + fx * 0.42, hy = hip + (back ? -8 : 6), kx = (x + hx) / 2 + (fx ? Math.sign(fx) * 30 : 0) * (1 + 0.5 * p.low), ky = (y + hy) / 2 - 24 + 12 * p.low;
      for (const [w, c] of [[20, DARK], [11, back ? JOINT : SHADE]]) { ctx.lineWidth = w; ctx.strokeStyle = C(c); ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(x, y - 8); ctx.stroke(); }
      ball(kx, ky, 11, 11, DARK); ball(kx, ky, 6, 6, LIT);
      ball(x, y - 1, 32, 14, DARK); ball(x, y - 6, 28, 11, back ? SHADE : SHELL); ball(x, y - 8, 12, 4.5, back ? JOINT : SHADE);
    };
    leg(FEET[0], true);
    for (const f of FEET.slice(1)) leg(f, false);
    ctx.save(); ctx.translate(at, hip); ctx.rotate(p.pitch);
    // what hangs under it, and the ring it turns on
    ball(0, 10, 30, 13, DARK); ctx.save(); ctx.globalAlpha *= 0.35 + 0.65 * p.glow; ball(0, 14, 17, 7, LIT); ctx.restore(); ball(0, -4, 58, 17, DARK); ball(0, -9, 54, 14, JOINT);
    // the head: a shell with two fins
    for (const s of [-1, 1]) { ctx.fillStyle = C(DARK); ctx.beginPath(); ctx.moveTo(s * 38, -76); ctx.quadraticCurveTo(s * 66, -104, s * 62, -142); ctx.quadraticCurveTo(s * 40, -118, s * 20, -98); ctx.closePath(); ctx.fill(); ctx.save(); ctx.globalAlpha *= 0.4 + 0.6 * p.glow; ball(s * 62, -140, 6, 6, LIT); ctx.restore(); }
    ctx.fillStyle = C(DARK); ctx.beginPath(); ctx.ellipse(0, -50, 65, 58, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = C(look.body || SHELL); ctx.beginPath(); ctx.ellipse(-1, -52, 59, 52, 0, 0, TAU); ctx.fill();
    if (!flash) { ctx.save(); ctx.beginPath(); ctx.ellipse(-1, -52, 59, 52, 0, 0, TAU); ctx.clip(); ctx.fillStyle = SHADE; ctx.beginPath(); ctx.ellipse(4, 2, 70, 30, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = JOINT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-60, -84); ctx.quadraticCurveTo(0, -112, 60, -84); ctx.stroke(); ctx.restore(); }
    // the eye, that is what shoots
    const ex = p.look * 13, ey = -50 + p.gaze * 7, big = 1 + 0.12 * p.charge;
    ball(ex, ey, 38, 36, DARK); ball(ex, ey, 31, 29, '#48246b');
    if (!flash) { const g = ctx.createRadialGradient(ex, ey, 2, ex, ey, 27 * big); g.addColorStop(0, '#fff'); g.addColorStop(0.28 + 0.4 * p.charge, HOT); g.addColorStop(0.62 + 0.3 * p.charge, LIT); g.addColorStop(1, '#8c2a72'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(ex, ey, 24 * big, 23 * big, 0, 0, TAU); ctx.fill(); ball(ex - 9, ey - 10, 5, 4, '#ffffffcc'); }
    if (!flash && p.fried > 0.5) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(ex - 11, ey - 11); ctx.lineTo(ex + 11, ey + 11); ctx.moveTo(ex + 11, ey - 11); ctx.lineTo(ex - 11, ey + 11); ctx.stroke(); }
    // its lids come from both sides
    const shut = Math.min(1, p.lid + 0.62 * p.wince);
    if (shut > 0.03 && !flash) { ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, 32, 30, 0, 0, TAU); ctx.clip(); ctx.fillStyle = JOINT; ctx.fillRect(ex - 40, ey - 34, 80, 34 * shut); ctx.fillRect(ex - 40, ey + 34 - 34 * shut, 80, 34 * shut); ctx.restore(); }
    ctx.restore();
  },
};
