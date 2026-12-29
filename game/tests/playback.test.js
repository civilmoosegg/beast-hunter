// Plays whole fights without a screen and checks that what the player sees is what the rules decided.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newFight, playRound, kindOf } from '../src/rules/index.js';
import { Clock } from '../src/core/clock.js';
import { createSettings } from '../src/core/settings.js';
import { createWorld } from '../src/view/world.js';
import { playback } from '../src/cues/index.js';
import { CUES } from '../src/cues/handlers.js';
import { SOUNDS } from '../src/audio/sounds.js';
import { rng, randomChoice, HERDS, SQUADS } from './helpers.js';

const breathe = () => new Promise(r => setImmediate(r));

function setup(body) {
  const settings = createSettings(null), clock = new Clock(), heard = new Set();
  settings.set('body', body);
  const sound = { play: n => heard.add(n), hush() {} };
  return { world: createWorld({ clock, sound, settings }), clock, heard };
}

// Runs a promise to its end by turning the game clock by hand. Returns the game time it took.
async function run(world, clock, promise) {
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

for (const body of [true, false]) test(`what you see is what the rules decided (body language ${body ? 'on' : 'off'})`, async t => {
  // a cue that counts bravery differently from the rules warns about it
  t.mock.method(console, 'warn', m => assert.fail(m));
  const rand = rng((body ? 3 : 4) + 10 * +(process.env.PART || '0')[0]), { world, clock, heard } = setup(body), types = new Set(), times = [];
  // PART=1/3 plays only the second third of the herds, so tools/check.js can run them side by side
  const [part, parts] = (process.env.PART || '0/1').split('/').map(Number);
  for (let i = part; i < HERDS.length; i += parts) {
    const s = newFight(HERDS[i % HERDS.length], SQUADS[(i * 4) % SQUADS.length]);
    while (!s.over) {
      const mine = randomChoice(s, rand);
      world.clear();
      mine.forEach(m => world.add({ key: m.id, kind: kindOf(m.id), side: 0, hex: m.pos }));
      s.wild.forEach(w => world.add({ key: w.key, kind: w.kind, side: 1, hex: w.pos }));
      for (const [k, n] of Object.entries(s.worked)) if (world.get(k)) world.get(k).worked = n;
      let shown = [...s.pool], broken = [...s.breaks], might = [...s.roar];
      const before = { pool: [...s.pool], breaks: [...s.breaks] }, events = playRound(s, mine);
      events.forEach(e => types.add(e.type));
      const hud = { beat() {}, tell() {}, broke() {}, bravery(p, k) { shown = p; broken = k; }, might(m) { might = m; } };
      times.push(await run(world, clock, playback(world, hud, events, before)));
      assert.deepEqual([shown, broken, might], [s.pool, s.breaks, s.roar], 'the bars show other numbers than the rules');
      for (const u of [...s.mine.map(m => [m.id, m.pos]), ...s.wild.map(w => [w.key, w.pos])]) {
        const a = world.get(u[0]), at = world.spot(u[1]);
        assert.ok(Math.hypot(a.x - at.x, a.y - at.y) < 0.01 && a.hex === u[1], `${a.kind} ended in the wrong place`);
        assert.equal(a.worked, s.worked[u[0]] || 0, `${a.kind} looks more or less worked up than it is`);
        assert.ok(a.sink === 0 && a.gait === null && !a.held && (s.over || a.load === null), `${a.kind} was left half way through a move`);
      }
    }
  }
  for (const t of types) assert.ok(CUES[t], `no cue for ${t}`);
  for (const n of heard) assert.ok(SOUNDS[n], `no sound called ${n}`);
  times.sort((a, b) => a - b);
  console.log(`  ${times.length} rounds, ${types.size} event types. A round lasts ${(times[times.length >> 1] / 1000).toFixed(1)} s, the longest ${(times.at(-1) / 1000).toFixed(1)} s`);
});
