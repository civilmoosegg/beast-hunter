// The alien at the top of the first screen: this is who the player is.
import { drawShip } from '../view/visitor.js';
import { screen } from '../core/screen.js';

export function createGreeter(canvas, calm) {
  let t = 0, look = { x: -0.5, y: 0.6 };
  addEventListener('pointermove', e => { const b = screen.box(canvas), p = screen.at(e), x = p.x - b.left - b.width / 2, y = p.y - b.top - b.height / 2, far = Math.hypot(x, y) || 1; look = { x: x / far, y: y / far }; });
  return {
    update(real) {
      const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (!w) return;
      if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      t += real / 1000;
      const ctx = canvas.getContext('2d'), k = canvas.width / 164;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(k, 0, 0, k, canvas.width / 2, canvas.height * 0.62 + (calm() ? 0 : Math.sin(t * 2.1) * 3 * k)); ctx.rotate(calm() ? 0 : Math.sin(t * 1.3) * 0.045);
      drawShip(ctx, { t, look });
    },
  };
}
