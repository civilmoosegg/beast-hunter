// Plays whole fights without a screen and checks that what the player sees is what the rules decided.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newFight, deals, told, guarded, playRound, opening, might as mightOf, kindOf, LEVELS, KINDS } from '../src/rules/index.js';
import { playback } from '../src/cues/index.js';
import { CUES } from '../src/cues/handlers.js';
import { text } from '../src/text/index.js';
import { SOUNDS } from '../src/audio/sounds.js';
import { rng, randomChoice, randomTurn, HERDS, SQUADS, ENOUGH } from './helpers.js';
import { setup, run, watch } from './stage.js';

for (const body of [true, false]) test(`what you see is what the rules decided (body language ${body ? 'on' : 'off'})`, async t => {
  // a cue that counts bravery differently from the rules warns about it
  t.mock.method(console, 'warn', m => assert.fail(m));
  const rand = rng((body ? 3 : 4) + 10 * +(process.env.PART || '0')[0]), { world, clock, heard } = setup(body), types = new Set(), times = [], eye = watch(world); let lessons = 0, raged = 0, differ = 0;
  // PART=1/3 plays only the second third of the herds, so tools/check.js can run them side by side
  const [part, parts] = (process.env.PART || '0/1').split('/').map(Number);
  const levels = Object.keys(LEVELS), kinds = Object.keys(KINDS);
  for (let i = part; i < HERDS.length; i += parts) {
    const herdNow = HERDS[i % HERDS.length], ways = deals(herdNow), s = newFight(herdNow, SQUADS[(i * 4) % SQUADS.length], { limit: ENOUGH, level: levels[i % levels.length], spare: kinds[i % kinds.length], shifts: ways[i % ways.length] });
    while (!s.over) {
      const mine = randomChoice(s, rand);
      world.clear(); world.guard(guarded(s), { still: true });
      mine.forEach(m => world.add({ key: m.id, kind: kindOf(m.id), side: 0, hex: m.pos }));
      s.wild.forEach(w => { const a = world.add({ key: w.key, kind: w.kind, side: 1, hex: w.pos }); if (s.known[w.key]) a.reveal(text.SHORT[w.kind]); a.shift = told(s, w.key); });
      for (const [k, n] of Object.entries(s.worked)) if (world.get(k)) world.get(k).worked = n;
      for (const [k, n] of Object.entries(s.span)) if (world.get(k)) world.get(k).span = n;
      world.props.stand(s.solids);
      let shown = [...s.pool], broken = [...s.breaks], might = mightOf(s); const herd = s.wild.map(w => w.key);      // not the one that joins when it ends
      // the round stops half way, like it does for the player
      const bars = f => ({ pool: [...f.pool], breaks: [...f.breaks] }), turn = randomTurn(s, mine, rand), { events: first, s: half } = opening(s, mine), from = [bars(s), bars(half)], events = playRound(s, mine, turn);
      events.forEach(e => types.add(e.type));
      const hud = { beat() {}, tell() {}, broke() {}, bravery(p, k) { shown = p; broken = k; }, might(m) { might = m; }, judge() {} };
      let took = await run(world, clock, playback(world, hud, first, from[0], { more: !!half.now }));
      if (half.now) {
        assert.deepEqual([shown, broken], [half.pool, half.breaks], 'the bars show other numbers when it stops');
        for (const u of half.now) assert.equal(world.get(u.key).hex, u.pos, `${world.get(u.key).kind} is somewhere else when it stops`);
        took += await run(world, clock, playback(world, hud, events.slice(first.length), from[1]));
      }
      times.push(took);
      for (const { shows } of events) if (shows) { lessons++; const a = world.get(shows.key); assert.ok(a.sure && a.sign === shows.kind && a.name === text.SHORT[shows.kind], 'a lesson nobody saw'); }
      for (const e of events) if (e.type === 'enrage') { raged++; assert.ok(world.get(e.key).raging, 'nobody saw it get enraged'); }
      for (const w of s.wild) if (herd.includes(w.key)) { const { shift } = world.get(w.key); assert.equal(shift, told(s, w.key), 'it says more, or less, about how it differs than what is certain'); differ += shift !== null; }
      for (const w of s.wild) if (herd.includes(w.key)) { const { look, rig } = world.get(w.key); assert.equal(look, s.known[w.key] && rig.looks[w.kind] || rig.looks.wild, 'its coat says more, or less, than what is certain'); }
      s.solids.forEach((p, i) => { const x = world.props.all[i], at = world.spot(p); assert.ok(x.hex === p && x.x === at.x && x.y === at.y && x.z === 0, `the ${x.kind} is somewhere else`); });
      assert.ok(!world.visitor.waits, 'the ship was left waiting');
      assert.deepEqual(world.shells.layers, guarded(s), 'the shells say something else than the rules');
      assert.deepEqual([shown, broken, might], [s.pool, s.breaks, mightOf(s)], 'the bars show other numbers than the rules');
      for (const u of [...s.mine.map(m => [m.id, m.pos]), ...s.wild.filter(w => herd.includes(w.key)).map(w => [w.key, w.pos])]) {
        const a = world.get(u[0]), at = world.spot(u[1]);
        assert.ok(Math.hypot(a.x - at.x, a.y - at.y) < 0.01 && a.hex === u[1], `${a.kind} ended in the wrong place`);
        assert.equal(a.worked, s.worked[u[0]] || 0, `${a.kind} looks more or less worked up than it is`);
        assert.ok(a.span === (s.span[u[0]] || 0) && !a.tazed, `${a.kind} doesn't show how far it goes`);
        assert.ok(a.sink === 0 && a.gait === null && !a.held && (s.over || a.load === null), `${a.kind} was left half way through a move`);
      }
    }
  }
  assert.ok(eye.together() < 400, `two of them stood in the same spot for ${eye.together()} ms`);
  assert.ok(lessons > 5, 'being broken never taught anything'); assert.ok(raged > 2, 'nobody ever got enraged'); assert.ok(differ > 5, 'nobody was ever seen to differ');
  for (const t of types) assert.ok(CUES[t], `no cue for ${t}`);
  for (const n of heard) assert.ok(SOUNDS[n], `no sound called ${n}`);
  times.sort((a, b) => a - b);
  console.log(`  ${times.length} rounds, ${types.size} event types. A round lasts ${(times[times.length >> 1] / 1000).toFixed(1)} s, the longest ${(times.at(-1) / 1000).toFixed(1)} s`);
});
