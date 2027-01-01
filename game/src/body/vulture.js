// What any vulture can do. On its own this is the vulture with body language switched off.
import { hump, span, mix } from '../core/math.js';

const beat = (p, a) => { p.spread = 1; p.legs = 0.15; p.flap = 0.1 + Math.sin(a) * 0.8; p.y = -Math.sin(a) * 5; };

// Circling, on top of wherever it is on the map: tighter as the round goes on, and between two heights.
// It is at the low one when the other side has little bravery left.
export const circling = (high, low) => (a, s) => {
  const wide = a.air && !a.clip?.dive ? mix(26, 11, a.tight) : 0, speed = mix(1.5, 3.1, a.tight);
  a.turnAt = (a.turnAt || 0) + s * speed;
  const k = 1 - Math.exp(-4 * s);
  a.ox = mix(a.ox, Math.cos(a.turnAt) * wide, k); a.oy = mix(a.oy, Math.sin(a.turnAt) * wide * 0.45, k);
  if (wide && !a.gait && !a.clip) a.face = Math.sin(a.turnAt) > 0 ? -1 : 1;
  if (!a.held) a.z = mix(a.z, a.air ? mix(high, low, Math.min(1, a.missing * 1.4)) - a.tight * 6 : 0, 1 - Math.exp(-5 * s));
};

