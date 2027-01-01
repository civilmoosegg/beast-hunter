// Particles, rings, sound waves and floating words. They decorate, and never decide anything.
import { TAU, rand, clamp, mix, ease } from '../core/math.js';
import { SLANT } from './layout.js';
import { LOADS } from './loads.js';
import { differs, differsWide, plate } from './badges.js';
import { DEEP, GLOW } from './visitor.js';
import { shade } from './soft.js';

const DUST = ['#e9c477', '#d9a94f', '#f3d899'], DIRT = ['#8a5a26', '#6b431b', '#b07a37'], STONE = ['#a8968a', '#7d6a5c', '#5c4a3f'], SMOKE = ['#3a2f4a', '#5a4c6b', '#7d6e8f'], LEAF = ['#7aa63d', '#4f7d2b', '#94bf52'];
const DRIFTS = new Set(['puff', 'shard', 'leaf', 'doze']);
const any = list => list[Math.floor(Math.random() * list.length)];

export function createFx() {
  let list = [];
  const add = (kind, o) => { const p = { kind, t: 0, life: 500, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, size: 6, rot: rand(0, TAU), vr: 0, ...o }; list.push(p); return p; };

  const puffs = colors => (x, y, { n = 5, power = 0.5, dir = 0, z = 0 } = {}) => {
    for (let i = 0; i < n; i++) add('puff', { x: x + rand(-12, 12), y: y + rand(-4, 5), z, vx: rand(-40, 40) * (0.5 + power) - dir * rand(20, 90) * power, vy: rand(-10, 10), vz: rand(8, 46) * (0.4 + power), drag: 2.4, size: rand(5, 11) * (0.6 + power), grow: 16 + 20 * power, life: rand(320, 760), color: any(colors) });
  };
  const bits = (kind, colors, g) => (x, y, { n = 8, power = 0.7, z = 40, colors: own = colors } = {}) => {
    for (let i = 0; i < n; i++) add(kind, { x: x + rand(-14, 14), y: y + rand(-3, 6), z: z + rand(-16, 22), vx: rand(-170, 170) * power, vy: rand(-26, 26), vz: rand(30, 230) * power, g, size: rand(3.5, 8), vr: rand(-9, 9), life: rand(500, 1000), color: any(own), sway: kind === 'leaf' });
  };

  return {
    dust: puffs(DUST), smoke: puffs(SMOKE), dirt: bits('shard', DIRT, 620), chips: bits('shard', STONE, 620), leaves: bits('leaf', LEAF, 130),
    steam(x, y, { n = 3, dir = 1, z = 40, power = 0.5 } = {}) {
      for (let i = 0; i < n; i++) add('puff', { x, y, z: z + rand(-3, 3), vx: dir * rand(40, 110) * (0.5 + power), vz: rand(-22, 6), drag: 2.6, size: rand(4, 7), grow: 24, life: rand(420, 760), color: '#fff7e4', alpha: 0.75 });
    },
    // one more breath of somebody asleep
    doze(x, y, { dir = 1, z = 40 } = {}) { add('doze', { x, y, z, vx: dir * rand(5, 11), vz: rand(20, 26), size: 5, grow: 4.5, life: 2300, rot: dir * 0.2, sway: true }); },
    ring(x, y, { color = '#fff', size = 62, life = 420, width = 6 } = {}) { add('ring', { x, y, size, life, color, width, ground: true }); },
    // drawn sound: arcs leaving a mouth, so a call can be read with the volume off
    waves(x, y, { dir = 1, z = 60, n = 3, color = '#fff' } = {}) { for (let i = 0; i < n; i++) add('wave', { x, y, z, dir, color, t: -i * 170, life: 620, size: 78 }); },
    // bravery changing hands. `to` is followed while it moves
    motes(from, to, { n = 5, color = '#fff3b0', z = 46 } = {}) {
      for (let i = 0; i < n; i++) add('mote', { x: from.x, y: from.y, z, x0: from.x + rand(-22, 22), y0: from.y + rand(-6, 6), z0: z + rand(-14, 26), to, arc: rand(30, 80), t: -i * 45, life: rand(480, 660), size: rand(4, 6.5), color });
    },
    // something thrown, on its way. `from` and `to` are { x, y, z }, and it takes `ms`
    fling(what, from, to, ms) { add('load', { what, x: from.x, y: from.y, z: from.z, from, to, arc: 26, life: ms, rot: 0, vr: (to.x > from.x ? 1 : -1) * 9 }); },
    // it hits harder from now on: a red plate, with how much if the player may know
    differs(x, y, n, gives, { z = 100 } = {}) { add('sign', { x, y, z, life: 1500, draw: ctx => differs(ctx, n, gives), half: differsWide(n) / 2, from: 1.7, rise: 14 }); },
    power(x, y, text = '', { z = 100 } = {}) { add('sign', { x, y, z, life: 1250, draw: ctx => plate(ctx, text), half: text ? 54 : 24, from: 1.7, rise: 14 }); },
    // size: how much bigger than always. What it returns can still be changed
    word(x, y, text, { style = 'call', z = 100, size = 1 } = {}) { return add('word', { x, y, z, text, style, size, life: (style === 'call' ? 820 : 1050) + 300 * Math.max(0, size - 1) }); },

    // pace: how fast time goes for what floats around, like dust. The rest are signs, and those are never slow
    update(all, pace = 1) {
      for (const p of list) {
        const dt = DRIFTS.has(p.kind) ? all * pace : all, s = dt / 1000;
        p.t += dt; if (p.t < 0) continue;
        if (p.kind === 'mote') {
          const k = ease.both(clamp(p.t / p.life));
          p.x = mix(p.x0, p.to.x, k); p.y = mix(p.y0, p.to.y, k); p.z = mix(p.z0, 44, k) + Math.sin(k * Math.PI) * p.arc;
          continue;
        }
        if (p.kind === 'load') {
          const k = clamp(p.t / p.life);
          p.x = mix(p.from.x, p.to.x, k); p.y = mix(p.from.y, p.to.y, k); p.z = mix(p.from.z, p.to.z, k * k) + Math.sin(k * Math.PI) * p.arc; p.rot += p.vr * s;
          continue;
        }
        const slow = Math.exp(-p.drag * s);
        p.vx *= slow; p.vy *= slow; p.vz = p.vz * slow - p.g * s;
        p.x += p.vx * s + (p.sway ? Math.sin(p.t / 120 + p.rot) * 0.8 : 0); p.y += p.vy * s; p.z += p.vz * s; p.rot += p.vr * s;
        if (p.g && p.z < 0) { p.z = 0; p.vz *= -0.3; p.vx *= 0.5; p.vr *= 0.4; }
        if (p.grow) p.size += p.grow * s;
      }
      list = list.filter(p => p.t < p.life);
    },
    clear() { list = []; },
    get count() { return list.length; },

    // pass: 'ground' for what lies on it, 'drift' for dust and the like, 'sign' for everything else, on top
    // big: how much to enlarge words on a small screen    left, right: what can be seen, so no word is cut off at the edge
    draw(ctx, pass, big = 1, { left = -Infinity, right = Infinity } = {}) {
      for (const p of list) {
        if (p.t < 0 || (p.ground ? 'ground' : DRIFTS.has(p.kind) ? 'drift' : 'sign') !== pass) continue;
        const k = p.t / p.life, y = p.y - p.z;
        ctx.save();
        if (p.kind === 'puff') { ctx.globalAlpha = (1 - k) * (p.alpha ?? 0.85); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, y, p.size, 0, TAU); ctx.fill(); }
        else if (p.kind === 'shard') { ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.translate(p.x, y); ctx.rotate(p.rot); ctx.fillStyle = p.color; ctx.beginPath(); ctx.moveTo(-p.size, p.size * 0.6); ctx.lineTo(0, -p.size); ctx.lineTo(p.size, p.size * 0.4); ctx.fill(); }
        else if (p.kind === 'leaf') { ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.translate(p.x, y); ctx.rotate(p.rot); ctx.fillStyle = p.color; ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, TAU); ctx.fill(); }
        else if (p.kind === 'doze') { ctx.globalAlpha = clamp((1 - k) * 2.4, 0, 0.95) * clamp(k * 8); ctx.translate(p.x, y); ctx.rotate(Math.sin(p.rot) * 0.2); ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-p.size, -p.size); ctx.lineTo(p.size, -p.size); ctx.lineTo(-p.size, p.size); ctx.lineTo(p.size, p.size); ctx.lineWidth = 7; ctx.strokeStyle = '#2a150b70'; ctx.stroke(); ctx.lineWidth = 3.6; ctx.strokeStyle = '#fff'; ctx.stroke(); }
        else if (p.kind === 'mote') { ctx.globalAlpha = Math.min(1, (1 - k) * 4); ctx.fillStyle = p.color; shade(ctx, { blur: 4, down: 2 }); ctx.beginPath(); ctx.arc(p.x, y, p.size + 1, 0, TAU); ctx.fill(); }
        else if (p.kind === 'load') { ctx.translate(p.x, y); ctx.rotate(p.rot); LOADS[p.what].draw(ctx); }
        else if (p.kind === 'ring') { const r = p.size * (0.3 + 0.9 * ease.out(k)); ctx.globalAlpha = 1 - k; ctx.strokeStyle = p.color; ctx.lineWidth = p.width; ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * SLANT * 0.8, 0, 0, TAU); ctx.stroke(); }
        else if (p.kind === 'wave') { const r = 12 + p.size * ease.out(k); ctx.globalAlpha = 1 - k; ctx.strokeStyle = p.color; ctx.lineWidth = 6 * (1 - k * 0.5); ctx.lineCap = 'round'; ctx.beginPath(); const mid = p.dir > 0 ? -0.35 : Math.PI + 0.35; ctx.arc(p.x, y, r, mid - 0.6, mid + 0.6); ctx.stroke(); }
        else if (p.kind === 'word') this.drawWord(ctx, p, k, big, left, right);
        else if (p.kind === 'sign') {      // it slams down, stays, and goes
          const size = (k < 0.14 ? mix(p.from, 0.92, k / 0.14) : mix(0.92, p.to ?? 1, clamp((k - 0.14) / 0.1))) * big;
          ctx.globalAlpha = clamp((1 - k) * 5); ctx.translate(clamp(p.x, left + p.half * big, right - p.half * big), y - ease.out(k) * p.rise); ctx.scale(size, size); p.draw(ctx);
        }
        ctx.restore();
      }
    },
    drawWord(ctx, p, k, big, left, right) {
      big *= p.size;
      const sure = p.style === 'sure', hurt = p.style !== 'call' && !sure, pop = k < 0.12 ? mix(0.5, 1.12, k / 0.12) : mix(1.12, 1, clamp((k - 0.12) / 0.1));
      ctx.globalAlpha = clamp((1 - k) * 5);
      ctx.font = hurt ? '400 34px "Alfa Slab One", Rockwell, serif' : '800 20px Archivo, system-ui, sans-serif';
      const half = (ctx.measureText(p.text).width / 2 + 14) * big;
      ctx.translate(clamp(p.x, left + half, right - half), p.y - p.z - ease.out(k) * (hurt ? 26 : 8)); ctx.scale(pop * big, pop * big);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (hurt && p.glow) { ctx.save(); ctx.shadowColor = GLOW; ctx.shadowBlur = 26; ctx.fillStyle = GLOW; ctx.fillText(p.text, 0, 0); ctx.fillText(p.text, 0, 0); ctx.restore(); }
      if (hurt) { shade(ctx); ctx.fillStyle = p.style === 'cut' ? '#ff3d86' : '#fff'; ctx.fillText(p.text, 0, 0); ctx.fillText(p.text, 0, 0); return; }
      const w = ctx.measureText(p.text).width + 22;
      ctx.fillStyle = sure ? DEEP : '#2a150b'; ctx.beginPath(); ctx.roundRect(-w / 2, -16, w, 32, sure ? 16 : 9); ctx.fill();
      if (sure) { ctx.strokeStyle = GLOW; ctx.lineWidth = 3; ctx.stroke(); }
      ctx.fillStyle = sure ? GLOW : '#fff'; ctx.fillText(p.text, 0, 1);
    },
  };
}
