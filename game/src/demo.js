// Shows what a beast does on a small stage of its own, over and over: the demos in rules/demos.js, performed like any round.
// It is silent and has no words.
import { demo, TUNE } from './rules/index.js';
import { Clock } from './core/clock.js';
import { createWorld } from './view/world.js';
import { createStage } from './view/stage.js';
import { playback } from './cues/index.js';

const QUIET = { play() {}, hush() {} }, HUD = { beat() {}, tell() {}, bravery() {}, broke() {}, might() {}, judge() {} };
const PLAIN = { get: k => k === 'body', calm: () => true };       // body language on, words off, and the camera stays still

export function createDemo(canvas) {
  const clock = new Clock(), world = createWorld({ clock, sound: QUIET, settings: PLAIN, area: 'clearing', small: true }), stage = createStage(canvas, world, { ground: 'clearing' });
  let turn = 0, on = null;

  function set(d) {
    world.clear();
    for (const c of d.cast) { const a = world.add(c); a.missing = 1 - d.before.pool[1 - c.side] / TUNE.max[1 - c.side]; a.rest = 1e9; }
    world.dials.shows = (side, at) => side === 1 || (d.keeps && at?.key === d.star);      // what it wins for you, if that is what it is brought for
    const xs = d.frame.map(p => world.spot(p).x), ys = d.frame.map(p => world.spot(p).y);
    world.camera.bounds = { left: Math.min(...xs) - 98, right: Math.max(...xs) + 98, top: Math.min(...ys) - 150, bottom: Math.max(...ys) + 52 };
  }
  async function play(kind, times, then) {
    const me = ++turn, d = demo(kind);
    on = kind;
    for (let n = 0; n < times; n++) {
      set(d); canvas.classList.remove('out');
      stage.board.outlook = d.aim && { from: d.aim.from, kind, lines: [d.aim.line], rings: [], hits: [d.aim.line.length - 1], spots: [], moves: true };
      await clock.wait(d.aim ? 1250 : d.keeps ? 800 : 450);
      stage.board.outlook = null;
      await playback(world, HUD, d.events, d.before);
      await clock.wait(650);
      canvas.classList.add('out');
      await clock.wait(200);
    }
    if (me === turn) { on = null; then?.(); }
  }
  return {
    get kind() { return on; }, world, clock,
    // then: called when it has been shown `times` times. Starting another one, or stopping, forgets it
    show(kind, { times = Infinity, then } = {}) { if (kind !== on) play(kind, times, then); },
    stop() { turn++; on = null; world.clear(); },
    update(real) { if (on && canvas.clientWidth) { world.update(clock.tick(real), real); stage.draw(); } },
  };
}
