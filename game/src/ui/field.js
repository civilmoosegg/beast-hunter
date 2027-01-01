// The screen around the wild area: on top the kinds the player has caught, and below, where the squad goes in a fight, how long the one they are
// observing will last, what has been registered of it, and the tokens. On a phone, what they observe is at the left and the tokens at the right. Across the middle, the name of each step when it begins. It shows what it is told and reports what is pressed.
import { KINDS, ENOUGH, TRAINING, WILDS } from '../rules/index.js';
import { text } from '../text/index.js';
import { icon, sign } from './icons.js';
import { move, play } from './moves.js';
import { screen } from '../core/screen.js';

const $ = id => document.getElementById(id), ALL = Object.keys(KINDS);

// owns, trained: whether the player can bring a kind, and whether the training is behind them, as in ui/menu.js
export function createFieldPanel({ portraits, journal, owns, trained, calm, on }) {
  let full = false, ready = null, step = 1, todo = null, stuck = false;
  const complete = () => ALL.every(k => journal.has(k));
  // which step it is, out of three. t: what to do, one of the names in text.WILDS, only for whoever can't see the map. null: neither, because there is something else to look at
  const pips = () => `<i class="steps">${text.WILDS.steps.map((_, i) => `<i class="${i + 1 < step ? 'past' : i + 1 === step ? 'now' : ''}"></i>`).join('')}</i><b>${text.WILDS.steps[step - 1]}</b>`;
  // with every kind caught there are no steps to show: dots that never leave the first one would look like a kind is still missing
  const hint = t => { todo = t; const none = t === null || complete(); $('ask').hidden = none; $('ask').innerHTML = none ? '' : pips(); };
  const state = name => { $('watch').className = name; };
  function nine(fresh) {
    $('watch').toggleAttribute('data-all', complete());      // then there are no empty places, see css/style.css
    $('nine').innerHTML = ALL.map(k => { const has = journal.has(k); return `<i role="listitem" class="${has ? 'has' : ''}${k === fresh ? ' fresh' : ''}" aria-label="${has ? text.NAMES[k] : text.WILDS.unknown}" title="${has ? text.SHORT[k] : ''}">${icon(k)}</i>`; }).join('') + path(fresh);
  }
  // How far what comes next is, first the training and then the fights: a step for each kind it takes, and then the way there
  function path(fresh) {
    const n = ALL.filter(owns).length, fights = trained(), all = fights ? WILDS.squad : TRAINING.brings, to = icon(fights ? 'hit' : 'dummy');
    if (n >= all) return `<button id="hunted" class="${fights ? '' : 'train'}${fresh && n === all ? ' fresh' : ''}" aria-label="${fights ? text.UI.fight : text.TRAINS.name}">${to}<span>${fights ? text.UI.fight : text.TRAINS.name}</span></button>`;
    return `<div id="path" role="listitem" aria-label="${(fights ? text.WILDS : text.TRAINS).need(n, all)}">${Array.from({ length: all }, (_, i) => `<u class="${i < n ? 'has' : ''}${fresh && i === n - 1 ? ' fresh' : ''}"></u>`).join('')}${to}</div>`;
  }
  const slots = n => Array.from({ length: n }, (_, i) => `<li class="open${i ? '' : ' next'}"></li>`).join('');
  // The tokens that are left to place, and then what each one answered. n: how many are on the map. Those that are still on their way here don't count
  let answers = [], here = WILDS.tokens, shape = null, placed = 0;
  const chip = (as, what) => `<i class="chip ${as}">${what ? icon(what) : ''}</i>`;
  function chips(n = placed, landed = -1) {
    placed = n; const left = Math.min(here, WILDS.tokens - n);
    $('chips').innerHTML = Array.from({ length: WILDS.tokens }, (_, i) => (answers[i] ? chip(answers[i], answers[i] === 'right' ? 'yes' : 'no') : i < left ? chip(i === landed ? 'land' : '', shape) : chip('out'))).join('');
  }
  const settle = () => { $('deal').replaceChildren(); here = WILDS.tokens; };

  function near(s, { x, y }) {
    const w = s.offsetWidth, h = s.offsetHeight, EDGE = 16, within = (v, size, all) => Math.max(EDGE, Math.min(all - size - EDGE, v));
    let left = x - w / 2, top = y - h;
    if (top < 6) { top = 6; const free = x > screen.w / 2 ? x - 46 - w : x + 46; if (within(free, w, screen.w) === free) left = free; }
    s.style.left = within(left, w, screen.w) + 'px'; s.style.top = top + 'px';
  }

  const panel = {
    // A step begins: its name crosses the screen for this long. 0: it has gone, and it stays above the panel.
    // at: where the player has a finger, in the window. Then it is small and right above it, or beside it when there is no room up there
    step(n, ms, at) {
      const s = $('step'), { hold, tap, same } = text.WILDS; step = n || 1; s.hidden = true; $('ask').classList.toggle('wait', ms > 0); if (todo !== null) hint(todo);
      if (!ms) return;
      const { top, bottom } = panel.insets(), three = n === 3 ? `<span class="three">${chip('', shape).repeat(WILDS.tokens)}</span>` : '';
      if (n === 3) { settle(); here = 0; chips(); }
      s.className = at ? 'near' : ''; s.style.left = ''; s.style.top = `${(top + screen.h - bottom) / 2}px`; s.style.setProperty('--ms', ms + 'ms'); s.innerHTML = `<div>${pips()}${three && `<p>${three}</p>`}</div>`;
      void s.offsetWidth; s.hidden = false; if (at) near(s, at); panel.say(`${text.WILDS.steps[n - 1]}. ${[hold, tap, same][n - 1]}`);
    },
    // The tokens leave the name of the step for the panel, one after another. land: each time one gets there
    deal(land) {
      settle(); here = 0; chips(0); const to = [...$('chips').children];
      $('step').querySelectorAll('.chip').forEach((c, i) => {
        const a = screen.box(c), b = screen.box(to[i]), e = c.cloneNode(true), x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
        Object.assign(e.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' }); $('deal').append(e); c.style.visibility = 'hidden';
        const end = `translate(${x}px,${y}px) scale(${b.width / a.width || 1})`, way = calm() ? [{ transform: 'none' }, { transform: end }]
          : [{ transform: 'none', easing: 'ease-out' }, { transform: `translate(${x * 0.06}px,-30px) scale(1.35) rotate(-25deg)`, offset: 0.3, easing: 'cubic-bezier(.5,0,.85,.7)' }, { transform: end + ' rotate(360deg)' }];
        e.animate(way, { duration: 640, delay: 130 * i, fill: 'both' }).finished.then(() => { if (!e.isConnected) return; e.remove(); here = i + 1; chips(placed, i); land?.(); }, () => {});
      });
    },
    // nobody is being observed
    look() { state('look'); panel.cards(null, []); hint('hold'); panel.who(null); },
    // somebody is. kind: only once the bar is full, because its cards would give away which one it is
    watch(kind, seen) { state(kind ? 'look on' : 'look'); panel.who(kind, true); panel.cards(kind, seen); hint(kind ? 'tap' : 'stay'); },
    level(k, on) {
      $('gaze').firstElementChild.style.width = k * 100 + '%';
      if (on !== full) { full = on; $('gaze').classList.toggle('on', on); }
      $('gaze').classList.toggle('low', on && k < 0.25);
    },
    // Each one is a symbol, which moves once when it comes in and each time it is pressed or pointed at, and then the portrait does it too.
    // fresh: the one that has just been registered. Those that were already there stay still
    cards(kind, seen, fresh) {
      const last = seen.slice(-ENOUGH), list = $('cards'), had = list.dataset.of === kind ? [...list.querySelectorAll('[data-t]')].map(b => b.dataset.t) : [];
      list.dataset.of = kind ?? '';
      list.innerHTML = last.map(t => `<li class="${t === fresh ? 'fresh' : ''}"><button data-t="${t}">${move(t)}<b>${text.TRAIT[t]}</b></button></li>`).join('') + slots(ENOUGH - last.length);
      let n = 0; for (const b of list.querySelectorAll('[data-t]')) if (b.dataset.t === fresh || !had.includes(b.dataset.t)) { b.firstChild.style.setProperty('--at', `${n++ * 0.22}s`); play(b.firstChild); }
      if (fresh) portraits.perform($('who').firstChild, fresh);
    },
    // one more is certain: its own coat, its symbol and its name
    named(kind, seen) { state('named'); panel.cards(kind, seen); hint(null); panel.who(kind); panel.say(text.NAMES[kind]); },
    // Its portrait. wild: it isn't certain what it is, so it has the coat they all share, and neither a symbol nor a name. null: nobody, and its place is empty
    who(kind, wild = false) {
      const box = $('who'), is = kind ? `${kind} ${wild}` : ''; if (box.dataset.is === is && box.querySelector('canvas')) return;
      const { is: was = '' } = box.dataset; box.dataset.is = is; box.className = is ? was === `${kind} true` ? 'found' : '' : 'open';
      box.innerHTML = kind ? `<canvas></canvas>${wild ? '' : `${sign(kind)}<b>${text.SHORT[kind]}</b>`}` : '';
      if (kind) portraits.show(box.firstChild, kind, { near: true, wild });
    },
    // the kind had already been caught: nothing else to do
    known(kind) { state('known'); panel.who(kind); hint(null); panel.say(text.NAMES[kind]); },
    bet(kind, seen, n) { state('bet'); panel.cards(kind, seen); panel.who(kind); hint('same'); answers = []; shape = kind; panel.tokens(n); },
    tokens(n) {
      settle(); chips(n); $('reveal').disabled = n < WILDS.tokens; $('chips').setAttribute('aria-label', text.WILDS.placed(n, WILDS.tokens)); $('chips').disabled = !n;
    },
    judging() { state('judge'); hint(null); $('reveal').disabled = true; },
    answer(i, ok) { answers[i] = ok ? 'right' : 'wrong'; chips(WILDS.tokens); panel.say(ok ? text.CAME.right : text.CAME.wrong); },
    caught(kind) { state('won'); nine(kind); $('who').dataset.is = ''; panel.who(kind); $('who').insertAdjacentHTML('beforeend', `<em>${text.WILDS.caught}</em>`); panel.say(`${text.NAMES[kind]}. ${text.WILDS.caught}`); },
    lost() { state('lost'); $('who').dataset.is = $('who').className = ''; $('who').innerHTML = `<em>${text.WILDS.escaped}</em>`; panel.say(text.WILDS.escaped); },
    // the taze: how long until it can be used again, and whether it is in hand
    charge(k, armed) {
      const b = $('zap'), now = `${k >= 1} ${armed}`; b.style.setProperty('--left', 1 - k);
      if (now === ready) return;
      ready = now; b.disabled = k < 1; b.setAttribute('aria-pressed', armed);
    },
    // v: the player has done nothing for a while, or let something new go by. The name of the step moves
    remind(v) { if (v === stuck) return; stuck = v; $('ask').classList.toggle('told', v); if (v && todo) panel.say(text.WILDS[todo]); },
    nudge() { const e = $('watch').classList.contains('bet') ? $('chips') : $('gaze'); e.classList.remove('nudge'); void e.offsetWidth; e.classList.add('nudge'); },
    say(t) { $('said').textContent = t; },
    show(v) { $('field').hidden = !v; settle(); if (v) { nine(); ready = null; $('zap').innerHTML = `${icon('taze')}`; $('zap').setAttribute('aria-label', text.WILDS.taze); $('zap').title = text.TOOL.taze; $('reveal').textContent = text.WILDS.reveal; } },
    write() { $('who').dataset.is = ''; if (!$('field').hidden) panel.show(true); },
    // the one with the cards is half as wide as the other, --thin in css/style.css: the field is what there is to look at
    insets() { const c = screen.columns; return c ? { ...c, left: Math.max(76, (c.left - 16) / 2) + 16 } : { top: screen.box($('nine')).bottom + 4, bottom: screen.h - screen.box($('watch')).top + 6 }; },
  };
  // pressed with a finger, pointed at with a mouse, or reached with the keys
  const again = e => { const b = e.target.closest?.('[data-t]'); if (!b || e.type === 'pointerover' && (e.pointerType === 'touch' || b.contains(e.relatedTarget))) return; b.firstChild.style.setProperty('--at', '0s'); play(b.firstChild); portraits.perform($('who').firstChild, b.dataset.t); };
  $('cards').onclick = $('cards').onpointerover = again;
  $('zap').onclick = () => on.arm(); $('chips').onclick = () => on.undo(); $('reveal').onclick = () => on.judge(); $('step').onpointerdown = () => on.skip();
  $('nine').onclick = e => { if (e.target.closest('#hunted')) (trained() ? on.hunt : on.train)(); };
  return panel;
}
