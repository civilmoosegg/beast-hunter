// The bison run: what the beams, the grass and the brambles do, and that every run ends.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RACE, THINGS, GRASS, BRAMBLE, EDGES, RIVALS, along, course, createRace, createRival } from '../src/rules/index.js';
import { rng } from './helpers.js';

const [MINE, THEIRS] = RACE.lines;
const thing = (kind, x, y, id = 0) => ({ id, kind, ...THINGS[kind], x, y, gone: false, moves: 0 });
const made = (things, level = 'normal') => { const seen = [], race = createRace({ rnd: rng(1), level, things, on: e => seen.push(e) }); return { race, seen }; };
const run = (race, seconds) => { for (let t = 0; t < seconds; t += 1 / 60) race.step(1 / 60); };

test('a course gives both lines the same amount of trouble, with spare things off them, and nothing on top of anything', () => {
  for (let seed = 1; seed < 60; seed++) {
    const all = course(rng(seed)), on = line => all.filter(t => Math.abs(t.y - line) < t.r + RACE.body).length;
    assert.ok(on(MINE) > 3 && on(THEIRS) > 3 && Math.abs(on(MINE) - on(THEIRS)) <= 4, `seed ${seed}: ${on(MINE)} and ${on(THEIRS)}`);
    assert.ok(all.some(t => Math.abs(t.y - MINE) >= t.r + RACE.body && Math.abs(t.y - THEIRS) >= t.r + RACE.body), 'nothing spare');
    assert.ok(all.every((t, i) => t.x > 400 && t.x < RACE.lap && all.slice(i + 1).every(o => Math.hypot(along(o.x - t.x), o.y - t.y) > o.r + t.r)), 'on top of each other');
    assert.deepEqual(new Set(all.map(t => t.big)), new Set([true, false]), 'no big ones, or no small ones');
  }
});

test('a bison that runs into something is dazed, gets past it, and finds it there again the next lap. Big things cost more', () => {
  assert.ok(THINGS.log.daze > THINGS.pile.daze && THINGS.rock.daze > THINGS.pebble.daze);
  for (const kind in THINGS) {
    const t = thing(kind, 600, MINE), { race, seen } = made([t]), crashes = () => seen.filter(e => e.is === 'crash');
    run(race, 3);
    assert.ok(!t.gone && crashes().length === 1 && crashes()[0].side === 0, kind);
    run(race, THINGS[kind].daze + 1);
    assert.ok(race.bisons[0].x > 700 && race.bisons[0].x < race.bisons[1].x, 'it got past');
    run(race, RACE.lap / RACE.speed);
    assert.equal(crashes().length, 2, 'not there the next lap');
  }
});

test('it takes all the laps, each one told, and the one that gets through them first wins', () => {
  const { race, seen } = made([]);
  run(race, RACE.lap * (RACE.laps - 1) / RACE.speed + 2);
  assert.equal(race.winner, null); assert.equal(race.bisons[0].lap, RACE.laps);
  assert.deepEqual(seen.filter(e => e.is === 'lap' && !e.side).map(e => e.lap), [2, 3]);
  run(race, RACE.lap / RACE.speed + 4);
  assert.notEqual(race.winner, null); assert.equal(race.bisons[0].v, 0, 'it stops past the end');
});

test('round the loop, a thing just past the line is just ahead of a bison at the end of its lap', () => {
  assert.equal(along(30 - (RACE.lap - 30)), 60);
  const t = thing('pebble', 20, 430), { race, seen } = made([t]);
  race.bisons[0].x = RACE.lap - 200; race.bisons[0].lap = 1;
  race.grab(0, t); race.pull(0, t.x, MINE); race.release(0); run(race, 2);
  assert.ok(seen.some(e => e.is === 'crash' && e.side === 0));
  race.grab(0, t); race.pull(0, t.x - 100, MINE); race.release(0); run(race, 1);
  assert.ok(t.x > RACE.lap - 100 && t.x < RACE.lap, `it went round the short way: ${t.x}`);
});

