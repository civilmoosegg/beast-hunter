// The ground, painted once, and the things standing on it.
import { TAU, dice, rand } from '../core/math.js';
import { area } from './soft.js';
import { keep, stamp } from './stamp.js';
import { CAVED, deal } from './things/index.js';
import { fill, line, oval } from './things/brush.js';
import { looksOf } from './lands.js';

// What is painted, for a map of this size, with plenty around it
const around = ({ width, height }) => ({ x: -700, y: -360, w: Math.max(2450, width + 1390), h: Math.max(1420, height + 470) }), TUFTS = 420 / (2450 * 1420);
const DETAIL = 1.4;
export const HORIZON = -170;      // where the sky begins
export const SKY = '#8ccbc9', SOIL = '#dd9b20';
// What the ground is painted in. The wild area is green. Where the fights are is less friendly: yellow and brown.
export const DRY = {
  soil: SOIL, fade: ['#eebf55', '#e5a62a'], hills: ['#e3b45a', '#d29a3a'], edge: ['#e8b037', '#eeb83f'], floor: '#f4bf49', light: '#f9cd6440', dark: '#e9ad3440', inside: '#dda02c', tufts: ['#c98718', '#b87612'],
};
// The briar is on clay, redder and paler, under a sky full of dust.
const CLAY = {
  soil: '#cb8f4c', fade: ['#e4b67c', '#d69d58'], hills: ['#d8ab74', '#c6945a'], edge: ['#dba765', '#e2b172'], floor: '#eabf82', light: '#f3cf9a40', dark: '#dba76440', inside: '#c9955a', tufts: ['#ae7436', '#9c632c'], sky: ['#c3bfa6', '#f2d8b4'],
};
const GREEN = {
  soil: '#879c3a', fade: ['#a9bc4e', '#95ab42'], hills: ['#b3bd62', '#93a548'], edge: ['#96aa41', '#a0b447'], floor: '#a7ba4c', light: '#bccd6240', dark: '#8aa03a40', inside: '#86993a', tufts: ['#738a2e', '#637a26'],
};

export const COATS = { dry: DRY, clay: CLAY, green: GREEN };

