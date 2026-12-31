import { TUNE, ROSTER, KINDS, TOOLS, acts, opening, mapOf, groundOf, canPlace, resting } from '../src/rules/index.js';

export function rng(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Every herd that can be made with the kinds there are, also those that aren't wild in any area yet.
const kinds = Object.keys(KINDS);
export const HERDS = kinds.flatMap((a, i) => kinds.slice(i).flatMap((b, j) => kinds.slice(i + j).map(c => [a, b, c])));
export const SQUADS = [];
for (let m = 0; m < 1 << ROSTER.length; m++) { const q = ROSTER.map(b => b.id).filter((_, i) => m >> i & 1); if (q.length === TUNE.bring) SQUADS.push(q); }

// How many rounds a fight in a test has, or random choices would play all of them against herds that never come up in the game.
export const ENOUGH = 8;

// Rested beasts on random hexes, and half of the time close to the herd, where more happens.
export function randomChoice(s, rand) {
  const draw = (list, n) => { list = [...list]; return Array.from({ length: n }, () => list.splice(Math.floor(rand() * list.length), 1)[0]); };
  const { cells: all, dist } = mapOf(s.area), near = rand() < 0.5 ? 4 : Infinity;
  const cells = draw([...Array(all).keys()].filter(p => canPlace(s, p) && s.wild.some(w => dist(w.pos, p) <= near)), TUNE.field);
  return draw(s.squad.filter(id => !resting(s, id)), TUNE.field).map((id, i) => ({ id, pos: cells[i] }));
}

// What a player might take the wild ones for, right or wrong. The ones that have been investigated are certain.
export const randomNames = (s, rand) => Object.fromEntries(s.wild.filter(w => s.known[w.key] || rand() < 0.6).map(w => [w.key, s.known[w.key] ? w.kind : kinds[Math.floor(rand() * kinds.length)]]));
// Something to say and to do when the round stops, or nothing if the fight ends before.
export function randomTurn(s, mine, rand) {
  const { s: now } = opening(s, mine);
  if (!now.now) return {};
  // a tool first and then what to do with it, or most of the time it would be lifting something
  const names = now.names = randomNames(s, rand), tools = Object.keys(TOOLS), all = acts(now, tools[Math.floor(rand() * tools.length)]);
  return { names, ...(all.length && rand() < 0.8 && { act: all[Math.floor(rand() * all.length)] }) };
}

// Follows a round event by event. Before each one it calls see(event, { pos, air, side, map, span, out, dazed }): where everyone stands, who is in the air,
// the map with its trees where they are by then, how much farther each one goes, who has been tazed,
// and who is dazed right then, also by a taze.
export function follow({ before, mine, events, kind }, see) {
  const pos = Object.fromEntries([...before.wild.map(w => [w.key, w.pos]), ...mine.map(m => [m.id, m.pos])]);
  const air = new Set(Object.keys(kind).filter(k => KINDS[kind[k]].flies)), side = k => +!mine.some(m => m.id === k);
  const land = { area: before.area, solids: [...before.solids] }, far = { ...before.span }, out = new Set(), dazed = new Set(), span = k => far[k] || 0; let map = groundOf(land);
  events.forEach((e, i) => {
    see(e, { pos, air, side, i, map, span, out, dazed });
    if (e.path?.length) pos[e.key] = e.path.at(-1);
    if (e.out !== undefined) pos[e.key] = e.out;
    for (const x of [...e.slips || [], ...e.aside || []]) pos[x.key] = x.to;
    if (e.push !== undefined) pos[e.target] = e.push;
    if (e.type === 'pull') { pos[e.target] = e.to; far[e.target] = span(e.target) + 1; }
    if (e.type === 'dazed') dazed.delete(e.key);
    if (e.key && (e.guard === 'held' || e.end === 'crash') && !KINDS[kind[e.key]].steady) dazed.add(e.key);
    if (e.type === 'taze') { out.add(e.target); dazed.add(e.target); far[e.target] = span(e.target) - 1; }
    if (e.type === 'haul') { land.solids[e.target] = e.to; map = groundOf(land); }
    if (e.type === 'rise') air.add(e.key);
    if (e.type === 'dive' || e.type === 'land') air.delete(e.key);
  });
}