test('a beam drags things at their own speed, and small stones go much faster than logs and rocks', () => {
  for (const kind in THINGS) assert.equal(THINGS[kind].drag > 300, !THINGS[kind].big, kind);
  for (const kind in THINGS) {
    const t = thing(kind, 3000, MINE), { race, seen } = made([t]);
    assert.ok(race.grab(0, t)); race.pull(0, 3000, 30); run(race, 0.5);
    assert.ok(Math.abs((MINE - t.y) - Math.min(MINE - 30, THINGS[kind].drag * 0.5)) < 8, `${kind} went ${MINE - t.y}`);
    race.release(0); run(race, 4);
    assert.equal(race.ships[0].held, null, 'it is set down where the finger let go'); assert.ok(Math.abs(t.y - 30) < 2);
    assert.ok(seen.some(e => e.is === 'drop'));
  }
});

test('dragged out of the way it misses, and dragged into the other line it hits the rival', () => {
  const a = thing('pile', 700, MINE, 0), b = thing('pile', 1500, 30, 1), { race, seen } = made([a, b]);
  race.grab(0, a); race.pull(0, 700, 420); race.release(0); run(race, 1);
  race.grab(0, b); race.pull(0, 1500, THEIRS); race.release(0); run(race, 9);
  assert.deepEqual(seen.filter(e => e.is === 'crash').map(e => e.side), [1]);
  assert.ok(race.bisons[0].x > race.bisons[1].x);
});

test('a bison runs faster on grass, and the farther behind it is the faster it goes. The one in front hardly gains', () => {
  const pace = (gap, green) => { const { race } = made([]); race.bisons[1].x = Math.max(0, gap); race.bisons[0].x = Math.max(0, -gap); if (green) race.grass[0].fill(1); run(race, 1.5); return race.bisons[0].v; };
  assert.equal(pace(300, false), RACE.speed); assert.equal(pace(-300, false), RACE.speed);
  assert.ok(pace(-300, true) > RACE.speed && pace(-300, true) < RACE.speed * 1.25, 'in front');
  assert.ok(pace(150, true) > pace(-300, true)); assert.ok(pace(500, true) > pace(150, true));
  assert.ok(pace(3000, true) <= RACE.speed * (1 + GRASS.most) + 0.01, 'no end to it'); assert.ok(pace(3000, true) < BRAMBLE.behind, 'a bramble has to catch up');
});

test('growing grass takes from the bar, which fills up again little by little, and it wilts once a bison has gone over it', () => {
  const { race, seen } = made([]), ship = race.ships[0]; ship.juice = GRASS.full; let n = 0;
  for (let x = 1000; x < 3000; x += 10) n += race.grows(0, x);
  assert.equal(n, GRASS.full); assert.equal(seen.filter(e => e.is === 'grow').length, n); assert.ok(!race.grows(0, 3200), 'grew out of nothing');
  assert.equal(race.grass[1].some(Boolean), false, 'only on its own line');
  run(race, 3); assert.ok(Math.abs(ship.juice - 3 * GRASS.back) < 0.05); assert.ok(!race.grows(0, 1000), 'paid twice for one patch');
  race.bisons[0].x = 900; run(race, 0.7); assert.ok(race.onGrass(race.bisons[0]));
  run(race, 5); assert.ok(race.bisons[0].x > 1000 + GRASS.full * GRASS.cell && !race.grass[0].some(Boolean), 'it is still there');
  assert.equal(seen.filter(e => e.is === 'wilt').length, GRASS.full); assert.ok(race.grows(0, 1000), 'nothing grows there again');
});

test('a bramble thrown on the other line rolls to that bison from either side, goes over what is there, and dazes it once', () => {
  for (const from of [-900, -10, 10, 700]) {
    const { race, seen } = made([thing('rock', 1300, 430)]); race.bisons.forEach(b => { b.x = 1600; }); race.ships[0].cool = 0;
    assert.ok(race.hurl(0, 1600 + from)); assert.ok(!race.hurl(0, 1000), 'two in a row');
    assert.ok(Math.abs(race.brambles[0].x - 1600) >= BRAMBLE.near[from > 0 ? 1 : 0] - 1, 'no time to see it');
    run(race, 6);
    assert.deepEqual(seen.filter(e => e.is === 'crash').map(e => [e.side, e.thing.kind]), [[1, 'bramble']], `from ${from}`);
    assert.equal(race.brambles.length, 0); assert.ok(race.bisons[0].x > race.bisons[1].x + 200);
  }
});

