// Each animal has its default values, and in a fight each kind of the herd can be a little above or below them. That is found out, never told.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newFight, playRound, opening, deals, differences, told, beyond, unread, gives, aims, whole, usable, KINDS, STATS, TUNE } from '../src/rules/index.js';
import { text, use, language, LANGUAGES } from '../src/text/index.js';
import { rng, randomChoice, randomTurn, HERDS, SQUADS, ENOUGH } from './helpers.js';

const often = (n, what, least = 40) => assert.ok(n >= least, `${what} was only seen ${n} times, so this test proves little`);
const kindIn = (s, key) => s.wild.find(w => w.key === key).kind;
// every round of many fights where the herd differs
const ROUNDS = [], rand = rng(77);
for (let i = 0; i < 750; i++) {
  const herd = HERDS[(i * 7) % HERDS.length], all = deals(herd), s = newFight(herd, SQUADS[(i * 5) % SQUADS.length], { limit: ENOUGH, shifts: all[Math.floor(rand() * all.length)] });
  while (!s.over) { const mine = randomChoice(s, rand), turn = randomTurn(s, mine, rand), before = structuredClone(s), events = playRound(s, mine, turn); ROUNDS.push({ before, mine, turn, events, after: structuredClone(s) }); }
}

test('every animal has its default values', () => {
  assert.deepEqual(Object.keys(STATS).sort(), Object.keys(KINDS).sort());
  for (const k in STATS) for (const [name, n] of Object.entries(STATS[k])) assert.ok(n > 0 || name === 'wins' && n === 0, k);
});

test('the kinds of a herd differ in every way that adds up, all that attack hit harder, and one with no values of its own never differs', () => {
  const extra = k => (gives(k) ? 0 : TUNE.harder);
  for (const herd of HERDS) {
    const all = deals(herd), kinds = [...new Set(herd)].filter(k => Object.keys(STATS[k]).length);
    assert.equal(new Set(all.map(w => JSON.stringify(w))).size, all.length); assert.ok(all.length);
    for (const w of all) { assert.deepEqual(Object.keys(w), kinds); assert.ok(kinds.every(k => differences().includes(w[k] - extra(k)))); assert.equal(kinds.reduce((a, k) => a + w[k] - extra(k), 0), 0); }
    // two different ones are enough to have something to find out
    if (kinds.length > 1) for (const k of kinds) assert.deepEqual(new Set(all.map(w => w[k] - extra(k))), new Set(differences()), `a ${k} one is always the same in ${herd}`);
  }
  const { vary } = TUNE; try { TUNE.vary = 0; assert.deepEqual(deals(HERDS[1]), [{}]); } finally { TUNE.vary = vary; }
});

test('one that differs takes or gives just that much more or less, a little or a lot, and nobody else does anything else first', () => {
  const seen = {}; let hits = 0, calls = 0, turn = 0;
  for (const { before, mine } of ROUNDS) for (const kind in before.shifts) {
    const plain = structuredClone(before), other = structuredClone(before); plain.used = {}; other.used = {}; plain.shifts = {}; other.shifts = { [kind]: [1, 'bite' in STATS[kind] ? 2 : -1, 12][turn++ % 3] };      // a bite of 1 can't be any less
    const n = other.shifts[kind], quiet = l => l.map(({ shows, more, worked, ...e }) => e), a = quiet(playRound(plain, mine)), b = quiet(playRound(other, mine)), i = b.findIndex((e, k) => JSON.stringify(e) !== JSON.stringify(a[k]));
    if (i < 0) continue;
    const e = b[i], was = a[i]; assert.ok(e.side === 1 && kindIn(before, e.key) === kind, `${kind} differs, and a ${e.key} did something else`); assert.notEqual(e.type, 'counter');
    // knowing what it takes, it chose something else. A finisher takes more the more they are missing
    if (was.type !== e.type || was.target !== e.target || e.type === 'dive' && was.broke !== e.broke) continue;
    if (e.dmg && was.dmg) { hits++; seen[kind] = true; const all = x => x.whole ?? x.dmg; assert.equal(all(e) - all(was), n); }      // of a dive that is slipped only half lands
    if (e.type === 'bellow') { calls++; seen[kind] = true; assert.ok(gives(kind) && (e.heal - was.heal) * n > 0 && Math.abs(e.heal - was.heal) <= Math.abs(n)); if (!e.heard.length) assert.equal(e.heal, 0); }
  }
  often(hits, 'a hit that differs'); often(calls, 'a rally that differs');
  for (const k in STATS) if (Object.keys(STATS[k]).length) assert.ok(seen[k], `a ${k} one that differs was never seen`);
});

