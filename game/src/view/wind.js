// The wind that carries the brambles. Each one has a current of its own, along the way it goes: a light one while it waits, and a strong gust
// that gets there just before it does. It is only looks: which way each one goes is what the rules say, and nothing here changes it.
import { TAU, clamp, rand } from '../core/math.js';

const AIR = '#fffaf0', SAND = ['#fff0cd', '#a8703c', '#c98f54'];
const LIGHT = { every: 760, speed: 330, long: 190, alpha: 0.72, wide: 4.6 }, STRONG = { streaks: 9, grains: 22, over: 620, speed: 900, long: 250, alpha: 0.85, wide: 6 };
const BEHIND = 110, PAST = 130, STEP = 11;      // how far before the first place it starts and after the last it ends, and between the points of a line
const any = list => list[Math.floor(Math.random() * list.length)];

// The line that one breath of air draws: nearly straight, and it may curl once on the way. Points in order, STEP apart
function trail(o, aside, curls) {
  const ux = o.go.x / o.far, uy = o.go.y / o.far, full = BEHIND + o.far * (o.way.length - 1) + PAST, bend = rand(0, TAU), high = rand(5, 11), at = curls ? rand(0.35, 0.75) * full : Infinity, r = rand(13, 20), out = [];
  const x0 = o.from.x - ux * BEHIND, y0 = o.from.y - uy * BEHIND + aside, side = ux < 0 ? -1 : 1, on = s => [x0 + ux * s, y0 + uy * s + Math.sin(s / 95 + bend) * high];
  for (let s = 0; s <= full; s += STEP) {
    if (s < at || s >= at + STEP) { out.push(on(s)); continue; }
    // the curl goes on ahead while it turns, or it would be a ring
    const n = Math.round(TAU * r / STEP) + 3, ahead = 2.2 * r; for (let i = 0; i < n; i++) { const a = i / n * TAU, [x, y] = on(s + ahead * i / n); out.push([x + Math.sin(a) * r * side, y - (1 - Math.cos(a)) * r * 0.85]); }
    s += ahead - STEP;
  }
  return out;
}

export function createWind(calm = () => false) {
  let lines = [], grains = [];
  const breath = (o, how, wait = 0) => lines.push({ i: o.i, points: trail(o, rand(-34, 10), Math.random() < 0.4), head: -wait * how.speed / 1000, speed: how.speed * rand(0.85, 1.15), long: how.long * rand(0.8, 1.2), alpha: how.alpha, wide: how.wide });
  // a grain of sand that flies low along the way
  function grain(o, speed, wait = 0) {
    const ux = o.go.x / o.far, uy = o.go.y / o.far, v = speed * rand(0.7, 1.1), start = rand(-BEHIND, o.far * 2);
    grains.push({ i: o.i, x: o.from.x + ux * start, y: o.from.y + uy * start + rand(-26, 26), vx: ux * v, vy: uy * v, t: -wait, life: rand(450, 900), size: rand(1.8, 4), z: rand(4, 26), hop: rand(0, TAU), color: any(SAND) });
  }
  return {
    get lines() { return lines; }, get grains() { return grains; },
    clear() { lines = []; grains = []; },
    // the gust that takes a bramble along
    gust(o) {
      if (calm()) return;
      for (let n = 0; n < STRONG.streaks; n++) breath(o, STRONG, n / STRONG.streaks * STRONG.over);
      for (let n = 0; n < STRONG.grains; n++) grain(o, STRONG.speed * 0.8, rand(0, STRONG.over));
    },
    // all: the brambles there are. The ones that wait have air around them all the time
    update(dt, all) {
      if (calm()) return void this.clear();
      for (const o of all) if (o.waits && (o.airs = (o.airs ?? o.i * LIGHT.every / 3) - dt) <= 0) { o.airs += LIGHT.every * rand(0.8, 1.2); breath(o, LIGHT); grain(o, LIGHT.speed); }
      for (const l of lines) l.head += l.speed * dt / 1000;
      for (const g of grains) { g.t += dt; if (g.t > 0) { g.x += g.vx * dt / 1000; g.y += g.vy * dt / 1000; } }
      lines = lines.filter(l => l.head - l.long < l.points.length * STEP); grains = grains.filter(g => g.t < g.life);
    },
    draw(ctx) {
      if (!lines.length && !grains.length) return;
      ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = AIR;
      for (const { points, head, long, alpha, wide } of lines) {
        const last = points.length - 1, from = Math.max(0, Math.ceil((head - long) / STEP)), to = Math.min(last, Math.floor(head / STEP));
        // thin at both ends, and it comes and goes with the ends of its way
        for (let n = from; n < to; n++) {
          const k = Math.sin(clamp((n * STEP - head + long) / long) * Math.PI), ends = clamp(Math.min(n, last - n) / 12);
          ctx.globalAlpha = alpha * ends * (0.3 + 0.7 * k); ctx.lineWidth = 0.6 + wide * k; ctx.beginPath(); ctx.moveTo(...points[n]); ctx.lineTo(...points[n + 1]); ctx.stroke();
        }
      }
      for (const g of grains) if (g.t > 0) {
        const k = g.t / g.life; ctx.globalAlpha = clamp((1 - k) * 3) * clamp(k * 8) * 0.9; ctx.fillStyle = g.color;
        ctx.beginPath(); ctx.arc(g.x, g.y - g.z - Math.abs(Math.sin(g.hop + g.t / 110)) * 9, g.size, 0, TAU); ctx.fill();
      }
      ctx.restore();
    },
  };
}
