// A beast living in a small canvas, using the same rig and body language as on the map.
import { Actor } from '../view/actor.js';

export function createPortraits(settings) {
  const list = new Map();
  return {
    // Draws `kind` into a canvas until the canvas leaves the page.
    show(canvas, kind, { zoom = 1, asleep = false } = {}) {
      const a = new Actor({ key: kind, kind, side: 0 });
      a.threat = 1e4; a.z = a.air ? 46 : 0;
      list.set(canvas, { a, zoom, asleep });
    },
    update(dt) {
      const dpr = Math.min(2, devicePixelRatio || 1);
      for (const [c, { a, zoom, asleep }] of list) {
        if (!c.isConnected) { list.delete(c); continue; }
        const w = c.clientWidth, h = c.clientHeight;
        if (!w) continue;
        if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
        a.missing = 0.4;
        a.update(asleep ? dt * 0.35 : dt, settings, () => {});
        if (a.air) { a.z = 14; a.ox *= 0.4; a.oy = 0; a.face = 1; }   // keep fliers inside the frame
        const ctx = c.getContext('2d'), k = dpr * zoom * h / 112;
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height);
        ctx.setTransform(k, 0, 0, k, c.width / 2, c.height - 28 * k);
        a.drawShadow(ctx); a.draw(ctx);
      }
    },
  };
}
