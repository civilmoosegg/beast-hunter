// Observing a beast in the wild area: holding on to it fills a bar, and once it is full the player is observing it until the bar runs out.
// Only time and who is being held. It knows nothing about beasts, the page or the rules. In milliseconds.
import { clamp } from './math.js';

export const GAZE = {
  fill: 5000,      // holding on to one, from nothing to full
  known: 2000,     // the same for one of a kind that has already been caught, so running into it costs little
  fade: 15000,     // and back to nothing when it got away
  last: 26000,     // the same once it is being observed
  turn: 1000,      // how long another one has to be held before letting go of this one. Until then its bar stays as it was, so nobody is lost to a slip
};

// known(key): whether that one is of a kind that has already been caught. It only shows while holding it
export function createGaze(known = () => false) {
  let key = null, level = 0, on = false, other = 0, next = null;
  const g = {
    get key() { return key; }, get level() { return level; },
    get on() { return on; },      // it is being observed
    // whoever is being held instead, and how close it is to taking its place, 0 to 1
    get next() { return next; }, get turning() { return next ? other / GAZE.turn : 0; },
    drop() { key = next = null; level = other = 0; on = false; },
    // held: who the player is holding on to right now, or null. Returns 'full' when it starts to be observed, and 'lost' when nobody is any more
    update(dt, held) {
      if (held && held !== key) {
        if (key) { if (held !== next) { next = held; other = 0; } other += dt; if (other < GAZE.turn) return null; }
        g.drop(); key = held;
      }
      if (!key) return null;
      if (held === key) {
        other = 0; next = null; level = clamp(level + dt / (known(key) ? GAZE.known : GAZE.fill));
        if (level < 1 || on) return null;
        on = true; return 'full';
      }
      other = 0; next = null;
      level = clamp(level - dt / (on ? GAZE.last : GAZE.fade));
      if (level) return null;
      g.drop(); return 'lost';
    },
  };
  return g;
}
