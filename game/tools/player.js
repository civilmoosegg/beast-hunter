// The simulated player behind every measurement, so all of them mean the same thing by "a casual player":
// each round it thinks of K random squads and places, sees how each would end, and takes the best.
import { rng } from '../tests/helpers.js';

// rules: everything rules/index.js exports, from this version of the game or an older one
export function player({ TUNE, KINDS, AREAS, mapOf, canPlace, resting, playRound }, seed, K = 6) {
  const rand = rng(seed);
  const draw = (list, n) => { list = [...list]; return Array.from({ length: n }, () => list.splice(Math.floor(rand() * list.length), 1)[0]); };
  const free = s => [...Array(mapOf(s.area).cells).keys()].filter(p => canPlace(s, p));
  const option = s => { const at = draw(free(s), TUNE.field); return draw(s.squad.filter(id => !resting(s, id)), TUNE.field).map((id, i) => ({ id, pos: at[i] })); };
  // bravery a side has left before it loses, counting the breaks to come
  const life = (s, i) => s.pool[i] + TUNE.reset[i] * (TUNE.breaks[i] - s.breaks[i]);
  const value = s => (s.over === 'won' ? 500 : s.over ? -500 : 0) + life(s, 0) - life(s, 1) + 10 * (s.breaks[1] - s.breaks[0]);
  const best = (s, options) => { let top, tv = -Infinity; for (const o of options) { const c = structuredClone(s); playRound(c, o); const v = value(c); if (v > tv) { tv = v; top = o; } } return top; };
  const choose = (s, k = K) => (k ? best(s, Array.from({ length: k }, () => option(s))) : option(s));
  return { rand, draw, free, option, life, value, best, choose };
}

// Every herd an area can send, with how often it comes up. The same rule as anyHerd() in fight.js:
// never all alike, and someone has to be able to attack.
export function herdsOf({ KINDS, AREAS }, area = 'plains') {
  const wild = AREAS[area].wild, count = new Map(); let all = 0;
  for (const a of wild) for (const b of wild) for (const c of wild) {
    const h = [a, b, c].sort((x, y) => wild.indexOf(x) - wild.indexOf(y));
    if (new Set(h).size === 1 || h.every(k => KINDS[k].supports)) continue;
    count.set(h.join(), (count.get(h.join()) || 0) + 1); all++;
  }
  return [...count].map(([h, n]) => ({ herd: h.split(','), share: n / all }));
}
export const combos = (list, n) => (n === 0 ? [[]] : list.flatMap((x, i) => combos(list.slice(i + 1), n - 1).map(c => [x, ...c])));
export const pc = (a, b = 1) => (b ? Math.round(100 * a / b) + '%' : '-');
