// The bars, the plans and the squad around the map. It shows what it is told and reports what is clicked.
import { TUNE, PLANS, kindOf, resting } from '../rules/index.js';
import { NAMES, short, PLAN, letter, sentence } from './text.js';

const $ = id => document.getElementById(id);

export function createHud({ settings, portraits, on }) {
  const shown = [null, null];

  const side = i => ({ num: $('n' + i), bar: $('b' + i), ghost: $('g' + i), pips: $('k' + i), box: $('p' + i) });
  const hud = {
    bravery(pool, breaks) {
      [0, 1].forEach(i => {
        const el = side(i), before = shown[i];
        el.num.textContent = pool[i];
        el.bar.style.width = el.ghost.style.width = pool[i] / TUNE.max * 100 + '%';
        el.box.classList.toggle('low', pool[i] <= 5);
        el.pips.innerHTML = Array.from({ length: TUNE.breaks }, (_, n) => `<i class="${n < breaks[i] ? 'out' : ''}"></i>`).join('');
        el.pips.setAttribute('aria-label', `Broken ${breaks[i]} of ${TUNE.breaks}`);
        if (before !== null && pool[i] !== before) { const c = pool[i] < before ? 'hit' : 'gain'; el.box.classList.remove('hit', 'gain'); void el.box.offsetWidth; el.box.classList.add(c); }
        shown[i] = pool[i];
      });
    },
    broke(i) { const b = side(i).box; b.classList.remove('broke'); void b.offsetWidth; b.classList.add('broke'); },
    round(n) { $('rn').textContent = n; $('bt').textContent = `of ${TUNE.limit}`; },
    beat(b) { $('bt').innerHTML = Array.from({ length: TUNE.beats }, (_, n) => `<i class="${n < b ? 'past' : n === b ? 'now' : ''}"></i>`).join(''); },
    tell(e) { hud.message(settings.get('words') ? sentence(e) : ''); },
    message(t) { $('msg').textContent = t; $('msg').hidden = !t; },

    // the planning controls. `st` is the fight's state
    plan(st) {
      const s = st.fight;
      $('squad').innerHTML = st.squad.map(id => {
        const tired = resting(s, id), i = st.mine.findIndex(m => m.id === id), up = i >= 0;
        return `<button data-id="${id}" class="${i === st.selected && up ? 'on' : ''}" aria-pressed="${up}" ${tired ? 'disabled' : ''}><canvas></canvas><span><b>${short(kindOf(id))}</b><small>${tired ? 'Resting' : up ? (i === st.selected ? 'Tap a hex to move it' : 'On the map') : 'Bring it in'}</small></span></button>`;
      }).join('');
      [...$('squad').children].forEach((b, i) => portraits.show(b.firstChild, kindOf(st.squad[i]), { asleep: b.disabled }));
      $('plans').innerHTML = PLANS.map((p, i) => `<button data-plan="${p}"><b>${PLAN[p][0]}</b><span>${PLAN[p][1]}</span>${s.lastPlan === p ? '<em>Again? They’ll expect it</em>' : `<kbd>${i + 1}</kbd>`}</button>`).join('');
      $('guess').innerHTML = s.wild.map((w, i) => `<button data-guess="${i}">Bison ${letter(w.key)}: <b>${st.guess[i] || 'which one?'}</b></button>`).join('');
      $('recap').hidden = !st.last.length || !settings.get('words');
      $('recaplist').innerHTML = st.last.map(e => `<li><b>${e.beat < TUNE.beats ? e.beat + 1 : 'End'}</b><span>${sentence(e)}</span></li>`).join('');
      $('controls').hidden = false;
    },
    hidePlan() { $('controls').hidden = true; },
    end(st) {
      const s = st.fight, right = st.guess.filter((g, i) => g === s.wild[i].kind).length;
      $('end').innerHTML = `<h2>${s.over === 'won' ? 'You broke the herd' : s.over === 'left' ? 'The herd moves on' : 'You were broken three times'}</h2>
        <p>Bison A was <b>${s.wild[0].kind}</b> and bison B was <b>${s.wild[1].kind}</b>. You named ${right} of 2.</p>
        <div><button class="go" data-again>Fight again</button><button data-squad>Change squad</button></div>`;
      $('end').hidden = false;
    },
    hideEnd() { $('end').hidden = true; },
    show(v) { $('hud').hidden = !v; if (!v) { shown[0] = shown[1] = null; $('end').hidden = true; } },
    // how much of the window the controls cover, so the map can fit in the rest
    insets(playing) {
      const top = $('top').getBoundingClientRect().bottom + 4, c = $('controls');
      const bottom = c.hidden ? (playing ? 56 : 24) : innerHeight - ($('msg').hidden ? c : $('msg')).getBoundingClientRect().top;
      return { top, bottom };
    },
  };

  $('squad').onclick = e => { const b = e.target.closest('[data-id]'); if (b) on.pick(b.dataset.id); };
  $('plans').onclick = e => { const b = e.target.closest('[data-plan]'); if (b) on.plan(b.dataset.plan); };
  $('guess').onclick = e => { const b = e.target.closest('[data-guess]'); if (b) on.guess(+b.dataset.guess); };
  $('end').onclick = e => { if (e.target.closest('[data-again]')) on.again(); else if (e.target.closest('[data-squad]')) on.quit(); };
  return hud;
}
