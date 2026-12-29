// Plays thousands of random rounds, with every kind of beast on both sides, and checks that no event breaks a rule.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNE, KINDS, AREAS, fairHerd, kindOf, mapOf, newFight, playRound, threatened, resting, roundsLeft } from '../src/rules/index.js';
import { rng, randomChoice, follow, HERDS, SQUADS } from './helpers.js';

const map = mapOf('plains'), at = (c, r) => r * map.cols + c;
const LINE = new Set(['charge', 'dive', 'drop']), PLACE = new Set(['strike', 'nip', 'peck']);

// Every round of many fights: the events, what each beast is, and the state before.
const ROUNDS = [];
{
  const rand = rng(11);
  for (let i = 0; i < 1500; i++) {
    const s = newFight(HERDS[i % HERDS.length], SQUADS[(i * 7) % SQUADS.length]);
    while (!s.over) {
      const mine = randomChoice(s, rand), before = structuredClone(s), events = playRound(s, mine);
      const kind = Object.fromEntries([...s.wild.map(w => [w.key, w.kind]), ...mine.map(m => [m.id, kindOf(m.id)])]);
      ROUNDS.push({ before, mine, events, after: structuredClone(s), kind });
    }
  }
}
const each = f => { let n = 0; for (const r of ROUNDS) r.events.forEach((e, i) => { if (f(e, r, i)) n++; }); return n; };
const often = (n, what) => assert.ok(n > 40, `${what} was only seen ${n} times, so this test proves little`);

test('the same choices always give the same round', () => {
  for (const r of ROUNDS.slice(0, 600)) assert.deepEqual(playRound(structuredClone(r.before), r.mine), r.events);
});

test('every beast does exactly one thing in a beat, except snatching at whoever is hurt', () => {
  for (const { events } of ROUNDS) {
    const seen = new Set();
    for (const e of events) if (e.key && e.type !== 'peck') { const k = e.beat + e.key; assert.ok(!seen.has(k)); seen.add(k); }
  }
});

test('evasion slips attacks in a line, and never attacks in place', () => {
  often(each((e, r) => {
    for (const x of e.slips || []) { assert.ok(LINE.has(e.type), `${e.type} was slipped`); assert.ok(KINDS[r.kind[x.key]].evades); }
    return e.slips?.length;
  }), 'a slip');
  each((e, r) => { if (PLACE.has(e.type)) assert.ok(e.dmg > 0 || e.guard === 'held', `${e.type} did nothing`); });
  // once a round, and once more after every taunt
  for (const { events } of ROUNDS) {
    const spent = new Set();
    for (const e of events) { if (e.type === 'taunt') spent.delete(e.key); for (const x of e.slips || []) { assert.ok(!spent.has(x.key), 'it slipped twice'); spent.add(x.key); } }
  }
});

test('a brace stops attacks in place until one in a line breaks it, and is no help against a bite from below', () => {
  let held = 0, broken = 0, under = 0, after = 0;
  for (const { events, kind } of ROUNDS) {
    const open = new Set();
    events.forEach((e, i) => {
      if (!(LINE.has(e.type) || PLACE.has(e.type)) || !e.target || !KINDS[kind[e.target]].braces || (e.slips?.length && !e.dmg)) return;
      if (open.has(e.target)) { after += PLACE.has(e.type); assert.equal(e.guard, undefined); assert.ok(e.dmg > 0); return; }
      if (e.out !== undefined) { under++; assert.equal(e.guard, undefined); assert.ok(e.dmg > 0); return; }      // and the brace is still there for the next one
      if (PLACE.has(e.type)) {
        held++;
        assert.deepEqual([e.guard, e.dmg], ['held', 0]);
        const next = events.slice(i + 1).find(x => x.key === e.key && x.type !== 'peck');
        if (next) assert.equal(next.type, 'dazed', 'the attacker should lose its next beat');
      } else { broken++; assert.equal(e.guard, 'broken'); open.add(e.target); }
    });
  }
  often(held, 'a stopped attack'); often(broken, 'a broken brace'); often(under, 'a bite from below'); often(after, 'an attack in place once the brace is open');
});

test('a charge needs a run-up', () => {
  often(each((e, r) => {
    if (e.type !== 'charge') return false;
    if (e.end === 'hit') assert.ok(e.path.length >= 1, 'it charged a neighbor');
    return e.end === 'hit';
  }), 'a charge that lands');
  for (const { before } of ROUNDS.slice(0, 300)) for (const p of threatened(before)) assert.ok(before.wild.some(w => map.dist(w.pos, p) >= TUNE.runup));
});

