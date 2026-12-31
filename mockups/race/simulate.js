// How hard each level is, with a pretend player. node mockups/race/simulate.js 400
import { createRace, createPilot, dice, EASY, NORMAL, HARD, RUNNERS } from './rules.js';

const N = +process.argv[2] || 400, LONG = +process.env.LONG || undefined, KINDS = Object.keys(RUNNERS);
// somebody who plays decently: needs a moment to choose, and one time in five doesn't see the tree
const PLAYER = { react: 0.6, errors: 0.2, helper: 0.6 };

function leg(cfg, runners, seed, player = PLAYER) {
  const rnd = dice(seed), tally = { crash: 0, bump: 0, horn: 0, brace: 0, lift: 0 };
  const race = createRace({ runners, cfg, rnd, long: LONG, on: e => { if (e.is in tally && (e.side === 0 || e.is === 'bump')) tally[e.is]++; } });
  let ticks = 0, close = 0;
  const pilots = [createPilot(race, 0, player, rnd), createPilot(race, 1, cfg, rnd)];
  while (race.winner === null && race.time < 120) { pilots.forEach(p => p(1 / 60)); race.step(1 / 60); ticks++; if (Math.abs(race.beasts[0].x - race.beasts[1].x) < 600) close++; }
  return { won: race.winner === 0, stuck: race.winner === null, time: race.time, close: close / ticks, gap: Math.abs(race.beasts[0].x - race.beasts[1].x), ...tally };
}
function report(name, cfg, runners, player) {
  const all = Array.from({ length: N }, (_, i) => leg(cfg, runners ?? [KINDS[i % 3], KINDS[Math.floor(i / 3) % 3]], 1000 + i * 7919, player));
  const mean = k => all.reduce((s, r) => s + +r[k], 0) / N, p = mean('won');
  console.log(name.padEnd(24), `leg ${(p * 100).toFixed(0)}%`.padEnd(10), `best of 3 ${((p * p * (3 - 2 * p)) * 100).toFixed(0)}%`.padEnd(16), `${mean('time').toFixed(1)}s`, `in sight ${(mean('close') * 100).toFixed(0)}%`, `gap ${mean('gap').toFixed(0)}`, ['crash', 'bump', 'horn', 'brace', 'lift'].map(k => `${k} ${mean(k).toFixed(1)}`).join('  '), all.some(r => r.stuck) ? 'STUCK' : '');
}
for (const [name, cfg] of [['easy', EASY], ['normal', NORMAL], ['hard', HARD]]) report(name, cfg);
console.log(); for (const k of KINDS) report('normal, you ' + k, NORMAL, [k, 'wary']);
console.log(); for (const k of KINDS) report('normal, against ' + k, NORMAL, ['wary', k]);
console.log(); report('normal, a slow player', NORMAL, null, { react: 1.1, errors: 0.35, helper: 0.3 }); report('normal, a quick one', NORMAL, null, { react: 0.35, errors: 0.08, helper: 0.9 });
