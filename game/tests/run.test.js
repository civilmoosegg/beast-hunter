// The stampede as it is played: what is performed ends up exactly where the rules say, and its screen goes from placing to the end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER, stampede as S } from '../src/rules/index.js';
import { createStampede } from '../src/stampede.js';
import { createHerd } from '../src/view/stampede.js';
import { HORIZON } from '../src/view/scenery.js';
import { SOUNDS } from '../src/audio/sounds.js';
import { rng } from './helpers.js';
import { setup } from './stage.js';

const { STAMPEDE, range } = S, IDS = ROSTER.map(b => b.id), pick = (l, rand) => l[Math.floor(rand() * l.length)];

// Somebody that plays, and a panel that only takes note of what it is told
function room(seed, body = true) {
  const rand = rng(seed), { world, heard, settings } = setup(body, 'range'), told = [], ended = [], herd = createHerd(world), board = {};
  const panel = new Proxy({}, { get: (_, name) => (name === 'dock' ? () => ({ x: 700, y: 40 }) : name === 'insets' ? () => ({ top: 80, bottom: 90 }) : (...o) => { told.push([name, ...o]); }) });
  const run = createStampede({ canvas: {}, world, stage: { board, fit() {}, draw() {} }, herd, sound: { play: n => heard.add(n) }, settings, steps: { band() {}, skip() {}, mission: async () => {} }, panel, over: (o, how) => ended.push([o, how]), rand });
  const last = name => told.findLast(x => x[0] === name)?.slice(1);
  const live = async until => { for (let t = 0; t < 120000 && !until(); t += 20) { run.update(20); for (const a of world.actors.values()) for (const v of [a.x, a.y, a.z, a.flip, ...Object.values(a.pose)]) assert.ok(Number.isFinite(v), `${a.key} has a broken pose`); await new Promise(setImmediate); } assert.ok(until(), 'it stopped for good'); };
  const place = () => { for (let i = 0; i < 5000 && run.state.placing.hand; i++) run.choose(Math.floor(rand() * range.cells)); run.begin(); };
  return { rand, run, world, herd, heard, told, ended, last, live, place, board };
}
// what is seen is what the rules say
function matches({ run: { state: { s } }, world, herd, last }, over) {
  // yours are gone at the end, away or in the ship
  if (over) assert.equal(world.side(0).length, 0); else for (const u of s.mine) { const a = world.get(u.key), at = world.spot(u.pos); assert.ok(a.hex === u.pos && Math.hypot(a.x - at.x, a.y - at.y) < 0.01 && !a.sink && !a.held, `${u.kind} ended somewhere else`); }
  s.solids.forEach((o, i) => {
    const p = world.props.all[i]; assert.equal(p.kind, o.what); assert.equal(p.broken, !o.left, `a ${o.what} is ${p.broken ? '' : 'not '}broken`);
    if (o.left) { assert.equal(p.hex, o.pos); assert.ok(Math.abs(p.cracks - (1 - o.left / STAMPEDE.lasts[o.what])) < 1e-9, 'its cracks are others'); }
  });
  for (const b of s.burrows) assert.equal(world.props.all.find(p => p.kind === 'burrow' && p.hex === b.pos).caved, !b.left, 'a burrow that fell in is still open, or the other way around');
  assert.equal(last('brave')[0], s.bravery); if (!over) s.fronts.forEach((f, k) => assert.ok(Math.abs(herd.at[k] - f.at) < 1e-9, 'the herd is somewhere else'));
}

