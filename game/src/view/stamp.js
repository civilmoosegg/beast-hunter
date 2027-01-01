// Draws something once, and from then on only its picture: a tree has too many leaves to draw all of them sixty times a second.
import { clamp } from '../core/math.js';

// A canvas that is painted once and kept. A phone takes back what is in them when it needs the memory, as when the game is left for a while, and then they are
// empty: so each one is painted again as soon as it can be. paint: has to paint the same every time
export function keep(width, height, paint) {
  const c = document.createElement('canvas'); c.width = width; c.height = height;
  const g = c.getContext('2d'); paint(g); c.addEventListener('contextrestored', () => paint(g));
  return c;
}

const kept = new WeakMap();
// draw: draws it around 0,0. It is also how it is known, so it has to be the same function every time. box: how far it reaches to the left, right, up and down
export function stamp(ctx, draw, [left, right, top, bottom]) {
  const { a, b } = ctx.getTransform(), size = 2 ** (Math.ceil(2 * Math.log2(clamp(Math.hypot(a, b), 0.25, 4))) / 2);      // sharp at any size, and few of them while it grows
  if (!kept.has(draw)) kept.set(draw, new Map());
  const sizes = kept.get(draw); let c = sizes.get(size);
  if (!c) {
    c = keep(Math.ceil((left + right) * size), Math.ceil((top + bottom) * size), g => { g.scale(size, size); g.translate(left, top); draw(g); });
    sizes.set(size, c);
  }
  ctx.drawImage(c, -left, -top, c.width / size, c.height / size);
}
