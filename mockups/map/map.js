// A mockup of the map that would replace the main menu. It borrows the game's ship, beasts, symbols and trees, and nothing
// in it plays anything: fighting only asks how it went.
import { drawShip, VIOLET, DEEP, GLOW } from '../../game/src/view/visitor.js';
import { createPortraits } from '../../game/src/ui/portrait.js';
import { icon } from '../../game/src/ui/icons.js';
import { stamp } from '../../game/src/view/stamp.js';
import { LOOKS } from '../../game/src/view/things/index.js';
import { TAU, dice, clamp, mix, ease } from '../../game/src/core/math.js';
import { createMixer } from '../../game/src/audio/mixer.js';
import { createLife } from './life.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const portraits = createPortraits({ get: k => k === 'body' });
let muted = false; const heard = [];
const sound = createMixer({ get: k => (k === 'muted' ? muted : k === 'volume' ? 0.6 : false), listen: f => heard.push(f) });
const life = createLife({ play: (name, o) => sound.play(name, o) });

// Where everything is: `s` along the road, in steps, and `a` across it, from -1 to 1. Who is in each fight is copied from
// the fights being added. from: the node a side road leaves from
const times = (n, kind) => Array(n).fill(kind);
const NODES = [
  { id: 'wild', type: 'wild', name: 'Wild area', s: -0.35, a: 0, who: ['restless', 'scavenger', 'cheeky'] },
  { id: 'training', type: 'training', name: 'Training', s: 1.25, a: -0.5, who: ['dummy'] },
  { id: 'each', name: 'One of each', s: 2.2, a: 0.35, who: ['restless', 'wary', 'dominant'] },
  { id: 'colony', name: 'Colony', s: 3.2, a: -0.3, who: [...times(2, 'nimble'), ...times(4, 'territorial')] },
  { id: 'throwers', name: 'Throwers', level: 'hard', s: 4.2, a: 0.45, who: times(3, 'thrower') },
  { id: 'stampede', name: 'Stampede', s: 5.2, a: -0.3, who: times(5, 'restless') },
  { id: 'shelter', name: 'Refuge', level: 'hard', s: 6.2, a: 0.4, who: ['wary', 'wary', 'finisher', 'scavenger'] },
  { id: 'tricksters', name: 'Tricksters', s: 7.2, a: -0.35, who: ['cheeky', 'cheeky', 'dominant', 'dominant'] },
  // the end of the road. Nobody is told who is in it
  { id: 'boss', name: 'Boss', level: 'boss', s: 8.75, a: 0.05, who: ['dominant', 'dominant', 'dominant'] },
  // the random fights: off the road, where the ship's kind of thing has happened
  { id: 'anomaly', type: 'anomaly', name: 'Anomaly', s: 3.85, a: -0.95, from: 'colony', who: [null, null, null] },
  // room for what isn't built: at the ends of side roads, and further on
  { id: 'mode1', type: 'mode', s: 1.9, a: 1.15, from: 'training' },
  { id: 'mode2', type: 'mode', s: 5.9, a: -1.15, from: 'stampede' },
  { id: 'mode3', type: 'mode', s: 4.95, a: 1.2, from: 'throwers' },
];
const byId = Object.fromEntries(NODES.map(n => [n.id, n]));
const ROAD = NODES.filter(n => !n.from), FIGHTS = ROAD.filter(n => !n.type);

// --- progress. new: just opened, never looked at. open: seen, not won. won. locked ---
let caught = 6, state = {}, beaten = 0;
function progress(p) {
  const won = p === 'start' ? [] : p === 'mid' ? ['training', 'each', 'colony'] : ['training', ...FIGHTS.map(f => f.id)];
  caught = p === 'start' ? 2 : 6;
  state = Object.fromEntries(NODES.map(n => [n.id, n.type === 'wild' ? 'open' : n.type === 'mode' ? 'locked' : won.includes(n.id) ? 'won' : 'locked']));
  if (p === 'mid') { state.throwers = 'open'; state.stampede = 'new'; }
  state.anomaly = p === 'start' ? 'locked' : 'open'; beaten = p === 'all' ? 12 : p === 'mid' ? 2 : 0;
  result(false);
  select(p === 'mid' ? 'stampede' : 'wild', true);
}
// a win opens the next two, so one that is hard doesn't stop anybody
function win(id) {
  state[id] = 'won';
  const i = ROAD.findIndex(n => n.id === id);
  const open = n => { if (state[n.id] === 'locked') { state[n.id] = 'new'; popped[n.id] = t; } };
  for (const n of ROAD.slice(i + 1, id === 'training' ? i + 2 : i + 3)) if (n.level !== 'boss') open(n);
  if (FIGHTS.every(f => f.level === 'boss' || state[f.id] === 'won')) open(byId.boss);
  if (id === 'training' && state.anomaly === 'locked') { state.anomaly = 'new'; popped.anomaly = t; }
  popped[id] = t; happy = t + 2.5;
}

