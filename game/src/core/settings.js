// The player's choices, remembered between visits. Anyone can listen for changes.
const KEY = 'beast-hunter-settings';
const DEFAULTS = {
  language: null,   // the browser's, until the player chooses one
  speed: 'normal',
  volume: 0.7,
  muted: false,
  screen: 'auto',   // which way the game is held: one of WAYS in screen.js
  body: true,       // body language. Off means every bison stands and moves the same
  words: true,      // text on the map and in the message strip
  all: false,       // play with every beast, also the ones that haven't been caught
};
export const SPEEDS = { slow: 0.6, normal: 1, fast: 2 };

export function createSettings(store = globalThis.localStorage) {
  let saved = {};
  try { saved = JSON.parse(store?.getItem(KEY)) || {}; } catch { /* private window */ }
  const values = { ...DEFAULTS, ...saved }, listeners = new Set();
  if (!SPEEDS[values.speed]) values.speed = 'normal';
  return {
    get: k => values[k],
    set(k, v) {
      values[k] = v;
      try { store?.setItem(KEY, JSON.stringify(values)); } catch { /* private window */ }
      listeners.forEach(f => f(k, v));
    },
    listen(f) { listeners.add(f); },
    calm: () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,   // no shaking or zooming
  };
}
