// Draws the map that goes between everything: the land, with its trees, water and brambles, the road, a mark for every
// place on it, the lands of what is off the road, and the ship over one of them. It decides nothing: ui/map.js tells it where the camera is and what is open.
import { drawShip, VIOLET, DEEP, GLOW } from './visitor.js';
import { stamp } from './stamp.js';
import { LOOKS, deal } from './things/index.js';
import { TREES } from './things/trees.js';
import { GRASS, FLOWERS, bed } from './things/meadow.js';
import { BRAMBLES } from './things/brambles.js';
import { rolling, bounce } from './brambles.js';
import { pond, river, cattails, lilies, steppingStone } from './things/water.js';
import { oval, fill } from './things/brush.js';
import { WIDE, HEX, SLANT } from './layout.js';
import { icon } from '../ui/icons.js';
import { createAreas } from './areas.js';
import { TAU, dice, clamp, mix } from '../core/math.js';
import { NODES, ROAD, HERDS } from '../core/road.js';
import { AREAS as GROUNDS } from '../rules/index.js';

const STEP = 230, ACROSS = 150;
// The fights with brambles have them around, and one that rolls by. Where, from the middle of the mark: on a tall screen the race is right beside it
const BRIARS = NODES.filter(n => GROUNDS[HERDS[n.id]?.area]?.brambles), ROLL = { far: 190, lasts: 5, aside: 0.4, hops: 6 };
const THORNS = { wide: { rest: [[-62, 100], [-198, -31], [10, -148], [42, 99]], roll: 112 }, tall: { rest: [[-78, -108], [-68, -185], [-86, -32]], roll: -138 } };
const byId = Object.fromEntries(NODES.map(n => [n.id, n]));
// Who is where, as [species, s, a, what it does, size]. The wild area is a land of its own, with its own ground
export const LAND = 0.55;
const TOWN = [[-1.05, 0.95], [-0.7, 1.25], [-1.45, 1.15], [-0.15, 0.95]];
const RESIDENTS = [
  ['bison', -1.2, -0.75, 'roam'], ['bison', -0.85, -1.1, 'roam'], ['bison', -1.65, -0.5, 'roam'], ['bison', -1.45, -1.25, 'roam', 0.6], ['bison', -0.2, -0.95, 'sleep'],
  ['bison', -2.3, 0.2, 'roam'], ['bison', 0.15, -0.55, 'roam'], ['bison', -2.0, -1.2, 'roam'], ['bison', -0.95, 0.1, 'roam'],
  ['dog', -1.05, 0.82, 'roam'], ['dog', -0.62, 1.15, 'roam'], ['dog', -1.4, 0.95, 'roam'], ['dog', -0.2, 0.75, 'roam'], ['dog', -1.7, 1.3, 'roam', 0.6], ['dog', 0.2, 0.55, 'roam'],
  ['bird', -1.8, -0.1, 'fly'], ['bird', -0.45, -0.45, 'fly'], ['bird', -2.6, 0.9, 'fly'],
];
const WAITING = [
  ['bison', 1.75, -0.95, 'sleep'], ['dog', 2.85, 0.85, 'stand'], ['bison', 4.7, -0.75, 'graze'], ['bird', 6.75, -0.95, 'stand'], ['dog', 8.6, 1.0, 'stand'], ['bison', 10.9, -0.85, 'graze'],
];
// Ponds as [s, a, how many places, lilies and cattails or not]. The river crosses the road at `s`, where there are stones to step on
const PONDS = [[-2.35, 0.3, 3, true], [1.75, -1.6, 2, false], [8.75, 1.45, 3, true], [9.9, 1.25, 2, true]];
const RIVER = 7.7, CROSSING = -0.025;
// past here the ground turns to stone, on the way to the boss
const STONY = 10.45;
const AREAS = ['unknown', 'dummy', 'race'];
const TINTS = { unknown: ['#9a6a4a40', '#8a5a5a55', '#6d4a6a66'], dummy: ['#7a8a5a40', '#4f7f7055', '#2f6a7066'], race: ['#c0702a40', '#b8582c55', '#a0432a66'] };
const BARE = [TREES.cottonBare, TREES.oakBare, TREES.oakLeaning];
// How far the land goes on past what is usually seen, for screens that are zoomed out or of an odd shape. s from and to, a either way
const BEYOND = { from: -9, to: 20, across: 8.5 };
// ponds out there, and one past the anomaly, which the camera leans to
const FAR_PONDS = [[3.0, -3.55, 2, true], [-4.6, -2.8, 3, true], [0.6, 4.3, 2, false], [5.4, 4.6, 3, true], [10.2, -4.4, 2, true], [13.8, 1.8, 3, false], [2.2, -5.9, 3, true]];
// loose stones to walk over
const pebbles = c => { for (const [x, y, s] of [[-26, -6, 0.8], [14, -10, 0.6], [30, 6, 0.95], [-6, 10, 1.15], [-36, 12, 0.5], [44, -6, 0.4]]) { c.save(); c.translate(x, y); c.scale(s, s); oval(c, '#2a150b30', 2, 8, 19, 6); fill(c, '#7d6a5c', 'M-17 6L-12-9 3-14 16-5 15 7-1 11z'); fill(c, '#5c4a3f', 'M3-14L16-5 15 7-1 11 6-3z'); fill(c, '#a8968a', 'M-12-9L3-14 6-3-8-1z'); c.restore(); } };
// grass and flowers: a few designs of each, drawn over and over
const GREENS = [GRASS.sweet(5), GRASS.sweet(12), GRASS.tall(14), GRASS.tall(3), ...Object.keys(FLOWERS).map((k, i) => bed([k], 3 + i)), bed(['blazingStar', 'sunflower'], 6), bed(['butterflyWeed', 'yarrow'], 9)];
const PATCH = [70, 70, 98, 36];
const bank = a => RIVER + Math.sin((a - CROSSING) * 2.2) * 0.14;

