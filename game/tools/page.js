// For checking the game in a browser, from its console or from an agent driving it:
//   const t = await import('/tools/page.js')
//   await t.look()            every screen: how much there is to read, and what doesn't fit
//   await t.look('es')        the same in another language, and then back to the one there was
//   await t.fights(3)         whole fights with random choices, and any error
//   await t.cards()          every behavior of the wild area: its symbol, and what the portrait does as a row of pictures. A click takes them away
//   await t.demos()           every three-step demo as a row of pictures, at the size of a phone. A click takes them away
//   await t.wild()           the wild area played with the pointer, from the first animal to the answers. t.wild({ right: 0 }) loses the bet
//   await t.train(['wary', 'finisher', 'nimble'])     a whole training with random choices, as fast as it goes. It counts as one of yours, so not at the player's address
//   await t.rush()           a whole stampede with random choices. t.rush({ until: 'turn' }) stops at the first turn, with everybody placed
//   await t.start(['restless', 'wary', 'dominant'], ['r', 'd', 'p2', 'w', 't', 's'], [['p2', 1, 2], ['r', 3, 2]])      sets a board up
// It turns the clock by hand, so it works in a tab nobody is looking at. It never touches the settings.
import { createDemo } from '../src/demo.js';
import { move, play } from '../src/ui/moves.js';
import { screen } from '../src/core/screen.js';
import { text } from '../src/text/index.js';
import { DUMMY, KINDS, LEVELS, OFFERED, ROSTER, SPAR, TOOLS, TRAINING, TRAITS, TUNE, aims, canPlace, newTraining, opening, says, stampede as herds, match as duels, usable } from '../src/rules/index.js';

const { world, fight, steps, clock, speak, language } = globalThis.game, $ = id => document.getElementById(id);
steps.off = true;      // the names of the steps take real time, and here nobody reads them
const pickOne = l => l[Math.floor(Math.random() * l.length)];
const count = s => (s.match(/[\p{L}\p{N}+−]+/gu) || []).length;

export const errors = [];
addEventListener('error', e => { if (!/^ResizeObserver loop/.test(e.message)) errors.push(e.message); });      // that one only says a canvas changed size
addEventListener('unhandledrejection', e => errors.push(String(e.reason)));
const warn = console.warn; console.warn = (...a) => { errors.push(a.join(' ')); warn(...a); };

// An error while drawing stops it for good, and it could have happened before this file was here to see it.
// It counts the page's own frames, because a tab nobody looks at has very few.
async function drawn() { const was = game.frames; for (let i = 0; i < 3; i++) await Promise.race([new Promise(requestAnimationFrame), new Promise(r => setTimeout(r, 4000))]); if (!document.hidden && game.frames === was) errors.push('nothing is being drawn any more: see the console'); return [...errors]; }
const hop = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
export async function run(ms) { for (let t = 0; t < ms; t += 20) { world.update(clock.tick(20), 20); fight.follow(); game.order.follow(!!fight.state && $('end').hidden); await hop(); } }
export const hex = (c, r) => r * world.map.cols + c;

