// The picture of a bison run: the ground going by, what is on it, the two bison and the two ships over them, and a map of the loop.
// It only shows what rules/race.js says. Positions come in the run's units, x along the loop and y across it. The loop is shown
// unrolled, going by, so the same ground comes round again each lap.
import { TAU, mix, clamp } from '../core/math.js';
import { RACE, GRASS as TURF, EDGES, along } from '../rules/index.js';
import { SLANT } from './layout.js';
import { Actor } from './actor.js';
import { bodyOf } from '../body/index.js';
import { createFx } from './fx.js';
import { drawShip, VIOLET, DEEP, GLOW } from './visitor.js';
import { stamp } from './stamp.js';
import { DRY, SKY } from './scenery.js';
import { LOOKS, few } from './things/index.js';
import { STONES } from './things/stones.js';
import { LOGS, PILES } from './things/dry.js';
import { GRASS, FLOWERS, LUSH, bed, sward } from './things/meadow.js';
import { BRAMBLES } from './things/brambles.js';
import { pond, cattails, lilies } from './things/water.js';

// The colors of each ship, yours and the rival's
export const SHIPS = [
  { main: VIOLET, deep: DEEP, high: '#8d6bff', glow: GLOW },
  { main: '#c8202e', deep: '#4a0a12', high: '#f0655a', glow: '#ffd9a8' },
];
const HORIZON = -150, FOOT = 16;                                    // FOOT: an actor stands this far below where it is put
const SIZE = { log: 0.92, pile: 0.62, rock: 0.85, pebble: 0.45 };
const BARE = ['plain', 'granite', 'scratched', 'perched', 'quartzite'].map(k => STONES[k]);      // the only green on the stone is grass to run on
const RUN = RACE.wide * SLANT;                                     // how tall the course is, seen from here
const GRASS_ROOM = [70, 70, 98, 36];
const STONE = { edge: '#a39178', floor: '#cdbd9f', light: '#dccfb4', dark: '#bcab8c', crack: '#93826a' };
// a patch of grass on a line, a few kinds so they don't repeat
const lawn = (tones, ground) => [3, 8, 14, 21, 33].map(seed => c => sward(c, { n: 40, tall: 17, tones, seed, ground, lean: 8, w: 4.6, rx: 27, ry: 16 }));
const PATCHES = lawn(LUSH, '#90a340'), DEAD = lawn(['#b08a4a', '#c9a763', '#94703a', '#d8bd80'], '#b89d6a'), WILT = 900;      // WILT: how long it takes to be gone
const PATCH_ROOM = [44, 44, 46, 26], BALL = 34;      // BALL: how high the middle of a bramble is
const LINE = 50;      // where the line is that the laps start and end at

