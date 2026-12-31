// The stage of the three courses: camera, ground, animals, ships and dust. The animals, their movements, the ship and
// the sounds are the game's own modules. It decides nothing.
import { TAU, mix, clamp, ease } from './src/core/math.js';
import { SLANT } from './src/view/layout.js';
import { Actor } from './src/view/actor.js';
import { bodyOf } from './src/body/index.js';
import { createFx } from './src/view/fx.js';
import { drawProp } from './src/view/scenery.js';
import { drawShip } from './src/view/visitor.js';
import { createMixer } from './src/audio/mixer.js';
import { WIDE, dice } from './rules.js';

export { SLANT, TAU, mix, clamp, ease };
export const ME = { glow: '#74f1ff', deep: '#22124f', main: '#5a35d6' }, FOE = { glow: '#ffd9a8', deep: '#4a0a12', main: '#c8202e' };
// The rival's ship is the same drawing in other colors
const SWAP = { '#74f1ff': FOE.glow, '#74f1ff26': '#ffd9a826', '#5a35d6': FOE.main, '#22124f': FOE.deep, '#8d6bff': '#f0655a', '#2f6f9e': '#8a3040', '#c7f5e4': '#ffe0c4', '#7fd9c4': '#e8a07c' };
const swapped = ctx => new Proxy(ctx, { get: (c, k) => (typeof c[k] === 'function' ? c[k].bind(c) : c[k]), set: (c, k, v) => { c[k] = SWAP[v] ?? v; return true; } });

const HIGH = WIDE * SLANT, SKYLINE = -150, STORE = 'beast-hunter-race-mockup';
export const store = { load() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } }, save(v) { try { localStorage.setItem(STORE, JSON.stringify({ ...this.load(), ...v })); } catch { /* private window */ } } };

const options = { body: true, words: true, volume: 0.7, muted: !!store.load().muted }, heard = [];
export const settings = { get: k => options[k], set(k, v) { options[k] = v; heard.forEach(f => f(k, v)); }, listen: f => heard.push(f), calm: () => matchMedia('(prefers-reduced-motion: reduce)').matches };
export const sound = createMixer(settings);