// places: [id, column, row]. level: 'regular', 'medium' or 'boss'
export async function start(herd, squad = ['r', 'd', 'p2', 'w', 't', 's'], places = [], level = 'regular') {
  globalThis.game.open('fight');
  fight.start({ herd, squad, level });
  for (const [id, c, r] of places) { fight.pick(id); fight.choose(hex(c, r)); }
  await run(700);
}
export function placeAnywhere() {
  for (let n = 0; fight.state.mine.length < 3 && n < 900; n++) {
    const id = [...document.querySelectorAll('#squad button')].filter(b => !b.disabled).map(b => b.dataset.id).find(x => !fight.state.mine.some(m => m.id === x));
    if (fight.state.selected !== id) fight.pick(id);
    fight.choose(Math.floor(Math.random() * world.map.cells));
  }
}
const until = async there => { await hop(); for (let i = 0; i < 5000 && !there(); i++) { world.update(clock.tick(20), 20); await hop(); } await run(400); };
export const stopped = () => !!fight.state?.visit;
// plays up to where the round stops, or to its end if the fight ends before
export async function half() { $('go').click(); await until(() => !$('controls').hidden || !$('end').hidden); }
// A herd that has already been broken twice, right after a round: a fourth one has just come in, or all of them have learned everything.
export async function grown(level) {
  await start(['restless', 'wary', 'dominant'], undefined, [], level);
  Object.assign(fight.state.fight, { breaks: [0, 2], pool: [20, TUNE.max[1]] }); placeAnywhere(); await round(); await run(2600);
}
// and the rest of it. tool: the one to use, on anything it can be used on
export async function rest(tool) {
  const { s } = fight.state.visit;
  if (tool && usable(s, tool)) { fight.tool(tool); while (stopped()) { const { act } = fight.state.visit, kinds = says(s, act); if (kinds.length) fight.say(pickOne(kinds).as); else fight.choose(pickOne(aims(s, act)).hex); } }
  if (stopped()) $('go').click(); await until(() => (!$('controls').hidden && !stopped()) || !$('end').hidden);
}
export async function round(tool) { await half(); if (stopped()) await rest(tool); }
export async function fights(n = 3) {
  const out = [], ids = ['r', 'w', 'd', 'v', 's', 't', 'p1', 'p2', 'p3'];
  for (let i = 0; i < n; i++) {
    const level = pickOne(Object.keys(LEVELS));
    await start(null, [...ids].sort(() => Math.random() - 0.5).slice(0, 6), [], level);
    while (!fight.state.fight.over) { placeAnywhere(); await round(pickOne([null, ...Object.keys(TOOLS)])); }
    out.push(`${level}: ${fight.state.fight.over} in ${fight.state.fight.round}`);
  }
  return { out, errors: await drawn() };
}

// --- the wild area, played as a person would: with a pointer, and only on what can be seen ---
const area = () => globalThis.game.wild, pointer = (type, at, id = 1) => $('wilds').dispatchEvent(new PointerEvent('pointer' + type, { clientX: at.x, clientY: at.y, pointerId: id, pointerType: 'touch', bubbles: true, cancelable: true }));
export async function live(ms, until, each) { let t = 0; for (; t < ms && !until?.(); t += 20) { each?.(); area().update(20); await hop(); } return t; }
// where one is on the screen, and whether nothing covers it
export function spotOf(key) { const w = area().world, a = w.get(key); if (!a) return null; const f = a.foot(), p = w.camera.toScreen(f.x, f.y - a.z - a.rig.tall * 0.45); return { ...p, clear: document.elementFromPoint(p.x, p.y) === $('wilds') }; }
const middle = key => { const a = area().world.get(key); area().world.camera.go(a.x, a.y); };
export async function press(key) { middle(key); await live(700); const at = spotOf(key); pointer('down', at); pointer('up', at); await live(60); return at; }
// holds on to one until it is observed, and then until `enough` things of it are known. Returns how long each part took, in seconds
export async function observe(key, enough = 3) {
  const w = area(), out = { kind: globalThis.game.journal.who(key).kind, full: 0, marks: [] }; let down = false, t = 0;
  middle(key); await live(500);
  const each = () => {
    t += 20; const at = spotOf(key); if (!at) return;
    const { mark } = w.state;
    if (mark && !mark.hit && mark.t > 500) { if (down) pointer('up', at); pointer('down', at); pointer('up', at); down = false; out.marks.push([mark.trait, Math.round(t / 1000)]); return; }
    if (w.mode !== 'watch') return;
    if (!at.clear && !down) middle(key); else if (!down) { pointer('down', at); down = true; } else pointer('move', at);
  };
  const seen = () => globalThis.game.journal.who(key)?.seen.length ?? 0;
  out.full = await live(60000, () => w.gaze.on || w.mode !== 'watch', each) / 1000;
  if (enough) await live(240000, () => w.mode !== 'watch' || seen() >= enough, each);
  if (down) pointer('up', spotOf(key)); await live(100);
  return { ...out, seconds: Math.round(t / 1000), mode: w.mode };
}
// right: how many of the three tokens go where they should. Some kinds only have two others
export async function wild({ kind, right = 3 } = {}) {
  const { journal, roam } = globalThis.game; if (!area()?.active) roam(); await live(300);
  const here = () => area().field.here, one = here().find(x => (kind ? x.kind === kind : !journal.has(x.kind)));
  const seen = await observe(one.key); await live(3000, () => area().mode === 'bet');
  if (area().mode !== 'bet') return { ...seen, stopped: area().mode };
  const same = here().filter(x => x.kind === one.kind && x.key !== one.key).slice(0, right), other = here().filter(x => x.kind !== one.kind && !area().world.get(x.key).sure);
  for (const x of [...same, ...other.slice(0, 3 - same.length)]) for (let i = 0; i < 6 && !area().state.tokens.includes(x.key); i++) await press(x.key);
  const placed = area().state.tokens.length; $('reveal').click();
  const took = await live(40000, () => area().mode === 'watch'); await live(3000);
  return { ...seen, placed, answers: took / 1000, caught: journal.caught, left: here().length, errors };
}

