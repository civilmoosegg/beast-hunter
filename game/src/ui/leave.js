// Asks before a match that is being played is dropped. Whoever is behind it waits while it is up, and so does the race's page.
import { text } from '../text/index.js';

export function createLeave(sound) {
  const box = document.createElement('div');
  box.id = 'leave'; box.hidden = true; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-labelledby', 'leave-ask');
  box.innerHTML = '<div><h2 id="leave-ask"></h2><button class="stay"></button><button class="go"></button></div>';
  document.body.append(box);
  const [title, stay, go] = box.firstChild.children;
  let then = null;
  const close = yes => { const run = then; then = null; box.hidden = true; sound.play(yes ? 'back' : 'tap'); if (yes) run?.(); };
  stay.onclick = () => close(false); go.onclick = () => close(true);
  box.onclick = e => { if (e.target === box) close(false); };
  // no key reaches the game behind it
  addEventListener('keydown', e => { if (box.hidden) return; e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); close(false); } }, { capture: true });
  return {
    get up() { return !box.hidden; },
    // leave: done only if the player says so
    ask(leave) { then = leave; title.textContent = text.UI.leaving; stay.textContent = text.UI.stay; go.textContent = text.UI.leave; box.hidden = false; sound.play('tap'); stay.focus(); },
  };
}
