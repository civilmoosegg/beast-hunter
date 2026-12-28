// Plays every distinct squad against a herd, using the game's own rules.
//   node game/tools/simulate.js [games] [two wild kinds, comma separated]
// K sets how many options a simulated player weighs each round. V=1 prints how often each wild beast does each thing.
// TUNE='{"crash":5}' tries other numbers without editing them.
import { TUNE, ROSTER, PLANS, kindOf, mapOf, newFight, playRound, resting, canPlace } from '../src/rules/index.js';

const N = +process.argv[2] || 200, HERD = (process.argv[3] || 'restless,wary').split(','), K = +process.env.K || 6;
Object.assign(TUNE, JSON.parse(process.env.TUNE || '{}'));
const pick = list => list[Math.floor(Math.random() * list.length)];

const squads = [], had = new Set(), ids = ROSTER.map(b => b.id);
for (let m = 0; m < 1 << ids.length; m++) {
  const squad = ids.filter((_, i) => m >> i & 1), kinds = squad.map(kindOf).join(' ');
  if (squad.length === 4 && !had.has(kinds)) { had.add(kinds); squads.push(squad); }
}

function option(s, only) {
  const fit = s.squad.filter(id => !resting(s, id)), a = pick(fit), b = pick(fit.filter(x => x !== a));
  const cells = [...Array(mapOf(s.area).cells).keys()].filter(p => canPlace(s, p)), p = pick(cells), q = pick(cells.filter(x => x !== p));
  return [[{ id: a, pos: p }, { id: b, pos: q }], only || pick(PLANS)];
}
const value = s => (s.over === 'won' ? 500 : s.over ? -500 : 0) + 22 * (s.breaks[1] - s.breaks[0]) + s.pool[0] - s.pool[1];
function choose(s, k, only) {
  let best, bv = -1e9;
  for (let i = 0; i < k; i++) {
    const o = option(s, only), copy = structuredClone(s);
    playRound(copy, ...o);
    if (value(copy) > bv) { bv = value(copy); best = o; }
  }
  return best;
}

const did = {}, plans = {}; let watched = 0;
function play(squad, k, track, only) {
  const s = newFight(HERD, squad); let rounds = 0;
  while (!s.over) {
    const o = k > 1 ? choose(s, k, only) : option(s, only), events = playRound(s, ...o);
    rounds++;
    if (!track) continue;
    watched++; plans[o[1]] = (plans[o[1]] || 0) + 1;
    for (const e of events) if (e.side === 1 && e.key) { const t = `${e.key}:${HERD[+e.key[1]]} ${e.type}${e.end ? '/' + e.end : ''}`; did[t] = (did[t] || 0) + 1; }
  }
  return [s.over === 'won', rounds];
}

const pc = x => (100 * x).toFixed(0).padStart(4) + '%';
console.log('vs', HERD.join(' + '));
squads.map(squad => {
  let won = 0, luck = 0, rounds = 0;
  for (let i = 0; i < N; i++) { const g = play(squad, K, true); won += g[0]; rounds += g[1]; luck += play(squad, 1)[0]; }
  return [won / N, luck / N, rounds / N, squad.map(kindOf).join(' ')];
}).sort((a, b) => b[0] - a[0]).forEach(r => console.log(pc(r[0]), 'casual', pc(r[1]), 'random', r[2].toFixed(1), 'rounds ', r[3]));
const all = Object.values(plans).reduce((a, b) => a + b);
console.log('plans', PLANS.map(p => p + pc((plans[p] || 0) / all)).join(' '));
for (const p of PLANS) { let won = 0; for (let i = 0; i < N * 2; i++) won += play(pick(squads), K, false, p)[0]; console.log('  only', p, pc(won / N / 2)); }
if (process.env.V) console.log(Object.entries(did).sort().map(([k, v]) => k + ' ' + (v / watched).toFixed(2)).join('\n'));
