// Choosing the herd and the squad.
import { ROSTER, TUNE } from '../rules/index.js';
import { NAMES, ABOUT, HERDS, GOAL } from './text.js';

const $ = id => document.getElementById(id);
const SQUAD = TUNE.bring;

export function createSetup({ portraits, sound, onStart }) {
  let herd = 0, squad = [];
  const sync = () => {
    [...$('herds').children].forEach((b, i) => b.setAttribute('aria-pressed', i === herd));
    [...$('roster').children].forEach((b, i) => b.setAttribute('aria-pressed', squad.includes(ROSTER[i].id)));
    const left = SQUAD - squad.length;
    $('start').disabled = left > 0; $('start').textContent = left ? `Pick ${left} more` : 'Start the fight';
  };
  for (const k of ['title', 'about', 'pick', 'how']) $('goal-' + k).textContent = GOAL[k];
  $('herds').innerHTML = HERDS.map((h, i) => `<button data-i="${i}"><b>${h.name}</b><small>${h.about}</small></button>`).join('');
  $('roster').innerHTML = ROSTER.map(b => `<button data-id="${b.id}"><canvas></canvas><span><b>${NAMES[b.kind]}</b>${ABOUT[b.kind]}</span></button>`).join('');
  [...$('roster').children].forEach((b, i) => portraits.show(b.firstChild, ROSTER[i].kind));
  $('herds').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { herd = +b.dataset.i; sound.play('tap'); sync(); } };
  $('roster').onclick = e => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const id = b.dataset.id;
    if (squad.includes(id)) squad = squad.filter(x => x !== id); else if (squad.length < SQUAD) squad = [...squad, id]; else return;
    sound.play(squad.includes(id) ? 'place' : 'tap', { power: 0.6 }); sync();
  };
  $('start').onclick = () => onStart({ herd: HERDS[herd].of, squad: [...squad] });
  sync();
  return { show(v) { $('setup').hidden = !v; } };
}
