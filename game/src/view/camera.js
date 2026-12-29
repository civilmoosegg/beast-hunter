import { mix, clamp } from '../core/math.js';

// Fits the map in the free part of the window, leans toward the action, and shakes on impact.
export function createCamera(settings) {
  const view = { w: 1, h: 1, top: 0, bottom: 0 }, now = { x: 0, y: 0, scale: 1 }, inset = { top: 0, bottom: 0 };
  let bounds = { left: 0, right: 1, top: 0, bottom: 1 }, focus = null, trauma = 0, fresh = true, sx = 0, sy = 0, time = 0;

  const goal = () => {
    const w = bounds.right - bounds.left, h = bounds.bottom - bounds.top;
    const base = Math.min(view.w / w, (view.h - inset.top - inset.bottom) / h, 1.5);
    const cx = (bounds.left + bounds.right) / 2, cy = (bounds.top + bounds.bottom) / 2;
    return focus && !settings.calm() ? { x: mix(cx, focus.x, focus.pull), y: mix(cy, focus.y, focus.pull), scale: base * focus.zoom } : { x: cx, y: cy, scale: base };
  };
  const middle = () => inset.top + (view.h - inset.top - inset.bottom) / 2;

  return {
    get bounds() { return bounds; },
    get view() { return { w: view.w, h: view.h, top: inset.top, bottom: inset.bottom }; },       // the window, and what the bars cover of it
    set bounds(b) { bounds = b; fresh = true; },
    get scale() { return now.scale; },
    resize(w, h) { view.w = w; view.h = h; fresh = true; },
    set insets(i) { if (i.top !== inset.top || i.bottom !== inset.bottom) Object.assign(inset, i); },
    look(x, y, zoom = 1.08, pull = 0.22) { focus = { x, y, zoom, pull }; },
    relax() { focus = null; },
    shake(n) { if (!settings.calm()) trauma = clamp(trauma + n); },
    update(real) {
      const g = goal(), k = fresh ? 1 : 1 - Math.exp(-real / 170);
      fresh = false; time += real;
      now.x = mix(now.x, g.x, k); now.y = mix(now.y, g.y, k); now.scale = mix(now.scale, g.scale, k);
      now.mid = now.mid === undefined ? middle() : mix(now.mid, middle(), k);
      trauma = Math.max(0, trauma - real / 520);
      const a = trauma * trauma * 20;
      sx = Math.sin(time * 0.071) * a; sy = Math.cos(time * 0.093) * a * 0.8;
    },
    apply(ctx, dpr) { ctx.setTransform(dpr * now.scale, 0, 0, dpr * now.scale, dpr * (view.w / 2 - (now.x - sx) * now.scale), dpr * (now.mid - (now.y - sy) * now.scale)); },
    toWorld: (px, py) => ({ x: (px - view.w / 2) / now.scale + now.x, y: (py - now.mid) / now.scale + now.y }),
    toScreen: (x, y) => ({ x: (x - now.x) * now.scale + view.w / 2, y: (y - now.y) * now.scale + now.mid }),
  };
}
