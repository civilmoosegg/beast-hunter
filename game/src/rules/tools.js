// What the player does in person: once a round, when it stops before beat 3 (TUNE.pause). It never gives a beast an order.
// Each tool says what it can be used on, and what it does. An act is plain data, like { type: 'scan', target: 'e0' }.
// A tool with two steps is asked twice: { type: 'pull' } for whom, and { type: 'pull', target: 'r' } for where to. The second step of
// investigating isn't a place but what the player says it is, see says().
import { TUNE } from './tuning.js';
import { KINDS } from './kinds.js';
import { mayBe } from './herds.js';
import { groundOf } from './map.js';
import { unread, read } from './shifts.js';

export const TOOLS = {
  // Says for certain what a wild beast is. The player says it first, so it is always a bet: being right wins bravery. `as` is what they say.
  // Used on one that is already certain, it just shows how it differs from its default values. Nothing to guess, and nothing to win.
  scan: {
    steps: 2,
    aims: s => s.now.filter(u => u.side === 1 && (!s.known[u.key] || unread(s, u.key))).map(u => (s.known[u.key] ? { hex: u.pos, act: { target: u.key, read: true } } : on(u))),
    says: (s, key) => mayBe(s.area, s.wild.find(w => w.key === key).kind),
    use({ target, as }, R) {
      const { s } = R, { kind } = s.wild.find(w => w.key === target);
      if (s.known[target]) return R.log(null, 'scan', { side: 0, target, kind, shift: read(s, target) });
      const right = as === kind, gain = right ? R.gain(0, TUNE.prize) : 0;
      learn(s, target);
      R.log(null, 'scan', { side: 0, target, as, kind, right, gain });
    },
  },
  // A wild beast is out for the rest of the round. From then on it moves and charges one hex less.
  taze: {
    once: true,
    aims: s => s.now.filter(u => u.side === 1).map(u => on(u)),
    use({ target }, R) {
      const u = R.get(target);
      u.out = u.dazed = true; stretch(R.s, target, -1);
      R.log(null, 'taze', { side: 0, target });
      if (u.air) R.settle(u);
    },
  },
  // Pulls one of yours back or pushes it forward. From then on it moves and charges one hex more.
  pull: {
    once: true, steps: 2,
    aims(s, { target }) {
      const { next, solid } = groundOf(s), below = p => solid(p) || s.now.some(u => !u.air && u.pos === p);
      if (!target) return s.now.filter(u => u.side === 0 && TOOLS.pull.aims(s, { target: u.key }).length).map(u => on(u));
      const u = s.now.find(x => x.key === target), out = [];
      for (const d of [0, 3]) for (let p = next[u.pos][d], n = 0; p >= 0 && n < TUNE.pull && (u.air || !below(p)); p = next[p][d], n++) if (!s.now.some(x => x.pos === p)) out.push({ hex: p, act: { target, to: p } });
      return out;
    },
    use({ target, to }, R) {
      const u = R.get(target), from = u.pos;
      u.pos = to; stretch(R.s, target, 1);
      R.log(null, 'pull', { side: 0, target, from, to });
    },
  },
  // Lifts a tree or the boulder and leaves it somewhere else. target: which one, in s.solids
  haul: {
    once: true, steps: 2,
    aims(s, { target }) {
      const { dist, cells, solid } = groundOf(s);
      if (target === undefined) return s.solids.map((hex, i) => ({ hex, act: { target: i } }));
      return [...Array(cells).keys()].filter(p => dist(p, s.solids[target]) <= TUNE.haul && !solid(p) && !s.now.some(u => !u.air && u.pos === p)).map(p => ({ hex: p, act: { target, to: p } }));
    },
    use({ target, to }, R) { const from = R.s.solids[target]; R.haul(target, to); R.log(null, 'haul', { side: 0, target, from, to, on: target ? 'tree' : 'boulder' }); },
  },
};
const on = u => ({ hex: u.pos, act: { target: u.key } });
const stretch = (s, key, n) => { s.span[key] = (s.span[key] || 0) + n; };

// The player finds out what a wild beast is, and can't be wrong about it any more.
export function learn(s, key) { s.known[key] = true; s.names[key] = s.wild.find(w => w.key === key).kind; }

// Where a tool can be used right now, as [{ hex, act }]. `s` is a fight that has stopped, see opening() in round.js.
// act: what has been decided so far, at least { type }
export const aims = (s, act) => (s.used[act.type] ? [] : TOOLS[act.type].aims(s, act).map(a => ({ hex: a.hex, act: { ...act, ...a.act } })));
// whether there is nothing left to decide about an act
export const whole = act => !TOOLS[act.type].steps || [act.to, act.as, act.read].some(x => x !== undefined);
// What can be said about whoever it is used on, as whole acts: one for each kind it could be. Only for investigating one that isn't
// certain yet, once it has been chosen.
export const says = (s, act) => (TOOLS[act.type].says && act.target !== undefined ? TOOLS[act.type].says(s, act.target).map(as => ({ ...act, as })) : []);
// Everything a tool could do right now.
export const acts = (s, type) => aims(s, { type }).flatMap(a => (whole(a.act) ? [a.act] : TOOLS[type].says ? says(s, a.act) : aims(s, a.act).map(b => b.act)));
export const usable = (s, type) => aims(s, { type }).length > 0;

// A round where the player uses nothing, because they choose not to or nothing is left (then it doesn't stop): they cheer their own on.
export const idle = s => !Object.keys(TOOLS).some(t => usable(s, t));
export function cheer(R) { const gain = R.gain(0, TUNE.cheer); if (gain) R.log(null, 'cheer', { side: 0, gain }); }

export function use(act, R) { if (TOOLS[act.type].once) R.s.used[act.type] = true; TOOLS[act.type].use(act, R); }

// What the player takes a wild beast for, or undefined. Their own beasts trust it, right or wrong. Nobody tells the wild ones anything.
export const taken = (s, u, f) => (u.side === 0 ? KINDS[s.names[f.key]] : undefined);
