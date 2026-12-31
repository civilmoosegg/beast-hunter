// Plays thousands of random rounds, with every kind of beast on both sides, and checks that no event breaks a rule.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNE, STATS, KINDS, ROSTER, charges, AREAS, LEVELS, canCome, fairHerd, kindOf, mapOf, groundOf, newFight, playRound, strolls, canPlace, threatened, resting, roundsLeft, mayBe, opening, aims, says, whole, acts, usable, TOOLS } from '../src/rules/index.js';
import { rng, randomChoice, randomNames, randomTurn, follow, HERDS, SQUADS, ENOUGH } from './helpers.js';

const map = mapOf('plains'), at = (c, r) => r * map.cols + c;
const LINE = new Set(['charge', 'dive', 'drop']), PLACE = new Set(['strike', 'nip', 'peck', 'counter']);

// Every round of many fights: the events, what each beast is, and the state before.
const ROUNDS = [];
{
  const rand = rng(11);
  for (let i = 0; i < 2200; i++) {
    const s = newFight(HERDS[i % HERDS.length], SQUADS[(i * 7) % SQUADS.length], { limit: ENOUGH });
    while (!s.over) {
      s.names = randomNames(s, rand);
      const mine = randomChoice(s, rand), turn = randomTurn(s, mine, rand), before = structuredClone(s), events = playRound(s, mine, turn);
      const kind = Object.fromEntries([...s.wild.map(w => [w.key, w.kind]), ...mine.map(m => [m.id, kindOf(m.id)])]);
      ROUNDS.push({ before, mine, turn, events, after: structuredClone(s), kind });
    }
  }
}
const each = f => { let n = 0; for (const r of ROUNDS) r.events.forEach((e, i) => { if (f(e, r, i)) n++; }); return n; };
// what the player takes a wild one for when something happens. Finding out what it is, in person or by being broken, changes it at that moment
const takes = (r, e, key) => {
  const i = r.events.indexOf(e), sure = r.before.known[key] || r.events.slice(0, i).some(x => x.type === 'scan' && x.target === key || x.shows?.key === key);
  return KINDS[sure ? r.kind[key] : (e.beat >= TUNE.pause && r.turn.names || r.before.names)[key]];
};
const often = (n, what) => assert.ok(n > 40, `${what} was only seen ${n} times, so this test proves little`);

test('the same choices always give the same round', () => {
  for (const r of ROUNDS.slice(0, 600)) assert.deepEqual(playRound(structuredClone(r.before), r.mine, r.turn), r.events);
});

test('every beast does exactly one thing in a beat, except snatching at whoever is hurt, hitting back, and a second bite', () => {
  for (const { events } of ROUNDS) {
    const seen = new Set();
    for (const e of events) if (e.key && !e.again && !['peck', 'counter'].includes(e.type)) { const k = e.beat + e.key; assert.ok(!seen.has(k)); seen.add(k); }
  }
});

test('evasion slips attacks in a line, and never attacks in place', () => {
  often(each((e, r) => {
    for (const x of e.slips || []) { assert.ok(LINE.has(e.type), `${e.type} was slipped`); assert.ok(KINDS[r.kind[x.key]].evades); }
    return e.slips?.length;
  }), 'a slip');
  each((e, r) => { if (PLACE.has(e.type)) assert.ok(e.dmg > 0 || e.immune || e.guard === 'held', `${e.type} did nothing`); });
  // once a round, and a cheeky one only after its taunt
  for (const { events, kind } of ROUNDS) {
    const spent = new Set(), mocked = new Set();
    for (const e of events) { if (e.type === 'taunt') mocked.add(e.key); for (const x of e.slips || []) { assert.ok(!spent.has(x.key), 'it slipped twice'); spent.add(x.key); assert.ok(kind[x.key] !== 'cheeky' || mocked.has(x.key), 'it slipped before mocking anybody'); } }
  }
});

test('a brace stops two attacks in place in a round unless one in a line breaks it first, and is no help against a bite from below', () => {
  let held = 0, broken = 0, under = 0, after = 0, worn = 0; assert.equal(TUNE.holds, 2);
  for (const r of ROUNDS) {
    const { events, kind } = r, open = new Set(), stops = {};
    follow(r, (e, { i, dazed }) => {
      if (!(LINE.has(e.type) || PLACE.has(e.type)) || !e.target || !KINDS[kind[e.target]].braces || (e.slips?.length && !e.dmg && !e.immune) || dazed.has(e.target)) return;      // a dazed one has its own test
      if (open.has(e.target)) { after += PLACE.has(e.type); assert.equal(e.guard, undefined); assert.ok(e.dmg > 0 || e.immune); return; }
      if (e.out !== undefined || e.again) { under++; assert.equal(e.guard, undefined); assert.ok(e.dmg > 0 || e.immune); return; }      // and the brace is still there for the next one
      if (PLACE.has(e.type)) {
        held++;
        const n = stops[e.target] = (stops[e.target] || 0) + 1;
        assert.deepEqual([e.guard, e.dmg, !!e.spent], ['held', 0, n === TUNE.holds]); if (e.spent) { worn++; open.add(e.target); }
        const next = events.slice(i + 1).find(x => x.key === e.key && !['peck', 'enrage'].includes(x.type));
        if (next && !KINDS[kind[e.key]].steady) assert.equal(next.type, 'dazed', 'the attacker should lose its next beat');
      } else { broken++; assert.equal(e.guard, 'broken'); open.add(e.target); }
    });
  }
  often(held, 'a stopped attack'); often(broken, 'a broken brace'); often(worn, 'a brace that was worn out'); often(under, 'a bite from below'); often(after, 'an attack in place once the brace is open');
});

test('whoever is dazed or tazed slips nothing and has no brace', () => {
  const seen = { dodge: 0, brace: 0, tazed: 0, back: 0 };
  for (const r of ROUNDS) {
    const spent = new Set(), over = new Set(), ready = new Set(Object.keys(r.kind).filter(k => KINDS[r.kind[k]].evades === true));
    follow(r, (e, { dazed, out }) => {
      for (const x of e.slips || []) { assert.ok(!dazed.has(x.key), `a dazed ${r.kind[x.key]} slipped a ${e.type}`); ready.delete(x.key); seen.back += over.has(x.key); }
      if (e.type === 'dazed') over.add(e.key);
      if (e.type === 'taunt') ready.add(e.key);
      if (r.kind[e.key] === 'nimble' && e.out !== undefined) ready.delete(e.key);
      const t = e.target; if (!(LINE.has(e.type) || PLACE.has(e.type)) || !t) return;
      if (dazed.has(t)) {
        assert.equal(e.guard, undefined, `a dazed ${r.kind[t]} braced`); assert.ok(e.dmg > 0 || e.immune);
        if (LINE.has(e.type) && ready.has(t)) seen.dodge++;
        if (KINDS[r.kind[t]].braces && !spent.has(t)) seen.brace++;
        if (out.has(t)) seen.tazed++;
      }
      if (e.guard === 'broken' || e.spent) spent.add(t);
    });
  }
  often(seen.dodge, 'a dazed one that would have dodged'); often(seen.brace, 'one that would have braced'); often(seen.tazed, 'a hit on a tazed one'); assert.ok(seen.back > 0, 'nobody dodged again after getting over it');
});

