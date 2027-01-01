// The screen around the match: what each team has done, the round and its beats, whom to place, the three things the ship can do, and how it ended.
// It shows what it is told and reports what is clicked.
import { match as rules, kindOf, TUNE, boost } from '../rules/index.js';
import { screen } from '../core/screen.js';
import { text } from '../text/index.js';
import { weight } from '../view/points.js';
import { icon, sign } from './icons.js';

const $ = id => document.getElementById(id), { TOOLKIT, rested } = rules, DRAWN = { food: 'bait' };      // the drawing of each tool, if it has another name
// on: { pick(id), tool(name), begin(), again(), map() }
export function createMatchPanel({ portraits, on, calm }) {
  let ended = null, top = 0, high = 0, was = [0, 0], heart = [0, 0], drawn = '', gives = null, rolls = [0, 0];      // high: the tallest the bar below has been, so the map never moves when it changes. gives: what food would add to yours, while it is in hand
  const camps = () => [$('ours'), $('theirs')], jump = (e, to) => { if (!calm()) e.animate([{ scale: 1 }, { scale: to }, { scale: 1 }], { duration: 300, easing: 'ease-out' }); };
  const button = (says, off) => { const b = $('commit'); b.classList.remove('does'); b.hidden = !says; b.disabled = !!off; b.textContent = says ?? ''; };
  // a number that gets to another one little by little
  const roll = (side, e, from, to) => { const me = ++rolls[side], t0 = performance.now(), step = () => { if (me !== rolls[side]) return; const k = calm() ? 1 : Math.min(1, (performance.now() - t0) / 650); e.textContent = Math.round(from + (to - from) * k); if (k < 1) requestAnimationFrame(step); }; step(); };
  const panel = {
    homes: camps, result: () => $('outcome'),
    // only the map, while who plays is being chosen, and the way back to that
    peek(v) { $('match').hidden = !v; $('match').classList.toggle('peeks', v); if (v) { $('outcome').hidden = true; button(text.MATCH.choose); } },
    // what goes under the name of the last round: everything that whoever is placed is going to eat
    meal: n => `<u class="ate">${icon('bait').repeat(n)}</u>`,
    show(v) { $('match').hidden = !v; $('outcome').hidden = true; $('versus').hidden = false; $('match').classList.remove('peeks', 'last'); high = 0; ended = null; was = [0, 0]; heart = [0, 0]; rolls = rolls.map(n => n + 1); gives = null; panel.last = null; drawn = ''; for (const e of camps()) { e.classList.remove('feeds'); e.querySelectorAll('.more, .cut').forEach(x => x.remove()); e.querySelector('.num').textContent = e.querySelector('.heart').innerHTML = ''; } if (!v) { panel.team(null); panel.kit(null); $('faces').innerHTML = ''; } },
    say(t) { $('told').textContent = t; },
    // what each team has done to the dummy, and the bravery that is added to it
    score(done, brave) {
      camps().forEach((e, side) => {
        const n = e.querySelector('.num'), b = e.querySelector('.heart'), more = side ? 0 : gives ?? 0, to = done[side] + more, by = to - was[side]; if (by || n.textContent === '') { if (by < 0 || more) roll(side, n, was[side], to); else { rolls[side]++; n.textContent = to; } if (by) jump(n, by > 0 ? 1.2 + 0.7 * weight(by) : 0.75); was[side] = to; }
        if (heart[side] !== brave[side] || !b.textContent) { b.textContent = `+${brave[side]}`; if (brave[side]) jump(b, 1.25); heart[side] = brave[side]; } e.setAttribute('aria-label', text.MATCH.score(side, done[side], brave[side]));
      }); panel.last = [done, brave];
    },
    // the shot has taken this part of what a team had: how much, in so many words, and the number goes down
    loses(side, k) { const e = document.createElement('em'); e.className = 'cut'; e.textContent = `−${Math.round(k * 100)}%`; camps()[side].append(e); setTimeout(() => e.remove(), 1700); },
    // what yours would do with food, n more points, or null without it in hand
    preview(n) { if (n === gives) return; gives = n; $('ours').classList.toggle('feeds', n !== null); $('ours').querySelector('.more')?.remove(); if (n !== null) $('ours').insertAdjacentHTML('beforeend', `<em class="more">+${n}</em>`); if (panel.last) panel.score(...panel.last); },
    round(s) { const { rounds } = s.P; $('match').classList.toggle('last', s.round === rounds); $('when').setAttribute('aria-label', text.ROUND(s.round, rounds)); $('when').innerHTML = `<b>${s.round}<small>/${rounds}</small></b><i>${Array.from({ length: TUNE.beats }, (_, n) => `<u class="${n === TUNE.pause ? 'zap' : ''}"></u>`).join('')}</i>`; panel.faces(s, [[], []]); },
    beat(n) { [...$('when').querySelectorAll('u')].forEach((u, i) => { u.classList.toggle('now', i === n); u.classList.toggle('past', i < n); }); },
    // whose turn to place it is, or -1
    turn(side) { camps().forEach((e, i) => e.classList.toggle('on', i === side)); },
    // the six of the rival: who rests, and who is on the map
    faces(s, sides) {
      const up = rested(s, 1), state = s.squads[1].map(id => (sides[1].some(u => u.id === id) ? 'up' : up.includes(id) ? '' : 'rests')), now = s.squads[1].join() + state; if (now === drawn) return; drawn = now;
      $('faces').innerHTML = s.squads[1].map((id, i) => `<i class="${state[i]}" role="img" aria-label="${text.SHORT[kindOf(id)]}"><canvas></canvas>${state[i] === 'rests' ? icon('rest') : ''}</i>`).join('');
      [...$('faces').children].forEach((e, i) => portraits.show(e.firstChild, kindOf(s.squads[1][i]), { near: true, asleep: state[i] === 'rests' }));
    },
    // whom to place. p: { hand, ready }, or null while the rival does. Nothing at all without a match
    team(s, sides, p) {
      const box = $('six'); if (!s) { box.innerHTML = ''; return button(null); }
      const up = rested(s, 0); $('under').className = '';
      box.innerHTML = s.squads[0].map(id => {
        const kind = kindOf(id), key = 0 + id, placed = sides[0].some(u => u.id === id), tired = !up.includes(id), left = tired ? 0 : TUNE.stay - s.streak[0][id], more = boost(kind, s.worked[key] || 0), food = s.food[key];
        return `<button data-id="${id}" class="${id === p?.hand ? 'on' : ''}" aria-pressed="${placed}" aria-label="${text.NAMES[kind]}. ${text.LEFT(left)}" ${tired || placed || !p ? 'disabled' : ''}><canvas></canvas>${sign(kind)}<b>${text.SHORT[kind]}${food ? `<mark class="fed">×${food + 1}</mark>` : ''}${more ? `<mark>${icon('hit')}+${more}</mark>` : ''}${s.raging[key] ? `<mark>${icon('restless')}</mark>` : ''}</b><em class="${tired ? 'rests' : left < 2 ? 'last' : ''}">${Array.from({ length: TUNE.stay }, (_, n) => `<u class="${n < TUNE.stay - left ? 'out' : ''}"></u>`).join('')}${icon('rest')}</em></button>`;
      }).join('');
      [...box.children].forEach((b, i) => portraits.show(b.firstChild, kindOf(s.squads[0][i]), { near: true, asleep: !up.includes(s.squads[0][i]) })); button(text.MATCH.put, !p || p.ready === null);
    },
    // v: { tool }, or null when it is over. ready: there is nothing left to choose, so the button does it
    kit(v, ready) {
      if (!v) { $('gadgets').innerHTML = ''; return button(null); }
      $('under').className = 'visit'; $('gadgets').innerHTML = TOOLKIT.map(t => `<button data-tool="${t}" aria-pressed="${t === v.tool}" aria-label="${text.MATCH.use[t]}">${icon(DRAWN[t] ?? t)}<b>${text.MATCH.tool[t]}</b></button>`).join('');
      button(v.tool ? text.MATCH.tool[v.tool] : text.UI.on, !ready); $('commit').classList.toggle('does', !!ready);
    },
    // how it ended. To begin with only two empty bars, for ui/scenes.js to fill, and then, when it is done, who has won and where to go
    end(s) {
      ended = [s, false]; const el = $('outcome'), totals = rules.totals(s), digits = Math.max(...totals.map(n => String(n).length)), drum = n => `<strong role="img" aria-label="${n}">${String(n).padStart(digits, ' ').split('').map((d, i) => (d === ' ' ? '<span></span>' : `<span><i style="--to:${20 + +d};--ms:${1500 + i * 260}ms"></i></span>`)).join('')}</strong>`;
      el.className = ''; el.innerHTML = `<h2>${text.MATCH.over}</h2>${[0, 1].map(side => `<div class="lane${side ? ' foe' : ''}"><b class="who">${side ? text.UI.rival : text.UI.you}</b><div class="bar"><span><i class="brave"></i><i class="fill"></i></span></div>${drum(totals[side])}<div class="marks"></div></div>`).join('')}<div class="ways"><button class="go" data-does="again">${icon('again')}${text.UI.again}</button><button data-does="map" aria-label="${text.UI.menu}" title="${text.UI.menu}">${icon('map')}</button></div>`;
      panel.team(null); panel.turn(-1); $('versus').hidden = true; el.hidden = false;      // the same numbers, and now they are in here
    },
    done(s) { ended = [s, true]; const el = $('outcome'); el.classList.add('done', s.over); el.querySelector('h2').textContent = text.MATCH[s.over]; },
    words() { const e = $('outcome'); if (!ended || e.hidden) return; e.querySelector('h2').textContent = ended[1] ? text.MATCH[ended[0].over] : text.MATCH.over; e.querySelectorAll('.who').forEach((b, side) => { b.textContent = side ? text.UI.rival : text.UI.you; }); e.querySelector('.go').lastChild.textContent = text.UI.again; },
    insets() { const { columns } = screen; high = Math.max(high, $('under').offsetHeight); top = Math.max(top, screen.box($('versus')).bottom + 14); return columns ?? { top, bottom: Math.max(24, high + 20) }; },
  };
  $('six').onclick = e => { const b = e.target.closest('[data-id]'); if (b) on.pick(b.dataset.id); };
  $('gadgets').onclick = e => { const b = e.target.closest('[data-tool]'); if (b) on.tool(b.dataset.tool); };
  $('commit').onclick = () => on.begin();
  $('outcome').onclick = e => { const b = e.target.closest('[data-does]'); if (b) on[b.dataset.does](); };
  return panel;
}
