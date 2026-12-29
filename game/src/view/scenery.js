// The ground, painted once, and the things standing on it.
import { TAU, rand } from '../core/math.js';
import { area } from './soft.js';

// What is painted, for a map of this size, with plenty around it
const around = ({ width, height }) => ({ x: -700, y: -360, w: Math.max(2450, width + 1390), h: Math.max(1420, height + 470) }), TUFTS = 420 / (2450 * 1420);
const DETAIL = 1.4, HORIZON = -170;
export const SKY = '#8ccbc9', SOIL = '#dd9b20';

// The ground they fight on: a clearing, with no hexes to be seen. It wears off at the edge, and has lighter and darker patches.
export function clearing(map, layout, rnd) {
  const all = [...Array(map.cells).keys()], shape = area(map, layout, all), blots = [];
  for (let i = 0; i < map.cells * 0.5; i++) blots.push({ ...layout.spot(Math.floor(rnd() * map.cells)), dx: (rnd() - 0.5) * 90, dy: (rnd() - 0.5) * 60, r: 34 + rnd() * 70, light: rnd() < 0.5 });
  return ctx => {
    ctx.save(); ctx.lineJoin = 'round';
    for (const [w, c] of [[46, '#e8b037'], [22, '#eeb83f']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(shape); }
    ctx.fillStyle = '#f4bf49'; ctx.fill(shape); ctx.clip(shape);
    for (const b of blots) { ctx.fillStyle = b.light ? '#f9cd6440' : '#e9ad3440'; ctx.beginPath(); ctx.ellipse(b.x + b.dx, b.y + b.dy, b.r, b.r * 0.5, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  };
}
export const dice = (seed = 11) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // the same plains every time

export function paintGround(map, layout) {
  const c = document.createElement('canvas'), AREA = around(layout);
  c.width = AREA.w * DETAIL; c.height = AREA.h * DETAIL;
  const g = c.getContext('2d');
  g.scale(DETAIL, DETAIL); g.translate(-AREA.x, -AREA.y);
  const rnd = dice();

  const sky = g.createLinearGradient(0, AREA.y, 0, HORIZON);
  sky.addColorStop(0, SKY); sky.addColorStop(1, '#f9e3a6');
  g.fillStyle = sky; g.fillRect(AREA.x, AREA.y, AREA.w, HORIZON - AREA.y + 2);
  for (const [color, base, high, step] of [['#e3b45a', HORIZON + 2, 46, 210], ['#d29a3a', HORIZON + 4, 24, 130]]) {
    g.fillStyle = color; g.beginPath(); g.moveTo(AREA.x, base);
    for (let x = AREA.x; x < AREA.x + AREA.w; x += step) { const h = high * (0.4 + rnd() * 0.6); g.bezierCurveTo(x + step * 0.25, base - h, x + step * 0.7, base - h, x + step, base - h * 0.2); }
    g.lineTo(AREA.x + AREA.w, base + 4); g.lineTo(AREA.x, base + 4); g.fill();
  }
  const soil = g.createLinearGradient(0, HORIZON, 0, AREA.y + AREA.h);
  soil.addColorStop(0, '#eebf55'); soil.addColorStop(0.2, '#e5a62a'); soil.addColorStop(1, SOIL);
  g.fillStyle = soil; g.fillRect(AREA.x, HORIZON, AREA.w, AREA.h);

  clearing(map, layout, rnd)(g);
  const tuft = (x, y, s, color) => {
    g.strokeStyle = color; g.lineWidth = 2.4 * s; g.lineCap = 'round';
    for (const a of [-0.55, -0.15, 0.25, 0.6]) { g.beginPath(); g.moveTo(x + a * 6 * s, y); g.quadraticCurveTo(x + a * 9 * s, y - 9 * s, x + a * 19 * s, y - 15 * s); g.stroke(); }
  };
  const spots = [];
  for (let i = 0; i < Math.round(TUFTS * AREA.w * AREA.h); i++) { const y = HORIZON + 16 + rnd() ** 1.3 * (AREA.y + AREA.h - HORIZON); spots.push([AREA.x + rnd() * AREA.w, y]); }
  for (const [x, y] of spots.sort((a, b) => a[1] - b[1])) {
    const inside = layout.hexAt(x, y) >= 0, near = (y - HORIZON) / 420;
    if (inside) { if (rnd() < 0.4) tuft(x, y, 0.55, '#dda02c'); } else tuft(x, y, 0.5 + Math.min(1, near) * 0.75, rnd() < 0.5 ? '#c98718' : '#b87612');
  }
  return {
    // mirrored on both sides, for windows much wider than the map. from, to: what can be seen of it, from left to right
    draw(ctx, from = -Infinity, to = Infinity) {
      ctx.drawImage(c, AREA.x, AREA.y, AREA.w, AREA.h);
      for (const edge of [AREA.x, AREA.x + AREA.w]) { if (edge === AREA.x ? from > edge : to < edge) continue; ctx.save(); ctx.translate(edge, 0); ctx.scale(-1, 1); ctx.drawImage(c, edge === AREA.x ? 0 : -AREA.w, AREA.y, AREA.w, AREA.h); ctx.restore(); }
    },
    HORIZON,
  };
}

const ART = {};
const path = d => ART[d] ??= new Path2D(d);

// Things on the map. `hit` makes them react.
export function createProps(map, layout) {
  const make = (kind, hex) => ({ kind, hex, ...layout.spot(hex), z: 0, jolt: 0, dir: 1, phase: rand(0, TAU), stir: 0, fade: 1 });
  const solids = map.solids.length, all = [make('boulder', map.boulder), ...map.trees.map(t => make('tree', t)), ...map.burrows.map(b => make('burrow', b))];
  return {
    all,
    at: hex => all.find(p => p.hex === hex),
    // the boulder first, and then the trees. Without a list, back to where they were at the start
    stand(list = map.solids) { for (let i = 0; i < solids; i++) Object.assign(all[i], { hex: list[i], z: 0, ...layout.spot(list[i]) }); },
    // trees turn see-through while someone stands behind them
    update(dt, actors = []) { for (const p of all) {
      if (p.kind === 'tree') { const hides = actors.some(a => Math.abs(a.x - p.x) < 92 && a.y < p.y - 4 && a.y > p.y - 96); p.fade += ((hides ? 0.45 : 1) - p.fade) * (1 - Math.exp(-dt / 120)); } p.jolt *= Math.exp(-dt / 190); p.stir = Math.max(0, p.stir - dt); p.phase += dt / 1000; } },
  };
}

export const flat = p => p.kind === 'burrow';

export function drawProp(ctx, p) {
  ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = p.fade;
  const shake = Math.sin(p.phase * 46) * p.jolt;
  if (p.kind === 'burrow') {
    const r = p.stir > 0 ? Math.sin(p.phase * 60) * 1.6 : 0;
    ctx.translate(r, 12);
    ctx.fillStyle = '#b9731c'; ctx.beginPath(); ctx.ellipse(0, 0, 39, 17, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#cf8a2c'; ctx.beginPath(); ctx.ellipse(-4, -3, 33, 12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3b1c0a'; ctx.beginPath(); ctx.ellipse(0, 1, 24, 10, 0, 0, TAU); ctx.fill();
  } else if (p.kind === 'boulder') {
    ctx.fillStyle = '#2a150b38'; ctx.beginPath(); ctx.ellipse(4, 30, 62, 15, 0, 0, TAU); ctx.fill();
    ctx.translate(-62 + shake * 5, -76 - p.z);
    ctx.fillStyle = '#7d6a5c'; ctx.fill(path('M4 104Q4 74 20 46L56 10l44 20q20 40 20 74Q62 118 4 104z'));
    ctx.fillStyle = '#5c4a3f'; ctx.fill(path('M56 10l44 20q20 40 20 74-22 6-48 7-2-52-16-101z'));
    ctx.fillStyle = '#a8968a'; ctx.fill(path('M20 46L56 10l8 36-28 20z'));
    ctx.strokeStyle = '#43342b'; ctx.lineWidth = 2.5; ctx.stroke(path('M36 66l-6 20 8 16M84 48l12 16-4 20'));
  } else {
    const sway = Math.sin(p.phase * 1.1) * 0.018 + shake * 0.14 + p.dir * p.jolt * 0.06;
    ctx.fillStyle = '#2a150b38'; ctx.beginPath(); ctx.ellipse(4, 28, 42, 11, 0, 0, TAU); ctx.fill();
    ctx.translate(0, 28 - p.z); ctx.rotate(sway * 0.4); ctx.scale(1.12, 1.12);
    ctx.fillStyle = '#6b3b1a'; ctx.fill(path('M-8 2Q-4-22-6-50H7Q5-22 11 2z'));
    ctx.fillStyle = '#7f4a22'; ctx.fill(path('M-8 2Q-4-22-6-50H-1Q-1-20-1 2z'));
    ctx.translate(0, -44); ctx.rotate(sway);
    ctx.fillStyle = '#4f7d2b'; ctx.fill(path('M-50-8q0-28 28-28 10-26 34-16 30-6 32 20 18 8 9 24-48 16-97 5-9-2-6-5z'));
    ctx.fillStyle = '#6a9a36'; ctx.fill(path('M-34-24q8-14 24-12 12-20 32-10 22-2 24 14-40-12-80 8z'));
    ctx.fillStyle = '#3f6821'; ctx.fill(path('M-50-8q40 12 100-2 6 8-3 12-48 16-97 5-9-2 0-15z'));
  }
  ctx.restore();
}
