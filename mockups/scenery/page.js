// The sheet: a landscape with everything in its place, and then each piece on its own, all at the same scale.
import { TAU } from './src/core/math.js';
import { createLayout } from './src/view/layout.js';
import { paintGround } from './src/view/scenery.js';
import { AREAS } from './src/rules/areas.js';
import { mapOf } from './src/rules/map.js';
import { RIGS } from './src/view/rigs/index.js';
import { burrows, trees, stones, water, brambles, grass, flowers, pond, river, cattails, lilies } from './art.js';

const DPR = Math.min(2, devicePixelRatio || 1);


// ---------- the sheet ----------
// Each row: what it is called, how much room each piece needs around the middle of its place [left, right, top, bottom], and the pieces: [name, drawing, a few words, its own room]
const LOW = [66, 72, 34, 50];
const SHEET = [
  { title: 'Burrows', rows: [{ room: [60, 84, 40, 48], items: [['Plain', burrows.plain], ['Fresh dig', burrows.fresh], ['Crater', burrows.crater], ['Old and grassy', burrows.grassy], ['Under a stone', burrows.stone], ['Caved in', burrows.caved]] }] },
  { title: 'Trees', rows: [
    { name: 'Cottonwood', room: [92, 94, 172, 46], items: [['In leaf', trees.cottonwood], ['Losing its cotton', trees.cottonInWind, '', [92, 112, 172, 46]], ['Autumn', trees.cottonAutumn], ['Young', trees.cottonYoung, '', [54, 58, 172, 46]], ['Bare', trees.cottonBare]] },
    { name: 'Bur oak', room: [116, 118, 126, 48], items: [['In leaf', trees.oak], ['Autumn', trees.oakAutumn], ['Bent by the wind', trees.oakLeaning, '', [60, 134, 126, 48]], ['Bare', trees.oakBare, '', [122, 132, 126, 48]]] }] },
  { title: 'Stones', rows: [{ room: [86, 88, 80, 52], items: [['Plain', stones.plain], ['Granite erratic', stones.granite], ['Dragged by the ice', stones.scratched], ['Rubbing stone', stones.rubbing, 'polished by bison', [96, 98, 80, 56]], ['Split by frost', stones.split], ['Perched', stones.perched], ['Pink quartzite', stones.quartzite], ['With lichen', stones.mossy], ['Low stones', stones.pebbles, '', [62, 66, 80, 52]]] }] },
  { title: 'Water', note: 'Only what flies gets across.', rows: [
    { name: 'Ponds', items: [['One place', water.small, '', [70, 70, 50, 62]], ['Three places', water.medium, '', [84, 176, 56, 134]], ['Seven places', water.large, '', [120, 240, 56, 204]]] },
    { name: 'Rivers', items: [['Straight', water.straight, '', [170, 170, 62, 76]], ['Ford', water.ford, 'a way across on foot', [170, 170, 62, 76]], ['Bend', water.bend, '', [170, 282, 62, 212]]] }] },
  { title: 'Brambles', rows: [{ room: [64, 64, 62, 46], items: [['At rest', brambles.ball], ['On the move', brambles.rolling, '', [112, 62, 66, 46]], ['Taken root', brambles.rooted, '', [92, 94, 62, 46]], ['Dry', brambles.dry], ['Run through', brambles.broken]] }] },
  { title: 'Grass', rows: [{ name: 'Sweet grass', room: LOW, items: [['Full', grass.sweet], ['Half eaten', grass.sweetHalf], ['Eaten', grass.sweetEaten]] }, { name: 'Bluestem', room: [66, 72, 66, 50], items: [['Full', grass.tall], ['Half eaten', grass.tallHalf], ['Eaten', grass.tallEaten]] }] },
  { title: 'Flowers', rows: [{ room: [56, 58, 64, 48], items: [['Blazing star', flowers.blazingStar, 'purple'], ['Coneflower', flowers.coneflower, 'purple'], ['Butterfly weed', flowers.butterflyWeed, 'orange'], ['Globemallow', flowers.globemallow, 'orange'], ['Sunflower', flowers.sunflower, 'yellow'], ['Goldenrod', flowers.goldenrod, 'yellow'], ['Yarrow', flowers.yarrow, 'white'], ['Fleabane', flowers.fleabane, 'white'], ['All together', flowers.mixed]] }] },
];