test('a charge needs a run-up', () => {
  often(each((e, r) => {
    if (e.type !== 'charge') return false;
    if (e.end === 'hit') assert.ok(e.path.length >= 1, 'it charged a neighbor');
    return e.end === 'hit';
  }), 'a charge that lands');
  for (const { before } of ROUNDS.slice(0, 300)) for (const p of threatened(before)) assert.ok(before.wild.some(w => map.dist(w.pos, p) >= TUNE.runup));
});

test('a finisher dives once a round, harder the more bravery the other side is missing, to break it or else on the last beat', () => {
  let missed = 0, grazed = 0, fooled = 0, early = 0; const took = new Set();
  often(each((e, r, i) => {
    if (e.type !== 'dive') return false;
    assert.ok(!r.events.slice(0, i).some(x => x.type === 'dive' && x.key === e.key), 'it dove twice');
    early += e.beat + 1 < TUNE.hunt;
    const base = (e.whole ?? e.dmg) - e.might[e.side] - (e.side ? LEVELS.regular.wild : 0) - (KINDS[r.kind[e.target]].frail ? TUNE.frail : 0) - (e.guard ? TUNE.shatter : 0);
    // what it shows is where its number comes from
    const { dive, graze } = STATS.finisher, foe = 1 - e.side, had = i ? r.events[i - 1] : r.before, left = had.safe[foe] || had.pool[foe],/* a protected side counts as what it is getting back */ more = Math.min(dive - graze, Math.floor((TUNE.max[foe] - left) / TUNE.grows));
    assert.deepEqual([e.sum.full, e.sum.left, e.sum.base, e.sum.more], [TUNE.max[foe], left, graze, more]);
    if (!e.immune || e.slips) assert.equal(base, graze + more);
    // whoever slips it still takes half, and half is won
    assert.equal(e.gain, e.slips ? Math.ceil(e.sum.won / 2) : e.sum.won);
    if (e.slips) { missed++; assert.equal(e.dmg, e.immune ? 0 : Math.ceil(e.whole / 2)); assert.equal(e.guard, undefined); return true; }
    if (e.immune) return true;
    took.add(base);
    if (!e.broke && e.beat < TUNE.beats - 1) { fooled++; assert.ok(!e.side && takes(r, e, e.target)?.braces && !e.guard, 'it broke nothing, it was not the last beat, and nobody had told it wrong'); }
    else if (!e.broke) grazed++;
    return true;
  }), 'a dive');
  often(missed, 'a dodged dive'); often(early, 'a dive before the third beat'); often(grazed, 'a dive that broke nothing'); assert.ok(fooled > 0, 'a wrong name never misled it'); assert.deepEqual([...took].sort(), [3, 4, 5, 6, 7, 8]);
  // it never lets a round end without diving, as long as there is somebody to dive at and room to land
  for (const r of ROUNDS) follow(r, (e, { pos, air, side, map }) => {
    if (r.kind[e.key] !== 'finisher' || e.type !== 'fly' || e.beat < TUNE.beats - 1) return;
    const taken = new Set(Object.keys(r.kind).filter(k => k !== e.key).map(k => pos[k])),/* not even under somebody in the air */ room = p => p >= 0 && !map.solid(p) && !taken.has(p);
    const foes = Object.keys(r.kind).filter(k => side(k) !== side(e.key) && !air.has(k) && map.next[pos[k]].some(room));
    assert.equal(foes.length, 0, 'it circled on the last beat');
  });
  // the number a player can learn: your dive breaks an open herd at 8 bravery or less
  const breaks = pool => { const s = newFight(['restless', 'restless'], ['v', 's', 'r', 'd']); s.pool[1] = pool; return playRound(s, [{ id: 'v', pos: at(0, 0) }, { id: 's', pos: at(0, 6) }]).some(e => e.type === 'dive' && e.beat === 0); };      // and on the first beat
  assert.deepEqual([7, 8, 9, 10].map(breaks), [true, true, false, false]);
});

test('a finisher that lands its dive gets away from whoever is close, and one that was dodged stays where it fell', () => {
  let away = 0, stuck = 0, left = 0;
  for (const r of ROUNDS) { const dove = {}; follow(r, (e, { pos, air, side, map }) => {
    if (e.type === 'dive') { dove[e.key] = e.slips ? 'dodged' : 'landed'; return; }
    if (r.kind[e.key] !== 'finisher' || !dove[e.key]) return;
    const near = p => Math.min(...Object.keys(r.kind).filter(k => side(k) !== side(e.key)).map(k => map.dist(p, pos[k])));
    if (e.type === 'back') { away++; assert.equal(dove[e.key], 'landed'); assert.ok(near(e.path.at(-1)) > near(pos[e.key]), 'it ran, and not away from them'); }
    if (e.type === 'grounded') dove[e.key] === 'dodged' ? left++ : stuck++;
    assert.ok(e.type !== 'fly', 'it took off again');
  }); }
  often(away, 'a finisher that gets away'); often(left, 'a dodged one that stays'); assert.ok(stuck < away / 4, `${stuck} times it had nowhere to go, and ${away} it did`);
});

test('a nimble prairie dog bites in the same beat as it dashes, in a straight line and not too far', () => {
  let dashes = 0, near = 0, held = 0;
  for (const r of ROUNDS) follow(r, (e, { pos, air, side, span }) => {
    if (e.out !== undefined || e.again) return;
    if (r.kind[e.key] !== 'nimble') return;
    assert.ok(['walk', 'nip', 'charge', 'dazed', 'wait'].includes(e.type), `a nimble prairie dog did ${e.type}`);
    if (e.type === 'walk') { const all = Object.keys(r.kind).filter(k => side(k) !== side(e.key) && !air.has(k)), soft = side(e.key) ? all : all.filter(k => !takes(r, e, k)?.braces), foes = soft.length ? soft : []; assert.ok(foes.every(f => map.dist(pos[e.key], pos[f]) > 1), 'it ran past somebody it could bite'); }
    if (e.type !== 'nip') return;
    if (!e.path) { near++; assert.equal(map.dist(pos[e.key], pos[e.target]), 1); return; }
    dashes++; held += e.guard === 'held';
    const l = map.line(e.from, pos[e.target]);
    assert.ok(l && l.path.length <= TUNE.dash + span(e.key) && l.path.length >= TUNE.runup, 'not a dash');
    assert.deepEqual(e.path, l.path.slice(0, -1));
  });
  often(dashes, 'a dash'); often(near, 'a bite without one'); often(held, 'a dash into a brace');
});

