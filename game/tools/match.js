// Measures the match against the rival ship, with two ships that fly as the rival does. What the numbers mean: "The dummy" in docs/modes.md.
//   node game/tools/match.js [matches] [who thinks how much, like 1,4]
//   TUNE='{"loses":0.1}' node game/tools/match.js 48      with other numbers than those of MATCH, in rules/match.js
import { match as rules, chooseSpot, weighTools, STATS, ROSTER, kindOf } from '../src/rules/index.js';
import { shotsFrom, caught } from '../src/rules/beam.js';
import { rng } from '../tests/helpers.js';
import { share, answer, isMainThread } from './pool.js';

const { MATCH, TARGET, TOOLKIT } = rules, pick = (l, rand) => l[Math.floor(rand() * l.length)];
// how: what each ship does with its turn. 'mix' as the rival does, 'none', or always the same tool: of its lifts, the one that is best if the other ship does nothing
export function play(P, seed, how = ['mix', 'mix'], think = [P.think, P.think]) {
  const rand = rng(seed), squad = () => { const l = ROSTER.map(b => b.id); return Array.from({ length: P.bring }, () => l.splice(Math.floor(rand() * l.length), 1)[0]); }, s = rules.newMatch([squad(), squad()], rand, P);
  const log = { squads: s.squads, acts: [], real: [], lost: [], hits: [], kept: [], by: {}, ends: [], thrown: 0, tugs: 0, aimed: [], room: [] };
  while (!s.over) {
    const sides = [[], []]; for (const side of rules.turns(s)) sides[side].push(chooseSpot(s, sides, side, rand, think[side]));
    const { all, M, odds } = weighTools(s, sides, rand), least = Math.max(...M.map(r => Math.min(...r))), most = Math.min(...M[0].map((_, j) => Math.max(...M.map(r => r[j]))));
    const does = [0, 1].map(side => {
      const list = all[side], h = how[side], worth = i => (side ? -M.reduce((n, r) => n + r[i], 0) : M[i].reduce((n, x) => n + x, 0));
      if (h === 'none') return null;
      if (h === 'mix') { let x = rand(); const i = odds[side].findIndex(p => (x -= p) < 0); return list[i < 0 ? list.length - 1 : i]; }
      return list.map((act, i) => ({ act, v: worth(i) })).filter(x => x.act.type === h).sort((a, b) => b.v - a.v)[0].act;
    });
    log.acts.push(odds.map((o, side) => TOOLKIT.map(t => o.reduce((n, p, i) => n + (all[side][i].type === t ? p : 0), 0)))); log.real.push(most - least >= 1);      // whether no single choice is safe for either of them, by a point or more
    const now = rules.halfway(s, sides), free = caughtBy(s, rules.sight(now), now);      // whom it would shoot at with nobody tazing it
    const fed = sides.map((l, side) => l.some(({ id }) => s.food[side + id])), events = rules.playMatch(s, sides, does, rand), shot = events.find(e => e.type === 'shot');
    log.thrown += shot.thrown.length; log.tugs += events.find(e => e.type === 'ships').tug; log.lost.push(...shot.lost);
    for (const side of [0, 1]) { log.hits.push(shot.hits.filter(h => +h.key[0] === side).length); if (fed[side]) log.kept.push(!shot.hits.some(h => +h.key[0] === side && h.food)); }
    for (const { id } of sides.flat()) (log.by[kindOf(id)] ??= [0, 0, 0])[0]++;
    for (const e of events) if (e.key && e.side < 2) { const b = log.by[kindOf(e.key.slice(1))]; if (e.target === TARGET) b[1] += e.dmg || 0; b[2] += (e.gain || 0) + (e.heal || 0); }
    const plain = [0, 1].map(k => free.filter(u => u.side === k).length); log.aimed.push(plain); log.room.push(mean(s.solids, p => Math.min(...s.solids.filter(q => q !== p).map(q => s.world.far(p, q)))));
    log.ends.push(rules.totals(s));
  }
  return { ...log, damage: s.score, bravery: s.pool.slice(0, 2) };
}

