// Turns the list of events from a round into a performance. It follows the events and never changes them:
// at the end every beast stands where the rules left it, and the bars show the rules' numbers. The tests check that.
import { KINDS, guarded } from '../rules/index.js';
import { CUES, quiet, certain } from './handlers.js';
import { createTally } from './tally.js';
import { room } from './room.js';
export { crumble } from './handlers.js';
export { gather } from './running.js';
export { escape, rejoice } from './ending.js';
export { createDuel } from './match.js';

// between two that would move at once, the first time each one acts. How long whoever acts is lit on the bar, at least. Between two that bellow together
const STEP = 340, LEAST = 420, CHORUS = 340;

// Whoever acts is lit on the bar with the order. A snatch and a hit back are out of turn
async function act(world, e, perform) {
  const a = !['peck', 'counter'].includes(e.type) && world.get(e.key);
  if (!a) return perform();
  a.acts = true; a.waits = false;
  await perform();
  a.acts = false;
}

// hud: { beat(n), bravery(pool, breaks, { quiet }), might([yours, theirs]), tell(event, whether it is certain what did it), broke(side), judge(event) }. Plain functions, so they can be handed around.
// before: the bravery and breaks each side had when the round began, and whether yours keep all of theirs, as in the training
// more: the round only stops here, and goes on later. Whoever is dazed or shaken stays that way
export async function playback(world, hud, events, before, { more = false } = {}) {
  const tally = createTally(world, hud, before);
  const beats = Math.max(0, ...events.map(e => e.beat));
  // the first time, those with a place in the order go one by one, so it can be followed
  for (const a of world.actors.values()) a.waits = !!KINDS[a.sign];
  for (let b = 0; b <= beats; b++) {
    const now = events.filter(e => e.beat === b);
    if (!now.length) continue;
    hud.beat(b);
    world.side(0).concat(world.side(1)).forEach(a => { a.tight = Math.min(1, b / 3); });
    for (let i = 0; i < now.length;) {
      // quiet moves happen together. Anything that matters gets the stage to itself.
      const together = [];
      while (i < now.length && quiet(world, now[i])) together.push(now[i++]);
      if (together.length) {
        const waiting = together.filter(e => world.get(e.key)?.waits);
        world.camera.relax();
        await Promise.all(together.map(async e => { await world.clock.wait(STEP * Math.max(0, waiting.indexOf(e))); await room(world, e); await act(world, e, () => Promise.all([cue(world, hud, e, tally), world.clock.wait(LEAST)])); }));
        await world.clock.wait(90); continue;
      }
      // The brambles come in as the round starts, all of them at once, whoever they meet. But one that breaks a side comes after the others.
      const rolls = []; while (now[i]?.type === 'roll' && !now[i].broke) rolls.push(now[i++]);
      if (rolls.length) {
        await Promise.all(rolls.map(e => cue(world, { ...hud, tell: () => hud.tell(e, true) }, e, tally)));
        tally.sync(rolls.at(-1)); continue;
      }
      // Bellows in a row are a chorus: each starts while the one before still goes on. They only give bravery, so there is no blow to miss.
      const calls = []; while (now[i]?.type === 'bellow') calls.push(now[i++]);
      if (calls.length) {
        await Promise.all(calls.map(async (e, n) => { await world.clock.wait(CHORUS * n); await act(world, e, () => cue(world, { ...hud, tell: () => hud.tell(e, certain(world.get(e.key))) }, e, tally)); }));
        tally.sync(calls.at(-1)); continue;
      }
      // the cue decides when the words appear, so they never spoil the outcome
      const e = now[i++]; let told = false;
      const tell = () => { if (!told) { told = true; hud.tell(e, certain(world.get(e.key))); } };
      await act(world, e, async () => { await cue(world, { ...hud, tell }, e, tally); tell(); });
      tally.sync(e);
    }
  }
  if (more) world.camera.relax(); else settle(world);
}

// An event nobody wrote a cue for is skipped, not fatal, so rules can grow before their cue exists.
async function cue(world, hud, e, tally) {
  await (CUES[e.type] || (() => world.clock.wait(200)))(world, e, hud, tally);
  if (e.worked !== undefined) world.get(e.key).worked = e.worked;      // how worked up it is now shows in its body
  if (e.might) hud.might(e.might);
  if (e.safe) { const list = guarded(e); hud.safe?.(list); world.guard(list); }
}

export function settle(world) {
  world.camera.relax();
  for (const a of world.actors.values()) { a.state = null; a.tight = 0; a.held = a.spends = false; a.tazed = a.acts = a.waits = false; if (!a.air) a.z = 0; }
}
