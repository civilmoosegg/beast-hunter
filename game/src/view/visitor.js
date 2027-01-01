// The player in person: a small alien in a ship, above the plains. It is there whenever it is the player's turn, and gone while
// the beasts act. Everything it does comes in its own two colors, violet and a cold blue that nothing else in the game uses.
import { TAU, mix, clamp, ease } from '../core/math.js';

export const VIOLET = '#5a35d6', DEEP = '#22124f', GLOW = '#74f1ff', WRONG = '#ff5fa8', SKIN = '#c7f5e4';
const SIZE = 150;      // how wide the ship is, in pixels, on a big screen
const OWN = { main: VIOLET, deep: DEEP, high: '#8d6bff', glow: GLOW };
export const RIVAL = { main: '#c8202e', deep: '#4a0a12', high: '#f0655a', glow: '#ffd9a8' };      // the ship of the race and of the match

// Drawn around 0, 0, the middle of the hull. look: -1 to 1, where its eyes go. mood: 0 calm, 1 happy, -1 puzzled. lit: how much its light shines
// coat: the colors of the hull, for another ship than the player's. fixed: how much of it works, 0 to 1. Its lights come back one at a time. crew: whether somebody is in it
export function drawShip(ctx, { t = 0, look = { x: 0, y: 0.4 }, mood = 0, lit = 0, coat = OWN, fixed = 1, crew = true } = {}) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // the dome, and who is in it
  ctx.beginPath(); ctx.arc(0, -8, 41, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#2f6f9e'; ctx.fill();
  ctx.save(); ctx.clip(); if (crew) drawAlien(ctx, { t, look, mood }); ctx.restore();
  ctx.beginPath(); ctx.arc(0, -8, 41, Math.PI, 0); ctx.fillStyle = coat.glow + '26'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = coat.glow; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -8, 33, Math.PI * 1.13, Math.PI * 1.36); ctx.lineWidth = 5; ctx.strokeStyle = '#ffffffb0'; ctx.stroke();
  // the hull
  ctx.fillStyle = coat.glow; ctx.globalAlpha = (0.55 + 0.45 * lit) * (0.35 + 0.65 * fixed); ctx.beginPath(); ctx.ellipse(0, 19, 25, 11, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = coat.deep; ctx.beginPath(); ctx.ellipse(0, 7, 72, 17, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = coat.main; ctx.beginPath(); ctx.ellipse(0, 0, 75, 16, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = coat.high; ctx.beginPath(); ctx.ellipse(0, -5, 52, 8, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 5; i++) { const works = fixed * 5 - i, on = works >= 1 ? 0.35 + 0.65 * Math.max(lit, 0.5 + 0.5 * Math.sin(t * 5 - i * 1.25)) : works > 0 ? (Math.sin(t * 23) * Math.sin(t * 7.3) > 0.2 ? 0.85 : 0.08) : 0.06; ctx.globalAlpha = on; ctx.fillStyle = coat.glow; ctx.beginPath(); ctx.arc((i - 2) * 27, 6.5 - Math.abs(i - 2) * 1.6, 4, 0, TAU); ctx.fill(); }
  if (fixed < 1) { ctx.globalAlpha = Math.min(1, (1 - fixed) * 1.6); ctx.strokeStyle = coat.deep; ctx.lineWidth = 3.4; ctx.stroke(new Path2D('M-52-4l9 5-4 5 10 5M38-11l-5 6 8 4-4 6')); ctx.fillStyle = '#160b36'; ctx.beginPath(); ctx.ellipse(48, -2, 12, 5, 0.2, 0, TAU); ctx.fill(); }
  ctx.restore();
}
// The alien out of its ship, on a disc that floats, with a tool in its hand. Around 0, 0, its shoulders. side: which hand, 1 or -1. lit: how much its tool shines
export const HAND = { x: 34, y: 9 };
export function drawWalker(ctx, { t = 0, look = { x: 0, y: 0.4 }, mood = 0, lit = 0, side = 1 } = {}) {
  const hum = 0.7 + 0.3 * Math.sin(t * 9);
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  // the disc it stands on
  ctx.globalAlpha = 0.45 * hum; ctx.fillStyle = GLOW; ctx.beginPath(); ctx.ellipse(0, 62, 25, 11, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = DEEP; ctx.beginPath(); ctx.ellipse(0, 54, 36, 10, 0, 0, TAU); ctx.fill(); ctx.fillStyle = VIOLET; ctx.beginPath(); ctx.ellipse(0, 50, 37, 9, 0, 0, TAU); ctx.fill(); ctx.fillStyle = OWN.high; ctx.beginPath(); ctx.ellipse(0, 48, 25, 5, 0, 0, TAU); ctx.fill();
  // legs, suit and arms
  ctx.strokeStyle = DEEP; ctx.lineWidth = 10; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 6, 26); ctx.lineTo(s * 9, 46); ctx.stroke(); }
  ctx.strokeStyle = '#7fd9c4'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-side * 12, 4); ctx.quadraticCurveTo(-side * 27, 13, -side * 20, 25 + Math.sin(t * 2) * 2); ctx.stroke();
  ctx.fillStyle = VIOLET; ctx.beginPath(); ctx.moveTo(-15, -3); ctx.quadraticCurveTo(-20, 18, -13, 33); ctx.quadraticCurveTo(0, 38, 13, 33); ctx.quadraticCurveTo(20, 18, 15, -3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = GLOW; ctx.beginPath(); ctx.arc(0, 15, 4.5, 0, TAU); ctx.fill();
  drawAlien(ctx, { t, look, mood });
  ctx.strokeStyle = '#7fd9c4'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(side * 12, 4); ctx.quadraticCurveTo(side * 18, 15, side * 26, HAND.y + 3); ctx.stroke();
  ctx.save(); ctx.translate(side * HAND.x, HAND.y); ctx.strokeStyle = DEEP; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-side * 9, 4); ctx.lineTo(side * 5, -3); ctx.stroke();
  if (lit) { ctx.globalAlpha = 0.6 * lit; ctx.fillStyle = GLOW; ctx.beginPath(); ctx.arc(side * 8, -5, 17, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; } ctx.fillStyle = lit ? '#fff' : GLOW; ctx.beginPath(); ctx.arc(side * 8, -5, 6.5, 0, TAU); ctx.fill(); ctx.restore();
  ctx.restore();
}
function drawAlien(ctx, { t, look, mood }) {
  const sway = Math.sin(t * 1.7) * 1.6, hop = mood > 0 ? Math.abs(Math.sin(t * 9)) * 4 : 0, blink = mood > 0 ? 0 : t % 3.4 < 0.13 ? 1 : 0;
  ctx.save(); ctx.translate(sway + look.x * 3, -hop);
  ctx.fillStyle = '#7fd9c4'; ctx.beginPath(); ctx.ellipse(0, -4, 17, 12, 0, 0, TAU); ctx.fill();      // shoulders
  ctx.rotate(mood < 0 ? 0.16 : look.x * 0.06);
  ctx.strokeStyle = SKIN; ctx.lineWidth = 3;
  for (const s of [-1, 1]) { const x = s * 15 + Math.sin(t * 3 + s) * 1.5; ctx.beginPath(); ctx.moveTo(s * 8, -36); ctx.quadraticCurveTo(s * 10, -43, x, -44); ctx.stroke(); ctx.fillStyle = GLOW; ctx.beginPath(); ctx.arc(x, -44, 3.4, 0, TAU); ctx.fill(); }
  ctx.fillStyle = SKIN; ctx.beginPath(); ctx.moveTo(0, -5); ctx.bezierCurveTo(-13, -8, -25, -18, -23, -28); ctx.bezierCurveTo(-21, -42, 21, -42, 23, -28); ctx.bezierCurveTo(25, -18, 13, -8, 0, -5); ctx.fill();
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * 10.5, -22); ctx.rotate(blink ? 0 : s * -0.38);
    if (mood > 0) { ctx.strokeStyle = DEEP; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(0, 3, 6.5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    else {
      const open = blink ? 0.12 : mood < 0 && s > 0 ? 0.6 : 1;
      ctx.fillStyle = DEEP; ctx.beginPath(); ctx.ellipse(0, 0, 8.6, 6.6 * open, 0, 0, TAU); ctx.fill();
      if (open > 0.3) { ctx.rotate(s * 0.38); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(look.x * 4 - 1, look.y * 2.6 * open - 0.6, 2.3, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }
  ctx.strokeStyle = DEEP; ctx.lineWidth = 2.2; ctx.beginPath();
  if (mood > 0) ctx.arc(0, -13, 4, 0.15 * Math.PI, 0.85 * Math.PI); else if (mood < 0) ctx.arc(1, -9, 2.4, 0, TAU); else { ctx.moveTo(-2.5, -11); ctx.quadraticCurveTo(0, -9.8, 2.5, -11); }
  ctx.stroke();
  ctx.restore();
}

// Seconds it takes for time to wind down and for everything to turn violet, both at once. They come back much faster.
const WINDS = 2;      // seconds until time has almost stopped. Half of that in the wild area, where it only stops to say who was right

// corner: it waits in a corner of the window, because the map moves under it. brisk: time winds down in half of that too, and it is out of its ship
// coat: the colors of another ship than the player's. left: it waits on that side, because there is another one on the right
export function createVisitor({ camera, corner = false, brisk = false, coat = OWN, left = false, pair = left }) {      // brisk is the stampede, and there its ship is broken: it is out of it, with its tools in its hand
  const winds = brisk || corner ? WINDS / 2 : WINDS, v = { side: 1, here: 0, wants: false, t: 0, mood: 0, dusk: 0, stops: false, look: { x: -0.6, y: 0.6 }, eye: null, job: null, beam: null, zap: 0, at: { x: 0, y: 0 }, k: 1 };
  // Beside the board if there is room, and otherwise above it, away from the plate that hangs from the herd's bar. In pixels, because it isn't on the ground.
  function perch() {
    const { w, h, top } = camera.view, b = camera.bounds, k = clamp(Math.min(w / 700, h / 640), 0.6, 1), edge = camera.toScreen(b.right, b.top), half = SIZE * k / 2;
    if (pair) return beside(k, half);
    if (camera.view.right) return { x: w - camera.view.right + (camera.view.right - (corner ? 0 : 48)) / 2, y: 148 * k / 0.6, k };      // in the column beside the map
    if (corner) return { x: w - half - 8, y: top + 60 * k, k };
    if (w - edge.x > SIZE * k * 0.92) return { x: Math.min((edge.x + w) / 2, w - half - 6), y: Math.max(top + 74 * k, 66 + 62 * k), k };
    const gap = edge.y - top;
    return { x: gap > 84 * k ? w / 2 : half + 8, y: top + Math.max(58 * k, gap / 2 + 12 * k), k };
  }
  // With two of them, each one at its side: beside the board, or over its corner. The player's leaves room for the button that is there on a phone
  function beside(k, half) {
    const { w, top, left: l, right: r } = camera.view, b = camera.bounds, room = left ? camera.toScreen(b.left, b.top).x - l : w - r - camera.toScreen(b.right, b.top).x, in_ = Math.max(half + 6, room / 2);
    return { x: left ? l + in_ + (l ? 44 : 0) : w - r - in_, y: top + (l ? 62 : 78) * k, k };
  }
  // Right above what it is working on. With no room up there, a little to one side
  function above({ x, y }, k) {
    const { w, top } = camera.view, at = camera.toScreen(x, y - 235), low = top + 48 * k, half = SIZE * k / 2;
    if (at.y < low) at.x += Math.min(low - at.y, 90 * k) * 1.5 * (at.x > w * 0.7 ? -1 : 1);
    return { x: clamp(at.x, half + 4, w - half - 4), y: Math.max(at.y, low), k };
  }
  return {
    get here() { return v.here > 0.02; }, get dusk() { return v.dusk * v.dusk * (3 - 2 * v.dusk); }, get waits() { return v.stops; }, get job() { return v.job; },
    come(stop = false) { v.wants = true; v.mood = 0; v.stops = stop; if (v.here < 0.02) v.fresh = true; },
    go() { v.wants = false; v.stops = false; v.eye = v.job = null; },
    // flies over to something and stays above it, also when it moves
    over(at) { v.job = v.eye = at; },
    feel(mood) { v.mood = mood; },
    // follows a beast, or a place, with its eyes
    watch(at) { v.eye = at; },
    // Its light on something on the ground, for as long as `k` says: 0 is off, 1 is full. sweep: where a line crosses it, 0 to 1
    // wrong: the player was, and so the light turns
    shine(at, k, { sweep = null, wide = 58, tall = 96, wrong = false } = {}) { v.beam = k > 0 ? { at, k, sweep, wide, tall, color: wrong ? WRONG : coat.glow } : null; },
    // lightning down its light
    spark(k) { v.zap = k; },
    clear() { v.zap = 0; v.here = 0; v.wants = v.stops = false; v.beam = v.eye = v.job = null; v.mood = 0; v.dusk = 0; },
    // where bravery it wins comes from
    foot() { return { x: v.at.x, y: v.at.y }; },

    update(real) {
      const home = perch(), p = v.job ? above(v.job, home.k) : home, s = real / 1000, near = 1 - Math.exp(-real / 200);
      v.t += s;
      v.here = clamp(v.here + (v.wants ? s / 0.6 : -s / 0.45));
      v.dusk = clamp(v.dusk + (v.stops ? s / winds : -s / 0.35));
      if (v.fresh || !v.px) { v.px = p.x; v.py = p.y; v.fresh = false; }
      v.px = mix(v.px, p.x, near); v.py = mix(v.py, p.y, near); v.k = p.k;
      const k = v.wants ? ease.out(v.here) : ease.both(v.here), bob = Math.sin(v.t * 2.1) * 5 * p.k;
      const x = v.px + (1 - k) * 190 * p.k * (left ? -1 : 1), y = v.py + bob - (1 - k) * (v.py + 130 * p.k);
      Object.assign(v.at, camera.toWorld(x, y));
      const e = v.beam?.at ?? v.eye, to = e && { x: e.x, y: e.y }, dx = to ? to.x - v.at.x : Math.sin(v.t * 0.7) * 200 + (left ? 260 : -260), dy = to ? to.y - v.at.y : 260, far = Math.hypot(dx, dy) || 1;
      if (Math.abs(dx) > 30) v.side = dx > 0 ? 1 : -1;
      v.look.x = mix(v.look.x, dx / far, near); v.look.y = mix(v.look.y, dy / far, near);
    },
    // everything turns violet while it waits for the player
    drawDusk(ctx, w, h) { if (v.dusk > 0) { ctx.fillStyle = `rgba(66,38,184,${0.42 * v.dusk})`; ctx.fillRect(0, 0, w, h); } },
    draw(ctx) {
      if (v.here <= 0.02) return;
      const k = v.k / camera.scale;
      if (v.beam) {
        const { at, k: on, sweep, wide, tall, color } = v.beam, f = at.foot ? at.foot() : { x: at.x, y: at.y + 16 }, z = at.z || 0, top = brisk ? { x: v.at.x + v.side * (HAND.x + 8) * k, y: v.at.y + (HAND.y - 5) * k } : { x: v.at.x, y: v.at.y + 20 * k }, slim = brisk ? 4 : 17, low = f.y - z * 0.5, side = wide * on;
        const g = ctx.createLinearGradient(top.x, top.y, f.x, low); g.addColorStop(0, color + 'd0'); g.addColorStop(1, color + '52');
        ctx.save(); ctx.globalAlpha = on;
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(top.x - slim * k, top.y); ctx.lineTo(top.x + slim * k, top.y); ctx.lineTo(f.x + side, low); ctx.ellipse(f.x, low, side, side * 0.4, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(f.x, low, side, side * 0.4, 0, 0, TAU); ctx.stroke();
        if (v.zap) for (let i = 0; i < 3; i++) {
          const n = 7, bolt = Array.from({ length: n + 1 }, (_, j) => { const q = j / n, loose = j && j < n ? 26 : 8; return [mix(top.x, f.x, q) + (Math.random() - 0.5) * loose * 2, mix(top.y, low - 26, q) + (Math.random() - 0.5) * loose]; });
          for (const [w, c] of [[13, coat.main], [5, '#fff']]) { ctx.lineWidth = w * v.zap * (i ? 0.6 : 1); ctx.lineJoin = 'round'; ctx.strokeStyle = c; ctx.beginPath(); bolt.forEach(([a, b], j) => ctx[j ? 'lineTo' : 'moveTo'](a, b)); ctx.stroke(); }
        }
        if (sweep !== null) { const y = low - sweep * tall; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(f.x, y, side * 0.94, side * 0.3, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = coat.glow; ctx.lineWidth = 13; ctx.globalAlpha = on * 0.4; ctx.stroke(); }
        ctx.restore();
      }
      ctx.save(); ctx.translate(v.at.x, v.at.y); ctx.scale(k, k); ctx.rotate(Math.sin(v.t * 1.3) * 0.045 + (1 - v.here) * 0.3 );
      (brisk ? drawWalker : drawShip)(ctx, { t: v.t, look: v.look, mood: v.mood, lit: v.beam?.k ?? 0, side: v.side, coat });
      ctx.restore();
    },
  };
}
