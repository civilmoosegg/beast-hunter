// The match against the rival ship: what the dummy shoots at, what each tool does, what food is worth, and that what is seen is what the rules say.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER, TUNE, KINDS, kindOf, match as M, chooseSpot, chooseTool, outline, mapOf } from '../src/rules/index.js';
import { shotsFrom, caught, struck, aim } from '../src/rules/beam.js';
import { lanesOn } from '../src/rules/index.js';
import { playback, settle, createDuel } from '../src/cues/index.js';
import { createWorld } from '../src/view/world.js';
import { createShot } from '../src/view/shot.js';
import { Clock } from '../src/core/clock.js';
import { createSettings } from '../src/core/settings.js';
import { rng } from './helpers.js';
import { run } from './stage.js';

const { MATCH, TARGET } = M, IDS = ROSTER.map(b => b.id), pick = (l, rand) => l[Math.floor(rand() * l.length)], cells = MATCH.cols * MATCH.rows, center = 3 * 13 + 6, BODY = [45, 58, 59], size = { cols: 13, rows: 9 };
const squad = rand => { const l = [...IDS]; return Array.from({ length: MATCH.bring }, () => l.splice(Math.floor(rand() * l.length), 1)[0]); };
const start = (seed, P) => { const rand = rng(seed); return { rand, s: M.newMatch([squad(rand), squad(rand)], rand, { ...MATCH, ...P }) }; };
function placed(s, rand) { const sides = [[], []]; for (const side of M.turns(s)) { const free = M.rested(s, side).filter(id => !sides[side].some(u => u.id === id)); let pos; do pos = Math.floor(rand() * cells); while (!M.canStand(s, sides, pos)); sides[side].push({ id: pick(free, rand), pos }); } return sides; }
const anything = (s, sides, rand) => { const now = M.halfway(s, sides), t = pick(M.TOOLKIT, rand); if (t !== 'haul') return { type: t }; const target = Math.floor(rand() * now.solids.length), to = M.lands(now, target); return to.length ? { type: t, target, to: pick(to, rand) } : { type: 'taze' }; };
// a match where every choice is random. each: told every round
function whole(seed, each = () => {}) { const { rand, s } = start(seed); while (!s.over) { const sides = placed(s, rand), does = [0, 1].map(() => anything(s, sides, rand)), lifts = does.find(a => a.type === 'haul'); if (lifts && rand() < 0.15) does.splice(0, 2, { ...lifts }, { ...lifts }); const before = structuredClone({ score: s.score, pool: s.pool, food: s.food, solids: s.solids, center: s.center, round: s.round }), now = M.halfway(s, sides), sees = [0, 1, null].map(t => M.sight(now, t).way); each({ s, sides, does, before, now, sees, events: M.playMatch(s, sides, does, rand) }); } return s; }

test('a line goes up to what stops it in each of its columns, and a star, a fan and a half stop right behind it', () => {
  const at = { side: 0, pos: 63 }, line = shotsFrom(size, BODY, 'line', 2).filter(x => x.reach.has(at.pos));
  assert.ok(line.length); for (const x of line) { assert.equal(caught(x, () => false, [at]).length, 1); const before = x.reach.get(at.pos); for (const p of before) { assert.equal(caught(x, q => q === p, [at]).length, 0); } }
  for (const shape of ['star', 'fan', 'half']) { const x = shotsFrom(size, BODY, shape, 2).find(y => y.reach.has(at.pos)); assert.equal(caught(x, p => p === 61 || p === 74 || p === 48, [at]).length, 0, shape); assert.equal(caught(x, p => p === 64, [at]).length, 1, `${shape}: what is behind doesn't cover`); }
  assert.deepEqual(struck(line[0], [61, 62]).length <= 2, true);
});

test('what is drawn of a shot is what it reaches', () => {
  const { spot } = lanesOn(size), l = BODY.map(spot), o = { x: l.reduce((n, a) => n + a.x, 0) / 3, y: l.reduce((n, a) => n + a.y, 0) / 3 }, inside = (pts, x, y) => { let c = false; pts.forEach((a, i) => { const b = pts[(i + pts.length - 1) % pts.length]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c; }); return c; };
  let wrong = 0, all = 0; const rand = rng(5);
  for (const shape of MATCH.shapes) for (const shot of shotsFrom(size, BODY, shape, MATCH.wide)) {
    const solids = Array.from({ length: 5 }, () => Math.floor(rand() * cells)).filter(p => Math.hypot(spot(p).x - o.x, spot(p).y - o.y) > 1.5), polys = outline(shot, size, BODY, solids, 18);
    for (let p = 0; p < cells; p++) { if (BODY.includes(p) || solids.includes(p)) continue; all++; const q = spot(p); if (caught(shot, x => solids.includes(x), [{ side: 0, pos: p }]).length !== +polys.some(l => inside(l, q.x - o.x + 1e-5, q.y - o.y + 1e-5))) wrong++; }
  }
  assert.ok(wrong / all < 0.012, `${wrong} of ${all} places look like something else`);      // right on an edge either answer is fair
});