test('a bramble that comes from the front can be dragged off the line and falls apart, and one from behind always gets there', () => {
  for (const [from, sure] of [[700, false], [-700, true]]) {
    const { race, seen } = made([]); race.bisons.forEach(b => { b.x = 1600; }); race.ships[1].cool = 0;
    race.hurl(1, 1600 + from); run(race, 0.6); const t = race.brambles[0];
    assert.equal(race.grab(0, t), !sure); race.pull(0, t.x, 420); race.release(0); run(race, 5);
    assert.ok(t.gone && !race.brambles.length && race.ships[0].held === null);
    assert.equal(seen.some(e => e.is === 'crash' && e.side === 0), sure);
  }
});

// 0 is the bison with an edge and 1 a plain one, with the same in front of both
const pair = (kind, things, before) => { const seen = [], race = createRace({ rnd: rng(1), things, kinds: [kind], on: e => seen.push(e) }); before?.(race); return { race, seen }; };

test('a dominant bison gets over what it runs into sooner', () => {
  const { race, seen } = pair('dominant', [thing('rock', 600, MINE, 0), thing('rock', 600, THEIRS, 1)]);
  run(race, 8); const up = side => seen.findIndex(e => e.is === 'up' && e.side === side);
  assert.ok(up(0) >= 0 && up(0) < up(1)); assert.ok(race.bisons[0].x > race.bisons[1].x + 30);
});

test('a wary bison bellows as it gets to the grass, once for each stretch, and runs faster there. On stone it is like the others', () => {
  const { race, seen } = pair('wary', [], r => { for (const g of r.grass) g.fill(1, 10, 20); }); const calls = () => seen.filter(e => e.is === 'rally');
  run(race, 1.2); assert.equal(race.bisons[0].x, race.bisons[1].x); assert.equal(calls().length, 0);
  run(race, 5); assert.ok(race.bisons[0].x > race.bisons[1].x + 20); assert.deepEqual(calls().map(e => e.side), [0]);
  race.grass[0].fill(1); race.bisons[1].x = race.bisons[0].x + 5000; run(race, 2); assert.ok(race.bisons[0].v < BRAMBLE.behind, 'a bramble has to catch up');
});

test('a restless bison kicks back a bramble that comes from behind, once, and then it hits', () => {
  const lands = kind => { const { race, seen } = pair(kind, []); race.bisons.forEach(b => { b.x = 1600; }); race.ships[1].cool = 0; race.hurl(1, 1000); let at = null;
    for (let t = 0; t < 8; t += 1 / 60) { race.step(1 / 60); if (at === null && seen.some(e => e.is === 'crash')) at = t; } return { at, kicks: seen.filter(e => e.is === 'kick').length, hits: seen.filter(e => e.is === 'crash').length }; };
  const plain = lands(undefined), kicked = lands('restless');
  assert.deepEqual([plain.kicks, plain.hits, kicked.kicks, kicked.hits], [0, 1, 1, 1]);
  assert.ok(kicked.at - plain.at > 1.4 && kicked.at - plain.at < 2.8, `${kicked.at - plain.at} seconds later`);
});

test('every run ends, at every level, and the rival only ever holds one thing that is still there', () => {
  for (const level in RIVALS) for (let seed = 1; seed <= 12; seed++) {
    const rnd = rng(seed * 31), race = createRace({ rnd, level, kinds: [Object.keys(EDGES)[seed % 3]] });
    const pilots = [0, 1].map(side => createRival(race, side, RIVALS[level], rnd));
    for (let i = 0; race.winner === null && i < 60 * 240; i++) {
      pilots.forEach(p => p(1 / 60)); race.step(1 / 60);
      const held = race.ships.map(s => s.held).filter(Boolean);
      assert.equal(new Set(held).size, held.length); assert.ok(held.every(t => !t.gone));
    }
    assert.notEqual(race.winner, null, `${level}, ${seed} never ended`);
  }
});

test('the same chance gives the same run', () => {
  const once = () => { const rnd = rng(7), race = createRace({ rnd }), pilot = createRival(race, 1, RIVALS.hard, rnd); for (let i = 0; i < 1800; i++) { pilot(1 / 60); race.step(1 / 60); } return JSON.stringify([race.bisons.map(b => [b.x, b.lap]), race.things, [...race.grass[1]], race.brambles]); };
  assert.equal(once(), once());
});
