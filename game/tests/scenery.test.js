// What stands on the map, and what grows on it: only looks, by chance, and never where it would get in the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, mapOf } from '../src/rules/index.js';
import { HERDS } from '../src/core/road.js';
import { LANDS, looksOf } from '../src/view/lands.js';
import { TREES } from '../src/view/things/trees.js';
import { FEW, MANY, RIM, rimOf, sow } from '../src/view/meadow.js';
import { FLOWERS, GRASS } from '../src/view/things/meadow.js';
import { LOOKS, deal } from '../src/view/things/index.js';
import { LOADS } from '../src/view/loads.js';
import { rng } from './helpers.js';
import { setup } from './stage.js';
import { stamp } from '../src/view/stamp.js';

test('grass and flowers grow on a few empty places, as many as the size of the map asks for', () => {
  const rnd = rng(5), seen = new Set();
  for (const area of ['plains', 'yard', 'wilds']) for (let i = 0; i < 300; i++) {
    const map = mapOf(area), all = sow(map, rnd), free = map.cells - map.solids.length - map.burrows.length;
    assert.ok(all.length >= Math.floor(free * FEW) && all.length <= Math.ceil(free * MANY), `${area}: ${all.length} of ${free}`);
    assert.equal(new Set(all.map(o => o.hex)).size, all.length);
    assert.ok(all.some(o => o.grass) && all.some(o => o.flowers), `${area}: only one of the two`);
    assert.ok(new Set(all.map(o => o.grass).filter(Boolean)).size <= 2 && new Set(all.flatMap(o => o.flowers ?? [])).size <= 2, `${area}: too many kinds together`);
    for (const { hex, grass, flowers } of all) {
      assert.ok(hex >= 0 && hex < map.cells && !map.solid(hex) && !map.burrows.includes(hex), `${area}: something grows on ${hex}`); seen.add(`${area} ${hex}`);
      if (grass) assert.ok(GRASS[grass] && !flowers); else assert.ok(flowers.length >= 1 && flowers.length <= 2 && new Set(flowers).size === flowers.length && flowers.every(f => FLOWERS[f]));
    }
  }
  for (const area of ['plains', 'yard']) { const map = mapOf(area); for (let p = 0; p < map.cells; p++) assert.ok(map.solid(p) || map.burrows.includes(p) || seen.has(`${area} ${p}`), `${area}: nothing ever grows on ${p}`); }
});

test('on some maps they are in clumps, and on others spread out', () => {
  const rnd = rng(9), map = mapOf('plains'), share = Array.from({ length: 400 }, () => { const at = sow(map, rnd).map(o => o.hex); return at.filter(p => map.next[p].some(q => at.includes(q))).length / at.length; });
  assert.ok(share.filter(s => s >= 0.8).length > 40, 'hardly ever in clumps'); assert.ok(share.filter(s => s <= 0.35).length > 40, 'hardly ever spread out');
});

test('every look can be drawn, hit and carried', () => {
  for (const l of [...LOOKS.tree, ...LOOKS.boulder]) {
    assert.ok(l.ground && (l.trunk || l.body) && l.box.length === 4 && l.half > 0 && l.bits.length && LOADS[l.load], 'something is missing');
    assert.ok(l.tall <= l.box[2], 'it is taller than its picture'); if (l.crown) assert.equal(l.pivot.length, 2);
  }
  for (const l of LOOKS.tree) assert.ok(l.high > 0 && LOADS[l.load].wood);
  for (const l of LOOKS.boulder) assert.ok(!LOADS[l.load].wood);
  for (const l of LOOKS.burrow) assert.ok(l.body && l.box.length === 4);
});

test('a map keeps to one or two looks of each thing, all of them come up some day, and nothing tall goes where there is no room', () => {
  const rnd = rng(3), kinds = [...Array(16).fill('tree'), ...Array(17).fill('burrow')], seen = new Set(), sizes = { tree: new Set(), burrow: new Set() };
  for (let i = 0; i < 300; i++) { const all = deal(kinds, { rnd }); for (const kind in sizes) { const mine = all.filter((_, j) => kinds[j] === kind), looks = new Set(mine); sizes[kind].add(looks.size); looks.forEach(l => seen.add(l)); assert.ok(mine.every(l => LOOKS[kind].includes(l))); } }
  for (const kind in sizes) assert.deepEqual([...sizes[kind]].sort(), [1, 2], kind); assert.equal(seen.size, LOOKS.tree.length + LOOKS.burrow.length);
  for (let i = 0; i < 50; i++) assert.ok(deal(['tree', 'boulder', 'burrow'], { small: true, rnd }).every(l => l && !(l.tall > 150)));
});