test('investigating a certain one just shows how it differs, with nothing to guess or to win, and that is true for all of its kind', () => {
  let found = 0, none = 0;
  for (const { before, mine, events, after } of ROUNDS) {
    for (const e of events.filter(x => x.type === 'scan')) {
      const kind = kindIn(before, e.target);
      if (e.shift === undefined) continue;
      assert.ok(before.known[e.target] || events.slice(0, events.indexOf(e)).some(x => x.shows?.key === e.target), 'nobody knew what it was'); assert.ok(!before.read[kind]);
      assert.equal(e.kind, kind); assert.equal(e.shift, beyond(before, kind)); found++;
      assert.deepEqual([e.as, e.right, e.gain], [undefined, undefined, undefined]); assert.deepEqual(e.pool, events[events.indexOf(e) - 1].pool);
      for (const w of after.wild) if (w.kind === kind && after.known[w.key]) assert.equal(told(after, w.key), e.shift);
    }
    const { s } = opening(before, mine); if (!s.now) continue;
    const all = aims(s, { type: 'scan' }).map(a => a.act);
    assert.deepEqual(all.map(a => a.target).sort(), s.wild.filter(w => !s.known[w.key] || w.kind in s.shifts && !s.read[w.kind]).map(w => w.key).sort());
    // one step for a certain one, and two for the others, who have to be named first
    for (const act of all) assert.equal(whole(act), !!s.known[act.target]);
    for (const w of s.wild) { s.known[w.key] = true; s.read[w.kind] = true; }
    assert.ok(!usable(s, 'scan')); none++;
  }
  often(found, 'finding out how one differs'); often(none, 'nothing left to investigate');
});

test('being broken teaches one thing: about whoever did it if there is any left, and what somebody is comes before how it differs', () => {
  let what = 0, how = 0, own = 0;
  for (const { before, events, after } of ROUNDS) {
    const s = structuredClone(before); let fell = s.breaks[0];
    for (const e of events) {
      if (e.type === 'scan') { if (e.shift === undefined) s.known[e.target] = true; else s.read[e.kind] = true; }
      const broke = e.breaks[0] > fell; fell = e.breaks[0];
      const blank = w => !s.known[w.key], open = w => unread(s, w.key), left = s.wild.filter(w => blank(w) || open(w));
      assert.equal(!!e.shows, broke && fell < TUNE.breaks[0] && e.breaks[1] < TUNE.breaks[1] && left.length > 0);
      if (!e.shows) continue;
      const { key, kind, shift } = e.shows, me = left.find(w => w.key === e.key); assert.equal(kind, kindIn(s, key));
      if (me) { own++; assert.equal(key, me.key); }
      if (blank({ key })) { what++; assert.equal(shift, undefined); s.known[key] = true; }
      else { how++; assert.ok(me || !left.some(blank), 'somebody was still unknown'); assert.equal(shift, beyond(s, kind)); s.read[kind] = true; }
    }
    assert.deepEqual([after.known, after.read], [s.known, s.read]);
  }
  often(what, 'learning what one is'); often(how, 'learning how one differs'); often(own, 'learning about whoever did it');
});

test('nothing says how one differs until it is found out, and it can be said in every language', () => {
  let shown = 0;
  for (const { before, events, after } of ROUNDS) {
    for (const e of events) for (const [f, v] of Object.entries(e)) if (f === 'shift' || !Array.isArray(v) && v?.shift !== undefined) assert.ok(e.type === 'scan' || f === 'shows', `a ${e.type} says it`);
    for (const s of [before, after]) for (const w of s.wild) { const n = told(s, w.key); assert.equal(n, s.known[w.key] && s.read[w.kind] ? beyond(s, w.kind) : null); shown += n !== null; }
  }
  often(shown, 'one the player knows all about');
  const was = language();
  for (const l of Object.keys(LANGUAGES)) { use(l); const all = [...differences(), TUNE.vary + TUNE.harder, 12]; for (const k in STATS) assert.equal(new Set(all.map(n => text.DIFFERS(k, n))).size, all.length); for (const { events } of ROUNDS.slice(0, 1200)) for (const e of events) if (e.type === 'scan' || e.shows) { const t = text.sentence(e, true); assert.ok(t && !/undefined|null|NaN/.test(t), t); } }
  use(was);
});
