// Watchful on the ground, where it picks through whatever lies around. In the air it beats slow and deep: it is carrying something.
import { hump, span } from '../core/math.js';
import { vulture, circling } from './vulture.js';

export const thrower = {
  ...vulture,
  turn: 12,
  idle(p, t, a) {
    if (!a.air) {
      const down = Math.max(0, Math.sin(t * 0.85)) ** 2;                 // looks for something, then looks up
      p.pitch = -0.1 + 0.24 * down; p.neck = 0.5 - 2.6 * down; p.head = -0.15 + 0.9 * down + Math.sin(t * 9) * 0.12 * down;
      return;
    }
    const b = t * 7.4;
    p.spread = 1; p.flap = 0.1 + Math.sin(b) * 0.85; p.y = -Math.sin(b) * 7; p.legs = 0.85; p.pitch = -0.1; p.neck = 0.1; p.head = 0.6 + Math.sin(t * 2.2) * 0.1;
  },
  float: circling(88, 88),
  every: [1600, 3800],
  fidgets: [
    { ms: 620, rate: 34, pose: (p, k, a) => { if (a.air) return; p.neck = -2.4 * hump(k); p.head = 0.9 * hump(k * 2 % 1); p.pitch = 0.2 * hump(k); }, marks: [{ at: 0.35, sound: 'step', power: 0.35 }, { at: 0.7, sound: 'step', power: 0.3 }] },
    { ms: 520, marks: [{ at: 0.1, sound: 'flap', power: 0.3 }] },
  ],
  clips: {
    ...vulture.clips,
    // crouches over it, grabs it, and heaves itself up
    rise: { ms: 700, rate: 34, pose: (p, k) => { const low = hump(span(k, 0, 0.4)), up = span(k, 0.34, 0.5); p.sq = 1 - 0.2 * low; p.neck = -2 * low; p.head = 0.8 * low + 0.4 * up; p.spread = span(k, 0.15, 0.35); p.flap = k < 0.36 ? 0.95 : Math.cos((k - 0.36) * 17) * 0.95; p.pitch = -0.25 * up; p.legs = 1 - 0.12 * up; }, marks: [{ at: 0.36, sound: 'flap', power: 1, fx: 'dust', n: 6 }, { at: 0.72, sound: 'flap', power: 0.8 }] },
    // rears back in the air and slings it. `hit` is when it lets go
    toss: { ms: 520, hit: 0.5, rate: 38, pose: (p, k) => { const back = hump(span(k, 0, 0.55)), out = span(k, 0.42, 0.56) * (1 - span(k, 0.75, 1)); p.spread = 1; p.flap = 0.95 * back - 0.75 * out + 0.1; p.pitch = -0.5 * back + 0.34 * out; p.legs = 0.7 + 0.3 * out; p.x = -13 * back + 11 * out; p.y = 9 * back; p.jaw = out; p.head = 0.3; }, marks: [{ at: 0.05, sound: 'flap', power: 0.8 }, { at: 0.42, sound: 'whoosh', power: 0.6 }] },
  },
};