// --- the screen ---
const canvas = $('map'), ctx = canvas.getContext('2d');
let W = 0, H = 0, K = 1, tall = false, dpr = 1;
const STEP = 230, ACROSS = 150;
// the road goes to the right on a wide screen, and up on a tall one
const spot = (s, a) => (tall ? { x: a * ACROSS * 0.78, y: -s * STEP * 0.8 } : { x: s * STEP, y: a * ACROSS });
const pos = n => spot(n.s, n.a);
function resize() {
  W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); tall = H > W;
  canvas.width = W * dpr; canvas.height = H * dpr;
  K = tall ? clamp(W / 380, 0.75, 1.3) : clamp((H - 130) / 520, 0.55, 1.35);
  grow(); populate(); cam = goal = clampCam(along(pos(byId[chosen])));
}
// the camera only moves along the road
let cam = 0, goal = 0;
const along = p => (tall ? p.y : p.x);
const ends = () => [along(pos(NODES[0])), along(spot(8.75, 0))];
const clampCam = v => { const [a, b] = ends().sort((x, y) => x - y); return clamp(v, a, b); };
const middle = () => ({ x: W / 2, y: tall ? (H - 190) / 2 + 40 : (H - (H < 520 ? 90 : 150)) / 2 + 30 });
const toScreen = p => { const m = middle(); return tall ? { x: m.x + p.x * K, y: m.y + (p.y - cam) * K } : { x: m.x + (p.x - cam) * K, y: m.y + p.y * K }; };

