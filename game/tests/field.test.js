// The wild area: who lives there, what they do while nobody wins or loses, and how a beast gives itself away.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, TRAITS, ENOUGH, TUNE, WILDS, createField, missing, surplus, wanderers, kindsOf, shows, mapOf } from '../src/rules/index.js';
import { rng } from './helpers.js';

const map = mapOf('wilds'), ALL = Object.keys(KINDS), SPECIES = [...new Set(ALL.map(k => KINDS[k].species))], CAUGHT = [[], ['restless'], kindsOf('bison'), [...kindsOf('bison'), ...kindsOf('dog')], ALL, ALL.slice(0, 5), ALL.slice(0, 8)];
const herd = (caught, rand) => missing(caught, [], rand).map((h, i) => ({ ...h, key: 'e' + i }));
const field = (seed, caught = []) => { const rand = rng(seed), who = herd(caught, rand); return { who, rand, f: createField(who, { rand }) }; };
const count = (list, k) => list.filter(h => h.kind === k).length;

test('every kind lives there, three or four of those there are to catch and fewer of the others, in groups of about the same size', () => {
  for (const caught of CAUGHT) for (let i = 0; i < 20; i++) {
    const who = herd(caught, rng(i)), open = ALL.filter(k => !caught.includes(k));
    assert.equal(who.length, WILDS.herd);
    for (const k of ALL) assert.ok(open.includes(k) || !open.length ? count(who, k) >= WILDS.least && count(who, k) <= (WILDS.more[ALL.length - open.length] ?? WILDS.most) : count(who, k) >= WILDS.known, `${count(who, k)} of ${k}`);
    // while a kind is out there to catch, there are enough like it to be right, and enough unlike it to be wrong
    for (const k of open) { const others = who.filter(h => h.kind !== k && KINDS[h.kind].species === KINDS[k].species).length; assert.ok(count(who, k) - 1 >= WILDS.right && others > WILDS.tokens); }
    const sizes = Array.from({ length: WILDS.groups }, (_, g) => who.filter(h => h.side === g).length); assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 2, `groups of ${sizes}`);
  }
});

test('some wander off, never those that can\'t, and enough of each kind are there again', () => {
  for (const caught of CAUGHT) for (let i = 0; i < 30; i++) {
    const rand = rng(i), who = herd(caught, rand), kind = who[i % who.length].kind, gone = wanderers(who, h => h.kind === kind, rand), left = who.filter(h => !gone.includes(h.key)), back = missing(caught, left, rand);
    assert.equal(gone.length, Math.round(WILDS.herd * WILDS.wander)); assert.equal(back.length, gone.length); assert.equal(count(left, kind), count(who, kind));
    for (const k of ALL) if (!caught.includes(k)) assert.ok(count([...left, ...back], k) >= WILDS.least);
    assert.ok(new Set(back.map(h => h.kind)).size > 2, 'those that come in together are alike');
  }
});

test('whoever is taken is replaced, and nobody else comes', () => {
  for (let i = 0; i < 60; i++) {
    const rand = rng(i), who = herd([], rand), gone = who.filter(h => rand() < 0.2), left = who.filter(h => !gone.includes(h)), more = missing([], left, rand);
    assert.equal(more.length, gone.length); for (const k of ALL) assert.ok(count([...left, ...more], k) >= WILDS.tokens);
  }
});

test('with many caught, those that are left are easier to come by, also in a field that was left full of the others', () => {
  const share = (who, caught) => who.filter(h => !caught.includes(h.kind)).length / who.length;
  for (const [n, least] of [[5, 0.55], [6, 0.55], [7, 0.44], [8, 0.29]]) for (let i = 0; i < 20; i++) {
    const caught = ALL.slice(0, n), rand = rng(i);
    assert.ok(share(herd(caught, rand), caught) >= least, `a new field with ${n} caught`);
    // three of each, as the field of somebody who has caught nothing, and one of the known with something registered
    const old = herd([], rand).map(h => ({ ...h, seen: [] })); old[old.findIndex(h => h.kind === caught[0])].seen.push('x');
    const gone = surplus(caught, old), left = old.filter(h => !gone.includes(h.key)), now = [...left, ...missing(caught, left, rand)];
    assert.ok(now.length === WILDS.herd && share(now, caught) >= Math.min(least, (ALL.length - n) * (WILDS.more[n] ?? 3) / WILDS.herd) - 0.04, `an old field with ${n} caught: ${share(now, caught)}`);
    for (const h of old) if (gone.includes(h.key)) assert.ok(caught.includes(h.kind) && !h.seen.length);
    for (const k of caught) assert.ok(count(left, k) >= WILDS.known);
  }
  assert.deepEqual(surplus(ALL.slice(0, 4), herd([], rng(1)).map(h => ({ ...h, seen: [] }))), []);
});

