// Never still. Fast, even rhythm.
import { hump, span } from '../core/math.js';
import { bison } from './bison.js';
import { gallop } from './gaits.js';

const stamp = (p, t, i, at) => { p['l' + i] = Math.max(0, Math.sin(t * 9 + at)) * 8; };
const paw = (p, k) => { const v = hump(k); p.y = -4 * v; p.head = 0.32 * v; p.f1 = 16 * Math.cos(k * 12) * v; p.l1 = Math.max(0, Math.sin(k * 12)) * 13; };

export const restless = {
  ...bison,
  turn: 24,
  idle(p, t) {
    p.x = Math.sin(t * 4.5) * 4; p.pitch = Math.sin(t * 4.5) * 0.022; p.head = 0.14 + Math.sin(t * 4.5 + 1) * 0.12;
    p.tail = Math.sin(t * 8) * 0.55; p.ear = Math.sin(t * 6) * 0.2; p.br = Math.sin(t * 7) * 0.015; p.eye = Math.sin(t * 3);
    stamp(p, t, 0, 0); stamp(p, t, 3, 0.4); stamp(p, t, 1, Math.PI); stamp(p, t, 2, Math.PI + 0.4);
  },
  pulse: { ms: 350, marks: [{ sound: 'hoof', power: 0.2 }] },
  every: [500, 1300],
  fidgets: [
    { ms: 520, pose: paw, marks: [{ at: 0.2, sound: 'scrape', power: 0.3, fx: 'dust', n: 2, puff: 0.4, dx: 20 }, { at: 0.65, sound: 'scrape', power: 0.25, fx: 'dust', n: 1, dx: 20 }] },
    { ms: 620, pose: (p, k) => { p.y = 3 * hump(k); }, marks: [{ at: 0.05, turn: 'flip', sound: 'hoof', power: 0.35 }, { at: 0.3, sound: 'hoof', power: 0.3, fx: 'dust', n: 1 }, { at: 0.8, turn: 'threat', sound: 'hoof', power: 0.35 }] },
    { ms: 420, pose: (p, k) => { p.head = -0.45 * hump(k * 2 % 1); p.tail = 1; }, marks: [{ at: 0.2, sound: 'snort', power: 0.2, fx: 'steam', n: 1 }] },
  ],
  gaits: {
    walk: { stride: 128, beats: [0, 0.14, 0.45], step: { sound: 'hoof', power: 0.55, fx: 'dust', n: 2 }, pose: (p, a) => { gallop(p, a); p.head += 0.16; p.tail = -0.7; } },
    charge: { stride: 132, beats: [0, 0.12, 0.42, 0.54], step: { sound: 'hoof', power: 0.75, fx: 'dust', n: 3 }, pose: (p, a) => { gallop(p, a, { reach: 40, lift: 22, bound: 15, pitch: 0.15 }); p.head += 0.5; p.tail = -1; p.ear = -0.6; } },
  },
  pace: { walk: n => 80 + n * 105, charge: n => n * 74 },
  by: 'line',
  clips: {
    ...bison.clips,
    // while it runs: both hind legs out at what is behind it
    kick: {
      ms: 430, rate: 48,
      pose: (p, k) => { const v = hump(span(k, 0, 0.8)); p.pitch = 0.32 * v; p.y = 12 * v; p.head = 0.25 - 0.4 * v; p.f0 = -38 * v; p.f2 = -44 * v; p.l0 = 34 * v; p.l2 = 38 * v; p.f1 = 8 * v; p.f3 = 12 * v; p.tail = 1; p.ear = -0.7; },
      marks: [{ at: 0.05, sound: 'snort', power: 0.7 }, { at: 0.7, sound: 'hoof', power: 0.9, fx: 'dust', n: 6 }],
    },
    // barely any warning: one scrape and it's gone
    windup: { ms: 210, rate: 40, pose: (p, k) => { p.f1 = 20 - 46 * k; p.l1 = 10 * hump(k); p.y = -9 * k; p.head = 0.45 * k; p.x = -12 * k; p.pitch = 0.05 * k; p.tail = k; }, marks: [{ at: 0, sound: 'scrape', power: 0.6 }, { at: 0.3, fx: 'dust', n: 4, power: 0.6, dx: 20 }] },
    miss: { ms: 280, pose: (p, k) => { p.x = -10 * hump(k); p.head = 0.3; stamp(p, k * 2, 1, 0); }, marks: [{ at: 0, fx: 'dust', n: 6, power: 0.8, sound: 'scrape' }, { at: 0.35, turn: 'flip', sound: 'hoof', power: 0.6 }] },
    recover: { ms: 380, pose: (p, k) => { p.head = -0.4 * hump(k); p.l1 = 14 * hump(k); }, marks: [{ at: 0.6, sound: 'hoof', power: 0.4 }] },
  },
};