test('a new fight looks different, and in the middle of one a tree the ship moves is still the same tree', () => {
  const { world } = setup(true, 'plains'), looks = () => world.props.all.map(p => p.look), was = looks();
  world.props.stand([49, ...mapOf('plains').trees]); assert.deepEqual(looks(), was);
  let other = 0; for (let i = 0; i < 20; i++) { const before = looks(); world.clear(); other += looks().some((l, j) => l !== before[j]); } assert.ok(other > 15);
});

test('every fight has on its ground what its preview shows, and nothing else but some flowers around the edge', () => {
  const bare = [TREES.cottonBare, TREES.oakBare];
  for (const [id, { area }] of Object.entries(HERDS)) {
    const land = LANDS[area], map = mapOf(area), shown = new Set(land.things.map(([what]) => what)), { world } = setup(true, area);
    assert.ok(map.burrows.length, `${id}: nowhere for a prairie dog to live`);
    assert.ok(land.things.length <= 6, `${id}: a narrow preview would leave something out`);
    for (let i = 0; i < 12; i++) {
      world.clear();
      const there = new Set([...world.props.all.map(p => p.kind), ...world.meadow.all.filter(o => o.grass).map(() => 'grass'), ...(AREAS[area].brambles ? ['bramble'] : [])]), flowers = world.meadow.all.filter(o => o.flowers);
      assert.deepEqual([...there].sort(), [...shown].sort(), id);
      assert.ok(flowers.length >= RIM[0] && flowers.length <= RIM[1] && flowers.every(o => rimOf(map).includes(o.hex) && !map.solid(o.hex) && !map.burrows.includes(o.hex)), `${id}: flowers out of place`);
      assert.equal(new Set(world.meadow.all.map(o => o.hex)).size, world.meadow.all.length, `${id}: two things grow in one place`);
      for (const p of world.props.all) assert.ok(looksOf(p.kind, area).includes(p.look), `${id}: a ${p.kind} that isn't from there`);
      if (area === 'throwers') assert.ok(world.props.all.every(p => p.kind !== 'tree' || bare.includes(p.look)), 'a tree with leaves');
    }
    for (const w of map.wildStart) assert.ok(!map.solid(w) && !map.burrows.includes(w), `${id}: one of the herd starts on top of something`);
    assert.equal(new Set([...map.solids, ...map.burrows]).size, map.solids.length + map.burrows.length, `${id}: two things in one place`);
  }
});

test('wind blows along the way each bramble goes, and stops when they are gone', () => {
  const { world, settings } = setup(true, 'briar'), map = mapOf('briar'), ways = [[...Array(map.cols).keys()].map(c => c + 3 * map.cols), [4]];
  for (let p = map.next[ways[1][0]][5]; p >= 0; p = map.next[p][5]) ways[1].push(p);
  const blow = ms => { for (let t = 0; t < ms; t += 16) world.update(16, 16); };
  world.brambles.set(ways.map(way => ({ way, root: 0 }))); blow(2500);
  for (const o of world.brambles.all) {
    const mine = world.wind.lines.filter(l => l.i === o.i); assert.ok(mine.length, 'one waits without any wind');
    for (const { points } of mine) { const [a, b] = [points[0], points.at(-1)], go = [b[0] - a[0], b[1] - a[1]]; assert.ok((go[0] * o.go.x + go[1] * o.go.y) / Math.hypot(...go) / o.far > 0.98, 'it blows another way'); }
  }
  const light = world.wind.lines.length; world.brambles.all.forEach(o => { o.waits = false; world.wind.gust(o); }); assert.ok(world.wind.lines.length > light * 2);
  blow(6000); assert.equal(world.wind.lines.length + world.wind.grains.length, 0);
  // with less movement there is none, and the arrows say it all
  world.brambles.set(ways.map(way => ({ way, root: 0 }))); settings.calm = () => true; blow(2000); world.wind.gust(world.brambles.at(0)); assert.equal(world.wind.lines.length, 0);
});

test('a picture the phone has emptied is painted again, at every size it is kept in', t => {
  const made = [], g = { scale() {}, translate() {}, drawImage() {} }, at = k => ({ getTransform: () => ({ a: k, b: 0 }), drawImage() {} }); let painted = 0;
  globalThis.document = { createElement: () => { const c = Object.assign(new EventTarget(), { getContext: () => g }); made.push(c); return c; } }; t.after(() => { delete globalThis.document; });
  const draw = () => { painted++; }, box = [10, 10, 10, 10];
  for (const k of [0.5, 1, 2, 2, 1, 0.5]) stamp(at(k), draw, box);
  assert.equal(made.length, 3); assert.equal(painted, 3, 'each size is painted once');
  for (const c of made) c.dispatchEvent(new Event('contextrestored'));
  assert.equal(painted, 6, 'some stay empty'); stamp(at(1), draw, box); assert.equal(made.length, 3);
});