test('what is performed ends where the rules say, with every tool, and all of it is known', async () => {
  const did = new Set(), ways = new Set(); let stops = 0;
  for (const seed of [1, 2, 3, 4]) {
    const r = room(seed, seed % 2), { rand, run, live, heard } = r, squad = [...IDS].sort(() => rand() - 0.5).slice(0, STAMPEDE.field), o = { id: 'rush', squad };
    if (!squad.includes('p1')) squad[0] = 'p1'; if (!squad.includes('v')) squad[1] = 'v';
    run.start(o); await live(() => run.state.placing); r.place();
    while (!r.ended.length) {
      await live(() => run.state.visiting || r.ended.length); if (r.ended.length) break;
      // half the time whoever plays is in no hurry, and everything has come to rest. The other half they choose while the last thing is still going on
      const { s } = run.state; if (seed % 2 && s.round === 2) s.repaired = Math.max(s.repaired, STAMPEDE.repairs - 4);      // whoever plays like this never gets it fixed
      if (rand() < 0.5) { let t = 0; await live(() => ++t > 100); matches(r); } stops++;
      const all = S.choices(s), types = [...new Set(all.map(a => a.type))], type = rand() < 0.8 && types.length ? pick(types, rand) : null; if (!type) { run.begin(); continue; }
      const act = pick(all.filter(a => a.type === type), rand); run.tool(type); did.add(type);
      if (type === 'haul') run.choose(s.solids[act.target].pos);
      const hex = type === 'taze' ? [...Array(range.cells).keys()].find(h => S.columnOf(s.lane, h) === act.target) : act.to;
      run.choose(hex); if (run.state.visiting) run.choose(hex);      // the first tap only shows it
      assert.equal(run.state.visiting, null, `${type} did nothing`);
    }
    assert.deepEqual(r.ended, [[o, run.state.s.over]]); matches(r, true); ways.add(run.state.s.over); assert.deepEqual(r.last('end'), [run.state.s.over === 'won']);
    for (const n of heard) assert.ok(SOUNDS[n], `no sound called ${n}`);
  }
  assert.deepEqual([...did].sort(), ['bait', 'haul', 'taze']); assert.ok(stops > 15); assert.equal(ways.size, 2, 'it only ended one way');
});

test('yours are placed once: on bare ground, on a place of their own, and all of them before it starts', async () => {
  const r = room(9), { run, live, world } = r; run.start({ id: 'rush', squad: ['r', 'w', 'v', 'p1', 'd'] }); await live(() => run.state.placing);
  const free = [...Array(range.cells).keys()].filter(S.canStand), rock = range.solids[0];
  run.choose(rock); assert.equal(world.side(0).length, 0, 'it stands on a rock');
  run.choose(free[0]); assert.equal(run.state.placing.hand, 'w'); run.begin(); assert.ok(run.state.placing, 'it started without all of them');
  run.choose(free[0]); assert.equal(run.state.placing.hand, 'r', 'tapping one takes it'); run.choose(free[9]); assert.equal(run.state.placing.mine.r, free[9]);
  free.slice(20, 24).forEach(h => run.choose(h)); assert.equal(run.state.placing.hand, null); run.begin(); assert.equal(run.state.placing, null);
});

test('a finger sees what a tool would do before it does it, and leaving in the middle leaves nothing behind', async () => {
  const r = room(5), { run, live, world, board, herd } = r; run.start({ id: 'rush', squad: ['r', 'w', 's', 't', 'd'] }); await live(() => run.state.placing); r.place(); await live(() => run.state.visiting);
  const { s } = run.state, { to } = S.choices(s).find(a => a.type === 'bait'), was = structuredClone(s);
  run.choose(to); assert.equal(run.state.visiting.ready, null, 'without a tool nothing is decided');
  run.tool('bait'); run.choose(to); assert.deepEqual(run.state.visiting.ready, { type: 'bait', to }); assert.equal(herd.aim.bait, to); assert.deepEqual(s, was, 'it was already used');
  run.tool('bait'); assert.equal(run.state.visiting.ready, null); run.tool('bait');
  run.hover(to); run.choose(to); assert.equal(run.state.visiting, null, 'a mouse has already seen it');
  await live(() => herd.bait); run.leave(); assert.equal(world.actors.size, 0); assert.equal(herd.lane, null); assert.ok(!run.active && !board.aims && !run.state);
  for (let i = 0; i < 200; i++) { run.update(20); await new Promise(setImmediate); } assert.equal(world.actors.size, 0, 'what was going on went on'); assert.equal(r.ended.length, 0);
});

test('nobody of the herd is ever in the sky, and any point of the ground belongs to a column, also outside of the map', () => {
  const { world, herd } = room(3), rand = rng(5), mine = [...Array(range.cells).keys()].filter(S.canStand);
  for (let i = 0; i < 40; i++) {
    const s = S.newStampede(IDS.slice(0, STAMPEDE.field), [...mine].sort(() => rand() - 0.5).slice(0, STAMPEDE.field)), { lane } = S.plan(s, rand), { from, to } = S.ends(lane);
    for (const at of [from - 2, (from + to) / 2, to + 2, to + 14]) { herd.set(lane, [at, at, at]); for (const [key, a] of world.actors) if (key[0] === 'h') assert.ok(a.y > HORIZON, `one is ${HORIZON - a.y} up in the sky`); }
    herd.set(lane, [from, from, from]); for (let k = 0; k < 3; k++) { const a = herd.lead(k); assert.equal(herd.columnAt({ x: a.x, y: a.y + 10 }), k, 'touching one takes another'); }
  }
});