test('once a round, a nimble prairie dog comes up beside whoever you take for one that never attacks, or else the closest, instead of dodging', () => {
  let up = 0, past = 0, dodged = 0;
  for (const r of ROUNDS) {
    const used = new Set();
    follow(r, (e, { pos, air, side, map }) => {
      const mine = r.kind[e.key] === 'nimble', beside = (b, f) => map.dist(b, pos[f]) === 1, far = f => map.dist(pos[e.key], pos[f]), free = b => !map.solid(b) && !Object.values(pos).includes(b);
      const foes = mine ? Object.keys(r.kind).filter(k => side(k) !== side(e.key) && !air.has(k) && map.burrows.some(b => free(b) && beside(b, k))) : [], calm = foes.filter(f => !side(e.key) && takes(r, e, f)?.supports), list = calm.length ? calm : foes;
      if (mine && e.out !== undefined) {
        up++; assert.ok(e.type === 'nip' && e.beat + 1 >= TUNE.dig && !used.has(e.key), 'too early, or twice'); used.add(e.key);
        assert.ok(map.burrows.includes(e.out) && free(e.out) && beside(e.out, e.target), 'that is not a way up beside it'); assert.ok(list.includes(e.target), 'somebody else was calmer'); assert.equal(far(e.target), Math.min(...list.map(far)));
        past += far(e.target) > Math.min(...foes.map(far));
      } else if (mine && !e.again && ['nip', 'walk'].includes(e.type) && e.beat + 1 >= TUNE.dig && !used.has(e.key)) assert.equal(foes.length, 0, 'it missed its chance');
      for (const x of e.slips || []) if (r.kind[x.key] === 'nimble') { dodged++; assert.ok(!used.has(x.key), 'it dodged and bit from below'); used.add(x.key); }
    });
  }
  often(up, 'a bite from below'); assert.ok(past > 10, `it only went past somebody closer ${past} times`); often(dodged, 'a dodge');
});

test('two bites are two hits: both are as hard, both win bravery, and a brace stops them at the first', () => {
  let pairs = 0, harder = 0, held = 0, joined = 0;
  for (const { events, kind, before } of ROUNDS) events.forEach((e, i) => {
    if (e.type !== 'nip' || e.again || kind[e.key] === 'cheeky' && !e.more) return;      // a cheeky one bites only once whoever it hasn't mocked
    const next = events.slice(i + 1).find(x => x.type !== 'peck'), over = x => x.breaks.some((n, k) => n >= TUNE.breaks[k]);
    if (e.guard === 'held') { held++; assert.ok(!e.more && !next?.again, 'it bit again'); return; }
    if (over(e) || events.slice(i + 1, next && events.indexOf(next)).some(over)) return;      // it ended right there
    assert.ok(e.more && next.again && next.key === e.key && next.target === e.target, 'the second bite is missing'); pairs++;
    if (e.breaks.join() === next.breaks.join() && !e.broke) assert.equal(next.dmg, e.dmg);      // a break makes the herd hit harder from that moment
    harder += next.worked === 0 && e.dmg > STATS.territorial.bite + (KINDS[kind[e.target]].frail ? TUNE.frail : 0) && e.side === 0;
    joined += events[i + 1].type === 'peck' && events[events.indexOf(next) + 1]?.type === 'peck';
  });
  often(pairs, 'a pair of bites'); often(harder, 'a harder pair'); often(held, 'one stopped by a brace'); often(joined, 'a snatch after each bite');
});

test('a scavenger adds a hit whenever something near it is hurt, takes less each time, and keeps it', () => {
  let pecks = 0, moves = 0, away = 0, stopped = 0, faded = 0;
  for (const r of ROUNDS) {
    const { events, kind } = r, birds = Object.keys(kind).filter(k => kind[k] === 'scavenger'), dazed = new Set(), took = {};
    let bled = null, due = null;
    follow(r, (e, { pos, side, i, out }) => {
      if (due === null && bled) {                       // whoever was just hurt has been moved by now
        due = birds.filter(b => side(b) !== side(bled) && !dazed.has(b) && !out.has(b) && map.dist(pos[b], pos[bled]) <= TUNE.scraps);
        if (!due.length) away += birds.some(b => side(b) !== side(bled));
      }
      if (e.type === 'peck') {
        pecks++;
        assert.equal(e.target, bled, 'it pecked someone who was not just hurt');
        assert.equal(due.shift(), e.key, 'out of turn');
        if (!e.immune) assert.equal(e.gain ?? 0, e.dmg && took[e.key] >= STATS.scavenger.takes ? 0 : e.dmg);      // only the first ones of a round
        else took[e.key] = (took[e.key] || 0) + 1;
        if (e.dmg) { const n = took[e.key] = (took[e.key] || 0) + 1; if (!side(e.key)) { assert.equal(e.dmg, Math.max(1, STATS.scavenger.peck - TUNE.fades * (n - 1)) + (KINDS[kind[e.target]].frail ? TUNE.frail : 0)); faded += n > 2; } }      // the wild ones differ in each fight
        if (e.guard) { stopped++; dazed.add(e.key); }      // whoever was bitten from below still has its brace
        return;
      }
      assert.ok(!due?.length, 'it missed its chance');
      if (kind[e.key] === 'scavenger') { assert.ok(['fly', 'wait'].includes(e.type) || (e.type === 'dazed' && dazed.delete(e.key)), `a scavenger did ${e.type}`); if (e.type === 'fly') moves++; }
      bled = e.self ? e.key : e.dmg ? e.target : null; due = null;
      if (e.breaks.some((n, k) => n >= TUNE.breaks[k])) bled = null;
    });
  }
  often(pecks, 'a peck'); often(moves, 'a hovering scavenger'); often(away, 'a scavenger that was too far'); often(stopped, 'a peck stopped by a brace'); often(faded, 'a third snatch in a round');
});

test('a restless bison hits back once a round at whoever hurts it from beside it, and nobody else does', () => {
  let back = 0, far = 0, twice = 0;
  for (const r of ROUNDS) {
    const { events, kind } = r, used = new Set(), daze = new Set(); let owed = null;
    follow(r, (e, { pos, air, side, out }) => {
      if (owed && e.type !== 'peck') {
        const { key, by } = owed, can = kind[key] === 'restless' && side(key) !== side(by) && !used.has(key) && !out.has(key) && !daze.has(key), near = !air.has(by) && map.dist(pos[key], pos[by]) === 1;
        if (e.type === 'counter') { back++; assert.ok(can && near && e.key === key && e.target === by, 'it hit back at the wrong one, or twice'); used.add(key); }
        else { assert.ok(!(can && near), 'it let it go'); far += can && !near; twice += near && used.has(key); }
        owed = null;
      } else assert.notEqual(e.type, 'counter', 'nobody had hurt it');
      if (e.type === 'dazed') daze.delete(e.key); if (e.guard === 'held' || e.end === 'crash') daze.add(e.key);
      if (e.dmg && !e.more && !['peck', 'counter', 'drop'].includes(e.type) && !e.breaks.some((n, i) => n >= TUNE.breaks[i])) owed = { key: e.target, by: e.key };
    });
  }
  often(back, 'a hit back'); often(far, 'one that was out of reach'); often(twice, 'a second one that got away with it');
});