test('a finisher dives to break the other side, and otherwise only on the last beat, for much less', () => {
  let missed = 0, grazed = 0;
  often(each((e, r) => {
    if (e.type !== 'dive') return false;
    assert.ok(e.beat + 1 >= TUNE.hunt, 'too early');
    if (e.slips) missed++;
    else if (!e.broke) { grazed++; assert.equal(e.beat, TUNE.beats - 1, 'it broke nothing, and it was not the last beat'); assert.equal(e.dmg - e.might[e.side] - (e.side ? TUNE.wild : 0) - (KINDS[r.kind[e.target]].frail ? TUNE.frail : 0) - (e.guard ? TUNE.shatter : 0), TUNE.graze); }
    return true;
  }), 'a dive');
  often(missed, 'a dodged dive'); often(grazed, 'a dive that broke nothing');
  // it never lets a round end without diving, as long as there is somebody to dive at and room to land
  for (const r of ROUNDS) follow(r, (e, { pos, air, side }) => {
    if (r.kind[e.key] !== 'finisher' || e.type !== 'fly' || e.beat < TUNE.beats - 1) return;
    const taken = new Set(Object.keys(r.kind).filter(k => !air.has(k)).map(k => pos[k])), room = p => p >= 0 && !map.solid(p) && !taken.has(p);
    const foes = Object.keys(r.kind).filter(k => side(k) !== side(e.key) && !air.has(k) && map.next[pos[k]].some(room));
    assert.equal(foes.length, 0, 'it circled on the last beat');
  });
  // the number a player can learn: your dive breaks an open herd at 8 bravery or less
  const breaks = pool => { const s = newFight(['restless', 'restless'], ['v', 's', 'r', 'd']); s.pool[1] = pool; return playRound(s, [{ id: 'v', pos: at(0, 0) }, { id: 's', pos: at(0, 6) }]).some(e => e.type === 'dive' && e.beat < TUNE.beats - 1); };
  assert.deepEqual([7, 8, 9, 10].map(breaks), [true, true, false, false]);
});

test('a nimble prairie dog bites in the same beat as it dashes, in a straight line and not too far', () => {
  let dashes = 0, near = 0, held = 0;
  for (const r of ROUNDS) follow(r, (e, { pos, air, side }) => {
    if (e.out !== undefined) return;
    if (r.kind[e.key] !== 'nimble') return;
    assert.ok(['walk', 'nip', 'charge', 'dazed', 'wait'].includes(e.type), `a nimble prairie dog did ${e.type}`);
    if (e.type === 'walk') { const foes = Object.keys(r.kind).filter(k => side(k) !== side(e.key) && !air.has(k)); assert.ok(foes.every(f => map.dist(pos[e.key], pos[f]) > 1), 'it ran past somebody it could bite'); }
    if (e.type !== 'nip') return;
    if (!e.path) { near++; assert.equal(map.dist(pos[e.key], pos[e.target]), 1); return; }
    dashes++; held += e.guard === 'held';
    const l = map.line(e.from, pos[e.target]);
    assert.ok(l && l.path.length <= TUNE.dash && l.path.length >= TUNE.runup, 'not a dash');
    assert.deepEqual(e.path, l.path.slice(0, -1));
  });
  often(dashes, 'a dash'); often(near, 'a bite without one'); often(held, 'a dash into a brace');
});

test('once a round, a nimble prairie dog comes up beside whoever has fought the least, instead of dodging', () => {
  let up = 0, past = 0, dodged = 0;
  for (const r of ROUNDS) {
    const used = new Set(), fought = {};
    follow(r, (e, { pos, air, side }) => {
      const mine = r.kind[e.key] === 'nimble', foes = Object.keys(r.kind).filter(k => side(k) !== side(e.key) && !air.has(k)), beside = (b, f) => map.dist(b, pos[f]) === 1;
      const free = b => !Object.keys(pos).some(k => !air.has(k) && pos[k] === b), least = Math.min(...foes.map(f => fought[f] || 0)), calm = foes.filter(f => (fought[f] || 0) === least);
      if (mine && e.out !== undefined) {
        up++; assert.ok(e.type === 'nip' && e.beat + 1 >= TUNE.dig && !used.has(e.key), 'too early, or twice'); used.add(e.key);
        assert.ok(map.burrows.includes(e.out) && free(e.out) && beside(e.out, e.target), 'that is not a way up beside it'); assert.ok(calm.includes(e.target), 'somebody else had fought less');
        past += foes.some(f => map.dist(pos[e.key], pos[f]) < map.dist(pos[e.key], pos[e.target]));
      } else if (mine && ['nip', 'walk'].includes(e.type) && e.beat + 1 >= TUNE.dig && !used.has(e.key)) assert.ok(!calm.some(f => map.burrows.some(b => free(b) && beside(b, f))), 'it missed its chance');
      for (const x of e.slips || []) if (r.kind[x.key] === 'nimble') { dodged++; assert.ok(!used.has(x.key), 'it dodged and bit from below'); used.add(x.key); }
      if (LINE.has(e.type) || PLACE.has(e.type)) fought[e.key] = (fought[e.key] || 0) + 1;
    });
  }
  often(up, 'a bite from below'); often(past, 'going past somebody closer'); often(dodged, 'a dodge');
});