// --- the training ---
// each: called with a name whenever there is something to look at, and it waits for it
export async function train(kinds = ['wary', 'finisher', 'nimble'], each = () => {}) {
  const { open } = globalThis.game; open('training'); const T = globalThis.game.training; T.enter(kinds); let was = '', t0 = performance.now(); const { cells } = T.world.map, runs = globalThis.game.records.top.length;
  const say = async name => { if (name !== was) await each(was = name); };
  while (T.active && performance.now() - t0 < 600000) {
    const { state } = T, p = state?.placing, v = state?.visiting; T.update(20); await hop();
    if (globalThis.game.records.top.length > runs) { await new Promise(r => setTimeout(r, 300)); await say('the high scores'); break; }
    if (p) { await say(`round ${state.s.round}, placing`); const id = p.deal.find(d => !p.mine.some(m => m.id === d)); if (p.need > 1 && p.mine.length === p.need) { T.begin(); continue; } T.pick(id); for (let i = 0; i < 400; i++) { const hex = Math.floor(Math.random() * cells); if (canPlace(state.s, hex) && !p.mine.some(m => m.pos === hex)) { T.choose(hex); break; } } }
    else if (v) { await say(`round ${state.s.round}, your turn`); const tool = pickOne(TRAINING.tools.filter(x => usable(v.s, x))); if (!tool || Math.random() < 0.2) { T.begin(); continue; } if (!v.act) T.tool(tool); else T.choose(pickOne(aims(v.s, v.act)).hex); }
    else if (!$('sheet').hidden && $('sheet').querySelector('.call')) { await say(`after round ${state.s.round}`); T.begin(); }
  }
  return { top: globalThis.game.records.top[0], last: globalThis.game.records.last, seconds: Math.round((performance.now() - t0) / 1000), errors: await drawn() };
}

