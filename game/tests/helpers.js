import { TUNE, ROSTER, KINDS, mapOf, canPlace, resting } from '../src/rules/index.js';

export function rng(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Every herd that can be made with the kinds there are, also those that aren't wild in any area yet.
const kinds = Object.keys(KINDS);
export const HERDS = kinds.flatMap((a, i) => kinds.slice(i).flatMap((b, j) => kinds.slice(i + j).map(c => [a, b, c])));
export const SQUADS = [];
for (let m = 0; m < 1 << ROSTER.length; m++) { const q = ROSTER.map(b => b.id).filter((_, i) => m >> i & 1); if (q.length === TUNE.bring) SQUADS.push(q); }

// Rested beasts on random hexes.
export function randomChoice(s, rand) {
  const draw = (list, n) => { list = [...list]; return Array.from({ length: n }, () => list.splice(Math.floor(rand() * list.length), 1)[0]); };
  const cells = draw([...Array(mapOf(s.area).cells).keys()].filter(p => canPlace(s, p)), TUNE.field);
  return draw(s.squad.filter(id => !resting(s, id)), TUNE.field).map((id, i) => ({ id, pos: cells[i] }));
}

// Follows a round event by event. Before each one it calls see(event, { pos, air, side }): where everyone stands, and who is in the air.
export function follow({ before, mine, events, kind }, see) {
  const pos = Object.fromEntries([...before.wild.map(w => [w.key, w.pos]), ...mine.map(m => [m.id, m.pos])]);
  const air = new Set(Object.keys(kind).filter(k => KINDS[kind[k]].flies)), side = k => +!mine.some(m => m.id === k);
  events.forEach((e, i) => {
    see(e, { pos, air, side, i });
    if (e.path?.length) pos[e.key] = e.path.at(-1);
    if (e.out !== undefined) pos[e.key] = e.out;
    for (const x of e.slips || []) pos[x.key] = x.to;
    if (e.push !== undefined) pos[e.target] = e.push;
    if (e.type === 'rise') air.add(e.key);
    if (e.type === 'dive' || e.type === 'land') air.delete(e.key);
  });
}
