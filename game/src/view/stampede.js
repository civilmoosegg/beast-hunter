// What a stampede has on its ground: the lane, everybody that runs along it, the bait, and what the ship is pointed at.
// In a fight there is only the lane and who runs along it.
// It is told how far each column has got, and never decides anything.
import { TAU, clamp, rand } from '../core/math.js';
import { stampede as rules, lanesOn } from '../rules/index.js';
import { bodyOf } from '../body/index.js';
import { SLANT, WIDE, readable } from './layout.js';
import { GLOW, drawShip } from './visitor.js';
import { Actor } from './actor.js';
import { shade, wide, NIGHT } from './soft.js';
import { frame } from './badges.js';
import { HORIZON } from './scenery.js';

const { STAMPEDE } = rules, LOW = 10;       // how far below the middle of a place its beast stands
const ROWS = 12, GAP = 1.75, NOSE = 0.35;      // how many run in each column, how far apart, in places, and how much of the first one is past the front
const RED = '#cf3a10', DARK = '#22124f', BOLT = globalThis.Path2D && new Path2D('M3-16L-10 3H-2L-4 16 10-4H2Z');

// Behind the map the ground goes on to the horizon, and whoever is there is farther away: smaller, and closer together, and never in the sky.
const EDGE = -30, DEEP = EDGE - HORIZON, BEYOND = 16;      // where that begins, how high it is on the screen, and how far the lane goes on into it, in places
// middle: where the lane crosses that edge, because everything gets closer to it. Without one it runs along the edge
export function recede({ x, y }, middle = null) {
  if (y >= EDGE) return { x, y, size: 1 };
  const t = (EDGE - y) / (DEEP + EDGE - y), size = 1 - t ** 1.5;
  return { x: middle === null ? x : middle + (x - middle) * size, y: EDGE - DEEP * t, size };
}

