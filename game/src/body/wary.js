// Always watching. Silence, broken by long bellows.
import { hump, span } from '../core/math.js';
import { bison } from './bison.js';
import { trot, gallop } from './gaits.js';

const tall = p => { p.head = -0.42; p.hy = -7; p.hx = -3; p.x = -4; p.y = 2; };
const flick = (k, n) => Math.sin(k * n) * hump(k);

export const wary = {
  ...bison,
  turn: 26,
  idle(p, t) { tall(p); p.br = Math.sin(t * 5) * 0.008; p.eye = 0.9; p.tail = -0.15; p.f1 = 5; },
  pulse: null,
  every: [900, 2300],
  fidgets: [
    { ms: 420, rate: 45, pose: (p, k) => { p.ear = 0.95 * flick(k, 22); } },
    { ms: 700, rate: 40, pose: (p, k) => { const v = hump(k); p.head = -0.42 - 0.16 * v; p.hy = -7 - 5 * v; p.ear = 0.8 * v; p.f1 = 5 + 4 * v; }, marks: [{ at: 0, turn: 'threat' }, { at: 0.1, sound: 'huff', power: 0.4, fx: 'steam', n: 1 }] },
    { ms: 900, rate: 30, pose: (p, k) => { p.eye = k < 0.5 ? -1 : 1; p.ear = 0.7 * flick(k, 30); }, marks: [{ at: 0.05, turn: 'ally' }, { at: 0.6, turn: 'threat' }] },
  ],
  gaits: {
    walk: { stride: 46, beats: [0, 0.5], step: { sound: 'step', power: 0.45 }, pose: (p, a) => { tall(p); trot(p, a, { reach: 9, lift: 13, bound: 4 }); p.ear = Math.sin(a) * 0.25; } },
    // bolting back to its partner
    charge: { stride: 104, beats: [0, 0.14, 0.5], step: { sound: 'hoof', power: 0.65, fx: 'dust', n: 2 }, pose: (p, a) => { gallop(p, a, { reach: 32, pitch: 0.14 }); p.head += 0.6; p.ear = -1; p.tail = 0.9; } },
  },
  pace: { walk: n => 150 + n * 190, charge: n => n * 84 },
  by: 'line',
  clips: {
    ...bison.clips,
    // plants its feet and takes it
    brace: { ms: 320, rate: 38, pose: (p, k) => { const v = span(k, 0, 0.35); p.y = -10 * v; p.head = -0.42 + 0.9 * v; p.f0 = -14 * v; p.f1 = 15 * v; p.f2 = -9 * v; p.f3 = 10 * v; p.ear = -0.4 * v; }, marks: [{ at: 0.15, sound: 'hoof', power: 0.7, fx: 'dust', n: 3 }, { at: 0.25, sound: 'huff', power: 0.4, fx: 'steam', n: 2 }] },
    // a startled jump back: the brace is gone
    shaken: {
      ms: 560, rate: 36,
      pose: (p, k) => { const j = hump(k / 0.5), d = span(k, 0.5, 0.95); tall(p); p.x = -4 - 24 * j; p.y = 20 * j - 10 * d; p.l0 = p.l2 = 15 * j; p.l1 = p.l3 = 24 * j; p.head = -0.42 - 0.35 * j + 0.76 * d; p.ear = 0.9 * j - 0.8 * d; p.pitch = -0.2 * j; },
      marks: [{ at: 0, sound: 'startle', power: 0.8 }, { at: 0.45, sound: 'hoof', power: 0.6, fx: 'dust', n: 4 }],
    },
    // looks over its shoulder once it stops
    glance: { ms: 340, rate: 34, pose: (p, k) => { tall(p); p.ear = 0.8 * hump(k); }, marks: [{ at: 0.05, turn: 'threat' }] },
    watch: { ms: 460, rate: 34, pose: (p, k) => { tall(p); p.head -= 0.14 * hump(k); p.hy = -7 - 5 * hump(k); p.ear = 0.9 * flick(k, 26); }, marks: [{ at: 0, turn: 'threat' }, { at: 0.15, sound: 'huff', power: 0.5, fx: 'steam', n: 1 }] },
    bellow: {
      ms: 1250, rate: 20,
      pose: (p, k) => { const v = span(k, 0, 0.22) * (1 - span(k, 0.85, 1)); p.head = 0.35 * hump(k / 0.2) - 0.95 * v; p.hy = -9 * v; p.jaw = v; p.br = 0.05 * v + Math.sin(k * 60) * 0.008 * v; p.f1 = 10 * v; p.f0 = -7 * v; p.ear = -0.5 * v; p.lid = 0.7 * v; },
      marks: [{ at: 0.12, sound: 'bellow', power: 1 }, { at: 0.2, fx: 'waves', n: 4 }, { at: 0.6, fx: 'waves', n: 2 }],
    },
    recover: { ms: 420, pose: (p, k) => { tall(p); p.ear = flick(k, 26); }, marks: [{ at: 0.2, sound: 'huff', power: 0.3 }] },
  },
};
