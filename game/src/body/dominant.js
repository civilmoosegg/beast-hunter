// Owns the place. Slow and heavy.
import { hump, span, clamp } from '../core/math.js';
import { bison } from './bison.js';
import { walk, gallop } from './gaits.js';

const low = p => { p.head = 0.4; p.hy = 7; p.hx = 3; p.y = -4; p.f0 = -5; p.f1 = 7; p.f2 = -3; p.f3 = 5; };

export const dominant = {
  ...bison,
  turn: 6,
  idle(p, t, a) { low(p); const b = Math.sin(t * 1.55); p.br = b * 0.032; p.head += b * 0.05; p.tail = Math.sin(t * 0.9) * 0.18; p.lid = 0.28; p.eye = 0.6; p.y += b * 1.2; },
  pulse: { ms: 4050, marks: [{ sound: 'breath', power: 0.5, fx: 'steam', n: 2, puff: 0.2 }] },
  every: [3400, 6200],
  fidgets: [
    { ms: 1100, rate: 12, pose: (p, k) => { low(p); p.head = 0.4 - 0.3 * hump(k); p.sq = 1 + 0.02 * hump(k); }, marks: [{ at: 0.45, sound: 'snort', power: 0.45, fx: 'steam', n: 5 }] },
    { ms: 1300, rate: 12, pose: (p, k) => { low(p); p.f1 = 7 + 14 * Math.cos(k * 6.3) * hump(k); p.l1 = Math.max(0, Math.sin(k * 6.3)) * 12; p.head = 0.55; }, marks: [{ at: 0.62, sound: 'scrape', power: 0.45, fx: 'dust', n: 3, dx: 20 }] },
  ],
  gaits: {
    walk: { stride: 74, beats: [0, 0.5], step: { sound: 'stomp', power: 0.45, fx: 'dust', n: 1, shake: 0.05 }, pose: (p, a) => { low(p); walk(p, a); } },
    charge: { stride: 142, beats: [0, 0.2, 0.55], step: { sound: 'stomp', power: 0.85, fx: 'dust', n: 4, shake: 0.13 }, pose: (p, a) => { gallop(p, a, { reach: 36, lift: 17, bound: 9, pitch: 0.09 }); p.head += 0.72; p.hy = 6; p.tail = -0.3; } },
  },
  pace: { walk: n => 160 + n * 400, charge: n => 130 + n * 88 },
  by: 'in',
  clips: {
    ...bison.clips,
    // a long build-up you can see coming: scrape, scrape, snort, and the ground shakes
    windup: {
      ms: 1080, rate: 30,
      pose: (p, k) => { low(p); const a = hump(k / 0.32), b = hump((k - 0.32) / 0.32), c = span(k, 0.62, 1); const s = Math.sin(clamp(k / 0.64) * 4 * Math.PI) * (1 - c); p.f1 = 6 - 24 * s; p.l1 = Math.max(0, s) * 4 + Math.max(0, -s) * 13; p.head = 0.32 + 0.3 * s + 0.5 * c; p.pitch = 0.05 * (a + b) + 0.06 * c; p.y = -4 - 13 * c; p.x = 5 * s - 20 * c; p.sq = 1 - 0.07 * c; p.f0 = -5 - 10 * c; p.br = 0.05 * c; p.jaw = 0.25 * c; },
      marks: [{ at: 0.04, sound: 'grind', power: 0.45, fx: 'dust', n: 3, dx: 22 }, { at: 0.34, sound: 'grind', power: 0.6, fx: 'dust', n: 4, dx: 22, shake: 0.12 }, { at: 0.62, sound: 'snort', power: 1, fx: 'steam', n: 8 }, { at: 0.72, shake: 0.22 }, { at: 0.86, shake: 0.28 }],
    },
    // stops and stares
    miss: { ms: 760, rate: 9, pose: (p, k) => { low(p); p.head = 0.7 - 0.75 * span(k, 0.2, 0.7); p.eye = 1; p.x = -6 * (1 - k); }, marks: [{ at: 0, sound: 'scrape', power: 0.8, fx: 'dust', n: 8, puff: 0.9 }, { at: 0.3, turn: 'threat' }, { at: 0.65, sound: 'snort', power: 0.5, fx: 'steam', n: 3 }] },
    horn: {
      ms: 1150, rate: 24,
      pose: (p, k) => { low(p); const a = hump(k / 0.36), b = hump((k - 0.36) / 0.34), c = span(k, 0.74, 0.88); p.x = 13 * (a + b); p.head = 0.85 * (a + b) - 0.25 * c; p.pitch = 0.05 * (a + b); p.f0 -= 5 * (a + b); p.jaw = 0.5 * c * (1 - span(k, 0.92, 1)); },
      marks: [{ at: 0.1, sound: 'grind', power: 0.9, touch: true }, { at: 0.44, sound: 'grind', power: 1, touch: true }, { at: 0.76, sound: 'grunt', power: 0.9, fx: 'steam', n: 6, shake: 0.18 }],
    },
    recover: { ms: 520, rate: 10, pose: (p, k) => { low(p); p.br = 0.06 * hump(k); }, marks: [{ at: 0.3, sound: 'snort', power: 0.35, fx: 'steam', n: 3 }] },
  },
};