// --- scenery: the game's own trees, stones and burrows, scattered off the road ---
let things = [], tufts = [], flowers = [];
// Who is where, as [species, s, a, what it does, size]. The wild area is a land of its own, with its own ground
const LAND = 0.55;
const TOWN = [[-1.05, 0.95], [-0.7, 1.25], [-1.45, 1.15], [-0.15, 0.95]];
const RESIDENTS = [
  ['bison', -1.2, -0.75, 'roam'], ['bison', -0.85, -1.1, 'roam'], ['bison', -1.65, -0.5, 'roam'], ['bison', -1.45, -1.25, 'roam', 0.6], ['bison', -0.2, -0.95, 'sleep'],
  ['bison', -2.3, 0.2, 'roam'], ['bison', 0.15, -0.55, 'roam'], ['bison', -2.0, -1.2, 'roam'], ['bison', -0.95, 0.1, 'roam'],
  ['dog', -1.05, 0.82, 'roam'], ['dog', -0.62, 1.15, 'roam'], ['dog', -1.4, 0.95, 'roam'], ['dog', -0.2, 0.75, 'roam'], ['dog', -1.7, 1.3, 'roam', 0.6], ['dog', 0.2, 0.55, 'roam'],
  ['bird', -1.8, -0.1, 'fly'], ['bird', -0.45, -0.45, 'fly'], ['bird', -2.6, 0.9, 'fly'],
];
const WAITING = [
  ['bison', 1.75, -0.95, 'sleep'], ['dog', 2.85, 0.85, 'stand'], ['bison', 4.7, -0.75, 'graze'], ['bird', 6.75, -0.95, 'stand'], ['dog', 6.95, 0.95, 'stand'], ['bison', 8.0, -0.85, 'graze'],
];
function populate() {
  const put = ([species, s, a, how, size]) => { const p = spot(s, a); return [species, p.x, p.y, how, size]; };
  life.settle(RESIDENTS.map(put), WAITING.map(put));
}
// what is in sight, in the map's own measure
function view() {
  const m = middle(), x0 = (0 - m.x) / K + (tall ? 0 : goal), y0 = (0 - m.y) / K + (tall ? goal : 0);
  return { x0, x1: x0 + W / K, y0, y1: y0 + (H - 170) / K };
}
function land() {
  const edge = []; for (let a = -7; a <= 7; a += 0.2) edge.push(toScreen(spot(LAND + Math.sin(a * 2.3) * 0.11 + Math.sin(a * 5.3) * 0.05, a)));
  const far = [toScreen(spot(-9, 7)), toScreen(spot(-9, -7))];
  ctx.beginPath(); for (const p of [...edge, ...far]) ctx.lineTo(p.x, p.y); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = 26 * K; ctx.strokeStyle = '#cdb744'; ctx.stroke(); ctx.fillStyle = '#9aae45'; ctx.fill();
  ctx.save(); ctx.clip();
  for (let i = 0; i < 40; i++) { const p = toScreen(spot(-3.4 + (i * 0.67) % 3.8, -2.6 + (i * 1.93) % 5.2)); ctx.fillStyle = i % 2 ? '#a9bc4e80' : '#86993880'; ctx.beginPath(); ctx.ellipse(p.x, p.y, (50 + i * 13 % 60) * K, (24 + i * 7 % 26) * K, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function grow() {
  const rnd = dice(7), pick = list => list[Math.floor(rnd() * list.length)];
  const trees = [pick(LOOKS.tree), pick(LOOKS.tree)], stones = [pick(LOOKS.boulder)], holes = [pick(LOOKS.burrow)];
  const road = []; for (let i = 0; i < ROAD.length - 1; i++) for (let q = 0; q < 1; q += 0.1) road.push(spot(mix(ROAD[i].s, ROAD[i + 1].s, q), mix(ROAD[i].a, ROAD[i + 1].a, q)));
  const taken = [...road, ...NODES.map(pos), ...[...RESIDENTS, ...WAITING].map(r => spot(r[1], r[2]))];
  things = []; tufts = [];
  for (let i = 0; i < 900 && things.length < 60; i++) {
    const p = spot(-3.5 + rnd() * 14, -3.2 + rnd() * 6.4), kind = rnd() < 0.6 ? 'tree' : rnd() < 0.55 ? 'boulder' : 'burrow';
    if (taken.some(q => Math.hypot(q.x - p.x, (q.y - p.y) * 0.8) < 125) || things.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 120)) continue;
    things.push({ ...p, kind, look: pick(kind === 'tree' ? trees : kind === 'boulder' ? stones : holes), phase: rnd() * 6 });
  }
  for (const [s, a] of TOWN) things.push({ ...spot(s, a), kind: 'burrow', look: holes[0], phase: 0 });
  things.sort((a, b) => a.y - b.y);
  flowers = [];
  for (let i = 0; i < 260; i++) flowers.push({ ...spot(-3.5 + rnd() * 3.9, -3 + rnd() * 6), c: pick(['#fff3d6', '#e8d35a', '#e98aa5']) });
  for (let i = 0; i < 700; i++) { const s = -4 + rnd() * 15; tufts.push({ ...spot(s, -3.5 + rnd() * 7), s: 0.5 + rnd() * 0.6, green: s < LAND }); }
}
function drawThing(p) {
  const { look } = p, at = toScreen(p);
  if (at.x < -220 || at.x > W + 220 || at.y < -80 || at.y > H + 320) return;
  ctx.save(); ctx.translate(at.x, at.y); ctx.scale(K * 0.72, K * 0.72);
  if (p.kind === 'burrow') stamp(ctx, look.body, look.box);
  else {
    look.ground(ctx);
    if (p.kind === 'boulder') stamp(ctx, look.body, look.box);
    else { stamp(ctx, look.trunk, look.box); if (look.crown) { const [x, y] = look.pivot; ctx.translate(x, y); ctx.rotate(calm ? 0 : Math.sin(t * 1.1 + p.phase) * 0.02); ctx.translate(-x, -y); stamp(ctx, look.crown, look.box); } }
  }
  ctx.restore();
}

// --- the ship. It flies along the road, and never straight across ---
const path = id => { const n = byId[id]; return n.from ? [...ROAD.slice(0, ROAD.findIndex(r => r.id === n.from) + 1), n] : ROAD.slice(0, ROAD.indexOf(n) + 1); };
let chosen = 'stampede', trip = null, shipAt = null, happy = 0, look = { x: 0, y: 0.6 }, tilt = 0, t = 0;
const popped = {};
let watched = null;
function route(from, to) {
  const a = path(from), b = path(to); let i = 0; while (a[i + 1] && a[i + 1] === b[i + 1]) i++;
  return [...a.slice(i).reverse(), ...b.slice(i + 1)];
}
function select(id, jump = false) {
  const before = chosen; chosen = id;
  if (state[before] === 'new' && before !== id) state[before] = 'open';      // looked at, and it isn't news any more
  const stops = route(before, id);
  trip = jump || calm || stops.length < 2 ? null : { stops, q: 0, lasts: Math.min(1.4, 0.35 + 0.2 * stops.length) };
  if (jump || calm) shipAt = null;
  goal = clampCam(along(pos(byId[id])));
  if (jump) cam = goal;
  write();
}
function shipSpot() {
  if (!trip) return pos(byId[chosen]);
  const n = trip.stops.length - 1, q = ease.both(clamp(trip.q)) * n, i = Math.min(n - 1, Math.floor(q)), a = pos(trip.stops[i]), b = pos(trip.stops[i + 1]);
  return { x: mix(a.x, b.x, q - i), y: mix(a.y, b.y, q - i) };
}

// --- drawing ---
const radius = n => (n.level === 'boss' ? 62 : n.level === 'hard' ? 40 : n.type === 'wild' ? 42 : n.type === 'mode' ? 27 : n.type === 'anomaly' ? 58 : 34);
function road(a, b, open) {
  const p = toScreen(pos(a)), q = toScreen(pos(b)), bend = tall ? [{ x: p.x, y: (p.y + q.y) / 2 }, { x: q.x, y: (p.y + q.y) / 2 }] : [{ x: (p.x + q.x) / 2, y: p.y }, { x: (p.x + q.x) / 2, y: q.y }];
  const line = (w, c, dash = []) => { ctx.lineWidth = w * K; ctx.strokeStyle = c; ctx.setLineDash(dash.map(d => d * K)); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.bezierCurveTo(bend[0].x, bend[0].y, bend[1].x, bend[1].y, q.x, q.y); ctx.stroke(); ctx.setLineDash([]); };
  ctx.lineCap = 'round';
  if (b.type === 'mode') line(9, '#a86d17', [2, 20]);
  else if (open) { line(30, '#c98718'); line(20, '#fbe2a0'); line(4, '#c98718', [4, 18]); }
  else { line(30, '#d2961f'); line(8, '#a86d17', [1, 20]); }
}
function disc(x, y, r, top, side) {
  ctx.fillStyle = '#2a150b40'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.45, r * 1.12, r * 0.52, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = side; ctx.beginPath(); ctx.ellipse(x, y + r * 0.2, r, r * 0.64, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = top; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.64, 0, 0, TAU); ctx.fill();
}
const images = {};
function symbol(name, x, y, size, color) {
  const key = name + color;
  if (!images[key]) { images[key] = new Image(); images[key].src = 'data:image/svg+xml,' + encodeURIComponent(icon(name).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" color="${color}" `)); }
  if (images[key].complete) ctx.drawImage(images[key], x - size / 2, y - size / 2, size, size);
}
function node(n) {
  const s = state[n.id], p = toScreen(pos(n)), age = t - (popped[n.id] ?? -9), pop = age < 0.6 && !calm ? 1 + Math.sin(age / 0.6 * Math.PI) * 0.35 : 1;
  const hop = s === 'new' && !calm ? Math.abs(Math.sin(t * 3.4)) * 8 * K : 0, r = radius(n) * K * pop, y = p.y - hop;
  if (n.type === 'anomaly') return anomaly(p, K * pop, s);
  if (s === 'new') for (let i = 0; i < 2; i++) { const q = calm ? 0.4 + i * 0.3 : (t * 0.8 + i * 0.5) % 1; ctx.strokeStyle = `rgba(255,255,255,${1 - q})`; ctx.lineWidth = 5 * K; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * (1 + q), r * 0.64 * (1 + q), 0, 0, TAU); ctx.stroke(); }
  if (n.level) harder(n, p.x, y, r, s); else if (n.type === 'wild' || n.type === 'training') {
    const shut = s === 'locked';
    disc(p.x, y, r, shut ? '#8d7aa8' : DEEP, shut ? '#5d4d78' : '#140a30');
    ctx.strokeStyle = shut ? '#c9bedb' : GLOW; ctx.lineWidth = 4 * K; ctx.beginPath(); ctx.ellipse(p.x, y, r * 0.78, r * 0.5, 0, 0, TAU); ctx.stroke();
    if (shut) padlock(p.x, y, r, '#e9e2f5'); else symbol(n.type === 'wild' ? 'scan' : 'dummy', p.x, y, r * 0.8, GLOW);
  } else if (n.type === 'mode') {
    ctx.globalAlpha = 0.8; disc(p.x, y, r, '#e9b54a', '#c98718'); ctx.globalAlpha = 1;
    ctx.strokeStyle = '#7a3b1f'; ctx.lineWidth = 3 * K; ctx.setLineDash([7 * K, 7 * K]); ctx.beginPath(); ctx.ellipse(p.x, y, r * 0.74, r * 0.47, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    text('?', p.x, y, 22 * K, '#7a3b1f');
  } else {
    const [top, side] = s === 'won' ? ['#4fae4a', '#2c6e2d'] : s === 'locked' ? ['#b59a72', '#8a7050'] : ['#e8481f', '#96240c'];
    disc(p.x, y, r, top, side);
    ctx.strokeStyle = '#ffffffa0'; ctx.lineWidth = 3 * K; ctx.beginPath(); ctx.ellipse(p.x, y, r * 0.74, r * 0.47, 0, 0, TAU); ctx.stroke();
    if (s === 'won') symbol('yes', p.x, y, r * 0.95, '#fff');
    else if (s === 'locked') padlock(p.x, y, r, '#5c472a');
    else symbol('hit', p.x, y, r * 0.85, '#fff');
  }
  if (s === 'won') flag(p.x + r * 0.72, y - r * 0.1, n.type === 'training' ? VIOLET : '#3b8f3b', n.s);
  if (s === 'new') {
    const by = y - r * 1.05, bx = p.x + r * 0.85;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, 16 * K, 0, TAU); ctx.fill(); ctx.strokeStyle = '#dd3516'; ctx.lineWidth = 3 * K; ctx.stroke();
    text('!', bx, by + K, 21 * K, '#dd3516');
  }
}
// Something of the ship's kind came down here: rings pressed into the grass, a light that shouldn't be, and stones that won't stay down
function anomaly(p, k, s) {
  const shut = s === 'locked', q = calm || shut ? 0 : t, glow = shut ? '#b7a9d6' : GLOW;
  const oval = (r, y = 0) => { ctx.beginPath(); ctx.ellipse(p.x, p.y + y, r * k, r * 0.52 * k, 0, 0, TAU); };
  oval(78); ctx.fillStyle = shut ? '#5d4d7855' : '#22124f66'; ctx.fill();
  oval(50); ctx.fillStyle = shut ? '#5d4d7899' : '#22124fcc'; ctx.fill();
  ctx.strokeStyle = glow; ctx.lineWidth = 4 * k;
  for (const [r, dash, speed] of [[74, [26, 16], 14], [55, [6, 12], -26], [28, [34, 10], 40]]) { ctx.setLineDash(dash.map(d => d * k)); ctx.lineDashOffset = q * speed * k; oval(r); ctx.stroke(); }
  ctx.setLineDash([]);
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
  if (shut) padlock(p.x, p.y - 8 * k, 44 * k, '#e9e2f5'); else text('?', p.x, p.y - up, 28 * k, DEEP);
  if (s === 'new') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x + 52 * k, p.y - 80 * k, 16 * k, 0, TAU); ctx.fill(); text('!', p.x + 52 * k, p.y - 79 * k, 21 * k, '#dd3516'); }
}
// Claws count how hard it is. A hard one is a taller, dark stone with a gold rim. The boss is a ring of horns around it, with a red light
function claws(x, y, size, n, color) { for (let i = 0; i < n; i++) symbol('hit', x + (i - (n - 1) / 2) * size * 0.88, y - (n === 3 && i === 1 ? size * 0.16 : 0), size, color); }
function harder(n, x, y, r, s) {
  const boss = n.level === 'boss', shut = s === 'locked', won = s === 'won';
  const [top, side] = won ? ['#4fae4a', '#2c6e2d'] : shut ? ['#8a6f62', '#5f4a40'] : boss ? ['#3a0d12', '#1d0508'] : ['#8e1f2c', '#520e18'];
  const horns = front => {
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) / 8 * TAU, hx = x + Math.cos(a) * r * 1.22, hy = y + Math.sin(a) * r * 0.78;
      if (Math.sin(a) > 0 !== front) continue;
      const lean = Math.cos(a) * r * 0.22;
      ctx.fillStyle = shut ? '#b9a78f' : '#f1e3c4'; ctx.strokeStyle = '#5c472a'; ctx.lineWidth = 2 * K; ctx.beginPath(); ctx.moveTo(hx - r * 0.11, hy); ctx.quadraticCurveTo(hx - r * 0.02, hy - r * 0.42, hx + lean, hy - r * 0.62); ctx.quadraticCurveTo(hx + r * 0.16, hy - r * 0.32, hx + r * 0.11, hy); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  };
  if (boss && !shut && !won) {
    const beat = calm ? 0.5 : 0.5 + Math.sin(t * 3) * 0.5, g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 2.2);
    g.addColorStop(0, `rgba(221,53,22,${0.55 + beat * 0.25})`); g.addColorStop(1, 'rgba(221,53,22,0)');
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.62); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, TAU); ctx.fill(); ctx.restore();
  }
  if (boss) { disc(x, y + r * 0.22, r * 1.38, '#7a5a3a', '#54391f'); horns(false); }
  disc(x, y - r * 0.08, r, top, side);
  ctx.strokeStyle = shut ? '#c9b79d' : '#f3b62f'; ctx.lineWidth = (boss ? 6 : 5) * K; ctx.beginPath(); ctx.ellipse(x, y - r * 0.08, r * 0.82, r * 0.52, 0, 0, TAU); ctx.stroke();
  const cy = y - r * 0.08;
  if (won) symbol('yes', x, cy, r * 0.95, '#fff');
  else if (shut) { padlock(x, cy - r * 0.04, r * 0.85, '#efe0c4'); claws(x, cy + r * 0.34, r * 0.3, boss ? 3 : 2, '#efe0c4'); }
  else claws(x, cy, r * (boss ? 0.52 : 0.62), boss ? 3 : 2, '#fff3d6');
  if (boss) horns(true);
}
function padlock(x, y, r, color) {
  ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = r * 0.1; ctx.beginPath(); ctx.arc(x, y - r * 0.1, r * 0.17, Math.PI, 0); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(x - r * 0.27, y - r * 0.11, r * 0.54, r * 0.4, r * 0.08); ctx.fill();
}
function flag(x, y, color, phase) {
  const w = calm ? 0 : Math.sin(t * 4 + phase * 3) * 3 * K;
  ctx.strokeStyle = '#2a150b'; ctx.lineWidth = 3.5 * K; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 46 * K); ctx.stroke();
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y - 46 * K); ctx.quadraticCurveTo(x + 14 * K, y - 50 * K + w, x + 30 * K, y - 38 * K + w); ctx.quadraticCurveTo(x + 14 * K, y - 36 * K, x, y - 28 * K); ctx.fill();
}
function text(s, x, y, size, color) { ctx.fillStyle = color; ctx.font = `400 ${size}px "Alfa Slab One",serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); }
function ship() {
  const n = byId[chosen], to = toScreen(shipAt), k = clamp(K, 0.7, 1.1) * 0.66, bob = calm ? 0 : Math.sin(t * 2.1) * 5 * k;
  const aside = n.type === 'anomaly';
  const x = to.x - (aside ? 135 * k : 0), y = to.y - (n.level === 'boss' ? 160 : aside ? 75 : 112) * k - (radius(n) * K) * 0.4 + bob;
  if (!trip && state[chosen] !== 'locked') {
    const g = ctx.createLinearGradient(x, y + 20 * k, to.x, to.y); g.addColorStop(0, '#74f1ffc0'); g.addColorStop(1, '#74f1ff20');
    const wide = radius(n) * K * 0.95;
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 17 * k, y + 20 * k); ctx.lineTo(x + 17 * k, y + 20 * k); ctx.lineTo(to.x + wide, to.y); ctx.ellipse(to.x, to.y, wide, wide * 0.45, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
  }
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(calm ? 0 : tilt + Math.sin(t * 1.3) * 0.045);
  drawShip(ctx, { t, look, mood: t < happy ? 1 : state[chosen] === 'locked' ? -1 : 0, lit: trip ? 1 : 0.4 });
  ctx.restore();
}
function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#eebf55'); g.addColorStop(0.35, '#e5a62a'); g.addColorStop(1, '#dd9b20'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  land();
  for (const f of flowers) { const p = toScreen(f); ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(p.x, p.y, 3 * K, 0, TAU); ctx.fill(); }
  ctx.lineCap = 'round'; ctx.lineWidth = 2.4 * K;
  for (const u of tufts) { const p = toScreen(u), s = u.s * K; if (p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) continue; ctx.strokeStyle = u.green ? '#738a2e' : '#c4861a'; for (const a of [-0.55, -0.15, 0.25, 0.6]) { ctx.beginPath(); ctx.moveTo(p.x + a * 6 * s, p.y); ctx.quadraticCurveTo(p.x + a * 9 * s, p.y - 9 * s, p.x + a * 19 * s, p.y - 15 * s); ctx.stroke(); } }
  for (let i = 1; i < ROAD.length; i++) road(ROAD[i - 1], ROAD[i], state[ROAD[i].id] !== 'locked');
  for (const n of NODES) if (n.type === 'mode') road(byId[n.from], n, false);
  // far to near, so a tree in front of a node covers it
  const origin = toScreen({ x: 0, y: 0 }), onMap = f => { ctx.save(); ctx.translate(origin.x, origin.y); ctx.scale(K, K); f(); ctx.restore(); };
  const all = [...things.map(p => ({ y: p.y, draw: () => drawThing(p) })), ...NODES.map(n => ({ y: pos(n).y - (n.type === 'anomaly' ? 40 : 0), draw: () => node(n) })), ...life.list().map(c => ({ y: c.a.y, draw: () => onMap(() => life.draw(ctx, c)) }))];
  for (const one of all.sort((a, b) => a.y - b.y)) one.draw();
  onMap(() => life.drawBits(ctx));
  ship();
}

// --- the card of what the ship is over ---
const LOCK = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 11V8a4 4 0 018 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/></svg>';
const LABEL = { new: 'New', open: 'Not won yet', won: 'Won', locked: 'Locked' };
function write() {
  const n = byId[chosen], s = state[n.id], card = $('card'), violet = n.type === 'wild' || n.type === 'training' || n.type === 'anomaly';
  card.className = `${violet ? 'ship' : ''} ${n.level ?? ''} ${s === 'locked' ? 'locked' : ''}`;
  const marks = n.level ? `<span class="claws" role="img" aria-label="${n.level === 'boss' ? 'Boss fight' : 'Hard fight'}">${icon('hit').repeat(n.level === 'boss' ? 3 : 2)}</span>` : '';
  const slots = (have, all) => `<i class="slots" role="img" aria-label="${have} of ${all}">${Array.from({ length: all }, (_, i) => `<u class="${i < have ? '' : 'out'}"></u>`).join('')}</i>`;
  const head = n.type === 'wild' ? `<h2>${n.name}</h2>${slots(caught, 9)}`
    : n.type === 'mode' ? `<h2>?</h2><span class="tag locked">Later</span>`
    : n.type === 'anomaly' ? `<h2>${n.name}</h2><span class="tag ${s === 'locked' ? 'locked' : 'open'}">Random</span>${beaten ? `<span class="tag won" aria-label="${beaten} won">✓ ${beaten}</span>` : ''}`
    : n.type === 'training' ? `<h2>${n.name}</h2>${s === 'locked' ? slots(caught, 3) : s === 'won' ? `<span class="tag won">Best 61</span>` : `<span class="tag">New</span>`}`
    : `${marks}<h2>${n.name}</h2><span class="tag ${s === 'new' ? '' : s}">${LABEL[s]}</span><span class="pips" role="img" aria-label="Break them four times">${'<i></i>'.repeat(4)}</span>${n.level === 'boss' ? `<span class="learns" role="img" aria-label="They learn to charge and to brace">${icon('stampede')}${icon('brace')}</span>` : ''}`;
  const who = n.who ?? [null];
  const go = n.type === 'wild' ? `<button class="go ship">Go</button>`
    : s === 'locked' || n.type === 'mode' ? `<button class="go" disabled aria-label="Locked">${LOCK}</button>`
    : `<button class="go ${s === 'won' ? 'again' : violet ? 'ship' : n.level ?? ''}">${n.level && s !== 'won' ? `<span class="claws">${icon('hit').repeat(n.level === 'boss' ? 3 : 2)}</span>` : ''}${s === 'won' ? 'Again' : n.type === 'training' ? 'Start' : 'Fight'}</button>`;
  card.innerHTML = `<header>${head}</header><div class="who ${who.length > 3 ? 'many' : ''}">${who.map(k => (k ? '<canvas></canvas>' : '<span class="q">?</span>')).join('')}${n.level === 'hard' ? '<span class="q joins" role="img" aria-label="A stranger joins later">+?</span>' : ''}</div>${go}`;
  const wilds = n.type === 'wild';      // in the wild area's picture all of them wear the coat they share
  const kinds = who.filter(Boolean);
  card.querySelectorAll('canvas').forEach((c, i) => portraits.show(c, kinds[i], { wild: wilds, zoom: n.level === 'boss' ? (i === 1 ? 1.05 : 0.78) : kinds[i] === 'dummy' ? 0.72 : kinds.length > 3 ? 0.78 : 1 }));
  const b = card.querySelector('.go');
  if (n.level === 'boss' && s === 'locked') { const fights = FIGHTS.filter(f => !f.level || f.level === 'hard'); card.querySelector('header').insertAdjacentHTML('beforeend', `<span class="left" aria-label="Fights won before the boss">${fights.filter(f => state[f.id] === 'won').length}/${fights.length}</span>`); }
  b.onclick = () => { if (n.type === 'wild') { happy = t + 1.5; caught = Math.min(9, caught + 1); if (caught >= 3 && state.training === 'locked') { state.training = 'new'; popped.training = t; } write(); } else result(true); };
  for (const [id, b] of Object.entries(buttons)) { b.setAttribute('aria-current', id === chosen); }
}
function result(v) { $('result').hidden = !v; }
$('result').onclick = e => {
  const r = e.target.dataset.r; if (!r) return;
  if (r === 'won' && chosen === 'anomaly') { beaten++; state.anomaly = 'open'; happy = t + 2.5; } else if (r === 'won') win(chosen); else if (state[chosen] === 'new') state[chosen] = 'open';
  result(false); write();
};

// --- getting around ---
const buttons = {};
for (const n of NODES) {
  const b = buttons[n.id] = document.createElement('button');
  b.onclick = e => { if (!dragged || e.detail === 0) { result(false); select(n.id); } };
  b.onfocus = () => { if (b.matches(':focus-visible')) select(n.id); };
  $('nodes').append(b);
}
let held = null, dragged = false;
addEventListener('pointerdown', e => { if (e.target === canvas || e.target.parentElement === $('nodes')) { held = { at: tall ? e.clientY : e.clientX, goal: cam }; dragged = false; } });
addEventListener('pointermove', e => {
  if (!held) return;
  const d = (tall ? e.clientY : e.clientX) - held.at;
  if (Math.abs(d) > 8) { dragged = true; document.body.classList.add('drag'); }
  if (dragged) cam = goal = clampCam(held.goal - d / K);
});
// a tap on the ground: an animal answers, and anywhere else on the wild land goes there
const under = e => { const m = toScreen({ x: 0, y: 0 }); return { x: (e.clientX - m.x) / K, y: (e.clientY - m.y) / K }; };
canvas.addEventListener('pointerup', e => {
  if (dragged) return;
  const p = under(e), c = life.at(p.x, p.y);
  if (c) { life.react(c, clamp(e.clientX / W * 2 - 1, -1, 1)); watched = { c, until: t + 2.5 }; }
  else if ((tall ? -p.y / (STEP * 0.8) : p.x / STEP) < LAND) select('wild');
});
canvas.addEventListener('pointermove', e => { const p = under(e); canvas.style.cursor = !held && life.at(p.x, p.y) ? 'pointer' : ''; });
addEventListener('pointerdown', sound.wake, { capture: true });
addEventListener('keydown', sound.wake, { capture: true });
$('scene').onclick = () => life.scene(view());
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { held = null; document.body.classList.remove('drag'); });
addEventListener('wheel', e => { goal = clampCam(goal + (tall ? e.deltaY : e.deltaY + e.deltaX) / K); }, { passive: true });
addEventListener('keydown', e => {
  const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], i = ROAD.indexOf(byId[chosen]);
  if (step) { e.preventDefault(); result(false); const from = i < 0 ? ROAD.indexOf(byId[byId[chosen].from]) : i + step; select(ROAD[clamp(from, 0, ROAD.length - 1)].id); }
  if (e.key === 'Home') select('wild');
  if (e.key === 'Escape') result(false);
});
$('home').onclick = () => select('wild');
$('latest').onclick = () => select($('latest').dataset.id);
$('mock').onclick = e => { const p = e.target.dataset.p; if (!p) return; for (const b of $('mock').querySelectorAll('[data-p]')) b.setAttribute('aria-pressed', b.dataset.p === p); progress(p); };
$('mute').innerHTML = icon('sound'); $('gear').innerHTML = icon('settings');
$('mute').onclick = () => { muted = !muted; $('mute').innerHTML = icon(muted ? 'silent' : 'sound'); heard.forEach(f => f('muted')); };

// An arrow at the edge of the screen for whatever is out of it
function edge(el, id, name) {
  const p = id && toScreen(pos(byId[id])), bottom = $('card').offsetTop;
  const out = p && (p.x < 0 || p.x > W || p.y < 0 || p.y > bottom);
  el.hidden = !out; if (!out) return;
  if (el.dataset.id !== id || !el.firstChild) { el.dataset.id = id; el.innerHTML = `${icon(name)}<s></s>`; }
  const x = clamp(p.x, 22, W - 84), y = clamp(p.y - 31, 118, bottom - 84);
  el.style.translate = `${x}px ${y}px`;
  el.querySelector('s').style.setProperty('--a', `${Math.atan2(p.y - y - 31, p.x - x - 31)}rad`);
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05); last = now; t += dt;
  if (trip) { trip.q += dt / trip.lasts; if (trip.q >= 1) trip = null; }
  cam = calm ? goal : mix(cam, goal, 1 - Math.exp(-dt * 7));
  const to = shipSpot(), was = shipAt ?? to;
  shipAt = to;
  const vx = (to.x - was.x) / (dt || 1), vy = (to.y - was.y) / (dt || 1), far = Math.hypot(vx, vy);
  tilt = mix(tilt, clamp(vx / 2600, -0.22, 0.22), 0.15);
  look.x = mix(look.x, far > 20 ? vx / far : Math.sin(t * 0.7) * 0.5, 0.1); look.y = mix(look.y, far > 20 ? vy / far : 0.8, 0.1);
  life.update(dt * 1000, view(), !calm);
  if (watched && t < watched.until) { const at = toScreen(shipAt), who = toScreen(watched.c.a), d = Math.hypot(who.x - at.x, who.y - at.y) || 1; look.x = (who.x - at.x) / d; look.y = (who.y - at.y + 90) / d; }
  draw();
  for (const n of NODES) {
    const b = buttons[n.id], p = toScreen(pos(n)), r = radius(n) * K;
    b.style.width = b.style.height = `${r * 2.2}px`; b.style.translate = `${p.x - r * 1.1}px ${p.y - r * 1.1}px`;
    b.setAttribute('aria-label', `${n.name ?? 'Another mode'}, ${n.type === 'wild' || (n.type === 'anomaly' && state[n.id] !== 'locked') ? 'open' : LABEL[state[n.id]]}`);
  }
  edge($('home'), 'wild', 'scan');
  edge($('latest'), FIGHTS.find(n => state[n.id] === 'new' && n.id !== chosen)?.id, 'hit');
  portraits.update(dt * 1000);
  requestAnimationFrame(frame);
}
addEventListener('resize', () => { resize(); write(); });
resize(); progress('mid'); requestAnimationFrame(frame);
globalThis.map = { select, win, progress, life, view, toScreen, get state() { return state; } };