// --- the stampede ---
// until: 'place', 'turn' or 'end'. each: called with a name whenever there is something to look at
export async function rush({ squad = ['r', 'w', 'v', 'p1', 'd'], until = 'end', each = () => {} } = {}) {
  const { open } = globalThis.game; open('stampede'); const R = globalThis.game.run, t0 = performance.now(), { cells } = herds.range; R.start({ id: 'rush', squad, free: true }); let was = '';
  const say = async name => { if (name !== was) await each(was = name); }, turn = async (ms, there) => { for (let t = 0; t < ms && !there?.(); t += 20) { R.update(20); await hop(); } };
  while ($('ended').hidden && performance.now() - t0 < 300000) {
    const { placing: p, visiting: v, s } = R.state ?? {};
    if (p) { await turn(300); await say('placing'); if (until === 'place') return; for (let i = 0; i < 2000 && p.hand; i++) R.choose(Math.floor(Math.random() * cells)); await say('all placed'); R.begin(); }
    else if (v) { await turn(1500); await say('your turn'); if (until === 'turn') return; const act = pickOne([null, ...herds.choices(s)]); if (act) { R.tool(act.type); await say(`your turn, ${act.type}`); if (act.type === 'haul') R.choose(s.solids[act.target].pos); if (act.type === 'taze') act.to = [...Array(cells).keys()].find(h => herds.columnOf(s.lane, h) === act.target); R.choose(act.to); if (R.state?.visiting === v) R.choose(act.to); } if (R.state?.visiting === v) R.begin(); }
    await turn(20);
  }
  const { s } = R.state; await say('the end');
  return { over: s.over, rounds: s.round, bravery: s.bravery, seconds: Math.round((performance.now() - t0) / 1000), errors: await drawn() };
}
// a match against the rival ship, with any place and any tool. until: 'place' or 'turn' leaves it there
export async function versus({ squad = ['wary', 'finisher', 'nimble', 'thrower', 'dominant', 'scavenger'], until = 'end', rounds = 6, each = () => {} } = {}) {
  const { open } = globalThis.game; open('dummy'); const D = globalThis.game.duel, t0 = performance.now(); $('setup').hidden = true; D.start(squad); let was = '';
  for (const id of ['ours', 'theirs']) if (+$(id).querySelector('.num').textContent) throw Error('a match begins with the score of the one before');
  const say = async name => { if (name !== was) await each(was = name); }, turn = async ms => { for (let t = 0; t < ms; t += 20) { D.update(20); await hop(); } };
  while ($('outcome').hidden && performance.now() - t0 < 300000) {
    const { placing: p, visiting: v, s } = D.state ?? {}; if (s.round > rounds) return;
    if (p) { await turn(300); await say(`round ${s.round}, placing ${D.state.sides[0].length + 1}`); if (until === 'place') return; for (let i = 0; i < 4000 && D.state.placing === p; i++) D.choose(Math.floor(Math.random() * D.world.map.cells)); }
    else if (v) { await turn(1500); await say(`round ${s.round}, your turn`); if (until === 'turn') return; const t = pickOne(duels.TOOLKIT); D.tool(t); await say(`round ${s.round}, ${t}`); if (t === 'haul') { D.choose(pickOne(v.now.solids)); const to = pickOne(duels.lands(v.now, v.target)); D.choose(to); } if (D.state.visiting === v) D.begin(); }
    await turn(20);
  }
  const { s } = D.state; await say('the end of the match');
  return { over: s.over, score: s.score, pool: s.pool.slice(0, 2), seconds: Math.round((performance.now() - t0) / 1000), errors: await drawn() };
}
async function matches(note) {
  const { open } = globalThis.game, wait = ms => new Promise(r => setTimeout(r, ms)); open('dummy'); const D = globalThis.game.duel, until = async (e, name) => { for (let i = 0; i < 200 && !e.classList.contains(name); i++) await wait(25); };
  await wait(300); note('match, choosing the squad'); $('herds').querySelector('.chart').click(); await wait(100); note('match, the whole map'); $('commit').click();
  await versus({ rounds: 2, each: name => note('match, ' + name) });
  // what takes the whole screen, and takes real time
  const { s, sides } = D.state, off = steps.off; steps.off = false;
  D.scenes.opening(D.panel.homes()); await wait(400); note('match, what it is about'); steps.skip();
  D.scenes.after(s, sides, { on: text.ROUND(2, 6), title: text.STEP.over }); await until($('after'), 'grown'); await wait(600); note('match, how a round went'); steps.skip();
  steps.band('fight', { on: text.ROUND(6, 6), title: text.MATCH.last, sub: D.panel.meal(2), ms: 3000, hard: true }); for (const a of $('band').getAnimations({ subtree: true })) { a.pause(); a.currentTime = 1400; } note('match, the last round'); steps.skip();
  const all = duels.join(duels.newMatch(null, Math.random), [0, 3].map(n => ROSTER.slice(n, n + 6).map(b => b.id))), free = (k, on) => { let pos; do pos = Math.floor(Math.random() * 117); while (!duels.canStand(all, on, pos)); return { id: pickOne(duels.rested(all, k).filter(id => !on[k].some(u => u.id === id))), pos }; };
  while (!all.over) { const on = [[], []]; for (const k of duels.turns(all)) on[k].push(free(k, on)); duels.playMatch(all, on, [0, 1].map(() => ({ type: pickOne(['taze', 'food']) })), Math.random); }
  D.panel.end(all); const ends = D.scenes.ending(D.panel.result(), all, duels.totals(all)); await wait(2500); note('match, the bars fill'); steps.skip(); await ends; D.panel.done(all); note('match, the end'); steps.off = off;
}
async function range(note) { await rush({ each: name => note('stampede, ' + name) }); }

