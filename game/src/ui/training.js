// The screen around the training: which round it is, what the dummy has taken and your bravery, the five turns with whose they are, the cards of whoever plays,
// who to place, the tools, how each round went, and the high scores. It shows what it is told and reports what is pressed.
import { DUMMY, KINDS, ROSTER, SPAR, TRAINING, TRAITS, TUNE, kindOf, usable } from '../rules/index.js';
import { text } from '../text/index.js';
import { icon, sign } from './icons.js';
import { move, play } from './moves.js';
import { screen } from '../core/screen.js';

const $ = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms)), sum = l => l.reduce((a, b) => a + b, 0);
const BEATS = [...Array(TUNE.beats).keys()], ROWS = 5, PAIR = 2100;      // how many of the high scores are shown, and how long two cards stay together
const zoom = kind => (kind === 'dummy' ? 0.72 : 1), full = n => Math.min(1, n / TRAINING.plenty);

// on: { pick, tool, begin }, as in ui/hud.js
export function createTrainingPanel({ portraits, sound, calm, on }) {
  const beep = (name, power = 1) => sound.play(name, { power });
  const jump = (e, to, o = {}) => { if (!calm()) e.animate([{ scale: 1 }, { scale: to }, { scale: 1 }], { duration: 330, easing: 'ease-out', ...o }); };
  // every word on it, with where it comes from, to say them all again in another language. And what is said about something without words
  const said = new Map(), named = new Map(), word = (e, f) => { said.set(e, f); e.textContent = f(); }, label = (e, f) => { named.set(e, f); e.setAttribute('aria-label', f()); };
  let hiding, press = null, redraw = null;      // when two cards go away, the main button of a sheet, and how to draw again one that is nothing but words

  // --- the five turns: who moves in each one, and what they did with it, only once they have done it. The two that aren't yours are smaller ---
  const places = () => [...$('strip').querySelectorAll('i')], place = (b, key) => $('strip').querySelector(`li[data-b="${b}"] i[data-key="${key}"]`);
  function draw(list) {
    $('strip').className = `n${list.filter(x => ![SPAR, DUMMY].includes(x.key)).length}${list.some(x => x.key === SPAR) ? ' foe' : ''}`;
    $('strip').innerHTML = `<h2></h2><ol>${BEATS.map(b => `<li data-b="${b}" style="z-index:${BEATS.length - b}"><em>${b + 1}</em><div>${list.map(({ key }) => `<i data-key="${key}" class="${key === SPAR ? 'other spar' : key === DUMMY ? 'other' : ''}"><canvas></canvas></i>`).join('')}</div></li>`).join('')}</ol>`;
    word($('strip').firstChild, () => text.TRAINS.order);
    for (const e of places()) { const { kind } = list.find(x => x.key === e.dataset.key); portraits.show(e.firstChild, kind, { zoom: zoom(kind), near: true, wild: kind === 'sparring' }); }
  }
  const beat = b => $('strip').querySelectorAll('li').forEach((li, i) => { li.classList.toggle('now', i === b); li.classList.toggle('past', i < b); });
  function number(b, key, n, won) {
    const e = place(b, key); if (!e) return;
    const u = e.querySelector('u') ?? e.appendChild(document.createElement('u')); u.className = won ? 'won' : ''; u.dataset.n = won ? n : (+u.dataset.n || 0) + n; u.textContent = (won ? '+' : '') + u.dataset.n;
  }

  // --- a sheet over everything: how a round went, how the training went, the high scores, and who plays ---
  const plates = (took, won) => (took || !won ? `<span class="plate">${icon('hit')}${took}</span>` : '') + (won ? `<span class="plate good">+${won}</span>` : '');
  const ring = n => `<span class="ring" style="--k:${full(n)}"><b>${n}</b></span>`, dummy = n => `<span class="total"><canvas data-kind="dummy"></canvas><b>${n}</b></span>`;
  function sheet(look, html) {
    const box = $('sheet'); box.className = look; box.innerHTML = `<div>${html}</div>`; box.hidden = false; press = redraw = null;
    for (const c of box.querySelectorAll('canvas[data-kind]')) portraits.show(c, c.dataset.kind, { zoom: 0.8, near: true });
    if (!document.activeElement?.closest('#options')) box.querySelector('.go')?.focus({ preventScroll: true });      // so a key is enough to go on
    return { box, one: s => box.querySelector(s), all: s => [...box.querySelectorAll(s)] };
  }
  const close = () => { $('sheet').hidden = true; $('sheet').replaceChildren(); press = redraw = null; };
  const button = (b, f) => { b.onclick = () => { beep('tap'); f(); }; return b; };
  const stays = draws => { draws(); redraw = () => stays(draws); };
  // a number that goes up, and is heard, until it gets there or its sheet has gone
  async function count(e, from, to, ms, each) {
    const t0 = performance.now();
    for (let k = 0; k < 1 && e.isConnected;) { k = Math.min(1, (performance.now() - t0) / ms); const n = String(Math.round(from + (to - from) * (1 - (1 - k) ** 2))); if (e.textContent !== n) { e.textContent = n; each?.(+n); if (k < 1) beep('tap', 0.25); } if (k < 1) await wait(33); }
  }
  const row = (run, i, me) => `<li class="${run ? '' : 'none'}${run && run === me ? ' me' : ''}" aria-label="${run ? `${i + 1}. ${run.kinds.map(k => text.SHORT[k]).join(', ')}. ${text.TRAINS.total(run.n)}` : i + 1}"><em>${i + 1}</em><span>${run ? run.kinds.map(k => `<canvas data-kind="${k}"></canvas>`).join('') : ''}</span><b>${run ? run.n : '–'}</b></li>`;

  const panel = {
    show(v) {
      $('training').hidden = !v; $('training').className = $('dim').className = ''; close(); panel.alone(); panel.team(null); $('show').hidden = true; $('show').replaceChildren(); draw([]); $('strip').classList.add('off'); $('heard').textContent = '';
      if (v) portraits.show($('took').firstElementChild, 'dummy', { zoom: 0.78 });
    },
    words() {
      for (const [e, f] of said) if (e.isConnected) e.textContent = f(); else said.delete(e);
      for (const [e, f] of named) e.setAttribute('aria-label', f());
      redraw?.();
    },
    say(t) { $('heard').textContent = t; },
    // a round begins. How it is going so far just appears
    round(n, { damage, bravery }) {
      $('show').hidden = true; $('show').replaceChildren(); panel.alone(); draw([]); $('strip').classList.add('off');
      $('lap').innerHTML = `<b>${n}</b><span></span><i>${Array.from({ length: TRAINING.rounds }, (_, i) => `<u class="${i + 1 < n ? 'past' : i + 1 === n ? 'now' : ''}"></u>`).join('')}</i>`;
      word($('lap').children[1], () => text.TRAINS.of(TRAINING.rounds)); label($('lap'), () => text.ROUND(n, TRAINING.rounds)); panel.took(damage, true); panel.brave(bravery, true);
    },
    took(n, quiet) { const b = $('took').lastElementChild; if (b.textContent === String(n)) return; b.textContent = n; label($('took'), () => text.TRAINS.took(n)); if (!quiet) jump(b, 1.45); },
    // what has just been won stays white for a moment, as on the bars of a fight
    brave(n, quiet) {
      const b = $('brave').lastElementChild; if (b.textContent === String(n)) return;
      b.textContent = n; label($('brave'), () => text.TRAINS.brave(n)); for (const i of $('brave').querySelectorAll('.bar i')) i.style.width = full(n) * 100 + '%';
      if (!quiet) { jump(b, 1.5); if (!calm()) $('brave').animate([{ boxShadow: '0 0 0 0 #f3b62f' }, { boxShadow: '0 0 0 5px #f3b62f' }, { boxShadow: '0 0 0 0 #f3b62f00' }], { duration: 460 }); }
    },

    // Whose turn is when. slow: in the middle of the screen, one by one, and then all of it once in the order they are going to move. ok: whether it is still wanted
    async order(list, { slow, ok }) {
      draw(list); const { classList } = $('strip');
      if (!slow) {
        classList.add('quick'); beep('whoosh', 0.5);
        for (const b of BEATS) { for (const { key } of list) place(b, key).classList.add('in'); beep('tap', 0.5); await wait(80); if (!ok()) return; }
        await wait(180); if (ok()) classList.remove('quick'); return;
      }
      classList.add('look'); $('dim').className = 'on'; beep('whoosh', 0.6); await wait(420); if (!ok()) return;
      for (const e of places()) { e.classList.add('in'); beep('tap', 0.8); await wait(Math.max(45, 300 / list.length)); if (!ok()) return; }
      await wait(260); if (!ok()) return;
      for (const b of BEATS) { beat(b); beep('blip', 0.35); for (const { key } of list) { const e = place(b, key); e.classList.add('hop'); await wait(list.length < 4 ? 170 : 90); if (!ok()) return; e.classList.remove('hop'); } }
      beat(-1); await wait(220); if (!ok()) return; classList.remove('look'); $('dim').className = '';
    },
    beat,
    acts(b, key, v) { place(b, key)?.classList.toggle('acts', v); },
    // what somebody did stays on its turn, as its symbol. trait: one of the wild area's cards, if it is one. how: what the dummy did, and only being tazed can be seen there
    stamp(b, key, trait, how) {
      const e = place(b, key); if (!e || e.dataset.did) return;
      e.dataset.did = trait ?? how ?? 'other'; e.classList.add(trait ? 'card' : 'plain');
      if (trait) { e.firstChild.outerHTML = move(trait); play(e.firstChild); }
      if (how === 'fizz') { portraits.show(e.firstChild, 'dummy', { zoom: zoom('dummy'), tazed: true }); e.classList.add('zap'); e.insertAdjacentHTML('beforeend', icon('taze')); }
      if (!calm()) e.animate([{ scale: 1.5 }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
    },
    hurt(b, key, n) { number(b, key, n); }, gave(b, key, n) { number(b, key, n, true); },
    tie(b, keys) { for (const k of keys) place(b, k)?.classList.add('tied'); },

    // the cards of whoever plays alone, the same as in the wild area. Each one is lit when it does that
    cards(kind) {
      const all = Object.keys(TRAITS[kind]);
      $('show').innerHTML = `<h3>${sign(kind)}<span></span></h3><ul style="--n:${all.length}">${all.map(t => `<li data-t="${t}">${move(t)}<b></b></li>`).join('')}</ul>`; word($('show').querySelector('h3 span'), () => text.SHORT[kind]);
      for (const li of $('show').querySelectorAll('li')) { const { t } = li.dataset; word(li.lastChild, () => text.TRAIT[t]); }
      $('show').hidden = false;
    },
    light(t) { for (const li of $('show').querySelectorAll('li')) { const lit = li.dataset.t === t; li.classList.toggle('on', lit); if (lit) { li.classList.add('seen'); play(li.firstChild); jump(li, 1.13); } } },
    dark() { $('show').querySelectorAll('li').forEach(li => li.classList.remove('on')); },
    // What somebody did because of somebody else: both cards, side by side. list: [{ id, kind, trait, won }], and join is 'to' when the first one did it to the other
    duo(list, join) {
      const box = $('duo'), key = list.map(x => x.id + x.trait).join(), again = !box.hidden && box.dataset.key === key; clearTimeout(hiding); hiding = setTimeout(panel.alone, PAIR);
      if (!again) {
        box.dataset.key = key; box.hidden = false;
        box.innerHTML = list.map((x, i) => `${i ? `<em>${join === 'to' ? icon('to') : '+'}</em>` : ''}<figure class="${x.id === SPAR ? 'foe' : ''}"><canvas></canvas><b></b>${x.won ? `<u>+${x.won}</u>` : ''}</figure>`).join('');
        box.querySelectorAll('figure').forEach((f, i) => { const { id, kind, trait } = list[i]; if (trait) portraits.act(f.firstChild, kind, trait, { mine: id !== SPAR }); else portraits.show(f.firstChild, kind, { near: true }); word(f.children[1], () => (trait ? text.TRAIT[trait] : text.SHORT[kind])); });
      }
      box.querySelectorAll('figure').forEach((e, i) => jump(e, 1.12, { delay: i * 150 }));
    },
    alone() { clearTimeout(hiding); $('duo').hidden = true; $('duo').replaceChildren(); },

    // who can play this round. p: { deal, mine, hand, need, auto }, or null when nobody is being placed. auto: it begins by itself, so there is no button
    team(p) {
      const box = $('team'); box.className = p && !p.hand ? 'wait' : ''; box.style.setProperty('--n', p?.deal.length ?? 1);
      box.innerHTML = (p?.deal ?? []).map(id => { const kind = kindOf(id); return `<button data-id="${id}" class="${id === p.hand ? 'on' : ''}" aria-pressed="${p.mine.some(m => m.id === id)}" aria-label="${text.NAMES[kind]}"><canvas></canvas>${sign(kind)}<b>${text.SHORT[kind]}</b></button>`; }).join('');
      for (const b of box.children) { portraits.show(b.firstChild, kindOf(b.dataset.id), { near: true }); b.onclick = () => on.pick(b.dataset.id); }
      panel.next(p && !p.auto ? text.UI.start : null, p && p.mine.length < p.need);
    },
    // the round has stopped. v: { s, act }, or null when it goes on
    kit(v) {
      $('training').classList.toggle('visit', !!v);
      $('kit').innerHTML = v ? TRAINING.tools.map(t => `<button data-t="${t}" aria-pressed="${v.act?.type === t}" ${usable(v.s, t) ? '' : 'disabled'}>${icon(t)}<b>${text.TOOL[t]}</b></button>`).join('') : '';
      for (const b of $('kit').children) b.onclick = () => on.tool(b.dataset.t);
      panel.next(v ? text.UI.on : null);
    },
    next(says, off = false) { $('next').hidden = !says; $('next').disabled = !!off; $('next').textContent = says ?? ''; },
    // nobody in hand yet: this is where it starts
    nudge() { for (const b of $('team').children) { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); } },
    // for the keyboard: the button of a sheet, if there is one open
    press() { if (!$('sheet').hidden) press?.click(); return !$('sheet').hidden; },
    // the same through the whole round, whatever is on the screen, so the map doesn't move
    insets(round) { const { columns } = screen, end = $('strip').offsetTop + $('strip').offsetHeight; return columns ? { ...columns, top: end - 6 } : { top: Math.max(end - 10, 60), bottom: Math.max($('low').offsetHeight, round <= TRAINING.alone ? 122 : 142) + 10 }; },

    // How the round went, slowly: each one beat by beat, then what the dummy has taken and your bravery. Pressing the button shows the rest at once. rows: [{ kind, hits, gave, tied, won }]
    async result(n, rows, was, now, ok) {
      const { one, all } = sheet('', `<p></p><h2></h2><ul>${rows.map(r => `<li><canvas data-kind="${r.kind}"></canvas><ol>${r.hits.map((h, i) => `<li class="${r.tied[i] ? 'tied' : ''} ${h ? 'hit' : r.gave[i] ? 'gave' : ''}"><em>${i + 1}</em><b>${h || (r.gave[i] ? '+' + r.gave[i] : '·')}</b></li>`).join('')}</ol><strong>${plates(sum(r.hits), r.won)}</strong></li>`).join('')}</ul>
        <div class="both">${dummy(was.damage)}${ring(was.bravery)}</div><button class="go"></button>`);
      word(one('p'), () => text.ROUND(n, TRAINING.rounds)); word(one('h2'), () => text.STEP.over); word(one('.go'), () => text.UI.on); panel.say(`${text.STEP.over}. ${text.TRAINS.took(now.damage)}. ${text.TRAINS.brave(now.bravery)}`);
      let fast = false; const next = new Promise(done => { press = button(one('.go'), done); }).then(() => { fast = true; }), rest = ms => Promise.race([wait(ms), next]); beep('whoosh');
      await rest(900); if (!ok()) return;
      for (const li of all('ul>li')) {
        for (const b of li.querySelectorAll('ol>li')) { const did = b.matches('.hit,.gave'); b.classList.add('in'); if (!fast) beep(did ? 'thud' : 'tap', did ? 0.45 : 0.3); await rest(did ? 330 : 170); if (!ok()) return; }
        li.classList.add('done'); if (!fast) beep('stomp', 0.8); await rest(480); if (!ok()) return;
      }
      await rest(250); if (!ok()) return;
      const total = one('.total b'), gold = one('.ring'), level = k => gold.style.setProperty('--k', full(k));
      one('.total').classList.add('in'); if (!fast && now.damage > was.damage) await count(total, was.damage, now.damage, 900); total.textContent = now.damage; if (!ok()) return;
      gold.classList.add('in'); if (!fast && now.bravery > was.bravery) await count(gold.firstChild, was.bravery, now.bravery, 600, level); gold.firstChild.textContent = now.bravery; level(now.bravery); if (!ok()) return;
      beep('coin'); one('.go').classList.add('call'); await next; if (ok()) close();
    },
    // How the whole training went: who did how much of it, what the dummy took, and then the bravery, which counts three times. rows: [{ kind, took, won }]
    async over(rows, end, ok) {
      const { times } = TRAINING, most = Math.max(1, ...rows.map(r => r.took + times * r.won));
      const { one, all } = sheet('final', `<h2></h2><ul>${rows.map(r => `<li><canvas data-kind="${r.kind}"></canvas><span class="share"><i style="--w:${r.took / most}"></i><i class="gold" style="--w:${times * r.won / most}"></i></span><strong>${plates(r.took, r.won)}</strong></li>`).join('')}</ul>
        <div class="adds">${dummy(end.damage)}<em>+</em>${ring(end.bravery)}<em class="times">×${times}</em></div><b class="grand">0</b><button class="go"></button>`);
      word(one('h2'), () => text.TRAINS.over); word(one('.go'), () => text.UI.on); panel.say(`${text.TRAINS.over}. ${text.TRAINS.total(end.total)}`); beep('won', 0.8);
      const next = new Promise(done => { press = button(one('.go'), done); }), pressed = next.then(() => 'on'), step = async ms => await Promise.race([wait(ms), pressed]) !== 'on' && ok(), lands = q => one(q).classList.add('in');
      const play = async () => {
        if (!await step(500)) return; for (const li of all('ul>li')) { li.classList.add('done'); beep('stomp', 0.8); if (!await step(360)) return; }
        lands('.total'); await count(one('.grand'), 0, end.damage, 900); if (!await step(250)) return;
        lands('.ring'); beep('brave'); if (!await step(620)) return; lands('.times'); beep('stomp'); if (!await step(420)) return;
        await count(one('.grand'), end.damage, end.total, 1300); if (ok()) { beep('coin'); one('.go').classList.add('call'); }
      };
      await Promise.race([play().then(() => next), next]);
    },
    // The best ones, each signed by the three that did it, and yours under them if it isn't there. me: the one that has just ended, or null from the menu
    scores(top, me, { again, leave }) {
      const at = top.indexOf(me), best = at === 0 && top.length > 1, draws = () => {
        const { one } = sheet(me ? 'board' : 'board plain', `<h2>${best ? text.TRAINS.best : text.TRAINS.scores}</h2><ol class="rows">${Array.from({ length: ROWS }, (_, i) => row(top[i], i, me)).join('')}${at >= ROWS ? row(me, at, me) : ''}</ol><div class="ends">${again ? `<button class="go">${text.UI.again}</button>` : ''}<button class="go menu">${text.UI.menu}</button></div>`);
        if (again) button(one('.go'), again); button(one('.menu'), leave); press = one('.go');
      };
      stays(draws); beep(at === 0 ? 'won' : 'coin');
    },
    // Who plays, when more have been caught than can. want: those that are chosen to begin with
    choose(mine, want, start) {
      const { brings } = TRAINING, draws = () => {
        const { one, all } = sheet('three plain', `<h2>${text.TRAINS.pick(brings)}</h2><div class="nine">${ROSTER.filter(b => mine.includes(b.kind)).map(({ kind }) => `<button data-kind="${kind}" aria-pressed="${want.includes(kind)}"><canvas data-kind="${kind}"></canvas><b>${text.SHORT[kind]}</b></button>`).join('')}</div><button class="go" ${want.length === brings ? '' : 'disabled'}>${text.UI.start}</button>`);
        for (const b of all('.nine button')) button(b, () => { const { kind } = b.dataset; want = want.includes(kind) ? want.filter(k => k !== kind) : [...want, kind].slice(-brings); marks(); });
        // only what changes: drawn again, the whole sheet would come in again with each one
        const marks = () => { for (const b of all('.nine button')) b.setAttribute('aria-pressed', want.includes(b.dataset.kind)); one('.go').disabled = want.length !== brings; };
        press = button(one('.go'), () => start(want));
      };
      stays(draws);
    },
    close,
  };
  $('next').onclick = () => on.begin();
  return panel;
}
