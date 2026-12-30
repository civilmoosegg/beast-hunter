// A stage without a screen, and a way to turn its clock by hand, so tests can watch a performance.
import assert from 'node:assert/strict';
import { Clock } from '../src/core/clock.js';
import { createSettings } from '../src/core/settings.js';
import { createWorld } from '../src/view/world.js';

const breathe = () => new Promise(r => setImmediate(r));

export function setup(body, area) {
  const settings = createSettings(null), clock = new Clock(), heard = new Set();
  settings.set('body', body);
  const sound = { play: n => heard.add(n), hush() {} };
  return { world: createWorld({ clock, sound, settings, area }), clock, heard, settings };
}

// Watches the stage from now on. together(): the longest that two of them have stood in the same spot, in ms, without either being on its way somewhere
export function watch(world) {
  const { update } = world, since = new Map(); let longest = 0;
  world.update = (dt, real) => {
    update(dt, real);
    const all = [...world.actors.values()].filter(a => !a.gait && !a.sink && !a.held);
    all.forEach((a, i) => all.slice(i + 1).forEach(b => { const k = a.key + ' ' + b.key; if (Math.hypot(a.x - b.x, a.y - b.y) >= 34) return since.delete(k); since.set(k, (since.get(k) || 0) + dt); longest = Math.max(longest, since.get(k)); }));
  };
  return { together: () => longest };
}

// Runs a promise to its end by turning the game clock by hand. each: called after every turn. Returns the game time it took.
export async function run(world, clock, promise, each) {
  let over = false, failed; const start = clock.now;
  promise.then(() => { over = true; }, e => { over = true; failed = e; });
  for (let i = 0; !over; i++) {
    assert.ok(i < 20000, 'the performance never ended');
    world.update(clock.tick(16), 16);
    for (const a of world.actors.values()) for (const v of [a.x, a.y, a.z, a.flip, ...Object.values(a.pose)]) assert.ok(Number.isFinite(v), `${a.kind} has a broken pose`);
    each?.(); await breathe();
  }
  if (failed) throw failed;
  return clock.now - start;
}
