// Every fight of the road, on its own ground: some have no trees, no burrows or several boulders, and any beast can be brought there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newFight, strew, playRound, opening, groundOf, mapOf, reach, breaksIn, kindOf, AREAS, KINDS, TUNE } from '../src/rules/index.js';
import { playback, gather } from '../src/cues/index.js';
import { HERDS as ROAD } from '../src/core/road.js';
import { rng, randomChoice, randomTurn, follow, SQUADS, ENOUGH } from './helpers.js';
import { setup, run } from './stage.js';

const HERDS = Object.fromEntries(Object.entries(ROAD).filter(([, h]) => !h.runs));      // nobody fights in a stampede
const herdOf = (id, i) => (HERDS[id].of ?? ['restless', 'wary', 'dominant']).map(k => (Array.isArray(k) ? k[i % k.length] : k));

for (const [id, { area }] of Object.entries(HERDS)) test(`${id}: any squad can play there, and nobody ends up inside of something`, () => {
  const rand = rng(61); let crashed = 0, hauled = 0;
  for (let i = 0; i < 60; i++) {
    const s = newFight(herdOf(id, i), SQUADS[(i * 5) % SQUADS.length], { area, limit: ENOUGH });
    while (!s.over) {
      strew(s, rand);
      const before = structuredClone(s), mine = randomChoice(s, rand), turn = randomTurn(s, mine, rand), kind = Object.fromEntries([...s.wild.map(w => [w.key, w.kind]), ...mine.map(m => [m.id, kindOf(m.id)])]);
      for (const m of mine) reach(s, m.id, mine, m.pos);
      const events = playRound(s, mine, turn);
      follow({ before, mine, events, kind }, (e, { map }) => {
        for (const v of [e.path, e.out, e.into, e.to].flat()) assert.ok(v === undefined || Number.isInteger(v) && v >= 0 && v < map.cells, `${e.type} went nowhere`);
        if (e.into !== undefined) { crashed++; assert.equal(e.on, map.boulders.includes(e.into) ? 'boulder' : 'tree'); }
        if (e.type === 'haul') { hauled++; assert.equal(e.on, map.boulders.includes(e.from) ? 'boulder' : 'tree'); }
      });
      const map = groundOf(s), home = mapOf(area);
      assert.ok(s.over || s.wild.every(w => !map.solid(w.pos) && w.pos >= 0), `${id}: it starts a round on top of something`);      // a fight can end with one in the air assert.equal(map.boulders.length, home.boulders.length); assert.equal(map.trees.length, home.trees.length);
      assert.ok(s.breaks.every((n, side) => n <= breaksIn(area)[side]));
    }
  }
  assert.ok(crashed > 5 && hauled > 5, `${crashed} ${hauled}`);
});

test('what you see on each ground is what the rules decided', async t => {
  t.mock.method(console, 'warn', m => assert.fail(m));
  const rand = rng(67);
  for (const [id, { area }] of Object.entries(HERDS)) {
    const { world, clock } = setup(true, area), hud = { beat() {}, tell() {}, broke() {}, bravery() {}, might() {}, judge() {} };
    for (let i = 0; i < (AREAS[area].brambles ? 12 : 2); i++) {
      const s = newFight(herdOf(id, i), SQUADS[(i * 31 + 7) % SQUADS.length], { area, limit: 3 });
      while (!s.over) {
        strew(s, rand); const mine = randomChoice(s, rand), before = structuredClone(s); world.clear(); world.props.stand(s.solids); world.brambles.set(s.brambles);
        mine.forEach(m => world.add({ key: m.id, kind: kindOf(m.id), side: 0, hex: m.pos })); s.wild.forEach(w => world.add({ key: w.key, kind: w.kind, side: 1, hex: w.pos }));
        await run(world, clock, playback(world, hud, playRound(s, mine, randomTurn(before, mine, rand)), before));
        s.solids.forEach((p, j) => assert.equal(world.props.all[j].hex, p, id));
        for (const w of s.wild) assert.equal(world.get(w.key).hex, w.pos, `${id}: ${w.kind} is somewhere else`);
        for (const o of world.brambles.all) assert.ok(s.over || o.gone || o.rooted, `${id}: a bramble stopped halfway`);
      }
    }
  }
  // and a stampede across the ground of the random battles, whether it was already waiting at the edge or not
  const { world, clock } = setup(true, 'meadow'), hud = { beat() {}, tell() {}, broke() {}, bravery() {}, might() {}, judge() {} }; let hit = 0, stopped = 0;
  for (let i = 0; i < 24; i++) {
    const s = newFight(['restless', 'nimble', 'wary', 'thrower'], SQUADS[(i * 31 + 7) % SQUADS.length], { area: 'meadow', hazard: { stampede: 1 } }); if (i % 3 === 0) s.pool = [5, 5];
    strew(s, rand); const mine = randomChoice(s, rand), before = structuredClone(s); world.clear();
    mine.forEach(m => world.add({ key: m.id, kind: kindOf(m.id), side: 0, hex: m.pos })); s.wild.forEach(w => world.add({ key: w.key, kind: w.kind, side: 1, hex: w.pos }));
    const events = playRound(s, mine), e = events[0]; assert.equal(e.type, 'overrun'); hit += e.hits.length; stopped += e.moves.filter(m => m.into !== undefined).length;
    if (i % 2) await run(world, clock, gather(world, world.herd, s.lane ?? before.lane, [0, 1, 2].map(() => e.start)));
    await run(world, clock, playback(world, hud, events, before));
    for (const w of s.wild) assert.equal(world.get(w.key).hex, w.pos, `${w.kind} is somewhere else`);
    assert.equal(world.actors.size, mine.length + s.wild.length, 'some of the herd are still there'); assert.ok(!world.herd.lane);
  }
  assert.ok(hit > 10 && stopped > 10, `${hit} ${stopped}`);
});