test('the same chance always gives the same field', () => {
  const play = () => { const { f, who } = field(4), all = []; for (let i = 0; i < 60; i++) all.push(f.step(who[3].key)); return all; };
  assert.deepEqual(play(), play());
});

test('everybody is always somewhere, nobody shares a place, not even with one in the air, and nobody wins or loses', () => {
  for (let i = 0; i < 24; i++) {
    const { f, who, rand } = field(i, CAUGHT[i % CAUGHT.length]); let n = who.length;
    for (let b = 0; b < 120; b++) {
      const events = f.step(rand() < 0.7 ? who[b % n].key : undefined);
      for (const e of events) assert.ok(!e.shows, 'a break said what somebody was');
      const ground = f.here.filter(h => !f.air(h.key) && !KINDS[h.kind].hovers).map(h => h.pos);
      assert.equal(new Set(f.here.map(h => h.pos)).size, n, 'two in the same place');
      assert.ok(f.here.every(h => h.pos >= 0 && h.pos < map.cells) && ground.every(p => !map.solid(p)));
      assert.equal(f.here.length, n);
      if (b % 20 === 9) { const [a, c] = f.here; f.leave([a.key, c.key]); assert.ok(!f.has(a.key)); for (const o of f.arrive([{ ...a, key: 'n' + b }, { ...c, key: 'm' + b }])) { const x = o.pos % map.cols; assert.ok(x === 0 || x === map.cols - 1 || o.pos >= map.cells - map.cols, 'it came over the horizon'); } assert.ok(f.has('n' + b)); who.splice(0, who.length, ...f.here); }
    }
  }
});

test('whoever is observed does three different things soon enough, whatever it is, and only what is in its nature', () => {
  for (const kind of ALL) {
    const took = [];
    assert.ok(Object.keys(TRAITS[kind]).length >= ENOUGH);
    for (let i = 0; i < 40; i++) {
      const { f, who } = field(i, []), me = who.find(h => h.kind === kind).key, seen = new Set(); let b = 0;
      for (; seen.size < ENOUGH && b < 100; b++) for (const e of f.step(me)) { const t = shows(kind, me, e); if (t) seen.add(t); }
      took.push(b);
    }
    took.sort((a, b) => a - b);
    assert.ok(took[20] <= 16, `half of the ${kind} ones take ${took[20]} beats`); assert.ok(took[35] <= 45, `some ${kind} ones take ${took[35]} beats`);
  }
});

test('no three things are the same for two kinds of a species', () => {
  for (const a of ALL) for (const b of ALL) if (a !== b && KINDS[a].species === KINDS[b].species) assert.ok(Object.keys(TRAITS[a]).filter(t => t in TRAITS[b]).length < ENOUGH, `${a} and ${b}`);
});

test('most of them are idle, each species in the same ways whatever they are, and none of it counts as something of theirs', () => {
  const IDLE = ['stroll', 'hide', 'emerge', 'perch', 'up'], does = {}; let harsh = 0, beats = 0;
  for (let i = 0; i < 180; i++) {
    const { f, who } = field(i, CAUGHT[i % 4 === 1 ? 2 : i % 4]);
    for (let b = 0; b < 60; b++) {
      const events = f.step(); beats++; harsh += events.filter(e => !e.again && e.type in { charge: 1, nip: 1, strike: 1, dive: 1, drop: 1, peck: 1, counter: 1, taunt: 1, bellow: 1, horn: 1, enrage: 1, chatter: 1 }).length;
      for (const e of events) if (IDLE.includes(e.type)) assert.equal(shows(who.find(h => h.key === e.key).kind, e.key, e), undefined);
      for (const h of f.here) { const what = f.idle(h.key); if (what) ((does[h.kind] ??= {})[what] ??= 0, does[h.kind][what]++); assert.ok(!f.under(h.key) || map.burrows.includes(h.pos) && KINDS[h.kind].species === 'dog'); }
    }
  }
  assert.ok(harsh / beats < 1.5, `${(harsh / beats).toFixed(1)} calls and attacks in a beat with nobody looking`);
  for (const s of SPECIES) {
    const share = kindsOf(s).map(k => { const all = Object.values(does[k]).reduce((a, b) => a + b); return Object.fromEntries(['eat', 'sleep', 'stand', 'wander', 'hide'].map(w => [w, (does[k][w] ?? 0) / all])); });
    for (const w of ['eat', 'sleep', 'stand', 'wander']) { const l = share.map(x => x[w]); assert.ok(Math.min(...l) > 0.06 && Math.max(...l) - Math.min(...l) < 0.12, `${s}, ${w}: ${l.map(x => x.toFixed(2))}`); }
  }
});

