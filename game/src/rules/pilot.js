// Who flies the rival ship. It only knows what the player can see, and it never looks at what the player has just chosen: it thinks of what both could
// do, and plays the mix of choices that the other one can't take advantage of. How many ways of placing each animal it weighs is how good it is.
import { canStand, foresee, halfway, lands, rested, sight, totals } from './match.js';
import { caught } from './beam.js';

const LIFTS = 6, DOES = 7;      // how many lifts it thinks about, and how much an animal does in a round, more or less, to know what food is worth
const pick = (list, rand) => list[Math.floor(rand() * list.length)], TAZE = { type: 'taze' };

// how far ahead the first team would be after a round, with what the food it still has will be worth in the next one
function ahead(s, sides, does) {
  const c = foresee(s, sides, does), [a, b] = totals(c), { step, field, rounds } = s.P;
  const saved = side => (s.round < rounds ? Object.keys(c.food).filter(k => +k[0] === side).map(k => c.food[k]).sort((x, y) => y - x).slice(0, field).reduce((n, x) => n + x, 0) * step * DOES : 0);
  return a - b + saved(0) - saved(1);
}
// Who to place next, and where: { id, pos }. Each way is played twice: with nobody doing anything, and with the other ship tazing the dummy
export function chooseSpot(s, sides, side, rand, think = s.P.think) {
  const places = [...Array(s.P.cols * s.P.rows).keys()].filter(p => canStand(s, sides, p)), who = rested(s, side).filter(id => !sides[side].some(u => u.id === id)), sign = side ? -1 : 1;
  let best = null, top = -Infinity;
  for (let k = 0; k < think; k++) {
    const one = { id: pick(who, rand), pos: pick(places, rand) }, then = sides.map((l, i) => (i === side ? [...l, one] : l)), v = sign * (ahead(s, then, [null, null]) + ahead(s, then, side ? [TAZE, null] : [null, TAZE]));
    if (v > top) { top = v; best = one; }
  }
  return best;
}

// Everything a ship could do. Only the lifts that leave fewest of its own in the way of the shot
function options(now, side, rand) {
  const { s, solids, units } = now, shots = [sight(now, 1 - side), sight(now)], at = units.filter(u => u.side < 2), lifts = [];
  solids.forEach((_, target) => { for (const to of lands(now, target)) { const there = p => solids.some((q, i) => (i === target ? to : q) === p), [worst, usual] = shots.map(x => caught(x, there, at).filter(u => u.side === side).length); lifts.push({ act: { type: 'haul', target, to }, hits: worst + usual / 2 + rand() * 0.25 }); } });
  return [TAZE, { type: 'food' }, ...lifts.sort((a, b) => a.hits - b.hits).slice(0, LIFTS).map(l => l.act)];
}
// The mix of choices that nobody can take advantage of, for both, when rows win what columns lose. Found by playing it against itself many times
function mixed(M, n = 3000) {
  const r = M.map(() => 0), c = M[0].map(() => 0), R = M.map(() => 0), C = M[0].map(() => 0);
  for (let i = 0, a = 0, b = 0; i < n; i++) {
    r[a]++; c[b]++;
    for (let k = 0; k < R.length; k++) R[k] += M[k][b];
    for (let k = 0; k < C.length; k++) C[k] += M[a][k];
    a = R.indexOf(Math.max(...R)); b = C.indexOf(Math.min(...C));
  }
  return [r.map(x => x / n), c.map(x => x / n)];
}
// What both could do, how each pair of choices would end, and how often a good ship takes each of its own
export function weighTools(s, sides, rand) { const now = halfway(s, sides), all = [0, 1].map(side => options(now, side, rand)), M = all[0].map(a => all[1].map(b => ahead(s, sides, [a, b]))); return { all, M, odds: mixed(M) }; }
export function chooseTool(s, sides, side, rand) { const { all, odds } = weighTools(s, sides, rand); let x = rand(); const i = odds[side].findIndex(p => (x -= p) < 0); return all[side][i < 0 ? all[side].length - 1 : i]; }
