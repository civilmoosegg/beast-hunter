// Choosing the herd and the squad. One stage shows what a beast does: the one you point at, or each of them in turn.
import { ROSTER, TUNE } from '../rules/index.js';
import { NAMES, ABOUT, HERDS, GOAL, short } from './text.js';
import { icon } from './icons.js';

const $ = id => document.getElementById(id);
const SQUAD = TUNE.bring;

export function createSetup({ portraits, sound, demo, calm, onStart }) {
  let herd = 0, squad = [], waiting = 0;
  const cards = () => [...$('roster').children];
  const sync = () => {
    [...$('herds').children].forEach((b, i) => b.setAttribute('aria-pressed', i === herd));
    cards().forEach((b, i) => b.setAttribute('aria-pressed', squad.includes(ROSTER[i].id)));
    const left = SQUAD - squad.length, b = $('start');
    b.disabled = left > 0; b.setAttribute('aria-label', left ? `Pick ${left} more` : 'Start the fight');
    b.innerHTML = `<span>${left ? 'Pick' : 'Fight'}</span><i class="slots">${Array.from({ length: SQUAD }, (_, n) => `<u class="${n < squad.length ? '' : 'out'}"></u>`).join('')}</i>`;
  };

  // --- the stage ---
  function watch(kind, o) {
    clearTimeout(waiting);
    demo.show(kind, o);
    cards().forEach((b, i) => b.classList.toggle('now', ROSTER[i].kind === demo.kind));
  }
  // nobody has touched anything yet: each beast has its turn
  const tour = i => watch(ROSTER[i % ROSTER.length].kind, { times: 1, then: () => tour(i + 1) });

  $('goal-title').textContent = GOAL.title;
  $('goal-pips').innerHTML = '<i></i>'.repeat(TUNE.breaks[1]); $('goal-pips').setAttribute('aria-label', GOAL.times);
  $('goal-about').textContent = `${GOAL.about} ${GOAL.how}`;
  $('herds').innerHTML = HERDS.map((h, i) => `<button data-i="${i}" aria-label="${h.name}. ${h.about}"><span>${'<canvas></canvas>'.repeat(TUNE.field)}</span><b>${h.name}</b></button>`).join('');
  [...$('herds').children].forEach((b, i) => b.querySelectorAll('canvas').forEach((c, n) => (HERDS[i].of ? portraits.show(c, HERDS[i].of[n]) : portraits.show(c, 'restless', { wild: true }))));
  $('roster').innerHTML = ROSTER.map(b => `<button data-id="${b.id}" aria-label="${NAMES[b.kind]}. ${ABOUT[b.kind]}"><canvas></canvas><b>${short(b.kind)}</b>${icon('yes')}</button>`).join('');
  cards().forEach((b, i) => portraits.show(b.firstChild, ROSTER[i].kind));

  $('herds').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { herd = +b.dataset.i; sound.play('tap'); sync(); } };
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
  $('start').onclick = () => onStart({ herd: HERDS[herd].of, squad: [...squad] });
  sync();
  return { show(v) { $('setup').hidden = !v; clearTimeout(waiting); demo.stop(); if (v) { if (calm()) watch(ROSTER[0].kind, { times: 1 }); else tour(0); } } };
}
