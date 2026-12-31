// The screen around the stampede: how brave yours are, whom to place, the tools, and how it ended. It shows what it is told and reports what is clicked.
import { stampede as rules, kindOf } from '../rules/index.js';
import { screen } from '../core/screen.js';
import { text } from '../text/index.js';
import { icon, sign } from './icons.js';

const $ = id => document.getElementById(id), { STAMPEDE, HANDS } = rules;

// on: { pick(id), tool(name), begin(), again(), squad(), map() }
export function createStampedePanel({ portraits, on }) {
  let shown = null, ended = null, high = 0;      // the tallest the bar below has been, so the map never moves when it changes
  const again = (el, name) => { el.classList.remove('hit', 'gain', 'nudge'); void el.offsetWidth; el.classList.add(name); };
  const panel = {
    show(v) { $('run').hidden = !v; $('ended').hidden = true; high = 0; ended = shown = null; if (!v) { panel.team(null); panel.kit(null); } },
    say(t) { $('hears').textContent = t; },
    brave(n, { quiet } = {}) {
      const el = $('nerve'); el.querySelector('.num').textContent = n; el.querySelectorAll('.bar i').forEach(i => { i.style.width = n / STAMPEDE.bravery * 100 + '%'; });
      el.classList.toggle('low', n <= STAMPEDE.bravery / 5); if (!quiet && shown !== null && n !== shown) again(el, n < shown ? 'hit' : 'gain'); shown = n;
    },
    // p: { mine: who is already somewhere, hand: who is next }. Nothing once they are all placed
    team(squad, p) {
      $('five').innerHTML = p ? squad.map(id => { const kind = kindOf(id); return `<button data-id="${id}" class="${id === p.hand ? 'on' : ''}" aria-pressed="${id in p.mine}" aria-label="${text.NAMES[kind]}"><canvas></canvas>${sign(kind)}<b>${text.SHORT[kind]}</b></button>`; }).join('') : '';
      if (!p) return void ($('dash').hidden = true);
      [...$('five').children].forEach((b, i) => portraits.show(b.firstChild, kindOf(squad[i]), { near: true }));
      const left = squad.filter(id => !(id in p.mine)).length, go = $('dash');
      $('below').className = ''; go.hidden = false; go.disabled = left > 0; go.setAttribute('aria-label', left ? text.MORE.place(left) : text.UI.start);
      go.innerHTML = `<span>${text.UI.start}</span><i class="slots">${squad.map((_, n) => `<u class="${n < squad.length - left ? '' : 'out'}"></u>`).join('')}</i>`;
    },
    // v: { tool, ready }. ready: the first tap of a finger has shown what it would do, so the button does it
    kit(s, v) {
      if (!v) { $('means').innerHTML = ''; $('dash').hidden = true; return; }
      $('below').className = 'visit';
      $('means').innerHTML = Object.keys(HANDS).map(t => `<button data-tool="${t}" aria-pressed="${t === v.tool}" aria-label="${text.STAMPEDE.use[t]}" ${s.used[t] ? 'disabled' : ''}>${icon(t)}<b>${text.STAMPEDE.tool[t]}</b></button>`).join('');
      const go = $('dash'); go.hidden = go.disabled = false; go.setAttribute('aria-label', v.ready ? text.STAMPEDE.tool[v.tool] : text.UI.on); go.classList.toggle('does', !!v.ready);
      go.innerHTML = v.ready ? `<span>${text.STAMPEDE.tool[v.tool]}</span>` : `<span>${text.UI.on}</span>`;
    },
    nudge() { for (const b of $('five').children) again(b, 'nudge'); },
    end(won) {
      ended = won; const el = $('ended');
      el.innerHTML = `<h2>${won ? text.STAMPEDE.won : text.STAMPEDE.lost}</h2><div><button class="go" data-does="again">${icon('again')}${text.UI.again}</button><button data-does="squad" aria-label="${text.UI.squad}" title="${text.UI.squad}">${icon('back')}</button><button data-does="map" aria-label="${text.UI.menu}" title="${text.UI.menu}">${icon('map')}</button></div>`;
      el.hidden = false;
    },
    words() { if (ended !== null) panel.end(ended); },
    insets() { const { columns } = screen; high = Math.max(high, $('below').offsetHeight); return columns ?? { top: screen.box($('nerve')).bottom + 4, bottom: Math.max(24, high + 18) }; },
  };
  $('five').onclick = e => { const b = e.target.closest('[data-id]'); if (b) on.pick(b.dataset.id); };
  $('means').onclick = e => { const b = e.target.closest('[data-tool]'); if (b) on.tool(b.dataset.tool); };
  $('dash').onclick = () => on.begin();
  $('ended').onclick = e => { const b = e.target.closest('[data-does]'); if (b) on[b.dataset.does](); };
  return panel;
}
