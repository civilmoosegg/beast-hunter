// A portrait of one beast: what it does, what it is worth, what beats it, and whether it can be told from its cousins.
//   node game/tools/beast.js thrower        one of them, or several, or none for all
import { fileURLToPath } from 'node:url';
import * as rules from '../src/rules/index.js';
import { player, combos, pc } from './player.js';
import { share, answer, isMainThread } from './pool.js';

const { TUNE, KINDS, ROSTER, AREAS, mapOf, kindOf, canPlace, newFight, playRound, reach } = rules, FIGHTS = 1600, PARTS = 8;
const hurt = e => (e.dmg || 0) + (e.slam || 0), attacks = new Set(['charge', 'dive', 'drop', 'strike', 'nip', 'peck', 'counter']);

const JOBS = {
  // Fights against herds made of every kind, also those that aren't wild anywhere yet, so each beast meets all the others.
  meet({ seed, n }) {
    const p = player(rules, seed, 4), kinds = Object.keys(KINDS), r = {};
    const of = k => r[k] ??= { rounds: 0, did: {}, seen: {}, took: 0, nothing: 0, from: {}, met: {} };
    for (let i = 0; i < n; i++) {
      const s = newFight(Array.from({ length: TUNE.field }, () => p.draw(kinds, 1)[0]), p.draw(ROSTER.map(b => b.id), TUNE.bring));
      for (let round = 0; !s.over && round < 4; round++) {
        const mine = p.choose(s), who = Object.fromEntries([...mine.map(m => [m.id, kindOf(m.id)]), ...s.wild.map(w => [w.key, w.kind])]), events = p.round(s, mine).flatMap(e => [e, ...(e.slips || []).map(x => ({ type: x.burrow ? 'dodge into a burrow' : 'dodge', key: x.key, beat: e.beat }))]);
        for (const [key, k] of Object.entries(who)) {
          const b = of(k), own = events.filter(e => e.key === key); b.rounds++;
          const name = e => (e.type === 'nip' && e.out !== undefined ? 'bite out of a burrow' : e.type);
          for (const e of own) if (!e.again) b.did[name(e)] = (b.did[name(e)] || 0) + 1;
          for (const t of new Set(own.map(name))) { const at = own.find(e => name(e) === t).beat; (b.seen[t] ??= Array(TUNE.beats + 1).fill(0))[at]++; }
          const took = own.reduce((a, e) => a + (e.end === 'clash' ? 0 : hurt(e)), 0); b.took += took; b.nothing += !took;
          for (const f of Object.entries(who)) if ((f[0][0] === 'e') !== (key[0] === 'e')) b.met[f[1]] = (b.met[f[1]] || 0) + 1;
        }
        for (const e of events) if (e.target && hurt(e) && attacks.has(e.type)) { const b = of(who[e.target]), k = who[e.key]; b.from[k] = (b.from[k] || 0) + hurt(e); }
      }
    }
    return r;
  },
  // The same board twice, with one beast moved between a recommended hex and another one.
  spots({ seed, n }) {
    const p = player(rules, seed), wild = AREAS.plains.wild, out = {};
    for (const { id, kind } of ROSTER) for (let i = 0; i < n; i++) {
      const s = newFight(p.draw([...wild, ...wild], TUNE.field), [id, ...p.draw(ROSTER.map(b => b.id).filter(x => x !== id), TUNE.bring - 1)]);
      for (let r = p.rand() * 3 | 0; r > 0 && !s.over; r--) playRound(s, p.option(s));
      if (s.over) continue;
      s.streak = Object.fromEntries(s.squad.map(x => [x, 0]));
      const rest = p.option(s).filter(m => m.id !== id).slice(0, TUNE.field - 1), taken = new Set(rest.map(m => m.pos)), good = reach(s, id, rest).spots.filter(x => !taken.has(x)), other = p.free(s).filter(x => !taken.has(x) && !good.includes(x));
      if (!good.length) continue;
      const end = pos => { const c = structuredClone(s), events = playRound(c, [...rest, { id, pos }]); return [p.life(c, 0) - p.life(c, 1), events.filter(e => e.key === id && e.end !== 'clash').reduce((a, e) => a + hurt(e), 0)]; }, o = out[kind] ??= [0, 0, 0, 0];
      const [a, b] = [end(p.draw(good, 1)[0]), end(p.draw(other, 1)[0])], d = a[0] - b[0];
      o[0]++; o[1] += d; o[2] += d * d; o[3] += a[1] - b[1];
    }
    return out;
  },
};