// One of the herd. All of them look alike, and nothing is drawn of those that are out of sight. size: how big it looks from here
class Runner extends Actor {
  size = 1;
  #far(ctx, draw) { if (!this.seen) return; const f = this.foot(); ctx.save(); ctx.translate(f.x, f.y); ctx.scale(this.size, this.size); ctx.translate(-f.x, -f.y); draw(); ctx.restore(); }
  draw(ctx) { this.#far(ctx, () => super.draw(ctx)); }
  drawShadow(ctx) { this.#far(ctx, () => super.drawShadow(ctx)); }
}

// side: whose they are. 1 as in the stampede, where they are the ones to fear, or 2 for a herd that is nobody's, in a fight
export function createHerd(world, { side: whose = 1 } = {}) {
  const { layout, camera, settings } = world, lanes = lanesOn(world.map);
  // at: how far each column has got. ahead: and how much farther it has crept while the player thinks. room: how far it may. going: which ones run. show: how much of the lane is seen, 0 to 1. there: how much of the herd is
  const herd = { lane: null, at: [0, 0, 0], ahead: [0, 0, 0], room: null, going: [false, false, false], show: 0, there: 0, bait: null, aim: null, blow: null, ship: null, ended: false };      // blow: a kick that has just landed. ship: the ship, while it picks yours up. ended: nobody stands anywhere any more
  let all = [], t = 0, face = 1, middle = null;      // face: the way they run
  const flat = ({ x, y }) => ({ x: x * WIDE, y: y * WIDE * SLANT }), px = (at, side = 0) => recede(flat(lanes.ground(herd.lane, at, side)), middle);
  herd.lead = k => all.find(m => m.k === k && !m.j)?.a;
  // whoever of the herd is closest to a point of the ground, and in sight
  herd.closest = p => all.filter(m => m.a.seen && m.a.size > 0.8 && !m.a.tazed).sort((m, n) => Math.hypot(m.a.x - p.x, m.a.y - p.y) - Math.hypot(n.a.x - p.x, n.a.y - p.y))[0];
  // how far along the lane a place is
  herd.along = hex => lanes.along(herd.lane, hex);

  herd.set = (lane, fronts) => {
    herd.clear(); Object.assign(herd, { lane, at: [...fronts], going: [false, false, false], there: 1 });
    const o = flat(lanes.ground(lane, 0)), u = flat(lanes.ground(lane, 1)), dy = u.y - o.y; middle = Math.abs(dy) > WIDE * 0.15 ? o.x + (u.x - o.x) * (EDGE - o.y) / dy : null;
    face = lanes.ground(lane, 1).x >= lanes.ground(lane, 0).x ? 1 : -1;
    for (let k = 0; k < 3; k++) for (let j = 0; j < ROWS; j++) {
      const a = new Runner({ key: `h${k}-${j}`, kind: 'restless', side: whose }); a.face = a.flip = face; a.seen = false; a.mutes = 'bellow';      // they are heard all together
      all.push({ a, k, j, back: j * GAP + (j ? rand(-0.3, 0.3) : 0), side: k - 1 + (j ? rand(-0.16, 0.16) : 0), dx: 0, dy: 0 }); world.actors.set(a.key, a);
    }
    place(0);
  };
  herd.clear = () => { for (const { a } of all) world.actors.delete(a.key); all = []; Object.assign(herd, { lane: null, ahead: [0, 0, 0], room: null, show: 0, there: 0, bait: null, aim: null, blow: null, ship: null, ended: false }); };

  function place(dt) {
    const { charge } = bodyOf('restless', settings.get('body')).shown.gaits;
    // only some of them raise dust and are heard, or there would be nothing else
    const loud = { ...charge, beats: [0, 0.42] }, dusty = { ...charge, beats: [0], step: { fx: 'dust', n: 1 } }, quiet = { ...charge, beats: [] };
    for (const m of all) {
      const { a, k, j } = m, p = px(herd.at[k] + herd.ahead[k] - NOSE - m.back, m.side);
      if (!dt) { a.px = p.x; a.py = p.y; }
      if (!a.clip) a.face = face;      // nobody looks back while they run
      a.x = p.x + m.dx; a.y = p.y + m.dy; a.size = p.size; a.alpha = herd.there * clamp(p.size * 4); a.seen = a.alpha > 0.02 && camera.sees(a.x, a.y, 120);
      a.gait = !(herd.going[k] || herd.room?.[k] > 0) || a.tazed ? null : a.size < 0.8 ? quiet : j === 0 ? loud : j % 3 ? quiet : dusty;
    }
  }
  herd.update = real => {
    t += real; if (herd.blow && (herd.blow.left -= real) <= 0) herd.blow = null; if (!herd.lane) return;
    // while the player thinks they never quite stop
    if (herd.room) herd.room.forEach((n, k) => { herd.ahead[k] += (n - herd.ahead[k]) * (1 - Math.exp(-real / 3200)); });
    place(real);
  };
  // where the lane is drawn from and to. On the side of the horizon it goes all the way there
  const reaches = () => { const { from, to } = lanes.ends(herd.lane), behind = at => flat(lanes.ground(herd.lane, at)).y < EDGE + 40 && middle !== null; return { from: from - (behind(from - 1) ? BEYOND : 1.4), to: to + (behind(to + 1) ? BEYOND : 1.4) }; };
  // the column that is closest to a point of the ground, anywhere on it
  herd.columnAt = p => { const { from, to } = reaches(); let best = 0, least = Infinity; for (let k = 0; k < 3; k++) for (let at = from; at <= to; at += 0.4) { const q = px(at, k - 1), d = Math.hypot(q.x - p.x, q.y + LOW - p.y); if (d < least) { least = d; best = k; } } return best; };

  // --- on the ground, under everybody ---
  // a band of the lane, from one side to another
  function strip(ctx, { from, to }, a, b) {
    const n = Math.ceil((to - from) / 0.5), edge = (side, i) => { const p = px(from + (to - from) * i / n, side); return [p.x, p.y + LOW * p.size]; };
    ctx.beginPath(); for (let i = 0; i <= n; i++) ctx[i ? 'lineTo' : 'moveTo'](...edge(a, i)); for (let i = n; i >= 0; i--) ctx.lineTo(...edge(b, i)); ctx.closePath(); ctx.fill();
  }
  function drawLane(ctx) {
    const it = reaches(), { from, to } = it, calm = settings.calm?.(), STEP = 1.7, on = herd.aim?.column ?? -1, a = px(from), b = px(to);
    const fade = (color, k) => { const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y), hex = n => Math.round(255 * n * k * herd.show).toString(16).padStart(2, '0'); g.addColorStop(0, color + hex(0.5)); g.addColorStop(0.08, color + hex(1)); g.addColorStop(0.92, color + hex(1)); g.addColorStop(1, color + '00'); return g; };
    ctx.save(); ctx.fillStyle = fade(RED, 0.3); strip(ctx, it, -1.5, 1.5);
    if (on >= 0) { ctx.fillStyle = fade(GLOW, 0.55); strip(ctx, it, on - 1.5, on - 0.5); }
    ctx.fillStyle = fade(RED, 0.95); for (const y of [-1.5, 1.5]) strip(ctx, it, y - 0.045, y + 0.045);
    ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = fade(RED, 0.8);
    const shift = calm ? 0 : t / 900 * STEP % STEP;
    for (let k = -1; k <= 1; k++) for (let x = from + 0.3 + shift; x < to - 0.5; x += STEP) {
      const { size } = px(x, k); if (size < 0.25) continue;
      ctx.lineWidth = 0.13 * WIDE * size; ctx.beginPath(); for (const [dx, dk] of [[-0.24, -0.2], [0.16, 0], [-0.24, 0.2]]) { const p = px(x + dx, k + dk); ctx.lineTo(p.x, p.y + LOW * p.size); } ctx.stroke();
    }
    ctx.restore();
  }
  const round = (ctx, { x, y }, r) => { ctx.beginPath(); ctx.ellipse(x, y + LOW, r, r * SLANT, 0, 0, TAU); };
  // what yours stand on. lit: the bait would reach them
  function ring(ctx, a, on, lit) {
    if (a.sink > 0.5 || herd.ended) return;
    const f = a.foot(), pulse = on || lit ? 2 * Math.sin(t / 180) : 0;
    ctx.save(); ctx.beginPath(); ctx.ellipse(f.x - a.ox, f.y - a.oy, (on ? 50 : 45) + pulse, (on ? 22 : 19) + pulse * 0.6, 0, 0, TAU);
    ctx.fillStyle = lit ? GLOW + '90' : on ? '#ffffffa6' : '#ffffff66'; ctx.fill(); if (on || lit) shade(ctx, lit ? { ink: NIGHT } : {});
    ctx.lineWidth = on || lit ? 8 : 5; ctx.strokeStyle = lit ? GLOW : '#fff'; ctx.stroke(); ctx.restore();
  }
  herd.path = ctx => { if (herd.lane && herd.show > 0.01) drawLane(ctx); };
  herd.under = (ctx, selected) => {
    herd.path(ctx);
    const at = herd.aim?.bait, near = at !== undefined && at >= 0;
    // how far the bait is noticed from
    if (near) { ctx.save(); round(ctx, layout.spot(at), wide(STAMPEDE.lure)); ctx.fillStyle = GLOW + '30'; ctx.fill(); ctx.setLineDash([16, 13]); ctx.lineDashOffset = -t / 40; ctx.lineWidth = 5; ctx.strokeStyle = GLOW; ctx.stroke(); ctx.restore(); }
    for (const a of world.side(0)) ring(ctx, a, a.key === selected, near && world.map.dist(a.hex, at) <= STAMPEDE.lure);
    if (herd.bait) drawBait(ctx, herd.bait, 1);
  };
  // --- and over everything ---
  herd.over = ctx => {
    if (herd.blow) drawBlow(ctx, herd.blow);
    if (herd.ship) drawRescue(ctx, herd.ship);
    if (herd.aim?.bait >= 0) drawBait(ctx, { ...layout.spot(herd.aim.bait), z: 0 }, 0.7);
    if (herd.aim?.leads) for (const k of herd.aim.leads) {
      const a = herd.lead(k), on = herd.aim.column === k;
      if (a?.seen && a.size > 0.8) { const f = a.foot(); ctx.save(); ctx.translate(f.x, f.y); frame(ctx, t, a.rig.tall, on); ctx.restore(); }
      drawBolt(ctx, target(k), on);
    }
  };
  // The moment a kick lands: everything else goes dark behind a burst, and only the two of them are left
  function drawBlow(ctx, { kicker, hit, left }) {
    const k = Math.min(1, left / 110), { w, h } = camera.view, a = camera.toWorld(-40, -40), b = camera.toWorld(w + 40, h + 40), at = hit.foot(), x = (at.x * 2 + kicker.x) / 3, y = at.y - hit.z - hit.rig.tall * 0.45, calm = settings.calm?.();
    ctx.save(); ctx.globalAlpha = k * (calm ? 0.45 : 0.86); ctx.fillStyle = '#2a150b'; ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    if (!calm) {
      const far = Math.hypot(b.x - a.x, b.y - a.y);
      ctx.fillStyle = '#ffb21e'; for (let i = 0; i < 18; i++) { const q = i / 18 * TAU + (i % 3) * 0.07, wide = 0.035 + (i % 4) * 0.016; ctx.beginPath(); ctx.moveTo(x + Math.cos(q) * 150, y + Math.sin(q) * 150); ctx.lineTo(x + Math.cos(q - wide) * far, y + Math.sin(q - wide) * far); ctx.lineTo(x + Math.cos(q + wide) * far, y + Math.sin(q + wide) * far); ctx.fill(); }
      ctx.fillStyle = '#fff'; ctx.beginPath(); for (let i = 0; i < 24; i++) { const q = i / 24 * TAU, r = i % 2 ? 125 : i % 4 ? 180 : 235; ctx.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } ctx.fill();
    }
    ctx.restore();
    // closer than they are, and in their own colors: a flash would be white on white
    const big = 1 + 0.75 * k, { flash } = hit; hit.flash = 0; ctx.save(); ctx.translate(x, y); ctx.scale(big, big); ctx.translate(-x, -y); kicker.draw(ctx); hit.draw(ctx); ctx.restore(); hit.flash = flash;
  }
  // The ship, and its light over everybody it takes with it
  function drawRescue(ctx, { x, y, k, beam, tilt }) {
    if (beam) { const low = camera.bounds.bottom - 40, half = 330 * beam, g = ctx.createLinearGradient(0, y, 0, low); g.addColorStop(0, GLOW + 'd0'); g.addColorStop(1, GLOW + '30'); ctx.save(); ctx.globalAlpha = beam * 0.75; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 26 * k, y + 14 * k); ctx.lineTo(x + 26 * k, y + 14 * k); ctx.lineTo(x + half, low); ctx.ellipse(x, low, half, 40, 0, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.save(); ctx.translate(x, y + Math.sin(t / 260) * 4); ctx.rotate(tilt); ctx.scale(k, k); drawShip(ctx, { t: t / 1000, look: { x: 0, y: 0.8 }, mood: 1, lit: beam }); ctx.restore();
  }
  // Where each column can be touched, always in the clear: the first place in front of it that no bar covers, and where none of yours stands
  function target(k) {
    const { w, h, top, bottom, left, right } = camera.view, { to } = lanes.ends(herd.lane), spare = 0.5 * WIDE * camera.scale, from = Math.max(...herd.at) + 1.2;
    const clear = (at, n) => { const p = px(at, n - 1), q = camera.toScreen(p.x, p.y); return p.size === 1 && q.x > left + spare && q.x < w - right - spare && q.y > top + spare && q.y < h - bottom - spare && world.side(0).every(a => Math.hypot(a.x - p.x, (a.y - p.y) / SLANT) > WIDE * 1.25); };
    for (let at = from; at < to; at += 0.25) if ([0, 1, 2].every(n => clear(at, n))) return px(at, k - 1);
    return px(from, k - 1);
  }
  function drawBolt(ctx, { x, y }, on) {
    const r = WIDE * (on ? 0.44 : 0.37) + (on ? 0 : 2 * Math.sin(t / 170));
    ctx.save(); ctx.translate(x, y + LOW); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = on ? GLOW : DARK; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = on ? '#fff' : GLOW; ctx.stroke();
    ctx.scale(r / 24, r / 24); ctx.fillStyle = on ? DARK : GLOW; if (BOLT) ctx.fill(BOLT); ctx.restore();
  }
  // Something round and lit from inside, that the ship has grown. Its smell goes up in curls
  function drawBait(ctx, { x, y, z }, k) {
    const big = readable(camera.scale, 26, 9);
    ctx.save(); ctx.translate(x, y + LOW); ctx.scale(big, big); ctx.globalAlpha = k; ctx.fillStyle = '#22124f50'; ctx.beginPath(); ctx.ellipse(0, 0, 25, 8, 0, 0, TAU); ctx.fill(); ctx.translate(0, -z / big);
    for (const [bx, by, r] of [[-12, -9, 11], [12, -9, 11], [0, -21, 12]]) { const g = ctx.createRadialGradient(bx - 3, by - 4, 1, bx, by, r); g.addColorStop(0, '#fff'); g.addColorStop(0.35, GLOW); g.addColorStop(1, '#5a35d6'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill(); }
    if (!z) { ctx.lineCap = 'round'; ctx.strokeStyle = GLOW; ctx.lineWidth = 4; for (let i = 0; i < 3; i++) { const q = (t / 1500 + i / 3) % 1, up = -34 - q * 46, sx = (i - 1) * 16; ctx.globalAlpha = k * Math.sin(q * Math.PI) * 0.9; ctx.beginPath(); ctx.moveTo(sx, up); ctx.bezierCurveTo(sx + 11, up - 7, sx - 11, up - 15, sx, up - 22); ctx.stroke(); } }
    ctx.restore();
  }
  return herd;
}
