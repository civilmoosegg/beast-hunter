// The bravery dial: it appears where bravery is won or lost, so nobody has to look away from the fight.
// Bravery belongs to the whole side, so each side has a single dial that jumps to wherever it matters.
// It shows what it is told. cues/tally.js decides the numbers.
import { TAU, mix, clamp, ease } from '../core/math.js';
import { readable } from './layout.js';
import { shade, bare } from './soft.js';

const R = 28, COUNT = 320, HOLD = 1050, FADE = 220, SHATTER = 430, REFILL = 480;
const INK = '#2a150b', COLOR = ['#f3b62f', '#ff6a45'], HOT = '#dd3516';

// max and breaks: one number per side. sides: the ones that are shown. least: how small a dial may look, in pixels from its center.
// counts: in the training, how much the dummy had. Its dial says what it has taken, from 0 up, and not what it has left. And nobody is about to break
// spare: how far past the bounds a number may go    alone: there are no bars on top, so the dial also says when a side breaks
export function createDials({ camera, max, breaks, sides = [0, 1], least = 21, spare = 30, alone = false, counts = null }) {
  const make = side => ({ side, at: null, age: 1e9, from: max[side], to: max[side], shown: max[side], ghost: max[side], text: '', size: 1, dir: 1, burst: null, out: 0, next: null });
  let dials = [make(0), make(1)];

  function begin(d, o) {
    d.next = null;
    Object.assign(d, { at: o.at, from: o.from, to: o.to, text: o.text, size: o.size ?? 1, dir: o.dir ?? d.dir, age: 0, burst: null });
  }
  const life = d => (d.burst === null ? COUNT + HOLD : SHATTER + REFILL + HOLD);
  const visible = d => d.at && (d.burst ?? d.age) < life(d) + FADE;

  return {
    shows: side => sides.includes(side),       // (side, at) => whether a dial is drawn there
    // at: a beast, or a place { x, y }. delay: wait for the particles to arrive
    show(side, at, { delay = 0, ...o }) {
      if (counts && side) { o.from = counts - o.from; o.to = counts - o.to; }
      const d = dials[side];
      if (d.next) begin(d, d.next);
      if (delay) d.next = { at, ...o, delay }; else begin(d, { at, ...o });
    },
    // the dial shatters, and fills up again to where the side recovers
    burst(side, at, { to, out }) { if (!alone) return; const d = dials[side]; Object.assign(d, { at, from: 0, to, burst: 0, out, text: '', size: 1.15 }); },
    clear() { dials = [make(0), make(1)]; },

    update(dt) {
      for (const d of dials) {
        if (d.next && (d.next.delay -= dt) <= 0) begin(d, d.next);
        d.age += dt;
        if (d.burst !== null) {
          d.burst += dt;
          d.shown = d.ghost = d.to * ease.both(clamp((d.burst - SHATTER) / REFILL));
        } else {
          d.shown = mix(d.from, d.to, ease.out(clamp(d.age / COUNT)));
          // what was just lost stays white for a moment, and so does what is won before it fills up
          if (d.to > d.from) { d.ghost = d.to; d.shown = mix(d.from, d.to, ease.both(clamp((d.age - 260) / 420))); } else d.ghost = mix(d.from, d.to, ease.both(clamp((d.age - COUNT) / 380)));
        }
      }
    },

    draw(ctx) {
      const big = readable(camera.scale, R, least), bounds = camera.bounds;
      const list = dials.filter(d => visible(d) && this.shows(d.side, d.at)).map(d => {
        const a = d.at, f = a.foot ? a.foot() : a, r = R * big * d.size;
        const lift = a.rig ? a.z + a.rig.tall + 12 : 30;
        return { d, r, x: clamp(f.x, bounds.left + r + 8, bounds.right - r - 8), y: Math.max(bounds.top + r + 8, f.y - lift - r) };
      });
      // two dials side by side never cover each other, and their numbers go on the outside
      if (list.length === 2) {
        const [p, q] = list.sort((a, b) => a.x - b.x), want = p.r + q.r + 22 * big, gap = q.x - p.x;
        if (gap < want && Math.abs(p.y - q.y) < p.r + q.r) { p.x -= (want - gap) / 2; q.x += (want - gap) / 2; }
        p.dir = -1; q.dir = 1;
      }
      for (const { d, r, x, y, dir = d.dir } of list) {
        const t = d.burst ?? d.age, k = r / R, shake = d.burst !== null && t < SHATTER ? 5 * (1 - t / SHATTER) : 0;
        const pop = d.age < 130 ? mix(0.7, 1.14, d.age / 130) : mix(1.14, 1, clamp((d.age - 130) / 110));
        ctx.save();
        ctx.globalAlpha = clamp((life(d) + FADE - t) / FADE);
        ctx.translate(x + Math.sin(t * 0.21) * shake, y); ctx.scale(k * pop, k * pop);
        face(ctx, d, t);
        if (d.text) delta(ctx, d, dir, x, r);
        ctx.restore();
      }
    },
  };

  function face(ctx, d, t) {
    const full = max[d.side], pips = breaks[d.side], broken = d.burst !== null && t < SHATTER, arc = (from, to, color, w = 9) => { if (to - from < 0.002) return; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, R - 5, TAU * (from - 0.25), TAU * (to - 0.25)); ctx.stroke(); };
    ctx.lineCap = 'butt';
    ctx.fillStyle = broken ? HOT : INK; ctx.beginPath(); ctx.arc(0, 0, R - 1, 0, TAU); shade(ctx); ctx.fill(); bare(ctx);
    arc(0, 1, '#ffffff2b');
    if (d.ghost > d.shown) arc(d.shown / full, d.ghost / full, '#fff');
    arc(0, d.shown / full, COLOR[d.side]);
    if (broken) {
      const k = ease.out(t / SHATTER);
      ctx.save(); ctx.globalAlpha *= 1 - k; ctx.strokeStyle = COLOR[d.side]; ctx.lineWidth = 9;
      for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * 44 * k, Math.sin(a) * 44 * k, R - 5, a - 0.27 + k, a + 0.27 + k); ctx.stroke(); }
      ctx.restore();
    }
    ctx.fillStyle = !broken && !counts && d.shown <= 5.5 ? '#ff9d80' : '#fff'; ctx.font = '400 25px "Alfa Slab One", Rockwell, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(Math.round(d.shown), 0, 1.5);
    // how many times this side has been broken
    if (d.burst !== null) for (let i = 0; i < pips; i++) {
      ctx.beginPath(); ctx.arc((i - (pips - 1) / 2) * 17, R + 14, 7.5, 0, TAU); ctx.fillStyle = INK; ctx.fill();
      ctx.beginPath(); ctx.arc((i - (pips - 1) / 2) * 17, R + 14, 4.5, 0, TAU); ctx.fillStyle = i < d.out ? '#ffffff4d' : COLOR[d.side]; ctx.fill();
    }
  }
  function delta(ctx, d, dir, x, r) {
    const k = ease.out(clamp(d.age / 500)), { left, right } = camera.bounds, end = x + dir * r * 2.7;
    if (end > right + spare || end < left - spare) dir = -dir;
    ctx.font = '400 33px "Alfa Slab One", Rockwell, serif'; ctx.textAlign = dir > 0 ? 'left' : 'right'; ctx.textBaseline = 'middle';
    const px = dir * (R + 9), py = -6 - 10 * k;
    ctx.fillStyle = '#fff'; shade(ctx); ctx.fillText(d.text, px, py); ctx.fillText(d.text, px, py);      // twice, because a number has to be read at once
  }
}