test('nobody goes for one that sleeps or that is in a burrow, and whoever gets hurt stops what it was doing', () => {
  let n = 0;
  for (let i = 0; i < 24; i++) {
    const { f, who } = field(i, CAUGHT[(i % 3) + 1]);
    for (let b = 0; b < 60; b++) {
      const rest = new Set(who.filter(h => f.under(h.key) || f.idle(h.key) === 'sleep').map(h => h.key)), one = who[(i + (b >> 3)) % 20].key, events = f.step(one), woke = new Set();
      for (const e of events) { if (['nip', 'strike', 'dive', 'drop', 'taunt'].includes(e.type) && rest.has(e.target) && !woke.has(e.target)) { assert.ok(f.idle(e.target) === null, `a ${e.type} on one that was resting`); n++; } woke.add(e.key); if (e.dmg) { woke.add(e.target); assert.ok(f.idle(e.target) !== 'sleep' && !f.under(e.target)); } }
    }
  }
});

test('nobody is stuck in a brawl: whoever is hurt too often runs off, and is left alone for a while', () => {
  let ran = 0;
  for (let i = 0; i < 20; i++) {
    const { f, who } = field(i), alone = new Map();
    for (let b = 0; b < 80; b++) for (const e of f.step(who[i % 20].key)) {
      if (e.type === 'flee') { ran++; alone.set(e.key, b); }
      if (e.dmg && alone.has(e.key)) alone.delete(e.key);                              // it started again
      if (e.dmg && ['strike', 'nip', 'dive', 'drop'].includes(e.type)) assert.ok(!(b - alone.get(e.target) < WILDS.spare && b > alone.get(e.target)), `it was followed by a ${e.type}`);
    }
  }
  assert.ok(ran > 100, `only ${ran} ran off`);
});

test('a tazed one does nothing for a few beats, comes down if it was flying, and the ship needs a long time to do it again', () => {
  for (let i = 0; i < 30; i++) {
    const { f, who } = field(i, kindsOf('bison')), me = who[i % who.length].key;
    f.step(me); const events = f.taze(me); assert.ok(events && f.out(me) && !f.air(me) && f.charge < 0.1);
    assert.equal(f.taze(who[0].key), null, 'it worked again at once');
    const at = () => f.here.find(h => h.key === me).pos;
    for (let b = 0; b < WILDS.nap; b++) {
      const was = at(); assert.ok(f.out(me)); const now = f.step(me); assert.ok(!now.some(e => e.key === me), 'it did something');
      assert.ok(at() === was || now.some(e => e.target === me && e.push === at() || e.slips?.some(x => x.key === me)), 'it moved on its own');
    }
    f.step(me); assert.ok(!f.out(me));
    for (let b = 0; b < WILDS.recharge; b++) f.step(me);
    assert.equal(f.charge, 1); assert.ok(f.taze(me));
  }
});

test('it takes as many kinds to break a herd as beasts go into a squad', () => assert.equal(WILDS.squad, TUNE.bring));

test('whoever has been hurt twice is left alone at once, not at the end of the beat', () => {
  for (const [seed, caught] of [[1, []], [2, kindsOf('bison')], [3, kindsOf('dog')], [4, []]]) {
    const rand = rng(seed), field = createField(missing(caught, [], rand).map((h, i) => ({ ...h, key: 'e' + i })), { rand });
    for (let b = 0; b < 60; b++) { const hurt = {}; for (const e of field.step('e' + b % 20)) if (e.dmg && !e.again && ['strike', 'nip', 'dive', 'drop'].includes(e.type)) hurt[e.target] = (hurt[e.target] || 0) + 1; for (const k in hurt) assert.ok(hurt[k] <= WILDS.nerve, `${k} was hurt ${hurt[k]} times in a beat`); }
  }
});
