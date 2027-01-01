// What the dummy is going to shoot. While the teams are placed, only its shape, as a sign over its head. Then where it goes, on the ground at everybody's feet,
// up to whatever stops it, and what it takes from whom. And the shot itself. rules/beam.js says what ground it covers.
import { outline, match } from '../rules/index.js';
import { BEAMS } from '../core/shapes.js';
import { clamp, ease } from '../core/math.js';
import { WIDE, SLANT, readable } from './layout.js';
import { GLOW, DEEP, RIVAL } from './visitor.js';
import { shade, bare, NIGHT } from './soft.js';
import { berries } from './badges.js';

const BOLT = globalThis.Path2D && new Path2D('M3-16L-10 3H-2L-4 16 10-4H2Z'), drawn = {};
const LOW = 10, FAR = 18, WAYS = 72, SWING = 620, PINK = '#ff5fa8', NEAR = '#2b1b45';      // FAR: how long it is, in places. SWING: how long it takes to turn to somewhere else
export const TONES = { none: '#ff9ccb', mine: GLOW, theirs: '#ff7a5c' };      // whose doing it is: nobody's, or the ship that tazed the dummy
const again = shape => (shape === 'star' ? WAYS / 3 : WAYS);      // after how many ways it looks the same

export function createShot(world) {
  let t = 0;
  const middle = () => { const l = shot.body.map(world.spot); return { x: l.reduce((n, a) => n + a.x, 0) / l.length, y: l.reduce((n, a) => n + a.y, 0) / l.length }; };
  // a ship has made it go that way
  function bolt(ctx, a, o) {
    const turn = a.at * 2 * Math.PI / WAYS, far = 2.7, big = readable(world.camera.scale, 22, 13); ctx.save(); ctx.translate(o.x + Math.cos(turn) * far * WIDE, o.y + LOW + Math.sin(turn) * far * WIDE * SLANT); ctx.scale(big, big);
    ctx.beginPath(); ctx.arc(0, 0, 23, 0, 2 * Math.PI); shade(ctx, { ink: NIGHT }); ctx.fillStyle = a.tone === 'mine' ? DEEP : RIVAL.deep; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = TONES[a.tone]; ctx.stroke(); ctx.fillStyle = TONES[a.tone]; ctx.fill(BOLT); ctx.restore();
  }
  // the shape it is going to have, over its head, or beside it when there is no room
  function sign(ctx, name) {
    const a = world.get(match.TARGET); if (!a) return;
    const f = a.foot(), big = readable(world.camera.scale, 34, 21), { top } = world.camera.bounds, high = f.y - a.z - a.rig.tall - 34 * big, low = top + 40 * big, x = high < low ? f.x + 96 : f.x, y = Math.max(high, low) + (world.settings.calm?.() ? 0 : 3 * Math.sin(t / 420)), d = drawn[name] ??= { line: BEAMS[name].line && new Path2D(BEAMS[name].line), solid: BEAMS[name].solid && new Path2D(BEAMS[name].solid) };
    ctx.save(); ctx.translate(x, y); ctx.scale(big, big); ctx.beginPath(); ctx.arc(0, 0, 31, 0, 2 * Math.PI); shade(ctx, { ink: NIGHT }); ctx.fillStyle = NEAR; ctx.fill(); bare(ctx); ctx.lineWidth = 4; ctx.strokeStyle = PINK; ctx.stroke();
    ctx.scale(1.75, 1.75); ctx.translate(-12, -12); ctx.fillStyle = ctx.strokeStyle = '#ffd0e6'; ctx.lineWidth = 4; ctx.lineCap = 'round'; if (d.solid) ctx.fill(d.solid); if (d.line) ctx.stroke(d.line); ctx.fillStyle = PINK; ctx.beginPath(); ctx.arc(...BEAMS[name].from, 3.6, 0, 2 * Math.PI); ctx.fill(); ctx.restore();
  }
  // what being hit takes, over whoever is in the way
  function toll(ctx, a) {
    const f = a.foot(), big = readable(world.camera.scale, 18, 12); ctx.save(); ctx.translate(f.x, f.y - a.z - a.rig.tall - 20 * big); ctx.scale(big, big); ctx.font = '400 20px "Alfa Slab One", Rockwell, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const says = shot.says, w = ctx.measureText(says).width + 18; ctx.beginPath(); ctx.roundRect(-w / 2, -15, w, 30, 9); shade(ctx, { ink: NIGHT }); ctx.fillStyle = '#c21a5b'; ctx.fill(); bare(ctx); ctx.fillStyle = '#fff'; ctx.fillText(says, 0, 1); ctx.restore();
  }
  const shot = {
    shape: null,      // what it will look like, while nobody knows where it goes
    aims: [],         // where it goes: [{ shape, way, wide, tone }]. at: where it is being drawn, on its way there
    hits: [],         // whom it is going to hit, by their keys
    says: `−${Math.round(match.MATCH.loses * 100)}%`,      // what each of them costs
    solids: [],       // what stands on the map, for it to stop at
    fire: null,       // the shot: { far: how far it has got, k: how bright it is }
    body: [],         // the places the dummy takes up
    food: [],         // what falls for whoever is being fed: [{ x, y, z }]
    feeds: [],        // whom the player would feed, by their keys, while they haven't decided
    clear() { Object.assign(shot, { shape: null, aims: [], hits: [], fire: null, food: [], feeds: [] }); },
    // It goes somewhere else from now on. Each one turns there from the closest one there was. Returns whether any moved
    aim(list, hits = [], still = false) {
      const was = shot.aims; let moved = false;
      shot.aims = list.map(a => {
        const full = again(a.shape), off = x => ((a.way - x.at) % full + full * 1.5) % full - full / 2, from = was.length && !still ? [...was].sort((p, q) => Math.abs(off(p)) - Math.abs(off(q)))[0] : null;
        if (!from) return { ...a, at: a.way };
        const by = off(from); moved ||= Math.abs(by) > 0.01; return { ...a, from: a.way - by, at: a.way - by, t: 0 };
      });
      shot.hits = hits; return moved;
    },
    update(real) {
      t += real; for (const a of shot.aims) if (a.from !== undefined) { a.t = Math.min(SWING, a.t + real); const k = a.t / SWING; a.at = a.from + (a.way - a.from) * ease.both(k); if (k === 1) { a.at = a.way; a.from = undefined; } }
      const big = world.get(match.TARGET); if (!big) return;
      // as the trees do, it lets whoever is right behind it be seen
      const behind = [...world.actors.values(), ...world.ghosts.values()].some(a => a !== big && a.y < big.y - 20 && a.y - a.z > big.y - big.rig.tall && Math.abs(a.x - big.x) < 84); big.alpha += ((behind && !big.z ? 0.55 : 1) - big.alpha) * (1 - Math.exp(-real / 120));
    },
    draw(ctx) {
      if (!shot.body.length) return;
      const o = middle(), put = list => { ctx.beginPath(); for (const points of list) { points.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](o.x + p.x * WIDE, o.y + LOW + p.y * WIDE * SLANT)); ctx.closePath(); } }, turned = a => ({ ...a, way: a.at ?? a.way });
      ctx.save(); ctx.lineJoin = 'round';
      if (shot.fire) {
        const { far, k } = shot.fire; ctx.globalAlpha = k;
        for (const a of shot.aims) { put(outline(a, world.map, shot.body, shot.solids, far)); ctx.save(); ctx.shadowColor = TONES[a.tone]; ctx.shadowBlur = 30; ctx.fillStyle = TONES[a.tone]; ctx.fill(); ctx.restore(); ctx.save(); ctx.clip(); ctx.globalAlpha = k * 0.75; ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); ctx.lineWidth = 9; ctx.strokeStyle = TONES[a.tone]; ctx.stroke(); }
      } else for (const a of shot.aims) {
        const moves = a.from !== undefined; put(outline(turned(a), world.map, shot.body, shot.solids, FAR)); ctx.fillStyle = TONES[a.tone] + (moves ? '88' : '55'); ctx.fill();
        ctx.save(); shade(ctx, { ink: NIGHT }); ctx.lineWidth = moves ? 9 : 6; ctx.strokeStyle = TONES[a.tone]; ctx.setLineDash([20, 13]); ctx.lineDashOffset = world.settings.calm?.() ? 0 : -t / 22; ctx.stroke(); ctx.restore(); if (a.tone !== 'none') bolt(ctx, a, o);
      }
      ctx.restore();
    },
    over(ctx) {
      for (const b of shot.food) { ctx.save(); ctx.globalAlpha = clamp(b.alpha ?? 1); ctx.translate(b.x, b.y + LOW - b.z); berries(ctx); ctx.restore(); }
      for (const [i, key] of shot.feeds.entries()) {
        const a = world.get(key); if (!a) continue; const k = world.settings.calm?.() ? 1 : ((t + 1300 - i * 130) % 1300) / 700, f = a.foot(), big = readable(world.camera.scale, 22, 13);
        if (k <= 1) { ctx.save(); ctx.globalAlpha = Math.min(1, k * 5); ctx.translate(f.x, f.y - a.rig.tall * 0.6 - a.z - 150 * (1 - k * k)); ctx.scale(big, big); berries(ctx); ctx.restore(); }
      }
      if (shot.shape) sign(ctx, shot.shape);
      if (!shot.fire && shot.aims.every(a => a.from === undefined)) for (const key of shot.hits) { const a = world.get(key); if (a) toll(ctx, a); }
    },
  };
  return shot;
}
export const coatOf = side => (side ? RIVAL.glow : GLOW);