test('a scavenger adds a hit whenever something near it is hurt, and keeps what it takes', () => {
  let pecks = 0, moves = 0, away = 0, stopped = 0;
  for (const r of ROUNDS) {
    const { events, kind } = r, birds = Object.keys(kind).filter(k => kind[k] === 'scavenger'), dazed = new Set();
    let bled = null, due = null;
    follow(r, (e, { pos, side, i }) => {
      if (due === null && bled) {                       // whoever was just hurt has been moved by now
        due = birds.filter(b => side(b) !== side(bled) && !dazed.has(b) && map.dist(pos[b], pos[bled]) <= TUNE.scraps);
        if (!due.length) away += birds.some(b => side(b) !== side(bled));
      }
      if (e.type === 'peck') {
        pecks++;
        assert.equal(e.target, bled, 'it pecked someone who was not just hurt');
        assert.equal(due.shift(), e.key, 'out of turn');
        assert.equal(e.gain ?? 0, e.dmg);
        if (e.guard) { stopped++; dazed.add(e.key); }      // whoever was bitten from below still has its brace
        return;
      }
      assert.ok(!due?.length, 'it missed its chance');
      if (kind[e.key] === 'scavenger') { assert.ok(['fly', 'wait'].includes(e.type) || (e.type === 'dazed' && dazed.delete(e.key)), `a scavenger did ${e.type}`); if (e.type === 'fly') moves++; }
      bled = e.self ? e.key : e.dmg ? e.target : null; due = null;
      if (e.breaks.some((n, k) => n >= TUNE.breaks[k])) bled = null;
    });
  }
  often(pecks, 'a peck'); often(moves, 'a hovering scavenger'); often(away, 'a scavenger that was too far'); often(stopped, 'a peck stopped by a brace');
});

test('a territorial prairie dog bites whoever stands next to a burrow, and works itself up otherwise', () => {
  let bites = 0, tunnels = 0, alone = 0, saved = 0;
  for (const r of ROUNDS) {
    const { kind, before } = r, worked = { ...before.worked };
    follow(r, (e, { pos, air, side }) => {
      if (kind[e.key] !== 'territorial') return;
      const next = p => Object.keys(kind).some(f => side(f) !== side(e.key) && !air.has(f) && map.dist(p, pos[f]) === 1);
      assert.ok(['nip', 'chatter', 'walk', 'charge', 'dazed', 'wait'].includes(e.type), `a territorial prairie dog did ${e.type}`);
      if (e.type === 'chatter') {
        alone++; worked[e.key] = Math.min(TUNE.worked, (worked[e.key] || 0) + 1);
        assert.ok(map.burrows.includes(pos[e.key]) && !next(pos[e.key]));
        for (const b of map.burrows) if (!Object.keys(kind).some(k => !air.has(k) && pos[k] === b)) assert.ok(!next(b), 'it let someone stand next to a burrow');
      }
      if (e.type === 'nip') {
        bites++;
        if (e.out !== undefined) { tunnels++; assert.equal(e.from, pos[e.key]); assert.ok(map.burrows.includes(e.from) && map.burrows.includes(e.out)); }
        assert.equal(map.dist(e.out ?? pos[e.key], pos[e.target]), 1);
        if (e.dmg && worked[e.key]) { saved++; assert.ok(e.dmg >= TUNE.bite + worked[e.key]); }
        worked[e.key] = 0;
      }
    });
  }
  often(bites, 'a bite'); often(tunnels, 'a bite from another burrow'); often(alone, 'a quiet beat'); often(saved, 'a stronger bite');
});

