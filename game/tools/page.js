// For checking the game in a browser, from its console or from an agent driving it:
//   const t = await import('/tools/page.js')
//   await t.look()            every screen: how much there is to read, and what doesn't fit
//   await t.look('es')        the same in another language, and then back to the one there was
//   await t.fights(3)         whole fights with random choices, and any error
//   await t.demos()           every three-step demo as a row of pictures, at the size of a phone. A click takes them away
//   await t.start(['restless', 'wary', 'dominant'], ['r', 'd', 'p2', 'w', 't', 's'], [['p2', 1, 2], ['r', 3, 2]])      sets a board up
// It turns the clock by hand, so it works in a tab nobody is looking at. It never touches the settings.
import { createDemo } from '../src/demo.js';
import { KINDS, LEVELS, OFFERED, TOOLS, aims, says, usable } from '../src/rules/index.js';

const { world, fight, clock, speak, language } = globalThis.game, $ = id => document.getElementById(id);
const pickOne = l => l[Math.floor(Math.random() * l.length)];
const count = s => (s.match(/[\p{L}\p{N}+−]+/gu) || []).length;

export const errors = [];
addEventListener('error', e => errors.push(e.message));
addEventListener('unhandledrejection', e => errors.push(String(e.reason)));
const warn = console.warn; console.warn = (...a) => { errors.push(a.join(' ')); warn(...a); };

// An error while drawing stops it for good, and it could have happened before this file was here to see it.
// It counts the page's own frames, because a tab nobody looks at has very few.
async function drawn() { const was = game.frames; for (let i = 0; i < 3; i++) await Promise.race([new Promise(requestAnimationFrame), new Promise(r => setTimeout(r, 4000))]); if (!document.hidden && game.frames === was) errors.push('nothing is being drawn any more: see the console'); return [...errors]; }
const hop = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
export async function run(ms) { for (let t = 0; t < ms; t += 20) { world.update(clock.tick(20), 20); fight.follow(); await hop(); } }
export const hex = (c, r) => r * world.map.cols + c;

// places: [id, column, row]. level: 'regular', 'medium' or 'boss'
export async function start(herd, squad = ['r', 'd', 'p2', 'w', 't', 's'], places = [], level = 'regular') {
  fight.leave(); $('setup').hidden = true; $('quit').hidden = false;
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
  Object.assign(fight.state.fight, { breaks: [0, 2], pool: [20, 35] }); placeAnywhere(); await round(); await run(2600);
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
  const out = [], box = e => e.getBoundingClientRect(), name = e => e.id || `${e.parentElement.id} ${e.innerText.slice(0, 20).replace(/\s+/g, ' ')}`, W = innerWidth, H = innerHeight;
  const over = $('options'), o = box(over);
  if (seen(over) && (o.left < 0 || o.right > W || o.bottom > H || over.scrollHeight > over.clientHeight + 1)) out.push('the settings need scrolling, or are partly off the screen');
  const panels = [...document.querySelectorAll('#p0,#p1,#round,#m0,#m1,#corner button,#hint,#guess button,#recap summary,#squad button,#go,#end')].filter(seen);
  for (const e of panels) { const b = box(e); if (b.left < -1 || b.top < -1 || b.right > W + 1 || b.bottom > H + 1) out.push(`${name(e)} is partly off the screen`); }
  panels.forEach((a, i) => panels.slice(i + 1).forEach(b => {
    if (a.id[0] === 'm' && a.id.length === 2 || b.id[0] === 'm' && b.id.length === 2 || a.id === 'end' || b.id === 'end') return;      // tabs that hang from a bar, and the result on top of everything
    const p = box(a), q = box(b); if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 3 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 3) out.push(`${name(a)} covers ${name(b)}`);
  }));
  for (const e of [...document.querySelectorAll('button,summary,p,h1,h2,b,small,span,em')].filter(seen)) {
    if (e.innerText?.trim() && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') out.push(`"${e.innerText.slice(0, 24)}" is cut off`);
    if (e.innerText?.trim() && parseFloat(getComputedStyle(e).fontSize) < 11) out.push(`"${e.innerText.slice(0, 24)}" is smaller than 11 px`);
  }
  if (Math.min(W, H) < 600) for (const e of [...document.querySelectorAll('button,summary')].filter(seen)) if (Math.min(box(e).height, box(e).width) < 40) out.push(`${name(e)} is a small target: ${Math.round(box(e).width)} by ${Math.round(box(e).height)}`);
  if (!$('hud').hidden && $('end').hidden) {
    const at = [...Array(world.map.cells).keys()].map(p => { const s = world.spot(p); return world.camera.toScreen(s.x, s.y); }), under = at.filter(p => p.x < 0 || p.x > W || p.y < 0 || p.y > H || panels.some(e => { const b = box(e); return p.x > b.left && p.x < b.right && p.y > b.top && p.y < b.bottom; })).length;
    if (under) out.push(`${under} hexes are covered or off the screen`);
    const wide = Math.abs(world.camera.toScreen(world.spot(1).x, 0).x - world.camera.toScreen(world.spot(0).x, 0).x);
    if (wide < 32) out.push(`hexes are only ${Math.round(wide)} px wide, hard to tap`);
  }
  return [...new Set(out)];
}

// Goes through every screen at the current size.
export async function look(id = language()) {
  const was = language(), out = { size: `${innerWidth} by ${innerHeight}`, language: id }, note = k => { out[k] = { ...words(), fits: fits() }; };
  // the map learns the size of the window a moment later
  for (let i = 0; i < 40 && world.camera.view.w !== innerWidth; i++) await new Promise(r => setTimeout(r, 50));
  speak(id);
  fight.leave(); $('setup').hidden = false; $('quit').hidden = true; await run(100); note('choosing the squad');
  $('gear').click(); note('settings'); $('gear').click();
  await start(['restless', 'wary', 'dominant']); note('placing, nothing in hand');
  fight.pick('d'); fight.choose(hex(3, 3)); await run(300); note('placing, a beast in hand');
  fight.pick('p2'); fight.choose(hex(1, 2)); fight.pick('r'); fight.choose(hex(2, 4));
  out['one round'] = await heard(async () => {
    await half(); note('the round stops');
    fight.guess(0); fight.tool('scan'); await run(200); note('the round stops, a tool in hand');
    fight.choose(aims(fight.state.visit.s, { type: 'scan' })[0].hex); await run(200); note('the round stops, what could it be');
    await rest('taze');
  });
  note('placing, second round');
  if (OFFERED.includes('boss')) { await grown('boss'); note('placing, against a boss that has learned'); }
  if (OFFERED.includes('medium')) { await grown('medium'); note('placing, against four'); }
  while (!fight.state.fight.over) { placeAnywhere(); await round(); }
  note('the end');
  fight.leave(); $('setup').hidden = false; $('quit').hidden = true; speak(was);
  return { ...out, errors: await drawn() };
}
