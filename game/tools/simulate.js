// Plays many fights with random squads, using the game's own rules, and says how often a casual player wins.
//   node game/tools/simulate.js [fights] [herd]
// The herd is wild kinds separated by commas, `any` for a random battle each time, with whatever crosses the map in it, or a fight of the road, like hard1, on its own ground.
// K sets how many options the player weighs each round, seeing how each would end. TOOLS=6 lets it do something when the round stops, out of as many. V=1 prints how often each beast does each thing.
// TUNE='{"crash":5}' tries other numbers without editing them, see tune() in player.js.
import * as rules from '../src/rules/index.js';
import { HERDS } from '../src/core/road.js';
import { player, tune, pc, LONG } from './player.js';

const { TUNE, ROSTER, anyBattle, kindOf, newFight, playRound } = rules, N = +process.argv[2] || 600, HERD = process.argv[3] || 'restless,wary,dominant', K = +process.env.K || 6, TOOLS = +process.env.TOOLS || 0;
tune(rules, process.env.TUNE);
const { rand, draw, deal, choose, option, round } = player(rules, Date.now() | 0, K), road = HERDS[HERD], area = road?.area ?? 'meadow';
const battle = () => { if (HERD === 'any') return anyBattle(area, rand); if (road?.of) return { herd: draw(road.of.map(k => (Array.isArray(k) ? draw(k, 1)[0] : k)), road.of.length) }; const herd = HERD.split(','); return { herd: draw(herd, herd.length) }; };

const did = {}, beasts = {}, herds = {}, add = (o, k, won) => { (o[k] ??= [0, 0, 0])[0] += won; o[k][1]++; };
let won = 0, luck = 0, late = 0, rounds = 0;
for (let i = 0; i < N; i++) {
  const { herd: wild, hazard = {} } = battle(), squad = draw(ROSTER.map(b => b.id), TUNE.bring), shifts = deal(wild), s = newFight(wild, squad, { area, shifts, hazard }), r = newFight(wild, squad, { area, shifts, hazard });
  while (!s.over) {
    const mine = choose(s), events = round(s, mine, TOOLS);
    rounds++;
    for (const m of mine) (beasts[m.id] ??= [0, 0, 0])[2]++;
    for (const e of events) if (e.key) { const t = `${e.side ? 'wild' : 'yours'} ${e.side ? wild[+e.key[1]] : kindOf(e.key)}: ${e.type}${e.end ? '/' + e.end : ''}`; did[t] = (did[t] || 0) + 1; }
  }
  while (!r.over) playRound(r, option(r));
  const w = +(s.over === 'won'); won += w; late += s.round > LONG; luck += r.over === 'won';
  for (const id of squad) add(beasts, id, w);
  add(herds, [...wild].sort().join(' '), w);
}
console.log(`vs ${HERD}: ${pc(won, N)} won by a casual player, ${pc(luck, N)} by random choices. ${(rounds / N).toFixed(1)} rounds, ${pc(late, N)} took more than ${LONG}`);
console.log('wins with each beast in the squad, and how often it was on the map:\n  ' + Object.entries(beasts).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([id, [w, n, f]]) => `${kindOf(id)} ${pc(w, n)} (${pc(f, rounds)})`).join('  '));
if (HERD === 'any') console.log('wins against each herd:\n  ' + Object.entries(herds).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([h, [w, n]]) => `${h} ${pc(w, n)}`).join('\n  '));
if (process.env.V) console.log(Object.entries(did).sort().map(([k, v]) => k + ' ' + (v / rounds).toFixed(2)).join('\n'));
