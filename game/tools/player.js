// The simulated player behind every measurement, so all of them mean the same thing by "a casual player":
// each round it thinks of K random squads and places, sees how each would end, and takes the best. It names a wild beast
// once that has done something only its kind does. When the round stops it thinks of `tools` things to do the same way, or does nothing.
import { rng } from '../tests/helpers.js';

// Other numbers to try, as text: '{"crash":5}' for tuning.js, and '{"stats":{"restless":{"charge":5}}}' for what one animal does by default.
export function tune({ TUNE, STATS }, text) {
  const { stats = {}, ...rest } = JSON.parse(text || '{}'), set = (o, k, v, where) => { if (!(k in o)) throw new Error(`There is no ${k} in ${where}`); o[k] = v; };
  for (const k in rest) set(TUNE, k, rest[k], 'tuning.js');
  for (const kind in stats) for (const k in stats[kind]) set(STATS[kind], k, stats[kind][k], `the ${kind} line of stats.js`);
}

// What gives each kind away. A charge does too, unless somebody provoked it. A bellow doesn't: the wary and the dominant ones look the same in it.
const SIGNS = { run: 'restless', watch: 'wary', back: 'wary', horn: 'dominant', strike: 'dominant', charge: 'restless', counter: 'restless' };
// Nor does one on the first beat, once all of them charge then.
function spotted(events, all) {
  const names = {}, taunted = new Set();
  for (const e of events) { if (e.type === 'taunt') taunted.add(e.target); if (e.key?.[0] === 'e' && SIGNS[e.type] && !(e.type === 'charge' && (taunted.has(e.key) || all && !e.beat))) names[e.key] ??= SIGNS[e.type]; }
  return names;
}

// rules: everything rules/index.js exports, from this version of the game or an older one. The first tools had no acts()
export function player({ TUNE, KINDS, AREAS, mapOf, canPlace, strolls, strew = () => {}, unsuspecting = s => s, learned, resting, playRound, opening, aims, acts = (s, type) => aims(s, type).map(a => a.act), TOOLS, deals, breaksIn = () => TUNE.breaks }, seed, K = 6) {
  const rand = rng(seed);
  // how each kind of a herd differs in one fight. It has chance of its own, so the rest of the fight is the same with it or without it
  const luck = rng(seed + 5000), any = l => l[Math.floor(luck() * l.length)], deal = herd => (deals ? any(deals(herd)) : {});
  const draw = (list, n) => { list = [...list]; return Array.from({ length: n }, () => list.splice(Math.floor(rand() * list.length), 1)[0]); };
  const free = s => [...Array(mapOf(s.area).cells).keys()].filter(p => canPlace(s, p));
  const option = s => { const at = draw(free(s), TUNE.field); return draw(s.squad.filter(id => !resting(s, id)), TUNE.field).map((id, i) => ({ id, pos: at[i] })); };
  // bravery a side has left before it loses, counting the breaks to come
  const life = (s, i) => (s.safe?.[i] || s.pool[i]) + TUNE.reset[i] * (breaksIn(s.area)[i] - s.breaks[i]);
  const value = s => (s.over === 'won' ? 500 : s.over ? -500 : 0) + life(s, 0) - life(s, 1) + 10 * (s.breaks[1] - s.breaks[0]);
  const best = (s, options) => { let top, tv = -Infinity; for (const o of options) { const c = structuredClone(s); playRound(c, o); const v = value(c); if (v > tv) { tv = v; top = o; } } return top; };
  // The herd has wandered before each round, in the versions where it does, and brambles wait at the edge.
  function graze(s, steps = 6) {
    const home = Object.fromEntries(s.wild.map(w => [w.key, w.pos]));
    for (let i = 0; strolls && i < steps; i++) { const all = strolls(s, [], home); if (all.length) { const [{ key, to }] = draw(all, 1); s.wild.find(w => w.key === key).pos = to; } }
    strew(s, luck);
  }
  // Nobody knows which brambles are going to take root, so it doesn't think of that either
  const choose = (s, k = K) => (graze(s), k ? best(unsuspecting(s), Array.from({ length: k }, () => option(s))) : option(s));
  // Plays a round, names included. Versions from before the round stopped have neither names nor tools.
  function round(s, mine, tools = 0) {
    if (!opening) return playRound(s, mine);
    const first = opening(s, mine), turn = {}, all = learned?.(s).includes('stampede');
    if (first.s.now) {
      turn.names = first.s.names = { ...spotted(first.events, all), ...s.names };
      if (tools) {
        const after = act => { const c = structuredClone(unsuspecting(s)); playRound(c, mine, { ...turn, act }); return value(c); }, // it investigates whoever it has a name for, and says that name
          things = Object.keys(TOOLS).flatMap(t => acts(first.s, t)).filter(a => a.type !== 'scan' || (a.as ?? turn.names[a.target]) === turn.names[a.target] && turn.names[a.target]);
        let tv = after();
        for (const act of draw(things, Math.min(tools, things.length))) { const v = after(act); if (v > tv) { tv = v; turn.act = act; } }
      }
    }
    const events = playRound(s, mine, turn);
    s.names = { ...spotted(events, all), ...s.names };
    return events;
  }
  return { rand, draw, deal, free, option, life, value, best, choose, round };
}

// Every herd that could be made in an area. share: how much it counts in the averages, 0 for one that isn't fair. often: how often a random
// battle sends it. In versions from before random battles could be unfair, both are the same, and in the first ones every herd was fair.
export function herdsOf({ KINDS, AREAS, fairHerd = () => true, canCome = fairHerd }, area = 'plains') {
  const wild = AREAS[area].wild, count = new Map(); let all = 0, every = 0;
  for (const a of wild) for (const b of wild) for (const c of wild) {
    const h = [a, b, c].sort((x, y) => wild.indexOf(x) - wild.indexOf(y));
    if (new Set(h).size === 1 || h.every(k => KINDS[k].supports)) continue;
    count.set(h.join(), (count.get(h.join()) || 0) + 1); all += fairHerd(h, area); every += canCome(h, area);
  }
  return [...count].map(([h, n]) => [h.split(','), n]).map(([herd, n]) => ({ herd, share: fairHerd(herd, area) ? n / all : 0, often: canCome(herd, area) ? n / every : 0 }));
}
// A fight with more rounds than this starts to drag, long before it runs out of them. It was the limit once.
export const LONG = 8;
export const combos = (list, n) => (n === 0 ? [[]] : list.flatMap((x, i) => combos(list.slice(i + 1), n - 1).map(c => [x, ...c])));
export const pc = (a, b = 1) => (b ? Math.round(100 * a / b) + '%' : '-');