if (!isMainThread) answer(job => JOBS[job.type](job));
else {
  const asked = process.argv.slice(2), wrong = asked.find(k => !KINDS[k]);
  if (wrong) { console.error(`There is no ${wrong}. There are: ${Object.keys(KINDS).join(', ')}`); process.exit(1); }
  const jobs = [...Array.from({ length: PARTS }, (_, i) => ({ type: 'meet', seed: 40 + i, n: FIGHTS / PARTS })), ...[0, 1, 2, 3].map(i => ({ type: 'spots', seed: 60 + i, n: 750 }))], out = await share(new URL(import.meta.url), jobs);
  const add = (a, b) => { for (const [k, v] of Object.entries(b)) a[k] = typeof v === 'object' ? add(a[k] ?? (Array.isArray(v) ? [] : {}), v) : (a[k] || 0) + v; return a; };
  const all = out.slice(0, PARTS).reduce(add, {}), spots = out.slice(PARTS).reduce(add, {});
  for (const k of asked.length ? asked : Object.keys(KINDS)) {
    const b = all[k], cousins = Object.keys(KINDS).filter(x => x !== k && KINDS[x].species === KINDS[k].species), per = x => x / b.rounds;
    console.log(`\n${k.toUpperCase()} (${b.rounds} rounds)`);
    console.log(`  does, per round    ${Object.entries(b.did).sort((x, y) => y[1] - x[1]).map(([t, n]) => `${t} ${per(n).toFixed(1)}`).join(', ')}`);
    console.log(`  takes              ${per(b.took).toFixed(1)} bravery a round, and nothing in ${pc(b.nothing, b.rounds)} of them${KINDS[k].supports ? ' (support)' : ''}`);
    const own = Object.entries(b.seen).filter(([t]) => !['bellow', 'enrage'].includes(t) && cousins.every(c => (all[c].did[t] || 0) / all[c].rounds < 0.02)), by = n => own.map(([t, at]) => [t, at.slice(0, n).reduce((x, y) => x + y, 0)]).sort((x, y) => y[1] - x[1])[0];
    console.log(own.length ? `  gives itself away  ${own.map(([t]) => t).join(', ')}: no cousin does that. The most common one is seen in ${pc(by(TUNE.beats + 1)[1], b.rounds)} of rounds, by beat 2 in ${pc(by(2)[1], b.rounds)}` : '  gives itself away  NOTHING it does is only its own   <-- LOOK');
    const from = Object.entries(b.from).map(([f, n]) => [f, n / b.met[f]]).sort((x, y) => y[1] - x[1]);
    console.log(`  loses most to      ${from.slice(0, 3).map(([f, n]) => `${f} ${n.toFixed(1)}`).join(', ')}. Least: ${Object.keys(KINDS).map(f => [f, (b.from[f] || 0) / b.met[f]]).filter(([f]) => !KINDS[f].supports).sort((x, y) => x[1] - y[1]).slice(0, 2).map(([f, n]) => `${f} ${n.toFixed(1)}`).join(', ')}`);
    if (spots[k]) {
      const [n, sum, sq, own] = spots[k], d = sum / n, off = 2 * Math.sqrt((sq / n - d * d) / n), sign = x => (x < 0 ? '−' : '+') + Math.abs(x).toFixed(1);
      console.log(`  on a marked hex    the round ends ${sign(d)} bravery for you (give or take ${off.toFixed(1)}), and the beast itself takes ${sign(own / n)}${d < off ? '   <-- LOOK: the mark says it is better there' : ''}`);
    }
  }
}
