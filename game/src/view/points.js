// What everybody does, in points, where the match has no dials: a white number next to the dummy with what it takes, with a blue edge for the player's team
// and a red one for the rival's, and right beside it, at the same time, a smaller yellow one with the bravery won by the same blow. The more it is, the bigger the
// number, and the deeper and longer it sounds. Food is seen doing its part: the number comes as it would have been, the berries fly into it, and it grows where it is and takes their color. It answers to the
// same names as dials.js. cues/tally.js decides the numbers.
import { clamp, mix, ease } from '../core/math.js';
import { berries } from './badges.js';
import { readable } from './layout.js';
import { match } from '../rules/index.js';

const FLY = 260, SHOWN = 190;      // how long the berries take to get to the number, and how long it is seen as it was before
const LIFE = 1500, LEAVES = 220, HIGH = 40, SLOTS = 3, GAP = 5;      // how long a number is there and how long it takes to go, how high it is, how many fit one over the other, and what is between the two of a blow
// the edge of each team, darker around bravery, so that it is far from how light the yellow is. What food has made bigger: light blue, or orange
const EDGE = ['#1a4db8', '#b3170c'], DARK = ['#0e2a66', '#620b05'], FED = ['#8ff3ff', '#ffb03a'], BRAVE = '#ffdc3c', FONT = '400 40px "Alfa Slab One", Rockwell, serif';
// how big a number is, from 0 for the smallest to 1 for the biggest there can be, more or less
export const weight = n => clamp((n - 1) / 34) ** 0.6;
// how long after a number is seen the food makes it grow
export const ripe = food => SHOWN + FLY + (food - 1) * 90;
export function createPoints({ fx, clock, camera, play }) {
  let flying = [], plates = [], paired = new Set();      // plates: { x, y, side, slot, dmg, brave, t, life, glow, grew }. paired: whose bravery is already on the plate of its blow
  const at = a => (a.foot ? a.foot() : a), size = n => 0.95 + 1.15 * weight(n), zoom = () => readable(camera.scale, 34, 16);
  function strikes(x, y, n, side) {
    const k = weight(n), color = side ? '#ff8d6b' : '#8fc0ff'; fx.ring(x, y + 30, { size: 60 + 120 * k, color, width: 6 + 8 * k }); play('score', { x, y }, { power: 0.25 + 0.75 * k });
    if (k > 0.4) { camera.shake(0.7 * k); fx.chips(x, y + 30, { n: Math.round(18 * k), power: 0.5 + k, z: 90, colors: side ? ['#ff8d6b', '#ffd9a8', '#fff'] : ['#ffd65c', '#fff', '#8fc0ff'] }); }
  }
  const add = p => { plates.push({ dmg: 0, brave: 0, t: 0, life: LIFE, glow: false, grew: 1e9, slot: 0, ...p }); return plates.at(-1); };
  const points = {
    shows: () => true,
    show(side, a, { from, to, by, wins = 0, delay = 0 }) {
      const n = Math.abs(to - from), f = at(a), up = a.rig ? a.rig.tall + a.z : 60;
      if (side !== 2) { if (paired.delete(a)) return; return void clock.wait(Math.max(1, delay)).then(() => add({ x: at(a).x, y: at(a).y - up - 20, side, brave: n })); }
      if (wins) paired.add(by);
      // on the side of whoever did it, in the first place where nothing can be read any more
      const who = by?.side ? 1 : 0, used = plates.filter(p => p.dmg && p.side === who && p.t < p.life - LEAVES), slot = [...Array(SLOTS).keys()].find(i => !used.some(p => p.slot === i)) ?? used[0].slot; plates = plates.filter(p => !(p.dmg && p.side === who && p.slot === slot));
      const food = by?.food || 0, plain = n / (1 + food * match.MATCH.step), grows = food && plain % 1 === 0, x = f.x + (who ? 1 : -1) * 128, y = f.y - up * 0.3 + (zoom() - 1) * 60 - slot * 66 * zoom(), p = add({ x, y, edge: f.x + (who ? 1 : -1) * 84, side: who, slot, dmg: grows ? plain : n, brave: wins }); strikes(x, y, p.dmg, who); if (!grows) return;
      const g = at(by); for (let i = 0; i < food; i++) flying.push({ t: -SHOWN - i * 90, from: { x: g.x, y: g.y - 30 }, to: p });
      clock.wait(ripe(food)).then(() => { Object.assign(p, { dmg: n, t: LEAVES, life: LIFE + 250, glow: true, grew: 0 }); play('coin', a, { power: 0.8 }); strikes(x, y, n, who); });
    },
    burst() {}, clear() { flying = []; plates = []; paired.clear(); },
    update(dt) { for (const b of flying) b.t += dt; for (const p of plates) { p.t += dt; p.grew += dt; } flying = flying.filter(b => b.t < FLY); plates = plates.filter(p => p.t < p.life); },
    draw(ctx) {
      const { left, right, top } = camera.bounds;
      for (const p of plates) {
        // one bravery is always one bravery: only the damage gets bigger with what it is
        const parts = [[p.dmg, p.glow ? FED[p.side] : '#fff', EDGE[p.side], size(p.dmg)], [p.brave, BRAVE, DARK[p.side], 0.72 * size(p.brave)]].filter(x => x[0]).map(([n, color, edge, k]) => { const s = k * zoom(); ctx.font = FONT; return { text: '+' + n, color, edge, s, w: (ctx.measureText('+' + n).width + 12) * s }; });
        const wide = parts.reduce((n, x) => n + x.w, GAP * (parts.length - 1)), high = HIGH * Math.max(...parts.map(x => x.s)), pop = p.t < 90 ? mix(0.5, 1.14, p.t / 90) : mix(1.14, 1, clamp((p.t - 90) / 90));
        // a wide one grows away from the dummy
        const mid = p.edge === undefined ? p.x : p.side ? Math.max(p.x, p.edge + wide / 2) : Math.min(p.x, p.edge - wide / 2);
        ctx.save(); ctx.globalAlpha = clamp((p.life - p.t) / LEAVES); ctx.translate(clamp(mid, left + wide / 2 + 8, right - wide / 2 - 8), Math.max(top + high / 2 + 8, p.y)); ctx.scale(pop, pop); let x = -wide / 2;
        parts.forEach((o, i) => {
          const grown = !i && p.grew < 260 ? 1 + 0.45 * (1 - p.grew / 260) : 1; ctx.save(); ctx.translate(x + o.w / 2, 0); ctx.scale(o.s * grown, o.s * grown);
          ctx.font = FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 13; ctx.strokeStyle = o.edge; ctx.strokeText(o.text, 0, 2); ctx.fillStyle = o.color; ctx.fillText(o.text, 0, 2); ctx.restore(); x += o.w + GAP;
        });
        ctx.restore();
      }
      const big = readable(camera.scale, 20, 13);
      for (const b of flying) { const k = ease.both(clamp(b.t / FLY)); ctx.save(); ctx.translate(mix(b.from.x, b.to.x, k), mix(b.from.y, b.to.y, k) - 70 * Math.sin(k * Math.PI)); const s = big * (b.t < 0 ? 0.8 + 0.25 * clamp(1 + b.t / SHOWN) : 1.05); ctx.scale(s, s); berries(ctx); ctx.restore(); }
    },
  };
  return points;
}
