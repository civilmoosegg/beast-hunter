// Always watching. Silence, broken by long bellows.
// Its brace and its fear are opposites, so the outline alone tells them apart: low, wide and leaning into the attack,
// or curled up small and leaning away from it.
import { clamp, hump, span } from '../core/math.js';
import { bison } from './bison.js';
import { trot, gallop } from './gaits.js';

const tall = p => { p.head = -0.42; p.hy = -7; p.hx = -3; p.x = -4; p.y = 2; };
const flick = (k, n) => Math.sin(k * n) * hump(k);
// feet far apart, horns toward whoever is coming
const planted = p => { p.x = 9; p.y = -16; p.pitch = 0.1; p.sq = 0.95; p.head = 0.62; p.hx = 5; p.hy = 2; p.ear = -0.5; p.eye = 0.9; p.tail = 0.5; p.f0 = -25; p.f2 = -17; p.f1 = 23; p.f3 = 16; };
// head hidden, eyes shut, tail tucked, feet together. peek: from 0 to 1, how much it dares to look
const cower = (p, peek = 0) => { p.x = -9; p.y = -19; p.pitch = -0.08; p.sq = 0.94; p.head = 0.85 - 0.6 * peek; p.hx = -10; p.hy = 5 - 5 * peek; p.ear = -1 + 0.5 * peek; p.lid = 1 - peek; p.eye = 1; p.tail = -0.9; p.f0 = 15; p.f2 = 12; p.f1 = -12; p.f3 = -9; };
const scared = a => a.state === 'shaken';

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
    // bolting back to its partner, still scared: low, ears and tail down
    charge: { stride: 104, beats: [0, 0.14, 0.5], step: { sound: 'hoof', power: 0.65, fx: 'dust', n: 2 }, pose: (p, a) => { gallop(p, a, { reach: 32, pitch: 0.12, bound: 7 }); p.y -= 13; p.sq *= 0.95; p.head += 0.55; p.hx = -6; p.ear = -1; p.lid = 0.3; p.tail = -0.8; } },
  },
  pace: { walk: n => 150 + n * 190, charge: n => n * 84 },
  by: 'line',
  states: {
    ...bison.states,
    // it stays planted after stopping something, until it moves on
    brace(p, t) { planted(p); p.br = Math.sin(t * 4) * 0.012; },
    // trembles in bursts, and takes a quick look every now and then
    shaken(p, t) { cower(p, hump(clamp((t % 2.1 - 1.5) / 0.45))); p.x += Math.sin(t * 40) * (1.4 + Math.sin(t * 5)); },
  },
  clips: {
    ...bison.clips,
    // while it runs: it bellows to itself, with its head up
    rally: {
      ms: 720, rate: 30,
      pose: (p, k) => { const v = span(k, 0, 0.2) * (1 - span(k, 0.75, 1)); p.head = -0.85 * v; p.hy = -8 * v; p.jaw = v; p.ear = -0.5 * v; p.lid = 0.6 * v; p.tail = v; },
      marks: [{ at: 0.1, sound: 'bellow', power: 0.6 }, { at: 0.15, fx: 'waves', n: 2 }],
    },
    // rears, stomps down with its feet far apart, and waits for it
    brace: {
      ms: 320, rate: 42,
      pose: (p, k) => { if (k > 0.4) return planted(p); const v = hump(k / 0.5); tall(p); p.pitch = -0.15 * v; p.y = 5 * v; p.l1 = 24 * v; p.l3 = 18 * v; p.f1 = 10 * v; p.f0 = -12 * v; p.ear = -0.4; },
      marks: [{ at: 0.45, sound: 'hoof', power: 0.8, fx: 'dust', n: 7 }, { at: 0.55, sound: 'huff', power: 0.4, fx: 'steam', n: 3 }],
    },
    // it holds: slides back a little under the push, and heaves it off with its horns
    held: {
      ms: 520, rate: 44,
      pose: (p, k) => { const push = 1 - span(k, 0.12, 0.34), up = hump(span(k, 0.28, 0.85)); planted(p); p.x += -21 * push + 15 * up; p.sq -= 0.07 * push; p.lid = 0.7 * push; p.head -= 1.05 * up; p.hy -= 8 * up; p.pitch -= 0.17 * up; p.y += 7 * up; },
      marks: [{ at: 0.02, fx: 'dust', n: 5, power: 0.6 }, { at: 0.36, sound: 'huff', power: 0.6, fx: 'steam', n: 5 }],
    },
    // a startled jump back, and it comes down curled up: the brace is gone
    shaken: {
      ms: 560, rate: 36,
      pose: (p, k) => { if (k > 0.5) return cower(p); const j = hump(k / 0.55); tall(p); p.lid = 0; p.x = -4 - 24 * j; p.y = 20 * j; p.f0 = p.f1 = p.f2 = p.f3 = 0; p.l0 = p.l2 = 15 * j; p.l1 = p.l3 = 24 * j; p.head = -0.42 - 0.35 * j; p.ear = 0.9 * j; p.pitch = -0.2 * j; p.tail = -0.6; },
      marks: [{ at: 0, sound: 'startle', power: 0.8 }, { at: 0.45, sound: 'hoof', power: 0.6, fx: 'dust', n: 4 }],
    },
    // hit again while it cowers: it only ducks deeper
    hurt: { ...bison.clips.hurt, pose: (p, k, a) => { if (!scared(a)) return bison.clips.hurt.pose(p, k); const v = 1 - span(k, 0.1, 1); p.x -= 13 * v; p.sq -= 0.12 * v; } },
    // looks over its shoulder once it stops. When it is scared, it barely dares to
    glance: { ms: 340, rate: 34, pose: (p, k, a) => { if (scared(a)) return cower(p, 0.8 * hump(k)); tall(p); p.ear = 0.8 * hump(k); }, marks: [{ at: 0.05, turn: 'threat' }] },
    watch: { ms: 460, rate: 34, pose: (p, k) => { tall(p); p.head -= 0.14 * hump(k); p.hy = -7 - 5 * hump(k); p.ear = 0.9 * flick(k, 26); }, marks: [{ at: 0, turn: 'threat' }, { at: 0.15, sound: 'huff', power: 0.5, fx: 'steam', n: 1 }] },
    bellow: bison.clips.cry,      // the same one, and once the player is certain of it, what it gives can be seen too
    recover: { ms: 420, pose: (p, k, a) => { if (a.state) return; tall(p); p.ear = flick(k, 26); }, marks: [{ at: 0.2, sound: 'huff', power: 0.3 }] },
  },
};