test('a cheeky prairie dog provokes others into running into things, and never those that never attack', () => {
  let aimed = 0, wrecked = 0, wasted = 0, tunnels = 0; const who = {};
  for (const r of ROUNDS) {
    const { events, kind } = r, fooled = new Set(), mocked = new Set();
    follow(r, (e, { pos, air, i }) => {
      if (kind[e.key] !== 'cheeky') return;
      assert.ok(['taunt', 'tunnel', 'walk', 'wait'].includes(e.type), `a cheeky prairie dog did ${e.type}`);
      if (e.type === 'tunnel') { tunnels++; assert.ok(map.burrows.includes(e.out)); assert.equal(e.from, pos[e.key]); }
      if (e.type !== 'taunt') return;
      const K = KINDS[kind[e.target]], l = map.line(pos[e.target], e.path.at(-1) ?? pos[e.key]);
      assert.ok(e.path.length <= 2 && e.beat < TUNE.beats - 1 && !air.has(e.target));
      assert.ok(!K.supports, `it provoked a ${kind[e.target]}, who never attacks`);
      assert.ok(l && l.path.length >= TUNE.runup && l.path.length <= (K.charges ? TUNE.goad : TUNE.tease), 'too far to be heard, or not in a line');
      assert.ok(!fooled.has(e.target), 'it fell for it twice in a round'); fooled.add(e.target);
      const last = e.beat === TUNE.beats - 2 && !mocked.has(e.key); mocked.add(e.key);      // its last chance, which may be for nothing
      const answer = events.slice(i + 1).find(x => x.key === e.target && x.type !== 'dazed');
      if (!answer) return;
      who[kind[e.target]] = (who[kind[e.target]] || 0) + 1;
      const wreck = answer.end === 'crash' || answer.end === 'clash';
      if (last) wasted += !wreck; else { aimed++; wrecked += wreck; }
    });
  }
  for (const k of Object.keys(KINDS)) if (!KINDS[k].supports && !KINDS[k].flies) often(who[k] || 0, `a provoked ${k}`);
  often(tunnels, 'a tunnel'); often(wasted, 'a last chance that only wasted a beat');
  assert.ok(wrecked / aimed > 0.8, `only ${wrecked} of ${aimed} taunts ended in a wreck`);
});

test('whoever is provoked charges next, even if it never does by nature, unless it has a reason not to', () => {
  let charged = 0, calm = 0;
  for (const r of ROUNDS) {
    const { events, kind } = r, by = new Map();
    follow(r, (e, { pos, air }) => {
      const natural = KINDS[kind[e.key]]?.charges;
      if (e.type === 'charge' && !natural) { charged++; assert.ok(by.has(e.key), `a ${kind[e.key]} charged without a reason`); }
      else if (by.has(e.key) && !['charge', 'dazed'].includes(e.type)) {
        calm++;
        const l = map.line(pos[e.key], pos[by.get(e.key)]), first = l?.path[0];
        const blocked = l && (map.solid(first) || Object.keys(pos).some(k => pos[k] === first && !air.has(k)));
        assert.ok(!l || l.path.length < TUNE.runup || blocked, `a provoked ${kind[e.key]} chose to ${e.type}`);
      }
      if (e.type !== 'dazed') by.delete(e.key);
      if (e.type === 'taunt') by.set(e.target, e.key);
    });
  }
  often(charged, 'a provoked charge'); often(calm, 'a beast that could not answer');
});

test('running into one of its own hurts its own side, and nobody wins bravery for it', () => {
  let n = 0;
  for (const r of ROUNDS) follow(r, (e, { side }) => {
    if (e.type !== 'charge' || e.end !== 'clash') return;
    n++; assert.equal(side(e.target), side(e.key)); assert.ok(e.dmg > 0 && e.gain === 0 && e.slips.length, 'only a beast that missed runs into its own');
  });
  often(n, 'a clash');
});

