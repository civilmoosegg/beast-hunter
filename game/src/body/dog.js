// Slippery. Pops up, looks around, and is gone. This is the nimble one, and any prairie dog with body language switched off.
import { hump, span } from '../core/math.js';

const scurry = (p, a) => { p.stand = 0.04; p.f0 = -Math.cos(a) * 12; p.f1 = Math.cos(a) * 12; p.l0 = Math.max(0, Math.sin(a)) * 8; p.l1 = Math.max(0, -Math.sin(a)) * 8; p.y = Math.abs(Math.sin(a)) * 4; p.pitch = Math.sin(a) * 0.07; p.tail = 0.5 + Math.sin(a * 2) * 0.3; };

export const dog = {
  turn: 30,
  idle(p, t) { p.stand = 1; p.sq = 1 + Math.sin(t * 6) * 0.012; p.head = Math.sin(t * 1.9) * 0.09; p.paws = 0.3 + Math.max(0, Math.sin(t * 13)) * 0.2 * (Math.sin(t * 0.8) > 0.3); p.tail = Math.sin(t * 9) * 0.18; },
  pulse: null, every: [900, 2600],
  fidgets: [
    { ms: 420, rate: 40, pose: (p, k) => { p.sq = 1 + 0.13 * hump(k); p.head = -0.3 * hump(k); }, marks: [{ at: 0.1, sound: 'chirp', power: 0.4 }] },
    { ms: 700, rate: 40, marks: [{ at: 0, turn: 'flip' }, { at: 0.55, turn: 'threat' }] },
    { ms: 500, rate: 34, pose: (p, k) => { p.stand = 1 - 0.9 * hump(k); p.head = 0.3 * hump(k); } },
  ],
  gaits: { walk: { stride: 50, beats: [0, 0.5], step: { sound: 'step', power: 0.28 }, pose: scurry }, charge: { stride: 56, beats: [0, 0.5], step: { sound: 'step', power: 0.35, fx: 'dust', n: 1 }, pose: scurry } },
  pace: { walk: n => 90 + n * 130, charge: n => n * 90 }, by: 'line',
  states: {
    dazed(p, t) { p.stand = 0.6; p.pitch = Math.sin(t * 6) * 0.12; p.lid = 1; }, brace(p, t) { p.stand = 0.25; p.y = -3; p.head = 0.25; p.sq = 0.92; },
    graze(p, t) { p.stand = 0.1; p.head = 0.3 + Math.sin(t * 9) * 0.05; p.sq = 0.97; p.tail = Math.sin(t * 2) * 0.15; },
    // nothing going on: upright, and looking around
    calm(p, t) { p.stand = 1; p.sq = 1 + Math.sin(t * 3) * 0.012; p.head = Math.sin(t * 0.9) * 0.12; p.paws = 0.25; p.tail = Math.sin(t * 2.2) * 0.12; },
    // flat on the ground, with its tail around it
    asleep(p, t) { p.stand = 0; p.y = -5; p.sq = 0.8 + Math.sin(t * 1.9) * 0.022; p.head = 0.5; p.lid = 1; p.tail = -0.5; p.f0 = 13; p.f1 = 19; },
    // taunted: down on all fours, stiff and shaking, until it gets to answer
    provoked(p, t) { p.stand = 0.12; p.pitch = 0.1; p.head = 0.2; p.x = Math.sin(t * 34) * 1.6; p.tail = 0.9; p.l0 = 7 * Math.max(0, Math.sin(t * 11)); },
  },
  clips: {
    windup: { ms: 150, pose: (p, k) => { p.stand = 0.2; p.x = -8 * k; p.sq = 0.9; } }, miss: { ms: 120 },
    strike: { ms: 130, rate: 45, pose: (p, k) => { p.stand = 0.2; p.head = -0.3 + 0.6 * hump(k); p.x = 10 * hump(k); p.sq = 1.05; } },
    hurt: { ms: 460, rate: 40, pose: (p, k) => { const v = 1 - k; p.pitch = -0.9 * v; p.y = 16 * hump(k); p.lid = v; p.stand = 0.6; p.sq = 1 - 0.15 * v; }, marks: [{ at: 0.02, sound: 'yelp', power: 0.7 }] },
    slip: { ms: 200, rate: 45, pose: p => { p.stand = 0.05; p.pitch = 0.5; }, marks: [{ at: 0, sound: 'chirp', power: 0.5 }] },
    pop: { ms: 300, rate: 40, pose: (p, k) => { p.stand = 1; p.sq = 1 + 0.2 * hump(k * 1.4); p.head = -0.2; }, marks: [{ at: 0.4, sound: 'chirp', power: 0.45 }] },
    chatter: { ms: 520, rate: 40, pose: (p, k) => { p.y = 9 * hump(k); p.head = -0.3 * hump(k); }, marks: [{ at: 0.2, sound: 'chirp', power: 0.5 }] },
    // The jump-yip of real prairie dogs: head back, paws up, and off the ground. It is also what a wild one does until the player is certain
    // of it, whether it mocks somebody or works itself up. One movement and one sound for all of them, so it says nothing
    yip: {
      ms: 720, rate: 38,
      pose: (p, k) => { const dip = hump(span(k, 0, 0.24)), up = hump(span(k, 0.2, 0.62)), v = span(k, 0.16, 0.3) * (1 - span(k, 0.6, 0.85)); p.stand = 1; p.x = p.l0 = p.l1 = 0; p.sq = 1.07 - 0.2 * dip + 0.2 * up; p.y = 21 * up; p.pitch = -0.34 * v; p.head = -0.62 * v; p.paws = 1.5 * v; p.tail = 0.9 * v; },
      marks: [{ at: 0, turn: 'threat' }, { at: 0.24, sound: 'yip', power: 0.8, fx: 'waves', n: 2 }, { at: 0.62, sound: 'step', power: 0.7, fx: 'dust', n: 3 }],
    },
    provoked: { ms: 420, rate: 40, pose: (p, k) => { p.stand = 1 - 0.88 * span(k, 0.4, 0.7); p.y = 11 * hump(span(k, 0, 0.5)); p.head = -0.3 * hump(k); p.tail = 0.9; }, marks: [{ at: 0.05, sound: 'yelp', power: 0.5 }, { at: 0.5, sound: 'step', power: 0.6, fx: 'dust', n: 3 }] },
    taunt: { ms: 700, rate: 40, pose: (p, k) => { p.y = 12 * hump(k * 2 % 1); p.paws = 1.2 * hump(k); }, marks: [{ at: 0.1, sound: 'jeer', power: 0.8, fx: 'waves', n: 2 }] },
    stagger: { ms: 1100, pose: (p, k) => { p.stand = 0.7; p.pitch = Math.sin(k * 15) * 0.22 * (1 - k); p.lid = 1; p.head = 0.4; } },
    dazed: { ms: 420 },
    brace: { ms: 220, marks: [{ at: 0, sound: 'step', power: 0.4 }] },
    // its side won: two hops, turning around in each
    happy: {
      ms: 900, rate: 40,
      pose: (p, k) => { const up = hump(k * 2 % 1); p.stand = 1; p.x = p.l0 = p.l1 = 0; p.y = 23 * up; p.sq = 0.95 + 0.17 * up; p.pitch = 0; p.head = -0.3 * up; p.paws = 1.4 * up; p.tail = Math.sin(k * 50) * 0.9; p.lid = 0; },
      marks: [{ at: 0.04, sound: 'chirp', power: 0.5 }, { at: 0.2, turn: 'flip' }, { at: 0.5, sound: 'chirp', power: 0.5, fx: 'dust', n: 2 }, { at: 0.7, turn: 'flip' }, { at: 0.98, sound: 'step', power: 0.5, fx: 'dust', n: 2 }],
    },
    // things went wrong: it shrinks, and looks at the ground
    sad: {
      ms: 2400, rate: 9,
      pose: (p, k) => { const v = span(k, 0, 0.25) * (1 - span(k, 0.85, 1)); p.stand = 1 - 0.5 * v; p.x = p.l0 = p.l1 = 0; p.y = 0; p.sq = 1 - 0.09 * v; p.pitch = 0.08 * v; p.head = 0.55 * v + 0.05 * Math.sin(k * 16) * v; p.paws = 0; p.tail = -0.7 * v; p.lid = 0.6 * v; },
      marks: [{ at: 0.3, sound: 'yelp', power: 0.25 }],
    },
    recover: { ms: 420, pose: (p, k) => { p.y = 8 * hump(k); p.sq = 1 + 0.08 * hump(k); }, marks: [{ at: 0.2, sound: 'chirp', power: 0.35 }] },
    arrive: { ms: 260, rate: 40, pose: (p, k) => { p.sq = 1 - 0.16 * hump(k); }, marks: [{ at: 0, sound: 'place', power: 0.5, fx: 'dust', n: 3 }] },
  },
};