test('a territorial prairie dog bites whoever stands next to a burrow, and works itself up otherwise', () => {
  let bites = 0, tunnels = 0, alone = 0, saved = 0;
  for (const r of ROUNDS) {
    const { kind, before } = r, worked = { ...before.worked };
    follow(r, (e, { pos, air, side, map }) => {
      if (kind[e.key] !== 'territorial' || e.again) return;
      const next = p => Object.keys(kind).some(f => side(f) !== side(e.key) && !air.has(f) && map.dist(p, pos[f]) === 1);
      assert.ok(['nip', 'chatter', 'walk', 'charge', 'dazed', 'wait'].includes(e.type), `a territorial prairie dog did ${e.type}`);
      if (e.type === 'chatter') {
        alone++; worked[e.key] = Math.min(TUNE.worked, (worked[e.key] || 0) + 1);
        assert.ok(map.burrows.includes(pos[e.key]) && !next(pos[e.key]));
        for (const b of map.burrows) if (!map.solid(b) && !Object.values(pos).includes(b)) assert.ok(!next(b), 'it let someone stand next to a burrow');
      }
      if (e.type === 'nip') {
        bites++;
        if (e.out !== undefined) { tunnels++; assert.equal(e.from, pos[e.key]); assert.ok(map.burrows.includes(e.from) && map.burrows.includes(e.out)); }
        assert.equal(map.dist(e.out ?? pos[e.key], pos[e.target]), 1);
        if (e.dmg && worked[e.key]) { saved++; assert.ok(e.dmg >= STATS.territorial.bite + worked[e.key]); }
        worked[e.key] = 0;
      }
    });
  }
  often(bites, 'a bite'); often(tunnels, 'a bite from another burrow'); often(alone, 'a quiet beat'); often(saved, 'a stronger bite');
});

test('once a round a cheeky prairie dog provokes somebody into running into something, and then it bites that one, or anybody else only once', () => {
  let aimed = 0, wrecked = 0, wasted = 0, tunnels = 0, twice = 0, once = 0, early = 0; const who = {};
  for (const r of ROUNDS) {
    const { events, kind } = r, fooled = new Set(), mocked = new Map();
    follow(r, (e, { pos, air, i, span }) => {
      if (kind[e.key] !== 'cheeky' || e.again) return;
      assert.ok(['taunt', 'tunnel', 'walk', 'wait', 'nip', 'charge', 'dazed'].includes(e.type), `a cheeky prairie dog did ${e.type}`);
      if (e.type === 'nip') {
        const its = mocked.get(e.key), to = e.path?.at(-1) ?? pos[e.key]; assert.equal(map.dist(to, pos[e.target]), 1); assert.ok((e.path?.length ?? 0) <= Math.max(1, 2 + span(e.key)), 'it ran too far');
        if (e.target === its) { twice += !!e.more; assert.ok(e.more || !e.dmg || events.slice(i).some(x => x.breaks.some((n, k) => n >= TUNE.breaks[k])), 'it bit whoever it mocked only once'); }
        else { once++; early += its === undefined; assert.ok(!e.more, 'it bit somebody else twice'); assert.ok(!its || air.has(its) || map.dist(pos[e.key], pos[its]) > 1, 'it left whoever it mocked'); }
      }
      if (e.type === 'tunnel') { tunnels++; assert.ok(map.burrows.includes(e.out)); assert.equal(e.from, pos[e.key]); }
      if (e.type !== 'taunt') return;
      const K = KINDS[kind[e.target]], l = map.line(pos[e.target], e.path.at(-1) ?? pos[e.key]);
      assert.ok(e.path.length <= 2 + span(e.key) && e.beat < TUNE.beats - 1 && !air.has(e.target));
      assert.ok(!K.supports, `it provoked a ${kind[e.target]}, who never attacks`);
      assert.ok(l && l.path.length >= TUNE.runup && l.path.length <= (charges(r.before, e.target, kind[e.target]) ? TUNE.goad : TUNE.tease), 'too far to be heard, or not in a line');
      assert.ok(!fooled.has(e.target), 'it fell for it twice in a round'); fooled.add(e.target);
      assert.ok(!mocked.has(e.key), 'it mocked twice in a round'); mocked.set(e.key, e.target); const last = e.beat === TUNE.beats - 2;      // its last chance, which may be for nothing
      const answer = events.slice(i + 1).find(x => x.key === e.target && x.type !== 'dazed');
      if (!answer || events.slice(i + 1, events.indexOf(answer)).some(x => x.type === 'taze' && x.target === e.key)) return;      // a tazed one can't step aside
      who[kind[e.target]] = (who[kind[e.target]] || 0) + 1;
      const wreck = answer.end === 'crash' || answer.end === 'clash';
      if (last) wasted += !wreck; else { aimed++; wrecked += wreck; }
    });
  }
  for (const k of Object.keys(KINDS)) if (!KINDS[k].supports && !KINDS[k].flies) often(who[k] || 0, `a provoked ${k}`);
  often(tunnels, 'a tunnel'); often(wasted, 'a last chance that only wasted a beat'); often(twice, 'two bites on whoever it mocked'); often(once, 'a bite on somebody else'); often(early, 'a bite before mocking anybody');
  assert.ok(wrecked / aimed > 0.8, `only ${wrecked} of ${aimed} taunts ended in a wreck`);
});

test('whoever is provoked charges next, even if it never does by nature, unless it has a reason not to', () => {
  let charged = 0, calm = 0;
  for (const r of ROUNDS) {
    const { events, kind } = r, by = new Map();
    follow(r, (e, { pos, air, map }) => {
      const natural = kind[e.key] && charges(r.before, e.key, kind[e.key]);
      if (e.type === 'charge' && !natural) { charged++; assert.ok(by.has(e.key), `a ${kind[e.key]} charged without a reason`); }
      else if (by.has(e.key) && !['charge', 'dazed', 'enrage', 'counter'].includes(e.type)) {
        calm++;
        const l = map.line(pos[e.key], pos[by.get(e.key)]), first = l?.path[0];
        const blocked = l && (map.solid(first) || Object.keys(pos).some(k => pos[k] === first && !air.has(k)));
        assert.ok(!l || l.path.length < TUNE.runup || blocked, `a provoked ${kind[e.key]} chose to ${e.type}`);
      }
      if (!['dazed', 'counter'].includes(e.type)) by.delete(e.key);
      if (e.type === 'taunt') by.set(e.target, e.key);
    });
  }
  often(charged, 'a provoked charge'); often(calm, 'a beast that could not answer');
});

