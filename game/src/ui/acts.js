// How a portrait performs each behavior: a beast doing it over and over. Its symbol on a card is in moves.js. The names are the ones in rules/traits.js.
//   clip, every     one movement of its body language, and how often it starts again
//   gait, speed     running on the spot                 state     a way of standing
//   air, z, load    off the ground, and with what       rise      how high it is as its turn goes from 0 to 1
//   hole, sink      on a burrow, and how deep in it     beside    what is next to it
//   ahead           how much farther from its mouth they come out, up and to the front
//   draw            strokes around it: 'wind' behind it, 'call' out of its mouth, 'round' it goes in circles, 'dots' for nothing at all
import { TAU, clamp, hump, span } from '../core/math.js';
import { drawProp } from '../view/scenery.js';
import { LOADS } from '../view/loads.js';
import { deal } from '../view/things/index.js';

export const ACTS = {
  run: { gait: 'walk', speed: 330, draw: 'wind' }, charge: { gait: 'charge', speed: 470, draw: 'wind' }, dash: { gait: 'charge', speed: 260, draw: 'wind' },
  counter: { clip: 'strike', every: 950 }, strike: { clip: 'smash', every: 1150 }, bite: { clip: 'strike', every: 620 },
  watch: { clip: 'watch', every: 1700, draw: 'dots' }, brace: { state: 'brace', draw: 'guard' }, cower: { state: 'shaken' },
  bellow: { clip: 'bellow', every: 2000, draw: 'call' }, enrage: { clip: 'enrage', every: 1500, draw: 'call' }, chatter: { clip: 'chatter', every: 1000, draw: 'call' }, taunt: { clip: 'taunt', every: 1300, draw: 'call' },
  horn: { clip: 'horn', every: 1100, beside: 'tree' },
  // no traits: the easiest and the hardest level of the race
  nap: { state: 'asleep', draw: 'doze', low: 14 }, roar: { clip: 'cry', every: 1900, draw: 'call', ahead: 16 },
  ambush: { clip: 'strike', every: 1300, hole: true, sink: k => 1 - span(k, 0, 0.25) + span(k, 0.8, 1) }, vanish: { hole: true, every: 1500, sink: k => span(k, 0.3, 0.55) - span(k, 0.9, 1) }, tunnel: { hole: true, every: 1500, sink: k => 0.55 + 0.45 * Math.cos(k * TAU) },
  home: { hole: true }, sidestep: { clip: 'slip', every: 1000, shift: k => 26 * hump(k * 2) },
  circle: { gait: 'walk', speed: 240, air: true, z: 34, draw: 'round' }, dive: { gait: 'charge', speed: 300, air: true, every: 1000, rise: k => 46 * (1 - k * k) },
  hover: { gait: 'walk', speed: 200, air: true, z: 14, draw: 'wind' }, still: { air: true, z: 12, draw: 'dots' }, peck: { clip: 'strike', every: 800, air: true, z: 6 },
  rise: { clip: 'rise', every: 1500, air: true, load: 'stone', rise: k => 40 * span(k, 0.2, 0.8) }, drop: { clip: 'toss', every: 1400, air: true, z: 36, falls: true }, land: { clip: 'settle', every: 1300, rise: k => 40 * (1 - span(k, 0, 0.6)) },
};

const NEAR = 0.75;      // how big a tree is in a picture, so its crown fits
// how much room it needs over the ground, in the units it is drawn with
// how much lower than its feet the picture ends: one that lies down takes more
export const under = trait => 32 + (ACTS[trait].low ?? 0);
export const room = trait => { const act = ACTS[trait]; return act.rise ? 128 : act.air ? 104 + (act.falls ? 14 : 0) : act.draw === 'dots' ? 112 : trait === 'chatter' ? 98 : 86; };

