// Runs many bison runs against the rival at each level, with a pretend player, using the game's own rules.
//   node game/tools/race.js [runs] [which lines, like 'normal decent|alike, hard']
// The pretend player is one of the rival's brains: `decent` is between easy and hard, and `planner` is slower
// than the hard one but misses little and keeps its grass for when it is behind, as a person who knows the game does. TUNE='{"RACE":{"speed":300},"GRASS":{"back":2}}'
// tries other numbers. The last lines have two that play alike, to see how often the one that is behind after a lap still wins.
import { RACE, GRASS, BRAMBLE, EDGES, RIVALS, createRace, createRival } from '../src/rules/index.js';
import { rng } from '../tests/helpers.js';

const N = +process.argv[2] || 200, only = new RegExp(process.argv[3] || '.'), tune = JSON.parse(process.env.TUNE || '{}');
for (const [k, v] of Object.entries({ RACE, GRASS, BRAMBLE, EDGES, RIVALS })) for (const [a, b] of Object.entries(tune[k] ?? {})) v[a] = typeof b === 'object' ? { ...v[a], ...b } : b;
const PLAYERS = { slow: { think: 1, miss: 0.25, spite: 14, dodge: 0.3, grow: 0.1 }, decent: { think: 0.55, miss: 0.15, spite: 7, dodge: 0.5, grow: 0.4 }, sharp: { think: 0.25, miss: 0.04, spite: 3, dodge: 0.8, grow: 1 }, planner: { think: 0.35, miss: 0.03, spite: 3, dodge: 0.95, grow: 1, saves: true }, 'no grass': { think: 0.55, miss: 0.15, spite: 7, dodge: 0.5, grow: 0 }, idle: { think: 1e9, miss: 1, spite: 1e9, dodge: 0, grow: 0 } };

function run(level, how, seed, alike, kind) {
  const rnd = rng(seed), n = { crash: [0, 0], hit: [0, 0], hurl: [0, 0], grow: [0, 0] }, laps = [0, 0, 0]; let after = null;
  const race = createRace({ rnd, level, kinds: [kind], on: e => {
    if (e.is === 'crash') { n.crash[e.side]++; laps[Math.min(2, race.bisons[e.side].lap - 1)]++; if (e.thing.kind === 'bramble') n.hit[e.side]++; } else if (n[e.is]) n[e.is][e.side]++;
    if (e.is === 'lap' && e.lap === 2 && !after) after = { behind: 1 - e.side, gap: race.bisons[e.side].x - race.bisons[1 - e.side].x };
  } });
  if (alike) race.ships[0].wait = race.ships[1].wait;
  const pilots = [createRival(race, 0, how, rnd), createRival(race, 1, RIVALS[level], rnd)];
  let lead = null, changes = 0;
  while (race.winner === null && race.time < 200) { pilots.forEach(p => p(1 / 60)); race.step(1 / 60); const d = race.bisons[0].x - race.bisons[1].x, now = d > 60 ? 0 : d < -60 ? 1 : lead; if (lead !== null && now !== lead) changes++; lead = now; }
  return { won: race.winner === 0, time: race.time, gap: Math.abs(race.bisons[0].x - race.bisons[1].x), n, laps, after, changes, stuck: race.winner === null, back: race.winner === after?.behind };
}
const many = (level, how, alike, kind) => Array.from({ length: N }, (_, i) => run(level, how, 100 + i * 7919, alike, kind)), mean = (all, f) => all.reduce((s, r) => s + +f(r), 0) / all.length;
const report = (level, name) => {
  if (!only.test(`${level} ${name}`)) return;
  const all = many(level, PLAYERS[name]);
  console.log(`${level.padEnd(7)} ${name.padEnd(8)} wins ${(mean(all, r => r.won) * 100).toFixed(0).padStart(3)}%   ${mean(all, r => r.time).toFixed(1)}s   crashes ${mean(all, r => r.n.crash[0]).toFixed(1)} and ${mean(all, r => r.n.crash[1]).toFixed(1)}   brambles that hit ${mean(all, r => r.n.hit[1]).toFixed(1)} of ${mean(all, r => r.n.hurl[0]).toFixed(1)}, and ${mean(all, r => r.n.hit[0]).toFixed(1)} of ${mean(all, r => r.n.hurl[1]).toFixed(1)}   grass ${mean(all, r => r.n.grow[0]).toFixed(0)} and ${mean(all, r => r.n.grow[1]).toFixed(0)}   gap ${mean(all, r => r.gap).toFixed(0)}${all.some(r => r.stuck) ? '   STUCK' : ''}`);
};
for (const level in RIVALS) for (const name of ['slow', 'decent', 'sharp', 'planner']) report(level, name);
// the same player with each bison
for (const [level, name] of [['easy', 'slow'], ['normal', 'decent'], ['hard', 'planner']]) if (only.test(`bison, ${level}`))
  console.log(`bison, ${level.padEnd(7)} ${name.padEnd(8)} ${[undefined, ...Object.keys(EDGES)].map(k => `${k ?? 'plain'} ${(100 * mean(many(level, PLAYERS[name], false, k), r => r.won)).toFixed(0)}%`).join('   ')}`);
report('normal', 'no grass'); report('normal', 'idle');
for (const level in RIVALS) {
  if (!only.test(`alike, ${level}`)) continue;
  const all = many(level, RIVALS[level], true), won = list => `${(100 * mean(list, r => r.back)).toFixed(0)}%`, by = least => all.filter(r => r.after?.gap > least);
  console.log(`alike, ${level.padEnd(7)} behind after a lap and wins ${won(by(100))}, far behind (400) ${won(by(400))}   changes of lead ${mean(all, r => r.changes).toFixed(1)}   gap ${mean(all, r => r.gap).toFixed(0)}   crashes by lap ${[0, 1, 2].map(i => (mean(all, r => r.laps[i]) / 2).toFixed(1)).join(' ')}   ${mean(all, r => r.time).toFixed(0)}s`);
}