test('a thrower takes off beside a tree or the boulder, drops, and comes down beside one', () => {
  let drops = 0, twice = 0;
  const beside = p => map.next[p].some(q => q >= 0 && map.solid(q));
  for (const r of ROUNDS) {
    const { kind, events } = r, count = {}, loaded = new Set(), first = {};
    follow(r, (e, { pos, air }) => {
      if (kind[e.key] !== 'thrower') return;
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
  for (const { after } of ROUNDS) if (!after.over) { const on = after.wild.filter(w => !KINDS[w.kind].flies).map(w => w.pos); assert.equal(new Set(on).size, on.length); assert.ok(on.every(p => !map.solid(p))); }
});

test('a thrower prefers whoever is bracing within its reach, and otherwise the closest', () => {
  let braced = 0, passed = 0;
  for (const r of ROUNDS) {
    const open = new Set();      // whose brace is already broken
    follow(r, (e, { pos, air, side }) => {
      if (e.type === 'drop' && r.kind[e.key] === 'thrower') {
        const far = k => map.dist(pos[e.key], pos[k]), near = Object.keys(pos).filter(k => side(k) !== side(e.key) && !air.has(k) && far(k) <= TUNE.lob), braces = near.filter(k => KINDS[r.kind[k]].braces && !open.has(k));
        const list = braces.length ? braces : near;
        assert.ok(list.includes(e.target), 'it passed over a brace'); assert.equal(far(e.target), Math.min(...list.map(far)));
        braced += braces.length > 0; passed += far(e.target) > Math.min(...near.map(far));
      }
      if (e.guard === 'broken') open.add(e.target);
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

test('a wary bison only supports: it bellows until its brace breaks', () => {
  let heals = 0, buffs = 0, bitten = 0;
  for (const { events, kind, before } of ROUNDS) {
    const quiet = new Set(); let pool = before.pool;
    for (const e of events) {
      if (kind[e.key] === 'wary') {
        assert.ok(['walk', 'back', 'watch', 'bellow', 'wait'].includes(e.type), `a wary bison did ${e.type}`);
        if (quiet.has(e.key)) assert.ok(['back', 'wait'].includes(e.type), 'it should stay quiet');
        if (e.type === 'bellow') { if (e.heal === undefined) { buffs++; assert.ok(pool[e.side] > TUNE.max[e.side] * TUNE.low); } else { heals++; assert.ok(pool[e.side] <= TUNE.max[e.side] * TUNE.low); } }
      }
      if (e.guard === 'broken') quiet.add(e.target);
      pool = e.pool;
    }
  }
  often(heals, 'a healing bellow'); often(buffs, 'a strengthening bellow');
  // a prairie dog biting it doesn't silence it
  for (const { events } of ROUNDS) events.forEach((e, i) => {
    if (e.type !== 'nip' || e.guard !== 'held') return;
    const next = events.slice(i + 1).find(x => x.key === e.target), hit = events.slice(i + 1, events.indexOf(next)).some(x => x.target === e.target && x.guard === 'broken');
    if (next && !hit && next.type === 'bellow') bitten++;
  });
  often(bitten, 'a bellow right after a stopped bite');
});

test('a dominant bison works itself up only beside something solid, and hits as hard as it says', () => {
  let horns = 0, strikes = 0, plain = 0;
  for (const r of ROUNDS) {
    const worked = { ...r.before.worked };
    follow(r, (e, { pos }) => {
      if (r.kind[e.key] !== 'dominant') return;
      assert.ok(['walk', 'horn', 'strike', 'charge', 'dazed', 'wait'].includes(e.type), `a dominant bison did ${e.type}`);
      if (e.type === 'horn') {
        horns++; assert.ok(map.solid(e.into) && map.dist(pos[e.key], e.into) === 1, 'it worked itself up away from anything solid');
        worked[e.key] = Math.min(TUNE.worked, (worked[e.key] || 0) + 1); assert.equal(e.worked, worked[e.key]);
      }
      if (e.type === 'strike') {
        strikes++; plain += !worked[e.key];
        if (e.dmg) assert.ok(e.dmg >= TUNE.strike + TUNE.fury * (worked[e.key] || 0));
        worked[e.key] = 0;
      }
    });
  }
  often(horns, 'working itself up'); often(strikes, 'a strike'); often(plain, 'a strike without working up');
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
  each((e, r) => { e.pool.forEach((n, i) => assert.ok(n > 0 && n <= TUNE.max[i])); });
  for (const { events, after } of ROUNDS) assert.deepEqual([events.at(-1).pool, events.at(-1).breaks], [after.pool, after.breaks]);
});

test('someone in every area can attack', () => {
  for (const a of Object.values(AREAS)) assert.ok(a.wild.some(k => !KINDS[k].supports));
});

test('a random fight never sends an unfair herd, in any order, and still sends every kind', () => {
  for (const [name, { wild, unfair = [] }] of Object.entries(AREAS)) {
    if (wild.length < 2) continue;
    const all = wild.flatMap(a => wild.flatMap(b => wild.map(c => [a, b, c]))), fair = all.filter(h => fairHerd(h, name)), key = h => [...h].sort().join();
    for (const h of unfair) assert.ok(h.length === TUNE.field && h.every(k => wild.includes(k)), `${name} leaves out ${h}, which it could never send`);
    for (const h of fair) assert.ok(new Set(h).size > 1 && h.some(k => !KINDS[k].supports) && !unfair.some(x => key(x) === key(h)), `${name} can send ${h}`);
    assert.deepEqual(new Set(fair.flat()), new Set(wild));
    assert.ok(new Set(fair.map(key)).size >= 3, `${name} always sends the same herds`);
  }
});
