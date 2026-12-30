// The lands of the other modes on the map. The dummy stands in the middle of rings the ship pressed into the ground,
// and a bison charges it now and then. The race is a track with stones in the way, and two bison running round them after
// the ship's lure. It only draws: core/road.js says what is open.
import { Actor } from './actor.js';
import { bodyOf } from '../body/index.js';
import { stamp } from './stamp.js';
import { STONES } from './things/stones.js';
import { gallop } from '../body/gaits.js';
import { GLOW, DEEP } from './visitor.js';
import { icon } from '../ui/icons.js';
import { TAU, mix, ease } from '../core/math.js';

const PLAIN = { get: () => false };
const RUN = { stride: 130, beats: [], step: {}, pose: (p, ph) => { gallop(p, ph); p.head = 0.25; } };
const TRACK = { x: 158, y: 88 };      // half the width and half the height of the oval
// The stones of the course as [angle, how far out, size, look]. On the track the bison go round them. Inside and outside, they are just there
const ROCKS = [
  [0.25, 1.14, 0.3, 'granite'], [2.55, 0.86, 0.28, 'split'], [3.9, 1.13, 0.3, 'plain'], [5.25, 0.87, 0.28, 'scratched'],
  [4.71, 0.45, 0.3, 'scratched'], [1.0, 0.45, 0.24, 'granite'], [2.15, 0.45, 0.24, 'split'], [5.6, 1.45, 0.45, 'plain'], [2.2, 1.5, 0.3, 'split'], [3.05, 1.5, 0.24, 'granite'],
];
// how far in or out a runner goes at this angle, so as not to run into one
const swerve = q => ROCKS.reduce((k, [a, far]) => { if (far < 0.8 || far > 1.2) return k; const d = Math.atan2(Math.sin(q - a), Math.cos(q - a)); return k + (far > 1 ? -0.13 : 0.13) * Math.exp(-d * d * 9); }, 1);

