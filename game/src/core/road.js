// The road across the map: where everything stands, who is in each fight, and what is open. It only knows names and places.
const times = (n, kind) => Array(n).fill(kind);
// Who is in each fight. area: its ground and goal, in rules/areas.js. of: a list in a place is any one of those, and null is a random battle, anyBattle() in rules/herds.js. hidden: who they are is only seen in the fight
export const HERDS = {
  each: { of: ['restless', 'wary', 'dominant'], area: 'pasture' },
  colony: { of: ['nimble', ...times(5, 'territorial')], area: 'colony' },
  throwers: { of: times(3, 'thrower'), area: 'throwers' },
  mixed: { of: [['restless', 'wary', 'dominant'], ['nimble', 'territorial', 'cheeky'], ['finisher', 'scavenger', 'thrower'], ['restless', 'dominant']], area: 'crossing', hidden: true },
  // nobody fights there: see docs/stampede.md. runs: it is a stampede, and not a fight
  rush: { of: times(5, 'restless'), area: 'range', runs: true },
  shelter: { of: ['wary', 'wary', 'finisher', 'scavenger'], area: 'rocks' },
  // the first hard one: brambles roll over it, and all of its herd can deal with them
  hard1: { of: [...times(3, 'nimble'), 'wary', 'wary'], area: 'briar' },
  tricksters: { of: ['cheeky', 'cheeky', 'nimble', 'nimble', 'dominant', 'dominant'], area: 'hills' },
  unknown: { of: null, area: 'meadow', hidden: true },
};

// Where everything is: `s` along the road, in steps, and `a` across it, from -1 to 1. from: the node a side road leaves from.
// A fight has the name of its herd. The second hard one and the boss have their place, and nobody in it yet
export const NODES = [
  { id: 'wild', type: 'wild', s: -0.35, a: 0 },
  { id: 'training', type: 'training', s: 1.25, a: -0.5 },
  { id: 'each', type: 'fight', s: 2.2, a: 0.35 },
  { id: 'colony', type: 'fight', s: 3.2, a: -0.3 },
  { id: 'throwers', type: 'fight', s: 4.2, a: 0.45 },
  { id: 'hard1', type: 'hard', s: 5.2, a: -0.3 },
  { id: 'rush', type: 'fight', s: 6.2, a: 0.4 },
  { id: 'mixed', type: 'fight', s: 7.2, a: -0.35 },
  { id: 'hard2', type: 'hard', s: 8.2, a: 0.3 },
  { id: 'shelter', type: 'fight', s: 9.2, a: -0.35 },
  { id: 'tricksters', type: 'fight', s: 10.2, a: 0.4 },
  { id: 'boss', type: 'boss', s: 11.7, a: 0.05 },
  // the random fights: off the road
  { id: 'unknown', type: 'anomaly', s: 3.75, a: -1.8, from: 'colony' },
  // the other modes: off the road, each with a land of its own
  { id: 'dummy', type: 'dummy', s: 1.55, a: 1.8, from: 'training' },
  { id: 'race', type: 'race', s: 5.55, a: 1.9, from: 'rush' },
];
export const ROAD = NODES.filter(n => !n.from);
export const FIGHTS = NODES.filter(n => n.type === 'fight');
// The hard ones that are made. Nobody needs them to go on along the road, but the boss will ask for every hard one won
export const HARD = NODES.filter(n => n.type === 'hard' && HERDS[n.id]);

// What each node is: 'locked', 'new' (open and never looked at), 'open', 'won', or 'soon' for what isn't made yet.
// free: free roam, where everything that is made is open. caught: how many kinds. trained: a training has been finished.
// bison: every kind of bison has been caught, which is what the race takes. won, seen: sets of node names. brings, squad: how many kinds the training and a fight take
export function states({ free, caught, bison = false, trained, won, seen, brings, squad }) {
  const ready = free || (trained && caught >= squad), open = id => (free || seen.has(id) ? 'open' : 'new');
  return Object.fromEntries(NODES.map(({ id, type, s }) => {
    if (type === 'wild') return [id, 'open'];
    // the second hard one and the boss aren't made yet
    if (type === 'boss' || type === 'hard' && !HERDS[id]) return [id, 'soon'];
    // never 'won': there is always another medal to go for, with another bison or a harder rival
    if (type === 'race') return [id, won.has(id) ? 'open' : free || bison ? open(id) : 'locked'];
    if (type === 'training') return [id, trained ? 'won' : free || caught >= brings ? open(id) : 'locked'];
    // a match is never the same twice, so it is never 'won' either
    if (type === 'anomaly' || type === 'dummy') return [id, ready ? open(id) : 'locked'];
    if (won.has(id)) return [id, 'won'];
    // a win opens the next two, so one that is hard doesn't stop anybody. A hard one opens with the fight that comes after it, and opens nothing
    const i = type === 'hard' ? FIGHTS.findIndex(f => f.s > s) : FIGHTS.findIndex(f => f.id === id), reached = free || i === 0 || [1, 2].some(k => won.has(FIGHTS[i - k]?.id));
    return [id, ready && reached ? open(id) : 'locked'];
  }));
}
