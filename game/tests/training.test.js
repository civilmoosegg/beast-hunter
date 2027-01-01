// The training: seven rounds with a dummy that nobody can break. What counts is what it takes and the bravery yours win.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, ROSTER, TRAITS, TRAINING, TUNE, DUMMY, SPAR, acts, aims, canPlace, dealt, doer, invite, kindOf, mapOf, newTraining, opening, playRound, report, reset, shows, spars, tallied, together, visited } from '../src/rules/index.js';
import { STATS } from '../src/rules/stats.js';
import { playback } from '../src/cues/index.js';
import { CUES } from '../src/cues/handlers.js';
import { createTraining } from '../src/training.js';
import { createRecords } from '../src/core/records.js';
import { createSpotlight } from '../src/view/spotlight.js';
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
  assert.ok(n > 2000 && hit > n / 2 && slipped > 10 && tools > 400, `${n} rounds, ${hit} with a hit, ${slipped} where the sparring one ran into the dummy, ${tools} with a tool`);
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
      assert.ok(list[0].trait in TRAITS[kindOf(list[0].id)], `${e.type}: what did the first one do?`); assert.ok(list.slice(1).some(x => x.won > 0) || e.type === 'peck' && !e.gain);      // a late snatch wins nothing
    }
    for (const e of events) if (e.dmg && e.target === DUMMY) assert.ok(ids.includes(doer(e)), 'a hit that nobody did');
  });
  assert.ok(seen.peck > 100 && seen.bellow > 50, JSON.stringify(seen));
});