// how much room each mark takes
export const radius = n => (n.type === 'race' || n.type === 'dummy' ? 58 : n.type === 'boss' ? 62 : n.type === 'hard' ? 40 : n.type === 'wild' ? 42 : n.type === 'anomaly' ? 58 : 34);

export function createRoadmap() {
  const areas = createAreas(), MODES = ['dummy', 'race'];
  let last = 0;
  let things = [], patches = [], around = [], tufts = [], flowers = [], waters = [], tall = false;
  // the road goes to the right on a wide screen, and up on a tall one
  const spot = (s, a) => (tall ? { x: a * ACROSS * 0.78, y: -s * STEP * 0.8 } : { x: s * STEP, y: a * ACROSS });
  const pos = n => spot(n.s, n.a);
  const images = {};
  function symbol(c, name, x, y, size, color) {
    const key = name + color;
    if (!images[key]) { images[key] = new Image(); images[key].src = 'data:image/svg+xml,' + encodeURIComponent(icon(name).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" color="${color}" `)); }
    if (images[key].complete) c.drawImage(images[key], x - size / 2, y - size / 2, size, size);
  }

  // how far along the road a point is, in steps
  const stepOf = p => (tall ? -p.y / (STEP * 0.8) : p.x / STEP);
  const near = (a, b, far) => Math.hypot(a.x - b.x, (a.y - b.y) * 0.8) < far;
  const wet = (x, y) => waters.some(w => w.draw.has(x, y));
  let roads = [];

  // Everything that doesn't move, scattered again when the screen is turned. It is the same every time, and every look there is turns up somewhere
  function grow() {
    const rnd = dice(7), pick = list => list[Math.floor(rnd() * list.length)];
    const deck = list => { let left = []; return () => { if (!left.length) left = [...list]; return left.splice(Math.floor(rnd() * left.length), 1)[0]; }; };
    const tree = deck(LOOKS.tree), bare = deck(BARE), stone = deck(LOOKS.boulder), hole = deck(LOOKS.burrow), bramble = deck(BRAMBLES), green = deck(GREENS);
    const banks = [];
    waters = [...PONDS, ...FAR_PONDS].map(([s, a, n, leafy]) => {
      const at = spot(s, a), places = [[0, 0], [1, 0], [0, 1]].slice(0, n).map(([q, r]) => ({ x: at.x + (q + r / 2) * WIDE, y: at.y + r * HEX * 1.5 * SLANT }));
      banks.push(...places);
      return { draw: pond(places, { glints: n * 4, seed: n + 2 }), green: leafy && places[0] };
    });
    const bends = []; for (let a = -BEYOND.across; a <= BEYOND.across; a += 0.425) bends.push(spot(bank(a), a));
    banks.push(...bends);
    waters.push({ draw: river(bends) });
    roads = []; for (const n of NODES) { const i = ROAD.indexOf(n), from = n.from ? byId[n.from] : ROAD[i - 1]; if (from) for (let q = 0; q < 1; q += 0.08) roads.push(spot(mix(from.s, n.s, q), mix(from.a, n.a, q))); }
    const lived = [...RESIDENTS, ...WAITING].map(r => spot(r[1], r[2])), nodes = NODES.map(pos), strange = pos(byId.unknown), others = AREAS.map(id => pos(byId[id]));
    // far from the roads, the places, who lives there, the water and the anomaly's own ground
    const free = (p, far) => !roads.some(q => near(q, p, far)) && !nodes.some(q => near(q, p, far)) && !lived.some(q => near(q, p, far - 30)) && !banks.some(q => near(q, p, far + 25)) && !others.some(q => near(q, p, 290));
    const anywhere = () => spot(-3.5 + rnd() * 17, -3.2 + rnd() * 6.4);
    things = []; patches = []; tufts = [];
    const apart = (p, far) => !things.some(q => Math.hypot(q.x - p.x, q.y - p.y) < far);
    for (let i = 0; i < 900 && things.length < 9; i++) { const p = anywhere(); if (stepOf(p) > LAND && free(p, 110) && apart(p, 420)) things.push({ ...p, kind: 'bramble', look: bramble() }); }
    for (let i = 0; i < 2500 && things.length < 85; i++) {
      const p = anywhere(), stony = stepOf(p) > STONY, r = rnd();
      const kind = stony ? (r < 0.75 ? 'boulder' : 'tree') : r < 0.55 ? 'tree' : r < 0.8 ? 'boulder' : 'burrow';
      if (free(p, 125) && apart(p, stony ? 100 : 130)) things.push({ ...p, kind, look: kind === 'tree' ? (stony ? bare() : tree()) : kind === 'boulder' ? stone() : hole(), phase: rnd() * 6 });
    }
    // stony ground has its own litter, and hardly any grass
    for (let i = 0; i < 1500 && patches.length < 34; i++) { const p = spot(STONY + rnd() * 3, -2.6 + rnd() * 5.2); if (free(p, 80) && apart(p, 80) && !patches.some(q => near(q, p, 95))) patches.push({ ...p, draw: pebbles, size: 0.6 + rnd() * 0.6, flip: rnd() < 0.5 ? -1 : 1 }); }
    // grass and flowers, in clumps of one to three
    for (let i = 0, grown = 0; i < 2500 && grown < 46; i++) {
      const first = anywhere(); if (stepOf(first) > STONY || !free(first, 85) || !apart(first, 90) || patches.some(q => near(q, first, 190))) continue;
      const draw = green(); grown++;
      for (let k = 0, n = 1 + Math.floor(rnd() * 3); k < n; k++) { const p = k ? { x: first.x + (rnd() - 0.5) * 150, y: first.y + (rnd() - 0.5) * 80 } : first; if (!k || (free(p, 75) && apart(p, 80))) patches.push({ ...p, draw }); }
    }
    beyond(rnd, { free, apart, patched: (p, far) => !patches.some(q => near(q, p, far)), tree, bare, stone, hole, bramble, green });
    // around those fights, instead of whatever grew there
    for (const n of BRIARS) {
      const at = pos(n), ring = THORNS[tall ? 'tall' : 'wide'].rest.map(([x, y]) => ({ x: at.x + x, y: at.y + y })).filter(p => !damp(p.x, p.y) && !lived.some(q => near(q, p, 60)));
      things = things.filter(q => !ring.some(p => near(p, q, 95))); patches = patches.filter(q => !ring.some(p => near(p, q, 70)));
      ring.forEach((p, i) => things.push({ ...p, kind: 'bramble', look: BRAMBLES[i % 2] }));
    }
    for (const [s, a] of TOWN) things.push({ ...spot(s, a), kind: 'burrow', look: hole(), phase: 0 });
    things.sort((a, b) => a.y - b.y); patches.sort((a, b) => a.y - b.y);
    flowers = [];
    for (let i = 0; i < 260; i++) flowers.push({ ...spot(-3.5 + rnd() * 3.9, -3 + rnd() * 6), c: pick(['#fff3d6', '#e8d35a', '#e98aa5']) });
    for (let i = 0; i < 850; i++) { const s = -4 + rnd() * 18, p = spot(s, -3.5 + rnd() * 7); if (s < STONY || rnd() < 0.2) tufts.push({ ...p, s: 0.5 + rnd() * 0.6, green: s < LAND }); }
    for (let i = 0; i < 2600; i++) {
      const s = BEYOND.from + rnd() * (BEYOND.to - BEYOND.from), a = (rnd() * 2 - 1) * BEYOND.across, p = spot(s, a);
      if (s > -3.5 && s < 14 && Math.abs(a) < 3.5) continue;
      if (s < LAND && i % 3 === 0) flowers.push({ ...p, c: pick(['#fff3d6', '#e8d35a', '#e98aa5']) });
      else if (s < STONY || rnd() < 0.2) tufts.push({ ...p, s: 0.5 + rnd() * 0.6, green: s < LAND });
    }
    shuffle();
  }
  // Trees, stones, burrows and greenery where the camera doesn't usually look: past the anomaly first, then all around
  function beyond(rnd, { free, apart, patched, tree, bare, stone, hole, bramble, green }) {
    const centers = AREAS.map(id => pos(byId[id]));
    const stand = (p, kind) => { const stony = stepOf(p) > STONY; things.push({ ...p, kind, look: kind === 'tree' ? (stony ? bare() : tree()) : kind === 'boulder' ? stone() : kind === 'bramble' ? bramble() : hole(), phase: rnd() * 6 }); };
    const any = () => { const r = rnd(); return r < 0.5 ? 'tree' : r < 0.75 ? 'boulder' : r < 0.9 ? 'burrow' : 'bramble'; };
    const grow = (p, far) => { if (stepOf(p) <= STONY && free(p, 75) && apart(p, 85) && patched(p, far)) { patches.push({ ...p, draw: green() }); return true; } return false; };
    // the far side of the anomaly, outside the ring that stands around it
    let sa = 0, aa = 0;
    const past = () => spot(sa - 2 + rnd() * 4, aa + Math.sign(aa) * (0.45 + rnd() * 1.9));
    const clear = p => !centers.some(q => near(q, p, 235)) && !damp(p.x, p.y) && !roads.some(q => near(q, p, 110));
    for (const id of AREAS) { ({ s: sa, a: aa } = byId[id]);
      for (let i = 0, n = 0; i < 900 && n < 14; i++) { const p = past(); if (clear(p) && apart(p, 130)) { stand(p, any()); n++; } }
      for (let i = 0, n = 0; i < 900 && n < 14; i++) { const p = past(); if (clear(p) && grow(p, 100)) n++; }
    }
    // and on every side, about as thick as near the road
    const out = () => { for (;;) { const s = BEYOND.from + rnd() * (BEYOND.to - BEYOND.from), a = (rnd() * 2 - 1) * BEYOND.across; if (s < -3.5 || s > 13.5 || Math.abs(a) > 3.2) return spot(s, a); } };
    for (let i = 0, n = 0; i < 6000 && n < 230; i++) { const p = out(); if (free(p, 110) && apart(p, 135)) { stand(p, stepOf(p) > STONY ? (rnd() < 0.75 ? 'boulder' : 'tree') : any()); n++; } }
    for (let i = 0, n = 0; i < 4000 && n < 130; i++) if (grow(out(), 150)) n++;
    for (let i = 0, n = 0; i < 1500 && n < 60; i++) { const p = spot(STONY + rnd() * (BEYOND.to - STONY), (rnd() * 2 - 1) * BEYOND.across); if (stepOf(p) > 13.5 || Math.abs(tall ? p.x / (ACROSS * 0.78) : p.y / ACROSS) > 2.6) if (free(p, 80) && apart(p, 80) && patched(p, 95)) { patches.push({ ...p, draw: pebbles, size: 0.6 + rnd() * 0.6, flip: rnd() < 0.5 ? -1 : 1 }); n++; } }
  }
  // in the water or too close to its edge
  const damp = (x, y) => [[0, 0], [-45, 0], [45, 0], [0, -26], [0, 26]].some(([dx, dy]) => wet(x + dx, y + dy));
  // What stands around the anomaly is never the same twice, like the ground of a fight
  function shuffle() {
    around = AREAS.flatMap(standAround).sort((a, b) => a.y - b.y);
  }
  function standAround(id) {
    const kinds = ['tree', 'tree', 'boulder', 'boulder', 'burrow', 'burrow'].sort(() => Math.random() - 0.5), looks = deal(kinds), at = pos(byId[id]), wider = id === 'race' ? 1.35 : 1;
    // all around it but on the side the road comes from
    const from = tall ? 0 : Math.PI / 2, step = (TAU - 1.7) / (kinds.length - 1);
    return kinds.map((kind, i) => { const a = from + 0.85 + i * step + (Math.random() - 0.5) * 0.3, far = (175 + Math.random() * 45) * wider; return { x: at.x + Math.cos(a) * far * (tall ? 0.8 : 1.15), y: at.y + Math.sin(a) * far * (tall ? 1.05 : 0.75), kind, look: looks[i], phase: Math.random() * 6 }; }).filter(p => !damp(p.x, p.y) && !roads.some(q => near(q, p, 95)) && !NODES.some(n => near(pos(n), p, n.from ? 60 : 120)) && !(id === 'dummy' && p.x < at.x && p.y > at.y - 60 && p.y < at.y + 150) && !(id === 'dummy' && Math.abs(p.x - at.x) < 90 && p.y > at.y));
  }

  // --- what one frame draws. f: { ctx, K, W, H, t, calm, toScreen } ---
  function land({ ctx, K, toScreen }) {
    const edge = []; for (let a = -12; a <= 12; a += 0.2) edge.push(toScreen(spot(LAND + Math.sin(a * 2.3) * 0.11 + Math.sin(a * 5.3) * 0.05, a)));
    const far = [toScreen(spot(-30, 12)), toScreen(spot(-30, -12))];
    ctx.beginPath(); for (const p of [...edge, ...far]) ctx.lineTo(p.x, p.y); ctx.closePath();
    ctx.lineJoin = 'round'; ctx.lineWidth = 26 * K; ctx.strokeStyle = '#cdb744'; ctx.stroke(); ctx.fillStyle = '#9aae45'; ctx.fill();
    ctx.save(); ctx.clip();
    for (let i = 0; i < 40; i++) { const p = toScreen(spot(-3.4 + (i * 0.67) % 3.8, -2.6 + (i * 1.93) % 5.2)); ctx.fillStyle = i % 2 ? '#a9bc4e80' : '#86993880'; ctx.beginPath(); ctx.ellipse(p.x, p.y, (50 + i * 13 % 60) * K, (24 + i * 7 % 26) * K, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  // gray and bare ground around the boss, and the anomaly's own patch, where nothing grows as it should
  function rock({ ctx, K, toScreen }) {
    const edge = []; for (let a = -12; a <= 12; a += 0.2) edge.push(toScreen(spot(STONY + Math.sin(a * 2.9) * 0.14 + Math.sin(a * 6.1) * 0.07, a)));
    ctx.beginPath(); for (const p of [...edge, toScreen(spot(40, 12)), toScreen(spot(40, -12))]) ctx.lineTo(p.x, p.y); ctx.closePath();
    ctx.lineJoin = 'round'; ctx.lineWidth = 26 * K; ctx.strokeStyle = '#c08f3c'; ctx.stroke(); ctx.fillStyle = '#a89274'; ctx.fill();
    ctx.save(); ctx.clip();
    for (let i = 0; i < 40; i++) { const p = toScreen(spot(STONY + (i * 0.53) % 3, -2.8 + (i * 1.71) % 5.6)); ctx.fillStyle = i % 2 ? '#b7a38680' : '#90796080'; ctx.beginPath(); ctx.ellipse(p.x, p.y, (40 + i * 17 % 70) * K, (20 + i * 11 % 28) * K, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
    for (const id of AREAS) {
      const at = toScreen(pos(byId[id])), big = id === 'race' ? 1.12 : 1;
      [[285, 180], [235, 148], [170, 106]].forEach(([w, h], n) => {
        ctx.fillStyle = TINTS[id][n]; ctx.beginPath();
        for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 1 + Math.sin(a * 5 + w) * 0.06 + Math.sin(a * 9) * 0.04; ctx.lineTo(at.x + Math.cos(a) * w * r * big * K, at.y + Math.sin(a) * h * r * big * K); }
        ctx.fill();
      });
    }
  }
  function ground(f) {
    const { ctx, K, W, H, toScreen } = f;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#eebf55'); g.addColorStop(0.35, '#e5a62a'); g.addColorStop(1, '#dd9b20'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    land(f); rock(f);
    for (const x of flowers) { const p = toScreen(x); ctx.fillStyle = x.c; ctx.beginPath(); ctx.arc(p.x, p.y, 3 * K, 0, TAU); ctx.fill(); }
    ctx.lineCap = 'round'; ctx.lineWidth = 2.4 * K;
    for (const u of tufts) { const p = toScreen(u), s = u.s * K; if (p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) continue; ctx.strokeStyle = u.green ? '#738a2e' : '#c4861a'; for (const a of [-0.55, -0.15, 0.25, 0.6]) { ctx.beginPath(); ctx.moveTo(p.x + a * 6 * s, p.y); ctx.quadraticCurveTo(p.x + a * 9 * s, p.y - 9 * s, p.x + a * 19 * s, p.y - 15 * s); ctx.stroke(); } }
    f.onMap(() => { for (const x of patches) { const p = toScreen(x); if (p.x < -90 || p.x > W + 90 || p.y < -50 || p.y > H + 120) continue; ctx.save(); ctx.translate(x.x, x.y); ctx.scale(0.72 * (x.size ?? 1) * (x.flip ?? 1), 0.72 * (x.size ?? 1)); stamp(ctx, x.draw, PATCH); ctx.restore(); } });
  }
  function path({ ctx, K, toScreen }, a, b, open) {
    const p = toScreen(pos(a)), q = toScreen(pos(b)), bend = tall ? [{ x: p.x, y: (p.y + q.y) / 2 }, { x: q.x, y: (p.y + q.y) / 2 }] : [{ x: (p.x + q.x) / 2, y: p.y }, { x: (p.x + q.x) / 2, y: q.y }];
    const line = (w, c, dash = []) => { ctx.lineWidth = w * K; ctx.strokeStyle = c; ctx.setLineDash(dash.map(d => d * K)); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.bezierCurveTo(bend[0].x, bend[0].y, bend[1].x, bend[1].y, q.x, q.y); ctx.stroke(); ctx.setLineDash([]); };
    ctx.lineCap = 'round';
    if (open) { line(30, '#c98718'); line(20, '#fbe2a0'); line(4, '#c98718', [4, 18]); }
    else { line(30, '#d2961f'); line(8, '#a86d17', [1, 20]); }
  }
  // f.onMap draws in the map's own measure
  function water(f) {
    f.onMap(() => {
      for (const w of waters) { w.draw(f.ctx); if (w.green) { lilies(f.ctx, w.green.x + 14, w.green.y + 16); cattails(f.ctx, w.green.x - 38, w.green.y + 26, 0.85); } }
      const at = spot(RIVER, CROSSING);
      for (let i = -2; i <= 2; i++) steppingStone(f.ctx, at.x + (tall ? i % 2 * 6 : i * 23), at.y + 10 + (tall ? i * 21 : i % 2 * 5), 0.9);
    });
  }

  function disc(ctx, x, y, r, top, side) {
    ctx.fillStyle = '#2a150b40'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.45, r * 1.12, r * 0.52, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = side; ctx.beginPath(); ctx.ellipse(x, y + r * 0.2, r, r * 0.64, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = top; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.64, 0, 0, TAU); ctx.fill();
  }
  const ring = (ctx, x, y, rx, ry, color, w) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.stroke(); };
  function letter(ctx, s, x, y, size, color) { ctx.fillStyle = color; ctx.font = `400 ${size}px "Alfa Slab One",serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); }
  function padlock(ctx, x, y, r, color) { symbol(ctx, 'lock', x, y, r * 0.95, color); }
  function flag({ ctx, K, t, calm }, x, y, color, phase) {
    const w = calm ? 0 : Math.sin(t * 4 + phase * 3) * 3 * K;
    ctx.strokeStyle = '#2a150b'; ctx.lineWidth = 3.5 * K; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 46 * K); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y - 46 * K); ctx.quadraticCurveTo(x + 14 * K, y - 50 * K + w, x + 30 * K, y - 38 * K + w); ctx.quadraticCurveTo(x + 14 * K, y - 36 * K, x, y - 28 * K); ctx.fill();
  }
  // news: it has just opened, and nobody has looked at it
  function badge(ctx, x, y, K) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 16 * K, 0, TAU); ctx.fill(); ring(ctx, x, y, 16 * K, 16 * K, '#dd3516', 3 * K); letter(ctx, '!', x, y + K, 21 * K, '#dd3516'); }

  // Claws count how hard it is. A hard one is a taller, dark stone with a gold rim. The boss is a ring of horns around it, with a red light
  function harder({ ctx, K, t, calm }, boss, x, y, r, shut) {
    const horns = front => {
      for (let i = 0; i < 8; i++) {
        const a = (i + 0.5) / 8 * TAU, hx = x + Math.cos(a) * r * 1.22, hy = y + Math.sin(a) * r * 0.78;
        if (Math.sin(a) > 0 !== front) continue;
        const lean = Math.cos(a) * r * 0.22;
        ctx.fillStyle = '#f1e3c4'; ctx.strokeStyle = '#5c472a'; ctx.lineWidth = 2 * K; ctx.beginPath(); ctx.moveTo(hx - r * 0.11, hy); ctx.quadraticCurveTo(hx - r * 0.02, hy - r * 0.42, hx + lean, hy - r * 0.62); ctx.quadraticCurveTo(hx + r * 0.16, hy - r * 0.32, hx + r * 0.11, hy); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    };
    if (boss) {
      const beat = calm ? 0.5 : 0.5 + Math.sin(t * 3) * 0.5, g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 2.2);
      g.addColorStop(0, `rgba(221,53,22,${0.55 + beat * 0.25})`); g.addColorStop(1, 'rgba(221,53,22,0)');
      ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.62); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, TAU); ctx.fill(); ctx.restore();
      disc(ctx, x, y + r * 0.22, r * 1.38, '#7a5a3a', '#54391f'); horns(false);
    }
    const cy = y - r * 0.08, n = boss ? 3 : 2, size = r * (boss ? 0.52 : 0.62);
    disc(ctx, x, cy, r, boss ? '#3a0d12' : shut ? '#7d5c56' : '#8e1f2c', boss ? '#1d0508' : shut ? '#553d39' : '#520e18');
    ring(ctx, x, cy, r * 0.82, r * 0.52, shut ? '#c9ab6a' : '#f3b62f', (boss ? 6 : 5) * K);
    if (shut) return padlock(ctx, x, cy, r, '#f0e2c4');
    for (let i = 0; i < n; i++) symbol(ctx, 'hit', x + (i - (n - 1) / 2) * size * 0.88, cy - (n === 3 && i === 1 ? size * 0.16 : 0), size, '#fff3d6');
    if (boss) horns(true);
  }

  // Something of the ship's kind came down here: rings pressed into the grass, a light that shouldn't be, and stones that won't stay down
  function anomaly({ ctx, t, calm }, p, k, s) {
    const shut = s === 'locked', q = calm || shut ? 0 : t, glow = shut ? '#b7a9d6' : GLOW;
    const oval = r => { ctx.beginPath(); ctx.ellipse(p.x, p.y, r * k, r * 0.52 * k, 0, 0, TAU); };
    oval(78); ctx.fillStyle = shut ? '#5d4d7855' : '#22124f66'; ctx.fill();
    oval(50); ctx.fillStyle = shut ? '#5d4d7899' : '#22124fcc'; ctx.fill();
    ctx.strokeStyle = glow; ctx.lineWidth = 4 * k;
    for (const [r, dash, speed] of [[74, [26, 16], 14], [55, [6, 12], -26], [28, [34, 10], 40]]) { ctx.setLineDash(dash.map(d => d * k)); ctx.lineDashOffset = q * speed * k; oval(r); ctx.stroke(); }
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
    const up = 52 * k + Math.sin(q * 2) * 6 * k;
    if (!shut) {
      const g = ctx.createRadialGradient(p.x, p.y - up, 0, p.x, p.y - up, 62 * k); g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, GLOW); g.addColorStop(0.5, '#5a35d6aa'); g.addColorStop(1, '#5a35d600');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y - up, 62 * k, 0, TAU); ctx.fill();
      for (let i = 0; i < 9; i++) { const u = (q * 0.35 + i / 9) % 1; ctx.globalAlpha = 1 - u; ctx.fillStyle = GLOW; ctx.beginPath(); ctx.arc(p.x + Math.sin(i * 2.4) * 58 * k, p.y + Math.cos(i * 1.7) * 18 * k - u * 110 * k, 3 * k, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i < 3; i++) {
      const a = q * 0.7 + i * TAU / 3, x = p.x + Math.cos(a) * 66 * k, y = p.y + Math.sin(a) * 26 * k - (shut ? 4 : 30 + Math.sin(q * 2.3 + i * 2) * 12) * k, r = (11 - i * 2) * k;
      ctx.fillStyle = '#8b8d86'; ctx.beginPath(); ctx.moveTo(x - r, y + r * 0.3); ctx.lineTo(x - r * 0.3, y - r); ctx.lineTo(x + r, y - r * 0.4); ctx.lineTo(x + r * 0.7, y + r * 0.7); ctx.closePath(); ctx.fill();
    }
    if (shut) padlock(ctx, p.x, p.y - 8 * k, 44 * k, '#e9e2f5'); else letter(ctx, '?', p.x, p.y - up, 28 * k, DEEP);
    if (s === 'new') badge(ctx, p.x + 52 * k, p.y - 80 * k, k);
  }

  // s: what it is, one of the states of core/road.js. age: seconds since it changed
  function mark(f, n, s, age) {
    const { ctx, K, t, calm, toScreen } = f, p = toScreen(pos(n)), pop = age < 0.6 && !calm ? 1 + Math.sin(age / 0.6 * Math.PI) * 0.35 : 1;
    const hop = s === 'new' && !calm ? Math.abs(Math.sin(t * 3.4)) * 8 * K : 0, r = radius(n) * K * pop, y = p.y - hop;
    if (n.type === 'anomaly') return anomaly(f, p, K * pop, s);
    if (n.type === 'race' || n.type === 'dummy') { if (s === 'new') badge(ctx, p.x, p.y - 70 * K - hop, K * 1.3); if (s === 'won') flag(f, p.x, p.y + 12 * K, VIOLET, n.s); return; }
    if (s === 'new') for (let i = 0; i < 2; i++) { const q = calm ? 0.4 + i * 0.3 : (t * 0.8 + i * 0.5) % 1; ring(ctx, p.x, p.y, r * (1 + q), r * 0.64 * (1 + q), `rgba(255,255,255,${1 - q})`, 5 * K); }
    if (n.type === 'hard' || n.type === 'boss') harder(f, n.type === 'boss', p.x, y, r, s === 'locked');
    else if (n.type === 'wild' || n.type === 'training') {
      const shut = s === 'locked';
      disc(ctx, p.x, y, r, shut ? '#8d7aa8' : DEEP, shut ? '#5d4d78' : '#140a30');
      ring(ctx, p.x, y, r * 0.78, r * 0.5, shut ? '#c9bedb' : GLOW, 4 * K);
      if (shut) padlock(ctx, p.x, y, r, '#e9e2f5'); else symbol(ctx, n.type === 'wild' ? 'scan' : 'dummy', p.x, y, r * 0.8, GLOW);
    } else {
      const [top, side] = s === 'won' ? ['#4fae4a', '#2c6e2d'] : s === 'locked' ? ['#b59a72', '#8a7050'] : ['#e8481f', '#96240c'];
      disc(ctx, p.x, y, r, top, side);
      ring(ctx, p.x, y, r * 0.74, r * 0.47, '#ffffffa0', 3 * K);
      if (s === 'won') symbol(ctx, 'yes', p.x, y, r * 0.95, '#ffffff');
      else if (s === 'locked') padlock(ctx, p.x, y, r, '#5c472a');
      else symbol(ctx, HERDS[n.id]?.runs ? 'rush' : 'hit', p.x, y, r * 0.85, '#ffffff');
    }
    if (s === 'won') flag(f, p.x + r * 0.72, y - r * 0.1, n.type === 'training' ? VIOLET : '#3b8f3b', n.s);
    if (s === 'new') badge(ctx, p.x + r * 0.85, y - r * 1.05, K);
  }

  function thing({ ctx, K, W, H, t, calm, toScreen }, p) {
    const { look } = p, at = toScreen(p);
    if (at.x < -220 || at.x > W + 220 || at.y < -80 || at.y > H + 320) return;
    ctx.save(); ctx.translate(at.x, at.y); ctx.scale(K * 0.72, K * 0.72);
    if (p.kind === 'bramble') stamp(ctx, look.draw, look.box);
    else if (p.kind === 'burrow') stamp(ctx, look.body, look.box);
    else {
      look.ground(ctx);
      if (p.kind === 'boulder') stamp(ctx, look.body, look.box);
      else { stamp(ctx, look.trunk, look.box); if (look.crown) { const [x, y] = look.pivot; ctx.translate(x, y); ctx.rotate(calm ? 0 : Math.sin(t * 1.1 + p.phase) * 0.02); ctx.translate(-x, -y); stamp(ctx, look.crown, look.box); } }
    }
    ctx.restore();
  }

  // It comes down past the fight, like in it, and starts over. With the calm the player asked for, it rests there
  const passing = (n, { t, calm }) => { const at = pos(n), k = calm ? 0.62 : (t / ROLL.lasts) % 1; return { x: at.x + THORNS[tall ? 'tall' : 'wide'].roll + (k * 2 - 1) * ROLL.far * ROLL.aside, y: at.y + (k * 2 - 1) * ROLL.far, k, turn: k * ROLL.far * 2 / 38, lift: calm ? 0 : bounce(k * ROLL.hops) }; };
  function rolls({ ctx, K, toScreen }, p) {
    const at = toScreen(p);
    ctx.save(); ctx.globalAlpha = clamp(Math.min(p.k, 1 - p.k) * 9); ctx.translate(at.x, at.y); ctx.scale(K * 0.6, K * 0.6); rolling(ctx, p.turn, p.lift); ctx.restore();
  }

  // The ship over a node. at: where on the screen it is over. look: where it looks. beam: it has arrived, and lights what it is over
  function ship({ ctx, K, t, calm }, n, at, { tilt, look, mood, beam, moving }) {
    const k = clamp(K, 0.7, 1.1) * 0.66, bob = calm ? 0 : Math.sin(t * 2.1) * 5 * k;
    const aside = ['anomaly', 'race', 'dummy'].includes(n.type);
    const x = at.x - (aside ? { anomaly: 135, dummy: tall ? 150 : 215, race: tall ? 150 : 290 }[n.type] * k : 0), y = at.y - (n.type === 'boss' ? 160 : aside ? 75 : 112) * k - (radius(n) * K) * 0.4 + bob;
    if (beam) {
      const g = ctx.createLinearGradient(x, y + 20 * k, at.x, at.y); g.addColorStop(0, '#74f1ffc0'); g.addColorStop(1, '#74f1ff20');
      const wide = radius(n) * K * 0.95;
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 17 * k, y + 20 * k); ctx.lineTo(x + 17 * k, y + 20 * k); ctx.lineTo(at.x + wide, at.y); ctx.ellipse(at.x, at.y, wide, wide * 0.45, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
    }
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(calm ? 0 : tilt + Math.sin(t * 1.3) * 0.045);
    drawShip(ctx, { t, look, mood, lit: moving ? 1 : 0.4 });
    ctx.restore();
  }

  return {
    spot, pos, shuffle, wet,
    // nothing stands there, and it is dry
    clear: (x, y) => !damp(x, y) && !['dummy', 'race'].some(id => near(pos(byId[id]), { x, y }, 250)) && ![...things, ...around].some(p => near(p, { x, y }, p.kind === 'burrow' ? 55 : 62)),
    // tall: the road goes up. It gives back where the animals live and wait, as [species, x, y, what it does, size]
    lay(up) {
      tall = up; grow();
      const put = ([species, s, a, how, size]) => { const p = spot(s, a); return [species, p.x, p.y, how, size]; };
      return { wild: RESIDENTS.map(put), road: WAITING.map(put) };
    },
    // a point of the map is in the wild area
    wild: p => (tall ? -p.y / (STEP * 0.8) : p.x / STEP) < LAND,
    // f, and also: states, age(id), chosen, at: where the ship is, how: of the ship, life: of view/life.js
    draw(f) {
      const { ctx, K, states, toScreen, life, calm } = f;
      const origin = toScreen({ x: 0, y: 0 });
      f.onMap = draw => { ctx.save(); ctx.translate(origin.x, origin.y); ctx.scale(K, K); draw(); ctx.restore(); };
      ground(f);
      for (let i = 1; i < ROAD.length; i++) { const s = states[ROAD[i].id]; path(f, ROAD[i - 1], ROAD[i], s !== 'locked' && s !== 'soon'); }
      water(f);
      // the dummy and the race move, unless the player asked for calm
      areas.update(calm ? 0 : clamp(f.t - last, 0, 0.05), id => !['soon', 'locked'].includes(states[id]), pos(byId.dummy), pos(byId.race));
      last = f.t;
      f.onMap(() => { for (const id of MODES) areas.ground(ctx, id, pos(byId[id]), states[id], calm ? 0 : f.t); });
      // holes are in the ground, so whoever walks by is never behind one
      const standing = [...things, ...around];
      for (const p of standing) if (p.kind === 'burrow') thing(f, p);
      // far to near, so a tree in front of a node covers it
      const all = [...standing.filter(p => p.kind !== 'burrow').map(p => ({ y: p.y, draw: () => thing(f, p) })), ...BRIARS.map(n => passing(n, f)).map(p => ({ y: p.y, draw: () => rolls(f, p) })), ...NODES.map(n => ({ y: pos(n).y - (n.type === 'anomaly' ? 40 : 0), draw: () => mark(f, n, states[n.id], f.age(n.id)) })), ...MODES.flatMap(id => areas.standing(ctx, id, pos(byId[id]), states[id], calm ? 0 : f.t)).map(one => ({ y: one.y, draw: () => f.onMap(one.draw) })), ...life.list().map(c => ({ y: c.a.y, draw: () => f.onMap(() => life.draw(ctx, c)) }))];
      for (const one of all.sort((a, b) => a.y - b.y)) one.draw();
      f.onMap(() => life.drawBits(ctx));
      ship(f, byId[f.chosen], toScreen(f.at), f.how);
    },
  };
}
