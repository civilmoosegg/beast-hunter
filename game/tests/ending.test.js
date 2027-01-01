// How a fight ends on the map: the side that lost runs off, and the one that won stays where it is and celebrates.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS } from '../src/rules/index.js';
import { escape, rejoice } from '../src/cues/index.js';
import { bodyOf } from '../src/body/index.js';
import { SOUNDS } from '../src/audio/sounds.js';
import { setup, run } from './stage.js';

const ALL = Object.keys(KINDS);

test('every animal can be happy and sad, with body language and without', async () => {
  for (const body of [true, false]) for (const kind of ALL) for (const name of ['happy', 'sad']) for (const air of [true, false]) {
    const { world, clock, heard } = setup(body), a = world.add({ key: 'a', kind, side: 0, hex: 40 });
    assert.ok(bodyOf(kind, body).shown.clips[name], `${kind} is never ${name}`);
    a.air &&= air; const face = a.face; let moved = 0;
    await run(world, clock, clock.wait(300)); const at = { ...a.pose };
    await run(world, clock, world.perform(a, name), () => { for (const k in at) moved = Math.max(moved, Math.abs(a.pose[k] - at[k])); });
    assert.ok(moved > 0.3, `nobody would notice that a ${kind} is ${name}`);
    if (!a.air) assert.equal(a.face, face, `a ${kind} ends up looking the other way`);
    for (const n of heard) assert.ok(SOUNDS[n], `no sound called ${n}`);
  }
});

test('the ones that lost run off the screen, and the ones that won stay', async () => {
  for (const lost of [0, 1]) for (let i = 0; i < ALL.length; i++) {
    const { world, clock } = setup(true), happy = new Set(), last = new Map(), hexes = [12, 40, 70];
    [0, 1].forEach(side => hexes.forEach((hex, n) => world.add({ key: side + '-' + n, kind: ALL[(i + n * 2 + side) % ALL.length], side, hex: hex + side * 4 })));
    const won = world.side(1 - lost), from = won.map(a => [a.x, a.y]); let on = true;
    world.side(lost)[0].state = 'shaken'; world.side(lost).forEach(a => { a.air = false; });      // whatever they were doing
    await run(world, clock, clock.wait(50));
    const party = rejoice(world, 1 - lost, () => on);
    const took = await run(world, clock, escape(world, lost), () => { for (const a of world.side(lost)) last.set(a.key, world.camera.toScreen(a.x, a.y).x); for (const a of won) if (a.clip) happy.add(a.key); });
    assert.equal(world.side(lost).length, 0, 'somebody stayed behind');
    assert.equal(last.size, 3); for (const x of last.values()) assert.ok(x < 0 || x > world.camera.view.w, 'one of them disappeared in plain sight');
    assert.ok(took < 3000, `it takes ${Math.round(took)} ms to find out what comes next`);
    assert.equal(happy.size, 3, 'one of them had nothing to celebrate');
    on = false; await run(world, clock, party);
    assert.deepEqual(won.map(a => [a.x, a.y]), from); assert.equal(world.side(1 - lost).length, 3);
  }
});