test('neither of the two is one of the beasts: nobody finds them by going over the lists', () => {
  for (const k of ['dummy', 'giant', 'sparring']) for (const list of [KINDS, STATS, TRAITS]) { assert.ok(list[k], k); assert.ok(!Object.keys(list).includes(k)); for (const x in list) assert.notEqual(x, k); }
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

// --- how it is run, from choosing a place to the high scores ---
// Somebody that plays, and a panel that only takes note of what it is told. store: where the high scores are kept
function room({ body = true, store = null } = {}) {
  const { world, clock, heard, settings } = setup(body, 'yard'), told = [], records = createRecords(store), light = createSpotlight(world); let left = 0;
  const panel = new Proxy({}, { get: (_, name) => (name === 'insets' ? () => ({ top: 90, bottom: 140 }) : name === 'press' ? () => false : (...o) => { told.push([name, ...o]); return ['order', 'result', 'over'].includes(name) ? Promise.resolve() : undefined; }) });
  const training = createTraining({ canvas: {}, world, stage: { board: {}, fit() {}, draw() {}, ask() {} }, light, sound: { play() {} }, settings, steps: { band() {}, skip() {} }, panel, records, leave: () => left++ });
  const all = name => told.filter(x => x[0] === name).map(x => x.slice(1)), live = async (until, ms = 200000) => { for (let t = 0; t < ms && !until(); t += 20) { training.update(20); await new Promise(setImmediate); } assert.ok(until(), `it stopped at round ${training.state?.s.round}`); };
  return { world, clock, heard, told, records, training, all, live, get left() { return left; } };
}
const place = ({ training: { state, pick, choose } }, rand) => { const p = state.placing, id = p.deal.find(d => !p.mine.some(m => m.id === d)); let hex; do hex = Math.floor(rand() * map.cells); while (!canPlace(state.s, hex) || p.mine.some(m => m.pos === hex)); pick(id); choose(hex); };
// tools: which one to use each time it stops. Returns what was used
async function through(r, rand, tools) {
  const used = [], { training } = r, over = () => r.all('scores').length > 0;
  while (!over()) {
    await r.live(() => over() || training.state?.placing || training.state?.visiting); if (over()) break;
    const { state: { placing: p, visiting: v } } = training;
    if (p) { if (p.mine.length < p.need) place(r, rand); else training.begin(); continue; }
    const t = tools.shift(); if (!t || !acts(v.s, t).length) { training.begin(); continue; }
    if (v.act?.type !== t) training.tool(t); for (let i = 0; i < 4 && training.state.visiting; i++) training.choose(any(aims(v.s, training.state.visiting.act), rand).hex); used.push(t);
  }
  return used;
}

test('a whole training: what the panel is told is what each one did, and what it ended with is remembered', async t => {
  t.mock.method(console, 'warn', m => assert.fail(m));
  const rand = rng(11), store = { kept: {}, getItem: k => store.kept[k] ?? null, setItem(k, v) { store.kept[k] = v; } }, totals = [];
  for (const [i, squad] of [['wary', 'finisher', 'nimble'], ['cheeky', 'scavenger', 'dominant'], ['thrower', 'restless', 'territorial']].entries()) {
    const r = room({ store, body: i < 2 }); assert.equal(r.records.trained, i > 0);
    r.training.enter(squad); assert.ok(r.training.active && !r.all('choose').length, 'with three there is nothing to choose');
    const used = await through(r, rand, ['scan', 'taze', 'haul']), results = r.all('result'); assert.deepEqual(used, ['scan', 'taze', 'haul']);
    assert.deepEqual(results.map(([n]) => n), [1, 2, 3, 4, 5, 6, 7]); assert.deepEqual(results.map(([, rows]) => rows.length), [1, 1, 1, 2, 2, 2, 3]);
    for (const [, rows, was, now] of results) { assert.equal(now.damage - was.damage, sum(rows.flatMap(x => x.hits))); assert.equal(now.bravery - was.bravery, sum(rows.map(x => x.won))); }
    const [[rows, end]] = r.all('over'), [[top, run, on]] = r.all('scores'); assert.equal(sum(rows.map(x => x.took)), end.damage); assert.equal(sum(rows.map(x => x.won)) + 1, end.bravery);
    assert.equal(r.all('took').at(-1)[0], end.damage); assert.equal(r.all('brave').at(-1)[0], end.bravery);
    assert.equal(run.n, end.total); assert.deepEqual([...run.kinds].sort(), [...squad].sort()); assert.ok(top.includes(run)); totals.push(run.n); on.leave(); assert.equal(r.left, 1);
    // what is stamped on a turn is something that kind does, once
    const stamps = r.all('stamp'); assert.ok(stamps.length > 60); for (const [b, key, trait] of stamps) { assert.ok(b >= 0 && b < TUNE.beats); if (trait) assert.ok(trait in TRAITS[key === SPAR ? 'sparring' : kindOf(key)], `${key} did ${trait}`); }
    // and what is shown when it is tapped is what somebody did in that turn
    for (const [b, keys, list] of r.all('tie')) { assert.ok(b >= 0 && b < TUNE.beats); for (const k of keys) assert.ok(list.some(x => x.id === k && x.trait in TRAITS[x.kind])); }
    for (const [, key, list, join] of r.all('because')) { assert.equal(key, SPAR); assert.equal(join, 'to'); assert.ok(list[1].trait in TRAITS[list[1].kind]); }
    assert.ok(stamps.some(([, key, , how]) => key === DUMMY && how === 'fizz'), 'nobody saw it spark'); assert.ok(r.all('light').some(([t]) => t));
    assert.ok(r.heard.has('eureka') && !r.world.get('pale'), 'somebody was still out of the dummy');
  }
  const kept = createRecords(store); assert.ok(kept.trained); assert.deepEqual(kept.top.map(x => x.n), [...totals].sort((a, b) => b - a)); assert.deepEqual(kept.last.kinds.length, 3);
});

test('with more than three caught somebody has to choose, and the last ones that played are chosen to begin with', () => {
  const r = room(), mine = ['restless', 'wary', 'dominant', 'nimble', 'cheeky'];
  r.training.enter(mine); assert.deepEqual(r.all('choose')[0].slice(0, 2), [mine, mine.slice(0, 3)]);
  r.records.add(90, ['cheeky', 'nimble', 'wary']); r.training.enter(mine); assert.deepEqual(r.all('choose')[1][1], ['cheeky', 'nimble', 'wary']);
  r.records.add(90, ['cheeky', 'nimble', 'thrower']); r.training.enter(mine); assert.deepEqual(r.all('choose')[2][1], mine.slice(0, 3), 'one of them isn\'t theirs');
});

test('leaving in the middle of anything stops it, and nothing of it is remembered', async () => {
  const rand = rng(12), until = [r => r.training.state?.placing, r => r.world.side(0).some(a => a.acts), r => r.training.state?.visiting, r => r.world.get('pale')];
  for (const when of until) {
    const r = room(); r.training.enter(['wary', 'nimble', 'finisher']);
    for (let i = 0; i < 400 && !when(r); i++) { await r.live(() => when(r) || r.training.state.placing || r.training.state.visiting); if (when(r)) break; const { placing: p, visiting: v } = r.training.state; if (p) { if (p.mine.length < p.need) place(r, rand); else r.training.begin(); } else if (v) { r.training.tool('scan'); r.training.choose(aims(v.s, { type: 'scan' })[0].hex); } }
    assert.ok(when(r)); r.training.leave(); const said = r.told.length; assert.ok(!r.training.active && !r.world.actors.size);
    for (let i = 0; i < 300; i++) { r.training.update(20); await new Promise(setImmediate); } assert.equal(r.told.length, said, 'it went on'); assert.equal(r.world.actors.size, 0); assert.ok(!r.records.trained);
    r.training.enter(['wary', 'nimble', 'finisher']); await r.live(() => r.training.state?.placing); assert.equal(r.training.state.s.round, 1);
  }
});

test('a broken memory doesn\'t matter', () => {
  for (const bad of ['{', 'null', '[]', '{"runs":3}', '{"runs":[null,{"n":"x"},{"n":5}]}']) { const x = createRecords({ getItem: () => bad, setItem() { throw new Error('full'); } }); assert.ok(!x.trained); assert.deepEqual(x.top, []); x.add(80, ['wary']); assert.ok(x.trained); assert.equal(x.top[0].n, 80); }
});
