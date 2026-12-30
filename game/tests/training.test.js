// The training: seven rounds with a dummy that nobody can break. What counts is what it takes and the bravery yours win.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, ROSTER, TRAITS, TRAINING, TUNE, DUMMY, SPAR, acts, canPlace, dealt, doer, invite, kindOf, mapOf, newTraining, opening, playRound, report, reset, shows, spars, tallied, together, visited } from '../src/rules/index.js';
import { STATS } from '../src/rules/stats.js';
import { playback } from '../src/cues/index.js';
import { CUES } from '../src/cues/handlers.js';
import { SOUNDS } from '../src/audio/sounds.js';
import { rng } from './helpers.js';
import { setup, run, watch } from './stage.js';

const map = mapOf('yard'), ids = ROSTER.map(b => b.id), sum = l => l.reduce((a, b) => a + b, 0), idOf = kind => ROSTER.find(b => b.kind === kind).id;
const TRIOS = ids.flatMap((a, i) => ids.slice(i + 1).flatMap((b, j) => ids.slice(i + j + 2).map(c => [a, b, c])));
const any = (list, rand) => list[Math.floor(rand() * list.length)];

// A whole training with random choices. each: gets { s: the fight before the round, after, mine, turn, events, first: those up to where it stops }
function train(squad, rand, each) {
  let s = newTraining(squad); const shown = [];
  while (!s.over) {
    reset(s);
    const { deal, need } = dealt(s, shown), play = need === 1 ? [any(deal, rand)] : deal, mine = [], put = () => { for (const id of play) { let pos; do pos = Math.floor(rand() * map.cells); while (!canPlace(s, pos) || mine.some(m => m.pos === pos)); mine.push({ id, pos }); } };
    assert.equal(play.length, need);
    // alone, it comes once yours is placed. With more, it is there before
    if (need === 1) { put(); if (play.some(spars)) invite(s, mine.map(m => m.pos)); shown.push(play[0]); } else { if (play.some(spars)) invite(s); put(); }
    const before = structuredClone(s), { events: first, s: half } = opening(s, mine), can = visited(s) && half.now ? TRAINING.tools.flatMap(t => acts(half, t)) : [];
    const turn = can.length && rand() < 0.7 ? { act: any(can, rand) } : {}, events = playRound(s, mine, turn);
    each({ s: before, after: s, mine, turn, events, first, half });
  }
  return { s, shown };
}

test('each one plays once alone, then each pair once, and then all of them', () => {
  const rand = rng(1), [a, b, c] = ['r', 's', 'v'], rounds = [];
  const { s, shown } = train([a, b, c], rand, r => rounds.push(r.mine.map(m => m.id).sort().join('')));
  assert.equal(rounds.length, TRAINING.rounds); assert.equal(s.over, 'left');
  assert.deepEqual([...shown].sort(), [a, b, c].sort());
  assert.deepEqual(rounds.map(r => r.length), [1, 1, 1, 2, 2, 2, 3]); assert.equal(new Set(rounds).size, TRAINING.rounds);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].filter(round => visited({ round })), [4, 5, 6]);
});

test('what the dummy took and the bravery won are what each one did, nobody ever loses anything else, and nothing moves the dummy', () => {
  const rand = rng(2); let n = 0, hit = 0, slipped = 0, tools = 0;
  for (let i = 0; i < 4; i++) for (const squad of TRIOS) {
    const { s } = train(squad, rand, ({ s, after, mine, turn, events }) => {
      n++; const now = tallied(s), then = tallied(after), per = report(events, mine.map(m => m.id)), all = Object.values(per);
      assert.equal(then.damage - now.damage, sum(all.flatMap(p => p.hits)), 'the damage is not what they did');
      assert.equal(then.bravery - now.bravery, sum(all.map(p => p.won)), 'the bravery is not what they won');
      let [yours, its] = s.pool;
      for (const e of events) { assert.ok(e.pool[0] >= yours && e.pool[1] <= its, `${e.type} gave or took what it couldn't`); [yours, its] = e.pool; assert.deepEqual(e.breaks, [0, 0]); assert.ok(e.target !== DUMMY || e.push === undefined && !e.slam, 'it was pushed'); if (e.type === 'cheer') assert.fail('nobody cheers there'); slipped += e.end === 'clash'; }
      assert.equal(after.wild.find(w => w.key === DUMMY).pos, map.wildStart[0]);
      assert.equal(events.filter(e => e.key === DUMMY).length, TUNE.beats, 'the dummy missed its turn'); assert.ok(events.every(e => e.key !== DUMMY || e.type === 'idle'));
      hit += then.damage > now.damage; tools += !!turn.act;
    });
    const { damage, bravery, total } = tallied(s); assert.equal(total, damage + TRAINING.times * bravery);
  }
  assert.ok(n > 2000 && hit > n / 2 && slipped > 20 && tools > 400, `${n} rounds, ${hit} with a hit, ${slipped} where the sparring one ran into the dummy, ${tools} with a tool`);
});

test('the sparring one only walks, bites once and charges, wins nothing, and nothing hurts it', () => {
  const rand = rng(3), seen = {};
  for (const squad of TRIOS) train(squad, rand, ({ events, mine }) => {
    const its = events.filter(e => e.key === SPAR); assert.equal(its.length > 0, mine.some(m => spars(m.id)), 'it comes only when there is something to show');
    for (const e of its) { seen[e.type] = (seen[e.type] || 0) + 1; assert.ok(!e.gain && !e.self && !e.again); }
    for (const e of events) if (e.target === SPAR) assert.ok(!e.dmg && !e.gain, `${e.type} hurt it`);
  });
  assert.deepEqual(Object.keys(seen).filter(t => !['walk', 'wait', 'nip', 'charge', 'dazed'].includes(t)), []); assert.ok(seen.nip > 50 && seen.charge > 50);
});

