// The dummy of the match. It breathes, looks around with its one eye, and rocks when it is hit. What it does on its own: gather a shot, squat and jump.
import { hump } from '../core/math.js';

const soft = k => k * k * (3 - 2 * k);
const stand = (p, t, a) => {
  p.y = Math.sin(t * 1.7) * 2.5; p.glow = 0.5 + 0.5 * Math.sin(t * 2.6); p.fried = a.tazed ? 1 : 0; p.look = Math.sin(t * 0.7) * 0.9; p.gaze = Math.sin(t * 0.43) * 0.5;
  const blink = t % 3.7; p.lid = blink < 0.16 ? hump(blink / 0.16) : 0;
  if (a.z > 30) { p.tuck = 1; p.look = 0; p.gaze = 1; }
  if (a.tazed) { p.pitch = Math.sin(t * 31) * 0.035; p.glow = Math.sin(t * 40) > 0 ? 1 : 0; }
};
const roll = { stride: 120, beats: [0, 0.5], step: { sound: 'stomp', power: 0.3, fx: 'dust', n: 1 }, pose: (p, a) => { p.pitch = Math.sin(a) * 0.04; } };
export const giant = {
  turn: 16, idle: stand, pulse: null, fidgets: [], every: [1e6, 2e6], by: 'in',
  gaits: { walk: roll, charge: roll }, pace: { walk: () => 700, charge: () => 700 },
  states: { dazed: stand },
  clips: {
    hurt: { ms: 760, rate: 60, pose: (p, k) => { const v = Math.exp(-4 * k); p.pitch = -0.2 * v * Math.cos(k * 24); p.wince = k < 0.5 ? 1 : 0; p.low = 0.5 * v; } },
    // it squats before it jumps
    stretch: { ms: 420, rate: 40, pose: (p, k) => { p.low = soft(Math.min(1, k * 1.6)); p.look = 0; p.gaze = -1; }, marks: [{ at: 0.1, sound: 'scrape', power: 0.3 }] },
    // and gathers light before it shoots
    signal: { ms: 660, rate: 40, pose: (p, k) => { p.charge = k; p.low = 0.35 * k; p.look = 0; p.gaze = 0; p.glow = Math.sin(k * 46) > 0 ? 1 : 0; p.x = Math.sin(k * 90) * 3 * k; }, marks: [{ at: 0.18, sound: 'blip', power: 0.3 }] },
  },
};
