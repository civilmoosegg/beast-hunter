// The game can turn itself inside the window when the phone won't. Pointers and boxes have to follow it.
import test from 'node:test';
import assert from 'node:assert/strict';

const body = { style: {}, classList: { toggle: (c, on) => { body.turned = on; } } };
Object.assign(globalThis, { document: { body }, innerWidth: 390, innerHeight: 844, touch: true, matchMedia: q => ({ matches: q === '(pointer: coarse)' && globalThis.touch }) });
const { screen, WAYS } = await import('../src/core/screen.js');
const size = (w, h) => Object.assign(globalThis, { innerWidth: w, innerHeight: h });
// where the browser puts a point of the game, by the transform the page was given
function shown({ x, y }) {
  const [, tx, ty, deg] = body.style.transform.match(/translate\((-?\d+)(?:px)?,(-?\d+)(?:px)?\) rotate\((-?\d+)deg\)/)?.map(Number) ?? [0, 0, 0, 0], r = deg * Math.PI / 180;
  return { x: tx + x * Math.cos(r) - y * Math.sin(r), y: ty + x * Math.sin(r) + y * Math.cos(r) };
}
const near = (a, b, why) => { for (const k of Object.keys(a)) assert.ok(Math.abs(a[k] - b[k]) < 1e-6, `${why}: ${k} is ${a[k]}, not ${b[k]}`); };

test('it turns only when the phone is the other way, and what is touched is what is seen', () => {
  for (const [w, h] of [[390, 844], [844, 390]]) for (const want of WAYS) {
    size(w, h); screen.turn(want);
    const tall = want === 'tall' || want === 'auto' && h > w;
    assert.deepEqual([screen.w, screen.h], tall ? [390, 844] : [844, 390], `${want} in a window of ${w} by ${h}`);
    assert.equal(!!body.turned, want === 'wide' && h > w || want === 'tall' && w > h);
    assert.equal(screen.wide, !tall);
    // every corner of the game is a corner of the window, so nothing is left out
    for (const p of [{ x: 0, y: 0 }, { x: screen.w, y: screen.h }, { x: 37, y: 91 }]) {
      const at = shown(p); assert.ok(at.x > -1e-6 && at.y > -1e-6 && at.x < w + 1e-6 && at.y < h + 1e-6, 'part of it is off the window');
      near(screen.at({ clientX: at.x, clientY: at.y }), p, `a touch, ${want} in ${w} by ${h}`);
    }
    const a = shown({ x: 20, y: 50 }), b = shown({ x: 120, y: 80 }), r = { left: Math.min(a.x, b.x), right: Math.max(a.x, b.x), top: Math.min(a.y, b.y), bottom: Math.max(a.y, b.y) };
    const { left, top, right, bottom } = screen.box({ getBoundingClientRect: () => r }); near({ left, top, right, bottom }, { left: 20, top: 50, right: 120, bottom: 80 }, `a box, ${want} in ${w} by ${h}`);
  }
});

test('turning the phone itself undoes it, and a computer never turns', () => {
  size(390, 844); screen.turn('wide'); assert.ok(body.turned);
  size(844, 390); screen.turn('wide'); assert.ok(!body.turned && !body.style.transform && !body.style.width);
  globalThis.touch = false; size(700, 900); screen.turn('wide'); assert.ok(!body.turned && !screen.held); globalThis.touch = true;
});
