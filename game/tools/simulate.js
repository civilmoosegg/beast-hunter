// Plays many fights with random squads, using the game's own rules, and says how often a casual player wins.
//   node game/tools/simulate.js [fights] [herd]
// The herd is three wild kinds separated by commas, or `any` for a random one each time.
// K sets how many options the player weighs each round, seeing how each would end. V=1 prints how often each beast does each thing.
// TUNE='{"crash":5}' tries other numbers without editing them.
import { TUNE, KINDS, ROSTER, AREAS, kindOf, mapOf, newFight, playRound, resting, canPlace } from '../src/rules/index.js';

const N = +process.argv[2] || 600, HERD = process.argv[3] || 'restless,wary,dominant', K = +process.env.K || 6;
Object.assign(TUNE, JSON.parse(process.env.TUNE || '{}'));
const draw = (list, n) => { list = [...list]; return Array.from({ length: n }, () => list.splice(Math.floor(Math.random() * list.length), 1)[0]); };
const kinds = AREAS.plains.wild;
const herd = () => { if (HERD !== 'any') return draw(HERD.split(','), 3); let h; do h = Array.from({ length: 3 }, () => draw(kinds, 1)[0]); while (new Set(h).size === 1 || h.every(k => KINDS[k].supports)); return h; };

function option(s) {
  const hexes = draw([...Array(mapOf(s.area).cells).keys()].filter(p => canPlace(s, p)), TUNE.field);
  return draw(s.squad.filter(id => !resting(s, id)), TUNE.field).map((id, i) => ({ id, pos: hexes[i] }));
}
const life = (s, i) => s.pool[i] + TUNE.reset[i] * (TUNE.breaks[i] - s.breaks[i]);
const value = s => (s.over === 'won' ? 500 : s.over ? -500 : 0) + life(s, 0) - life(s, 1) + 10 * (s.breaks[1] - s.breaks[0]);
function choose(s, k) {
  let best, bv = -1e9;
  for (let i = 0; i < k; i++) { const o = option(s), c = structuredClone(s); playRound(c, o); if (value(c) > bv) { bv = value(c); best = o; } }
  return best;
}

const did = {}, beasts = {}, herds = {}, add = (o, k, won) => { (o[k] ??= [0, 0, 0])[0] += won; o[k][1]++; };
let won = 0, luck = 0, late = 0, rounds = 0;
for (let i = 0; i < N; i++) {
  const wild = herd(), squad = draw(ROSTER.map(b => b.id), TUNE.bring), s = newFight(wild, squad), r = newFight(wild, squad);
  while (!s.over) {
    const mine = choose(s, K), events = playRound(s, mine);
    rounds++;
    for (const m of mine) (beasts[m.id] ??= [0, 0, 0])[2]++;
    for (const e of events) if (e.key) { const t = `${e.side ? 'wild' : 'yours'} ${e.side ? wild[+e.key[1]] : kindOf(e.key)}: ${e.type}${e.end ? '/' + e.end : ''}`; did[t] = (did[t] || 0) + 1; }
  }
  while (!r.over) playRound(r, option(r));
  const w = +(s.over === 'won'); won += w; late += s.over === 'left'; luck += r.over === 'won';
  for (const id of squad) add(beasts, id, w);
  add(herds, [...wild].sort().join(' '), w);
}
const pc = (a, b) => (100 * a / b).toFixed(0) + '%';
console.log(`vs ${HERD}: ${pc(won, N)} won by a casual player, ${pc(luck, N)} by random choices. ${(rounds / N).toFixed(1)} rounds, ${pc(late, N)} ran out of them`);
console.log('wins with each beast in the squad, and how often it was on the map:\n  ' + Object.entries(beasts).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([id, [w, n, f]]) => `${kindOf(id)} ${pc(w, n)} (${pc(f, rounds)})`).join('  '));
if (HERD === 'any') console.log('wins against each herd:\n  ' + Object.entries(herds).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([h, [w, n]]) => `${h} ${pc(w, n)}`).join('\n  '));
if (process.env.V) console.log(Object.entries(did).sort().map(([k, v]) => k + ' ' + (v / rounds).toFixed(2)).join('\n'));
