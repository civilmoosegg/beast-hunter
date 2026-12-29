// Greedy. It hovers just off the ground, never settles, and stares at whatever might get hurt next.
import { hump, mix } from '../core/math.js';
import { vulture } from './vulture.js';

const LOW = 25;

export const scavenger = {
  ...vulture,
  turn: 16,
  // short, hurried beats: it is too low to glide
  idle(p, t, a) {
    if (!a.air) return vulture.idle(p, t, a);
    p.spread = 0.86; p.legs = 0.75; p.flap = 0.25 + Math.sin(t * 15) * 0.55; p.y = -Math.sin(t * 15) * 3;
    p.pitch = -0.12; p.neck = 0.2 + Math.sin(t * 2.3) * 0.5; p.head = 0.5 + Math.sin(t * 5) * 0.14;
  },
  float(a, s) {
    if (a.held) return;
    const k = 1 - Math.exp(-5 * s);
    a.ox = mix(a.ox, a.air && !a.gait ? Math.sin(a.t * 1.3) * 9 : 0, k); a.oy = mix(a.oy, 0, k);
    a.z = mix(a.z, a.air ? LOW + Math.sin(a.t * 2.1) * 4 : 0, k);
    if (a.air && !a.gait && !a.clip) a.face = a.threat > a.x ? 1 : -1;
  },
  every: [1300, 3000],
  fidgets: [
    { ms: 420, marks: [{ at: 0.1, sound: 'hiss', power: 0.3 }] },
    { ms: 500, marks: [{ at: 0.1, sound: 'flap', power: 0.35 }, { at: 0.5, sound: 'flap', power: 0.3 }] },
  ],
  pace: { ...vulture.pace, walk: n => 170 + n * 130 },
  clips: {
    ...vulture.clips,
    strike: { ms: 200, rate: 45, pose: (p, k) => { const v = hump(k); p.spread = 0.8; p.flap = 0.9; p.neck = 1.5 - 4.4 * v; p.head = 1.05 * v - 0.3; p.pitch = 0.75 * v - 0.15; p.jaw = 1 - v; p.x = 12 * v; } },
  },
};
