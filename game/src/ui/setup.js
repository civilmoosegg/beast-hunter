// Choosing the herd and the squad. One stage shows what a beast does: the one you point at, or each of them in turn.
import { ROSTER, OFFERED, TUNE, WILDS } from '../rules/index.js';
import { text } from '../text/index.js';
import { icon, sign } from './icons.js';

const $ = id => document.getElementById(id);
const SQUAD = TUNE.bring;
const HERDS = [{ id: 'each', of: ['restless', 'wary', 'dominant'] }, { id: 'unknown', of: null }];       // null: at random

// owns: whether the player can bring a kind    roam: goes to the wild area
export function createSetup({ portraits, visitor, sound, demo, calm, owns, onStart, roam }) {
  const levels = OFFERED;
  let herd = 0, level = 0, squad = [], waiting = 0; const drawn = [];      // drawn: whether each card shows its beast, or a wild one
  const cards = () => [...$('roster').children];
  const sync = () => {
    [...$('herds').children].forEach((b, i) => b.setAttribute('aria-pressed', i === herd));
    [...$('levels').children].forEach((b, i) => b.setAttribute('aria-pressed', i === level));
    squad = squad.filter(id => owns(ROSTER.find(b => b.id === id).kind));
    const mine = ROSTER.filter(b => owns(b.kind)), few = mine.length < WILDS.squad;
    cards().forEach((b, i) => {
      const { id, kind } = ROSTER[i], has = owns(kind);
      b.setAttribute('aria-pressed', squad.includes(id)); b.disabled = !has; b.setAttribute('aria-label', has ? `${text.NAMES[kind]}. ${text.ABOUT[kind]}` : text.WILDS.unknown); b.querySelector('b').textContent = has ? text.SHORT[kind] : '?';
      if (drawn[i] !== has) { drawn[i] = has; portraits.show(b.firstChild, kind, { wild: !has }); }
    });
    $('setup').classList.toggle('few', few);
    $('roam').innerHTML = `${icon('scan')}<span>${text.WILDS.roam}</span>${few ? `<i class="slots">${Array.from({ length: WILDS.squad }, (_, n) => `<u class="${n < mine.length ? '' : 'out'}"></u>`).join('')}</i>` : ''}`;
    $('roam').setAttribute('aria-label', few ? `${text.WILDS.roam}. ${text.WILDS.need(mine.length, WILDS.squad)}` : text.WILDS.roam);
    const left = SQUAD - squad.length, b = $('start'); b.hidden = few;
    b.disabled = left > 0; b.setAttribute('aria-label', left ? text.MORE.pick(left) : text.UI.begin);
    b.innerHTML = `<span>${left ? text.UI.pick : text.UI.fight}</span><i class="slots">${Array.from({ length: SQUAD }, (_, n) => `<u class="${n < squad.length ? '' : 'out'}"></u>`).join('')}</i>`;
  };

  // --- the stage ---
  function watch(kind, o) {
    clearTimeout(waiting);
    demo.show(kind, o);
    cards().forEach((b, i) => b.classList.toggle('now', ROSTER[i].kind === demo.kind));
  }
  // nobody has touched anything yet: each beast has its turn
  const tour = i => { const mine = ROSTER.filter(b => owns(b.kind)); if (mine.length) watch(mine[i % mine.length].kind, { times: 1, then: () => tour(i + 1) }); };

  $('goal-pips').innerHTML = '<i></i>'.repeat(TUNE.breaks[1]);
  $('herds').innerHTML = HERDS.map((h, i) => `<button data-i="${i}"><span>${'<canvas></canvas>'.repeat(TUNE.field)}</span><b></b></button>`).join('');
  [...$('herds').children].forEach((b, i) => b.querySelectorAll('canvas').forEach((c, n) => (HERDS[i].of ? portraits.show(c, HERDS[i].of[n]) : portraits.show(c, 'restless', { wild: true }))));
  $('levels').innerHTML = levels.map((_, i) => `<button data-i="${i}"><b></b><i>${icon('hit').repeat(i + 1)}</i></button>`).join('');       // the harder, the more claws
  $('levels').hidden = levels.length < 2;
  $('roster').innerHTML = ROSTER.map(b => `<button data-id="${b.id}"><canvas></canvas>${sign(b.kind)}<b></b>${icon('yes')}</button>`).join('');
  // the words, again for each language
  function write() {
    const { GOAL } = text, put = (b, name, about) => { b.querySelector('b').textContent = name; b.setAttribute('aria-label', about); };
    $('goal-title').textContent = GOAL.title; $('goal-pips').setAttribute('aria-label', GOAL.times); $('goal-about').textContent = `${GOAL.about} ${GOAL.how}`;
    [...$('herds').children].forEach((b, i) => { const { name, about } = text.HERDS[HERDS[i].id]; put(b, name, `${name}. ${about}`); });
    [...$('levels').children].forEach((b, i) => { const { name, about } = text.LEVELS[levels[i]]; put(b, name, `${name}. ${about}`); b.title = about; });
    sync();
  }

  $('herds').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { herd = +b.dataset.i; sound.play('tap'); sync(); } };
  $('levels').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { level = +b.dataset.i; sound.play('tap'); sync(); } };
  $('roster').onclick = e => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const { id, kind } = ROSTER.find(x => x.id === b.dataset.id);
    watch(kind);
    if (squad.includes(id)) squad = squad.filter(x => x !== id); else if (squad.length < SQUAD) squad = [...squad, id]; else return;
    sound.play(squad.includes(id) ? 'place' : 'tap', { power: 0.6 }); sync();
  };
  // a pointer that only passes over a card on its way doesn't start anything
  const point = e => { const b = e.target.closest?.('[data-id]'); clearTimeout(waiting); if (b && e.pointerType !== 'touch') waiting = setTimeout(() => watch(ROSTER.find(x => x.id === b.dataset.id).kind), 160); };
  $('roster').onpointerover = point; $('roster').onpointerleave = () => clearTimeout(waiting);
  $('roster').onfocusin = e => { if (e.target.matches(':focus-visible')) watch(ROSTER.find(x => x.id === e.target.dataset.id).kind); };
  $('roam').onclick = roam;
  $('start').onclick = () => onStart({ herd: HERDS[herd].of, squad: [...squad], level: levels[level] });
  return { write, update: visitor.update, show(v) { $('setup').hidden = !v; clearTimeout(waiting); demo.stop(); if (v) { sync(); if (calm()) { const first = ROSTER.find(b => owns(b.kind)); if (first) watch(first.kind, { times: 1 }); } else tour(0); } } };
}
