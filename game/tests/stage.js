// A stage without a screen, and a way to turn its clock by hand, so tests can watch a performance.
import assert from 'node:assert/strict';
import { Clock } from '../src/core/clock.js';
import { createSettings } from '../src/core/settings.js';
import { createWorld } from '../src/view/world.js';

const breathe = () => new Promise(r => setImmediate(r));

export function setup(body) {
  const settings = createSettings(null), clock = new Clock(), heard = new Set();
  settings.set('body', body);
  const sound = { play: n => heard.add(n), hush() {} };
  return { world: createWorld({ clock, sound, settings }), clock, heard };
}

// Runs a promise to its end by turning the game clock by hand. Returns the game time it took.
export async function run(world, clock, promise) {
  let over = false, failed; const start = clock.now;
  promise.then(() => { over = true; }, e => { over = true; failed = e; });
  for (let i = 0; !over; i++) {
    assert.ok(i < 20000, 'the performance never ended');
    world.update(clock.tick(16), 16);
    for (const a of world.actors.values()) for (const v of [a.x, a.y, a.z, a.flip, ...Object.values(a.pose)]) assert.ok(Number.isFinite(v), `${a.kind} has a broken pose`);
    await breathe();
  }
  if (failed) throw failed;
  return clock.now - start;
}