test('two of them are never in one place, not even when one is in the air', () => {
  let under = 0, aside = 0, over = 0;
  for (const r of ROUNDS) {
    let last; const apart = pos => { const all = Object.values(pos); assert.equal(new Set(all).size, all.length, `two in one place after ${JSON.stringify(last)}`); };
    follow(r, (e, { pos, air, map }) => {
      apart(pos); last = e;
      if (e.type === 'charge') under += e.path.slice(0, -1).some(p => Object.keys(pos).some(k => air.has(k) && pos[k] === p));
      for (const x of e.aside ?? []) { aside++; assert.ok(e.type === 'charge' && air.has(x.key) && pos[x.key] === x.from && [e.path.at(-1), e.push].includes(x.from) && map.dist(x.from, x.to) <= 2, 'it got out of the way for nothing'); }
      if (e.type === 'pull' && air.has(e.target)) over++;
    });
    apart(Object.fromEntries([...r.after.mine.map(m => [m.id, m.pos]), ...r.after.wild.map(w => [w.key, w.pos])]));
  }
  often(under, 'a charge under somebody in the air'); often(aside, 'a bird that gets out of the way'); often(over, 'pulling one that flies');
});

test('running into one of its own hurts its own side, and nobody wins bravery for it', () => {
  let n = 0;
  for (const r of ROUNDS) follow(r, (e, { side }) => {
    if (e.type !== 'charge' || e.end !== 'clash') return;
    n++; assert.equal(side(e.target), side(e.key)); assert.ok((e.dmg > 0 || e.immune) && e.gain === 0 && e.slips.length, 'only a beast that missed runs into its own');
  });
  often(n, 'a clash');
});

test('a thrower takes off beside a tree or a boulder, drops, and comes down beside one', () => {
  let drops = 0, twice = 0;
  for (const r of ROUNDS) {
    const { kind, events } = r, count = {}, loaded = new Set(), first = {};
    follow(r, (e, { pos, air, map }) => {
      if (kind[e.key] !== 'thrower') return;
      const beside = p => map.next[p].some(q => q >= 0 && map.solid(q));
      assert.ok(['walk', 'fly', 'rise', 'drop', 'land', 'charge', 'dazed', 'wait'].includes(e.type), `a thrower did ${e.type}`);
      if (e.type === 'rise') { assert.ok(beside(pos[e.key]) && !air.has(e.key)); loaded.add(e.key); first[e.key] ??= e.beat; }
      if (e.type === 'drop') { assert.ok(loaded.delete(e.key), 'it had nothing to drop'); assert.ok(map.dist(pos[e.key], pos[e.target]) <= TUNE.lob); drops++; count[e.key] = (count[e.key] || 0) + 1; }
      if (e.type === 'land') assert.ok(beside(e.path[0]));
    });
    for (const [k, n] of Object.entries(count)) {
      // twice only when it could take off on the very first beat
      assert.ok(n <= (first[k] === 0 ? 2 : 1), `${n} drops`); twice += n === 2;
    }
  }
  often(drops, 'a drop'); often(twice, 'a round with two drops');
  // everyone who doesn't fly starts the next round on the ground, in a place of its own
  for (const { after } of ROUNDS) if (!after.over) { const on = after.wild.filter(w => !KINDS[w.kind].flies).map(w => w.pos); assert.equal(new Set(on).size, on.length); assert.ok(on.every(p => !groundOf(after).solid(p))); }
});

test('a thrower prefers whoever you take for one that braces within its reach, and otherwise the closest', () => {
  let braced = 0, passed = 0;
  for (const r of ROUNDS) {
    const open = new Set();      // whose brace is already broken
    follow(r, (e, { pos, air, side, dazed }) => {
      if (e.type === 'drop' && r.kind[e.key] === 'thrower') {
        const far = k => map.dist(pos[e.key], pos[k]), near = Object.keys(pos).filter(k => side(k) !== side(e.key) && !air.has(k) && far(k) <= TUNE.lob), braces = side(e.key) ? [] : near.filter(k => takes(r, e, k)?.braces && !open.has(k) && !dazed.has(k));
        const list = braces.length ? braces : near;
        assert.ok(list.includes(e.target), 'it passed over a brace'); assert.equal(far(e.target), Math.min(...list.map(far)));
        braced += braces.length > 0; passed += far(e.target) > Math.min(...near.map(far));
      }
      if (e.guard === 'broken' || e.spent) open.add(e.target);
    });
  }
  often(braced, 'a throw at a brace'); often(passed, 'a throw past somebody closer');
});

test('a beast can stay two rounds in a row, and then rests for one', () => {
  const s = newFight(['restless', 'wary', 'dominant'], SQUADS[0]), team = SQUADS[0].slice(0, TUNE.field), play = () => { playRound(s, team.map((id, i) => ({ id, pos: at(0, i * 2) }))); s.over = null; };
  assert.deepEqual(SQUADS[0].map(id => roundsLeft(s, id)), SQUADS[0].map(() => TUNE.stay));
  play(); assert.equal(roundsLeft(s, team[0]), 1); assert.equal(roundsLeft(s, SQUADS[0].at(-1)), 2);
  play(); assert.ok(team.every(id => resting(s, id)));
  assert.ok(SQUADS[0].filter(id => !resting(s, id)).length >= TUNE.field, 'there is always a full team that is rested');
});

test('a wary bison only supports: it bellows until its brace breaks, and a bellow only gives bravery, for each of its own that hears it', () => {
  const heals = [0, 0, 0]; let full = 0, bitten = 0, worn = 0;
  for (const r of ROUNDS) {
    const { kind, before } = r, quiet = new Set(); let pool = before.pool;
    follow(r, (e, { pos, side, map }) => {
      if (kind[e.key] === 'wary') {
        assert.ok(['walk', 'back', 'watch', 'bellow', 'wait'].includes(e.type), `a wary bison did ${e.type}`);
        if (quiet.has(e.key)) assert.ok(['back', 'wait'].includes(e.type), 'it should stay quiet');
        if (e.type === 'bellow') { const near = Object.keys(pos).filter(k => k !== e.key && side(k) === e.side && map.dist(pos[k], pos[e.key]) <= TUNE.call); assert.ok(near.length); assert.deepEqual([...e.heard].sort(), near.sort()); assert.equal(e.heal, Math.min(STATS.wary.rally * e.heard.length + STATS.wary.own, TUNE.max[e.side] - pool[e.side])); assert.equal(e.pool[e.side], pool[e.side] + e.heal); assert.equal(e.pool[1 - e.side], pool[1 - e.side]); if (e.heal) heals[e.heard.length]++; else full++; }
      }
      if (e.guard === 'broken') quiet.add(e.target);      // one that is only worn out scares nobody
      pool = e.pool;
    });
  }
  often(heals[1], 'a bellow only one hears'); often(heals[2], 'a bellow both hear'); often(full, 'a bellow with nothing left to win');
  // on beat 1 it only gets ready, and after a bellow it rests, so it never does it more than twice
  let twice = 0;
  for (const { events, kind } of ROUNDS) for (const key of Object.keys(kind).filter(k => kind[k] === 'wary')) {
    const on = events.filter(e => e.key === key && e.type === 'bellow').map(e => e.beat); twice += on.length === 2;
    assert.ok(on.length <= 2 && on.every((b, i) => b > 0 && (!i || b - on[i - 1] >= 2)), on.join()); assert.ok(events.every(e => e.key !== key || !e.ready || !e.beat));
  }
  often(twice, 'two bellows in a round');
  // a prairie dog biting it doesn't silence it
  for (const { events } of ROUNDS) events.forEach((e, i) => {
    if (e.type !== 'nip' || e.guard !== 'held') return;
    const next = events.slice(i + 1).find(x => x.key === e.target), hit = events.slice(i + 1, events.indexOf(next)).some(x => x.target === e.target && x.guard === 'broken');
    if (!next || hit) return;
    if (next.type === 'bellow' || next.type === 'watch' && !next.ready) { bitten++; worn += !!e.spent; } else if (e.spent) assert.notEqual(next.type, 'back', 'it cowers');
  });
  often(bitten, 'it goes on after a stopped bite'); often(worn, 'and with its brace worn out');
});

