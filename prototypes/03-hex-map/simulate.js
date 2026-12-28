// Plays every distinct squad against a herd. Run: node simulate.js [games] [wild kinds, comma separated]
// K sets how many options a simulated player weighs each round.
const E = require('./engine.js'), N = +process.argv[2] || 200, HERD = (process.argv[3] || 'restless,wary').split(','), K = +process.env.K || 6;
Object.assign(E.TUNE, JSON.parse(process.env.TUNE || '{}'));
const PLANS = ['press', 'hold', 'clear', 'bait'], pick = a => a[Math.floor(Math.random() * a.length)];
const squads = [], had = new Set(), ids = E.ROSTER.map(b => b.id);
for (let m = 0; m < 64; m++) { const q = ids.filter((_, i) => m >> i & 1), k = q.map(E.kindOf).join(' '); if (q.length === 4 && !had.has(k)) { had.add(k); squads.push(q); } }
function option(s, only) {
  const f = s.squad.filter(i => !E.resting(s, i)), a = pick(f), b = pick(f.filter(x => x !== a)), cells = [...Array(E.CELLS).keys()].filter(p => E.canPlace(s, p));
  const p = pick(cells), q = pick(cells.filter(x => x !== p)); return [[{ id: a, pos: p }, { id: b, pos: q }], only || pick(PLANS)];
}
const value = s => (s.over === 'won' ? 500 : s.over ? -500 : 0) + 22 * (s.breaks[1] - s.breaks[0]) + s.pool[0] - s.pool[1];
function choose(s, k, only) { let b, bv = -1e9; for (let i = 0; i < k; i++) { const o = option(s, only), c = structuredClone(s); E.playRound(c, ...o); const v = value(c); if (v > bv) { bv = v; b = o; } } return b; }
const tally = {}, plans = {};
function play(q, k, track, only) { const s = E.newFight(HERD, q); let n = 0; while (!s.over) { const o = k > 1 ? choose(s, k, only) : option(s, only), ev = E.playRound(s, ...o); n++; if (track) { plans[o[1]] = (plans[o[1]] || 0) + 1; for (const e of ev) { const t = e.key + ':' + (HERD[+e.key?.[1]] && e.side ? HERD[+e.key[1]] : '') + ' ' + e.type + (e.end ? '/' + e.end : ''); if (e.side === 1) tally[t] = (tally[t] || 0) + 1; } tally.rounds = (tally.rounds || 0) + 1; } } return [s.over === 'won', n]; }
const pc = x => (100 * x).toFixed(0).padStart(4) + '%';
console.log('vs', HERD.join(' + '));
squads.map(q => { let w = 0, n = 0, r = 0; for (let i = 0; i < N; i++) { const g = play(q, K, true); w += g[0]; n += g[1]; r += play(q, 1)[0]; } return [w / N, r / N, n / N, q.map(E.kindOf).join(' ')]; }).sort((a, b) => b[0] - a[0]).forEach(r => console.log(pc(r[0]), 'casual', pc(r[1]), 'random', r[2].toFixed(1), 'rounds ', r[3]));
const tot = Object.values(plans).reduce((a, b) => a + b); console.log('plans', PLANS.map(p => p + pc((plans[p] || 0) / tot)).join(' '));
for (const p of PLANS) { let w = 0; for (let i = 0; i < N * 2; i++) w += play(pick(squads), K, false, p)[0]; console.log('  only', p, pc(w / N / 2)); }
if (process.env.V) { const r = tally.rounds; delete tally.rounds; console.log(Object.entries(tally).filter(x => !x[0].startsWith('undefined')).sort().map(([k, v]) => k + ' ' + (v / r).toFixed(2)).join('\n')); }
