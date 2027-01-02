import { TAU, mix } from '../../core/math.js';

export const vulture = {
  scale: 0.92, tall: 70, mouth: { x: 48, z: 52 }, hold: { x: 2, y: 2 },
  rest: { x: 0, y: 0, pitch: 0, sq: 1, flap: 0.5, spread: 0, head: 0, neck: 0, legs: 1, lid: 0, jaw: 0, step: 0 },
  looks: {
    wild: { dark: '#2f2530', light: '#4a3a48', skin: '#dd3516', ruff: '#fff', beak: '#f3b62f' },
    finisher: { dark: '#7c1f2d', light: '#a83c44', skin: '#f3b62f', ruff: '#ffe9c9', beak: '#2f1a12', tips: '#3d0f18' },
    scavenger: { dark: '#5b3c29', light: '#80593d', skin: '#ea8a2f', ruff: '#f4e0bb', beak: '#3d2a20' },
    thrower: { dark: '#efe4cd', light: '#cdbd9c', skin: '#f08a1d', ruff: '#fffaf0', beak: '#3a2a22', tips: '#2f2530' },      // tips: the ends of its wings, if they are another color
  },

  face(p) { const c = Math.cos(p.pitch), s = Math.sin(p.pitch), x = 34 + p.neck * 8, y = -14 - p.neck * 8; return { x: p.x + x * c - y * s, y: -36 - p.y + x * s + y * c, r: 31 }; },

  draw(ctx, p, look) {
    const k = look.plain;
    ctx.scale(1 / Math.sqrt(p.sq), p.sq); ctx.translate(p.x, -p.y);
    if (p.legs > 0.05) {
      ctx.strokeStyle = k || '#c9883a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      // step: how far apart its feet are, one ahead and one behind. The one going forward is off the ground
      for (const x of [-6, 6]) { const s = p.step * Math.sign(x) * 11, lift = Math.max(0, s) * 0.45 + p.y; ctx.beginPath(); ctx.moveTo(x - 2, -26); ctx.lineTo(x + s * 0.6, -26 + 24 * p.legs - lift * 0.4); ctx.lineTo(x + s + 8, -26 + 25 * p.legs - lift * 0.2 + p.y * 0.6); ctx.stroke(); }
    }
    ctx.translate(0, -36); ctx.rotate(p.pitch);
    if (p.spread > 0.4) this.wing(ctx, 8, p.flap * 0.92 + 0.06, p.spread, k || look.light, null, k || look.tips);
    ctx.fillStyle = look.dark;
    ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(-58, 0); ctx.lineTo(-54, 6); ctx.lineTo(-60, 9); ctx.lineTo(-52, 13); ctx.lineTo(-14, 10); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, 29, 15, 0.1, 0, TAU); ctx.fill();
    // neck and head
    const hx = 40 + p.neck * 8, hy = -20 - p.neck * 8;
    ctx.strokeStyle = k || look.skin; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(22, -6); ctx.quadraticCurveTo(38, -4, hx, hy); ctx.stroke();
    ctx.fillStyle = k || look.ruff; ctx.beginPath(); ctx.ellipse(23, -6, 13, 10, -0.5, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(p.head);
    ctx.fillStyle = k || look.skin; ctx.beginPath(); ctx.ellipse(2, 0, 11, 9, 0.1, 0, TAU); ctx.fill();
    ctx.fillStyle = k || look.beak;
    ctx.beginPath(); ctx.moveTo(9, -6); ctx.quadraticCurveTo(25, -7, 24, 7); ctx.quadraticCurveTo(18, 1, 9, 2); ctx.fill();
    if (p.jaw > 0.05) { ctx.beginPath(); ctx.moveTo(9, 2 + 2 * p.jaw); ctx.lineTo(19, 5 + 8 * p.jaw); ctx.lineTo(7, 7 + 3 * p.jaw); ctx.fill(); }
    if (!k && p.lid > 0.8) { ctx.strokeStyle = '#1a0c06'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(2, -3); ctx.lineTo(8, -2); ctx.stroke(); }
    else if (!k) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(5, -3, 3.3, 0, TAU); ctx.fill(); ctx.fillStyle = '#1a0c06'; ctx.beginPath(); ctx.arc(6, -3, 1.7, 0, TAU); ctx.fill(); }
    ctx.restore();
    if (p.spread > 0.4) this.wing(ctx, 0, p.flap, p.spread, look.dark, k ? null : look.light, k || look.tips);
    else { ctx.fillStyle = k || look.light; ctx.beginPath(); ctx.moveTo(18, -9); ctx.quadraticCurveTo(-8, -22, -50, 4); ctx.quadraticCurveTo(-14, 16, 14, 7); ctx.fill(); if (!k && look.tips) { ctx.fillStyle = look.tips; ctx.beginPath(); ctx.moveTo(-19, -8); ctx.quadraticCurveTo(-34, -4, -54, 5); ctx.quadraticCurveTo(-34, 11, -20, 9); ctx.fill(); } }
  },

  // flap goes from -1 (down) to 1 (up)
  wing(ctx, dx, flap, spread, color, edge, tips) {
    const up = v => -v * flap * spread, back = mix(24, 0, spread);
    ctx.save(); ctx.translate(dx, -4);
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(15, 0);
    ctx.quadraticCurveTo(22 - back, up(46), -2 - back, up(88));
    for (const [x, y] of [[-10, 74], [-20, 82], [-24, 64], [-36, 70], [-36, 50], [-48, 52], [-42, 32]]) ctx.lineTo(x - back, up(y) + 3);
    ctx.quadraticCurveTo(-36, up(12) + 4, -20, 6); ctx.closePath(); ctx.fill();
    if (edge) { ctx.fillStyle = edge; ctx.beginPath(); ctx.moveTo(14, 0); ctx.quadraticCurveTo(20 - back, up(44), -2 - back, up(80)); ctx.quadraticCurveTo(4 - back, up(38), -8, 3); ctx.fill(); }
    if (tips) { ctx.fillStyle = tips; ctx.beginPath(); ctx.moveTo(8 - back, up(60)); ctx.lineTo(-2 - back, up(88)); for (const [x, y] of [[-10, 74], [-20, 82], [-24, 64], [-36, 70], [-36, 50], [-48, 52], [-42, 32]]) ctx.lineTo(x - back, up(y) + 3); ctx.quadraticCurveTo(-26 - back, up(44), 8 - back, up(60)); ctx.fill(); }
    ctx.restore();
  },
};
