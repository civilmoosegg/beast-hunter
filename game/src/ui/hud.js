// The bars, the squad and the start button around the map. It shows what it is told and reports what is clicked.
import { TUNE, kindOf, roundsLeft } from '../rules/index.js';
import { short, HINT, LEFT, NEXT, MIGHT, letter, sentence, times } from './text.js';

const $ = id => document.getElementById(id);

export function createHud({ settings, portraits, on }) {
  const shown = [null, null];
  // one dot for each round in a row it could still play
  const dots = left => Array.from({ length: TUNE.stay }, (_, n) => `<u class="${n < left ? '' : 'out'}"></u>`).join('');

  const side = i => ({ num: $('n' + i), bar: $('b' + i), ghost: $('g' + i), pips: $('k' + i), box: $('p' + i) });
  const hud = {
    bravery(pool, breaks) {
      [0, 1].forEach(i => {
        const el = side(i), before = shown[i];
        el.num.textContent = pool[i];
        el.bar.style.width = el.ghost.style.width = pool[i] / TUNE.max[i] * 100 + '%';
        el.box.classList.toggle('low', pool[i] <= 5);
        el.pips.innerHTML = Array.from({ length: TUNE.breaks[i] }, (_, n) => `<i class="${n < breaks[i] ? 'out' : ''}"></i>`).join('');
        el.pips.setAttribute('aria-label', `Broken ${breaks[i]} of ${TUNE.breaks[i]}`);
        if (before !== null && pool[i] !== before) { const c = pool[i] < before ? 'hit' : 'gain'; el.box.classList.remove('hit', 'gain'); void el.box.offsetWidth; el.box.classList.add(c); }
        shown[i] = pool[i];
      });
    },
    // what bellows have added to every hit of a side. It lasts until its brace breaks
    might(list) {
      list.forEach((n, i) => {
        const el = $('m' + i), was = +el.dataset.n || 0;
        if (n === was) return;
        el.dataset.n = n; el.hidden = !n; el.textContent = n ? MIGHT(n) : '';
        el.classList.remove('up'); void el.offsetWidth; if (n > was) el.classList.add('up');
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
        const left = roundsLeft(s, id), tired = left === 0, up = st.mine.some(m => m.id === id), on = id === st.selected, kind = kindOf(id), ready = s.worked[id] && NEXT[kind]?.(s.worked[id]);
        const small = on ? (up ? 'Tap to take it back' : 'Tap a hex to place it') : ready || HINT[kind];
        return `<button data-id="${id}" class="${on ? 'on' : ''}" aria-pressed="${up}" ${tired ? 'disabled' : ''}><canvas></canvas><span><b>${short(kind)}${ready ? `<mark title="${ready}">+${s.worked[id]}</mark>` : ''}</b><small>${small}</small></span><em class="${left < 2 ? 'low' : ''}"><i>${dots(left)}</i>${LEFT(left)}</em></button>`;
      }).join('');
      [...$('squad').children].forEach((b, i) => portraits.show(b.firstChild, kindOf(st.squad[i]), { asleep: b.disabled }));
      $('guess').innerHTML = s.wild.map((w, i) => `<button data-guess="${i}">Bison ${letter(w.key)}: <b>${st.guess[i] || 'which one?'}</b></button>`).join('');
      $('recap').hidden = !st.last.length || !settings.get('words');
      $('recaplist').innerHTML = st.last.map(e => `<li><b>${e.beat < TUNE.beats ? e.beat + 1 : 'End'}</b><span>${sentence(e)}</span></li>`).join('');
      const more = TUNE.field - st.mine.length;
      $('go').disabled = more > 0; $('go').textContent = more ? `Place ${more}${st.mine.length ? ' more' : ''}` : 'Start round';
      $('controls').hidden = false;
    },
    hidePlan() { $('controls').hidden = true; },
    end(st) {
      const s = st.fight, right = st.guess.filter((g, i) => g === s.wild[i].kind).length;
      $('end').innerHTML = `<h2>${s.over === 'won' ? 'You broke the herd' : s.over === 'left' ? 'The herd moves on' : `You were broken ${times(TUNE.breaks[0])}`}</h2>
        <p>${s.wild.map(w => `Bison ${letter(w.key)} was <b>${w.kind}</b>`).join(', ')}. You named ${right} of ${s.wild.length}.</p>
        <div><button class="go" data-again>Fight again</button><button data-squad>Change squad</button></div>`;
      $('end').hidden = false;
    },
    hideEnd() { $('end').hidden = true; },
    show(v) { $('hud').hidden = !v; if (!v) { shown[0] = shown[1] = null; hud.might([0, 0]); $('end').hidden = true; } },
    // how much of the window the controls cover, so the map can fit in the rest
    insets(playing) {
      const top = $('top').getBoundingClientRect().bottom + 4, c = $('controls');
      const bottom = c.hidden ? (playing ? 56 : 24) : innerHeight - ($('msg').hidden || getComputedStyle($('msg')).position !== 'static' ? c : $('msg')).getBoundingClientRect().top;
      return { top, bottom };
    },
  };

  $('squad').onclick = e => { const b = e.target.closest('[data-id]'); if (b) on.pick(b.dataset.id); };
  $('go').onclick = on.begin;
  $('guess').onclick = e => { const b = e.target.closest('[data-guess]'); if (b) on.guess(+b.dataset.guess); };
  $('end').onclick = e => { if (e.target.closest('[data-again]')) on.again(); else if (e.target.closest('[data-squad]')) on.quit(); };
  return hud;
}