export function createScene(canvas) {
  const ctx = canvas.getContext('2d'), red = swapped(ctx), fx = createFx(), view = { w: 1, h: 1, dpr: 1 }, cam = { x: 0, scale: 1, mid: 0, shake: 0, t: 0 };
  let actors = [], props = [], tufts = [], long = 5000, foreground = () => {}, ground = () => {}, top = () => {};
  const ships = [ME, FOE].map((look, i) => ({ look, x: 0, y: -60, t: i * 2, here: false, eye: null, beam: null, mood: 0, load: 0 }));

  const s = {
    view, cam, fx, ships, ctx,
    get actors() { return actors; }, get props() { return props; }, get anchor() { return view.w * (view.w < 600 ? 0.2 : 0.26) / cam.scale; },
    resize() {
      view.w = canvas.clientWidth; view.h = canvas.clientHeight; view.dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = view.w * view.dpr; canvas.height = view.h * view.dpr;
      cam.scale = clamp(Math.min(view.w / 1000, (view.h - 70) / 610), 0.46, 1.25);
      cam.mid = view.w > view.h ? view.h - (view.h < 500 ? 26 : 44) - HIGH / 2 * cam.scale : view.h * 0.5;
    },
    toWorld: (px, py) => ({ x: px / cam.scale + cam.x, y: ((py - cam.mid) / cam.scale + HIGH / 2) / SLANT }),      // on the ground
    toScreen: (x, y, z = 0) => ({ x: (x - cam.x) * cam.scale, y: (y * SLANT - z - HIGH / 2) * cam.scale + cam.mid }),
    // a new course. solids: { kind, x, y } on the ground
    course(o) {
      long = o.long; ({ ground = () => {}, foreground = () => {}, top = () => {} } = o); actors = []; fx.clear(); cam.x = -80;
      props = o.solids.map(p => ({ ...p, y: p.y * SLANT, of: p, z: 0, jolt: 0, dir: 1, phase: Math.random() * TAU, stir: 0, fade: 1, down: 0 }));
      const rnd = dice(23); tufts = [];
      for (let i = 0; i < long / 9; i++) { const inside = rnd() < 0.35, y = inside ? rnd() * HIGH : rnd() < 0.3 ? SKYLINE + 20 + rnd() * 100 : HIGH + 34 + rnd() ** 1.4 * 620; tufts.push({ x: -700 + rnd() * (long + 2400), y, k: inside ? 0.55 : 0.6 + clamp((y + 100) / 700) * 0.7, c: inside ? 0 : rnd() < 0.5 ? 1 : 2 }); }
      for (const sh of ships) Object.assign(sh, { here: false, eye: null, beam: null, mood: 0, load: 0, x: 0, y: -60 });
    },
    add(kind, side, x, y) { const a = new Actor({ key: kind + side, kind, side: 0, x, y: y * SLANT }); a.side = side; actors.push(a); return a; },
    put(a, x, y) { a.x = x; a.y = y * SLANT; },
    play(name, x, power = 1) { sound.play(name, { power, x: x === undefined ? 0 : clamp((x - cam.x) * cam.scale / view.w * 2 - 1, -1, 1) }); },
    perform(a, name, ms) { const c = bodyOf(a.kind).shown.clips[name]; if (c) a.start({ ...c, ms: ms ?? c.ms }); },
    gait(a, name) { a.gait = name ? bodyOf(a.kind).shown.gaits[name] : null; },
    shake(n) { if (!settings.calm()) cam.shake = clamp(cam.shake + n); },
    follow(x, ms, rate = 5) { cam.x = mix(cam.x, x - s.anchor, 1 - Math.exp(-rate * ms / 1000)); },
    mark(a, m) {
      if (m.sound) s.play(m.sound, a.x, m.power ?? 1);
      if (m.shake && a.side === 0) s.shake(m.shake * 0.5);
      if (m.fx && m.fx !== 'doze') {
        const f = a.foot(), h = a.mouth(), o = { n: m.n, power: m.puff ?? m.power, dir: a.face };
        if (m.fx === 'steam' || m.fx === 'waves') fx[m.fx](h.x, h.y, { ...o, z: h.z }); else if (m.fx === 'ring') fx.ring(f.x, f.y, { size: m.size }); else fx[m.fx](f.x + (m.dx || 0) * a.face, f.y, o);
      }
    },
    update(ms) {
      for (const a of actors) { a.threat ??= a.x + 1; a.update(ms, settings, s.mark); }
      for (const p of props) {
        p.jolt *= Math.exp(-ms / 190); p.phase += ms / 1000; if (p.felled) p.down = Math.min(1, p.down + ms / 380);
        if (p.kind === 'tree') { const hides = actors.some(a => Math.abs(a.x - p.x) < 80 && a.y < p.y - 4 && a.y > p.y - 96); p.fade = mix(p.fade, hides && !p.z ? 0.5 : 1, 1 - Math.exp(-ms / 120)); }
      }
      fx.update(ms); cam.t += ms; cam.shake = Math.max(0, cam.shake - ms / 520);
      for (const sh of ships) {
        const k = 1 - Math.exp(-ms / 150), to = sh.beam ?? sh.eye; sh.t += ms / 1000;
        if (to) { sh.x = mix(sh.x, to.x, k); }
      }
    },
    // from a ship down to something on the ground
    draw() {
      const jolt = cam.shake ** 2 * 18, k = cam.scale * view.dpr, dx = Math.sin(cam.t * 0.071) * jolt, dy = Math.cos(cam.t * 0.093) * jolt;
      ctx.setTransform(k, 0, 0, k, (-cam.x * cam.scale + dx) * view.dpr, (cam.mid - HIGH / 2 * cam.scale + dy) * view.dpr);
      const left = cam.x - 40, right = cam.x + view.w / cam.scale + 40, up = -(cam.mid / cam.scale - HIGH / 2) - 40, low = up + view.h / cam.scale + 80;
      backdrop(left, right, up, low); ground(ctx);
      for (const a of actors) { if (a.x < left - 100 || a.x > right + 100) continue; const f = a.foot(); if (a.sink < 0.5 && a.side >= 0) { const c = [ME, FOE][a.side]; ctx.strokeStyle = c.main; ctx.lineWidth = 5; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.ellipse(f.x, f.y, 62, 23, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; } a.drawShadow(ctx); }
      fx.draw(ctx, 'ground');
      for (const o of [...props, ...actors].filter(o => o.x > left - 130 && o.x < right + 130).sort((a, b) => a.y - b.y)) { if (o.draw) o.draw(ctx); else prop(o); }
      foreground(ctx); fx.draw(ctx, 'drift');
      for (const i of [1, 0]) if (ships[i].here) ship(ships[i], i);      // yours in front
      fx.draw(ctx, 'sign', 1, { left, right }); 
      ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); top(ctx);
    },
  };

  function backdrop(left, right, up, low) {
    const sky = ctx.createLinearGradient(0, Math.min(up, -600), 0, SKYLINE); sky.addColorStop(0, '#6fbcc0'); sky.addColorStop(0.35, '#8ccbc9'); sky.addColorStop(1, '#f9e3a6');
    ctx.fillStyle = sky; ctx.fillRect(left, up, right - left, SKYLINE - up + 2);
    for (const [color, high, step, slow] of [['#e3b45a', 64, 330, 0.72], ['#d29a3a', 34, 210, 0.5]]) {      // the far hills move less
      const off = cam.x * slow, from = Math.floor((left - off) / step) - 1; ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(left - step, SKYLINE + 3);
      for (let i = from; i * step + off < right + step; i++) { const x = i * step + off, h = high * (0.45 + 0.55 * Math.abs(Math.sin(i * 12.9))); ctx.lineTo(x, SKYLINE + 3); ctx.bezierCurveTo(x + step * 0.25, SKYLINE - h, x + step * 0.7, SKYLINE - h, x + step, SKYLINE + 3); }
      ctx.lineTo(right + step, SKYLINE + 3); ctx.fill();
    }
    const soil = ctx.createLinearGradient(0, SKYLINE, 0, 900); soil.addColorStop(0, '#eebf55'); soil.addColorStop(0.2, '#e5a62a'); soil.addColorStop(1, '#dd9b20');
    ctx.fillStyle = soil; ctx.fillRect(left, SKYLINE, right - left, low - SKYLINE);
    const edge = (x, far) => Math.sin(x * 0.011 + far * 3) * 7 + Math.sin(x * 0.027 + far) * 5;
    for (const [out, c] of [[34, '#e8b037'], [18, '#f4bf49']]) {
      ctx.fillStyle = c; ctx.beginPath(); const a = Math.floor(left / 40) * 40; ctx.moveTo(a, -out + edge(a, 0));
      for (let x = a; x <= right + 40; x += 40) ctx.lineTo(x, -out + edge(x, 0)); for (let x = Math.ceil(right / 40) * 40 + 40; x >= a; x -= 40) ctx.lineTo(x, HIGH + out + edge(x, 1)); ctx.fill();
    }
    ['#dda02c', '#c98718', '#b87612'].forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = i ? 2.4 : 1.6; ctx.lineCap = 'round'; ctx.beginPath(); for (const t of tufts) if (t.c === i && t.x > left && t.x < right && t.y < low) for (const a of [-0.55, -0.15, 0.25, 0.6]) { ctx.moveTo(t.x + a * 6 * t.k, t.y); ctx.quadraticCurveTo(t.x + a * 9 * t.k, t.y - 9 * t.k, t.x + a * 19 * t.k, t.y - 15 * t.k); } ctx.stroke(); });
    for (const [x, deep] of [[0, 1], [long, 3]]) if (x > left - 80 && x < right + 80) for (let c = 0; c < deep; c++) for (let r = 0; r < 14; r++) { ctx.fillStyle = (r + c) % 2 ? '#2a150b' : '#fff3d6'; ctx.fillRect(x + c * 24, r * HIGH / 14, 24, HIGH / 14 + 0.5); }
    if (long > left - 80 && long < right + 80) for (const y of [-8, HIGH + 6]) { ctx.fillStyle = '#2a150b'; ctx.fillRect(long + 32, y - 150, 8, 150); ctx.fillStyle = '#dd3516'; ctx.beginPath(); ctx.moveTo(long + 40, y - 150); ctx.lineTo(long + 104, y - 130 + Math.sin(cam.t / 160) * 4); ctx.lineTo(long + 40, y - 106); ctx.fill(); }
  }
  function prop(p) {
    if (p.down) {      // knocked over: it falls away from whoever hit it, and leaves a stump
      ctx.fillStyle = '#6b3b1a'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 26, 13, 6, 0, 0, TAU); ctx.fill(); ctx.fillRect(p.x - 10, p.y + 12, 20, 14); ctx.fillStyle = '#d9a560'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 12, 10, 4.5, 0, 0, TAU); ctx.fill();
      if (p.down >= 1) return;
      ctx.save(); ctx.translate(p.x, p.y + 28); ctx.rotate(ease.in(p.down) * 1.5 * p.dir); ctx.translate(-p.x, -p.y - 28); drawProp(ctx, { ...p, fade: 1 - p.down ** 3 }); return ctx.restore();
    }
    drawProp(ctx, p);
  }
  function ship(sh, i) {
    const size = clamp(0.52 / cam.scale, 0.75, 1.1), y = Math.max(-118, -(cam.mid / cam.scale - HIGH / 2) + 96 / cam.scale) + Math.sin(sh.t * 2.1) * 5; sh.y = y;
    if (sh.beam) {
      const { x, y: low, wide = 52 } = sh.beam, g = ctx.createLinearGradient(sh.x, y, x, low); g.addColorStop(0, sh.look.glow + 'd0'); g.addColorStop(1, sh.look.glow + '40');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sh.x - 15 * size, y + 14); ctx.lineTo(sh.x + 15 * size, y + 14); ctx.lineTo(x + wide, low); ctx.ellipse(x, low, wide, wide * 0.4, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = sh.look.glow; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, low, wide, wide * 0.4, 0, 0, TAU); ctx.stroke();
    }
    const eye = sh.beam ?? sh.eye, c = i ? red : ctx;
    ctx.save(); ctx.translate(sh.x, y); ctx.scale(size, size); ctx.rotate(Math.sin(sh.t * 1.3) * 0.045);
    if (sh.load > 0) { ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.strokeStyle = sh.look.deep; ctx.beginPath(); ctx.moveTo(-44, 38); ctx.lineTo(44, 38); ctx.stroke(); ctx.strokeStyle = sh.look.glow; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-44, 38); ctx.lineTo(-44 + 88 * (1 - sh.load), 38); ctx.stroke(); }
    drawShip(c, { t: sh.t, look: { x: eye ? clamp((eye.x - sh.x) / 160, -1, 1) : 0.5, y: 0.7 }, mood: sh.mood, lit: sh.beam ? 1 : 0 });
    ctx.restore();
  }
  return s;
}