// Returns how long each demo takes, in seconds.
export async function demos(kinds = Object.keys(KINDS), shots = 6, w = 206, h = 85) {
  const sheet = document.createElement('div'), took = {}, box = c => { c.style.cssText = `width:${w}px;height:${h}px;background:#dd9b20`; return c; };
  sheet.style.cssText = `position:fixed;inset:0;z-index:99;background:#fff;display:grid;grid-template-columns:repeat(${shots},${w}px);gap:3px 5px;align-content:start;overflow:auto`;
  sheet.onclick = () => sheet.remove(); document.body.append(sheet);
  for (const k of kinds) {
    const c = box(document.createElement('canvas')), all = []; let t = 0, done = false;
    c.style.position = 'fixed'; c.style.left = '-999px'; document.body.append(c);
    const d = createDemo(c); d.show(k, { times: 1, then: () => { done = true; } });
    while (!done && t < 30000) {
      d.update(20); t += 20; await hop();
      if (t % 100 === 0 && !done) { const s = box(document.createElement('canvas')); s.width = c.width; s.height = c.height; s.getContext('2d').drawImage(c, 0, 0); all.push(s); }
    }
    took[k] = t / 1000; c.remove();
    for (let i = 0; i < shots; i++) sheet.append(all[Math.min(all.length - 1, Math.round((i + 0.6) * all.length / (shots + 0.4)))]);
  }
  return took;
}

// Every behavior card of the wild area, as rows of pictures over time. A click takes them away
export async function cards(shots = 5, w = 112, h = 62) {
  const { portraits } = globalThis.game, sheet = document.createElement('div'); sheet.onclick = () => sheet.remove();
  sheet.style.cssText = `position:fixed;inset:0;z-index:99;background:#fff;display:grid;grid-template-columns:${`64px ${`${w}px `.repeat(shots)}`.repeat(2)};gap:2px;align-content:start;overflow:auto;font:11px sans-serif`; document.body.append(sheet);
  const box = () => { const c = document.createElement('canvas'); c.style.cssText = `width:${w}px;height:${h}px;background:#d9f7fb`; return c; };
  const all = Object.keys(KINDS).flatMap(k => Object.keys(TRAITS[k]).map(t => { const c = box(), row = [c]; c.style.position = 'fixed'; c.style.left = '-999px'; sheet.append(c); portraits.act(c, k, t); return { k, t, c, row, shots: [] }; }));
  for (let i = 0; i < shots * 14; i++) { portraits.update(20); if (i % 14 === 13) for (const o of all) { const s = box(); s.width = o.c.width; s.height = o.c.height; s.getContext('2d').drawImage(o.c, 0, 0); o.shots.push(s); } }
  for (const o of all) { const name = document.createElement('span'); name.innerHTML = `${o.k} ${o.t}${move(o.t)}`; name.onpointerenter = () => play(name.lastChild); o.c.remove(); sheet.append(name, ...o.shots); }
}

// --- how much there is to read ---
// .spoken is only for whoever can't see the screen
const seen = e => !e.closest('.spoken') && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getClientRects().length > 0;
// every piece of text on the page now, one for each innermost element
export function words() {
  const texts = [...document.body.querySelectorAll('*')].filter(e => !['SCRIPT', 'STYLE'].includes(e.tagName) && seen(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())).filter((e, _, all) => !all.some(p => p !== e && p.contains(e)))
    .map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean);
  return { words: texts.reduce((n, t) => n + count(t), 0), sentences: texts.filter(t => count(t) > 5) };
}
// what is said while a round plays: over the beasts, and in the bar
async function heard(play) {
  const over = [], told = [], word = world.fx.word, box = $('msg'), shown = !box.classList.contains('spoken'), watch = new MutationObserver(() => { if (shown && $('controls').hidden && !box.hidden && box.textContent) told.push(box.textContent); });
  world.fx.word = (x, y, text, o) => { over.push(text); return word.call(world.fx, x, y, text, o); };
  watch.observe(box, { childList: true, characterData: true, subtree: true });
  const from = clock.now; await play(); await hop();
  watch.disconnect(); world.fx.word = word;
  const sum = l => l.reduce((n, t) => n + count(t), 0);
  return { seconds: Math.round((clock.now - from) / 1000), overBeasts: sum(over), inTheBar: sum(told), longest: told.sort((a, b) => count(b) - count(a))[0] };
}