test('what happens before the round stops is the same whatever the player does then', () => {
  let n = 0;
  for (const { before, mine, events } of ROUNDS.slice(0, 1500)) {
    const { events: first, s } = opening(before, mine);
    assert.deepEqual(first, events.filter(e => (s.now ? e.beat < TUNE.pause : true)));
    // the only ones that go on without stopping are those with nothing left to use
    if (!s.now && events.some(e => e.beat >= TUNE.pause)) assert.ok(s.wild.every(w => s.known[w.key]) && ['taze', 'pull', 'haul'].every(t => s.used[t]), 'it should have stopped');
    if (s.now) n++;
    if (s.now) assert.ok(before.wild.every(w => s.now.some(u => u.key === w.key)) && s.now.length === 2 * TUNE.field);
  }
  often(n, 'a round that stops');
});

test('investigating says for certain what a wild one is, and only being right wins bravery', () => {
  let right = 0, wrong = 0;
  for (const { before, mine, turn, events, after, kind } of ROUNDS) {
    const all = events.filter(e => e.type === 'scan');
    assert.equal(all.length, +(turn.act?.type === 'scan'));
    for (const e of all) {
      const i = events.indexOf(e), had = events[i - 1].pool[0];
      assert.equal(e.beat, TUNE.pause); assert.equal(events[i - 1].beat, TUNE.pause - 1); assert.ok(!before.known[e.target]); assert.equal(e.as, turn.act.as);
      assert.equal(e.kind, kind[e.target]); assert.equal(e.right, e.as === e.kind);
      assert.equal(e.pool[0], e.right ? Math.min(TUNE.max[0], had + TUNE.prize) : had); assert.equal(e.gain, e.pool[0] - had);
      assert.ok(after.known[e.target]); if (e.right) right++; else wrong++;
    }
    for (const w of after.wild) if (after.known[w.key]) assert.equal(after.names[w.key], w.kind);
    // anybody can be investigated, with a name or without, but not twice, and it can be taken for any kind that lives here
    const { s } = opening(before, mine);
    if (s.now) { const all = aims(s, { type: 'scan' }); assert.deepEqual(all.map(a => a.act.target).sort(), s.wild.map(w => w.key).filter(k => !s.known[k]).sort()); for (const { act, hex } of all) { assert.ok(!whole(act)); assert.equal(s.now.find(u => u.key === act.target).pos, hex); assert.deepEqual(says(s, act).map(a => a.as), mayBe(s.area, s.wild.find(w => w.key === act.target).kind)); } }
  }
  often(right, 'being right'); often(wrong, 'being wrong');
});

test('a tazed one does nothing more that round, and goes one hex less from then on', () => {
  let n = 0, fell = 0, slower = 0;
  for (const r of ROUNDS) follow(r, (e, { side, air, span, out, i }) => {
    if (e.key && !['peck', 'enrage'].includes(e.type)) assert.ok(!out.has(e.key) || e.type === 'land' && r.events[i - 1].type === 'taze', `a tazed ${r.kind[e.key]} did ${e.type}`);
    if (e.type === 'charge') { slower += span(e.key) < 0; assert.ok(e.path.length <= TUNE.reach + span(e.key) + 2 * e.slips.length, 'it charged too far'); }
    if (e.type === 'run') assert.ok(e.path.length <= 4 + span(e.key), 'it ran too far');
    if (e.type === 'walk' && r.kind[e.key] !== 'scavenger') assert.ok(e.path.length <= Math.max(1, 2 + span(e.key)), 'it walked too far');
    if (e.type !== 'taze') return;
    n++; assert.ok(side(e.target) && e.beat === TUNE.pause && !r.before.used.taze && r.after.used.taze && r.after.span[e.target] === -1);
    if (air.has(e.target)) { fell++; assert.equal(r.events[i + 1].type, 'land'); assert.equal(r.events[i + 1].key, e.target); }
  });
  often(n, 'a taze'); often(fell, 'one that falls from the air'); often(slower, 'a shorter charge');
});

test('one of yours is pulled along its row, and goes one hex more from then on', () => {
  let n = 0, farther = 0;
  for (const r of ROUNDS) follow(r, (e, { pos, air, side, map, span }) => {
    if (['walk', 'charge', 'run'].includes(e.type) && span(e.key) > 0) farther += e.path.length > { walk: 2, charge: TUNE.reach, run: 4 }[e.type];
    if (e.type !== 'pull') return;
    const l = map.line(pos[e.target], e.to);
    n++; assert.ok(!side(e.target) && !r.before.used.pull && r.after.used.pull); assert.equal(e.from, pos[e.target]);
    assert.ok([0, 3].includes(l.d) && l.path.length <= TUNE.pull);
    if (!air.has(e.target)) assert.ok(l.path.every(p => !map.solid(p) && !Object.keys(pos).some(k => pos[k] === p && !air.has(k))), 'it was pulled through something');
  });
  often(n, 'a pull'); often(farther, 'going farther than ever');
});

test('a tree or a boulder can be moved to a free hex, and stays there for the rest of the fight', () => {
  let n = 0, later = 0;
  for (const r of ROUNDS) {
    follow(r, (e, { pos, air, map }) => {
      if (e.into !== undefined) { assert.ok(map.solid(e.into)); assert.equal(e.on, map.boulders.includes(e.into) ? 'boulder' : 'tree'); later += !mapOf('plains').solid(e.into); }
      if (e.type !== 'haul') return;
      n++; assert.equal(map.solids[e.target], e.from); assert.ok(map.dist(e.from, e.to) <= TUNE.haul && !map.solid(e.to) && !Object.keys(pos).some(k => pos[k] === e.to && !air.has(k)));
      assert.equal(r.after.solids[e.target], e.to); assert.ok(!r.before.used.haul && r.after.used.haul);
    });
    if (r.turn.act?.type !== 'haul') assert.deepEqual(r.after.solids, r.before.solids);
  }
  often(n, 'moving something'); often(later, 'running into something that was moved');
});

