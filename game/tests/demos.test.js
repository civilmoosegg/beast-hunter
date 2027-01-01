// The three-step demos: every beast has one, it shows the beast doing its own thing, and it is over quickly.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, STATS, TUNE, demo, mapOf } from '../src/rules/index.js';
import { Clock } from '../src/core/clock.js';
import { createWorld } from '../src/view/world.js';
import { playback } from '../src/cues/index.js';

const map = mapOf('clearing'), settings = { get: k => k === 'body', calm: () => true }, sound = { play() {}, hush() {} }, hud = { beat() {}, tell() {}, bravery() {}, broke() {}, might() {}, judge() {} };
// what each one is brought for. A new beast needs its line here, and its board in rules/demos.js
const THING = { restless: ['charge', 'run'], wary: ['watch', 'bellow'], dominant: ['horn', 'strike'], finisher: ['fly', 'dive'], scavenger: ['fly', 'peck'], thrower: ['rise', 'drop', 'land'], nimble: ['nip'], territorial: ['chatter', 'nip'], cheeky: ['taunt'] };

test('every beast has a demo in which it does what it is brought for, and nothing gets in the way', () => {
  for (const kind of Object.keys(KINDS)) {
    const d = demo(kind), done = d.events.filter(e => e.key === d.star).map(e => e.type);
    assert.deepEqual([...new Set(done)].filter(t => t !== 'walk'), THING[kind], `${kind} does ${done}`);
    assert.ok(!d.events.some(e => e.type === 'dazed' || (e.guard === 'held' && e.target !== d.star)), `${kind}: something goes wrong`);
    assert.ok(d.frame.every(p => p >= 0 && p < map.cells), `${kind}: off the map`);
    assert.deepEqual(demo(kind), d, `${kind}: not the same twice`);
  }
});

test('the parts that depend on somebody else are in them too', () => {
  const has = (kind, f) => assert.ok(demo(kind).events.some(f), kind);
  has('wary', e => e.type === 'strike' && e.guard === 'held');              // it stops an attack
  has('wary', e => e.type === 'bellow' && e.heal);                          // and wins its side bravery
  has('scavenger', e => e.type === 'charge' && e.end === 'hit');            // it joins somebody else's hit
  has('scavenger', e => e.type === 'nip' && e.dmg);                         // whoever it is
  has('dominant', e => e.type === 'strike' && e.dmg > STATS.dominant.strike);         // what it built up is in its strike
  has('nimble', e => e.type === 'nip' && e.path?.length === TUNE.dash - 1);  // it runs at the first one, from as far as it can
  assert.ok(demo('nimble').aim && demo('restless').aim, 'whoever runs at somebody shows its line first');
  has('nimble', e => e.type === 'nip' && e.out !== undefined);              // and comes up beside the other one
  has('territorial', e => e.type === 'nip' && e.out !== undefined);         // it comes out of another one
  has('cheeky', e => e.type === 'charge' && e.end === 'crash');             // the charge ends in a tree
  has('cheeky', e => e.type === 'taunt' && e.path.length);                   // after running up to it, in the same beat
  has('finisher', e => e.type === 'dive' && e.broke);
});

test('the scavenger never starts it: alone beside an enemy it does nothing, and it only snatches right after a friend hits', () => {
  const { events, star, cast } = demo('scavenger'), foe = cast.find(c => c.side === 1), me = cast.find(c => c.key === star);
  assert.equal(map.dist(me.hex, foe.hex), 1);
  assert.deepEqual([events[0].key, events[0].type], [star, 'fly']);
  events.forEach((e, i) => { if (e.type === 'peck') { assert.ok(events[i - 1].dmg && events[i - 1].key !== star); assert.equal(e.gain, e.dmg); assert.ok(e.gain > 0); } });
  assert.deepEqual(events.filter(e => e.type === 'peck').map(e => e.dmg), [3, 2, 1]);      // and for less each time
});

test('a demo takes a few seconds, and ends where the rules say', async () => {
  const warn = console.warn, said = []; console.warn = (...a) => said.push(a.join(' '));
  for (const kind of Object.keys(KINDS)) {
    const d = demo(kind), clock = new Clock(), w = createWorld({ clock, sound, settings, area: d.area, small: true }); let over = false, t = 0;
    for (const c of d.cast) w.add(c);
    playback(w, hud, d.events, d.before).then(() => { over = true; });
    for (; !over && t < 20000; t += 20) { w.update(clock.tick(20), 20); await new Promise(setImmediate); }
    assert.ok(t > 1200 && t < 6500, `${kind} takes ${t} ms`);
    assert.ok(d.cast.every(c => d.frame.includes(w.get(c.key).hex)), `${kind}: somebody ends outside the picture`);
  }
  console.warn = warn;
  assert.deepEqual(said, []);
});
