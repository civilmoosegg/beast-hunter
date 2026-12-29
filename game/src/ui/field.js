// The screen around the wild area: on top the kinds the player has caught, and below, where the squad goes in a fight, how long the one they are
// observing will last, what has been registered of it, and the tokens. Across the middle, the name of each step when it begins. It shows what it is told and reports what is pressed.
import { KINDS, ENOUGH, WILDS } from '../rules/index.js';
import { text } from '../text/index.js';
import { icon, sign } from './icons.js';

const $ = id => document.getElementById(id), ALL = Object.keys(KINDS);

export function createFieldPanel({ portraits, journal, on }) {
  let full = false, ready = null, step = 1, todo = null;
  // which step it is, out of three, and what to do. null: neither, because there is something else to look at
  const pips = () => `<i class="steps">${text.WILDS.steps.map((_, i) => `<i class="${i + 1 < step ? 'past' : i + 1 === step ? 'now' : ''}"></i>`).join('')}</i><b>${text.WILDS.steps[step - 1]}</b>`;
  const hint = t => { todo = t; $('ask').hidden = t === null; $('ask').innerHTML = t === null ? '' : pips() + (t ? `<span>${t}</span>` : ''); };
  const helps = () => !journal.caught.length;       // the words are only there until the first one is caught
  const state = name => { $('watch').className = name; };
  function nine(fresh) {
    $('nine').innerHTML = ALL.map(k => { const has = journal.has(k); return `<i role="listitem" class="${has ? 'has' : ''}${k === fresh ? ' fresh' : ''}" aria-label="${has ? text.NAMES[k] : text.WILDS.unknown}" title="${has ? text.SHORT[k] : ''}">${icon(k)}</i>`; }).join('');
  }
  const slots = n => Array.from({ length: n }, (_, i) => `<li class="open${i ? '' : ' next'}"></li>`).join('');
  const chips = (n, was = []) => { $('chips').innerHTML = Array.from({ length: WILDS.tokens }, (_, i) => `<i class="${was[i] ?? (i < n ? '' : 'out')}">${was[i] ? icon(was[i] === 'right' ? 'yes' : 'no') : ''}</i>`).join(''); };
  let answers = [];

  function near(s, { x, y }) {
    const w = s.offsetWidth, h = s.offsetHeight, EDGE = 16, within = (v, size, all) => Math.max(EDGE, Math.min(all - size - EDGE, v));
    let left = x - w / 2, top = y - h;
    if (top < 6) { top = 6; const free = x > innerWidth / 2 ? x - 46 - w : x + 46; if (within(free, w, innerWidth) === free) left = free; }
    s.style.left = within(left, w, innerWidth) + 'px'; s.style.top = top + 'px';
  }

  const panel = {
    // A step begins: its name crosses the screen for this long. 0: it has gone, and it stays above the panel.
    // at: where the player has a finger, in the window. Then it is small and right above it, or beside it when there is no room up there
    step(n, ms, at) {
      const s = $('step'), { hold, tap, same } = text.WILDS; step = n || 1; s.hidden = true; $('ask').classList.toggle('wait', ms > 0); if (todo !== null) hint(todo);
      if (!ms) return;
      const what = helps() ? [hold, tap, same][n - 1] : '', { top, bottom } = panel.insets();
      s.className = at ? 'near' : ''; s.style.left = ''; s.style.top = `${(top + innerHeight - bottom) / 2}px`; s.style.setProperty('--ms', ms + 'ms'); s.innerHTML = `<div>${pips()}${what ? `<span>${what}</span>` : ''}</div>`;
      void s.offsetWidth; s.hidden = false; if (at) near(s, at); panel.say(`${text.WILDS.steps[n - 1]}. ${what}`);
    },
    // nobody is being observed
    look() { state('look'); panel.cards(null, []); hint(helps() ? text.WILDS.hold : ''); $('who').innerHTML = ''; },
    // somebody is. kind: only once the bar is full, because its cards would give away which one it is
    watch(kind, seen) { state(kind ? 'look on' : 'look'); panel.cards(kind, seen); hint(helps() ? (kind ? text.WILDS.tap : text.WILDS.stay) : ''); },
    level(k, on) {
      $('gaze').firstElementChild.style.width = k * 100 + '%';
      if (on !== full) { full = on; $('gaze').classList.toggle('on', on); }
      $('gaze').classList.toggle('low', on && k < 0.25);
    },
    // fresh: the one that has just been registered
    cards(kind, seen, fresh) {
      const last = seen.slice(-ENOUGH);
      $('cards').innerHTML = last.map(t => `<li class="${t === fresh ? 'fresh' : ''}"><canvas></canvas><b>${text.TRAIT[t]}</b></li>`).join('') + slots(ENOUGH - last.length);
      $('cards').querySelectorAll('canvas').forEach((c, i) => portraits.act(c, kind, last[i]));
    },
    // one more is certain: its own coat, its symbol and its name
    named(kind, seen) { state('named'); panel.cards(kind, seen); hint(null); panel.who(kind); panel.say(text.NAMES[kind]); },
    who(kind) { $('who').innerHTML = `<canvas></canvas>${sign(kind)}<b>${text.SHORT[kind]}</b>`; portraits.show($('who').firstChild, kind); },
    // the kind had already been caught: nothing else to do
    known(kind) { state('known'); panel.who(kind); hint(null); panel.say(text.NAMES[kind]); },
    bet(kind, seen, n) { state('bet'); panel.cards(kind, seen); panel.who(kind); hint(helps() ? text.WILDS.same : ''); answers = []; panel.tokens(n); },
    tokens(n) {
      chips(n); $('reveal').disabled = n < WILDS.tokens; $('chips').setAttribute('aria-label', text.WILDS.placed(n, WILDS.tokens)); $('chips').disabled = !n;
    },
    judging() { state('judge'); hint(null); $('reveal').disabled = true; },
    answer(i, ok) { answers[i] = ok ? 'right' : 'wrong'; chips(WILDS.tokens, answers); panel.say(ok ? text.CAME.right : text.CAME.wrong); },
    caught(kind) { state('won'); nine(kind); panel.who(kind); $('who').insertAdjacentHTML('beforeend', `<em>${text.WILDS.caught}</em>`); panel.say(`${text.NAMES[kind]}. ${text.WILDS.caught}`); },
    lost() { state('lost'); $('who').innerHTML = `<em>${text.WILDS.escaped}</em>`; panel.say(text.WILDS.escaped); },
    // the taze: how long until it can be used again, and whether it is in hand
    charge(k, armed) {
      const b = $('zap'), now = `${k >= 1} ${armed}`; b.style.setProperty('--left', 1 - k);
      if (now === ready) return;
      ready = now; b.disabled = k < 1; b.setAttribute('aria-pressed', armed);
    },
    nudge() { const e = $('watch').classList.contains('bet') ? $('chips') : $('gaze'); e.classList.remove('nudge'); void e.offsetWidth; e.classList.add('nudge'); },
    say(t) { $('said').textContent = t; },
    show(v) { $('field').hidden = !v; if (v) { nine(); ready = null; $('zap').innerHTML = `${icon('taze')}`; $('zap').setAttribute('aria-label', text.WILDS.taze); $('zap').title = text.TOOL.taze; $('reveal').textContent = text.WILDS.reveal; } },
    write() { if (!$('field').hidden) panel.show(true); },
    insets() { return { top: $('nine').getBoundingClientRect().bottom + 4, bottom: innerHeight - $('watch').getBoundingClientRect().top + 6 }; },
  };
  $('zap').onclick = () => on.arm(); $('chips').onclick = () => on.undo(); $('reveal').onclick = () => on.judge(); $('step').onpointerdown = () => on.skip();
  return panel;
}
