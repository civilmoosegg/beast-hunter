// Things a beast can carry and throw, drawn around their middle. A stone or a branch looks like what it was taken from.
//   bits: the colors it leaves when it comes apart     wood: it cracks, and isn't a stone
import { TAU } from '../core/math.js';

// tones: from the light one to the dark one
const stone = ([light, middle, dark]) => ({ bits: [light, middle, dark], draw(ctx) {
  ctx.fillStyle = middle; ctx.beginPath(); ctx.moveTo(-15, 4); ctx.lineTo(-10, -9); ctx.lineTo(4, -13); ctx.lineTo(15, -4); ctx.lineTo(13, 8); ctx.lineTo(-2, 13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = light; ctx.beginPath(); ctx.moveTo(-10, -9); ctx.lineTo(4, -13); ctx.lineTo(6, -3); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill();
} });
// leaf: a dark and a light tone, or nothing for a bare one
const branch = (bark, leaf) => ({ wood: true, bits: leaf || [bark], draw(ctx) {
  ctx.strokeStyle = bark; ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-26, 3); ctx.lineTo(22, -3); ctx.stroke();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(4, -1); ctx.lineTo(14, -13); if (!leaf) { ctx.moveTo(-8, 1); ctx.lineTo(-1, 12); ctx.moveTo(18, -3); ctx.lineTo(27, 5); } ctx.stroke();
  if (leaf) for (const [x, y, r] of [[17, -15, 9], [26, -4, 10], [18, 5, 7]]) { ctx.fillStyle = leaf[+(r < 9)]; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.72, 0.3, 0, TAU); ctx.fill(); }
} });

export const LOADS = {
  stone: stone(['#a8968a', '#7d6a5c', '#5c4a3f']), stonePink: stone(['#d3b5a8', '#b48f83', '#8c6b63']), stoneSlate: stone(['#b3b7b0', '#8b8f8c', '#676c6b']),
  branch: branch('#8f7a64', ['#6f9e34', '#9cc44c']), branchGold: branch('#8f7a64', ['#d9940f', '#fbd84c']), branchPale: branch('#a8937b'),
  branchOak: branch('#5d4535', ['#456a35', '#648947']), branchRust: branch('#5d4535', ['#9a5226', '#c67a3a']), branchBare: branch('#5d4535'),
};
