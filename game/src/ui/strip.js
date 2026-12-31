// The five turns of a round of the training, as a strip that moves from one turn to the next. The one in the middle is seen whole, with everybody in it, and the
// ones beside it look in from the edges. Whoever has played turns into the symbol of what it did. When the game stops it can be swiped, and a tapped symbol is done again.
import { DUMMY, SPAR, TUNE } from '../rules/index.js';
import { text } from '../text/index.js';
import { icon } from './icons.js';
import { move, play } from './moves.js';
import { screen } from '../core/screen.js';

const wait = ms => new Promise(r => setTimeout(r, ms)), clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const BEATS = [...Array(TUNE.beats).keys()], END = TUNE.beats - 1;
const SLIDE = 340, AGAIN = 2100, STILL = 6, FLICK = { ms: 260, far: 24 };      // how long it takes to the next turn, and what was tapped is shown for. How far a finger moves in a tap, and what is a flick
export const zoomOf = kind => (kind === 'dummy' ? 0.72 : 1);

// where a finger that has moved that far leaves it, in turns. Beyond the ends it gives in, but less and less
export const dragged = (from, far, pitch) => { const k = from - far / pitch, on = clamp(k, 0, END); return on + (k - on) / 3; };
// and the turn it stops at once it is let go: the nearest, or the next one after a flick
export function landing(from, far, pitch, ms) {
  const k = clamp(Math.round(from - far / pitch), 0, END);
  return k === from && ms < FLICK.ms && Math.abs(far) > FLICK.far ? clamp(from - Math.sign(far), 0, END) : k;
}

