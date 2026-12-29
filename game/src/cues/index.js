// Turns the list of events from a round into a performance. It follows the events and never changes them:
// at the end every beast stands where the rules left it, and the bars show the rules' numbers. The tests check that.
import { CUES, QUIET } from './handlers.js';
import { createTally } from './tally.js';

// hud: { beat(n), bravery(pool, breaks), might([yours, theirs]), tell(event), broke(side) }. Plain functions, so they can be handed around.
// before: the bravery and breaks each side had when the round began
export async function playback(world, hud, events, before) {
  const tally = createTally(world, hud, before);
  const beats = Math.max(0, ...events.map(e => e.beat));
  for (let b = 0; b <= beats; b++) {
    const now = events.filter(e => e.beat === b);
    if (!now.length) continue;
    hud.beat(b);
    world.side(0).concat(world.side(1)).forEach(a => { a.tight = Math.min(1, b / 3); });
    for (let i = 0; i < now.length;) {
      // quiet moves happen together. Anything that matters gets the stage to itself.
      const together = [];
      while (i < now.length && QUIET.has(now[i].type)) together.push(now[i++]);
      if (together.length) { world.camera.relax(); await Promise.all(together.map(e => cue(world, hud, e, tally))); await world.clock.wait(90); continue; }
      // the cue decides when the words appear, so they never spoil the outcome
      const e = now[i++]; let told = false;
      const tell = () => { if (!told) { told = true; hud.tell(e); } };
      await cue(world, { ...hud, tell }, e, tally);
      tell();
      tally.sync(e);
    }
  }
  settle(world);
}

// An event nobody wrote a cue for is skipped, not fatal, so rules can grow before their cue exists.
async function cue(world, hud, e, tally) {
  await (CUES[e.type] || (() => world.clock.wait(200)))(world, e, hud, tally);
  if (e.worked !== undefined) world.get(e.key).worked = e.worked;      // how worked up it is now shows in its body
  if (e.might) hud.might(e.might);
}

export function settle(world) {
  world.camera.relax();
  for (const a of world.actors.values()) { a.state = null; a.tight = 0; a.held = false; if (!a.air) a.z = 0; }
}
