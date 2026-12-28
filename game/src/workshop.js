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
import { KINDS } from './rules/index.js';
import { NAMES } from './ui/text.js';

const $ = id => document.getElementById(id), at = (c, r) => r * 9 + c;
const memory = { getItem: () => localStorage.getItem('beast-hunter-workshop'), setItem: (k, v) => localStorage.setItem('beast-hunter-workshop', v) };
const settings = createSettings(memory), clock = new Clock(), sound = createMixer(settings), world = createWorld({ clock, sound, settings }), stage = createStage($('stage'), world);
settings.set('muted', false);
const hud = { beat() {}, tell() {}, bravery() {}, broke() {} };
let kind = 'restless';

const HOME = at(1, 1), row = (...c) => c.map(x => at(x, 1));
const hit = (o = {}) => ({ type: 'charge', from: HOME, path: row(2, 3), slips: [], end: 'hit', target: 'foe', dmg: 5, gain: 1, push: at(5, 1), ...o });
// Events as the rules would send them. `me` and `foe` say where they stand.
const MOMENTS = {
  'Move': { e: { type: 'walk', path: row(2, 3, 4) }, foe: at(6, 3) },
  'Charge, light hit': { e: hit({ dmg: 3 }), only: 'bison' },
  'Charge, heavy hit': { e: hit({ dmg: 10 }), only: 'bison' },
  'Charge, dodged': { e: { type: 'charge', path: row(2, 3, 4, 5), slips: [{ key: 'foe', from: at(4, 1), to: at(4, 2), i: 2 }], end: 'open' }, only: 'bison' },
  'Charge, crash into tree': { e: { type: 'charge', path: row(2, 3, 4, 5), slips: [], end: 'crash', into: at(6, 1), self: 4 }, foe: at(7, 4), only: 'bison' },
  'Charge, crash into boulder': { me: at(0, 3), e: { type: 'charge', path: [at(1, 3), at(2, 3), at(3, 3)], slips: [], end: 'crash', into: at(4, 3), self: 4 }, foe: at(7, 4), only: 'bison' },
  'Slam into tree': { e: hit({ path: row(2, 3, 4), push: undefined, slam: 2, against: at(6, 1), dmg: 6 }), foe: at(5, 1), only: 'bison' },
  'Kick': { e: hit({ kick: true, push: undefined, dmg: 6 }), only: 'bison' },
  'Break the other side': { e: hit({ dmg: 9, broke: true }), only: 'bison' },
  'Horn the boulder': { me: at(3, 3), e: { type: 'horn', into: at(4, 3) }, only: 'bison' },
  'Bellow': { e: { type: 'bellow' }, only: 'bison' },
  'Dive': { e: { type: 'dive', path: row(3), target: 'foe', dmg: 7, gain: 1 }, only: 'vulture' },
  'Dive, dodged': { e: { type: 'dive', path: row(3), target: 'foe', slips: [{ key: 'foe', from: at(4, 1), to: at(5, 2), i: 0 }] }, only: 'vulture' },
  'Nip': { me: at(3, 1), e: { type: 'nip', target: 'foe', dmg: 2, gain: 2 }, only: 'dog' },
  'Escape through a burrow': { by: 'foe', e: { type: 'charge', path: row(3, 2, 1, 0), slips: [{ key: 'me', from: HOME, to: at(7, 3), i: 2, burrow: true }], end: 'open' }, only: 'dog' },
  'Taunt': { e: { type: 'taunt' } }, 'Dazed': { e: { type: 'dazed' } }, 'Recover': { e: { type: 'recover', gain: 3 } },
};

function scene(m = {}) {
  world.clear(); clock.speed = +$('rate').value;
  const side = $('wild').checked ? 1 : 0, first = m.foe ?? at(4, 1);
  const me = world.add({ key: 'me', kind, side, hex: m.me ?? HOME });
  world.add({ key: 'pal', kind: 'restless', side, hex: at(1, 5) });
  world.add({ key: 'foe', kind: 'wary', side: 1 - side, hex: first });
  me.face = 1; world.get('foe').face = -1;
  return me;
}
function play(name) {
  const m = MOMENTS[name], me = scene(m), key = m.by || 'me';
  const e = { beat: 0, key, side: world.get(key).side, pool: [12, 12], breaks: [0, 0], ...m.e };
  // the bravery each side must have had for the event to leave them here
  const before = { pool: [...e.pool], breaks: [0, 0] }, foe = 1 - e.side;
  if (e.broke) { before.pool[foe] = e.dmg; e.breaks[foe] = 1; } else if (e.dmg) before.pool[foe] += e.dmg + (e.slam || 0);
  if (e.gain) before.pool[e.side] -= e.gain;
  if (e.self) before.pool[e.side] += e.self;
  playback(world, hud, [e], before).then(() => clock.wait(900)).then(() => scene());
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
  const { shown } = bodyOf(kind, settings.get('body')), species = KINDS[kind].species;
  const clips = { ...shown.clips, ...Object.fromEntries(shown.fidgets.map((f, i) => ['fidget ' + (i + 1), f])) };
  buttons('moments', Object.keys(MOMENTS).filter(n => !MOMENTS[n].only || MOMENTS[n].only === species), play);
  buttons('clips', Object.keys(clips), n => { const me = scene(); me.start({ ...clips[n] }); strip(clips[n]); });
  buttons('states', ['idle', ...Object.keys(shown.states)], n => { scene().state = n === 'idle' ? null : n; });
  scene(); strip(shown.clips.windup);
}
buttons('kinds', Object.keys(KINDS), choose);
[...$('kinds').children].forEach(b => { b.textContent = NAMES[b.dataset.n]; });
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
