import { TAU } from '../../core/math.js';

// The ship's training dummy: violet and a cold blue light, round, like everything of the player's. It stands on a spring and wobbles.
const DEEP = '#22124f', VIOLET = '#5a35d6', LIGHT = '#8d6bff', GLOW = '#74f1ff', PALE = '#e9fdff';
export const dummy = {
  scale: 0.98, tall: 128, base: true, mouth: { x: 0, z: 104 },
  // base: it stands on something of its own, so it needs no ring to say whose it is
  // wince: it was just hit    fried: tazed    peek: how far whoever lives inside has come out
  rest: { x: 0, y: 0, pitch: 0, sq: 1, glow: 0.7, wince: 0, fried: 0, peek: 0, arms: 0, spin: 0, wave: 0, up: 0 },      // spin: how far around it has turned    wave: one arm up    up: both
  looks: { wild: { body: VIOLET }, dummy: { body: VIOLET } },
  draw(ctx, p, look) {
    const flash = look.plain, C = c => flash || c, ball = (x, y, rx, ry, c) => { ctx.fillStyle = C(c); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ball(0, -6, 36, 12, DEEP); ball(0, -11, 32, 9, VIOLET);
    for (let i = 0; i < 5; i++) { ball((i - 2) * 12, -7 + Math.abs(i - 2) * -1.2, 2.6, 2.6, GLOW); }
    const front = Math.cos(p.spin), side = Math.sin(p.spin);
    ctx.save(); ctx.translate(p.x * 0.5, -12); ctx.rotate(p.pitch); ctx.scale(1 / Math.sqrt(p.sq), p.sq);
    // the spring
    ctx.strokeStyle = C(GLOW); ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(-9, 0); for (let i = 1; i <= 5; i++) ctx.lineTo(i % 2 ? 10 : -10, -i * 4.4); ctx.stroke();
    // arms
    for (const s of [-1, 1]) { const x = s * (45 - 12 * p.up) * (0.25 + 0.75 * Math.abs(front)), y = -62 - p.arms * 14 * s - 44 * p.up - (s > 0 ? 46 * p.wave : 0); ctx.strokeStyle = C(DEEP); ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(s * 20, -58); ctx.lineTo(x, y); ctx.stroke(); ball(x, y, 8.5, 8.5, GLOW); }
    // body, with a target on it
    ctx.fillStyle = C(DEEP); ctx.beginPath(); ctx.roundRect(-30, -78, 60, 58, 24); ctx.fill();
    ctx.fillStyle = C(look.body || VIOLET); ctx.beginPath(); ctx.roundRect(-30, -80, 57, 56, 24); ctx.fill();
    if (front > 0.04) for (const [r, c] of [[21, PALE], [14.5, DEEP], [8.5, GLOW]]) ball(-1 + side * 24, -52, r * front, r, c);
    else for (const y of [-62, -52, -42]) { ctx.strokeStyle = C(DEEP); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-side * 24 + 12 * front, y); ctx.lineTo(-side * 24 - 12 * front, y); ctx.stroke(); }      // its back
    // who lives inside, in a coat nobody has seen in the wild area
    const up = p.peek * 40;
    if (up > 1 && !flash) {
      ctx.save(); ctx.beginPath(); ctx.rect(-40, -190, 80, 112); ctx.clip(); ctx.translate(0, -64 - up);
      ball(0, 26, 15, 24, '#efe9ff'); ball(0, 0, 18, 16, '#efe9ff'); ball(9, 6, 11, 7.5, '#fff');
      ball(-3, -4, 3.8, 4.4, '#1a0c06'); ball(10, -4, 3.6, 4.2, '#1a0c06'); ball(-2, -5.6, 1.3, 1.3, '#fff'); ball(11, -5.6, 1.3, 1.3, '#fff'); ball(10, 3, 4, 3, '#4b3a8c');
      ctx.fillStyle = '#fff'; ctx.fillRect(7, 10, 6, 6); ctx.strokeStyle = '#b9a9e8'; ctx.lineWidth = 1; ctx.strokeRect(7, 10, 6, 6);
      ctx.restore();
    }
    // the head, which is also a lid
    ctx.translate(0, -78 - up * 1.12); ctx.rotate(-p.pitch * 0.5 + p.peek * -0.16);
    ctx.fillStyle = C(DEEP); ctx.beginPath(); ctx.arc(0, 2, 25, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C(LIGHT); ctx.beginPath(); ctx.arc(-1, 0, 24, Math.PI, 0); ctx.closePath(); ctx.fill(); ball(0, 1, 27, 5, DEEP);
    ctx.fillStyle = C(DEEP); ctx.beginPath(); ctx.roundRect(-17, -16, 34, 13, 6.5); ctx.fill();
    ctx.strokeStyle = C(LIGHT); ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(0, -23); ctx.lineTo(0, -33); ctx.stroke(); ctx.save(); ctx.globalAlpha *= 0.45 + 0.55 * p.glow; ball(0, -36, 5, 5, GLOW); ctx.restore();
    if (!flash && front > 0.1) for (const s of [-1, 1]) {
      const x = s * 7.5 * front + side * 14, y = -9.5; ctx.strokeStyle = ctx.fillStyle = GLOW; ctx.lineWidth = 2.6;
      if (p.fried > 0.5) { ctx.beginPath(); ctx.moveTo(x - 3, y - 3); ctx.lineTo(x + 3, y + 3); ctx.moveTo(x + 3, y - 3); ctx.lineTo(x - 3, y + 3); ctx.stroke(); }
      else if (p.wince > 0.35) { ctx.beginPath(); ctx.moveTo(x - 3 * s, y - 3.5); ctx.lineTo(x + 2.5 * s * -1 + 0.01, y); ctx.lineTo(x - 3 * s * -1, y + 3.5); ctx.stroke(); }
      else ball(x, y, 3.2, 3.6, GLOW);
    }
    ctx.restore();
  },
};
