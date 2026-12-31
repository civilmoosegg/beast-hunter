// A bench for animations and sounds. It uses the game's own modules, so what plays here is what plays in a fight.
import { Clock } from './core/clock.js';
import { createSettings } from './core/settings.js';
import { createMixer } from './audio/mixer.js';
import { SOUNDS } from './audio/sounds.js';
import { createWorld } from './view/world.js';
import { createStage } from './view/stage.js';
import { Actor } from './view/actor.js';
import { bodyOf } from './body/index.js';
import { playback } from './cues/index.js';
import { KINDS, mapOf } from './rules/index.js';
import { text } from './text/index.js';

const $ = id => document.getElementById(id), at = (c, r) => r * mapOf('bench').cols + c;
const memory = { getItem: () => localStorage.getItem('beast-hunter-workshop'), setItem: (k, v) => localStorage.setItem('beast-hunter-workshop', v) };
const settings = createSettings(memory), clock = new Clock(), sound = createMixer(settings), world = createWorld({ clock, sound, settings, area: 'bench' }), stage = createStage($('stage'), world);
settings.set('muted', false);
const hud = { beat() {}, tell() {}, bravery() {}, broke() {}, might() {}, judge() {} };
let kind = 'restless';

const HOME = at(1, 1), row = (...c) => c.map(x => at(x, 1));
const hit = (o = {}) => ({ type: 'charge', from: HOME, path: row(2, 3), slips: [], end: 'hit', target: 'foe', dmg: 5, gain: 1, push: at(5, 1), ...o });
// Events as the rules would send them. `me` and `foe` say where they stand.
// `only` says who does it, and `at` who it is done to. `twice`: two bites, one after the other.
const MOMENTS = {
  'Move': { e: { type: 'walk', path: row(2, 3, 4) }, foe: at(6, 3) },
  'Charge, light hit': { e: hit({ dmg: 3 }), only: ['restless'] },
  'Charge, heavy hit': { e: hit({ dmg: 10 }), only: ['restless'] },
  'Charge, brace broken': { e: hit({ dmg: 6, guard: 'broken' }), at: 'wary', only: ['restless'] },
  'Charge, dodged': { e: { type: 'charge', path: row(2, 3, 4, 5), slips: [{ key: 'foe', from: at(4, 1), to: at(4, 2), i: 2 }], end: 'open' }, only: ['restless'] },
  'Charge, crash into tree': { e: { type: 'charge', path: row(2, 3, 4, 5), slips: [], end: 'crash', into: at(6, 1), self: 3 }, foe: at(7, 4), only: ['restless'] },
  'Charge, crash into boulder': { me: at(0, 3), e: { type: 'charge', path: [at(1, 3), at(2, 3), at(3, 3)], slips: [], end: 'crash', into: at(4, 3), self: 3 }, foe: at(7, 4), only: ['restless'] },
  'Provoked, crash into tree': { e: { type: 'charge', path: row(2, 3, 4, 5), slips: [], end: 'crash', into: at(6, 1), self: 3 }, foe: at(7, 4), only: ['dominant', 'nimble', 'territorial', 'thrower', 'finisher'] },
  'Provoked, hits': { e: hit({ dmg: 4 }), only: ['dominant', 'nimble', 'territorial', 'thrower', 'finisher'] },
  'Slam into tree': { e: hit({ path: row(2, 3, 4), push: undefined, slam: 2, against: at(6, 1), dmg: 6 }), foe: at(5, 1), only: ['restless'] },
  'Break the other side': { e: hit({ dmg: 9, broke: true }), only: ['restless'] },
  'Work up on the boulder': { me: at(3, 3), e: { type: 'horn', into: at(4, 3), worked: 1 }, only: ['dominant'] },
  'Work up on a tree': { me: at(5, 1), foe: at(3, 4), e: { type: 'horn', into: at(6, 1), worked: 2 }, only: ['dominant'] },
  'Strike': { me: at(3, 1), e: { type: 'strike', target: 'foe', dmg: 8, gain: 1 }, at: 'restless', only: ['dominant'] },
  'Strike, blocked': { me: at(3, 1), e: { type: 'strike', target: 'foe', dmg: 0, guard: 'held' }, at: 'wary', only: ['dominant'] },
  'Enraged': { e: { type: 'enrage' }, only: ['dominant'] },
  'Enraged, and nobody is certain of it': { by: 'foe', e: { type: 'enrage' }, at: 'dominant', only: ['dominant'] },
  'Rally': { e: { type: 'bellow', heard: ['pal'], heal: 3, pool: [8, 8] }, only: ['wary'] },
  'Bellow of a wild one nobody is certain of': { by: 'foe', e: { type: 'bellow', heard: [], heal: 1, pool: [8, 8] }, at: 'wary', only: ['wary'] },
  'Run back to its partner': { state: 'shaken', me: at(4, 1), foe: at(7, 1), e: { type: 'back', path: row(3, 2) }, only: ['wary'] },
  'Dive': { e: { type: 'dive', path: row(3), target: 'foe', dmg: 8, gain: 4, broke: true, sum: { base: 3, more: 5, each: 4, most: 5, full: 28, left: 8 } }, at: 'restless', only: ['finisher'] },
  'Dive on the last beat': { e: { type: 'dive', path: row(3), target: 'foe', dmg: 5, gain: 2, sum: { base: 3, more: 2, each: 4, most: 5, full: 28, left: 18 } }, at: 'restless', only: ['finisher'] },
  'Dive, dodged': { e: { type: 'dive', path: row(3), target: 'foe', dmg: 4, whole: 8, gain: 2, sum: { base: 3, more: 5, each: 4, most: 5, full: 28, left: 8 }, slips: [{ key: 'foe', from: at(4, 1), to: at(5, 2), i: 0 }] }, only: ['finisher'] },
  'Dive, dodged into a burrow': { e: { type: 'dive', path: row(3), target: 'foe', dmg: 4, whole: 8, gain: 2, sum: { base: 3, more: 5, each: 4, most: 5, full: 28, left: 8 }, slips: [{ key: 'foe', from: at(4, 1), to: at(7, 3), i: 0, burrow: true }] }, at: 'nimble', only: ['finisher'] },
  'Cower away': { state: 'shaken', me: at(4, 1), foe: at(5, 1), grounded: true, e: { type: 'back', path: row(3, 2) }, at: 'restless', only: ['finisher'] },
  'Kick back': { e: { type: 'counter', target: 'foe', dmg: 1, gain: 0 }, only: ['restless'] },
  'Snatch': { e: { type: 'peck', target: 'foe', dmg: 3, gain: 3 }, at: 'restless', only: ['scavenger'] },
  'Nip': { me: at(3, 1), e: { type: 'nip', target: 'foe', dmg: 1, gain: 1 }, twice: true, at: 'restless', only: ['nimble', 'territorial', 'cheeky'] },
  'Nip, only once': { me: at(3, 1), e: { type: 'nip', target: 'foe', dmg: 1, gain: 1 }, at: 'restless', only: ['cheeky'] },
  'Dash and nip': { foe: at(4, 1), e: { type: 'nip', from: HOME, path: row(2, 3), target: 'foe', dmg: 1, gain: 1 }, twice: true, at: 'restless', only: ['nimble'] },
  'Nip, blocked': { me: at(3, 1), e: { type: 'nip', target: 'foe', dmg: 0, guard: 'held' }, at: 'wary', only: ['nimble', 'territorial', 'cheeky'] },
  'Bite from another burrow': { me: at(1, 2), foe: at(6, 3), e: { type: 'nip', from: at(1, 2), out: at(7, 3), target: 'foe', dmg: 2, gain: 1 }, twice: true, at: 'restless', only: ['nimble', 'territorial'] },
  'Work up at a burrow': { me: at(1, 2), e: { type: 'chatter', worked: 1 }, only: ['territorial'] },
  'Escape through a burrow': { by: 'foe', e: { type: 'charge', path: row(3, 2, 1, 0), slips: [{ key: 'me', from: HOME, to: at(7, 3), i: 2, burrow: true }], end: 'open' }, at: 'restless', only: ['nimble'] },
  'Taunt': { me: at(1, 1), foe: at(5, 2), e: { type: 'taunt', path: row(2), target: 'foe' }, at: 'restless', only: ['cheeky'] },
  'Down a burrow': { e: { type: 'tunnel', from: HOME, out: at(7, 3) }, foe: at(6, 5), only: ['cheeky'] },
  'Its charge hits its own side': { by: 'foe', pal: at(1, 1), me: at(3, 1), foe: at(6, 1), swap: true, e: { type: 'charge', path: row(5, 4, 3, 2), slips: [{ key: 'me', from: at(3, 1), to: at(3, 2), i: 2 }], end: 'clash', target: 'pal', dmg: 4, gain: 0, push: at(0, 1) }, at: 'restless', only: ['cheeky'] },
  'Take off with a stone': { me: at(3, 3), foe: at(6, 3), e: { type: 'rise', from: at(4, 3) }, only: ['thrower'] },
  'Take off with a branch': { me: at(5, 1), foe: at(3, 3), e: { type: 'rise', from: at(6, 1) }, only: ['thrower'] },
  'Throw': { me: at(2, 1), foe: at(5, 1), up: 'stone', e: { type: 'drop', target: 'foe', dmg: 4, gain: 0 }, at: 'restless', only: ['thrower'] },
  'Throw, brace broken': { me: at(2, 1), foe: at(5, 1), up: 'branch', e: { type: 'drop', target: 'foe', dmg: 4, gain: 0, guard: 'broken' }, at: 'wary', only: ['thrower'] },
  'Throw, dodged': { me: at(2, 1), foe: at(5, 1), up: 'stone', e: { type: 'drop', target: 'foe', slips: [{ key: 'foe', from: at(5, 1), to: at(5, 2), i: 0 }] }, only: ['thrower'] },
  'Come down': { me: at(2, 1), foe: at(7, 4), up: 'none', e: { type: 'land', path: [at(5, 2)] }, only: ['thrower'] },
  'Stop a strike': { by: 'foe', foe: at(2, 1), e: { type: 'strike', target: 'me', dmg: 0, guard: 'held' }, at: 'dominant', only: ['wary'] },
  'Stop the last one it can': { by: 'foe', foe: at(2, 1), e: { type: 'strike', target: 'me', dmg: 0, guard: 'held', spent: true }, at: 'dominant', only: ['wary'] },
  'Lose its brace': { by: 'foe', me: at(3, 1), foe: at(6, 1), e: { type: 'charge', path: row(5, 4), slips: [], end: 'hit', target: 'me', dmg: 6, gain: 1, guard: 'broken', push: at(2, 1) }, at: 'restless', only: ['wary'] },
  'Dazed': { e: { type: 'dazed' } },
};

