// Stubborn. It stands tall and still over its burrow and stares, where the nimble one twitches and looks for a way out.
import { hump, span } from '../core/math.js';
import { dog } from './dog.js';

export const territorial = {
  ...dog,
  turn: 18,
  // worked up, it stands taller and trembles
  idle(p, t, a) { p.stand = 1; p.sq = 1.07 + a.worked * 0.03 + Math.sin(t * 2.4) * 0.018 + Math.sin(t * 40) * 0.006 * a.worked; p.head = -0.1 + Math.sin(t * 0.9) * 0.05; p.paws = -0.25; p.pitch = 0.04; p.tail = 0.35 + Math.max(0, Math.sin(t * 16)) * 0.5 * (Math.sin(t * 0.7) > 0.2); },
  every: [1500, 3400],
  fidgets: [
    // stamps, and stares at whoever is closest
    { ms: 520, rate: 40, pose: (p, k) => { const v = hump(k * 2 % 1); p.l1 = 9 * v; p.pitch = 0.12; p.head = 0.12; }, marks: [{ at: 0, turn: 'threat' }, { at: 0.48, sound: 'step', power: 0.6, fx: 'dust', n: 1 }, { at: 0.96, sound: 'step', power: 0.6, fx: 'dust', n: 1 }] },
    { ms: 460, rate: 34, pose: (p, k) => { p.pitch = 0.2 * hump(k); p.head = 0.2 * hump(k); p.sq = 1.07 + 0.06 * hump(k); }, marks: [{ at: 0, turn: 'threat' }, { at: 0.2, sound: 'yip', power: 0.25 }] },
  ],
  clips: {
    ...dog.clips,
    // the jump-yip of real prairie dogs: head back, paws up, and off the ground
    chatter: {
      ms: 720, rate: 38,
      pose: (p, k) => { const dip = hump(span(k, 0, 0.24)), up = hump(span(k, 0.2, 0.62)), v = span(k, 0.16, 0.3) * (1 - span(k, 0.6, 0.85)); p.stand = 1; p.sq = 1.07 - 0.2 * dip + 0.2 * up; p.y = 21 * up; p.pitch = -0.34 * v; p.head = -0.62 * v; p.paws = 1.5 * v; p.tail = 0.9 * v; },
      marks: [{ at: 0, turn: 'threat' }, { at: 0.24, sound: 'yip', power: 0.8, fx: 'waves', n: 2 }, { at: 0.62, sound: 'step', power: 0.7, fx: 'dust', n: 3 }],
    },
    pop: { ms: 300, rate: 40, pose: (p, k) => { p.stand = 1; p.sq = 1.07 + 0.2 * hump(k * 1.4); p.pitch = 0.1; }, marks: [{ at: 0.35, sound: 'yip', power: 0.5 }] },
  },
};
