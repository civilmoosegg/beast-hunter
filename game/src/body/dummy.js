// The dummy of the training. It wobbles when it is hit, and in its own turn it stretches, waves or spins, which does nothing.
import { hump } from '../core/math.js';

const stand = (p, t, a) => {
  p.pitch = Math.sin(t * 1.5) * 0.018; p.glow = 0.5 + 0.5 * Math.sin(t * 3); p.fried = a.tazed ? 1 : 0; p.peek = a.peek || 0; p.spin = a.pose.spin;
  if (a.tazed) { p.pitch = Math.sin(t * 31) * 0.05; p.glow = Math.sin(t * 40) > 0 ? 1 : 0; }
};
const roll = { stride: 80, beats: [0, 0.5], step: { sound: 'scrape', power: 0.3, fx: 'dust', n: 1 }, pose: (p, a) => { p.pitch = Math.sin(a) * 0.06; } };
export const dummy = {
  turn: 16, idle: stand, pulse: null, fidgets: [], every: [1e6, 2e6], by: 'in',
  gaits: { walk: roll, charge: roll }, pace: { walk: () => 700, charge: () => 700 },
  states: { dazed: stand },
  clips: {
    hurt: { ms: 900, rate: 60, pose: (p, k) => { const v = Math.exp(-3.6 * k); p.pitch = -0.42 * v * Math.cos(k * 24); p.wince = k < 0.55 ? 1 : 0; p.arms = v * Math.sin(k * 24); } },
    stretch: { ms: 640, rate: 40, pose: (p, k, a) => { p.spin = a.pose.spin; p.up = hump(k); p.sq = 1 - 0.07 * hump(k * 3 > 1 ? 0 : k * 3) + 0.13 * hump(k); }, marks: [{ at: 0.1, sound: 'scrape', power: 0.22 }] },
    signal: { ms: 660, rate: 40, pose: (p, k, a) => { p.spin = a.pose.spin; p.wave = Math.min(1, 4 * hump(k)) * (0.82 + 0.18 * Math.sin(k * 26)); p.glow = Math.sin(k * 26) > 0 ? 1 : 0; }, marks: [{ at: 0.18, sound: 'blip', power: 0.3 }, { at: 0.55, sound: 'blip', power: 0.3 }] },
  },
};