test('it shoots at both teams if it can, then where it hits the most, a tie goes against one or the other by turns, and tazing it turns it against the other team', () => {
  for (let seed = 1; seed < 60; seed++) {
    const rand = rng(seed), at = Array.from({ length: 6 }, (_, i) => ({ side: i % 2, pos: Math.floor(rand() * cells) })), none = () => false;
    for (const shape of MATCH.shapes) {
      const all = shotsFrom(size, BODY, shape, 2), n = (x, side) => caught(x, none, at).filter(u => side === undefined || u.side === side).length, both = x => Math.min(n(x, 0), n(x, 1)), least = Math.max(...all.map(both)), top = Math.max(...all.filter(x => both(x) === least).map(x => n(x)));
      for (const next of [0, 1]) { const x = aim(all, none, at, null, next); assert.equal(both(x), least); assert.equal(n(x), top); assert.equal(n(x, next), Math.max(...all.filter(y => both(y) === least && n(y) === top).map(y => n(y, next)))); }
      for (const against of [0, 1]) assert.equal(n(aim(all, none, at, against), against), Math.max(...all.map(x => n(x, against))));
    }
  }
});

test('a whole match: everything that has to be true after every round', () => {
  const seen = { taze: 0, both: 0, tug: 0, thrown: 0, lost: 0, fed: 0, jump: 0, feast: 0 };
  for (let seed = 1; seed <= 40; seed++) whole(seed, ({ s, sides, does, before, now, sees, events }) => {
    const ships = events.filter(e => e.type === 'ships'), shots = events.filter(e => e.type === 'shot'), [shot] = shots, map = mapOf(s.area);
    assert.equal(ships.length, 1); assert.equal(shots.length, 1); assert.equal(shot.beat, TUNE.pause);
    assert.equal(JSON.stringify(events.slice(0, now.events.length)), JSON.stringify(now.events), 'looking at how far it gets changes nothing');
    // one shot for each ship that tazes, and one if none does. It goes where it was seen to
    const tazed = [0, 1].filter(k => does[k].type === 'taze'); assert.equal(shot.shots.length, Math.max(1, tazed.length)); (tazed.length ? tazed : [null]).forEach((t, i) => assert.equal(shot.shots[i].way, sees[t ?? 2])); seen.taze += tazed.length === 1; seen.both += tazed.length === 2; seen.tug += ships[0].tug;
    // what it cost: 5% of what each team had by then, for each one that was hit, and never more than it had
    let score = [...before.score]; const food = { ...before.food };
    // the last round begins with a feast, before anybody moves, and no other one does
    const feasts = events.filter(e => e.type === 'feast'); assert.equal(feasts.length, +(before.round === MATCH.rounds)); if (feasts.length) { assert.equal(events[0], feasts[0]); seen.feast++; }
    for (const e of events) {
      if (e.type === 'feast') sides.forEach((l, side) => { for (const { id } of l) food[side + id] = (food[side + id] || 0) + MATCH.last; });
      if (e.type === 'ships') does.forEach((a, side) => { if (a.type === 'food') for (const { id } of sides[side]) food[side + id] = (food[side + id] || 0) + (1); });
      if (e.type === 'shot') { for (const side of [0, 1]) { const n = e.hits.filter(h => +h.key[0] === side).length, lost = Math.round(score[side] * MATCH.loses * n); assert.equal(e.lost[side], Math.min(score[side], lost)); score[side] -= e.lost[side]; seen.lost += e.lost[side] > 0; } for (const h of e.hits) { assert.equal(h.food, food[h.key] || 0); seen.fed += h.food > 0; food[h.key] = 0; } }
      if (e.target === TARGET && e.dmg) { assert.ok(e.side < 2); assert.equal(e.dmg % (1 + (food[e.key] || 0)), 0, 'food multiplies it'); if (food[e.key]) { assert.equal(e.fed, food[e.key]); assert.equal(e.plain * (1 + e.fed), e.dmg); } else assert.equal(e.fed, undefined); score[e.side] += e.dmg; } else if (e.target && e.type !== 'taunt') assert.ok(!e.dmg || e.target !== TARGET);
      assert.equal(e.pool.length, 3); assert.ok(!e.gain || e.target === TARGET, 'only what is done to the dummy gives bravery');
    }
    assert.deepEqual(s.score, score); assert.deepEqual(Object.fromEntries(Object.entries(s.food).filter(x => x[1])), Object.fromEntries(Object.entries(food).filter(x => x[1]))); assert.ok(s.score.every(n => n >= 0));
    // whoever could be attacked never lost anything: only the dummy does
    assert.ok(s.pool[0] >= before.pool[0] && s.pool[1] >= before.pool[1]);
    for (const t of shot.thrown) { const far = s.world.far(t.from, t.to); assert.ok(far >= MATCH.thrown[0] && far <= MATCH.thrown[1]); seen.thrown++; }
    assert.equal(new Set(s.solids).size, MATCH.rocks + MATCH.trees); assert.ok(!s.solids.includes(s.center));
    const jumps = events.filter(e => e.type === 'jump'); assert.equal(jumps.length, +(before.round < MATCH.rounds), 'one jump, at the end, and none after the last round');
    for (const e of jumps) { seen.jump++; assert.equal(e, events.at(-1)); assert.equal(e.to, s.center); const far = s.world.far(e.from, e.to); assert.ok(far >= MATCH.leap[0] && far <= MATCH.leap[1]); assert.ok(!s.solids.some(p => p === s.center || s.world.ring.has(p))); for (const a of e.aside) assert.ok(!s.world.ring.has(a.to) && a.to !== s.center); }
    assert.equal(map.dist(s.center, [...s.world.ring][0]), 99);
  });
  for (const k in seen) assert.ok(seen[k] > 5, `${k} hardly came up: ${seen[k]}`);
});