// One moment of it. a: an actor nobody else uses. t: milliseconds since it began
export function pose(a, trait, dt, t, body) {
  const act = ACTS[trait], k = act.every ? t % act.every / act.every : 0, again = act.every && (t === 0 || Math.floor(t / act.every) !== Math.floor((t - dt) / act.every));
  const { shown } = body;
  a.face = 1; a.threat = 1e4; a.rest = 1e9; a.state = act.state ?? null; a.air = !!act.air; a.load = act.load ?? null;
  a.gait = act.gait ? shown.gaits[act.gait] : null;
  a.x = act.shift ? -act.shift(k) : 0; a.px = a.x - (act.speed || 0) * dt / 1000; a.y = a.py = act.shift ? -act.shift(k) * 0.3 : 0;
  if (again && act.clip) a.start({ ...shown.clips[act.clip], marks: [] });
  a.update(dt, { get: () => true }, () => {});
  a.ox = a.oy = 0; a.face = a.flip = 1; a.z = act.rise ? act.rise(k) : act.z || 0; a.sink = act.sink ? clamp(act.sink(k)) : 0;
}

// Around the beast, before it (front: false) and after it
export function surround(ctx, a, trait, t, front) {
  const act = ACTS[trait], k = act.every ? t % act.every / act.every : t % 1500 / 1500, f = a.foot(), y = f.y - a.z - a.rig.tall * 0.5;
  ctx.save(); ctx.lineCap = 'round';
  const thing = act.hole ? 'burrow' : act.beside; if (thing) a.near ??= deal([thing], { small: true })[0];      // the same one for as long as the picture lasts
  if (!front) {
    if (act.hole) drawProp(ctx, { kind: thing, look: a.near, x: f.x, y: f.y - 10, z: 0, jolt: 0, phase: 0, stir: 0, fade: 1 });
    if (act.beside) { ctx.save(); ctx.translate(f.x + 84, f.y + 8); ctx.scale(NEAR, NEAR); drawProp(ctx, { kind: thing, look: a.near, x: 0, y: -28, z: 0, jolt: hump(k) * 0.8, dir: 1, phase: k, fade: 1 }); ctx.restore(); }
    if (act.draw === 'wind') { ctx.strokeStyle = '#2f6f9e88'; ctx.lineWidth = 5; for (let i = 0; i < 3; i++) { const p = (t / 420 + i * 0.37) % 1, x = f.x - 48 - 34 * p; ctx.globalAlpha = 1 - p; ctx.beginPath(); ctx.moveTo(x, y - 18 + i * 17); ctx.lineTo(x - 22, y - 18 + i * 17); ctx.stroke(); } }
    if (act.draw === 'round') { ctx.strokeStyle = '#2f6f9e88'; ctx.lineWidth = 5; ctx.setLineDash([12, 11]); ctx.lineDashOffset = -t / 26; ctx.beginPath(); ctx.ellipse(f.x, f.y - 4, 52, 13, 0, 0, TAU); ctx.stroke(); }
  } else {
    const m = a.mouth(), o = act.ahead ?? 0; m.x += o; m.z += o;
    if (act.draw === 'call') { ctx.strokeStyle = ['enrage', 'roar'].includes(trait) ? '#c81f12' : '#2f6f9e'; for (let i = 0; i < 3; i++) { const p = k * 2.2 - 0.25 - i * 0.16; if (p > 0 && p < 1) { ctx.globalAlpha = 1 - p; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(m.x, m.y - m.z, 10 + 34 * p, -0.95, 0.35); ctx.stroke(); } } }
    if (act.draw === 'doze') { ctx.fillStyle = '#5b3a24'; ctx.font = '900 20px Archivo, system-ui, sans-serif'; for (let i = 0; i < 3; i++) { const p = (t / 3600 + i / 3) % 1; ctx.globalAlpha = hump(p); ctx.fillText('z', m.x - 14 + Math.sin(p * 9) * 5, f.y - 40 - p * 25); } }
    if (act.draw === 'dots') { ctx.fillStyle = '#2f6f9e'; for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.25 + 0.75 * (Math.floor(t / 420) % 4 > i); ctx.beginPath(); ctx.arc(f.x + 8 + i * 15, f.y - a.z - a.rig.tall - 14, 5, 0, TAU); ctx.fill(); } }
    if (act.draw === 'guard') { ctx.strokeStyle = '#2f6f9e'; ctx.lineWidth = 7; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t / 260); ctx.beginPath(); ctx.arc(f.x + 14, y + 6, 58, -0.85, 0.75); ctx.stroke(); }
    if (act.falls && k > 0.36 && k < 0.8) { const p = (k - 0.36) / 0.44; ctx.translate(f.x + 26 * p, f.y - a.z * (1 - p * p) - 8); ctx.rotate(p * 5); LOADS.stone.draw(ctx); }
  }
  ctx.restore();
}