const make = (tag, parent, text, name) => { const e = document.createElement(tag); if (text) e.textContent = text; if (name) e.className = name; parent.append(e); return e; };
function piece(row, [name, draw, words, room], common, now) {
  const [l, r, t, b] = room || common, fades = SHEET[3].rows[1].items.some(i => i[1] === draw), f = make('figure', row, '', now ? 'now' : ''), c = make('canvas', f), k = DPR * 1.2, g = c.getContext('2d');
  f.style.setProperty('--w', l + r); f.style.setProperty('--h', t + b); c.width = (l + r) * k; c.height = (t + b) * k;
  g.scale(k, k); g.translate(l, t); g.save(); draw(g); g.restore();
  // a river goes on, so it fades at its ends
  if (fades) for (const [x, to] of [[-l, -l + 60], [r, r - 60]]) { const s = g.createLinearGradient(x, 0, to, 0); s.addColorStop(0, '#000'); s.addColorStop(1, '#0000'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = s; g.fillRect(Math.min(x, to), -t, 60, t + b); }
  const cap = make('figcaption', f, name); if (words) make('small', cap, words);
}
for (const { title, note, rows } of SHEET) {
  const s = make('section', document.getElementById('sheet')); make('h2', s, title); if (note) make('p', s, note);
  const groups = make('div', s, '', 'groups');
  for (const { name, room, now, items } of rows) { const group = make('div', groups); if (name) make('h3', group, name); const row = make('div', group, '', 'row'); if (now) piece(row, now, room, true); items.forEach(i => piece(row, i, room)); }
}

// ---------- the landscape ----------
AREAS.sheet = { cols: 15, rows: 8, boulder: [7, 3], trees: [], burrows: [], wildStart: [], wild: [] };
const map = mapOf('sheet'), layout = createLayout(map), ground = paintGround(map, layout), at = (c, r) => layout.spot(r * map.cols + c);
const RIVER = river([[1900, -40], [1760, 20], [1620, 30], [1500, 80], [1400, 120], [1310, 190], [1220, 240], [1160, 310], [1090, 380], [1010, 440], [970, 520], [890, 590], [850, 680], [790, 760], [760, 860], [700, 960]].map(([x, y]) => ({ x, y })));
const POND = pond([at(1, 3), at(2, 3), at(1, 4), at(2, 4), at(3, 4), at(2, 5)], { glints: 18, seed: 6 });
const beast = (species, kind, pose, x, y, { face = 1, z = 0 } = {}) => { const rig = RIGS[species]; return { x, y, z, shade: c => { const k = Math.max(0.45, 1 - z / 190); c.fillStyle = `rgba(42,21,11,${0.15 + k * 0.15})`; c.beginPath(); c.ellipse(x, y + 16, rig.scale * 66 * k, 12 * k, 0, 0, TAU); c.fill(); }, draw: c => { c.translate(0, 16 - z); c.scale(face * rig.scale, rig.scale); rig.draw(c, { ...rig.rest, ...pose }, rig.looks[kind]); } }; };
const put = (draw, c, r) => ({ ...at(c, r), draw });
const FLOOR = [put(burrows.crater, 4, 2), put(burrows.grassy, 9, 1), put(burrows.fresh, 5, 6), put(grass.sweet, 8, 5), put(grass.sweet, 7, 5), put(grass.sweetHalf, 7, 6), put(grass.tall, 12, 5), put(grass.tall, 13, 5), put(flowers.mixed, 8, 1), put(flowers.sunflower, 13, 4), put(flowers.blazingStar, 8, 7), put(flowers.yarrow, 6, 1), put(flowers.butterflyWeed, 10, 2), put(flowers.coneflower, 0, 5), put(flowers.fleabane, 12, 7), put(stones.pebbles, 9, 4)];
const UP = [put(trees.cottonwood, 11, 0), put(trees.cottonInWind, 14, 3), put(trees.cottonYoung, 10, 4), put(trees.oak, 1, 1), put(trees.oakLeaning, 6, 0), put(stones.rubbing, 7, 3), put(stones.granite, 3, 7), put(stones.split, 13, 0), put(brambles.rolling, 5, 5), put(brambles.rooted, 0, 7),
  beast('bison', 'dominant', { head: 0.1 }, at(8, 3).x + 22, at(8, 3).y, { face: -1 }), beast('bison', 'wild', { head: 0.64, y: -2, f1: 7, f2: -5 }, at(8, 5).x + 36, at(8, 5).y - 4, { face: -1 }), beast('dog', 'territorial', {}, at(4, 2).x, at(4, 2).y - 14), beast('dog', 'cheeky', { stand: 0.1, head: 0.3 }, at(6, 6).x, at(6, 6).y, { face: -1 }),
  beast('vulture', 'scavenger', { spread: 1, flap: 0.8, legs: 0, pitch: 0.05, head: 0.35, neck: 0.3 }, 270, 322, { z: 88 })];
const canvas = document.getElementById('scene');
function paint() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  const s = Math.max(w / 1660, h / 850), x = Math.min(Math.max(735 - w / s / 2, -90), 1570 - w / s), y = 575 - h / s, c = canvas.getContext('2d');
  canvas.width = w * DPR; canvas.height = h * DPR; c.scale(DPR * s, DPR * s); c.translate(-x, -y);
  ground.draw(c, x, x + w / s); RIVER(c); POND(c);
  cattails(c, at(1, 3).x - 50, at(1, 3).y + 10, 0.9); lilies(c, at(2, 4).x + 10, at(2, 4).y + 22);
  const show = p => { c.save(); c.translate(p.x, p.y); p.draw(c); c.restore(); };
  FLOOR.sort((a, b) => a.y - b.y).forEach(show); UP.forEach(p => p.shade?.(c)); UP.sort((a, b) => (a.y + (a.z ? 400 : 0)) - (b.y + (b.z ? 400 : 0))).forEach(show);
}
const watch = new ResizeObserver(paint); watch.observe(canvas);
