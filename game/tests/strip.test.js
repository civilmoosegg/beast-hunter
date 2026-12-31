// The strip of turns of the training, under a finger: where it goes while it is dragged, and the turn it stops at.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dragged, landing } from '../src/ui/strip.js';
import { TUNE } from '../src/rules/index.js';

const LAST = TUNE.beats - 1, PITCH = 280, SLOW = 900, FAST = 120;

test('the strip follows the finger, and gives in only a little beyond its ends', () => {
  assert.equal(dragged(2, PITCH, PITCH), 1); assert.equal(dragged(2, -PITCH / 2, PITCH), 2.5);
  const before = dragged(0, PITCH, PITCH), after = dragged(LAST, -PITCH, PITCH); assert.ok(before < 0 && before > -0.5); assert.ok(after > LAST && after < LAST + 0.5);
});

test('it always stops at a turn: the nearest, or the next one after a flick', () => {
  assert.equal(landing(2, PITCH * 0.6, PITCH, SLOW), 1); assert.equal(landing(2, PITCH * 0.3, PITCH, SLOW), 2); assert.equal(landing(4, PITCH * 2.1, PITCH, SLOW), 2);
  assert.equal(landing(2, 40, PITCH, FAST), 1); assert.equal(landing(2, -40, PITCH, FAST), 3); assert.equal(landing(2, 10, PITCH, FAST), 2, 'a finger that shakes is not a flick');
  for (let from = 0; from <= LAST; from++) for (let far = -2000; far <= 2000; far += 37) for (const ms of [FAST, SLOW]) { const to = landing(from, far, PITCH, ms); assert.ok(Number.isInteger(to) && to >= 0 && to <= LAST); }
});
