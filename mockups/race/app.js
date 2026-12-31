// The page: which course is on, the choices, the sliders and the score. Every word is in WORDS.
import { createScene, settings, sound, store, clamp } from './scene.js';
import { createRaceCourse } from './race.js';
import { createDigCourse } from './dig.js';
import { createMeatCourse } from './meat.js';
import { EASY, NORMAL, HARD, dice } from './rules.js';
import { Actor } from './src/view/actor.js';

const WORDS = { restless: 'Restless', wary: 'Wary', dominant: 'Dominant', easy: 'Easy', normal: 'Normal', hard: 'Hard', circles: 'Circles', hold: 'Hold', finger: 'On finger', thumb: 'Anywhere' };
const LEVELS = { easy: EASY, normal: NORMAL, hard: HARD }, HOWS = { dig: ['hold', 'circles'], meat: ['thumb', 'finger'] };
const secs = v => v.toFixed(1) + ' s', part = v => Math.round(v * 100) + '%';
const SLIDERS = [
  ['Rival', [['react', 'Thinks for', 0.1, 2, 0.1, secs], ['errors', 'Misses a tree', 0, 1, 0.02, part], ['helper', 'Lifts trees', 0, 1, 0.05, part]]],
  ['Your help', [['line', 'Line shown', 0, 1, 0.05, part], ['reload', 'Next lure', 0, 2, 0.1, secs], ['aloft', 'Tree in the air', 1, 6, 0.2, secs]]],
  ['Course', [['trees', 'Trees, next leg', 4, 36, 1, v => v], ['crash', 'Crash costs', 0.4, 3, 0.1, secs]]],
];
const $ = id => document.getElementById(id), saved = store.load(), cfg = { ...NORMAL, ...saved.cfg };
const picks = { mine: 'restless', theirs: 'dominant', ...saved.picks }, hows = { dig: 'hold', meat: 'thumb', ...saved.hows }, best = saved.best || {};
const scene = createScene($('stage')); let mode = 'race', course, legs = [0, 0], run = 0, pointer = null, open = false, last = performance.now(), wait = null;
const press = (box, on) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(on(b))));

function band(text, ms) { const b = $('band'); b.hidden = true; clearTimeout(band.t); if (!text) return; void b.offsetWidth; b.textContent = text; b.hidden = false; if (ms) band.t = setTimeout(() => { b.hidden = true; }, ms); }
// waits in the time of the page, so it stops while the sliders are open
const later = (ms, then) => { wait = { left: ms, then }; };
function places([me, foe]) { $('me').style.left = me * 100 + '%'; if (foe !== undefined) $('foe').style.left = foe * 100 + '%'; }
function pips() { [...$('legs').querySelectorAll('u')].forEach((u, i) => { u.className = i < 2 ? (i < legs[0] ? 'me' : '') : i - 2 < legs[1] ? 'foe' : ''; }); }

function setRace() { course = createRaceCourse({ scene, cfg, runners: [picks.mine, picks.theirs], rnd: Math.random, on: { places, won } }); course.start(dice(1 + Math.floor(Math.random() * 1e6))); scene.follow(90, 1e6); }
function leg() { pips(); setRace(); $('card').hidden = true; count(3, ++run); }
function count(n, mine) { if (mine !== run) return; if (n) { band(n); sound.play('tap', { power: 1 }); later(620, () => count(n - 1, mine)); } else { band('Go!', 700); sound.play('bell'); course.go(); } }
function won(side) {
  legs[side]++; pips(); const mine = run, over = legs[side] === 2;
  band(over ? (side ? 'Rival wins' : 'You win!') : (side ? 'Rival’s leg' : 'Your leg!')); later(2600, () => { if (mine !== run) return; band(); if (over) menu(); else leg(); });
}
function menu() { run++; legs = [0, 0]; setRace(); $('title').textContent = 'Best of three'; $('card').hidden = false; }

function setTest() {
  const how = hows[mode], make = mode === 'dig' ? createDigCourse : createMeatCourse, mine = ++run;
  course = make({ scene, how, rnd: dice(77), on: { places, lost: () => {}, done(r) {
    const misses = r.lost + (r.dropped || 0), all = best[mode] ??= {}, was = all[how]; all[how] = { time: Math.min(r.time, was?.time ?? 1e9), misses, last: r.time, runs: (was?.runs || 0) + 1 }; store.save({ best }); score();
    band(r.time.toFixed(1) + ' s'); later(2600, () => { if (mine === run) { band(); setTest(); } });
  } } }); course.start(); scene.follow(60, 1e6); places([0]); score();
}
function score() { $('score').innerHTML = HOWS[mode].map(h => { const r = best[mode]?.[h]; return `<div class="${h === hows[mode] ? 'now' : ''}"><b>${r ? r.last.toFixed(1) + ' s' : '–'}</b>${r ? `${r.misses} lost · best ${r.time.toFixed(1)}` : WORDS[h]}</div>`; }).join(''); }