test('whoever dodges or braces is seen doing it from most places, alone', () => {
  const least = { wary: ['brace'], nimble: ['vanish'], cheeky: ['taunt', 'sidestep'] };
  for (const { id, kind } of ROSTER) assert.equal(spars(id), kind in least, kind);
  for (const [kind, traits] of Object.entries(least)) {
    const id = idOf(kind), seen = {}; let n = 0;
    for (let pos = 0; pos < map.cells; pos++) {
      const s = newTraining([id, 'r', 'd'].filter((x, i, l) => l.indexOf(x) === i)); reset(s); if (!canPlace(s, pos)) continue;
      invite(s, [pos]); n++; const mine = playRound(s, [{ id, pos }]);
      for (const t of new Set(mine.map(e => shows(kind, id, e)))) seen[t] = (seen[t] || 0) + 1;
    }
    for (const t of traits) assert.ok(seen[t] / n > 0.75, `a ${kind} one shows ${t} in ${seen[t]} of ${n} places`);
  }
});

test('a finisher dives on the third beat, and takes 1 more for each 10 the dummy has taken, up to 10', () => {
  const id = idOf('finisher'); let n = 0;
  for (const [gone, dmg] of [[0, 3], [9, 3], [10, 4], [35, 6], [70, 10], [400, 10]]) for (let pos = 0; pos < map.cells; pos++) {
    const s = newTraining([id, 'r', 'd']); reset(s); if (!canPlace(s, pos)) continue;
    s.pool[1] -= gone; const e = playRound(s, [{ id, pos }]).find(x => x.type === 'dive');
    assert.equal(e?.beat, TUNE.hunt - 1); assert.equal(e.dmg, dmg, `after ${gone}`); assert.equal(e.sum.base + e.sum.more, dmg); assert.ok(e.sum.up); assert.equal(e.sum.full - e.sum.left, gone); n++;
  }
  assert.ok(n > 200);
});

test('what needed somebody else is told with both of them', () => {
  const rand = rng(5), seen = { peck: 0, bellow: 0 };
  for (const squad of TRIOS) train(squad, rand, ({ events }) => {
    for (const [e, list] of together(events)) {
      seen[e.type]++; assert.ok(list.length > 1 && list.every(x => ids.includes(x.id)) && new Set(list.map(x => x.id)).size === list.length);
      assert.ok(list[0].trait in TRAITS[kindOf(list[0].id)], `${e.type}: what did the first one do?`); assert.ok(list.slice(1).some(x => x.won > 0));
    }
    for (const e of events) if (e.dmg && e.target === DUMMY) assert.ok(ids.includes(doer(e)), 'a hit that nobody did');
  });
  assert.ok(seen.peck > 100 && seen.bellow > 50, JSON.stringify(seen));
});

test('neither of the two is one of the beasts: nobody finds them by going over the lists', () => {
  for (const k of ['dummy', 'sparring']) for (const list of [KINDS, STATS, TRAITS]) { assert.ok(list[k], k); assert.ok(!Object.keys(list).includes(k)); for (const x in list) assert.notEqual(x, k); }
});

for (const body of [true, false]) test(`what you see in the training is what the rules decided (body language ${body ? 'on' : 'off'})`, async t => {
  t.mock.method(console, 'warn', m => assert.fail(m));
  const rand = rng(body ? 7 : 8), { world, clock, heard } = setup(body, 'yard'), types = new Set(), eye = watch(world), rounds = [], squads = TRIOS.filter((_, i) => i % 9 === (body ? 0 : 4));
  for (const squad of squads) train(squad, rand, r => rounds.push({ ...r, after: structuredClone(r.after) }));
  for (const { s, after, mine, events, first, half } of rounds) {
    world.clear(); world.props.stand(s.solids);
    mine.forEach(m => { world.add({ key: m.id, kind: kindOf(m.id), side: 0, hex: m.pos }); }); s.wild.forEach(w => world.add({ key: w.key, kind: w.kind, side: 1, hex: w.pos }));
    let shown = [...s.pool]; const hud = { beat() {}, tell() {}, broke() { assert.fail('somebody broke'); }, bravery(p) { assert.ok(p[0] >= shown[0], 'yours lost bravery'); shown = p; }, might() {}, judge() {} };
    const parts = visited(s) && half.now ? [first, events.slice(first.length)] : [events]; let from = s.pool;
    for (const [i, part] of parts.entries()) { await run(world, clock, playback(world, hud, part, { pool: [...from], breaks: [0, 0], keeps: true }, { more: i < parts.length - 1 })); from = shown; }
    assert.deepEqual(shown, after.pool, 'the numbers are others'); events.forEach(e => types.add(e.type));
    for (const [key, pos] of [...after.mine.map(m => [m.id, m.pos]), ...after.wild.map(w => [w.key, w.pos])]) { const a = world.get(key), at = world.spot(pos); assert.ok(Math.hypot(a.x - at.x, a.y - at.y) < 0.01 && a.hex === pos, `${a.kind} ended in the wrong place`); assert.ok(a.sink === 0 && !a.gait && !a.held && !a.tazed && !a.pose.spin, `${a.kind} was left half way`); }
  }
  assert.ok(eye.together() < 400, `two of them stood in the same spot for ${eye.together()} ms`);
  for (const x of types) assert.ok(CUES[x], `no cue for ${x}`); for (const n of heard) assert.ok(SOUNDS[n], `no sound called ${n}`); assert.ok(types.has('idle') && types.has('taze') && types.has('dive'));
});
