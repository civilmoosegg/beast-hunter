// The game is always horizontal, whatever the window is. Pointers and boxes have to follow it.
import test from 'node:test';
import assert from 'node:assert/strict';

const body = { style: {}, classList: { toggle: (c, on) => { body.put = on; } } };
Object.assign(globalThis, { document: { body }, innerWidth: 390, innerHeight: 844, touch: true, matchMedia: q => ({ matches: q === '(pointer: coarse)' && globalThis.touch }) });
const { screen } = await import('../src/core/screen.js');
const fit = (w, h, touch) => { Object.assign(globalThis, { innerWidth: w, innerHeight: h, touch }); screen.fit(); };
// where the browser puts a point of the game, by the transform the page was given. The last one written is the first one done
function shown({ x, y }) {
  for (const [, how, a, b] of [...(body.style.transform || '').matchAll(/(\w+)\((-?[\d.]+)(?:px|deg)?(?:,(-?[\d.]+)(?:px)?)?\)/g)].reverse()) {
    if (how === 'scale') { x *= +a; y *= +a; } else if (how === 'translate') { x += +a; y += +b; } else { assert.equal(how + a, 'rotate90'); [x, y] = [-y, x]; }
  }
  return { x, y };
}
const near = (a, b, why) => { for (const k of Object.keys(a)) assert.ok(Math.abs(a[k] - b[k]) < 0.01, `${why}: ${k} is ${a[k]}, not ${b[k]}`); };
// a window, whether it is touched, and the size of the game in it
const WINDOWS = [
  [390, 844, true, [844, 390]], [844, 390, true, [844, 390]], [360, 640, true, [640, 360]], [320, 568, true, [640, 361]], [667, 331, true, [667, 331]],
  [768, 1024, true, [1024, 768]], [1024, 768, true, [1024, 768]], [841, 701, true, [1024, 768]],
  [1280, 800, false, [1280, 800]], [1920, 1080, false, [1920, 1080]], [700, 900, false, [1024, 768]], [1200, 1900, false, [1200, 900]], [500, 900, false, [640, 480]],
];

test('it is always horizontal, all of it is in the window, and what is touched is what is seen', () => {
  for (const [w, h, touch, size] of WINDOWS) {
    const why = `${w} by ${h}`; fit(w, h, touch);
    assert.deepEqual([screen.w, screen.h], size, why);
    assert.ok(screen.w / screen.h > 1.33 && screen.w >= (screen.small ? 640 : 1024), `${why} is too narrow`);
    assert.equal(screen.turned, touch && h > w, why);
    for (const p of [{ x: 0, y: 0 }, { x: screen.w, y: screen.h }, { x: 37, y: 91 }]) {
      const at = shown(p); assert.ok(at.x > -1 && at.y > -1 && at.x < w + 1 && at.y < h + 1, `part of it is off the window, ${why}`);
      near(screen.at({ clientX: at.x, clientY: at.y }), p, `a touch, ${why}`);
    }
    const a = shown({ x: 20, y: 50 }), b = shown({ x: 120, y: 80 }), r = { left: Math.min(a.x, b.x), right: Math.max(a.x, b.x), top: Math.min(a.y, b.y), bottom: Math.max(a.y, b.y) };
    const { left, top, right, bottom } = screen.box({ getBoundingClientRect: () => r }); near({ left, top, right, bottom }, { left: 20, top: 50, right: 120, bottom: 80 }, `a box, ${why}`);
  }
});

test('a window it fits in is left alone, turning the phone undoes it, and a computer never turns', () => {
  fit(390, 844, true); assert.ok(body.put && screen.turned);
  fit(844, 390, true); assert.ok(!body.put && !screen.turned && !body.style.transform && !body.style.width);
  fit(700, 900, false); assert.ok(body.put && !screen.turned && !screen.held);
});