function scene(m = {}) {
  world.clear(); clock.speed = +$('rate').value;
  const side = $('wild').checked ? 1 : 0, first = m.foe ?? at(4, 1);
  const me = world.add({ key: 'me', kind, side, hex: m.me ?? HOME });
  world.add({ key: 'pal', kind: 'restless', side: m.swap ? 1 - side : side, hex: m.pal ?? at(1, 5) });
  world.add({ key: 'foe', kind: m.at || 'wary', side: 1 - side, hex: first });
  me.face = 1; world.get('foe').face = -1; me.state = m.state ?? null;
  if (m.grounded) { me.air = false; me.z = 0; }
  if (m.up) { me.air = true; me.z = 88; me.load = m.up === 'none' ? null : m.up; }
  return me;
}
function play(name) {
  const m = MOMENTS[name], me = scene(m), key = m.by || 'me';
  const e = { beat: 0, key, side: world.get(key).side, pool: [12, 12], breaks: [0, 0], ...m.e };
  // the bravery each side must have had for the event to leave them here
  const before = { pool: [...e.pool], breaks: [0, 0] }, foe = e.end === 'clash' ? e.side : 1 - e.side;
  if (e.broke) { before.pool[foe] = e.dmg; e.breaks[foe] = 1; } else if (e.dmg) before.pool[foe] += e.dmg + (e.slam || 0);
  if (e.gain || e.heal) before.pool[e.side] -= e.gain || e.heal;
  if (e.self) before.pool[e.side] += e.self;
  const { path, out, from, ...rest } = e, all = m.twice ? [{ ...e, more: true }, { ...rest, again: true, pool: e.pool.map((n, i) => n + (i === e.side ? e.gain : -e.dmg)) }] : [e];
  playback(world, hud, all, before).then(() => clock.wait(900)).then(() => scene());
  return me;
}

