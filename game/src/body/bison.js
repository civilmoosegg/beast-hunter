// What any bison can do. On its own this is the bison with body language switched off: it moves the way
// prototype 3 did, the same for all three, so it gives nothing away. Each personality replaces parts of it.
//
// A clip is one movement: how long it takes, the pose as k goes from 0 to 1, and marks (sound, effect, shake
// or turn) at moments of it. A pose only sets numbers from the rig's `rest`.
import { hump, span } from '../core/math.js';
import { trot } from './gaits.js';

const step = { sound: 'hoof', power: 0.4 };

export const bison = {
  turn: 16,                          // how quickly it turns around
  idle(p, t) { p.br = Math.sin(t * 2.4) * 0.012; p.head = 0.05; },
  pulse: null, fidgets: [], every: [1000, 2000],

  gaits: {
    walk: { stride: 70, beats: [0, 0.5], step, pose: (p, a) => trot(p, a) },
    charge: { stride: 100, beats: [0, 0.5], step: { ...step, power: 0.6, fx: 'dust', n: 1 }, pose: (p, a) => { trot(p, a, { reach: 22, lift: 13, bound: 5 }); p.head = 0.25; } },
  },
  pace: { walk: () => 520, charge: n => n * 95 },   // milliseconds for n hexes
  by: 'both',                        // how a charge gains speed: 'line', 'in', 'both'

  states: {
    dazed(p, t) { p.pitch = Math.sin(t * 5) * 0.05; p.x = Math.sin(t * 5) * 5; p.head = 0.45 + Math.sin(t * 5 + 1) * 0.16; p.lid = 0.55; p.y = -5; p.f0 = -8; p.f1 = 10; },
    brace(p, t) { p.y = -8; p.head = 0.42; p.f0 = -12; p.f1 = 13; p.f2 = -7; p.f3 = 8; p.br = Math.sin(t * 3) * 0.01; p.ear = 0.3; },
    ready(p, t) { p.y = -4; p.x = -4; p.head = 0.2 + Math.sin(t * 6) * 0.03; p.f1 = 6; p.l1 = Math.max(0, Math.sin(t * 6)) * 6; p.ear = -0.3; },
  },

  clips: {
    windup: { ms: 330, pose: (p, k) => { p.x = Math.sin(k * 26) * 5 * (1 - k); }, marks: [{ at: 0.1, sound: 'scrape', power: 0.4 }] },
    miss: { ms: 160 },
    strike: { ms: 240, pose: (p, k) => { p.head = 0.7 - 1.1 * span(k, 0, 0.5); p.x = 12 * (1 - k); p.pitch = -0.06 * hump(k); } },
    kick: { ms: 360, rate: 40, pose: (p, k) => { const v = hump(k); p.pitch = 0.3 * v; p.y = 6 * v; p.f0 = -34 * v; p.l0 = 30 * v; p.f2 = -30 * v; p.l2 = 34 * v; p.head = -0.3 * v; } },
    hurt: { ms: 420, rate: 40, pose: (p, k) => { const v = 1 - span(k, 0.1, 1); p.pitch = -0.2 * v; p.x = -12 * v; p.sq = 1 - 0.16 * v; p.head = -0.5 * v; p.lid = v; p.ear = -0.7 * v; p.f1 = 10 * v; p.f0 = -8 * v; } },
    slip: { ms: 260, rate: 36, pose: (p, k) => { const v = hump(k); p.pitch = -0.12 * v; p.head = -0.35 * v; p.sq = 1 + 0.06 * v; p.l0 = p.l1 = p.l2 = p.l3 = 12 * v; p.y = 9 * v; } },
    stagger: { ms: 1100, pose: (p, k) => { const v = 1 - span(k, 0.7, 1); p.pitch = Math.sin(k * 13) * 0.09 * v; p.x = Math.sin(k * 13 + 1) * 9 * v; p.head = 0.7 * v; p.y = -12 * v; p.lid = v; p.f0 = -13 * v; p.f1 = 15 * v; p.jaw = 0.4 * v; }, marks: [{ at: 0.1, fx: 'dust', n: 5, power: 0.6 }] },
    dazed: { ms: 420 },
    taunt: { ms: 760, pose: (p, k) => { const a = hump(k / 0.4), b = hump((k - 0.4) / 0.4); p.f1 = 12 * (a + b); p.l1 = 22 * (a + b); p.head = -0.35 * a + 0.5 * span(k, 0.5, 0.8); p.y = 3 * a; p.jaw = 0.5 * b; }, marks: [{ at: 0.38, sound: 'hoof', power: 0.9, fx: 'dust', n: 3, dx: 24 }, { at: 0.5, sound: 'snort', power: 0.7, fx: 'steam' }, { at: 0.78, sound: 'hoof', power: 1, fx: 'ring', shake: 0.12 }] },
    brace: { ms: 260, marks: [{ at: 0.2, sound: 'hoof', power: 0.6, fx: 'dust', n: 2 }] },
    watch: { ms: 240 },
    horn: { ms: 480, pose: (p, k) => { p.x = Math.sin(k * 30) * 5 * (1 - k); }, marks: [{ at: 0.3, sound: 'grind', power: 0.5 }] },
    bellow: { ms: 520, pose: (p, k) => { p.head = -0.2 * hump(k); }, marks: [{ at: 0.1, sound: 'bellow', power: 0.6 }, { at: 0.1, fx: 'ring' }] },
    recover: { ms: 420, pose: (p, k) => { p.sq = 1 + 0.05 * hump(k); p.head = -0.18 * hump(k); } },
    arrive: { ms: 260, rate: 40, pose: (p, k) => { p.sq = 1 - 0.14 * hump(k); }, marks: [{ at: 0, sound: 'place', fx: 'dust', n: 6, power: 0.4 }] },
  },
};