// --- what doesn't fit ---
export function fits() {
  const out = [], box = screen.box, name = e => e.id || `${e.parentElement.id} ${e.innerText.slice(0, 20).replace(/\s+/g, ' ')}`, W = screen.w, H = screen.h;
  const over = $('options'), o = box(over);
  if (seen(over) && (o.left < 0 || o.right > W || o.bottom > H || over.scrollHeight > over.clientHeight + 1)) out.push('the settings need scrolling, or are partly off the screen');
  const aside = e => e.closest('#strip li:not(.view)'), panels = [...document.querySelectorAll(`#p0,#p1,#round,#m0,#m1,#corner button,#order i,#hint,#guess button,#recap summary,#squad button,#go,#end,#nine,#ask,${screen.small ? '#watch>*' : '#watch'},#step div,#band div,#aim,#card,#corner button,.edge,#roster button,#lap,#took,#brave,#strip i,#show,#duo,#team button,#kit button,#next,#sheet>div,#nerve,#hull,#ours,#theirs,#when,#queue i,#six button,#gadgets button,#commit,#outcome,#after section,#after .sums,#five button,#means button,#dash,#ended`)].filter(e => seen(e) && !aside(e)), sheet = e => !!e.closest('#sheet');
  for (const e of panels) { const b = box(e); if (b.left < -1 || b.top < -1 || b.right > W + 1 || b.bottom > H + 1) out.push(`${name(e)} is partly off the screen`); }
  panels.forEach((a, i) => panels.slice(i + 1).forEach(b => {
    if (a.id[0] === 'm' && a.id.length === 2 || b.id[0] === 'm' && b.id.length === 2 || [a.id, b.id].some(id => id === 'end' || id === 'ended' || id === 'outcome' || id === 'aim') || [a, b].some(e => e.closest('#after')) || sheet(a) || sheet(b) || a.closest('#strip') && b.closest('#strip') || screen.small && [a, b].some(e => e.closest('#step:not(.near),#band'))) return;      // tabs that hang from a bar, the result and the goal on top of everything, and the name of a step over the columns
    const p = box(a), q = box(b); if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 3 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 3) out.push(`${name(a)} covers ${name(b)}`);
  }));
  // the portraits of the order stick out of their circles
  for (const e of [...document.querySelectorAll('button,summary,p,h1,h2,b,small,span,em')].filter(e => seen(e) && !e.closest('#order,#queue'))) {
    if (e.innerText?.trim() && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') out.push(`"${e.innerText.slice(0, 24)}" is cut off`);
    if (e.innerText?.trim() && parseFloat(getComputedStyle(e).fontSize) < 11) out.push(`"${e.innerText.slice(0, 24)}" is smaller than 11 px`);
  }
  for (const b of [...document.querySelectorAll('#cards b,#show b,#duo b')].filter(seen)) { const p = box(b), q = box(b.parentElement); if (p.bottom > q.bottom - 1 || p.top < q.top) out.push(`the card "${b.innerText}" is cropped`); }
  // a thin button can be pressed a little outside of it, on an ::after that sticks out
  const more = (e, a, b) => { const o = getComputedStyle(e, '::after'); return o.content !== 'none' && o.position === 'absolute' ? Math.max(0, -parseFloat(o[a])) + Math.max(0, -parseFloat(o[b])) : 0; };
  if (Math.min(W, H) < 600) for (const e of [...document.querySelectorAll('button,summary')].filter(seen)) if (Math.min(box(e).height + more(e, 'top', 'bottom'), box(e).width + more(e, 'left', 'right')) < 39.5) out.push(`${name(e)} is a small target: ${Math.round(box(e).width)} by ${Math.round(box(e).height)}`);
  const place = !$('run').hidden ? $('ended').hidden && globalThis.game.run.world : !$('training').hidden ? $('sheet').hidden && !$('dim').className && globalThis.game.training.world : !$('hud').hidden && $('end').hidden && $('goal').hidden && world;
  if (place && $('band').hidden) {
    const at = [...Array(place.map.cells).keys()].map(p => { const s = place.spot(p); return place.camera.toScreen(s.x, s.y); }), under = at.filter(p => p.x < 0 || p.x > W || p.y < 0 || p.y > H || panels.some(e => { const b = box(e); return p.x > b.left && p.x < b.right && p.y > b.top && p.y < b.bottom; })).length;
    if (under) out.push(`${under} hexes are covered or off the screen`);
    const wide = Math.abs(place.camera.toScreen(place.spot(1).x, 0).x - place.camera.toScreen(place.spot(0).x, 0).x);
    if (wide < 32) out.push(`hexes are only ${Math.round(wide)} px wide, hard to tap`);
  }
  return [...new Set(out)];
}