// The ground they fight on: a clearing, with no hexes to be seen. It wears off at the edge, and has lighter and darker patches.
export function clearing(map, layout, rnd, coat = DRY) {
  const all = [...Array(map.cells).keys()], shape = area(map, layout, all), blots = [];
  for (let i = 0; i < map.cells * 0.5; i++) blots.push({ ...layout.spot(Math.floor(rnd() * map.cells)), dx: (rnd() - 0.5) * 90, dy: (rnd() - 0.5) * 60, r: 34 + rnd() * 70, light: rnd() < 0.5 });
  return ctx => {
    ctx.save(); ctx.lineJoin = 'round';
    for (const [w, c] of [[46, coat.edge[0]], [22, coat.edge[1]]]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(shape); }
    ctx.fillStyle = coat.floor; ctx.fill(shape); ctx.clip(shape);
    for (const b of blots) { ctx.fillStyle = b.light ? coat.light : coat.dark; ctx.beginPath(); ctx.ellipse(b.x + b.dx, b.y + b.dy, b.r, b.r * 0.5, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  };
}

// coat: the name of one of COATS
export function paintGround(map, layout, name = 'dry') {
  const coat = COATS[name];
  const AREA = around(layout), c = keep(AREA.w * DETAIL, AREA.h * DETAIL, g => paintLand(g, map, layout, coat, AREA));
  return {
    // mirrored on both sides, for windows much wider than the map. from, to: what can be seen of it, from left to right
    draw(ctx, from = -Infinity, to = Infinity) {
      ctx.drawImage(c, AREA.x, AREA.y, AREA.w, AREA.h);
      for (const edge of [AREA.x, AREA.x + AREA.w]) { if (edge === AREA.x ? from > edge : to < edge) continue; ctx.save(); ctx.translate(edge, 0); ctx.scale(-1, 1); ctx.drawImage(c, edge === AREA.x ? 0 : -AREA.w, AREA.y, AREA.w, AREA.h); ctx.restore(); }
    },
    name, HORIZON, soil: coat.soil, sky: coat.sky?.[0] ?? SKY,
  };
}
function paintLand(g, map, layout, coat, AREA) {
  const [high, low] = coat.sky ?? [SKY, '#f9e3a6'];
  g.scale(DETAIL, DETAIL); g.translate(-AREA.x, -AREA.y);
  const rnd = dice();      // the same plains every time

  const sky = g.createLinearGradient(0, AREA.y, 0, HORIZON);
  sky.addColorStop(0, high); sky.addColorStop(1, low);
  g.fillStyle = sky; g.fillRect(AREA.x, AREA.y, AREA.w, HORIZON - AREA.y + 2);
  for (const [color, base, high, step] of [[coat.hills[0], HORIZON + 2, 46, 210], [coat.hills[1], HORIZON + 4, 24, 130]]) {
    g.fillStyle = color; g.beginPath(); g.moveTo(AREA.x, base);
    for (let x = AREA.x; x < AREA.x + AREA.w; x += step) { const h = high * (0.4 + rnd() * 0.6); g.bezierCurveTo(x + step * 0.25, base - h, x + step * 0.7, base - h, x + step, base - h * 0.2); }
    g.lineTo(AREA.x + AREA.w, base + 4); g.lineTo(AREA.x, base + 4); g.fill();
  }
  const soil = g.createLinearGradient(0, HORIZON, 0, AREA.y + AREA.h);
  soil.addColorStop(0, coat.fade[0]); soil.addColorStop(0.2, coat.fade[1]); soil.addColorStop(1, coat.soil);
  g.fillStyle = soil; g.fillRect(AREA.x, HORIZON, AREA.w, AREA.h);

  clearing(map, layout, rnd, coat)(g);
  const tuft = (x, y, s, color) => {
    g.strokeStyle = color; g.lineWidth = 2.4 * s; g.lineCap = 'round';
    for (const a of [-0.55, -0.15, 0.25, 0.6]) { g.beginPath(); g.moveTo(x + a * 6 * s, y); g.quadraticCurveTo(x + a * 9 * s, y - 9 * s, x + a * 19 * s, y - 15 * s); g.stroke(); }
  };
  const spots = [];
  for (let i = 0; i < Math.round(TUFTS * AREA.w * AREA.h); i++) { const y = HORIZON + 16 + rnd() ** 1.3 * (AREA.y + AREA.h - HORIZON); spots.push([AREA.x + rnd() * AREA.w, y]); }
  for (const [x, y] of spots.sort((a, b) => a[1] - b[1])) {
    const inside = layout.hexAt(x, y) >= 0, near = (y - HORIZON) / 420;
    if (inside) { if (rnd() < 0.4) tuft(x, y, 0.55, coat.inside); } else tuft(x, y, 0.5 + Math.min(1, near) * 0.75, coat.tufts[rnd() < 0.5 ? 0 : 1]);
  }
}

const FOOT = 28, LOW = 12;      // how far below the middle of its place a solid thing stands, and a burrow is
// What the stampede does to them. cracks: how close to breaking it is, 0 to 1. broken: only what is left of it lies there. caved: a burrow that fell in
const WHOLE = { cracks: 0, broken: false, caved: false };

// Things on the map. `hit` makes them react. area: which one it is, because some only have a few looks. small: there is little room over the ground, so nothing on it is very tall
export function createProps(map, layout, small, area) {
  const make = (kind, hex) => ({ kind, hex, ...layout.spot(hex), z: 0, jolt: 0, dir: 1, phase: rand(0, TAU), stir: 0, fade: 1, look: null, ...WHOLE });
  const solids = map.solids.length, all = [...map.boulders.map(b => make('boulder', b)), ...map.trees.map(t => make('tree', t)), ...map.stones.map(t => make('stone', t)), ...map.burrows.map(b => make('burrow', b))];
  const props = {
    all,
    at: hex => all.find(p => p.hex === hex),
    // each one gets another look, and is in one piece again
    dress() { const looks = deal(all.map(p => p.kind), { small, of: kind => looksOf(kind, area) }); all.forEach((p, i) => { p.look = looks[i]; Object.assign(p, WHOLE); }); },
    // the boulders first, then the trees and then the small stones. Without a list, back to where they were at the start
    stand(list = map.solids) { for (let i = 0; i < solids; i++) Object.assign(all[i], { hex: list[i], z: 0, ...layout.spot(list[i]) }); },
    // trees turn see-through while someone stands behind them
    update(dt, actors = []) { for (const p of all) {
      if (p.kind === 'tree' && !p.broken) { const { tall, half } = p.look, hides = actors.some(a => Math.abs(a.x - p.x) < half + 32 && a.y < p.y - 4 && a.y > p.y - tall * 0.85); p.fade += ((hides ? 0.45 : 1) - p.fade) * (1 - Math.exp(-dt / 120)); } p.jolt *= Math.exp(-dt / 190); p.stir = Math.max(0, p.stir - dt); p.phase += dt / 1000; } },
  };
  props.dress();
  return props;
}

// whether it lies on the ground, and anybody can stand on it
export const flat = p => p.kind === 'burrow' || p.broken;

// The way a crack goes, from the top of a thing 100 tall and 100 wide. The first ones show first
const CRACKS = ['M4-78L-8-58 6-42-6-22', 'M-8-58L-30-46-34-28M6-42L28-34 24-14', 'M-6-22L-18-10M28-34L40-46M-34-28L-46-14'];
function cracks(ctx, p, wide, tall) { ctx.save(); ctx.scale(wide / 100, tall / 100); CRACKS.slice(0, Math.ceil(p.cracks * CRACKS.length)).forEach(d => { line(ctx, '#1d0f08', 6, d); }); ctx.restore(); }
// what is left of it: a stump, or bits of stone
function rubble(ctx, p) {
  const { look: { bits, half }, kind } = p, k = kind === 'tree' ? 1 : Math.min(1, half / 66);
  if (kind === 'tree') { oval(ctx, '#2a150b30', 0, 3, 30, 10); fill(ctx, '#6b4527', 'M-17-13L-9-22-4-14 3-25 9-15 16-20 18 0Q0 8-19 0z'); fill(ctx, '#8d6238', 'M-17-13L-9-22-4-14 0-19V4Q-12 4-19 0z'); }
  for (const [x, y, s] of [[-34, -4, 0.9], [-14, 7, 1.1], [16, 4, 1], [36, -5, 0.8], [2, -10, 0.7]]) { ctx.save(); ctx.translate(x * k, y * k); ctx.scale(s * k, s * k); oval(ctx, '#2a150b30', 2, 5, 15, 5); if (kind === 'tree') fill(ctx, bits[1] ?? bits[0], 'M-12 2Q-4-8 12-2 4 6-12 2z'); else { fill(ctx, bits[1], 'M-13 4L-9-7 3-11 13-4 11 5-1 8z'); fill(ctx, bits[0], 'M-9-7L3-11 5-3-6-1z'); } ctx.restore(); }
}

export function drawProp(ctx, p) {
  const look = p.look ??= deal([p.kind])[0], shake = Math.sin(p.phase * 46) * p.jolt;
  ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = p.fade;
  if (flat(p)) { ctx.translate(p.stir > 0 ? Math.sin(p.phase * 60) * 1.6 : 0, LOW); if (p.broken) { ctx.translate(0, 10); rubble(ctx, p); } else { const { body, box } = p.caved ? CAVED : look; stamp(ctx, body, box); } ctx.restore(); return; }
  ctx.translate(0, FOOT); look.ground(ctx);
  if (p.kind !== 'tree') { ctx.translate(shake * 5, -p.z); stamp(ctx, look.body, look.box); if (p.cracks) cracks(ctx, p, look.half * 1.5, look.tall); }
  else {
    const sway = Math.sin(p.phase * 1.1) * 0.018 + shake * 0.14 + p.dir * p.jolt * 0.06;
    ctx.translate(0, -p.z); ctx.rotate(sway * 0.4); stamp(ctx, look.trunk, look.box); if (p.cracks) cracks(ctx, p, 34, 62);
    if (look.crown) { const [x, y] = look.pivot; ctx.translate(x, y); ctx.rotate(sway); ctx.translate(-x, -y); stamp(ctx, look.crown, look.box); }
  }
  ctx.restore();
}
