// While one of yours plays alone in the training, everything around it goes dark. It follows whoever it is told, and decides nothing.
const DARK = '42,21,11', DEEP = 0.62, FADE = 180;
export function createSpotlight(world) {
  let on = null, last = null, k = 0;
  return {
    // key: who, or null for nobody
    follow(key) { on = key; if (key) last = key; },
    clear() { on = last = null; k = 0; },
    update(real) { k += ((on ? 1 : 0) - k) * (1 - Math.exp(-real / FADE)); },
    draw(ctx) {
      const a = k > 0.01 && world.get(last); if (!a) return;
      const f = a.foot(), { camera } = world, { w, h } = camera.view, p = camera.toWorld(-40, -40), q = camera.toWorld(w + 40, h + 40), flat = 0.72;
      ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1, flat);
      const g = ctx.createRadialGradient(0, 0, 70, 0, 0, 250); g.addColorStop(0, `rgba(${DARK},0)`); g.addColorStop(1, `rgba(${DARK},${DEEP * k})`);
      ctx.fillStyle = g; ctx.fillRect(p.x - f.x, (p.y - f.y) / flat, q.x - p.x, (q.y - p.y) / flat); ctx.restore();
    },
  };
}