test('taze, pull and move work once a fight, and only investigating works every time', () => {
  for (const { before, mine } of ROUNDS.slice(0, 800)) { const { s } = opening(before, mine); if (s.now) for (const t of ['taze', 'pull', 'haul']) assert.equal(acts(s, t).length > 0, !s.used[t], t); }
  let twice = 0; for (const r of ROUNDS) twice += r.turn.act?.type === 'scan' && Object.keys(r.before.known).length > 0;
  often(twice, 'investigating again');
});

test('your beasts believe the names you give, right or wrong, and the wild ones have none', () => {
  // the same round with other names: only your own beasts can be the first to do something else
  let changed = 0; const who = {};
  for (const r of ROUNDS.slice(0, 8000)) {
    const plain = structuredClone(r.before), quiet = l => l.map(({ shows, ...e }) => e); plain.names = {}; plain.known = {};
    const events = quiet(playRound(plain, r.mine, {})), told = quiet(playRound(structuredClone(r.before), r.mine, {})), i = told.findIndex((e, n) => JSON.stringify(e) !== JSON.stringify(events[n]));
    if (i < 0) continue;
    const e = told[i].type === 'peck' ? told[i - 1] : told[i]; changed++;
    assert.equal(e.side, 0, `a wild ${r.kind[e.key]} listened`); who[r.kind[e.key]] = (who[r.kind[e.key]] || 0) + 1;
  }
  often(changed, 'a name that changes something');
  for (const k of ['restless', 'dominant', 'thrower', 'nimble', 'territorial']) assert.ok(who[k] > 5, `a ${k} one hardly ever listens`);
  // in place, nobody goes for a brace if there is somebody else
  let spared = 0;
  for (const r of ROUNDS) { const open = new Set(); follow(r, (e, { pos, air, side, dazed }) => {
    if (e.type === 'strike' && !side(e.key) && !open.has(e.target)) { const near = Object.keys(pos).filter(k => side(k) && !air.has(k) && map.dist(pos[e.key], pos[k]) === 1), soft = near.filter(k => !takes(r, e, k)?.braces || open.has(k) || dazed.has(k)); if (soft.length) assert.ok(soft.includes(e.target), 'it struck a brace'); spared += soft.length && soft.length < near.length; }
    if (e.guard === 'broken' || e.spent) open.add(e.target);
  }); }
  assert.ok(spared > 10, `only ${spared}`);
});

test('a dominant bison works itself up only beside something solid, and hits as hard as it says', () => {
  let horns = 0, strikes = 0, plain = 0;
  for (const r of ROUNDS) {
    const worked = { ...r.before.worked };
    follow(r, (e, { pos, map }) => {
      if (r.kind[e.key] !== 'dominant') return;
      assert.ok(['walk', 'horn', 'strike', 'charge', 'wait', 'enrage'].includes(e.type), `a dominant bison did ${e.type}`);
      if (e.type === 'horn') {
        horns++; assert.ok(map.solid(e.into) && map.dist(pos[e.key], e.into) === 1, 'it worked itself up away from anything solid');
        worked[e.key] = Math.min(TUNE.worked, (worked[e.key] || 0) + 1); assert.equal(e.worked, worked[e.key]);
      }
      if (e.type === 'strike') {
        strikes++; plain += !worked[e.key];
        if (e.dmg) assert.ok(e.dmg >= STATS.dominant.strike + STATS.dominant.fury * (worked[e.key] || 0));
        worked[e.key] = e.guard === 'held' ? Math.max(0, (worked[e.key] || 0) - 1) : 0; assert.equal(e.worked, worked[e.key]);
      }
      if (e.type === 'charge' && e.end === 'crash') { worked[e.key] = Math.max(0, (worked[e.key] || 0) - 1); assert.equal(e.worked, worked[e.key]); }
    });
  }
  often(horns, 'working itself up'); often(strikes, 'a strike'); often(plain, 'a strike without working up');
});

test('a dominant bison that hurts nobody in a whole round ends it enraged, and the next time it plays it charges', () => {
  let angry = 0, calmed = 0, rests = 0, charged = 0;
  for (const r of ROUNDS) {
    const { events, before, after, kind } = r, ours = k => !before.wild.some(w => w.key === k);
    for (const k in kind) if (kind[k] === 'dominant') {
      const landed = events.some(e => e.key === k && (e.dmg || e.immune && e.target) && ours(e.target) !== ours(k)), said = events.filter(e => e.key === k && e.type === 'enrage');
      charged += !!before.raging[k] && events.some(e => e.key === k && e.type === 'charge');
      if (after.over && !said.length) continue;       // nobody gets angry once the fight is over
      assert.equal(said.length, +!landed); assert.equal(!!after.raging[k], !landed); if (landed) calmed += !!before.raging[k]; else { angry++; assert.equal(said[0].beat, TUNE.beats); }
    }
    for (const id of before.squad) if (!(id in kind)) { rests += !!before.raging[id]; assert.equal(after.raging[id], before.raging[id], 'it forgot while it rested'); }
    for (const [k, on] of Object.entries(after.raging)) assert.ok(!on || KINDS[ours(k) ? ROSTER.find(b => b.id === k).kind : before.wild.find(w => w.key === k).kind].rages);
  }
  often(angry, 'a round without hurting anybody'); often(calmed, 'calming down'); often(charged, 'an enraged charge'); often(rests, 'resting while enraged');
});

test('a dominant bison goes for whatever is closer: an enemy, or something solid to work itself up on', () => {
  let fights = 0, posts = 0;
  const cells = [...Array(map.cells).keys()].filter(p => !map.solid(p)), post = p => 1 + Math.min(...cells.filter(q => map.next[q].some(x => x >= 0 && map.solid(x))).map(q => map.dist(p, q)));
  for (const from of cells) for (const foe of cells) {
    if (map.dist(from, foe) < 2) continue;
    // the other two stay out of it, in a corner behind the first one
    const s = newFight(['wary', 'wary', 'wary'], ['d']), rest = cells.filter(p => p !== foe && p !== from).sort((a, b) => map.dist(b, from) - map.dist(a, from));
    [foe, rest[0], rest[1]].forEach((p, i) => { s.wild[i].pos = p; });
    if (map.dist(from, rest[1]) < map.dist(from, foe)) continue;
    const e = playRound(s, [{ id: 'd', pos: from }]).find(x => x.key === 'd'), near = map.dist(from, foe), end = e.path?.at(-1) ?? from;
    if (near <= post(from)) { fights++; assert.equal(e.type, 'walk'); assert.ok(map.dist(end, foe) < near, `from ${from} it didn't go for ${foe}`); }
    else if (post(from) === 1) { posts++; assert.equal(e.type, 'horn', `from ${from}, with ${foe} farther away`); }
    else { posts++; assert.ok(e.type === 'walk' && post(end) < post(from), `from ${from} it didn't go for something solid`); }
  }
  often(fights, 'going for an enemy'); often(posts, 'going for something solid');
});

test('bravery stays within its limits, and events tell the truth about it', () => {
  each((e, r) => { e.pool.forEach((n, i) => assert.ok((n > 0 || e.safe[i] > 0) && n >= 0 && n <= TUNE.max[i])); });
  for (const { events, after } of ROUNDS) assert.deepEqual([events.at(-1).pool, events.at(-1).breaks], [after.pool, after.breaks]);
});

