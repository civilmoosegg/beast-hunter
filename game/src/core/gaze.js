// Observing a beast in the wild area: holding on to it fills a bar, and once it is full the player is observing it until the bar runs out.
// Only time and who is being held. It knows nothing about beasts, the page or the rules. In milliseconds.
import { clamp } from './math.js';

export const GAZE = {
  fill: 5000,      // holding on to one, from nothing to full
  fade: 15000,     // and back to nothing when it got away
  last: 26000,     // the same once it is being observed
  turn: 380,       // how long another one has to be held before letting go of this one, so nobody is lost to a slip of the finger
};

export function createGaze() {
  let key = null, level = 0, on = false, other = 0;
  const g = {
    get key() { return key; }, get level() { return level; },
    get on() { return on; },      // it is being observed
    drop() { key = null; level = other = 0; on = false; },
    // held: who the player is holding on to right now, or null. Returns 'full' when it starts to be observed, and 'lost' when nobody is any more
    update(dt, held) {
      if (held && held !== key) {
        other += dt;
        if (key && other < GAZE.turn) return null;
        g.drop(); key = held;
      }
      if (!key) return null;
      if (held === key) {
        other = 0; level = clamp(level + dt / GAZE.fill);
        if (level < 1 || on) return null;
        on = true; return 'full';
      }
      if (!held) other = 0;
      level = clamp(level - dt / (on ? GAZE.last : GAZE.fade));
      if (level) return null;
      g.drop(); return 'lost';
    },
  };
  return g;
}
