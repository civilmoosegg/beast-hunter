// Bold. It never stands still, and when it has something to say it turns its back on whoever could hurt it.
import { hump, span } from '../core/math.js';
import { dog } from './dog.js';

// rump up, tail going
const wiggle = (p, k, v) => { p.stand = 1 - 0.72 * v; p.pitch = 0.3 * v; p.tail = Math.sin(k * 62) * 1.15 * v + 0.5 * v; p.x = Math.sin(k * 62) * 3.5 * v; p.head = -0.3 * v; };

export const cheeky = {
  ...dog,
  turn: 24,
  // hops from one foot to the other
  idle(p, t) { const a = t * 8.5; p.stand = 1; p.l0 = Math.max(0, Math.sin(a)) * 7; p.l1 = Math.max(0, -Math.sin(a)) * 7; p.y = Math.abs(Math.sin(a)) * 3.5; p.pitch = Math.sin(a) * 0.07; p.head = Math.sin(t * 2.7) * 0.2; p.paws = 0.5; p.tail = 0.5 + Math.sin(t * 13) * 0.45; },
  every: [1100, 2600],
  fidgets: [
    { ms: 620, rate: 44, pose: (p, k) => wiggle(p, k, hump(k)), marks: [{ at: 0, turn: 'flip' }, { at: 0.3, sound: 'jeer', power: 0.25 }, { at: 0.8, turn: 'threat' }] },
    { ms: 420, rate: 40, pose: (p, k) => { p.y = 12 * hump(k); p.paws = 1.2 * hump(k); }, marks: [{ at: 0, turn: 'threat' }, { at: 0.1, sound: 'chirp', power: 0.4 }, { at: 0.95, sound: 'step', power: 0.4 }] },
  ],
  clips: {
    ...dog.clips,
    // shows its back, shakes it, then spins around and jumps
    taunt: {
      ms: 900, rate: 44,
      pose: (p, k) => { const up = hump(span(k, 0.6, 0.95)); wiggle(p, k, span(k, 0, 0.1) * (1 - span(k, 0.5, 0.58))); p.y = 19 * up; p.paws = 1.6 * up; if (up) { p.head = -0.35 * up; p.sq = 1 + 0.12 * up; } },
      marks: [{ at: 0, turn: 'flip' }, { at: 0.06, sound: 'jeer', power: 0.8 }, { at: 0.55, turn: 'flip' }, { at: 0.62, sound: 'jeer', power: 1, fx: 'waves', n: 2 }, { at: 0.95, sound: 'step', power: 0.6, fx: 'dust', n: 3 }],
    },
  },
};
