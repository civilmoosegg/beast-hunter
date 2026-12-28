// Plays every distinct squad against each goal. Run: node simulate.js [games]
const E = require('./engine.js'), N = +process.argv[2] || 400;
Object.assign(E.TUNE, JSON.parse(process.env.TUNE || '{}'));
const PLANS = ['press', 'hold', 'clear', 'bait'], copy = s => structuredClone(s), pick = a => a[Math.floor(Math.random() * a.length)];
const squads = [], seen = new Set(), ids = E.ROSTER.map(b => b.id);
for (let m = 0; m < 64; m++) { const q = ids.filter((_, i) => m >> i & 1); if (q.length !== 4) continue; const k = q.map(E.kindOf).join(); if (!seen.has(k)) { seen.add(k); squads.push(q); } }
function moves(s) { const f = s.squad.filter(i => !E.resting(s, i)), o = []; for (const a of f) for (const b of f) if (a !== b) for (const p of PLANS) o.push([[a, b], p]); return o; }
const value = s => (s.over === 'won' ? 500 : s.over ? -500 : 0) + (s.goal === 'break' ? 22 * s.breaks[1] - s.pool[1] : 0) - 22 * s.breaks[0] + s.pool[0];
const use = {};
const POL = {
  random: s => pick(moves(s)),
  // considers a few options a round and judges them well, like a person still learning
  casual: s => best(s, Array.from({ length: +process.env.K || 4 }, () => pick(moves(s)))),
  decent: s => best(s, moves(s)),
};
function best(s, list) { let b, bv = -1e9; for (const m of list) { const c = copy(s); E.playRound(c, ...m); const v = value(c) + Math.random() * 12; if (v > bv) { bv = v; b = m; } } return b; }
for (const p of PLANS) POL['only ' + p] = s => { const m = moves(s), k = m.filter(x => x[1] === p); return pick(k.length ? k : m); };
function play(goal, en, q, pol, track) { const s = E.newFight(goal, en, q); let n = 0; while (!s.over && n < 40) { const m = POL[pol](s); if (track) { const u = use[track] ??= {}; u[m[1]] = (u[m[1]] || 0) + 1; } E.playRound(s, ...m); n++; } return [s.over === 'won' ? 1 : 0, n]; }
const pair = ['restless', 'wary'], pc = x => (100 * x).toFixed(0).padStart(4) + '%';
if (require.main === module) {
  for (const goal of ['break', 'survive']) {
    console.log('\n' + goal, 'vs', pair.join(' + '));
    const R = squads.map(q => { let w = 0, n = 0, r = 0; for (let i = 0; i < N; i++) { const g = play(goal, pair, q, 'casual', goal); w += g[0]; n += g[1]; r += play(goal, pair, q, 'random')[0]; } return [q.map(E.kindOf).join(' '), w / N, r / N, n / N]; }).sort((a, b) => b[1] - a[1]);
    R.forEach(r => console.log(pc(r[1]), 'casual', pc(r[2]), 'random', r[3].toFixed(1).padStart(5), 'rounds ', r[0]));
    for (const p of PLANS) { let w = 0; for (let i = 0; i < N * 3; i++) w += play(goal, pair, pick(squads), 'only ' + p)[0]; console.log('  mostly', p, pc(w / N / 3)); }
    const u = use[goal], t = Object.values(u).reduce((a, b) => a + b); console.log('  plans used by casual:', PLANS.map(p => p + pc((u[p] || 0) / t)).join(' '));
  }
}