const caughtBy = (s, { shape, way, wide }, now) => caught(shotsFrom(s.P, s.world.body ?? s.center, shape, wide)[way], p => now.solids.includes(p), now.units.filter(u => u.side < 2));
const won = (r, side = 0) => { const [a, b] = r.ends.at(-1), d = side ? b - a : a - b; return d > 0 ? 1 : d ? 0 : 0.5; };
const mean = (l, f = x => x) => l.reduce((n, x) => n + f(x), 0) / (l.length || 1), pc = n => `${Math.round(100 * n)}%`, one = n => n.toFixed(1);
async function many(P, n, how, think) {
  const size = 4, jobs = Array.from({ length: Math.ceil(n / size) }, (_, i) => ({ P, how, think, seeds: Array.from({ length: size }, (_, k) => 1000 + (i * size + k) * 7919) }));
  return (await share(new URL(import.meta.url), jobs)).flat();
}
async function main() {
  const n = +process.argv[2] || 100, P = { ...MATCH, ...JSON.parse(process.env.TUNE || '{}') }, duel = process.argv[3]?.split(',').map(Number);
  if (duel) return console.log(`weighing ${duel[0]} places for each animal against ${duel[1]} wins ${pc(mean(await many(P, n, ['mix', 'mix'], duel), r => won(r)))}`);
  const all = await many(P, n), acts = i => mean(all.flatMap(r => r.acts.flatMap(a => a.map(x => x[i]))));
  console.log(`a team ends with ${Math.round(mean(all, r => mean(r.damage)))} damage and ${Math.round(mean(all, r => mean(r.bravery)))} bravery, and they end ${Math.round(mean(all, r => Math.abs(r.ends.at(-1)[0] - r.ends.at(-1)[1])))} apart`);
  console.log(`in a round ${one(mean(all.flatMap(r => r.hits)))} of its 3 are hit, and it loses ${one(mean(all.flatMap(r => r.lost)))}. ${one(mean(all, r => r.thrown / P.rounds))} trees or rocks are thrown, and both pull at the same one in ${pc(mean(all, r => r.tugs / P.rounds))}`);
  console.log(`a good ship uses: ${TOOLKIT.map((t, i) => `${t} ${pc(acts(i))}`).join(', ')}. Food is still there after a round ${pc(mean(all.flatMap(r => r.kept)))} of the time`);
  console.log(`rounds with something to guess: ${pc(mean(all.flatMap(r => r.real)))}, one by one ${Array.from({ length: P.rounds }, (_, i) => pc(mean(all, r => +r.real[i]))).join(' ')}`);
  console.log(`the first to place wins ${pc(mean(all, r => won(r)))}, and whoever is ahead after half of it ${pc(mean(all, r => { const [a, b] = r.ends[P.rounds / 2 - 1]; return a === b ? 0.5 : won(r, a > b ? 0 : 1); }))}`);
  const aimed = all.flatMap(r => r.aimed); console.log(`left alone it hits both teams in ${pc(mean(aimed, ([a, b]) => +(a > 0 && b > 0)))} of the rounds, only the first ${pc(mean(aimed, ([a, b]) => +(a > 0 && !b)))} and only the second ${pc(mean(aimed, ([a, b]) => +(!a && b > 0)))}. From each tree or rock to the closest one, round by round: ${Array.from({ length: P.rounds }, (_, i) => one(mean(all, r => r.room[i]))).join(' ')}`);
  const other = []; for (const h of TOOLKIT) other.push(`${h} ${pc(mean(await many(P, n, [h, 'mix']), r => won(r)))}`);
  console.log(`always the same tool against a good ship wins: ${other.join(', ')}`);
  const kinds = Object.keys(STATS).filter(k => ROSTER.some(b => b.kind === k)).map(k => { const t = all.reduce((x, r) => x.map((v, i) => v + (r.by[k]?.[i] ?? 0)), [0, 0, 0]), id = ROSTER.find(b => b.kind === k).id, sets = all.flatMap(r => [0, 1].map(i => [r.squads[i].includes(id), won(r, i), r.squads[1 - i].includes(id)])).filter(x => x[0] !== x[2]); return { k, points: (t[1] + P.times * t[2]) / t[0], damage: t[1] / t[0], wins: mean(sets.filter(x => x[0]), x => x[1]) }; });
  console.log(`by beast, points a round (damage), and how often the only team with it wins:\n  ${kinds.sort((a, b) => b.points - a.points).map(x => `${x.k} ${one(x.points)} (${one(x.damage)}) ${pc(x.wins)}`).join(', ')}`);
}
if (isMainThread && process.argv[1]?.endsWith('match.js')) main(); else if (!isMainThread) answer(({ P, how, think, seeds }) => seeds.map(seed => play(P, seed, how, think)));