// what is still coming in is measured where it ends up, or it would look cut off now and then
const arrive = () => { for (const a of document.getAnimations()) if (a.playState === 'running' && a.effect.getComputedTiming().endTime !== Infinity) a.finish(); };

// The training: its first round for real, and then only its panel is filled in, so nothing that is remembered changes
async function yard(note) {
  const { open, yard: p } = globalThis.game, all = ROSTER.map(b => b.kind), yes = { slow: false, ok: () => true }, turn = async ms => { for (let t = 0; t < ms; t += 20) { T.update(20); await hop(); } }; let n = 0;
  open('training'); const T = globalThis.game.training, squad = ['w', 'v', 'p1'], best = [312, 264, 251, 240, 198, 122].map((n, i) => ({ n, kinds: [all[i], all[i + 1], all[i + 2]] }));
  p.choose(all, all.slice(0, 3), () => {}); await hop(); note('training, who plays');
  T.enter(['wary', 'finisher', 'nimble']); for (let i = 0; i < 900 && !T.state.placing; i++) await turn(20); await turn(900); note('training, placing one');
  // the way a round of these begins. ids: who plays
  const begin = async (round, ids, o = yes) => { p.round(round, { damage: 128, bravery: 57 }); const s = newTraining(squad); s.round = round; T.world.camera.insets = p.insets(round); const list = [...(ids.includes('v') && ids.length === 1 ? [] : [{ key: SPAR, kind: 'sparring' }]), ...ids.map(id => ({ key: id, kind: ROSTER.find(b => b.id === id).kind })), { key: DUMMY, kind: 'dummy' }]; if (o) await p.order(list, o); return s; };
  const done = ids => { for (let b = 0; b < TUNE.beats; b++) for (const id of ids) { const k = ROSTER.find(x => x.id === id).kind; p.stamp(b, id, Object.keys(TRAITS[k])[b % 3]); p.hurt(b, id, 14); } p.beat(4); p.acts(4, ids[0], true); p.tie(4, ids); };
  p.team(null);
  for (const { id, kind } of ROSTER) { await begin(2, [id]); p.cards(kind); T.world.camera.insets = p.insets(2); done([id]); await turn(1200); note('training, alone: ' + kind); }
  for (const [round, ids] of [[4, squad.slice(0, 2)], [7, squad]]) {
    await begin(round, ids, null); p.team({ deal: ids, mine: [{ id: 'w' }], hand: ids[1], need: ids.length, auto: false }); T.world.camera.insets = p.insets(round); await turn(1200); note(`training, placing ${ids.length}`); p.team(null);
    let on = true; const slow = begin(round, ids, { slow: true, ok: () => on }); for (let i = 0; i < 4000 && !$('strip').classList.contains('look'); i++) await hop(); for (let i = 0; i < 400 && $('strip').querySelectorAll('.in').length < 5 * (ids.length + 2); i++) await new Promise(r => setTimeout(r, 20)); note(`training, the order of ${ids.length}`); on = false; await slow; $('dim').className = '';
    const s = await begin(round, ids); done(ids); T.world.camera.insets = p.insets(round); await turn(1200); note(`training, ${ids.length} at once`);
    p.duo([{ id: 'p1', kind: 'nimble', trait: 'dash' in TRAITS.nimble ? 'dash' : Object.keys(TRAITS.nimble)[0] }, { id: 'v', kind: 'finisher' }, { id: 'w', kind: 'wary', trait: 'brace', won: 3 }].slice(0, ids.length)); await hop(); note(`training, ${ids.length} together`); p.alone();
    if (round === 4) { const { s: half } = opening(s, [{ id: 'w', pos: 0 }, { id: 'v', pos: 12 }]); p.kit({ s: half, act: { type: 'taze' } }); await turn(300); note('training, your turn'); p.kit(null); }
  }
  let on = true; const rows = ids => ids.map((id, i) => ({ kind: ROSTER.find(b => b.id === id).kind, hits: [0, 12, 10, 0, 14], gave: [6, 0, 0, 0, 0], tied: [true, false, false, true, false], won: i ? 18 : 0, took: 64 })), shut = f => { on = true; f(() => on); arrive(); for (const e of $('sheet').querySelectorAll('li,.total,.ring,.times')) e.classList.add('in', 'done'); };
  shut(ok => p.result(7, rows(squad), { damage: 188, bravery: 87 }, { damage: 224, bravery: 105 }, ok)); await hop(); note('training, how a round went'); on = false; p.close();
  shut(ok => p.over(rows(squad), { damage: 224, bravery: 105, total: 539 }, ok)); $('sheet').querySelector('.grand').textContent = 539; await hop(); note('training, over'); on = false;
  p.scores(best, best[5], { again() {}, leave() {} }); await hop(); note('training, the high scores');
}

