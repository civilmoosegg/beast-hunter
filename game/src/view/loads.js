// Things a beast can carry and throw, drawn around their middle.
import { TAU } from '../core/math.js';

export const LOADS = {
  stone(ctx) {
    ctx.fillStyle = '#7d6a5c'; ctx.beginPath(); ctx.moveTo(-15, 4); ctx.lineTo(-10, -9); ctx.lineTo(4, -13); ctx.lineTo(15, -4); ctx.lineTo(13, 8); ctx.lineTo(-2, 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a8968a'; ctx.beginPath(); ctx.moveTo(-10, -9); ctx.lineTo(4, -13); ctx.lineTo(6, -3); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill();
  },
  branch(ctx) {
    ctx.strokeStyle = '#6b3b1a'; ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-26, 3); ctx.lineTo(22, -3); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(4, -1); ctx.lineTo(14, -13); ctx.stroke();
    for (const [x, y, r] of [[17, -15, 9], [26, -4, 10], [18, 5, 7]]) { ctx.fillStyle = r > 8 ? '#4f7d2b' : '#6a9a36'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.72, 0.3, 0, TAU); ctx.fill(); }
  },
};
