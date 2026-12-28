import { ROSTER, PLANS, mapOf, canPlace, resting } from '../src/rules/index.js';

export function rng(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const W = ['restless', 'wary', 'dominant'];
export const HERDS = W.flatMap(a => W.map(b => [a, b]));
export const SQUADS = [];
for (let m = 0; m < 64; m++) { const q = ROSTER.map(b => b.id).filter((_, i) => m >> i & 1); if (q.length === 4) SQUADS.push(q); }

export function randomChoice(s, rand) {
  const pick = a => a[Math.floor(rand() * a.length)], fit = s.squad.filter(id => !resting(s, id));
  const a = pick(fit), b = pick(fit.filter(x => x !== a));
  const cells = [...Array(mapOf(s.area).cells).keys()].filter(p => canPlace(s, p));
  const p = pick(cells), q = pick(cells.filter(x => x !== p));
  return [[{ id: a, pos: p }, { id: b, pos: q }], pick(PLANS)];
}
