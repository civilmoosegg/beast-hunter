// What the player does in person: once a round, when it stops before beat 3 (TUNE.pause). It never gives a beast an order.
// Each tool says what it can be used on, and what it does. An act is plain data, like { type: 'scan', target: 'e0' }.
import { TUNE } from './tuning.js';
import { KINDS } from './kinds.js';

export const TOOLS = {
  // Says for certain what a wild beast is. It has to have a name first, so it is always a bet: being right wins bravery.
  scan: {
    aims: s => s.now.filter(u => u.side === 1 && s.names[u.key] && !s.known[u.key]).map(u => ({ hex: u.pos, act: { type: 'scan', target: u.key } })),
    use({ target }, R) {
      const { s } = R, { kind } = s.wild.find(w => w.key === target), right = s.names[target] === kind, gain = right ? R.gain(0, TUNE.prize) : 0;
      learn(s, target);
      R.log(null, 'scan', { side: 0, target, kind, right, gain });
    },
  },
};

// The player finds out what a wild beast is, and can't be wrong about it any more.
export function learn(s, key) { s.known[key] = true; s.names[key] = s.wild.find(w => w.key === key).kind; }

// Where a tool can be used right now, as [{ hex, act }]. `s` is a fight that has stopped, see opening() in round.js.
export const aims = (s, type) => TOOLS[type].aims(s);
// Whether it is any good now, or will be once somebody has a name.
export const usable = (s, type) => (type === 'scan' ? s.now.some(u => u.side === 1 && !s.known[u.key]) : aims(s, type).length > 0);

// What the player takes a wild beast for, or undefined. Their own beasts trust it, right or wrong. Nobody tells the wild ones anything.
export const taken = (s, u, f) => (u.side === 0 ? KINDS[s.names[f.key]] : undefined);
