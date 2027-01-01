// The bars, the squad and the start button around the map. It shows what it is told and reports what is clicked.
import { TUNE, TOOLS, boost, gives, kindOf, roundsLeft, told, beyond, unread, usable } from '../rules/index.js';
import { signed } from '../core/shapes.js';
import { screen } from '../core/screen.js';
import { text, letter } from '../text/index.js';
import { icon, sign } from './icons.js';
import { createBet } from './bet.js';

const $ = id => document.getElementById(id);

// demo: a small stage that shows what the beast in hand does
export function createHud({ settings, portraits, demo, on }) {
  const shown = [null, null], lost = [0, 0];
  let needs = TUNE.breaks, most = TUNE.max;
  let planned = 0, taught = [], crying;      // the round the cards were last drawn for, and when the sign of a break goes away
  // the rounds in a row it can play, and then its rest: a dot for each one, empty once it is used, and a moon. spent: one was used just now
  const track = (left, spent) => Array.from({ length: TUNE.stay }, (_, n) => { const used = TUNE.stay - left; return `<u class="${n < used ? 'out' : ''}${spent && n === used - 1 ? ' spent' : ''}"></u>`; }).join('') + icon('rest');
  // one dot for each place taken
  const dots = (left, all) => Array.from({ length: all }, (_, n) => `<u class="${n < left ? '' : 'out'}"></u>`).join('');
  // who did it, or who it was done to: a letter for a wild one, a picture for yours
  const who = key => (key === undefined ? '<s></s>' : key[0] === 'e' ? `<s class="wild">${letter(key)}</s>` : `<s><img src="${portraits.picture(kindOf(key))}" alt=""></s>`);
  // what came of it: a number, or one word
  const outcome = (e, sure) => {
    const out = [];
    if (e.immune) out.push(text.CAME.safe);
    if (e.type === 'scan' && e.shift !== undefined) out.push(differs(e.kind, e.shift));
    else if (e.type === 'scan') out.push(e.right ? text.CAME.right : text.CAME.wrong, ...(e.gain ? [`+${e.gain}`] : []));
    if (e.type === 'cheer') out.push(`+${e.gain}`);
    if (e.type === 'taze' || e.type === 'pull') out.push(stride(e.type === 'pull' ? 1 : -1));
    if (e.slips?.length) out.push(text.CAME.dodged);
    if (e.guard === 'held') out.push(text.CAME.blocked);
    if (e.dmg) out.push(`−${e.dmg + (e.slam || 0)}`);
    if (e.self) out.push(`${text.CAME.crash} −${e.self}`);
    if (e.end === 'clash') out.push(text.CAME.clash);
    if (e.heal && sure) out.push(`+${e.heal}`);
    if (e.worked && (sure || e.type !== 'chatter')) out.push(e.side ? icon('hit') : `${icon('hit')}+${boost(kindOf(e.key), e.worked)}`);        // a wild one doesn't say how much
    const theirs = e.end === 'crash' || e.end === 'clash' ? e.side : 1 - e.side;
    return `<b class="${e.broke ? (theirs ? 'broke theirs' : 'broke') : ''}">${out.map(o => `<span>${o}</span>`).join('')}</b>`;
  };

  // it goes farther, or not as far
  const stride = n => (n ? `<i class="stride">${n > 0 ? '»+' + n : '«−' + -n}</i>` : '');
  // what it does is more, less or the same as its kind always does. Nothing until that is certain
  const differs = (kind, n) => (n === null ? '' : `<i class="differs">${icon(gives(kind) ? 'wary' : 'hit')}${signed(n)}</i>`);
  const side = i => ({ num: $('n' + i), bar: $('b' + i), ghost: $('g' + i), pips: $('k' + i), box: $('p' + i) });
  // a button for each wild one, with what the player takes it for. Pressing it goes to the next kind, until it is certain. tool: the one in hand,
  // because a certain one can still be investigated
  function name(s, tool) {
    const { wild, names, known, span } = s;
    $('guess').innerHTML = wild.map((w, i) => { const at = letter(w.key), as = names[w.key], sure = known[w.key], n = told(s, w.key); return `<button data-guess="${i}" class="${sure ? 'sure' : as ? '' : 'open'}" ${sure && !(tool === 'scan' && unread(s, w.key)) ? 'disabled' : ''} aria-label="${sure ? text.KNOWN(at, as, n, w.key) : text.WILD(at, as, w.key)}" title="${text.SHORT[as] ?? text.UI.which}"><b>${at}</b><canvas></canvas>${as ? sign(as, { guess: !sure }) : ''}<span class="marks">${differs(w.kind, n)}${stride(span[w.key])}</span></button>`; }).join('');
    [...$('guess').children].forEach((b, i) => { const { key } = wild[i], sure = known[key]; portraits.show(b.querySelector('canvas'), sure ? names[key] : wild[i].kind, { wild: !sure, near: true }); });      // its own coat only once it is certain
  }
  const bet = createBet({ box: $('bet'), settings, portraits, say: on.say });
  const hud = {
    // what the player says a wild one is, and whether that was right. Without an event it is over
    bet, judge(e) { if (e) bet.judge(e); else bet.close(); },
    // how many breaks end this fight, yours and theirs
    needs(list) { needs = list; },
    // the most bravery each side can have
    most(list) { most = list; },
    // for how many more beats nothing hurts each side: a dot for each
    safe(list) {
      list.forEach((n, i) => { const el = $('s' + i); $('p' + i).classList.toggle('safe', n > 0); el.hidden = !n; if (n) { el.innerHTML = icon('brace') + `<i></i>`.repeat(n); el.setAttribute('aria-label', text.UI.safe); } });
    },
    // quiet: a number changes, and nothing calls attention to it
    bravery(pool, breaks, { quiet } = {}) {
      [0, 1].forEach(i => {
        const el = side(i), before = shown[i];
        el.num.textContent = pool[i];
        el.bar.style.width = el.ghost.style.width = pool[i] / most[i] * 100 + '%';
        el.box.classList.toggle('low', pool[i] <= 5);
        el.pips.innerHTML = Array.from({ length: needs[i] }, (_, n) => `<i class="${n < breaks[i] ? 'out' : ''}"></i>`).join('');
        el.pips.setAttribute('aria-label', text.BROKEN(breaks[i], needs[i]));
        if (!quiet && before !== null && pool[i] !== before) { const c = pool[i] < before ? 'hit' : 'gain'; el.box.classList.remove('hit', 'gain'); void el.box.offsetWidth; el.box.classList.add(c); }
        shown[i] = pool[i]; lost[i] = breaks[i];
      });
    },
    // what breaks have added to every hit of a side, and what all of the herd have learned. Without `tricks`, those don't change
    might(list, tricks = taught) {
      const fresh = tricks.length > taught.length; taught = tricks;
      list.forEach((n, i) => {
        const el = $('m' + i), was = +el.dataset.n || 0, all = i ? taught : [], shows = [n, ...all].join();
        el.title = [...(n ? [text.MIGHT(n)] : []), ...all.map(t => text.TRICK[t])].join('. '); el.setAttribute('aria-label', el.title);
        if (shows === el.dataset.shows) return;
        el.dataset.n = n; el.dataset.shows = shows; el.hidden = !n && !all.length; el.innerHTML = (n ? `${icon('hit')}+${n}` : '') + all.map(icon).join('');
        el.classList.remove('up'); void el.offsetWidth; if (n > was || i && fresh) el.classList.add('up');
      });
    },
    // The whole side breaks, and nothing matters more: the screen loses its color, except for a sign that grows out of that
    // side's bar, with the breaks it has left. Theirs swells for as long as its sound climbs (PEAK in cues/handlers.js, a fifth of it)
    broke(i) {
      const c = $('cry'), ms = i ? 2300 : 1900;
      hud.calm(); void c.offsetWidth;       // from the start, also when another one was still there
      c.className = i ? 'theirs' : 'yours'; $('hud').style.setProperty('--cry', ms + 'ms');
      c.innerHTML = `${settings.get('words') ? `<b>${text.UI.broken}</b>` : ''}<span class="pips">${Array.from({ length: needs[i] }, (_, n) => `<i class="${n < lost[i] - 1 ? 'out' : n < lost[i] ? 'now' : ''}"></i>`).join('')}</span>`;
      c.hidden = $('grey').hidden = false; crying = setTimeout(hud.calm, ms);
    },
    calm() { clearTimeout(crying); $('cry').hidden = $('grey').hidden = true; },
    round(n, all) { $('rn').textContent = n; $('bt').textContent = `/ ${all}`; $('round').className = ''; $('round').setAttribute('aria-label', text.ROUND(n, all)); },
    beat(b) { $('round').className = 'playing'; $('bt').innerHTML = Array.from({ length: TUNE.beats }, (_, n) => `<i class="${n < b ? 'past' : n === b ? 'now' : ''}"></i>`).join(''); },
    // only spoken: the fight, the map and the cards show the same without words
    tell(e, sure) { hud.message(text.sentence(e, sure)); },
    message(t) { $('msg').textContent = t; },
    // shakes a card, or all of them: that is where to look
    nudge(id) { for (const b of $('squad').children) if (!id || b.dataset.id === id) { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); } },
    // what the beast in hand does, twice, and then it is gone
    hint(kind) {
      if (!kind) { demo.stop(); $('hint').hidden = true; return; }
      if (demo.kind === kind) return;
      $('hint').hidden = false; demo.show(kind, { times: 2, then: () => { $('hint').hidden = true; } });
    },

    // the planning controls. `st` is the fight's state
    plan(st) {
      const s = st.fight, fresh = planned !== s.round; planned = s.round;
      $('squad').innerHTML = st.squad.map(id => {
        const left = roundsLeft(s, id), tired = left === 0, up = st.mine.some(m => m.id === id), on = id === st.selected, kind = kindOf(id), more = boost(kind, s.worked[id] || 0), ready = more && text.NEXT[kind]?.(more), raging = s.raging[id], spent = fresh && st.before.some(b => b.id === id);
        return `<button data-id="${id}" class="${on ? 'on' : ''}" aria-pressed="${up}" aria-label="${text.NAMES[kind]}. ${text.LEFT(left)}. ${ready ? `${ready}. ` : ''}${raging ? text.RAGING : ''}" title="${text.LEFT(left)}" ${tired ? 'disabled' : ''}><canvas></canvas>${sign(kind)}<b>${text.SHORT[kind]}${ready ? `<mark>${icon('hit')}+${more}</mark>` : ''}${raging ? `<mark>${icon('restless')}</mark>` : ''}${stride(s.span[id])}</b><em class="${tired ? 'rests' : left < 2 ? 'last' : ''}">${track(left, spent)}</em></button>`;
      }).join('');
      [...$('squad').children].forEach((b, i) => portraits.show(b.firstChild, kindOf(st.squad[i]), { asleep: b.disabled, near: true }));
      $('squad').classList.toggle('wait', !st.mine.length && !st.selected);       // nothing in hand yet: this is where it starts
      name(s);
      $('recap').hidden = !st.last.length || !settings.get('words');
      // two of them have the same name until it is certain who did it
      const sure = e => !e.side || !!s.known[e.key], alike = e => !sure(e) && { bellow: 'bellow', enrage: 'bellow', taunt: 'yip', chatter: 'yip' }[e.type], did = e => alike(e) || (e.type === 'bellow' ? 'rally' : e.type);
      $('recaplist').innerHTML = st.last.map((e, i) => `<li class="${i && st.last[i - 1].beat !== e.beat ? 'next' : ''}" aria-label="${text.sentence(e, sure(e))}">${TOOLS[e.type] ? `<s class="ship">${icon(e.type)}</s>` : e.key === null ? `<s class="${e.side ? 'wild' : ''}">${e.side ? text.UI.herd : text.UI.you}</s>` : who(e.key)}<span>${text.DID[did(e)]}</span>${who(e.type === 'haul' || alike(e) ? undefined : e.target)}${outcome(e, sure(e))}</li>`).join('');
      const free = TUNE.field - st.mine.length;
      $('go').disabled = free > 0; $('go').setAttribute('aria-label', free ? text.MORE.place(free) : text.UI.round);
      $('go').innerHTML = `<span>${text.UI.start}</span><i class="slots">${dots(st.mine.length, TUNE.field)}</i>`;
      $('controls').className = ''; $('controls').hidden = false;
    },
    // the round has stopped: names, tools, and going on. s: the fight as it is now. tool: the one in hand
    visit(s, tool) {
      name(s, tool);
      $('recap').hidden = true;
      $('tools').innerHTML = Object.keys(TOOLS).map(t => `<button data-tool="${t}" aria-pressed="${t === tool}" aria-label="${text.USE[t]}" ${usable(s, t) ? '' : 'disabled'}>${icon(t)}<b>${text.TOOL[t]}</b></button>`).join('');
      $('go').disabled = false; $('go').setAttribute('aria-label', text.UI.on); $('go').innerHTML = `<span>${text.UI.on}</span>`;
      $('controls').className = 'visit'; $('controls').hidden = false;
    },
    hidePlan() { $('controls').hidden = true; hud.hint(); },
    end(st) {
      const s = st.fight, as = w => s.names[w.key], how = w => (s.known[w.key] ? 'sure' : as(w) ? (as(w) === w.kind ? 'right' : 'wrong') : ''), SIGN = { sure: 'scan', right: 'yes', wrong: 'no' };
      $('end').innerHTML = `<h2>${text.RESULT[s.over]}</h2>
        <ul>${s.wild.map(w => `<li class="${how(w)}" aria-label="${text.WAS(letter(w.key), w.kind, s.known[w.key] ? '' : as(w), beyond(s, w.kind), w.key)}"><b>${letter(w.key)}</b><canvas></canvas><span>${text.SHORT[w.kind]}</span>${sign(w.kind)}${differs(w.kind, beyond(s, w.kind))}${how(w) && icon(SIGN[how(w)])}</li>`).join('')}</ul>
        <div><button class="go" data-again>${icon('again')}${text.UI.again}</button><button data-squad aria-label="${text.UI.squad}" title="${text.UI.squad}">${icon('back')}</button><button data-map aria-label="${text.UI.menu}" title="${text.UI.menu}">${icon('map')}</button></div>`;
      $('end').querySelectorAll('canvas').forEach((c, i) => portraits.show(c, s.wild[i].kind));      // who they were, in the coat you know them by
      $('end').hidden = false;
    },
    hideEnd() { $('end').hidden = true; },
    show(v) { $('hud').hidden = !v; if (!v) { hud.hint(); shown[0] = shown[1] = null; planned = 0; hud.calm(); hud.might([0, 0], []); $('end').hidden = true; } },
    // how much of the window the controls cover, so the map can fit in the rest. They slide in, and what counts is where they end up
    insets() {
      if (screen.columns) return screen.columns;
      const top = screen.box($('order')).bottom + 6, c = $('end').hidden ? $('controls') : $('end');      // the result, so whoever is celebrating stays in view
      const bottom = c.hidden ? 24 : screen.h - c.offsetTop;
      return { top, bottom };
    },
  };

  $('recap').firstElementChild.innerHTML = icon('past');
  $('squad').onclick = e => { const b = e.target.closest('[data-id]'); if (b) on.pick(b.dataset.id); };
  $('go').onclick = on.begin;
  $('tools').onclick = e => { const b = e.target.closest('[data-tool]'); if (b) on.tool(b.dataset.tool); };
  $('guess').onclick = e => { const b = e.target.closest('[data-guess]'); if (b) on.guess(+b.dataset.guess); };
  $('end').onclick = e => { if (e.target.closest('[data-again]')) on.again(); else if (e.target.closest('[data-squad]')) on.quit(); else if (e.target.closest('[data-map]')) on.map(); };
  return hud;
}
