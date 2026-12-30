// The road across the map: where everything stands, who is in each fight, and what is open. It only knows names and places.
const times = (n, kind) => Array(n).fill(kind);
// Who is in each fight. of: a list in a place is any one of those, and null is three at random. hidden: who they are is only seen in the fight
export const HERDS = {
  each: { of: ['restless', 'wary', 'dominant'] },
  colony: { of: [...times(2, 'nimble'), ...times(4, 'territorial')] },
  throwers: { of: times(3, 'thrower') },
  mixed: { of: [['restless', 'wary', 'dominant'], ['nimble', 'territorial', 'cheeky'], ['finisher', 'scavenger', 'thrower']], hidden: true },
  stampede: { of: times(5, 'restless') },
  shelter: { of: ['wary', 'wary', 'finisher', 'scavenger'] },
  tricksters: { of: ['cheeky', 'cheeky', 'dominant', 'dominant'] },
  unknown: { of: null, hidden: true },
};

// Where everything is: `s` along the road, in steps, and `a` across it, from -1 to 1. from: the node a side road leaves from.
// A fight has the name of its herd. The harder ones and the boss have their place, and nobody in it yet
export const NODES = [
  { id: 'wild', type: 'wild', s: -0.35, a: 0 },
  { id: 'training', type: 'training', s: 1.25, a: -0.5 },
  { id: 'each', type: 'fight', s: 2.2, a: 0.35 },
  { id: 'colony', type: 'fight', s: 3.2, a: -0.3 },
  { id: 'throwers', type: 'fight', s: 4.2, a: 0.45 },
  { id: 'hard1', type: 'hard', s: 5.2, a: -0.3 },
  { id: 'mixed', type: 'fight', s: 6.2, a: 0.4 },
  { id: 'stampede', type: 'fight', s: 7.2, a: -0.35 },
  { id: 'hard2', type: 'hard', s: 8.2, a: 0.3 },
  { id: 'shelter', type: 'fight', s: 9.2, a: -0.35 },
  { id: 'tricksters', type: 'fight', s: 10.2, a: 0.4 },
  { id: 'boss', type: 'boss', s: 11.7, a: 0.05 },
  // the random fights: off the road
  { id: 'unknown', type: 'anomaly', s: 3.75, a: -1.8, from: 'colony' },
  // room for what isn't built
  { id: 'mode1', type: 'mode', s: 1.9, a: 1.15, from: 'training' },
  { id: 'mode2', type: 'mode', s: 6.75, a: -1.15, from: 'stampede' },
  { id: 'mode3', type: 'mode', s: 4.95, a: 1.2, from: 'throwers' },
];
export const ROAD = NODES.filter(n => !n.from);
export const FIGHTS = NODES.filter(n => n.type === 'fight');

// What each node is: 'locked', 'new' (open and never looked at), 'open', 'won', or 'soon' for what isn't made yet.
// free: free roam, where everything that is made is open. caught: how many kinds. trained: a training has been finished.
// won, seen: sets of node names. brings, squad: how many kinds the training and a fight take
export function states({ free, caught, trained, won, seen, brings, squad }) {
  const ready = free || (trained && caught >= squad), open = id => (free || seen.has(id) ? 'open' : 'new');
  return Object.fromEntries(NODES.map(({ id, type }) => {
    if (type === 'wild') return [id, 'open'];
    if (type === 'hard' || type === 'boss' || type === 'mode') return [id, 'soon'];
    if (type === 'training') return [id, trained ? 'won' : free || caught >= brings ? open(id) : 'locked'];
    if (type === 'anomaly') return [id, ready ? open(id) : 'locked'];
    if (won.has(id)) return [id, 'won'];
    // a win opens the next two, so one that is hard doesn't stop anybody
    const i = FIGHTS.findIndex(f => f.id === id), reached = free || i === 0 || [1, 2].some(k => won.has(FIGHTS[i - k]?.id));
    return [id, ready && reached ? open(id) : 'locked'];
  }));
}
