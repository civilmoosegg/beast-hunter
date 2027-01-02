// Choosing the squad, against the herd picked on the map. One stage shows what a beast does: the one you point at, or each of them in turn.
import { ROSTER, OFFERED, TUNE, breaksIn, stampede } from '../rules/index.js';
import { text } from '../text/index.js';
import { icon, sign } from './icons.js';
import { HERDS, ROAD, NODES } from '../core/road.js';
import { backdrop } from '../view/backdrop.js';

const $ = id => document.getElementById(id);
// over(id): the map of that fight, already drawn, { canvas, box: the part of it that is the map }, and onMap(id) to see it whole. owns: whether the player can bring a kind. Nothing here shows the coat of one they can't, or what it does, and
// the herd they are up against shows its species and no more
export function createSetup({ portraits, sound, demo, calm, owns, onStart, over, onMap }) {
  const MATCH = { duel: true }, at = () => (herd === 'dummy' ? MATCH : HERDS[herd]);      // the match isn't against a herd, but on a map that is never the same
  const levels = OFFERED, needs = () => (at().runs ? stampede.STAMPEDE.field : TUNE.bring);      // a stampede takes everybody at once
  let herd = 'each', level = 0, squad = [], waiting = 0; const drawn = new Map();      // whether each picture shows its beast, or a wild one
  const draw = (c, kind) => { const has = !!kind && owns(kind); if (drawn.get(c) !== has) { drawn.set(c, has); portraits.show(c, kind ?? 'restless', { wild: !has, near: true }); } };
  const cards = () => [...$('roster').children];
  const sync = () => {
    [...$('levels').children].forEach((b, i) => b.setAttribute('aria-pressed', i === level));
    squad = squad.filter(id => owns(ROSTER.find(b => b.id === id).kind));
    const { of, runs, duel } = at();
    if (of) $('herds').querySelectorAll('canvas:not(.flair)').forEach((c, n) => { if (drawn.has(c)) return; drawn.set(c, false); const kind = of[n]; portraits.show(c, Array.isArray(kind) ? kind[0] : kind, { wild: true }); });
    const flair = $('herds').querySelector('.flair');
    if (flair) backdrop(flair, HERDS[herd].area, NODES.findIndex(n => n.id === herd) + 3);
    cards().forEach((b, i) => {
      const { id, kind } = ROSTER[i], has = owns(kind);
      b.setAttribute('aria-pressed', squad.includes(id)); b.disabled = !has; b.setAttribute('aria-label', has ? `${text.NAMES[kind]}. ${text.ABOUT[kind]}` : text.WILDS.unknown); b.querySelector('b').textContent = has ? text.SHORT[kind] : '?';
      draw(b.firstChild, kind);
    });
    const all = needs(); squad = squad.slice(0, all);
    const left = all - squad.length, b = $('start');
    b.disabled = left > 0; b.setAttribute('aria-label', left ? text.MORE.pick(left) : runs || duel ? text.UI.start : text.UI.begin);
    b.innerHTML = `<span>${left ? text.UI.pick : runs || duel ? text.UI.start : text.UI.fight}</span><i class="slots">${Array.from({ length: all }, (_, n) => `<u class="${n < squad.length ? '' : 'out'}"></u>`).join('')}</i>`;
  };

  // --- the stage ---
  function watch(kind, o) {
    clearTimeout(waiting);
    demo.show(kind, o);
    cards().forEach((b, i) => b.classList.toggle('now', ROSTER[i].kind === demo.kind));
  }
  // nobody has touched anything yet: each beast has its turn
  const tour = i => { const mine = ROSTER.filter(b => owns(b.kind)); if (mine.length) watch(mine[i % mine.length].kind, { times: 1, then: () => tour(i + 1) }); };

  // who it is against
  function against() {
    // the ground of the match and of a random battle is a surprise to look at before choosing: its picture, and a tap sees it whole
    const chart = () => { $('herds').innerHTML = `<button class="chart" aria-label="${text.MATCH.see}" title="${text.MATCH.see}"><canvas></canvas>${icon('scan')}</button>`; $('herds').firstChild.onclick = () => onMap(herd); };
    if (herd === 'dummy') { $('goal-title').textContent = text.MATCH.goal; $('goal-pips').hidden = true; $('goal-about').textContent = ''; return chart(); }
    const h = HERDS[herd], { name, about } = text.HERDS[herd], [mine, needed] = breaksIn(h.area);
    $('goal-title').textContent = h.runs ? text.STAMPEDE.goal : text.GOAL.title; $('goal-pips').hidden = !!h.runs;
    $('goal-about').textContent = h.runs ? text.STAMPEDE.about : `${text.GOAL.about(mine)} ${text.GOAL.how}`;
    $('goal-pips').innerHTML = '<i></i>'.repeat(needed); $('goal-pips').setAttribute('aria-label', text.BROKEN(0, needed));
    if (h.hidden) return chart();      // who comes isn't known, and neither is what may cross it
    $('herds').innerHTML = `<div class="${h.hidden ? 'hidden' : ''}${h.of?.length > 3 ? ' many' : ''}" role="img" aria-label="${name}. ${about}"><span><canvas class="flair"></canvas>${h.of ? '<canvas></canvas>'.repeat(h.of.length) : '<i class="q">?</i>'.repeat(TUNE.random.field)}</span><b>${name}</b></div>`;
  }
  $('levels').innerHTML = levels.map((_, i) => `<button data-i="${i}"><b></b><i>${icon('hit').repeat(i + 1)}</i></button>`).join('');       // the harder, the more claws
  $('levels').hidden = levels.length < 2;
  $('roster').innerHTML = ROSTER.map(b => `<button data-id="${b.id}"><canvas></canvas>${sign(b.kind)}<b></b>${icon('yes')}</button>`).join('');
  // the words, again for each language
  function write() {
    const put = (b, name, about) => { b.querySelector('b').textContent = name; b.setAttribute('aria-label', about); };
    against();
    [...$('levels').children].forEach((b, i) => { const { name, about } = text.LEVELS[levels[i]]; put(b, name, `${name}. ${about}`); b.title = about; });
    sync();
  }

  $('levels').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { level = +b.dataset.i; sound.play('tap'); sync(); } };
  $('roster').onclick = e => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const { id, kind } = ROSTER.find(x => x.id === b.dataset.id);
    watch(kind);
    if (squad.includes(id)) squad = squad.filter(x => x !== id); else if (squad.length < needs()) squad = [...squad, id]; else return;
    sound.play(squad.includes(id) ? 'place' : 'tap', { power: 0.6 }); sync();
  };
  // a pointer that only passes over a card on its way doesn't start anything, and neither does one of a beast that hasn't been caught
  const point = e => { const b = e.target.closest?.('[data-id]'); clearTimeout(waiting); if (b && !b.disabled && e.pointerType !== 'touch') waiting = setTimeout(() => watch(ROSTER.find(x => x.id === b.dataset.id).kind), 160); };
  $('roster').onpointerover = point; $('roster').onpointerleave = () => clearTimeout(waiting);
  $('roster').onfocusin = e => { if (e.target.matches(':focus-visible')) watch(ROSTER.find(x => x.id === e.target.dataset.id).kind); };
  $('start').onclick = () => onStart({ id: herd, herd: at().of, area: at().area, squad: [...squad], level: levels[level] });
  // id: the fight picked on the map. Without one, the last there was
  return { write,
    // the map of the match in its picture, as it is right now
    chart() {
      const c = $('herds').querySelector('.chart canvas'); if (!c?.clientWidth) return;
      const { canvas, box } = over(herd), dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const k = Math.max(w / box.w, h / box.h); c.getContext('2d').drawImage(canvas, box.x + (box.w - w / k) / 2, box.y + (box.h - h / k) / 2, w / k, h / k, 0, 0, w, h);
    },
    show(v, id) { $('setup').hidden = !v; clearTimeout(waiting); demo.stop(); if (v) { if (id) herd = id; if (herd === 'dummy') { const mine = ROSTER.filter(b => owns(b.kind)); if (mine.length === TUNE.bring) squad = mine.map(b => b.id); } against(); sync(); if (calm()) { const first = ROSTER.find(b => owns(b.kind)); if (first) watch(first.kind, { times: 1 }); } else tour(0); } } };
}
