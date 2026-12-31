import { TAU, mix } from '../../core/math.js';

export const dog = {
  scale: 0.86, tall: 66, mouth: { x: 26, z: 46 },
  // stand: 1 is upright, 0 is on all fours
  rest: { x: 0, y: 0, pitch: 0, sq: 1, stand: 1, head: 0, paws: 0, tail: 0, lid: 0, f0: 0, f1: 0, l0: 0, l1: 0 },
  looks: {
    wild: { coat: '#d9954a', belly: '#fbe3bd', dark: '#b87330' },
    nimble: { coat: '#5b4038', belly: '#ecd3ae', dark: '#33211c' },
    territorial: { coat: '#a8643a', belly: '#f0cfa0', dark: '#6b3a1f' },
    cheeky: { coat: '#b3a08c', belly: '#fff3dc', dark: '#6a5747', cheek: '#4a2f20' },      // cheek: a dark patch under the eye, if it has one
  },

  face(p) { const a = mix(-0.12, -1.42, p.stand); return { x: p.x + mix(-20, -5, p.stand) + Math.cos(a) * 34 + mix(14, 3, p.stand), y: -p.y + mix(-17, -18, p.stand) + Math.sin(a) * 34 + mix(-5, -13, p.stand), r: 28 }; },

  draw(ctx, p, look) {
    const k = look.plain;
    ctx.scale(1 / Math.sqrt(p.sq), p.sq); ctx.translate(p.x, -p.y); ctx.rotate(p.pitch);
    const hip = [mix(-20, -5, p.stand), mix(-17, -18, p.stand)], a = mix(-0.12, -1.42, p.stand), long = 34;
    const sh = [hip[0] + Math.cos(a) * long, hip[1] + Math.sin(a) * long];
    const line = (x1, y1, x2, y2, w, color) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
    // tail
    ctx.save(); ctx.translate(hip[0] - 9, hip[1] + 2); ctx.rotate(p.tail); line(0, 0, -21, -5, 8, look.dark); if (!k) line(-20, -5, -23, -6, 8, '#5d3513'); ctx.restore();
    // feet
    const foot = (x, i, w) => { ctx.fillStyle = look.dark; ctx.beginPath(); ctx.ellipse(x + p['f' + i], -3 - p['l' + i], w, 4.5, 0, 0, TAU); ctx.fill(); };
    foot(hip[0] + 12, 1, 9);
    line(...hip, ...sh, 29, look.coat);
    line(hip[0] - 1, hip[1] + 1, hip[0] + 1, hip[1], 33, look.coat);
    if (!k) { const n = [-Math.sin(a) * 8, Math.cos(a) * 8]; line(hip[0] + n[0] + 1, hip[1] + n[1] - 2, sh[0] + n[0], sh[1] + n[1], 13, look.belly); }
    // front paws hang while standing and run on the ground otherwise
    const px = mix(sh[0] + 4 + p.f1, sh[0] + 15, p.stand), py = mix(-3 - p.l1, sh[1] + 15 - p.paws * 12, p.stand);
    line(sh[0] + 6, sh[1] + 6, px, py, 7, look.dark); line(sh[0] + 1, sh[1] + 7, mix(sh[0] - 4 + p.f0, sh[0] + 11, p.stand), mix(-3 - p.l0, sh[1] + 19 - p.paws * 8, p.stand), 7, look.dark);
    foot(hip[0] + 3, 0, 10);
    // head
    ctx.save(); ctx.translate(sh[0] + mix(14, 4, p.stand), sh[1] + mix(-7, -14, p.stand)); ctx.rotate(p.head);
    ctx.fillStyle = look.dark; ctx.beginPath(); ctx.arc(-9, -12, 5.5, 0, TAU); ctx.fill();
    ctx.fillStyle = look.coat; ctx.beginPath(); ctx.ellipse(0, 0, 17, 15, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = k || look.belly; ctx.beginPath(); ctx.ellipse(12, 5, 11, 7.5, 0, 0, TAU); ctx.fill();
    if (!k) {
      if (look.cheek) { ctx.fillStyle = look.cheek; ctx.beginPath(); ctx.ellipse(1, 3, 8, 5, 0.5, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#fff'; ctx.fillRect(12, 9, 6, 6);
      ctx.fillStyle = '#1a0c06'; ctx.beginPath(); ctx.arc(21, 2, 3.6, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(4, -4, 3.8, 4.2 * (1 - p.lid) + 0.6, 0, 0, TAU); ctx.fill();
      if (p.lid < 0.8) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(5.2, -5.6, 1.3, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  },
};