// Goes through every screen at the current size.
export async function look(id = language()) {
  const was = language(), out = { size: `${screen.w} by ${screen.h}`, language: id }, note = k => { arrive(); out[k] = { ...words(), fits: fits() }; };
  // the map learns the size of the window a moment later
  for (let i = 0; i < 40 && world.camera.view.w !== screen.w; i++) await new Promise(r => setTimeout(r, 50));
  const { roam, home, open, panel } = globalThis.game; speak(id); home(); await run(100); globalThis.game.map.update(20); note('the map');
  open('squad'); await run(100); note('choosing the squad');
  $('gear').click(); note('settings'); $('gear').click();
  // what announces each step, held still when it has just arrived
  const still = k => { for (const e of [$('goal'), $('band')]) for (const a of e.getAnimations({ subtree: true })) { a.pause(); a.currentTime = 1000; } note(k); steps.skip(); }, name = STEP => ({ place: [STEP.place, STEP.tap], fight: [STEP.fight], turn: [STEP.turn, STEP.pick] });
  await start(['restless', 'wary', 'dominant']); steps.off = false; steps.goal(fight.state.fight.area); still('the goal');
  for (const [k, [title, sub]] of Object.entries(name(text.STEP))) { steps.band(k, { title, sub, ms: 3000 }); still('the name of a step: ' + k); }
  steps.off = true; note('placing, nothing in hand');
  fight.pick('d'); fight.choose(hex(3, 3)); await run(300); note('placing, a beast in hand');
  fight.pick('p2'); fight.choose(hex(1, 2)); fight.pick('r'); fight.choose(hex(2, 4));
  out['one round'] = await heard(async () => {
    await half(); note('the round stops');
    fight.guess(0); fight.tool('scan'); await run(200); note('the round stops, a tool in hand');
    fight.choose(aims(fight.state.visit.s, { type: 'scan' })[0].hex); await run(200); note('the round stops, what could it be');
    // and with all of them certain, and all but one of them found out, one by a lot
    const { s } = fight.state.visit; s.shifts = { restless: 12, wary: -1, dominant: 0 }; s.read = { restless: true, wary: true };
    for (const w of s.wild) { s.known[w.key] = true; s.names[w.key] = w.kind; if (w.kind === 'restless') s.span[w.key] = -1; }
    fight.tool('scan'); fight.tool('scan'); await run(200); note('the round stops, all of them certain');
    await rest('taze');
  });
  note('placing, second round');
  if (OFFERED.includes('boss')) { await grown('boss'); note('placing, against a boss that has learned'); }
  if (OFFERED.includes('medium')) { await grown('medium'); note('placing, against four'); }
  while (!fight.state.fight.over) { placeAnywhere(); await round(); }
  note('the end');
  // the wild area: only its panel is filled in, so nothing that is remembered changes
  const three = k => Object.keys(TRAITS[k]).slice(0, 3); roam(); await live(3000); note('wild, nobody observed');
  for (const n of [1, 2, 3]) { panel.step(n, 3000, n === 2 && { x: screen.w / 2, y: screen.h / 2 }); for (const a of $('step').getAnimations({ subtree: true })) { a.pause(); a.currentTime = 1000; } note('wild, step ' + n + ' begins'); panel.step(n, 0); }
 
  for (const k of Object.keys(KINDS)) { panel.step(2, 0); panel.watch(k, three(k)); await hop(); note('wild, observing ' + k); panel.step(3, 0); panel.bet(k, three(k), 3); await hop(); note('wild, betting on ' + k); }
  panel.caught('territorial'); await hop(); note('wild, caught'); panel.lost(); await hop(); note('wild, lost'); await yard(note); await range(note); await matches(note); home(); speak(was);
  return { ...out, errors: await drawn() };
}