test('someone in every area can attack', () => {
  for (const a of Object.values(AREAS)) assert.ok(!a.wild.length || a.wild.some(k => !KINDS[k].supports));
});

test('what a hit wins depends on who lands it, and a stone breaks a brace with nothing extra', () => {
  let dives = new Set(), stones = 0;
  for (const r of ROUNDS) for (const e of r.events) {
    if (!['charge', 'strike', 'nip', 'drop', 'dive'].includes(e.type) || !e.dmg) continue;
    const kind = r.kind[e.key], own = e.target[0] === 'e' ? e.side === 1 : e.side === 0;
    const wins = e.type === 'dive' ? Math.ceil(e.sum.won * (e.slips ? TUNE.glance : 1)) : ['restless', 'dominant', 'thrower'].includes(kind) ? 0 : 1;
    assert.equal(e.gain, own ? 0 : wins, `${kind} ${e.type}`);
    if (e.type === 'dive' && !own) { assert.equal(e.sum.won, [1, 2, 2, 3, 3, 4][e.sum.more]); dives.add(e.sum.won); }
    if (e.type === 'drop' && e.guard === 'broken' && !e.side) { stones++; assert.equal(e.dmg, STATS.thrower.stone + e.might[0] + (KINDS[r.kind[e.target]].frail ? TUNE.frail : 0)); }
  }
  assert.deepEqual([...dives].sort(), [1, 2, 3, 4]); often(stones, 'a stone on a brace');
});

test('with nothing left to use the round never stops, and yours win a little bravery', () => {
  let n = 0, full = 0;
  for (const { before, mine } of ROUNDS.slice(0, 1500)) {
    const s = structuredClone(before), { events: early, s: stopped } = opening(s, mine);
    if (!stopped.now || early.some(e => e.shows)) continue;      // it was over before, or yours learned something on the way and may do something else
    assert.ok(Object.keys(TOOLS).some(t => usable(stopped, t))); // using nothing is cheering yours on
    const passed = playRound(structuredClone(s), mine).filter(e => e.type === 'cheer');
    assert.equal(passed.length, +(stopped.pool[0] < TUNE.max[0]));
    assert.ok(!playRound(structuredClone(s), mine, { act: Object.keys(TOOLS).flatMap(t => acts(stopped, t))[0] }).some(e => e.type === 'cheer'), 'a tool was used');
    for (const w of s.wild) s.known[w.key] = true;
    s.used = { taze: true, pull: true, haul: true };
    const { events, s: after } = opening(s, mine), all = events.filter(e => e.type === 'cheer'), pool = stopped.pool[0];
    assert.ok(!after.now, 'it stopped for nothing'); assert.equal(all.length, +(pool < TUNE.max[0])); full += !all.length;
    for (const e of all) { n++; assert.deepEqual([e.beat, e.side, e.key, e.gain, e.pool[0]], [TUNE.pause, 0, null, Math.min(TUNE.cheer, TUNE.max[0] - pool), pool + e.gain]); }
  }
  often(n, 'a cheer'); assert.ok(full > 5, 'nobody was at full bravery');
});

test('a fight goes on until one side is broken or there are no rounds left, and that is not a win', () => {
  const ends = limit => { const s = newFight(['wary', 'wary', 'restless'], SQUADS[0], { limit }), rand = rng(5); s.round = TUNE.limit; playRound(s, randomChoice(s, rand)); return s.over; };
  assert.equal(ends(undefined), 'left'); assert.equal(ends(TUNE.limit + 1), null);
  let last = 0;
  for (const { before: s, after } of ROUNDS) { last += s.round === ENOUGH; assert.equal(after.over, after.breaks[0] >= TUNE.breaks[0] ? 'lost' : after.breaks[1] >= TUNE.breaks[1] ? 'won' : s.round === ENOUGH ? 'left' : null); }
  assert.ok(last > 5, 'no fight got to its last round');
});

test('a random battle sends every herd that is not all alike, fair or not, and the unfair ones stay out of the campaign in any order', () => {
  for (const [name, { wild, unfair = [] }] of Object.entries(AREAS)) {
    if (wild.length < 2) continue;
    const all = wild.flatMap(a => wild.flatMap(b => wild.map(c => [a, b, c]))), sent = all.filter(h => canCome(h)), fair = all.filter(h => fairHerd(h, name)), key = h => [...h].sort().join();
    assert.deepEqual(new Set(sent.map(key)), new Set(all.filter(h => new Set(h).size > 1 && h.some(k => !KINDS[k].supports)).map(key)));
    for (const h of unfair) assert.ok(canCome(h), `${name} never sends ${h}`);
    for (const h of unfair) assert.ok(h.length === TUNE.field && h.every(k => wild.includes(k)), `${name} leaves out ${h}, which it could never send`);
    for (const h of fair) assert.ok(canCome(h) && !unfair.some(x => key(x) === key(h)), `${name} calls ${h} fair`);
    assert.deepEqual(new Set(fair.flat()), new Set(wild));
    assert.ok(new Set(fair.map(key)).size >= 3, `${name} hardly has any fair herd`);
  }
});

test('a beast can be placed anywhere nothing stands, also right beside a wild one', () => {
  for (const { before: s } of ROUNDS.slice(0, 300)) for (let p = 0; p < map.cells; p++) assert.equal(canPlace(s, p), !groundOf(s).solid(p) && s.wild.every(w => w.pos !== p));
});

test('the herd wanders the same way whatever it is, and never undoes what the player placed', () => {
  const rand = rng(31); let taken = 0, blocked = 0;
  for (const { before, mine } of ROUNDS.slice(0, 1500)) {
    const s = structuredClone(before), home = Object.fromEntries(s.wild.map(w => [w.key, w.pos])), ground = groundOf(s);
    for (let i = 0; i < 8; i++) {
      const all = strolls(s, mine, home), other = structuredClone(s);
      other.wild.forEach(w => { w.kind = 'dominant'; }); other.names = {}; assert.deepEqual(strolls(other, mine, home), all);
      if (all.length < strolls(s, [], home).length) blocked++;
      if (!all.length) break;
      const { key, to } = all[Math.floor(rand() * all.length)], w = s.wild.find(x => x.key === key); taken++;
      assert.ok(map.next[w.pos].includes(to) && !ground.solid(to) && !map.burrows.includes(to) && map.dist(to, home[key]) <= TUNE.roam, 'that is not a step it can take');
      w.pos = to; assert.equal(new Set(s.wild.map(x => x.pos)).size, s.wild.length, 'two of them in one place');
      // whoever the player put beside one stays beside it only until it moves, and nobody else comes closer
      for (const m of mine) assert.ok(canPlace(s, m.pos) && map.dist(to, m.pos) >= 2, 'it walked up to a beast already placed');
    }
  }
  often(taken, 'a step'); often(blocked, 'a step it could not take because of a beast');
});
