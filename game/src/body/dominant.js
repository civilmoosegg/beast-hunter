// Owns the place. Slow and heavy.
import { hump, span, clamp } from '../core/math.js';
import { bison } from './bison.js';
import { walk, gallop } from './gaits.js';

const low = p => { p.head = 0.4; p.hy = 7; p.hx = 3; p.y = -4; p.f0 = -5; p.f1 = 7; p.f2 = -3; p.f3 = 5; };

// enraged: it can't stand still any more. It shivers, glares and paws, until it gets to play again
const seethe = (p, t) => { const paw = Math.max(0, Math.sin(t * 7)) * (t % 3.2 < 1.8 ? 1 : 0); p.x += Math.sin(t * 43) * 1.3; p.y += 3; p.head = 0.24 + Math.sin(t * 3.1) * 0.07; p.hx = 6; p.lid = 0; p.eye = 1; p.ear = -0.8; p.tail = 0.85 + Math.sin(t * 6) * 0.15; p.f1 = 9 - 21 * paw; p.l1 = 9 * paw; };

export const dominant = {
  ...bison,
  turn: 6,
  idle(p, t, a) { low(p); const b = Math.sin(t * (1.55 + a.worked)); p.br = b * (0.032 + a.worked * 0.014); p.head += b * 0.05 + a.worked * 0.05; p.tail = Math.sin(t * 0.9) * 0.18; p.lid = 0.28; p.eye = 0.6; p.y += b * 1.2; if (a.raging) seethe(p, t); },
  pulse: { ms: 4050, marks: [{ sound: 'breath', power: 0.5, fx: 'steam', n: 2, puff: 0.2 }] },
  every: [3400, 6200],
  fidgets: [
    { ms: 1100, rate: 12, pose: (p, k) => { low(p); p.head = 0.4 - 0.3 * hump(k); p.sq = 1 + 0.02 * hump(k); }, marks: [{ at: 0.45, sound: 'snort', power: 0.45, fx: 'steam', n: 5 }] },
    { ms: 1300, rate: 12, pose: (p, k) => { low(p); p.f1 = 7 + 14 * Math.cos(k * 6.3) * hump(k); p.l1 = Math.max(0, Math.sin(k * 6.3)) * 12; p.head = 0.55; }, marks: [{ at: 0.62, sound: 'scrape', power: 0.45, fx: 'dust', n: 3, dx: 20 }] },
  ],
  gaits: {
    walk: { stride: 74, beats: [0, 0.5], step: { sound: 'stomp', power: 0.45, fx: 'dust', n: 1, shake: 0.05 }, pose: (p, a) => { low(p); walk(p, a); } },
    charge: bison.gaits.charge,
  },
  pace: { walk: n => 160 + n * 400, charge: bison.pace.charge },
  by: 'in',
  clips: {
    ...bison.clips,
    // up again, and on its way before it is quite over it: it shakes its head and blows
    shrug: { ms: 420, rate: 40, pose: (p, k) => { const v = hump(k); p.head = 0.15 + Math.sin(k * 24) * 0.32 * v; p.ear = Math.sin(k * 30) * 0.8 * v; p.hx = Math.sin(k * 24) * 5 * v; }, marks: [{ at: 0.05, sound: 'snort', power: 0.9, fx: 'steam', n: 6 }] },
    // works itself up away from the boulder: scrape, scrape, snort, and the ground shakes
    windup: {
      ms: 1080, rate: 30,
      pose: (p, k) => { low(p); const a = hump(k / 0.32), b = hump((k - 0.32) / 0.32), c = span(k, 0.62, 1); const s = Math.sin(clamp(k / 0.64) * 4 * Math.PI) * (1 - c); p.f1 = 6 - 24 * s; p.l1 = Math.max(0, s) * 4 + Math.max(0, -s) * 13; p.head = 0.32 + 0.3 * s + 0.5 * c; p.pitch = 0.05 * (a + b) + 0.06 * c; p.y = -4 - 13 * c; p.x = 5 * s - 20 * c; p.sq = 1 - 0.07 * c; p.f0 = -5 - 10 * c; p.br = 0.05 * c; p.jaw = 0.25 * c; },
      marks: [{ at: 0.04, sound: 'grind', power: 0.45, fx: 'dust', n: 3, dx: 22 }, { at: 0.34, sound: 'grind', power: 0.6, fx: 'dust', n: 4, dx: 22, shake: 0.12 }, { at: 0.62, sound: 'snort', power: 1, fx: 'steam', n: 8 }, { at: 0.72, shake: 0.22 }, { at: 0.86, shake: 0.28 }],
    },
    // rears up and comes down with everything it has
    smash: {
      ms: 980, rate: 30, hit: 0.52,
      pose: (p, k) => { low(p); const up = span(k, 0.04, 0.36) * (1 - span(k, 0.42, 0.52)), down = span(k, 0.44, 0.53) * (1 - span(k, 0.72, 1)); p.pitch = -0.46 * up + 0.12 * down; p.y = -4 + 15 * up - 12 * down; p.x = -12 * up + 16 * down; p.l1 = 30 * up; p.l3 = 24 * up; p.f1 = 7 + 12 * up; p.f3 = 5 + 8 * up; p.head = 0.4 - 0.75 * up + 0.55 * down; p.sq = 1 - 0.1 * down; p.jaw = 0.5 * up; p.lid = 0; },
      marks: [{ at: 0.06, sound: 'grunt', power: 0.8, fx: 'steam', n: 5 }, { at: 0.51, sound: 'stomp', power: 1, fx: 'dust', n: 8, dx: 30, shake: 0.3 }],
    },
    horn: {
      ms: 1150, rate: 24,
      pose: (p, k) => { low(p); const a = hump(k / 0.36), b = hump((k - 0.36) / 0.34), c = span(k, 0.74, 0.88); p.x = 13 * (a + b); p.head = 0.85 * (a + b) - 0.25 * c; p.pitch = 0.05 * (a + b); p.f0 -= 5 * (a + b); p.jaw = 0.5 * c * (1 - span(k, 0.92, 1)); },
      marks: [{ at: 0.1, sound: 'grind', power: 0.9, touch: true }, { at: 0.44, sound: 'grind', power: 1, touch: true }, { at: 0.76, sound: 'grunt', power: 0.9, fx: 'steam', n: 6, shake: 0.18 }],
    },
    // bellows at nobody but itself: head up and torn open, and it comes down stamping, twice
    enrage: {
      ms: 1300, rate: 28,
      pose: (p, k) => { low(p); const up = span(k, 0.04, 0.2) * (1 - span(k, 0.5, 0.6)), a = hump((k - 0.5) / 0.22), b = hump((k - 0.72) / 0.22); p.head = 0.4 - 1.25 * up; p.hy = 7 - 14 * up; p.jaw = up; p.lid = 0; p.eye = 1; p.ear = -0.8; p.x = 3 + Math.sin(k * 90) * 2.2 * (1 - span(k, 0.85, 1)); p.y = -4 + 5 * up; p.br = 0.06 * up; p.l1 = 26 * a; p.l0 = 26 * b; p.pitch = -0.09 * (a + b); p.tail = 0.9; },
      marks: [{ at: 0.08, sound: 'rage', power: 1 }, { at: 0.14, fx: 'waves', n: 3 }, { at: 0.24, shake: 0.18 }, { at: 0.68, sound: 'stomp', power: 0.8, fx: 'dust', n: 6, dx: 24, shake: 0.2 }, { at: 0.9, sound: 'stomp', power: 0.9, fx: 'dust', n: 7, dx: 24, shake: 0.24 }, { at: 0.94, fx: 'steam', n: 7 }],
    },
    recover: { ms: 520, rate: 10, pose: (p, k) => { low(p); p.br = 0.06 * hump(k); }, marks: [{ at: 0.3, sound: 'snort', power: 0.35, fx: 'steam', n: 3 }] },
  },
};
