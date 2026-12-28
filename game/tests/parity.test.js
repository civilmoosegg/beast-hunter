// The split rules must play exactly like prototype 3. When the design moves on from the prototype on
// purpose, retire this test and note it in docs/log.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as G from '../src/rules/index.js';
import { rng, randomChoice, HERDS, SQUADS } from './helpers.js';
const P = createRequire(import.meta.url)('../../prototypes/03-hex-map/engine.js');

const SHARED = ['round', 'over', 'lastPlan', 'pool', 'breaks', 'roar', 'worked', 'streak', 'wild', 'mine'];
const pickShared = s => Object.fromEntries(SHARED.map(k => [k, structuredClone(s[k])]));

test('same choices give the same rounds as prototype 3', () => {
  const rand = rng(7), seenTypes = new Set();
  let rounds = 0;
  for (let i = 0; i < 3000; i++) {
    const herd = HERDS[i % HERDS.length], squad = SQUADS[i % SQUADS.length];
    const a = G.newFight(herd, squad), b = P.newFight(herd, squad);
    while (!a.over) {
      assert.deepEqual([...G.threatened(a)].sort(), [...P.threatened(b)].sort());
      const [mine, plan] = randomChoice(a, rand);
      const ea = G.playRound(a, mine, plan), eb = P.playRound(b, mine, plan);
      ea.forEach(e => { seenTypes.add(e.type); delete e.against; });   // the one field the game added
      assert.deepEqual(ea, eb);
      assert.deepEqual(pickShared(a), pickShared(b));
      rounds++;
    }
  }
  assert.ok(rounds > 10000 && seenTypes.size >= 16, `${rounds} rounds, ${seenTypes.size} event types`);
});
