// The brambles that cross the map in a fight. Which way each one goes, and where it stops, is what the rules say: here they only wait,
// bounce along, take root and come apart. i: which one, the same as in s.brambles of rules/hazards.js.
import { TAU, clamp, mix, hump } from '../core/math.js';
import { stamp } from './stamp.js';
import { BRAMBLES, ROLLING } from './things/brambles.js';

const BALL = 34, BIG = 0.94, SPIN = 52;      // how high its middle is, its size, and how far it goes for each radian it turns
const FOOT = 16;                              // how far below the middle of its place it touches the ground
const HOP = 40, FLAT = 90;                    // how high it bounces from one place to the next, and how long it stays squashed as it lands
const EDGE = [32, 52], IDLE = { high: 20, lasts: 0.62 };      // how far from the first place it waits, closer if it comes straight from a side, where a narrow screen ends. How it bounces there

// One that rolls, with where it touches the ground at the origin. lift: how high it is over it. flat: how squashed it is, from 0 to 1
export function rolling(ctx, turn, lift = 0, flat = 0) {
  const near = clamp(1 - lift / 130, 0.45);
  ctx.fillStyle = '#2a150b45'; ctx.beginPath(); ctx.ellipse(0, 0, 38 * near * (1 + flat * 0.2), 13 * near, 0, 0, TAU); ctx.fill();
  ctx.translate(0, -lift); ctx.scale(1 + flat * 0.2, 1 - flat * 0.24); ctx.translate(0, -BALL); ctx.rotate(turn); stamp(ctx, ROLLING.draw, ROLLING.box);
}
// how high one is that isn't in a fight, for how many bounces it has done
export const bounce = n => hump(n % 1) * HOP;

export function createBrambles(map, layout, calm = () => false) {
  let all = [];
  // at: how many places along its way it is. The first one is 0, and it goes on in the same line before it and after the last
  const place = (o, at) => { o.at = at; o.x = o.from.x + o.go.x * at; o.y = o.from.y + o.go.y * at; };
  const b = {
    get all() { return all; },
    // the ones that wait for the round to start: [{ way }]
    set(list) {
      all = list.map(({ way }, i) => {
        const from = layout.spot(way[0]), to = layout.spot(way[1]), go = { x: to.x - from.x, y: to.y - from.y }, far = Math.hypot(go.x, go.y);
        const o = { i, way, from, go, far, waits: true, z: 0, turn: i * 2, hop: 0, flat: 0, shown: 0, rooted: false, gone: false, jolt: 0, phase: i * 0.37 }; place(o, -EDGE[go.y ? 1 : 0] / far); return o;
      });
    },
    clear() { all = []; },
    at: i => all[i],
    // Bounces on along its way, to the place with that number, and lands in the middle of it. out: that is off the map, and it is gone
    async step(clock, i, to, ms, { out = false } = {}) {
      const o = all[i], from = o.at, lift = o.waits ? o.hop : 0; o.waits = false; o.flat = 0;
      await clock.tween(ms, k => {
        const at = mix(from, to, k); o.turn += (Math.sign(o.go.x) || 1) * (at - o.at) * o.far / SPIN; place(o, at);
        o.shown = out ? clamp(1.5 - k * 1.5) : 1; o.hop = hump(k) * HOP + lift * (1 - k);
      });
      o.hop = 0; o.flat = 1; if (out) o.gone = true;
    },
    root(i) { Object.assign(all[i], { rooted: true, jolt: 1, turn: 0, hop: 0 }); },
    // it came apart. What flies off is up to whoever says so
    burst(i) { all[i].gone = true; },
    update(dt) {
      for (const o of all) {
        o.phase += dt / 1000; o.jolt *= Math.exp(-dt / 260); o.flat *= Math.exp(-dt / FLAT);
        if (!o.waits) continue;
        o.shown = Math.min(1, o.shown + dt / 350); if (calm()) { o.hop = 0; continue; }
        const k = o.phase / IDLE.lasts % 1; if (k < o.was) o.flat = 0.8; o.was = k; o.hop = hump(k) * IDLE.high; o.turn = o.i * 2 + Math.sin(o.phase * 2.4) * 0.16;
      }
    },
    seen: () => all.filter(o => !o.gone && o.shown > 0.01),
    draw(ctx, o) {
      const shake = Math.sin(o.phase * 46) * o.jolt;
      ctx.save(); ctx.globalAlpha *= o.shown; ctx.translate(o.x, o.y + FOOT); ctx.scale(BIG, BIG);
      if (o.rooted) { ctx.scale(1 + o.jolt * 0.18, 1 - o.jolt * 0.22); ctx.translate(shake * 4, 0); stamp(ctx, BRAMBLES[1].draw, BRAMBLES[1].box); ctx.restore(); return; }
      rolling(ctx, o.turn, o.hop, o.flat); ctx.restore();
    },
    // which way each one that waits will go: a small arrow in front of it. big: how much to enlarge it on a small screen
    arrows(ctx, big = 1) {
      for (const o of all) if (o.waits) {
        const nudge = calm() ? 0 : Math.sin(o.phase / IDLE.lasts * TAU) * 3, r = 50 + 9 * big + nudge;
        ctx.save(); ctx.globalAlpha *= o.shown; ctx.translate(o.x + o.go.x / o.far * r, o.y + FOOT - BALL + o.go.y / o.far * r); ctx.rotate(Math.atan2(o.go.y, o.go.x)); ctx.scale(big, big);
        ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-7, -14); ctx.lineTo(-2, 0); ctx.lineTo(-7, 14); ctx.closePath();
        ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = '#2a150b'; ctx.stroke(); ctx.fillStyle = '#fff3d6'; ctx.fill(); ctx.restore();
      }
    },
  };
  return b;
}