function go(to) {
  mode = to; run++; wait = null; band(); pointer = null; press($('tabs'), b => b.dataset.mode === mode); const race = mode === 'race';
  $('legs').hidden = $('foe').hidden = $('tune').hidden = !race; $('foot').hidden = race; $('card').hidden = !race; if (open) panel(false);
  if (race) menu(); else { $('how').innerHTML = HOWS[mode].map(h => `<button data-how="${h}">${WORDS[h]}</button>`).join(''); press($('how'), b => b.dataset.how === hows[mode]); setTest(); }
  pips();
}

// --- the choices ---
for (const id of ['mine', 'theirs']) {
  $(id).innerHTML = ['restless', 'wary', 'dominant'].map(k => `<button data-kind="${k}"><canvas width="184" height="160"></canvas>${WORDS[k]}</button>`).join('');
  $(id).querySelectorAll('button').forEach(b => {
    const c = b.querySelector('canvas').getContext('2d'), a = new Actor({ key: 'p', kind: b.dataset.kind, side: 0 }); a.rest = Infinity; a.threat = 100; for (let i = 0; i < 60; i++) a.update(20, settings, () => {});
    c.translate(86, 124); c.scale(1.15, 1.15); a.draw(c); b.onclick = () => { picks[id] = b.dataset.kind; store.save({ picks }); chosen(); setRace(); };
  });
}
const chosen = () => { for (const id of ['mine', 'theirs']) press($(id), b => b.dataset.kind === picks[id]); };
for (const id of ['level', 'presets']) { $(id).innerHTML = Object.keys(LEVELS).map(k => `<button data-level="${k}">${WORDS[k]}</button>`).join(''); $(id).onclick = e => { const k = e.target.dataset.level; if (!k) return; Object.assign(cfg, LEVELS[k]); changed(); if (!$('card').hidden) setRace(); }; }
$('sliders').innerHTML = SLIDERS.map(([name, list]) => `<h2>${name}</h2>` + list.map(([k, label, min, max, step]) => `<label for="s-${k}">${label}<output id="o-${k}"></output><input type="range" id="s-${k}" min="${min}" max="${max}" step="${step}"></label>`).join('')).join('');
const each = f => SLIDERS.forEach(([, list]) => list.forEach(f));
each(([k]) => { $('s-' + k).oninput = e => { cfg[k] = +e.target.value; changed(); }; });
function changed() { each(([k, , , , , say]) => { $('s-' + k).value = cfg[k]; $('o-' + k).textContent = say(cfg[k]); }); for (const id of ['level', 'presets']) press($(id), b => Object.entries(LEVELS[b.dataset.level]).every(([k, v]) => cfg[k] === v)); store.save({ cfg }); }
function panel(on) { open = on; $('panel').hidden = !on; $('tune').setAttribute('aria-expanded', on); }
$('tune').onclick = () => panel(!open); $('close').onclick = () => panel(false);
$('tabs').onclick = e => e.target.dataset.mode && go(e.target.dataset.mode);
$('how').onclick = e => { const h = e.target.dataset.how; if (!h) return; hows[mode] = h; store.save({ hows }); press($('how'), b => b.dataset.how === h); band(); wait = null; setTest(); };
$('go').onclick = () => { sound.wake(); leg(); };
const mute = () => $('mute').setAttribute('aria-pressed', settings.get('muted')); $('mute').onclick = () => { settings.set('muted', !settings.get('muted')); store.save({ muted: settings.get('muted') }); mute(); };

// --- the finger ---
const at = e => ({ x: e.clientX, y: e.clientY }), stage = $('stage');
stage.onpointerdown = e => { sound.wake(); if (open) return panel(false); if (pointer !== null || !$('card').hidden) return; pointer = e.pointerId; try { stage.setPointerCapture(pointer); } catch { /* already gone */ } course.down(at(e)); };
stage.onpointermove = e => { if (e.pointerId !== pointer) return; for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) course.move(at(p)); };
stage.onpointerup = e => { if (e.pointerId === pointer) { pointer = null; course.up(); } };
stage.onpointercancel = e => { if (e.pointerId === pointer) { pointer = null; course.cancel(); } };
for (const k of ['contextmenu', 'touchstart', 'touchmove']) stage.addEventListener(k, e => e.preventDefault(), { passive: false });      // no menu, no zoom, no scroll
addEventListener('resize', () => scene.resize());

function step(ms) { if (wait && (wait.left -= ms) <= 0) { const { then } = wait; wait = null; then(); } course.update(ms); scene.update(ms); }
function frame(now) { const ms = clamp(now - last, 0, 40); last = now; if (!open) step(ms); scene.draw(); requestAnimationFrame(frame); }
scene.resize(); chosen(); changed(); mute(); go(['dig', 'meat'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'race'); requestAnimationFrame(frame);
globalThis.mock = { step, scene, get course() { return course; }, cfg, go };      // to try things from the console
