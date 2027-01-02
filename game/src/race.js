// The bison run's page: it starts runs, listens to the finger and the keys, and keeps the rules, the picture and the sounds going.
import { createRace, createRival, kindsOf, RACE, GRASS, RIVALS } from './rules/index.js';
import { createCourse } from './view/course.js';
import { createMixer } from './audio/mixer.js';
import { createSettings } from './core/settings.js';
import { screen } from './core/screen.js';
import { text, use, preferred } from './text/index.js';
import { icon } from './ui/icons.js';
import { createPortraits } from './ui/portrait.js';
import { createTilt } from './ui/tilt.js';
import { createMedals, LEVELS } from './core/medals.js';
import { createProgress } from './core/progress.js';
import { createLeave } from './ui/leave.js';
import { raceScene } from './ui/raceScene.js';

const $ = id => document.getElementById(id), canvas = $('stage'), card = $('run-card'), count = $('count');
const settings = createSettings(), mixer = createMixer(settings), LEVEL = 'beast-hunter-race-level', MINE = 'beast-hunter-race-bison';
const BISON = kindsOf('bison'), medals = createMedals(), progress = createProgress(), portraits = createPortraits(settings);
use(settings.get('language') ?? preferred());
document.documentElement.lang = settings.get('language') ?? preferred();
const course = createCourse(canvas, { settings, play: (name, how) => mixer.play(name, how) });

const STEP = 1 / 60, COUNT = 4;
let level = 'normal', mine = BISON[0], fresher = null, race, rival, phase = 'menu', wait = 0, owed = 0, last = 0, drag = null, tapped = null;
try { if (RIVALS[localStorage.getItem(LEVEL)]) level = localStorage.getItem(LEVEL); if (BISON.includes(localStorage.getItem(MINE))) mine = localStorage.getItem(MINE); } catch { /* private window */ }

function fresh() {
  race = createRace({ rnd: Math.random, level, kinds: [mine], on: told });
  rival = createRival(race, 1, RIVALS[level], Math.random);
  course.build(race, Math.random, mine); drag = tapped = null;
}
function told(e) {
  course.on(e);
  if (e.is === 'crash') $('said').textContent = e.side ? text.RACE.theirs : text.RACE.crashed;
  if (e.is === 'lap' && !e.side) $('said').textContent = text.RACE.lap(e.lap, RACE.laps);
  if (e.is === 'won' && !e.side) {
    fresher = medals.win(mine, level) ? level : null;
    if (!settings.get('all')) progress.win('race');      // once won it stays open on the map, but not from free roam
  }
  if (e.is === 'won') { phase = 'over'; wait = 1.6; let_go(); $('said').textContent = e.side ? text.RACE.lost : text.RACE.won; }
}

const keep = (key, v) => { try { localStorage.setItem(key, v); } catch { /* private window */ } };
const ribbon = l => `<svg class="medal ${l}" viewBox="0 0 20 26"><path d="M4 0h5l2 9H7zM16 0h-5l-2 9h4z"/><circle cx="10" cy="17" r="8"/></svg>`;
const face = $('run-face'), MOOD = { easy: 'nap', hard: 'roar' };
// something else was chosen on the card
function chosen() { if (phase === 'menu') fresh(); show(card.querySelector('h1').textContent); mixer.wake(); mixer.play('tap'); }
function swap(by) { fresher = null; mine = BISON[(BISON.indexOf(mine) + by + BISON.length) % BISON.length]; keep(MINE, mine); chosen(); $('said').textContent = text.SHORT[mine]; }
function show(title) {
  card.querySelector('h1').textContent = title;
  // the bison, from close by: how it is says how hard the level is. It sleeps, stands or bellows
  const k = `${mine} ${level}`; if (face.dataset.is !== k) { face.dataset.is = k; if (MOOD[level]) portraits.act(face, mine, MOOD[level], { mine: true, near: 0.84 }); else portraits.show(face, mine, { near: 0.84 }); }
  face.setAttribute('aria-label', text.SHORT[mine]);
  $('run-go').textContent = phase === 'over' ? text.RACE.again : text.RACE.go;
  // each level with the medal this bison has from it. The place of one it hasn't won is empty
  const won = medals.of(mine);
  $('run-levels').replaceChildren(...LEVELS.map((l, i) => {
    const b = document.createElement('button'), has = won.includes(l); b.type = 'button'; b.setAttribute('aria-pressed', l === level);
    b.setAttribute('aria-label', [text.RACE[l], ...(has ? [text.RACE.medals[l]] : [])].join('. '));
    b.innerHTML = `${ribbon(`${has ? l : 'none'}${l === fresher ? ' fresh' : ''}`)}<i aria-hidden="true">${'<b></b>'.repeat(i + 1)}</i>`;
    b.onclick = () => { level = l; keep(LEVEL, l); chosen(); $('run-levels').children[i].focus({ preventScroll: true }); };
    return b;
  }));
  card.hidden = false;
}
function start() {
  mixer.wake(); fresher = null; if (phase !== 'menu') fresh();
  card.hidden = true; phase = 'count'; wait = COUNT; count.textContent = '';
}

