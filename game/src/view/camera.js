import { mix, clamp } from '../core/math.js';

// Fits the map in the free part of the window, leans toward the action, and shakes on impact.
// In a field too big for that the player moves it, once roam() has said where it starts: pan(), zoom(), go().
const CLOSEST = 1.5;
export function createCamera(settings) {
  const view = { w: 1, h: 1 }, now = { x: 0, y: 0, scale: 1 }, inset = { top: 0, bottom: 0, left: 0, right: 0 };
  let bounds = { left: 0, right: 1, top: 0, bottom: 1 }, focus = null, trauma = 0, fresh = true, sx = 0, sy = 0, time = 0;

  let hand = null;      // where the player has left it, { x, y, scale }, if it is theirs to move
  const room = () => view.h - inset.top - inset.bottom, wide = () => view.w - inset.left - inset.right, fits = () => Math.min(wide() / (bounds.right - bounds.left), room() / (bounds.bottom - bounds.top), CLOSEST);
  // up to the edge of the field, and no farther
  const keep = (v, a, b, half) => (b - a < half * 2 ? (a + b) / 2 : clamp(v, a + half, b - half));
  const within = ({ x, y, scale }) => { const s = clamp(scale, fits(), CLOSEST); return { x: keep(x, bounds.left, bounds.right, wide() / 2 / s), y: keep(y, bounds.top, bounds.bottom, room() / 2 / s), scale: s }; };
  const mine = () => hand ?? { x: now.x, y: now.y, scale: now.scale };      // from wherever it is, the first time
  const place = to => { hand = within(to); focus = null; Object.assign(now, hand); };

  const goal = () => {
    if (hand) { const h = within(hand); return focus ? within({ x: mix(h.x, focus.x, focus.pull), y: mix(h.y, focus.y, focus.pull), scale: settings.calm() ? h.scale : h.scale * focus.zoom }) : h; }
    const w = bounds.right - bounds.left, h = bounds.bottom - bounds.top;
    const base = Math.min(wide() / w, (view.h - inset.top - inset.bottom) / h, 1.5);
    const cx = (bounds.left + bounds.right) / 2, cy = (bounds.top + bounds.bottom) / 2;
    return focus && !settings.calm() ? { x: mix(cx, focus.x, focus.pull), y: mix(cy, focus.y, focus.pull), scale: base * focus.zoom } : { x: cx, y: cy, scale: base };
  };
  const center = () => inset.left + wide() / 2;
  const middle = () => inset.top + (view.h - inset.top - inset.bottom) / 2;

  return {
    get bounds() { return bounds; },
    get view() { return { w: view.w, h: view.h, ...inset }; },       // the window, and what the bars cover of it
    set bounds(b) { bounds = b; fresh = true; },
    get scale() { return now.scale; },
    resize(w, h) { view.w = w; view.h = h; fresh = true; },
    set insets(i) { Object.assign(inset, { left: 0, right: 0 }, i); },
    look(x, y, zoom = 1.08, pull = 0.22) { focus = { x, y, zoom, pull }; },
    relax() { focus = null; },
    // --- moved by the player ---
    get roams() { return !!hand; }, get least() { return fits(); },
    free() { hand = null; },                                                   // it looks after itself again, and gets there smoothly
    roam(to) { hand = to; fresh = true; },
    go(x, y) { hand = within({ ...hand, x, y }); },                             // on its own, and smoothly
    pan(dx, dy) { place({ ...mine(), x: now.x - dx / now.scale, y: now.y - dy / now.scale }); },       // in pixels
    // closer or farther, and what is under a point of the window stays under it
    zoom(by, px, py) { const at = this.toWorld(px, py), scale = clamp(now.scale * by, fits(), CLOSEST); place({ scale, x: at.x - (px - now.cen) / scale, y: at.y - (py - now.mid) / scale }); },
    sees: (x, y, spare = 0) => Math.abs(x - now.x + (now.cen - view.w / 2) / now.scale) < view.w / 2 / now.scale + spare && Math.abs(y - now.y) < view.h / 2 / now.scale + spare,
    shake(n) { if (!settings.calm()) trauma = clamp(trauma + n); },
    update(real) {
      const g = goal(), k = fresh ? 1 : 1 - Math.exp(-real / 170);
      fresh = false; time += real;
      now.x = mix(now.x, g.x, k); now.y = mix(now.y, g.y, k); now.scale = mix(now.scale, g.scale, k);
      now.mid = now.mid === undefined ? middle() : mix(now.mid, middle(), k); now.cen = now.cen === undefined ? center() : mix(now.cen, center(), k);
      trauma = Math.max(0, trauma - real / 520);
      const a = trauma * trauma * 20;
      sx = Math.sin(time * 0.071) * a; sy = Math.cos(time * 0.093) * a * 0.8;
    },
    apply(ctx, dpr) { ctx.setTransform(dpr * now.scale, 0, 0, dpr * now.scale, dpr * (now.cen - (now.x - sx) * now.scale), dpr * (now.mid - (now.y - sy) * now.scale)); },
    toWorld: (px, py) => ({ x: (px - now.cen) / now.scale + now.x, y: (py - now.mid) / now.scale + now.y }),
    toScreen: (x, y) => ({ x: (x - now.x) * now.scale + now.cen, y: (y - now.y) * now.scale + now.mid }),
  };
}