test('it takes up three places, a triangle that nobody can stand on, and is as close as the closest of them', () => {
  for (let seed = 1; seed <= 40; seed++) whole(seed, ({ s }) => {
    const { body, center: c, ring, far } = s.world, map = mapOf(s.area); assert.equal(body.length, 3); assert.equal(body[0], c); assert.equal(c, s.center); assert.deepEqual([...ring], body.slice(1));
    for (const a of body) for (const b of body) assert.equal(far(a, b), a === b ? 0 : 1);
    for (const p of body) { assert.ok(!M.canStand(s, [[], []], p)); assert.ok(!s.solids.includes(p)); assert.ok(!map.burrows.includes(p)); }
    for (let p = 0; p < cells; p++) if (!body.includes(p)) assert.equal(map.dist(p, c), Math.min(...body.map(q => far(p, q))));
  });
});

test('trees, rocks and burrows begin with room between them, and what is thrown keeps it', () => {
  const close = (l, far) => Math.min(...l.flatMap((a, i) => l.slice(i + 1).map(b => far(a, b)))); let crowded = 0, all = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const s = M.newMatch(null, rng(seed)), { burrows } = mapOf(s.area); assert.ok(close(s.solids, s.world.far) >= 2); assert.ok(close(burrows, s.world.far) >= 3, `burrows ${close(burrows, s.world.far)} apart`);
    whole(seed, ({ s: at, events }) => { for (const t of events.find(e => e.type === 'shot').thrown) { all++; crowded += at.solids.some(p => p !== t.to && at.world.far(p, t.to) < 2); } });
  }
  assert.ok(crowded / all < 0.05, `${crowded} of ${all} landed right next to another one`);
});

test('a finisher adds up what its own team has done, and not what the other one has', () => {
  let n = 0;
  for (let seed = 1; seed <= 60; seed++) whole(seed, ({ before, events }) => { const score = [...before.score]; for (const e of events) { if (e.type === 'shot') e.lost.forEach((x, i) => { score[i] -= x; }); if (e.type === 'dive' && e.sum) { assert.equal(e.sum.full - e.sum.left, score[e.side]); n++; } if (e.target === TARGET && e.dmg) score[e.side] += e.dmg; } });
  assert.ok(n > 40, `${n} dives`);
});

test('what is remembered of every round adds up to how it ends', () => {
  for (let seed = 1; seed <= 30; seed++) { const s = whole(seed); assert.equal(s.log.length, MATCH.rounds); for (const side of [0, 1]) { let n = 0; for (const r of s.log) { n += r[side].did - r[side].lost; assert.equal(r[side].score, n); } assert.equal(n, s.score[side]); assert.equal(s.log.at(-1)[side].brave, s.pool[side]); } }
});

test('the map is there before the teams, and is the same one once they come', () => {
  const s = M.newMatch(null, rng(3)), had = JSON.stringify([s.area, s.solids, s.center, s.shape]); assert.equal(s.squads, null); M.join(s, [IDS.slice(0, 6), IDS.slice(3)]); assert.equal(JSON.stringify([s.area, s.solids, s.center, s.shape]), had); assert.equal(M.rested(s, 0).length, 6);
});

test('nobody attacks the other team, but a cheeky one mocks it', () => {
  let mocked = 0;
  for (let seed = 1; seed <= 40; seed++) whole(seed, ({ events }) => { for (const e of events) { if (e.type === 'taunt') { assert.equal(kindOf(e.key.slice(1)), 'cheeky'); assert.equal(+e.target[0], 1 - e.side); mocked++; } } });
  assert.ok(mocked > 10);
});