// --- the finger ---
// how soon the second of two taps comes and how close to the first, how far a tap may slip, and how long a press is before grass grows
const TWICE = 400, CLOSE = 56, SLIP = 7, HOLD = 160, MIDDLE = (RACE.lines[0] + RACE.lines[1]) / 2;
const refused = () => { course.notReady(); mixer.play('back'); };
// the half of the course that is nearest to your line is for grass, and the rival's is for brambles
const half = g => (g.y > MIDDLE && g.y < RACE.wide + 60 ? 'mine' : g.y <= MIDDLE && g.y > -50 ? 'theirs' : null);
// a finger that stays down on your half grows grass where it is. The ground goes by under it, so it grows all along
function grow(now) {
  if (!drag?.grow || phase !== 'run' || (!drag.moved && now - drag.when < HOLD)) return;
  const x = course.toGround(drag.at.x, drag.at.y).x, from = Math.abs(x - (drag.x ?? x)) < 500 ? drag.x ?? x : x, steps = Math.ceil(Math.abs(x - from) / GRASS.cell) || 1;
  for (let i = 1; i <= steps; i++) race.grows(0, from + (x - from) * i / steps);
  drag.x = x;
  if (race.ships[0].juice < 1 && !drag.dry) { drag.dry = true; refused(); }
}
function let_go() { if (drag && !drag.thing) { if (!drag.grow) course.unpan(); } else if (drag?.moved) race.release(0); drag = null; canvas.classList.remove('holding'); }
canvas.addEventListener('pointerdown', e => {
  mixer.wake(); if (drag || e.button > 0 || phase === 'menu') return;
  // nothing can be touched until the run starts, or after it ends
  const p = screen.at(e), thing = phase === 'run' ? course.thingAt(p.x, p.y) : null;
  const g = course.toGround(p.x, p.y), on = phase === 'run' ? half(g) : null;
  // twice in a moment on the rival's half, and a bramble goes there
  if (on === 'theirs' && tapped && e.timeStamp - tapped.when < TWICE && Math.hypot(p.x - tapped.at.x, p.y - tapped.at.y) < CLOSE) { if (!race.hurl(0, g.x)) refused(); tapped = null; return; }
  tapped = on === 'theirs' ? { at: p, when: e.timeStamp } : null;
  drag = { id: e.pointerId, thing, from: p, at: p, moved: false, grow: !thing && on === 'mine', when: performance.now() };
  canvas.setPointerCapture?.(e.pointerId); canvas.classList.add('holding');
});
canvas.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const p = screen.at(e);
  if (!drag.moved) {
    if (Math.hypot(p.x - drag.from.x, p.y - drag.from.y) < SLIP) return;
    drag.moved = true; tapped = null;      // it wasn't a tap
    if (drag.thing) { if (!race.grab(0, drag.thing)) { mixer.play('tap'); let_go(); return; } drag.at = { x: drag.thing.x, y: drag.thing.y }; }
  }
  if (drag.grow) { drag.at = p; return; }
  if (!drag.thing) { course.pan(p.x - drag.from.x); drag.from = p; return; }
  // the thing moves as far as the finger does, however far the ground has gone by in the meantime
  const a = course.toGround(drag.from.x, drag.from.y), b = course.toGround(p.x, p.y);
  if (race.ships[0].held === drag.thing) race.pull(0, drag.at.x + b.x - a.x, drag.at.y + b.y - a.y);
});
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(name, e => { if (drag && e.pointerId === drag.id) let_go(); });

addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey || e.altKey) && (e.key === 'm' || e.key === 'M')) settings.set('muted', !settings.get('muted')); });

// --- the buttons ---
function corner() {
  const muted = settings.get('muted');
  for (const [id, sign, says] of [['quit', 'back', text.UI.menu], ['mute', muted ? 'silent' : 'sound', text.UI.sound]]) { const b = $(id); b.innerHTML = icon(sign); b.setAttribute('aria-label', says); b.title = says; }
  $('mute').setAttribute('aria-pressed', muted);
}
const leave = createLeave(mixer), away = () => { location.href = './#race'; };
$('quit').onclick = () => { if (phase !== 'count' && phase !== 'run') return away(); let_go(); leave.ask(away); };
$('mute').onclick = () => { mixer.wake(); settings.set('muted', !settings.get('muted')); };
settings.listen(k => { if (k === 'muted') corner(); });
$('run-go').onclick = start;
for (const [id, by] of [['run-before', -1], ['run-after', 1]]) { const b = $(id); b.type = 'button'; b.innerHTML = '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M5 5v22l15-11z"/></svg>'; b.setAttribute('aria-label', by < 0 ? text.RACE.before : text.RACE.after); b.onclick = () => swap(by); }
canvas.setAttribute('aria-label', text.RACE.field);

// a phone held upright: the run waits until it is turned
const tilt = createTilt({ portraits, on: up => { let_go(); if (up) mixer.pause(); else mixer.resume(); } });
const fit = () => { screen.fit(); tilt.fit(); };
screen.watch(fit); fit();
document.addEventListener('visibilitychange', () => (document.hidden || tilt.up ? mixer.pause() : mixer.resume()));

function frame(now) {
  const ms = Math.min(50, now - last || 16); last = now;
  if (tilt.up || leave.up) { portraits.update(ms); requestAnimationFrame(frame); return; }
  if (phase === 'count') {
    wait -= ms / 1000;
    const n = String(Math.max(1, Math.ceil(wait)));
    count.hidden = false;
    if (count.textContent !== n) { count.textContent = n; count.classList.remove('tick'); void count.offsetWidth; count.classList.add('tick'); mixer.play('bell', { power: 0.4 }); }
    if (wait <= 0) { phase = 'run'; count.hidden = true; mixer.play('whoosh'); }
  }
  grow(performance.now());
  if (phase === 'run' || phase === 'over') for (owed += ms / 1000; owed >= STEP; owed -= STEP) { if (phase === 'run') rival(STEP); race.step(STEP); }
  if (phase === 'over' && wait > 0 && (wait -= ms / 1000) <= 0) { show(race.winner ? text.RACE.lost : text.RACE.won); $('run-go').focus(); }
  if (!card.hidden) portraits.update(ms);
  course.update(ms); course.draw({ lesson: phase === 'count' && { at: 1 - Math.max(0, wait) / COUNT, hold: text.RACE.hold, tap: screen.held ? text.RACE.tap : text.RACE.click } });
  requestAnimationFrame(frame);
}

corner(); fresh(); show(text.RACE.title); requestAnimationFrame(frame);
// what it is about, each time one comes here from the map
raceScene({ mine, sound: mixer });