// canvas, and how the player has set things up. play(name, { x, power }) makes a sound
export function createCourse(canvas, { settings, play }) {
  const ctx = canvas.getContext('2d'), fx = createFx(), view = { w: 1, h: 1, dpr: 1, scale: 1, top: 0 };
  const cam = { x: 0, pan: 0, shake: 0, t: 0 };
  let race = null, beasts = [], looks = new Map(), deco = [], ponds = [], turf = [], wilted = [], slabs = [], cracks = [], fast = [0, 0], rnd = Math.random;
  const ships = SHIPS.map((coat, i) => ({ coat, x: 0, y: -100, t: i * 2, mood: 0 }));
  let short = 0;      // how much longer the bar of your ship shakes

  const fit = () => {
    view.dpr = Math.min(2, globalThis.devicePixelRatio || 1); view.w = canvas.clientWidth; view.h = canvas.clientHeight;
    canvas.width = view.w * view.dpr; canvas.height = view.h * view.dpr;
    view.scale = clamp(Math.min(view.w / 1250, (view.h - 70) / 540), 0.34, 1.3);
    view.top = (view.h - RUN * view.scale) * 0.66;
  };
  new ResizeObserver(fit).observe(canvas); fit();

  // ground points to the window and back
  const toScreen = (x, y, z = 0) => ({ x: (x - cam.x) * view.scale, y: view.top + (y * SLANT - z) * view.scale });
  const toGround = (px, py) => ({ x: px / view.scale + cam.x, y: (py - view.top) / view.scale / SLANT });
  const behind = () => view.w * (view.w < 700 ? 0.17 : 0.24) / view.scale;      // how far from the left edge your bison stays
  // of all the times round the loop that a spot comes by, the one that is closest to the middle of the window
  const near = x => { const middle = cam.x + view.w / 2 / view.scale; return middle + along(x - middle); };
  const side = x => clamp((x - cam.x) * view.scale / view.w * 2 - 1, -1, 1);
  // what happens out of sight sounds far off
  const sound = (name, x, power = 1) => { const at = near(x), seen = Math.abs(at - cam.x - view.w / 2 / view.scale) < view.w * 0.6 / view.scale; play(name, { x: side(at), power: seen ? power : power * 0.3 }); };
  const eased = (ms, rate) => 1 - Math.exp(-rate * ms / 1000);

  // --- what is only to look at, another lot each run ---
  function decorate() {
    deco = []; ponds = []; slabs = []; cracks = [];
    const span = RACE.lap, from = 0, pick = list => list[Math.floor(rnd() * list.length)];
    const above = () => -118 + rnd() * 74, below = () => RACE.wide + 46 + rnd() ** 1.3 * 420, off = () => (rnd() < 0.4 ? above() : below());
    const scatter = (n, what, where, extra) => { for (let i = 0; i < n; i++) { const x = from + (i + rnd()) / n * span; deco.push({ ...extra?.(), x, y: where(), ...what() }); } };
    const grasses = few(Object.keys(GRASS), rnd).flatMap(g => [1, 2].map(() => GRASS[g](1 + Math.floor(rnd() * 1e6))));
    scatter(Math.round(span / (110 + rnd() * 110)), () => ({ grass: pick(grasses) }), off);
    if (rnd() < 0.8) { const beds = [1, 2, 3].map(() => bed(few(Object.keys(FLOWERS), rnd), 1 + Math.floor(rnd() * 1e6))); scatter(Math.round(span / (260 + rnd() * 260)), () => ({ grass: pick(beds) }), off); }
    if (rnd() < 0.55) { const burrows = few(LOOKS.burrow, rnd); scatter(3 + Math.floor(rnd() * 5), () => ({ burrow: pick(burrows) }), off); }
    if (rnd() < 0.5) scatter(4 + Math.floor(rnd() * 6), () => ({ bramble: pick(BRAMBLES), tall: true }), () => (rnd() < 0.5 ? -66 - rnd() * 40 : RACE.wide + 90 + rnd() * 260));
    if (rnd() < 0.5) for (let i = 0, n = 2 + Math.floor(rnd() * 3); i < n; i++) {
      const x = (i + rnd() * 0.6) / n * span, y = (RACE.wide + 150 + rnd() * 190) * SLANT;
      const spots = Array.from({ length: 2 + Math.floor(rnd() * 3) }, (_, j) => ({ x: x + j * 74 + rnd() * 20, y: y + (rnd() - 0.5) * 46 }));
      ponds.push({ x: (x + spots.at(-1).x) / 2, draw: pond(spots, { seed: 1 + Math.floor(rnd() * 999) }), reeds: spots.filter(() => rnd() < 0.6), pads: rnd() < 0.6 });
    }
    deco.sort((a, b) => a.y - b.y);
    // the stone: lighter and darker places, and cracks
    for (let i = 0; i < 70; i++) slabs.push({ x: rnd() * span, y: rnd() * RUN, r: 30 + rnd() * 80, light: rnd() < 0.5 });
    for (let i = 0; i < 46; i++) { let x = 0, y = 0; const way = rnd() * TAU, path = [[0, 0]]; for (let j = 2 + Math.floor(rnd() * 4); j--;) { x += Math.cos(way + (rnd() - 0.5) * 1.5) * (18 + rnd() * 30); y += Math.sin(way + (rnd() - 0.5) * 1.5) * (10 + rnd() * 15); path.push([x, y]); } cracks.push({ x: (i + rnd()) / 46 * span, y: 14 + rnd() * (RUN - 28), path }); }
  }

  // --- a new run ---
  // mine: which bison is yours. The rival's is a wild one, in the coat they all share
  function build(run, chance = Math.random, mine = 'restless') {
    race = run; rnd = chance; turf = race.grass.map(() => new Map()); wilted = []; fx.clear(); cam.x = -behind(); cam.pan = cam.shake = 0;
    const stones = few(BARE, rnd), small = few(BARE, rnd), piles = few(PILES, rnd), pick = list => list[Math.floor(rnd() * list.length)];
    looks = new Map(race.things.map(t => [t, { look: pick({ log: LOGS, pile: piles, rock: stones, pebble: small }[t.kind]), phase: rnd() * TAU, jolt: 0, z: 0, size: SIZE[t.kind] * (0.94 + rnd() * 0.12) }]));
    beasts = race.bisons.map((b, i) => {
      const a = new Actor({ key: 'run' + i, kind: i ? 'restless' : mine, side: i, x: b.x, y: b.y * SLANT - FOOT });
      a.face = a.flip = 1; a.threat = 1e6; return a;
    });
    fast = [0, 0]; ships.forEach((s, i) => Object.assign(s, { x: race.bisons[i].x + (i ? -40 : 150), y: hover(i), mood: 0, grow: null }));
    decorate();
  }

  // --- what the rules say happened ---
  const heavy = t => t.big, ball = t => t.kind === 'bramble';
  function burst(t, n) {
    const x = near(t.x), y = t.y * SLANT;
    if (ball(t)) fx.leaves(x, y, { n: n * 1.6, z: 40 }); fx.chips(x, y, { n: ball(t) ? 3 : n });
    fx.dust(x, y, { n: 7, power: 0.8 });
  }
  const clip = (side, name) => { const a = beasts[side], c = bodyOf(a.kind, true).shown.clips[name]; if (c) a.start(c); };
  const see = {
    grab: e => { sound('lift', e.thing.x, e.side ? 0.4 : 0.9); looks.get(e.thing).jolt = 0.6; },
    drop: e => { sound(heavy(e.thing) ? 'thud' : 'tap', e.thing.x, e.side ? 0.4 : 0.8); looks.get(e.thing).jolt = 1; if (e.thing.gone) burst(e.thing, 6); else fx.dust(near(e.thing.x), e.thing.y * SLANT, { n: 6, power: 0.6 }); },
    grow: e => {
      const x = (e.patch + 0.5) * TURF.cell, s = ships[e.side]; turf[e.side].set(e.patch, 0);
      if (!s.grow) sound('scan', x, e.side ? 0.15 : 0.4); s.grow = { x, left: 260 }; if (e.patch % 2) sound('rustle', x, e.side ? 0.2 : 0.6);
    },
    wilt: e => { turf[e.side].delete(e.patch); wilted.push({ side: e.side, i: e.patch, age: 0 }); },
    hurl: e => { const s = ships[e.side]; looks.set(e.thing, { look: { tall: 62 }, phase: 0, jolt: 0, z: 0, size: 1, from: { x: s.x, z: -s.y }, air: e.thing.air }); sound('whoosh', s.x, e.side ? 0.7 : 1); },
    fall: e => burst(e.thing, 5),
    crash: e => {
      const a = beasts[e.side];
      burst(e.thing, heavy(e.thing) ? 9 : 5); looks.get(e.thing).jolt = 1; if (ball(e.thing)) sound('rustle', e.thing.x, 1); sound(e.thing.kind === 'log' || ball(e.thing) ? 'crack' : 'boom', e.thing.x, e.side ? 0.5 : 1);
      a.flash = 1; const c = bodyOf(a.kind, true).shown.clips.stagger; if (c) a.start({ ...c, ms: Math.min(1100, race.bisons[e.side].dazed * 700) });
      if (!e.side && !settings.calm()) cam.shake = heavy(e.thing) ? 1 : 0.55;
    },
    // what only one of them does
    up: e => clip(e.side, 'shrug'),
    rally: e => clip(e.side, 'rally'),
    kick: e => { clip(e.side, 'kick'); sound('crack', e.thing.x, 0.6); sound('rustle', e.thing.x, 0.8); const x = near(e.thing.x), y = e.thing.y * SLANT; fx.leaves(x, y, { n: 9, z: 40 }); fx.dust(x, y, { n: 5, power: 0.7, dir: -1 }); },
    lap: e => { if (!e.side) sound('bell', race.bisons[0].x, 0.8); },
    won: e => { sound(e.side ? 'lost' : 'won', race.bisons[e.side].x); ships.forEach((s, i) => { s.mood = i === e.side ? 1 : -1; }); },
  };

  function mark(a, m) {
    const i = beasts.indexOf(a); if (i < 0) return;
    if (m.sound) sound(m.sound, a.x, (m.power ?? 1) * (i ? 0.5 : 0.8));
    if (m.fx === 'dust') fx.dust(a.x, a.y + FOOT, { n: m.n, power: m.puff ?? m.power, dir: -1 });
    if (m.fx === 'steam') { const h = a.mouth(); fx.steam(h.x, h.y, { n: m.n, z: h.z, power: m.power }); }
    if (m.fx === 'waves') { const h = a.mouth(); fx.waves(h.x, h.y, { n: m.n, z: h.z }); }
  }

  // the ships stay over the top line, and under the map of the loop, however low the window is
  const hover = i => (Math.max(i ? 66 : 74, view.top - (i ? 175 : 100) * view.scale) - view.top) / view.scale;
  // how high it is while it goes over what it ran into
  function hop(b) {
    let z = 0;
    for (const t of b.over) { const reach = t.r + RACE.body; z = Math.max(z, Math.sin(Math.PI * clamp((reach - along(t.x - b.x)) / (2 * reach))) * (t.big ? 72 : 46)); }
    return b.dazed ? 0 : z;
  }
  // something that goes by the other end of the loop is moved there at once, and doesn't fly across the window
  const jumps = (from, to) => Math.abs(to - from) > RACE.lap / 2;
  function update(ms) {
    if (!race) return;
    cam.t += ms; cam.shake = Math.max(0, cam.shake - ms / 520); short -= ms;
    const mine = race.bisons[0];
    cam.x = mix(cam.x, mine.x - behind() + cam.pan, eased(ms, 7));
    race.bisons.forEach((b, i) => {
      const a = beasts[i], x = i ? near(b.x) : b.x;
      if (jumps(a.x, x)) a.px += x - a.x;
      a.x = x; a.y = b.y * SLANT - FOOT; a.z = hop(b);
      a.gait = !b.dazed && b.v > 40 ? bodyOf(a.kind, true).shown.gaits.charge : null; a.state = b.dazed ? 'dazed' : null;
      a.update(ms, settings, mark);
    });
    for (const of of turf) for (const [i, age] of of) if (age < 500) of.set(i, age + ms);
    for (const w of wilted) w.age += ms; wilted = wilted.filter(w => w.age < WILT);
    for (const t of race.brambles) if (t.air <= 0 && race.holder(t) < 0) { const o = looks.get(t), way = t.flung > 0 ? -t.way : t.way; o.turn = (o.turn ?? 0) + way * ms / 1000 * (t.way > 0 ? 11 : 5); if (rnd() < ms / 70) fx.dust(near(t.x), t.y * SLANT, { n: 1, power: 0.4, dir: -way }); }
    // a bison that goes fast over grass leaves some of it in the air
    race.bisons.forEach((b, i) => {
      const rush = clamp((b.v / RACE.speed - 1) / 0.5), was = fast[i]; fast[i] = mix(was, rush, eased(ms, 9));
      if (was < 0.35 && fast[i] >= 0.35) sound('whoosh', b.x, i ? 0.3 : 0.6);
      if (rush > 0.1 && rnd() < rush * ms / 60) fx.leaves(beasts[i].x - 40, b.y * SLANT, { n: 1, z: 8 });
    });
    for (const [t, o] of looks) {
      if (t.gone) { if (ball(t)) looks.delete(t); continue; }
      o.phase += ms / 1000; o.jolt *= Math.exp(-ms / 190);
      const held = race.holder(t) >= 0, x = near(t.x);
      o.z = mix(o.z, held ? 14 : 0, eased(ms, 12));
      if (held && rnd() < ms / 90) fx.dust(x, t.y * SLANT, { n: 1, power: 0.35 });
    }
    ships.forEach((s, i) => {
      const held = race.ships[i].held, x = held ? near(held.x) : s.grow ? near(s.grow.x) : beasts[i].x + (i ? -40 : 150);
      if (s.grow && (s.grow.left -= ms) <= 0) s.grow = null;
      s.t += ms / 1000; if (jumps(s.x, x)) s.x = x; s.x = mix(s.x, x, eased(ms, 7));
      s.y = hover(i) + Math.sin(s.t * 2.1) * 6;
    });
    fx.update(ms);
  }

  // --- drawing ---
  function backdrop(left, right, up, low) {
    const sky = ctx.createLinearGradient(0, Math.min(up, -600), 0, HORIZON); sky.addColorStop(0, '#6fbcc0'); sky.addColorStop(0.35, SKY); sky.addColorStop(1, '#f9e3a6');
    ctx.fillStyle = sky; ctx.fillRect(left, up, right - left, HORIZON - up + 2);
    for (const [color, high, step, slow] of [[DRY.hills[0], 64, 330, 0.72], [DRY.hills[1], 34, 210, 0.5]]) {      // the far hills go by slower
      const off = cam.x * slow, from = Math.floor((left - off) / step) - 1; ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(left - step, HORIZON + 3);
      for (let i = from; i * step + off < right + step; i++) { const x = i * step + off, h = high * (0.45 + 0.55 * Math.abs(Math.sin(i * 12.9))); ctx.lineTo(x, HORIZON + 3); ctx.bezierCurveTo(x + step * 0.25, HORIZON - h, x + step * 0.7, HORIZON - h, x + step, HORIZON + 3); }
      ctx.lineTo(right + step, HORIZON + 3); ctx.fill();
    }
    const soil = ctx.createLinearGradient(0, HORIZON, 0, 900); soil.addColorStop(0, DRY.fade[0]); soil.addColorStop(0.2, DRY.fade[1]); soil.addColorStop(1, DRY.soil);
    ctx.fillStyle = soil; ctx.fillRect(left, HORIZON, right - left, Math.max(0, low - HORIZON));
    const edge = (x, far) => Math.sin(x * 0.011 + far * 3) * 7 + Math.sin(x * 0.027 + far) * 5;
    for (const [out, color] of [[34, DRY.edge[0]], [22, STONE.edge], [13, STONE.floor]]) {
      ctx.fillStyle = color; ctx.beginPath(); const a = Math.floor(left / 40) * 40, z = Math.ceil(right / 40) * 40 + 40; ctx.moveTo(a, -out + edge(a, 0));
      for (let x = a; x <= z; x += 40) ctx.lineTo(x, -out + edge(x, 0)); for (let x = z; x >= a; x -= 40) ctx.lineTo(x, RUN + out + edge(x, 1)); ctx.fill();
    }
  }
  const last = () => race.bisons[0].lap === RACE.laps;
  function ground(left, right) {
    for (const p of ponds) { const by = near(p.x) - p.x; if (p.x + by + 260 < left || p.x + by - 260 > right) continue; ctx.save(); ctx.translate(by, 0); p.draw(ctx); p.reeds.forEach((s, i) => (i || !p.pads ? cattails(ctx, s.x + 20, s.y - 14, 0.7) : lilies(ctx, s.x, s.y))); ctx.restore(); }
    for (const d of deco) {
      const x = near(d.x); if (d.tall || x < left - 80 || x > right + 80) continue;
      ctx.save(); ctx.translate(x, d.y * SLANT); if (d.grass) stamp(ctx, d.grass, GRASS_ROOM); else stamp(ctx, d.burrow.body, d.burrow.box); ctx.restore();
    }
    for (const p of slabs) { const x = near(p.x); if (x < left - 120 || x > right + 120) continue; ctx.fillStyle = (p.light ? STONE.light : STONE.dark) + '70'; ctx.beginPath(); ctx.ellipse(x, p.y, p.r, Math.min(p.r * 0.4, p.y + 8, RUN + 8 - p.y), 0, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = STONE.crack; ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = 2.6; ctx.beginPath();
    for (const p of cracks) { const x = near(p.x); if (x < left - 200 || x > right + 200) continue; p.path.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](x + a, clamp(p.y + b, 2, RUN - 2))); }
    ctx.stroke();
    // the line, wider on the last lap
    const at = near(LINE);
    for (let c = 0, rows = last() ? 3 : 1; c < rows; c++) for (let r = 0; r < 14; r++) { ctx.fillStyle = (r + c) % 2 ? '#2a150b' : '#fff3d6'; ctx.fillRect(at + c * 22, r * RUN / 14, 22, RUN / 14 + 0.5); }
  }
  function flags() {
    const at = near(LINE);
    if (last()) for (const y of [-6, RUN + 8]) { ctx.fillStyle = '#2a150b'; ctx.fillRect(at + 28, y - 150, 8, 150); ctx.fillStyle = '#dd3516'; ctx.beginPath(); ctx.moveTo(at + 36, y - 150); ctx.lineTo(at + 100, y - 130 + Math.sin(cam.t / 160) * 4); ctx.lineTo(at + 36, y - 106); ctx.fill(); }
  }
  // the line each bison runs on, and arrows ahead of it
  function ways(left, right) {
    race.bisons.forEach((b, i) => {
      const y = b.y * SLANT, wide = RACE.body * SLANT, from = beasts[i].x + 30;
      ctx.save(); ctx.globalAlpha = i ? 0.13 : 0.2; ctx.fillStyle = SHIPS[i].main; ctx.fillRect(left, y - wide, right - left, wide * 2);
      ctx.strokeStyle = i ? SHIPS[i].glow : '#fff'; ctx.lineWidth = 5; ctx.lineCap = ctx.lineJoin = 'round';
      const step = 130, move = (cam.t / 7) % step;
      for (let x = from + move; x < Math.min(right, from + 700); x += step) { ctx.globalAlpha = (i ? 0.35 : 0.75) * (1 - (x - from) / 700); ctx.beginPath(); ctx.moveTo(x - 9, y - 10); ctx.lineTo(x + 5, y); ctx.lineTo(x - 9, y + 10); ctx.stroke(); }
      ctx.restore();
    });
  }
  // the grass on each line. It pops up where a ship grows it
  function lawns(left, right) {
    // trodden, it goes flat and brown, and then it is gone
    for (const w of wilted) {
      const x = near((w.i + 0.5) * TURF.cell), k = w.age / WILT; if (x < left - 40 || x > right + 40) continue;
      ctx.save(); ctx.globalAlpha = clamp((1 - k) * 1.6); ctx.translate(x, RACE.lines[w.side] * SLANT + ((w.i * 7) % 5 - 2) * 2); ctx.scale(1 + k * 0.1, 0.75 - k * 0.4); stamp(ctx, (k < 0.12 ? PATCHES : DEAD)[(w.i * 3) % PATCHES.length], PATCH_ROOM); ctx.restore();
    }
    turf.forEach((of, side) => {
      for (const [i, age] of of) { const x = near((i + 0.5) * TURF.cell); if (x > left - 40 && x < right + 40) patch(x, RACE.lines[side] * SLANT, i, clamp(age / 260)); }
    });
  }
  function patch(x, y, i, grown) {
    if (grown <= 0) return;
    const size = grown < 1 ? 1.25 * Math.sin(grown * 2.2) / Math.sin(2.2) * 0.8 : 1;
    ctx.save(); ctx.translate(x, y + ((i * 7) % 5 - 2) * 2); ctx.scale(size, size); stamp(ctx, PATCHES[(i * 3) % PATCHES.length], PATCH_ROOM); ctx.restore();
  }
  // behind a bison that goes faster than it can on stone
  function rush() {
    race.bisons.forEach((b, i) => {
      if (fast[i] < 0.12) return;
      const a = beasts[i]; ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
      for (let n = 0; n < 5; n++) { const u = (cam.t / 260 + n * 0.37) % 1, x = a.x - 62 - u * 70, y = b.y * SLANT - 10 - n * 17; ctx.globalAlpha = fast[i] * (1 - u) * 0.8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 30 - 60 * fast[i], y); ctx.stroke(); }
      ctx.restore();
    });
  }
  // a bramble in the hold of a ship, in the air, or rolling. The light round it says whose it is
  function bramble(x, y, size, turn, side, light = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(size, size);
    ctx.globalAlpha *= light; ctx.strokeStyle = SHIPS[side].glow; ctx.lineWidth = 6; ctx.shadowColor = SHIPS[side].main; ctx.shadowBlur = 16 * view.dpr; ctx.beginPath(); ctx.arc(0, 0, 41, 0, TAU); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.rotate(turn); ctx.translate(0, BALL); stamp(ctx, BRAMBLES[0].draw, BRAMBLES[0].box); ctx.restore();
  }
  function rolling(t) {
    const o = looks.get(t), x = near(t.x), y = t.y * SLANT;
    if (t.air > 0) {      // from the ship to the ground
      const u = 1 - t.air / o.air, from = o.from; return bramble(mix(near(from.x), x, u), mix(-from.z, y - BALL, u) - Math.sin(u * Math.PI) * 50, 0.7 + u * 0.3, u * 6, t.side);
    }
    ctx.fillStyle = '#2a150b40'; ctx.beginPath(); ctx.ellipse(x, y, 36, 12, 0, 0, TAU); ctx.fill();
    bramble(x, y - BALL - o.z - Math.abs(Math.sin((o.turn ?? 0) * 0.8)) * 14 - (t.flung > 0 ? Math.sin(Math.PI * clamp(t.flung / EDGES.restless.kick.time)) * 74 : 0), 1, o.turn ?? 0, t.side);
  }
  // one that comes for your bison and can't be seen yet, at the side it comes from. As with the rings, red is for what can be moved
  function incoming() {
    for (const t of race.brambles) {
      if (t.to || t.air > 0) continue;
      const p = toScreen(near(t.x), t.y), off = p.x < -20 ? 1 : p.x > view.w + 20 ? -1 : 0; if (!off) continue;
      const beat = 1 + 0.12 * Math.sin(cam.t / 70), x = off > 0 ? 40 : view.w - 40;
      ctx.save(); ctx.setTransform(view.dpr, 0, 0, view.dpr, x * view.dpr, (p.y - 14) * view.dpr); ctx.scale(beat, beat);
      ctx.fillStyle = race.sure(t) ? '#2a150b' : '#dd3516'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(off * 40, 0); ctx.lineTo(off * 29, -9); ctx.lineTo(off * 29, 9); ctx.fill();
      ctx.scale(0.46, 0.46); ctx.translate(0, BALL); stamp(ctx, BRAMBLES[0].draw, BRAMBLES[0].box); ctx.restore();
    }
  }
  // a red ring under what your bison would run into
  function warnings() {
    const b = race.bisons[0], beat = 0.5 + 0.5 * Math.sin(cam.t / 120);
    for (const t of [...race.things, ...race.brambles]) {
      const far = ball(t) ? 250 : along(t.x - b.x);
      if (t.gone || t.air > 0 || race.sure(t) || far < 0 || b.over.has(t) || !race.blocks(0, t)) continue;
      const close = clamp(1 - (far - 250) / 600);
      ctx.save(); ctx.translate(near(t.x), t.y * SLANT); ctx.scale(1, 0.55);
      ctx.fillStyle = `rgba(221,53,22,${0.18 + 0.2 * close})`; ctx.strokeStyle = '#dd3516'; ctx.lineWidth = 6; ctx.setLineDash([16, 11]); ctx.lineDashOffset = -cam.t / 30;
      ctx.beginPath(); ctx.arc(0, 0, t.r + 10 + beat * 5 * close, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
    }
  }
  function thing(t) {
    const o = looks.get(t), look = o.look;
    ctx.save(); ctx.translate(near(t.x), t.y * SLANT); ctx.scale(o.size, o.size); look.ground(ctx);
    ctx.translate(Math.sin(o.phase * 46) * o.jolt * 5, -o.z / o.size); stamp(ctx, look.body, look.box); ctx.restore();
  }
  function rings(a, i) {
    const f = a.foot();
    ctx.save(); ctx.beginPath(); ctx.ellipse(f.x, f.y, 54, 20, 0, 0, TAU); ctx.fillStyle = i ? '#c8202e40' : '#ffffff59'; ctx.fill(); ctx.lineWidth = i ? 5 : 6; ctx.strokeStyle = i ? '#c8202e' : VIOLET; ctx.stroke(); ctx.restore();
  }
  // from each ship down to what it holds
  function beam(s, i) {
    const t = race.ships[i].held; if (!t) return;
    const x = near(t.x), y = t.y * SLANT, wide = t.r * 1.25, top = s.y + 16, g = ctx.createLinearGradient(s.x, top, x, y);
    g.addColorStop(0, s.coat.glow + 'd8'); g.addColorStop(1, s.coat.glow + '38');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(s.x - 16, top); ctx.lineTo(s.x + 16, top); ctx.lineTo(x + wide, y); ctx.ellipse(x, y, wide, wide * 0.4, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = s.coat.glow; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, y, wide, wide * 0.4, 0, 0, TAU); ctx.stroke();
    // where it is being taken
    const to = race.ships[i].to, tx = x + along(to.x - t.x); if (Math.hypot(tx - x, to.y - t.y) > 8) {
      ctx.save(); ctx.setLineDash([12, 10]); ctx.lineDashOffset = -cam.t / 25; ctx.strokeStyle = s.coat.main; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, to.y * SLANT); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.ellipse(tx, to.y * SLANT, t.r, t.r * 0.45, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }
  }
  // and down to the grass it grows
  function sowing(s) {
    if (!s.grow) return;
    const x = near(s.grow.x), y = RACE.lines[ships.indexOf(s)] * SLANT, top = s.y + 16, g = ctx.createLinearGradient(s.x, top, x, y);
    g.addColorStop(0, s.coat.glow + 'd0'); g.addColorStop(1, '#c8f06a50');
    ctx.save(); ctx.globalAlpha = clamp(s.grow.left / 160); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(s.x - 14, top); ctx.lineTo(s.x + 14, top); ctx.lineTo(x + 40, y); ctx.ellipse(x, y, 40, 16, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = s.coat.glow; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, y, 40, 16, 0, 0, TAU); ctx.stroke(); ctx.restore();
  }
  function ship(s, i) {
    const size = clamp(0.5 / view.scale, 0.55, 0.9), own = race.ships[i];
    ctx.save(); ctx.translate(s.x, s.y); ctx.scale(size, size); ctx.rotate(Math.sin(s.t * 1.3) * 0.045);
    drawShip(ctx, { t: s.t, look: { x: 0.4, y: 0.7 }, mood: s.mood, lit: own.held ? 1 : 0, coat: s.coat });
    // the next bramble hangs under it, and grows until it can be thrown
    const ripe = 1 - own.cool / own.wait; if (ripe > 0.15) bramble(0, i ? 66 : 88, ripe < 1 ? 0.2 + ripe * 0.35 : 0.72 + 0.04 * Math.sin(cam.t / 160), Math.sin(s.t * 2) * 0.12, i, ripe < 1 ? 0 : 1);
    // your ship carries how much grass it can still grow
    if (!i) {
      const ready = own.juice / TURF.full, shake = short > 0 ? Math.sin(cam.t / 25) * 6 : 0;
      ctx.lineCap = 'round'; ctx.lineWidth = 17; ctx.strokeStyle = s.coat.deep; ctx.beginPath(); ctx.moveTo(shake - 46, 42); ctx.lineTo(shake + 46, 42); ctx.stroke();
      if (ready > 0.02) { ctx.lineWidth = 9; ctx.strokeStyle = '#a5dc4a'; ctx.beginPath(); ctx.moveTo(shake - 46, 42); ctx.lineTo(shake - 46 + 92 * ready, 42); ctx.stroke(); }
    }
    ctx.restore();
  }
  // The loop seen from above: a ring, with where each bison is on it and the lap it is on. In pixels of the window
  function minimap() {
    const rx = clamp(view.w * 0.085, 62, 100), ry = rx * 0.32, x = view.w / 2, y = ry + 12;
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); ctx.lineCap = 'round';
    ctx.fillStyle = '#2a150bb0'; ctx.beginPath(); ctx.ellipse(x, y, rx + 9, ry + 9, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.stroke();
    // the line is at the top, and they go round to the right
    for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { ctx.fillStyle = (r + c) % 2 ? '#2a150b' : '#fff3d6'; ctx.fillRect(x - 5 + c * 5, y - ry - 10 + r * 5, 5, 5); }
    for (const i of [1, 0]) {
      const a = race.bisons[i].x / RACE.lap * TAU - Math.PI / 2, px = x + Math.cos(a) * rx, py = y + Math.sin(a) * ry;
      ctx.fillStyle = SHIPS[i].main; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); shape(i, px, py, i ? 9 : 8); ctx.fill(); ctx.stroke();
    }
    for (const t of race.brambles) { const a = t.x / RACE.lap * TAU - Math.PI / 2; ctx.fillStyle = '#6b4028'; ctx.strokeStyle = SHIPS[t.side].glow; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + Math.cos(a) * rx, y + Math.sin(a) * ry, 4.5, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    race.bisons.forEach((b, i) => {
      const ty = y + (i ? 9 : -7), size = i ? 4 : 6;
      ctx.fillStyle = SHIPS[i].main; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); shape(i, x - (i ? 12 : 18), ty, size); ctx.fill(); ctx.stroke();
      ctx.fillStyle = i ? '#ffc4b8' : '#fff'; ctx.font = `800 ${i ? 12 : 17}px Archivo, system-ui, sans-serif`; ctx.fillText(`${b.lap}/${RACE.laps}`, x - (i ? 4 : 8), ty + 1);
    });
  }
  // yours is round and the rival's has points, so they are told apart without the colors
  function shape(i, x, y, r) { if (i) { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); } else ctx.arc(x, y, r, 0, TAU); }

  // How to play, shown on the ground, one thing after another: a finger drags the first thing in your way out of it, another stays
  // where it is and grass grows, and the last one taps the rival's line twice and a bramble rolls. at: how far it is, from 0 to 1
  function lesson({ at, hold, tap }) {
    const b = race.bisons[0], step = Math.min(2, Math.floor(at * 3)), k = at * 3 - step, y = b.y * SLANT;
    const finger = (x, y, r) => { ctx.fillStyle = '#fff'; ctx.strokeStyle = DEEP; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); };
    const say = (words, x, y) => {
      const size = clamp(17 / view.scale, 22, 44); ctx.font = `800 ${size}px Archivo, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.lineWidth = size * 0.3; ctx.strokeStyle = DEEP; ctx.strokeText(words, x, y); ctx.fillStyle = '#fff'; ctx.fillText(words, x, y);
    };
    ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
    if (step === 0) {
      const t = race.things.filter(t => race.blocks(0, t)).sort((p, q) => p.x - q.x)[0]; if (!t) return ctx.restore();
      const go = clamp((k - 0.2) / 0.55), to = t.y + (t.y > b.y ? 1 : -1) * 105, x = near(t.x);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.setLineDash([3, 14]); ctx.beginPath(); ctx.moveTo(x, t.y * SLANT - 14); ctx.lineTo(x, to * SLANT - 14); ctx.stroke(); ctx.setLineDash([]);
      finger(x, mix(t.y, to, go * go * (3 - 2 * go)) * SLANT - 14, k < 0.2 ? 30 - k * 70 : 16);
    } else if (step === 1) {
      const x = b.x + 300;
      for (const [i, from] of [[0, 0.25], [-1, 0.4], [1, 0.5], [-2, 0.62], [2, 0.72]]) patch(x + i * TURF.cell, y, i + 8, clamp((k - from) / 0.14));
      if (k > 0.2) { ctx.strokeStyle = GLOW; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, y - 6, 30, -Math.PI / 2, -Math.PI / 2 + TAU * clamp((k - 0.2) / 0.6)); ctx.stroke(); }
      finger(x, y - 6, k < 0.2 ? 30 - k * 70 : 16); say(hold, x, y + 34);
    } else {
      const o = race.bisons[1], x = o.x - Math.min(230, behind() - 30), ty = o.y * SLANT, roll = clamp((k - 0.5) / 0.5);
      for (const from of [0.05, 0.25]) { const u = (k - from) / 0.26; if (u > 0 && u < 1) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 6 * (1 - u) + 1; ctx.beginPath(); ctx.arc(x, ty, 16 + u * 34, 0, TAU); ctx.stroke(); } }
      if (k > 0.4) bramble(x + roll * 130, ty - BALL - Math.abs(Math.sin(roll * 7)) * 12, 1, roll * 7, 0);
      if (k < 0.5) finger(x, ty, [0.05, 0.25].some(from => k > from && k < from + 0.08) ? 12 : 17);
      say(tap, Math.max(x, cam.x + 100 / view.scale), ty + 30);
    }
    ctx.restore();
  }

  // o.lesson: how far the lesson is and its words, while it is shown
  function draw(o = {}) {
    if (!race) return;
    const jolt = cam.shake ** 2 * 16, k = view.scale * view.dpr, dx = Math.sin(cam.t * 0.071) * jolt, dy = Math.cos(cam.t * 0.093) * jolt;
    ctx.setTransform(k, 0, 0, k, (-cam.x * view.scale + dx) * view.dpr, (view.top + dy) * view.dpr);
    const left = cam.x - 40, right = cam.x + view.w / view.scale + 40, up = -view.top / view.scale - 40, low = up + view.h / view.scale + 80;
    backdrop(left, right, up, low); ground(left, right); ways(left, right); lawns(left, right); warnings();
    race.bisons.forEach((b, i) => rings(beasts[i], i));
    beasts.forEach(a => a.drawShadow(ctx));
    fx.draw(ctx, 'ground');
    const shown = x => x > left - 160 && x < right + 160;
    const standing = [
      ...race.things.filter(t => !t.gone && shown(near(t.x))).map(t => ({ y: t.y * SLANT, draw: () => thing(t) })),
      ...race.brambles.filter(t => !t.gone).map(t => ({ y: t.y * SLANT + 1, draw: () => rolling(t) })),
      ...beasts.map(a => ({ y: a.y + FOOT + (a.z > 0 ? 40 : 0), draw: () => a.draw(ctx) })),
      ...deco.filter(d => d.tall && shown(near(d.x))).map(d => ({ y: d.y * SLANT, draw: () => { ctx.save(); ctx.translate(near(d.x), d.y * SLANT); stamp(ctx, d.bramble.draw, d.bramble.box); ctx.restore(); } })),
    ];
    for (const s of standing.sort((a, b) => a.y - b.y)) s.draw();
    rush(); flags(); fx.draw(ctx, 'drift');
    if (o.lesson) lesson(o.lesson);
    for (const i of [1, 0]) { sowing(ships[i]); beam(ships[i], i); }
    for (const i of [1, 0]) ship(ships[i], i);
    fx.draw(ctx, 'sign', 1, { left, right });
    incoming(); minimap();
  }

  // the thing under a pointer, by what is drawn of it and not only the ground it takes
  function thingAt(px, py) {
    let best = null, least = 1;
    for (const t of [...race.things, ...race.brambles]) {
      if (t.gone || (ball(t) && (t.to || t.air > 0 || race.sure(t)))) continue;
      const tall = looks.get(t).look.tall ?? 90, o = looks.get(t), high = Math.min(110, tall * o.size), p = toScreen(near(t.x), t.y, high * 0.35);
      const d = Math.hypot((px - p.x) / Math.max(30, (t.r + 16) * view.scale), (py - p.y) / Math.max(32, (high * 0.55 + 14) * view.scale));
      if (d < least) { least = d; best = t; }
    }
    return best;
  }

  return {
    view, build, update, draw, thingAt, toGround,
    on: e => see[e.is]?.(e),
    // something was asked for before it was ready
    notReady() { short = 250; },
    // looks further along the course, or back, until it is let go
    pan(by) { cam.pan = clamp(cam.pan - by / view.scale, -500, 1400); },
    unpan() { cam.pan = 0; },
  };
}