test('three of six, one by one, who starts changes, and nobody plays three rounds in a row', () => {
  for (let seed = 1; seed <= 20; seed++) { const played = []; whole(seed, ({ s, sides, before }) => { assert.deepEqual(M.turns({ ...s, round: before.round }).slice(0, 2), before.round % 2 ? [0, 1] : [1, 0]); played.push(sides.map(l => l.map(u => u.id))); const n = played.length; if (n > TUNE.stay) for (const side of [0, 1]) for (const id of played[n - 1][side]) assert.ok(!played.slice(n - 1 - TUNE.stay, n - 1).every(r => r[side].includes(id))); }); assert.equal(played.length, MATCH.rounds); }
});

test('bravery counts once, never goes down, and whoever has more in all wins', () => {
  for (let seed = 1; seed <= 30; seed++) { const s = whole(seed), [a, b] = M.totals(s); assert.equal(a, s.score[0] + s.pool[0]); for (const side of [0, 1]) s.log.forEach((r, i) => assert.ok(r[side].brave >= (i ? s.log[i - 1][side].brave : 0))); assert.equal(s.over, a > b ? 'won' : a < b ? 'lost' : 'tied'); }
});

test('the rival only does what it can, and the same chance gives the same match', () => {
  const all = [1, 1, 2].map(seed => { const { rand, s } = start(seed, { think: 2 }); while (!s.over) { const sides = [[], []]; for (const side of M.turns(s)) { const one = chooseSpot(s, sides, side, rand); assert.ok(M.canStand(s, sides, one.pos)); assert.ok(M.rested(s, side).includes(one.id)); sides[side].push(one); } const before = JSON.stringify([s.score, s.pool, s.food, s.solids]), does = [0, 1].map(side => chooseTool(s, sides, side, rand)), now = M.halfway(s, sides); assert.equal(JSON.stringify([s.score, s.pool, s.food, s.solids]), before, 'thinking changes nothing'); for (const a of does) if (a.type === 'haul') assert.ok(M.lands(now, a.target).includes(a.to)); M.playMatch(s, sides, does, rand); } return JSON.stringify([s.score, s.pool]); });
  assert.equal(all[0], all[1]); assert.notEqual(all[0], all[2]);
});

test('what is performed ends where the rules say', async () => {
  const warned = [], { warn } = console; console.warn = (...a) => warned.push(a.join(' '));
  try {
    for (let seed = 1; seed <= 4; seed++) {
      const settings = createSettings(null), clock = new Clock(), world = createWorld({ clock, settings, sound: { play() {}, hush() {} }, area: 'arena', versus: true }), shot = createShot(world), { rand, s } = start(seed), took = [0, 0], duel = createDuel(world, shot, { lost: (side, n) => { took[side] -= n; } }); let had = [...s.pool];
      world.use(s.area); await run(world, clock, duel.bring(s.center));
      while (!s.over) {
        const sides = placed(s, rand), does = [0, 1].map(() => anything(s, sides, rand));
        for (const a of [...world.side(0), ...world.side(1)]) world.remove(a.key);
        sides.forEach((l, side) => l.forEach(({ id, pos }) => { const a = world.add({ key: side + id, kind: kindOf(id), side, hex: pos }); a.reveal(id); a.worked = s.worked[side + id] || 0; a.raging = !!s.raging[side + id]; a.food = s.food[side + id] || 0; }));
        for (const e of M.playMatch(s, sides, does, rand)) {
          if (e.type === 'feast') await run(world, clock, duel.feast(e)); else if (e.type === 'ships') await run(world, clock, duel.ships(e)); else if (e.type === 'shot') await run(world, clock, duel.shoot(e, e.shots.map(() => 'none'))); else if (e.type === 'jump') { settle(world); await run(world, clock, duel.jump(e)); }
          else { await run(world, clock, playback(world, { beat() {}, bravery() {}, might() {}, judge() {}, tell() {}, broke() {} }, [e], { pool: had, breaks: [0, 0, 0], keeps: true }, { more: true })); if (e.target === TARGET) took[e.side] += e.dmg || 0; }
          had = [...e.pool];
        }
        assert.deepEqual(took, s.score); assert.deepEqual(world.props.all.filter(p => p.kind !== 'burrow').map(p => p.hex).sort(), [...s.solids].sort()); assert.equal(world.get(TARGET).hex, s.center);
        for (const a of [...world.side(0), ...world.side(1)]) assert.equal(a.food, s.food[a.key] || 0);
      }
    }
  } finally { console.warn = warn; }
  assert.deepEqual(warned, []);
});
