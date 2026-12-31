// The game is horizontal, and this asks for it without words: a phone, with the game lying in it as it is right now, turns until the beast stands.
// It covers everything while the phone is upright. A tap takes it away too, for a phone that never says it was turned, and then it doesn't come back
// until the phone has been horizontal.
import { screen } from '../core/screen.js';
import { text } from '../text/index.js';
const SEEN = 'beast-hunter-tilt';      // remembered between the pages of a visit

// on: told when it comes and when it goes, because nothing should go on behind it
export function createTilt({ portraits, on = () => {} }) {
  const box = document.createElement('button'); box.id = 'tilt'; box.type = 'button'; box.hidden = true;
  box.innerHTML = '<svg viewBox="-100 -100 200 200" aria-hidden="true"><path d="M52-72A89 89 0 0 0-52-72M-52 72A89 89 0 0 0 52 72"/><path class="tip" d="M-66-61l9-24 17 21zM66 61l-9 24-17-21z"/></svg><span class="phone"><canvas></canvas></span>';
  document.body.append(box);
  let up = false;
  const keep = v => { try { if (v) sessionStorage.setItem(SEEN, 1); else sessionStorage.removeItem(SEEN); } catch { /* private window */ } };
  const seen = () => { try { return !!sessionStorage.getItem(SEEN); } catch { return false; } };
  function show(v) {
    if (v === up) return;
    up = v; box.getAnimations().forEach(a => a.cancel());
    if (v) { box.hidden = false; box.setAttribute('aria-label', text.UI.turn); portraits.show(box.querySelector('canvas'), 'restless', { wild: true, zoom: 0.92 }); }
    else box.animate({ opacity: [1, 0] }, { duration: 220 }).finished.then(() => { box.hidden = true; }, () => {});
    on(v);
  }
  box.onclick = () => { keep(true); show(false); };
  return {
    get up() { return up; },
    // the window changed
    fit() { if (!screen.turned) keep(false); show(screen.turned && !seen()); },
  };
}