export function createAreas() {
  const make = (kind, key) => { const a = new Actor({ key, kind, side: 1, x: 0, y: 0 }); a.threat = 1e4; a.face = a.flip = 1; a.air = false; return a; };
  const dummy = make('dummy', 'dummy'), charger = make('restless', 'charger'), runners = [make('restless', 'one'), make('restless', 'two')];
  let sparks = [], lap = 0, clock = 0;
  const lock = new Image(); lock.src = 'data:image/svg+xml,' + encodeURIComponent(icon('lock').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" color="#e9e2f5" '));
  const clip = (a, name) => { const k = bodyOf(a.kind).shown.clips[name]; if (k) a.start(k); };
  const onOval = (at, q, k = 1) => ({ x: at.x + Math.cos(q) * TRACK.x * k, y: at.y + Math.sin(q) * TRACK.y * k });

  // isOpen(id): that land can be played. dummyAt, raceAt: in the map's own measure
  function update(dt, isOpen, dummyAt, raceAt) {
    const open = isOpen('dummy'), running = isOpen('race');
    const before = clock; clock = (clock + dt) % 7;
    const hit = before < 1.55 && clock >= 1.55;
    dummy.x = dummyAt.x; dummy.y = dummyAt.y - 6;
    // the charge: paws, runs in, and walks back
    const from = dummyAt.x - 175, to = dummyAt.x - 62;
    charger.y = dummyAt.y + 14; charger.gait = null; charger.state = null;
    if (!open) { charger.x = from; charger.state = 'asleep'; }
    else {
      if (clock < 1) { charger.x = from; charger.state = 'graze'; charger.turnTo(to); }
      else if (clock < 1.55) { charger.x = mix(from, to, ease.both((clock - 1) / 0.55)); charger.gait = RUN; }
      else if (clock < 2.4) charger.x = to;
      else if (clock < 4.4) { charger.x = mix(to, from, (clock - 2.4) / 2); charger.gait = bodyOf('restless').shown.gaits.walk; charger.turnTo(from); }
      else { charger.x = from; charger.turnTo(to); }
      if (hit) { clip(dummy, 'hurt'); for (let i = 0; i < 9; i++) sparks.push({ x: dummy.x + (i - 4) * 12, y: dummy.y - 46, vy: -40 - (i % 3) * 22, t: 0 }); }
      if (before < 4.8 && clock >= 4.8) clip(dummy, 'signal');
    }
    dummy.state = null;
    lap = running ? (lap + dt * 1.25) % TAU : lap;
    runners.forEach((a, i) => {
      if (!running) { const p = i ? { x: raceAt.x + 72, y: raceAt.y + 4 } : { x: raceAt.x - 70, y: raceAt.y - 6 }; a.x = p.x; a.y = p.y; a.gait = null; a.state = 'asleep'; a.turnTo(p.x + (i ? -50 : 50)); return; }
      const q = lap - i * 0.75, p = onOval(raceAt, q, swerve(q)), next = onOval(raceAt, q + 0.1, swerve(q + 0.1));
      a.state = null; a.gait = RUN; a.turnTo(next.x); a.x = p.x; a.y = p.y - 8;
    });
    for (const a of [dummy, charger, ...runners]) a.update(dt * 1000, PLAIN, () => {});
    for (const x of sparks) { x.t += dt; x.y += x.vy * dt; }
    sparks = sparks.filter(x => x.t < 1.1);
  }

  const oval = (ctx, x, y, rx, ry) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); };
  const stroke = (ctx, color, w, dash = [], shift = 0) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.setLineDash(dash); ctx.lineDashOffset = shift; ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0; };
  function actor(ctx, a, size, faded) {
    const f = a.foot();
    ctx.save(); if (faded) ctx.globalAlpha = 0.55;
    ctx.translate(f.x, f.y); ctx.scale(size, size); ctx.translate(-f.x, -f.y); a.drawShadow(ctx); a.draw(ctx); ctx.restore();
  }
  function padlock(ctx, x, y) { ctx.fillStyle = '#5d4d78'; oval(ctx, x, y, 34, 34); ctx.fill(); stroke(ctx, '#c9bedb', 4); if (lock.complete) ctx.drawImage(lock, x - 20, y - 20, 40, 40); }

  // what lies flat. s: as in core/road.js. 'soon' is shut: not made yet
  function dummyGround(ctx, at, s, t) {
    const shut = s === 'soon', q = shut ? 0 : t, glow = shut ? '#b7a9d6' : GLOW;
    oval(ctx, at.x, at.y + 16, 96, 52); ctx.fillStyle = shut ? '#5d4d7855' : '#12414f66'; ctx.fill(); stroke(ctx, glow, 4, [30, 14], q * 14);
    oval(ctx, at.x, at.y + 16, 66, 36); ctx.fillStyle = shut ? '#5d4d7899' : '#12414faa'; ctx.fill(); stroke(ctx, glow, 4, [8, 12], -q * 26);
    oval(ctx, at.x, at.y + 16, 36, 19); stroke(ctx, shut ? '#c9bedb' : '#f3b62f', 6);
    // the run of the charge, worn into the grass
    for (let i = 0; i < 4; i++) { const x = at.x - 160 + i * 24; ctx.beginPath(); ctx.moveTo(x, at.y + 24); ctx.lineTo(x + 13, at.y + 34); ctx.lineTo(x, at.y + 44); stroke(ctx, shut ? '#8d7aa855' : '#fbe2a0aa', 6); }
  }
  function raceGround(ctx, at, s, t) {
    const shut = s === 'soon';
    oval(ctx, at.x, at.y, TRACK.x, TRACK.y); stroke(ctx, shut ? '#7d6a78' : '#b9761f', 52); stroke(ctx, shut ? '#b4a5ad' : '#fbe2a0', 40); stroke(ctx, shut ? '#8d7a88' : '#c98718', 3, [6, 16]);
    // start and finish, in the ship's colors
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? (shut ? '#5d4d78' : DEEP) : (shut ? '#d8d0e4' : '#e9fdff'); ctx.fillRect(at.x - 9 + j * 9, at.y + TRACK.y - 21 + i * 7, 9, 7); }
    oval(ctx, at.x, at.y, TRACK.x - 34, TRACK.y - 30); ctx.fillStyle = shut ? '#5d4d7840' : '#8f422333'; ctx.fill();
    gravel(ctx, at);
    for (const [dx, dy] of [[-62, -14], [8, 20], [58, -18], [-20, -30], [30, 2]]) { ctx.lineCap = 'round'; for (const a of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(at.x + dx + a * 6, at.y + dy); ctx.lineTo(at.x + dx + a * 15, at.y + dy - 12); stroke(ctx, shut ? '#8a8494' : '#8a9a3a', 2.6); } }
  }
  function rock(ctx, at, [q, far, size, name]) {
    const p = onOval(at, q, far), look = STONES[name];
    return { y: -1e9, draw: () => { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(size, size); look.ground(ctx); stamp(ctx, look.body, look.box); ctx.restore(); } };
  }
  // loose ones, too small to be in anyone's way
  function gravel(ctx, at) {
    for (const [q, far, r] of [[0.9, 1.04, 5], [1.25, 0.9, 3.5], [2.0, 1.1, 4], [4.4, 0.93, 3], [4.6, 1.12, 5], [5.9, 0.97, 3.5], [1.7, 0.45, 4], [4.9, 0.5, 5]]) {
      const p = onOval(at, q, far);
      ctx.fillStyle = '#2a150b30'; oval(ctx, p.x + 1, p.y + r * 0.5, r * 1.2, r * 0.5); ctx.fill();
      ctx.fillStyle = '#7d6a5c'; oval(ctx, p.x, p.y, r, r * 0.7); ctx.fill();
      ctx.fillStyle = '#a8968a'; oval(ctx, p.x - r * 0.25, p.y - r * 0.2, r * 0.55, r * 0.35); ctx.fill();
    }
  }
  function flagPost(ctx, x, y, shut, t, side) {
    const w = shut ? 0 : Math.sin(t * 4 + side) * 3, top = y - 50;
    ctx.fillStyle = '#2a150b40'; oval(ctx, x, y, 12, 5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, top); ctx.lineCap = 'round'; stroke(ctx, '#2a150b', 4.5);
    ctx.fillStyle = shut ? '#8d7aa8' : GLOW; ctx.beginPath(); ctx.moveTo(x, top); ctx.quadraticCurveTo(x + side * 16, top - (shut ? -12 : 4) + w, x + side * 34, top + (shut ? 30 : 12) + w); ctx.quadraticCurveTo(x + side * 16, top + 16, x, top + 20); ctx.fill();
  }
  // what the ship dangles ahead of them
  function lure(ctx, at, t) {
    const p = onOval(at, lap + 0.6), y = p.y - 46 + Math.sin(t * 6) * 4;
    const g = ctx.createRadialGradient(p.x, y, 0, p.x, y, 28); g.addColorStop(0, '#fff'); g.addColorStop(0.3, GLOW); g.addColorStop(1, '#74f1ff00');
    ctx.fillStyle = g; oval(ctx, p.x, y, 28, 28); ctx.fill();
    ctx.fillStyle = '#74f1ff40'; oval(ctx, p.x, p.y, 18, 7); ctx.fill();
  }

  // everything that stands, each with how far down it is
  function standing(ctx, id, at, s, t) {
    const shut = s === 'soon', out = [];
    if (id === 'dummy') {
      out.push({ y: at.y - 6, draw: () => actor(ctx, dummy, 0.95, shut) }, { y: at.y + 14, draw: () => actor(ctx, charger, 0.62, false) });
      out.push({ y: at.y + 60, draw: () => {
        for (const x of sparks) { ctx.globalAlpha = 1 - x.t / 1.1; ctx.fillStyle = '#f3b62f'; ctx.strokeStyle = '#7a3b1f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x.x, x.y - 8); ctx.lineTo(x.x + 6, x.y); ctx.lineTo(x.x, x.y + 8); ctx.lineTo(x.x - 6, x.y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        ctx.globalAlpha = 1;
      } });
    } else {
      out.push({ y: at.y + TRACK.y - 26, draw: () => flagPost(ctx, at.x, at.y + TRACK.y - 26, shut, t, -1) }, { y: at.y + TRACK.y + 26, draw: () => flagPost(ctx, at.x, at.y + TRACK.y + 26, shut, t, 1) });
      out.push(...ROCKS.map(r => rock(ctx, at, r)));
      for (const a of runners) out.push({ y: a.y, draw: () => actor(ctx, a, 0.56, false) });
      if (!shut) out.push({ y: at.y + TRACK.y + 40, draw: () => lure(ctx, at, t) });
    }
    if (shut) out.push({ y: 1e9, draw: () => padlock(ctx, at.x, at.y + (id === 'dummy' ? -128 : -34)) });
    return out;
  }

  return { update, ground: (ctx, id, at, s, t) => (id === 'dummy' ? dummyGround : raceGround)(ctx, at, s, t), standing };
}
