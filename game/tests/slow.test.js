// While the round waits for the player, time almost stops for the beasts, and never for the ship.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './stage.js';
import { Clock } from '../src/core/clock.js';
import { createSettings } from '../src/core/settings.js';
import { createWorld } from '../src/view/world.js';

const spin = (world, clock, ms) => { for (let t = 0; t < ms; t += 16) world.update(clock.tick(16), 16); };
const cast = world => [['e0', 'restless', 1, 30], ['e1', 'wary', 1, 60], ['d', 'dominant', 0, 40]].map(([key, kind, side, hex]) => world.add({ key, kind, side, hex }));

test('the beasts slow down almost to a stop while the ship waits, but they never stop, and then they go on', () => {
  const { world, clock, heard } = setup(true), all = cast(world), lived = ms => { const was = all.map(a => a.t); spin(world, clock, ms); return all.map((a, i) => (a.t - was[i]) * 1000 / ms); };
  lived(600).forEach(k => assert.ok(Math.abs(k - 1) < 0.05));
  world.visitor.come(true); const dusk = [], parts = [480, 480, 480, 480].map(ms => { const k = lived(ms); dusk.push(world.visitor.dusk); return Math.max(...k); });
  parts.forEach((k, i) => assert.ok(k < (parts[i - 1] ?? 1) && dusk[i] > (dusk[i - 1] ?? 0), `it slows down and turns violet little by little: ${parts}, ${dusk}`));
  assert.ok(parts[0] > 0.75 && parts[1] > 0.3 && dusk[1] < 0.55 && dusk[3] < 1, `it takes two seconds: ${parts}, ${dusk}`);
  lived(200); assert.equal(world.visitor.dusk, 1);
  lived(3000).forEach(k => assert.ok(k > 0.03 && k < 0.12, `${k} of the time goes by`));
  assert.ok(all.every(a => a.clip || a.rest <= 160), 'they are always about to do something');
  assert.equal(Math.round(clock.speed), 1, 'the clock itself never changes, because the ship works by it');
  world.visitor.go(); lived(900); lived(600).forEach(k => assert.ok(Math.abs(k - 1) < 0.05));
  for (const s of ['slowing', 'leave']) assert.ok(heard.has(s), s);
});

test('in the wild area there is nothing to decide, so it takes half the time', () => {
  const clock = new Clock(), world = createWorld({ clock, sound: { play() {}, hush() {} }, settings: createSettings(null), area: 'wilds', heeds: () => 1 }); spin(world, clock, 50);
  world.visitor.come(true); spin(world, clock, 800); assert.ok(world.visitor.dusk < 1); spin(world, clock, 250); assert.equal(world.visitor.dusk, 1);
});

test('whoever the ship is working on is awake', () => {
  const { world, clock } = setup(true), [a, b] = cast(world);
  world.visitor.come(true); world.visitor.over(a); spin(world, clock, 2500);
  const was = [a.t, b.t]; spin(world, clock, 1000);
  assert.ok(a.t - was[0] > 0.95 && b.t - was[1] < 0.12);
});

test('dust hangs in the air, and signs go away as always', () => {
  const { world, clock } = setup(true); cast(world); spin(world, clock, 50);
  world.visitor.come(true); spin(world, clock, 2500); world.fx.clear();
  world.actors.clear(); world.fx.dust(0, 0, { n: 6 }); spin(world, clock, 1500); assert.equal(world.fx.count, 6);
  world.fx.clear(); world.fx.word(0, 0, 'x'); spin(world, clock, 1500); assert.equal(world.fx.count, 0);
});

test('nobody is left halfway through turning around, where it would look as thin as paper', () => {
  const { world, clock } = setup(true), [a] = cast(world); spin(world, clock, 100);
  world.visitor.come(true); spin(world, clock, 2500);
  let thin = 0; for (let i = 0; i < 1200; i++) { spin(world, clock, 16); thin += Math.abs(a.flip) < 0.7; }
  assert.ok(thin < 60, `it was edge on for ${thin * 16} ms of 19 s`);
});