// box: where it is. word: writes something that is said again in another language. pair: draws the cards of what somebody did, see ui/training.js
export function createStrip({ box, portraits, beep, word, pair, calm }) {
  const [title, film, card] = box.children, slots = () => [...box.querySelectorAll('li')], places = () => [...box.querySelectorAll('i')], place = (b, key) => box.querySelector(`li[data-b="${b}"] i[data-key="${key}"]`);
  let at = 0, live = -1, free = false, swiped = false, drag = null, hiding, kinds = {}, why = new Map();      // the turn in the middle, the one being played, who is who, and what each symbol was: { list, join }

  const look = k => { film.firstChild?.style.setProperty('--i', k); slots().forEach((li, b) => li.classList.toggle('view', b === clamp(Math.round(k), 0, END))); };
  const go = b => { at = b; look(b); };
  const quiet = () => { clearTimeout(hiding); card.hidden = true; card.replaceChildren(); places().forEach(e => e.classList.remove('again')); };
  function again(e) {
    const { list, join } = why.get(e); quiet(); pair(card, list, join); card.hidden = false; e.classList.add('again'); play(e.firstChild); beep('blip'); hiding = setTimeout(quiet, AGAIN);
  }

  // --- by hand ---
  box.onpointerdown = e => {
    if (!free || drag || e.button > 0) return;
    const [a, b] = slots(); if (!b) return;
    drag = { id: e.pointerId, x: screen.at(e).x, from: at, pitch: b.offsetLeft - a.offsetLeft, chip: e.target.closest('i'), slot: e.target.closest('li'), t: e.timeStamp, far: 0, moved: false };
    box.setPointerCapture(e.pointerId);
  };
  box.onpointermove = e => {
    if (e.pointerId !== drag?.id) return;
    drag.far = screen.at(e).x - drag.x; if (!drag.moved && Math.abs(drag.far) < STILL) return;
    if (!drag.moved) { drag.moved = swiped = true; quiet(); box.classList.add('held'); }
    look(dragged(drag.from, drag.far, drag.pitch));
  };
  const drop = e => {
    if (e.pointerId !== drag?.id) return;
    const { from, far, pitch, chip, slot, t, moved } = drag; drag = null; box.classList.remove('held');
    if (moved) { const to = e.type === 'pointerup' ? landing(from, far, pitch, e.timeStamp - t) : from; if (to !== from) beep('tap', 0.6); return go(to); }
    if (e.type !== 'pointerup' || !slot) return;
    if (+slot.dataset.b !== at) strip.turn(+slot.dataset.b - at); else if (why.has(chip)) again(chip);
  };
  box.onpointerup = box.onpointercancel = drop;

  const strip = {
    // list: [{ key, kind }], everybody who has a turn, in order. The two that aren't yours are smaller
    draw(list) {
      quiet(); why = new Map(); live = -1; kinds = Object.fromEntries(list.map(x => [x.key, x.kind]));
      box.className = `n${list.filter(x => ![SPAR, DUMMY].includes(x.key)).length}${list.length ? '' : ' off'}`; free = false; drag = null;
      film.innerHTML = `<ol>${BEATS.map(b => `<li data-b="${b}"><em>${b + 1}</em><div>${list.map(({ key }) => `<i data-key="${key}" class="${key === SPAR ? 'other spar' : key === DUMMY ? 'other' : ''}"><canvas></canvas></i>`).join('')}</div></li>`).join('')}</ol>`;
      word(title, () => text.TRAINS.order); go(0);
      for (const e of places()) { const kind = kinds[e.dataset.key]; portraits.show(e.firstChild, kind, { zoom: zoomOf(kind), near: true, wild: kind === 'sparring' }); }
    },
    // Whose turn is when. slow: in the middle of the screen, the first turn one by one, and then all of them in the order they are going to move. ok: whether it is still wanted
    async order(list, { slow, ok }) {
      strip.draw(list); const { classList } = box;
      if (!slow) {
        classList.add('quick'); beep('whoosh', 0.5);
        for (const { key } of list) { for (const b of BEATS) place(b, key).classList.add('in'); beep('tap', 0.5); await wait(80); if (!ok()) return; }
        await wait(180); if (ok()) classList.remove('quick'); return;
      }
      classList.add('look'); beep('whoosh', 0.6); await wait(420); if (!ok()) return;
      for (const { key } of list) { place(0, key).classList.add('in'); beep('tap', 0.8); await wait(260); if (!ok()) return; }
      for (const b of BEATS.slice(1)) { for (const { key } of list) place(b, key).classList.add('in'); beep('tap', 0.6); await wait(90); if (!ok()) return; }
      await wait(260); if (!ok()) return;
      for (const b of BEATS) {
        strip.beat(b); beep('blip', 0.35); if (b) await wait(SLIDE * 0.7); if (!ok()) return;
        for (const { key } of list) { const e = place(b, key); e.classList.add('hop'); await wait(list.length < 4 ? 170 : 100); if (!ok()) return; e.classList.remove('hop'); }
      }
      strip.beat(-1); go(0); await wait(SLIDE); if (ok()) classList.remove('look');
    },
    // the turn that begins, and it goes to the middle. -1: none of them any more, and it stays where it was
    beat(b) { live = b; quiet(); slots().forEach((li, i) => { li.classList.toggle('now', i === b); li.classList.toggle('past', i < b); }); if (b >= 0) go(b); },
    acts(b, key, v) { place(b, key)?.classList.toggle('acts', v); },
    // what somebody did stays on its turn, as its symbol. trait: one of the wild area's cards, if it is one. how: what the dummy did, and only being tazed can be seen there
    stamp(b, key, trait, how) {
      const e = place(b, key); if (!e || e.dataset.did) return;
      e.dataset.did = trait ?? how ?? 'other'; e.classList.add(trait ? 'card' : 'plain');
      if (trait) { e.firstChild.outerHTML = move(trait); play(e.firstChild); strip.because(b, key, [{ id: key, kind: kinds[key], trait }], undefined, true); }
      if (how === 'fizz') { portraits.show(e.firstChild, 'dummy', { zoom: zoomOf('dummy'), tazed: true }); e.classList.add('zap'); e.insertAdjacentHTML('beforeend', icon('taze')); }
      if (!calm()) e.animate([{ scale: 1.5 }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
    },
    // what is shown when its symbol is tapped. weak: only if there is nothing better to say about it
    because(b, key, list, join, weak) { const e = place(b, key); if (e && !(weak && why.has(e))) why.set(e, { list, join }); },
    tie(b, keys, list) { for (const k of keys) { place(b, k)?.classList.add('tied'); strip.because(b, k, list); } },
    // a number on somebody's turn, which adds up. won: it is bravery
    number(b, key, n, won) {
      const e = place(b, key); if (!e) return;
      const u = e.querySelector('u') ?? e.appendChild(document.createElement('u')); u.className = won ? 'won' : ''; u.dataset.n = won ? n : (+u.dataset.n || 0) + n; u.textContent = (won ? '+' : '') + u.dataset.n;
    },
    // whether it can be swiped. When it no longer can, it goes back to the turn being played
    free(v) { free = v; box.classList.toggle('free', v); if (!v) { drag = null; box.classList.remove('held'); quiet(); if (live >= 0) go(live); } },
    // one turn forward or back
    turn(by) { if (!free) return; const to = clamp(at + by, 0, END); if (to === at) return; swiped = true; quiet(); beep('tap', 0.6); go(to); },
    // it moves a little, so it can be seen that it can be moved. Whoever has swiped it once knows
    nudge() { if (free && !swiped && !calm()) film.firstChild.animate([{ transform: 'none' }, { transform: 'translateX(34px)', offset: 0.35 }, { transform: 'none' }], { duration: 620, easing: 'ease-in-out' }); },
    off() { strip.draw([]); },
    // where it ends, which is the same through the whole round
    get end() { return box.offsetTop + box.offsetHeight; },
  };
  return strip;
}