// Draws moments of one movement side by side.
function strip(clip, n = 9) {
  const c = $('strip'), dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, ctx = c.getContext('2d');
  c.width = w * dpr; c.height = h * dpr;
  const a = new Actor({ key: 's', kind, side: $('wild').checked ? 1 : 0 }), quiet = () => {}, cell = w / n, k = Math.min(cell / 150, h / 150);
  a.face = a.flip = 1; a.threat = 1e4; a.rest = 1e9; a.air = false; a.held = true;
  for (let t = 0; t < 700; t += 16) a.update(16, settings, quiet);
  a.start({ ...clip, marks: (clip.marks || []).filter(m => m.turn) });
  let t = 0;
  for (let i = 0; i < n; i++) {
    const goal = clip.ms * (i + 0.5) / n;
    for (; t < goal; t += 8) a.update(8, settings, (x, m) => { if (m.turn === 'flip') x.face = -x.face; });
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * cell * (i + 0.5), dpr * (h - 46 * k));
    a.drawShadow(ctx); a.draw(ctx);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#2a150b'; ctx.font = '600 12px Archivo, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(Math.round(goal) + ' ms', cell * (i + 0.5), h - 8);
  }
}

const buttons = (id, names, click) => { $(id).innerHTML = names.map(n => `<button data-n="${n}">${n}</button>`).join(''); $(id).onclick = e => { const b = e.target.closest('[data-n]'); if (b) click(b.dataset.n); }; };
function choose(k) {
  kind = k;
  [...$('kinds').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.n === k));
  const { shown } = bodyOf(kind, settings.get('body'));
  const clips = { ...shown.clips, ...Object.fromEntries(shown.fidgets.map((f, i) => ['fidget ' + (i + 1), f])) };
  buttons('moments', Object.keys(MOMENTS).filter(n => !MOMENTS[n].only || MOMENTS[n].only.includes(kind)), play);
  buttons('clips', Object.keys(clips), n => { const me = scene(); me.start({ ...clips[n] }); strip(clips[n]); });
  buttons('states', ['idle', ...Object.keys(shown.states)], n => { scene().state = n === 'idle' ? null : n; });
  scene(); strip(shown.clips.windup);
}
buttons('kinds', Object.keys(KINDS), choose);
[...$('kinds').children].forEach(b => { b.textContent = text.NAMES[b.dataset.n]; });
buttons('sounds', Object.keys(SOUNDS), n => sound.play(n, { power: +$('power').value }));
$('volume').value = settings.get('volume'); $('volume').oninput = e => settings.set('volume', +e.target.value);
$('wild').onchange = () => choose(kind);
$('body').checked = settings.get('body'); $('body').onchange = e => { settings.set('body', e.target.checked); choose(kind); };
const rate = () => { clock.speed = +$('rate').value; $('rateout').textContent = Math.round($('rate').value * 100) + '%'; };
$('rate').oninput = rate; rate();
addEventListener('pointerdown', sound.wake, { capture: true });
choose(kind);

let last = performance.now();
requestAnimationFrame(function frame(now) {
  const real = Math.min(50, now - last); last = now;
  world.update(clock.tick(real), real); stage.draw();
  requestAnimationFrame(frame);
});
globalThis.workshop = { world, clock, sound, settings, strip, bodyOf, choose, Actor, SOUNDS };
