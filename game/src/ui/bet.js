// Investigating is a bet: beside the beast appears a small picture of each kind it could be, with a sign of what that kind does.
// The one that is pressed stays there while the ship looks, and then it is judged right in place, so nobody can miss a mistake.
import { TUNE } from '../rules/index.js';
import { text } from '../text/index.js';
import { icon } from './icons.js';
import { screen } from '../core/screen.js';

export function createBet({ box, settings, portraits, say }) {
  const SIGN = 48;      // room for how it went, under the pictures
  let is = '', beside = null;      // whether they are next to the beast and not below it. It is decided once, so they never jump
  const button = kind => box.querySelector(`[data-say="${kind}"]`), stamp = (b, sign, how) => { b.classList.add(how); b.querySelector('i').innerHTML = icon(sign); };
  box.onclick = e => { const b = e.target.closest('[data-say]'); if (b) say(b.dataset.say); };
  return {
    // kinds: what it could be. was: the name it has, if any
    open(key, kinds, was) {
      const now = [key, was, ...kinds].join(); if (now === is) return;
      is = now; beside = null; box.className = ''; box.hidden = false;
      box.innerHTML = kinds.map(k => `<button data-say="${k}" class="${k === was ? 'was' : ''}" aria-label="${text.NAMES[k]}" title="${text.SHORT[k]}"><canvas></canvas><i>${icon(k)}</i></button>`).join('');
      box.querySelectorAll('canvas').forEach((c, i) => portraits.show(c, kinds[i], { near: true }));
    },
    close() { is = ''; box.hidden = true; },
    // that is what the player says it is, and now the ship finds out
    lay(kind) { box.className = 'laid'; box.querySelectorAll('button').forEach(b => { b.disabled = true; b.classList.toggle('mine', b.dataset.say === kind); }); },
    // e: the event that says what it was
    judge({ as, kind, right }) {
      if (box.hidden) return;
      box.classList.add('judged', right ? 'right' : 'wrong'); stamp(button(as), right ? 'yes' : 'no', right ? 'true' : 'false');
      if (!right && button(kind)) stamp(button(kind), 'yes', 'true');
      // what is won shows on the dial. What isn't, only here: crossed out
      const says = (settings.get('words') ? `<span>${right ? text.CAME.right : text.CAME.wrong}</span>` : '') + (right ? '' : `<s>+${TUNE.prize}</s>`);
      if (says) box.insertAdjacentHTML('beforeend', `<em>${says}</em>`);
    },
    focus() { box.querySelector('button')?.focus(); },
    // at: where the beast is on the screen, as { x, top, bottom, half }. Below it if there is room, and otherwise beside it. room: the part of the window that is free
    place({ x, top, bottom, half }, room) {
      const w = box.offsetWidth, h = box.offsetHeight, within = (v, a, b) => Math.max(a, Math.min(v, Math.max(a, b))), low = room.bottom - (box.classList.contains('laid') ? SIGN : 0);
      beside ??= bottom + h > low;
      const left = !beside ? x - w / 2 : x > screen.w / 2 ? x - half - w : x + half;
      box.style.transform = `translate(${Math.round(within(left, 8, screen.w - w - 8))}px,${Math.round(within(beside ? (top + bottom - h) / 2 : bottom, room.top, low - h))}px)`;
    },
    get opened() { return !box.hidden; },
  };
}