export const vulture = {
  turn: 9,
  idle(p, t, a) {
    if (!a.air) { p.neck = Math.sin(t * 1.4) * 0.5; p.head = Math.sin(t * 2.1) * 0.12; p.pitch = -0.08; return; }
    const lazy = Math.max(0, Math.sin(t * 0.9 + 1) - 0.72) * 3.5;    // glides, with a few beats now and then
    beat(p, t * 11 * (lazy ? 1 : 0)); if (!lazy) p.flap = 0.42 + Math.sin(t * 1.7) * 0.05;
    p.pitch = 0.05; p.head = 0.35; p.neck = 0.3;
  },
  float: circling(74, 74),
  pulse: null, every: [3000, 6500],
  fidgets: [{ ms: 500, marks: [{ at: 0.1, sound: 'flap', power: 0.3 }] }],
  gaits: { walk: { stride: 78, beats: [0.25], step: { sound: 'flap', power: 0.45 }, pose: (p, a) => { beat(p, a); p.pitch = 0.12; p.head = 0.2; } }, charge: { stride: 200, beats: [], step: {}, pose: p => { p.spread = 0.75; p.flap = 0.85; p.legs = 0.5; p.pitch = 0.62; p.head = -0.3; } } },
  bolts: 'walk',      // on the ground it can only flap away
  pace: { walk: n => 180 + n * 200, charge: n => Math.max(300, n * 90) }, by: 'in',
  states: {
    dazed(p, t) { p.pitch = Math.sin(t * 5) * 0.1; p.head = 0.5; p.lid = 1; }, brace(p) { p.neck = -0.5; },
    graze(p, t, a) { if (a.air) return vulture.idle(p, t, a); p.pitch = 0.2; p.neck = 0.2 + Math.sin(t * 1.3) * 0.25; p.head = 0.45 + Math.sin(t * 6) * 0.06; },
    calm(p, t, a) { if (a.air) return vulture.idle(p, t, a); p.neck = 0.1 + Math.sin(t * 0.8) * 0.35; p.head = Math.sin(t * 1.1) * 0.14; p.pitch = -0.08; },
    // low, with its head sunk between its shoulders
    asleep(p, t, a) { if (a.air) return vulture.idle(p, t, a); p.y = -15; p.legs = 0.4; p.neck = -1.5; p.head = 0.62; p.pitch = -0.05; p.lid = 1; p.sq = 1 + Math.sin(t * 1.6) * 0.025; },
    // it has done its part, and now it keeps small: down, wings around it, looking over its shoulder
    shaken(p, t) { p.y = -13; p.legs = 0.45; p.neck = -1.2; p.head = 0.5 + Math.max(0, Math.sin(t * 2.3)) * -0.5; p.pitch = 0.12; p.spread = 0.16 + Math.sin(t * 9) * 0.02; p.flap = -0.2; p.x = Math.sin(t * 34) * 1.1; p.sq = 0.94; },
    // taunted: neck out, wings half open, until it gets to answer
    provoked(p, t) { p.neck = -0.7; p.head = 0.3; p.pitch = 0.12; p.spread = 0.35 + Math.sin(t * 12) * 0.08; p.flap = 0.5; p.jaw = 0.5; },
  },
  clips: {
    windup: { ms: 460, rate: 20, pose: (p, k) => { p.spread = 1; p.legs = 0.4; p.flap = 0.9 * span(k, 0, 0.6); p.pitch = -0.3 * hump(k) + 0.4 * span(k, 0.6, 1); p.jaw = hump(k); p.y = 8 * span(k, 0, 0.6); }, marks: [{ at: 0.05, sound: 'cry', power: 0.9, fx: 'waves', n: 2 }] },
    strike: { ms: 260, rate: 34, pose: (p, k) => { p.spread = 1; p.flap = 0.9 - k; p.legs = 1; p.pitch = -0.2; }, marks: [{ at: 0.1, sound: 'flap', power: 0.7 }] },
    miss: { ms: 300, pose: (p, k) => { p.spread = 1 - k; p.flap = 0.7 - k; p.legs = 1; }, marks: [{ at: 0, sound: 'flap', power: 0.6, fx: 'dust', n: 4 }] },
    grounded: { ms: 420, pose: (p, k) => { p.y = 9 * hump(k * 2 % 1); p.neck = 0.8 * hump(k); p.head = -0.2; }, marks: [{ at: 0.5, sound: 'step', power: 0.4 }] },
    hurt: { ms: 440, rate: 40, pose: (p, k) => { const v = 1 - k; p.pitch = -0.4 * v; p.spread = v; p.flap = 0.9 * v; p.head = -0.5 * v; p.x = -12 * v; }, marks: [{ at: 0, sound: 'cry', power: 0.4 }] },
    slip: { ms: 260, pose: (p, k) => { p.spread = 1; p.flap = Math.cos(k * 9); p.y = 16 * hump(k); }, marks: [{ at: 0, sound: 'flap', power: 0.7 }] },
    stagger: { ms: 1100, pose: (p, k, a) => { p.pitch = Math.sin(k * 14) * 0.2; p.spread = a.air ? 1 : 0.5 * hump(k * 3 % 1); p.flap = Math.sin(k * 30); p.head = 0.5; p.lid = 1; } },
    provoked: { ms: 440, rate: 34, pose: (p, k) => { p.spread = 0.5 * hump(k); p.flap = 0.8 * hump(k); p.neck = -0.7 * k; p.jaw = hump(k); p.y = 8 * hump(k); }, marks: [{ at: 0.05, sound: 'cry', power: 0.5 }, { at: 0.5, sound: 'flap', power: 0.6, fx: 'dust', n: 3 }] },
    // off the ground with something in its claws, letting go of it, and back on the ground. `hit` is when it lets go
    rise: { ms: 700, pose: (p, k) => { p.spread = span(k, 0.1, 0.35); p.flap = 0.1 + Math.cos(k * 14) * 0.8; p.sq = 1 - 0.12 * hump(k * 2 % 1) * (k < 0.4); }, marks: [{ at: 0.3, sound: 'flap', power: 0.8, fx: 'dust', n: 4 }, { at: 0.7, sound: 'flap', power: 0.7 }] },
    toss: { ms: 520, hit: 0.5, pose: (p, k) => { p.spread = 1; p.flap = 0.8 - k; p.pitch = -0.2 * hump(k); p.legs = 0.8; }, marks: [{ at: 0.4, sound: 'whoosh', power: 0.5 }] },
    settle: { ms: 480, rate: 32, pose: (p, k) => { p.spread = 1 - span(k, 0.75, 1); p.flap = 0.35 + Math.cos(k * 21) * 0.55; p.pitch = -0.3 * hump(k); p.legs = 0.5 + 0.5 * k; }, marks: [{ at: 0.05, sound: 'flap', power: 0.6 }, { at: 0.45, sound: 'flap', power: 0.6 }, { at: 0.88, sound: 'step', power: 0.6, fx: 'dust', n: 4 }] },
    // its side won: wings wide open and neck up, hopping on the ground or bobbing in the air
    happy: {
      ms: 1100, rate: 30,
      pose: (p, k, a) => { const v = span(k, 0, 0.12) * (1 - span(k, 0.88, 1)), up = hump(k * 2 % 1); p.x = 0; p.spread = a.air ? 1 : v; p.flap = 0.25 + Math.cos(k * 32) * 0.7; p.legs = a.air ? 0.5 : 1; p.y = (a.air ? 24 : 17) * up; p.pitch = -0.22 * v; p.neck = 0.9 * v; p.head = -0.35 * v; p.jaw = 0.8 * hump(k * 2 % 1); p.lid = 0; },
      marks: [{ at: 0.05, sound: 'cry', power: 0.45 }, { at: 0.1, sound: 'flap', power: 0.5 }, { at: 0.5, sound: 'flap', power: 0.5 }],
    },
    // things went wrong: its head hangs, and so do its wings
    sad: {
      ms: 2400, rate: 9,
      pose: (p, k, a) => { const v = span(k, 0, 0.25) * (1 - span(k, 0.85, 1)); p.x = 0; p.neck = -1.5 * v; p.head = 0.35 + 0.4 * v + 0.05 * Math.sin(k * 16) * v; p.lid = 0.6 * v; p.pitch = 0.1 * v; if (a.air) { beat(p, k * 30); p.legs = 1; p.y -= 12 * v; } else { p.y = -9 * v; p.legs = 1 - 0.5 * v; p.spread = 0.22 * v; p.flap = -0.3; } },
      marks: [{ at: 0.35, sound: 'flap', power: 0.3 }],
    },
    dazed: { ms: 420 },
    brace: { ms: 200 }, recover: { ms: 420, pose: (p, k, a) => { if (a.air) beat(p, k * 13); else p.sq = 1 + 0.07 * hump(k); }, marks: [{ at: 0.2, sound: 'flap', power: 0.4 }] },
    arrive: { ms: 300, pose: (p, k) => beat(p, k * 13), marks: [{ at: 0, sound: 'flap', power: 0.7 }] },
  },
};
