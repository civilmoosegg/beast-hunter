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
    // its brace was broken: small, trembling, ears flat
    shaken(p, t) { p.y = -10; p.x = Math.sin(t * 38) * 1.4; p.head = 0.34; p.ear = -0.8; p.lid = 0.35; p.f0 = 6; p.f1 = -5; p.tail = -0.6; },
    // taunted: head low, glaring, and it paws until it charges
    provoked(p, t) { const paw = Math.max(0, Math.sin(t * 9)); p.head = 0.5; p.ear = -0.6; p.y = -3; p.pitch = 0.03; p.f1 = 10 - 22 * paw; p.l1 = 9 * paw; p.tail = 0.8; p.br = Math.sin(t * 9) * 0.018; },
    // in the wild area: eating, the same whatever it is, so it says nothing
    graze(p, t) { p.head = 0.64 + Math.sin(t * 5) * 0.035; p.y = -2; p.f1 = 7; p.f2 = -5; p.tail = Math.sin(t * 1.7) * 0.3; p.ear = Math.sin(t * 2.3) * 0.12; p.br = Math.sin(t * 2) * 0.01; },
    // nothing going on: it stands there, and looks around
    calm(p, t) { p.br = Math.sin(t * 2) * 0.012; p.head = 0.1 + Math.sin(t * 0.7) * 0.09; p.ear = Math.max(0, Math.sin(t * 1.3) - 0.8) * 1.6; p.tail = Math.sin(t * 1.1) * 0.25; },
    // lying down, with its legs under it
    asleep(p, t) { p.y = -34; p.head = 0.42; p.hy = 7; p.lid = 1; p.ear = -0.35; p.tail = -0.3; p.br = Math.sin(t * 1.5) * 0.028; p.f0 = 16; p.f1 = 24; p.f2 = -4; p.f3 = 4; },
    brace(p, t) { p.y = -8; p.head = 0.42; p.f0 = -12; p.f1 = 13; p.f2 = -7; p.f3 = 8; p.br = Math.sin(t * 3) * 0.01; p.ear = 0.3; },
  },

  clips: {
    windup: { ms: 330, pose: (p, k) => { p.x = Math.sin(k * 26) * 5 * (1 - k); }, marks: [{ at: 0.1, sound: 'scrape', power: 0.4 }] },
    miss: { ms: 160 },
    strike: { ms: 240, pose: (p, k) => { p.head = 0.7 - 1.1 * span(k, 0, 0.5); p.x = 12 * (1 - k); p.pitch = -0.06 * hump(k); } },
    hurt: { ms: 420, rate: 40, pose: (p, k) => { const v = 1 - span(k, 0.1, 1); p.pitch = -0.2 * v; p.x = -12 * v; p.sq = 1 - 0.16 * v; p.head = -0.5 * v; p.lid = v; p.ear = -0.7 * v; p.f1 = 10 * v; p.f0 = -8 * v; } },
    slip: { ms: 260, rate: 36, pose: (p, k) => { const v = hump(k); p.pitch = -0.12 * v; p.head = -0.35 * v; p.sq = 1 + 0.06 * v; p.l0 = p.l1 = p.l2 = p.l3 = 12 * v; p.y = 9 * v; } },
    stagger: { ms: 1100, pose: (p, k) => { const v = 1 - span(k, 0.7, 1); p.pitch = Math.sin(k * 13) * 0.09 * v; p.x = Math.sin(k * 13 + 1) * 9 * v; p.head = 0.7 * v; p.y = -12 * v; p.lid = v; p.f0 = -13 * v; p.f1 = 15 * v; p.jaw = 0.4 * v; }, marks: [{ at: 0.1, fx: 'dust', n: 5, power: 0.6 }] },
    dazed: { ms: 420 },
    // rears up and comes down. `hit` is the moment it lands
    smash: { ms: 480, hit: 0.5, pose: (p, k) => { p.head = k < 0.5 ? -0.4 * k * 2 : 0.6 * (1 - k) * 2; p.x = 10 * hump(k); } },
    brace: { ms: 260, marks: [{ at: 0.2, sound: 'hoof', power: 0.6, fx: 'dust', n: 2 }] },
    watch: { ms: 240 },
    provoked: { ms: 460, rate: 34, pose: (p, k) => { const up = hump(span(k, 0, 0.55)), v = span(k, 0.45, 0.7); p.head = -0.4 * up + 0.5 * v; p.pitch = -0.07 * up; p.l0 = 14 * up; p.ear = -0.6; p.tail = 0.8; }, marks: [{ at: 0.05, sound: 'snort', power: 0.8, fx: 'steam', n: 5 }, { at: 0.5, sound: 'stomp', power: 0.6, fx: 'dust', n: 4 }] },
    horn: { ms: 480, pose: (p, k) => { p.x = Math.sin(k * 30) * 5 * (1 - k); }, marks: [{ at: 0.3, sound: 'grind', power: 0.5 }] },
    bellow: { ms: 520, pose: (p, k) => { p.head = -0.2 * hump(k); }, marks: [{ at: 0.1, sound: 'bellow', power: 0.6 }, { at: 0.1, fx: 'ring' }] },
    // what a wild one does until the player is certain of it, whether it encourages its side or is enraged. One movement and one sound for all of them, so it says nothing
    cry: {
      ms: 1250, rate: 20,
      pose: (p, k) => { const v = span(k, 0, 0.22) * (1 - span(k, 0.85, 1)); p.head = 0.35 * hump(k / 0.2) - 0.95 * v; p.hy = -9 * v; p.jaw = v; p.br = 0.05 * v + Math.sin(k * 60) * 0.008 * v; p.f1 = 10 * v; p.f0 = -7 * v; p.ear = -0.5 * v; p.lid = 0.7 * v; },
      marks: [{ at: 0.12, sound: 'bellow', power: 1 }, { at: 0.2, fx: 'waves', n: 4 }, { at: 0.6, fx: 'waves', n: 2 }],
    },
    enrage: { ms: 700, pose: (p, k) => { p.head = -0.2 * hump(k); p.x = Math.sin(k * 30) * 3 * (1 - k); }, marks: [{ at: 0.1, sound: 'rage', power: 0.6 }, { at: 0.1, fx: 'ring' }] },
    // both hind legs out at what is behind it: a bramble in the race, whoever hurt it in a fight, or whoever the stampede can't run over. `hit` is the moment they reach
    kick: {
      ms: 430, rate: 48, hit: 0.4,
      pose: (p, k) => { const v = hump(span(k, 0, 0.8)); p.pitch = 0.32 * v; p.y = 12 * v; p.head = 0.25 - 0.4 * v; p.f0 = -38 * v; p.f2 = -44 * v; p.l0 = 34 * v; p.l2 = 38 * v; p.f1 = 8 * v; p.f3 = 12 * v; p.tail = 1; p.ear = -0.7; },
      marks: [{ at: 0.05, sound: 'snort', power: 0.7 }, { at: 0.7, sound: 'hoof', power: 0.9, fx: 'dust', n: 6 }],
    },
    // its side won: it rears, and then bucks. The same for the three of them
    happy: {
      ms: 1000, rate: 34,
      pose: (p, k) => { const a = hump(span(k, 0, 0.46)), b = hump(span(k, 0.46, 0.92)); p.x = 0; p.y = 22 * a + 30 * b; p.pitch = -0.27 * a + 0.32 * b; p.head = -0.5 * a + 0.15 * b; p.hx = p.hy = 0; p.l1 = p.l3 = 24 * a; p.f1 = p.f3 = 12 * a; p.l0 = p.l2 = 26 * b; p.f0 = p.f2 = -26 * b; p.tail = 1; p.ear = 0.5; p.lid = 0; p.jaw = 0.5 * a; },
      marks: [{ at: 0.04, sound: 'snort', power: 0.5 }, { at: 0.46, sound: 'hoof', power: 0.6, fx: 'dust', n: 3 }, { at: 0.92, sound: 'hoof', power: 0.7, fx: 'dust', n: 4 }],
    },
    // things went wrong: its head sinks, and it sighs
    sad: {
      ms: 2400, rate: 9,
      pose: (p, k) => { const v = span(k, 0, 0.25) * (1 - span(k, 0.85, 1)), sigh = hump(span(k, 0.3, 0.6)); p.x = -3 * v; p.y = -7 * v; p.pitch = 0.03 * v; p.head = 0.72 * v + 0.05 * Math.sin(k * 16) * v; p.hx = 0; p.hy = 7 * v; p.ear = -0.9 * v; p.lid = 0.6 * v; p.tail = -0.7 * v; p.br = 0.05 * sigh; p.l0 = p.l1 = p.l2 = p.l3 = 0; },
      marks: [{ at: 0.42, sound: 'breath', power: 0.6, fx: 'steam', n: 3 }],
    },
    recover: { ms: 420, pose: (p, k) => { p.sq = 1 + 0.05 * hump(k); p.head = -0.18 * hump(k); } },
    arrive: { ms: 260, rate: 40, pose: (p, k) => { p.sq = 1 - 0.14 * hump(k); }, marks: [{ at: 0, sound: 'place', fx: 'dust', n: 6, power: 0.4 }] },
  },
};
