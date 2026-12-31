// Plays many stampedes with pretend players, using the game's own rules.
//   node game/tools/stampede.js [how many] [which lines, like 'casual|beasts']
// Each player is how many ways to use a tool it weighs each time, up to twice a round, and how many ways to place its beasts at the start. It sees how the round would
// end with each one, so it knows more than a person who weighs as many. TUNE='{"bravery":80,"lasts":{"tree":2}}' tries other numbers.
import { ROSTER, stampede as S } from '../src/rules/index.js';
import { rng } from '../tests/helpers.js';
import { share, answer, isMainThread } from './pool.js';

const N = +process.argv[2] || 200, only = new RegExp(process.argv[3] || '.'), { STAMPEDE } = S;
for (const [k, v] of Object.entries(JSON.parse(process.env.TUNE || '{}'))) STAMPEDE[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...STAMPEDE[k], ...v } : v;
// spots: placements it compares. ways: uses it compares. saves: how much bravery a beat of repairs is worth to it, or null to always use a tool
export const PLAYERS = {
  nobody: { spots: 1, ways: 0 },
  'places well': { spots: 20, ways: 0 },
  anything: { spots: 1, ways: 1, saves: null },
  casual: { spots: 4, ways: 6, saves: 1.5 },
  careful: { spots: 12, ways: 30, saves: 1.5 },
  'never rests': { spots: 12, ways: 30, saves: null },
  'only bait': { spots: 12, ways: 30, saves: 1.5, tools: ['bait'] },
  'only taze': { spots: 12, ways: 30, saves: 1.5, tools: ['taze'] },
  'only haul': { spots: 12, ways: 30, saves: 1.5, tools: ['haul'] },
};
const pick = (list, rand) => list[Math.floor(rand() * list.length)];
function placed(ids, how, rand) {
  let best = null, least = Infinity;
  for (let i = 0; i < how.spots; i++) {
    const at = new Set(); while (at.size < ids.length) { const p = Math.floor(rand() * S.range.cells); if (S.canStand(p)) at.add(p); }
    const s = S.newStampede(ids, [...at]), n = how.spots > 1 ? S.plan(s, () => 0).after.length : 0;
    if (n < least) { least = n; best = [...at]; }
  }
  return S.newStampede(ids, best);
}
// what is left at the end of the round, if nothing more is done after this
function worth(s, act, saves) {
  const c = structuredClone(S.unsuspecting(s)), { round } = c;
  if (act) S.use(c, act);
  while (!c.over && c.round === round) S.beat(c);
  return c.over === 'lost' ? -1e6 : c.over === 'won' ? 1e6 : c.bravery + (saves ?? 0) * c.repaired;
}
function decide(s, how, rand) {
  if (!how.ways) return null;
  const all = S.choices(s), tools = [...new Set(all.map(a => a.type))].filter(t => !how.tools || how.tools.includes(t));
  if (!tools.length) return null;
  // a tool first and then what to do with it, or lifting, with hundreds of ways, would be all it ever thinks of
  // Nobody lifts a rock to where the herd won't pass, so it only weighs places in the lane
  const by = Object.fromEntries(tools.map(t => [t, all.filter(a => a.type === t && (t !== 'haul' || how.ways === 1 || S.columnOf(s.lane, a.to) >= 0))])), live = tools.filter(t => by[t].length);
  if (!live.length) return null;
  const some = Array.from({ length: how.ways }, () => pick(by[pick(live, rand)], rand));
  if (how.ways === 1) return some[0];
  let best = null, most = how.saves === null ? -Infinity : worth(s, null, how.saves);
  for (const a of some) { const v = worth(s, a, how.saves); if (v > most + 1e-9) { most = v; best = a; } }
  return best;
}
export function play(how, ids, seed) {
  const rand = rng(seed), s = placed(ids, how, rand), n = { used: { bait: 0, taze: 0, haul: 0 }, idle: 0, aim: 0, hit: 0, slips: 0, second: 0, runs: 0, bare: [] };
  while (!s.over && s.round < 40) {
    if (s.beat === 0) { n.aim += S.plan(s, rand).after.length; n.runs++; n.bare.push(s.solids.filter(o => o.left).length); }
    while (S.spare(s)) { const act = decide(s, how, rand); if (!act) { n.idle += S.spare(s); break; } n.used[act.type]++; if (S.spare(s) === 1) n.second++; S.use(s, act); }
    const events = S.beat(s); n.hit += events.filter(e => ['trample', 'kick'].includes(e.type)).length; n.slips += events.filter(e => e.type === 'slip').length;
  }
  return { slips: n.slips, fell: s.burrows.filter(b => !b.left).length, won: s.over === 'won', stuck: !s.over, round: s.round, left: s.bravery, solids: s.solids.filter(o => o.left).length, n };
}
const squad = (rand, n, first = []) => { const all = ROSTER.map(b => b.id).filter(id => !first.includes(id)), out = [...first]; while (out.length < n) out.push(...all.splice(Math.floor(rand() * all.length), 1)); return out; };
// a job: { how, who, from, n }. who: somebody that always comes
const work = ({ how, who, from, n }) => Array.from({ length: n }, (_, i) => play(how, squad(rng(from + i + 1), STAMPEDE.field, who), 1000 + (from + i) * 7919));
const mean = (all, f) => all.reduce((t, r) => t + +f(r), 0) / (all.length || 1), pc = (all, f) => `${(100 * mean(all, f)).toFixed(0)}%`.padStart(4);

if (!isMainThread) answer(work);
else if (process.argv[1]?.endsWith('stampede.js')) {
  const lines = [...Object.entries(PLAYERS).map(([name, how]) => ({ name, how })), ...ROSTER.map(b => ({ name: `beasts, with the ${b.kind}`, how: PLAYERS.casual, who: [b.id] }))].filter(l => only.test(l.name)), CHUNK = 20;
  const jobs = lines.flatMap(({ how, who }, line) => Array.from({ length: Math.ceil(N / CHUNK) }, (_, i) => ({ line, how, who, from: i * CHUNK, n: Math.min(CHUNK, N - i * CHUNK) })));
  const out = await share(new URL(import.meta.url), jobs);
  lines.forEach(({ name }, line) => {
    const all = out.filter((_, i) => jobs[i].line === line).flat(), runs = mean(all, r => r.n.runs);
    console.log(`${name.padEnd(29)} wins ${pc(all, r => r.won)}   ${mean(all, r => r.round).toFixed(1)} rounds   left ${mean(all.filter(r => r.won), r => r.left).toFixed(0).padStart(2)}   aims at ${(mean(all, r => r.n.aim) / runs).toFixed(1)}, gets ${(mean(all, r => r.n.hit) / runs).toFixed(1)}   a round: ${Object.keys(S.HANDS).map(t => `${t} ${(mean(all, r => r.n.used[t]) / runs).toFixed(2)}`).join(', ')}, none ${(mean(all, r => r.n.idle) / runs).toFixed(2)}   obstacles left ${mean(all, r => r.solids).toFixed(1)}${all.some(r => r.stuck) ? '   STUCK' : ''}`);
  });
}
