// Greedy. It walks about on the ground, never settles, and stares at whatever might get hurt next.
import { hump, mix } from '../core/math.js';
import { vulture } from './vulture.js';

// short, hurried steps, with its head going back and forth as a bird's does on foot
const steps = (p, a) => { p.step = Math.sin(a); p.y = Math.abs(Math.cos(a)) * 5; p.neck = 0.15 + Math.sin(a * 2) * 0.35; p.head = 0.3 - Math.sin(a * 2) * 0.12; p.pitch = 0.08; };

export const scavenger = {
  ...vulture,
  turn: 16,
  idle(p, t) { p.neck = 0.2 + Math.sin(t * 2.3) * 0.6; p.head = 0.35 + Math.sin(t * 5) * 0.14; p.pitch = 0.1; },
  float(a, s) {
    if (a.held) return;
    const k = 1 - Math.exp(-5 * s);
    a.ox = mix(a.ox, 0, k); a.oy = mix(a.oy, 0, k); a.z = mix(a.z, 0, k);
    if (!a.gait && !a.clip) a.face = a.threat > a.x ? 1 : -1;
  },
  every: [1300, 3000],
  fidgets: [
    { ms: 420, marks: [{ at: 0.1, sound: 'hiss', power: 0.3 }] },
    { ms: 500, marks: [{ at: 0.1, sound: 'step', power: 0.35 }, { at: 0.5, sound: 'step', power: 0.3 }] },
  ],
  gaits: {
    walk: { stride: 46, beats: [0.25, 0.75], step: { sound: 'step', power: 0.35 }, pose: steps },
    charge: { stride: 80, beats: [0.25, 0.75], step: { sound: 'step', power: 0.5 }, pose: (p, a) => { steps(p, a); p.spread = 0.62; p.flap = 0.35 + Math.sin(a) * 0.4; p.neck = 0.7; p.head = -0.1; p.pitch = 0.3; } },
  },
  pace: { ...vulture.pace, walk: n => 170 + n * 130 },
  clips: {
    ...vulture.clips,
    strike: { ms: 200, rate: 45, pose: (p, k) => { const v = hump(k); p.spread = 0.8; p.flap = 0.9; p.neck = 1.5 - 4.4 * v; p.head = 1.05 * v - 0.3; p.pitch = 0.75 * v - 0.15; p.jaw = 1 - v; p.x = 12 * v; } },
  },
};
