// The shell around everybody of a side that has just broken: nothing gets through it. It has a layer for each beat that is left, and the outer
// one bursts at the end of each beat, so how long it lasts can be counted. It is the same on all of them, whatever they are.
import { TAU, clamp, ease, hump, mix } from '../core/math.js';

const EDGE = '#fff8e2', RIM = '#8a5a26', GROW = 260, BURST = 520, HIT = 260, GAP = 15, BITS = 7;

// calm: whether nothing should fly around
export function createShells(calm = () => false) {
  let layers = [0, 0], age = [1e9, 1e9], bursts = [];      // bursts: the layers that are breaking right now, { side, layer, t }
  const hits = new Map();
  // how big a layer is around one of them, 0 for the one inside. It holds the whole animal, whatever its species
  const size = (a, layer) => ({ rx: 56 + a.rig.scale * 10 + layer * GAP, ry: a.rig.tall * 0.62 + 10 + layer * GAP });
  const middle = a => { const f = a.foot(); return { x: f.x, y: f.y - a.z - a.rig.tall * 0.44 }; };

  function wall(ctx, a, layer, glow) {
    const { rx, ry } = size(a, layer), k = ease.out(clamp(age[a.side] / GROW)), s = mix(1.5, 1, k) * (1 + 0.07 * glow);
    ctx.save(); ctx.globalAlpha *= k; ctx.scale(s, s);
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
    if (!layer) { const g = ctx.createRadialGradient(0, 0, ry * 0.55, 0, 0, rx); g.addColorStop(0, `rgb(255 248 226 / ${0.5 * glow})`); g.addColorStop(1, `rgb(255 248 226 / ${0.42 + 0.5 * glow})`); ctx.fillStyle = g; ctx.fill(); }
    ctx.lineWidth = 6.5; ctx.strokeStyle = RIM; ctx.stroke(); ctx.lineWidth = 3.5; ctx.strokeStyle = EDGE; ctx.stroke();
    ctx.restore();
  }
  // it comes apart in a few curved pieces that fly out
  function pieces(ctx, a, { layer, t }) {
    const { rx, ry } = size(a, layer), k = clamp(t / BURST), far = calm() ? 0 : 34 * ease.out(k);
    ctx.save(); ctx.globalAlpha *= 1 - k; ctx.lineCap = 'round';
    for (let i = 0; i < BITS; i++) {
      const at = (i + 0.5) / BITS * TAU, half = TAU / BITS * 0.34, turn = calm() ? 0 : (i % 2 ? 0.5 : -0.5) * k;
      ctx.beginPath(); ctx.ellipse(Math.cos(at) * far, Math.sin(at) * far + far * k * 0.5, rx, ry, 0, at - half + turn, at + half + turn);
      ctx.lineWidth = 8.5; ctx.strokeStyle = RIM; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = EDGE; ctx.stroke();
    }
    ctx.restore();
  }

  return {
    get layers() { return [...layers]; },
    // how many each side has now. Returns what changed: 'grew' and 'burst', with the sides
    set(list, { still = false } = {}) {
      const out = { grew: [], burst: [] };
      list.forEach((n, side) => {
        if (n > layers[side]) { age[side] = still ? 1e9 : 0; out.grew.push(side); }
        if (n < layers[side] && !still) { for (let layer = n; layer < layers[side]; layer++) bursts.push({ side, layer, t: 0 }); out.burst.push(side); }
      });
      layers = [...list];
      return out;
    },
    // somebody ran into it
    hit(a) { hits.set(a, 0); },
    clear() { layers = [0, 0]; bursts = []; hits.clear(); },
    update(dt) {
      age = age.map(t => t + dt); for (const b of bursts) b.t += dt; bursts = bursts.filter(b => b.t < BURST);
      for (const [a, t] of hits) if (t + dt < HIT) hits.set(a, t + dt); else hits.delete(a);
    },
    // around one of them, over it
    draw(ctx, a) {
      const mine = bursts.filter(b => b.side === a.side);
      if (!layers[a.side] && !mine.length || a.sink > 0.5) return;
      const at = middle(a), glow = hits.has(a) ? hump(hits.get(a) / HIT) : 0;
      ctx.save(); ctx.globalAlpha = a.alpha; ctx.translate(at.x, at.y);
      for (let layer = 0; layer < layers[a.side]; layer++) wall(ctx, a, layer, glow);
      for (const b of mine) pieces(ctx, a, b);
      ctx.restore();
    },
  };
}
