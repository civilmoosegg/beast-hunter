// Puts the modules together and turns the crank. To replace a module, change what is created here.
import { Clock } from './core/clock.js';
import { createSettings } from './core/settings.js';
import { screen as shape } from './core/screen.js';
import { createMixer } from './audio/mixer.js';
import { createWorld } from './view/world.js';
import { createStage } from './view/stage.js';
import { createFight } from './fight.js';
import { createWild } from './wild.js';
import { createTraining } from './training.js';
import { createRecords } from './core/records.js';
import { createSpotlight } from './view/spotlight.js';
import { createTrainingPanel } from './ui/training.js';
import { createJournal } from './core/journal.js';
import { createSignals } from './view/signals.js';
import { createFieldPanel } from './ui/field.js';
import { createDemo } from './demo.js';
import { use, language, preferred, letter } from './text/index.js';
import { ROSTER } from './rules/index.js';
import { dress } from './ui/page.js';
import { createHud } from './ui/hud.js';
import { createSteps } from './ui/steps.js';
import { createOrder } from './ui/order.js';
import { createMenu } from './ui/menu.js';
import { createSetup } from './ui/setup.js';
import { createPortraits } from './ui/portrait.js';
import { createOptions } from './ui/options.js';
import { createGreeter } from './ui/greeter.js';

const $ = id => document.getElementById(id), canvas = $('stage');
const settings = createSettings(), clock = new Clock(), sound = createMixer(settings);
shape.turn(settings.get('screen'));      // before anything is measured
const world = createWorld({ clock, sound, settings }), stage = createStage(canvas, world), portraits = createPortraits(settings);
const demos = { setup: createDemo($('demo')), hint: createDemo($('hint')) };       // what a beast does, while choosing the squad and with it in hand
const steps = createSteps({ sound, portraits, calm: settings.calm }), fight = createFight({ world, stage, sound, settings, steps });

// The wild area is another map, with its own clock and its own canvas. It isn't made until somebody goes there
const journal = createJournal(), records = createRecords(), owns = kind => settings.get('all') || journal.has(kind), trained = () => settings.get('all') || records.trained;
let wild = null;
const panel = createFieldPanel({ portraits, journal, owns, trained, calm: settings.calm, on: { arm: () => wild.arm(), undo: () => wild.undo(), judge: () => wild.judge(), skip: () => wild.skip(), hunt: () => { sound.play('tap'); open('squad'); }, train: () => { sound.play('tap'); open('training'); } } });
function makeWild() {
  const on = $('wilds'), time = new Clock(), place = createWorld({ clock: time, sound, settings, area: 'wilds', heeds: at => wild?.heeds(at) ?? 0 }), signals = createSignals(place);
  return createWild({ canvas: on, world: place, stage: createStage(on, place, { rings: false, over: signals.draw, under: signals.ground }), signals, sound, settings, journal, panel });
}
// And so is the training
let training = null;
const yard = createTrainingPanel({ portraits, sound, calm: settings.calm, on: { pick: id => training.pick(id), tool: t => training.tool(t), begin: () => training.begin() } });
function makeTraining() {
  const on = $('yard'), place = createWorld({ clock: new Clock(), sound, settings, area: 'yard' }), light = createSpotlight(place);
  return createTraining({ canvas: on, world: place, stage: createStage(on, place, { under: light.draw }), light, sound, settings, steps, panel: yard, records, leave: home });
}
// The screens: the menu goes to the wild area, to the training, or to choosing who fights whom, and from there to the fight. The way back is one step at a time
const BACK = { wild: 'menu', squad: 'menu', fight: 'squad', training: 'menu', scores: 'menu' }; let screen = null;
function open(to) {
  screen = to; wild?.leave(); training?.leave(); fight.leave(); yard.close();
  $('wilds').hidden = to !== 'wild'; $('yard').hidden = to !== 'training'; $('stage').hidden = ['wild', 'training'].includes(to); menu.show(to === 'menu'); setup.show(to === 'squad');
  if (to === 'wild') { wild ??= makeWild(); wild.enter(); } else if (to === 'training') { training ??= makeTraining(); training.enter(ROSTER.map(b => b.kind).filter(owns)); } else stage.fit();
  if (to === 'scores') yard.scores(records.top, null, { leave: home });
  $('quit').hidden = !BACK[to]; $('quit').dataset.label = BACK[to] ?? 'menu'; dress();
}
const roam = () => open('wild'), train = () => open('training'), home = () => open('menu'), back = () => open(BACK[screen]);
const hud = createHud({ settings, portraits, demo: demos.hint, on: { pick: fight.pick, begin: fight.begin, guess: fight.guess, tool: fight.tool, say: fight.say, again: fight.again, quit: back } });
fight.hud = hud;
const order = createOrder({ box: $('order'), world, portraits, calm: settings.calm, letter });
const menu = createMenu({ portraits, visitor: createGreeter($('alien'), settings.calm), sound, owns, trained, records, roam, train, scores: () => open('scores'), hunt: () => open('squad') });
const setup = createSetup({ portraits, sound, demo: demos.setup, calm: settings.calm, owns, onStart: o => { open('fight'); fight.start(o); } });
const options = createOptions(settings, sound);
// every word on the screen, again. A round that is being played goes on, with the new ones from its next event
function speak(id) { use(id); dress(); options.write(); menu.write(); setup.write(); fight.words(); panel.write(); wild?.words(); yard.words(); training?.words(); }
speak(settings.get('language') ?? preferred());
$('quit').onclick = back;
home();

// input
addEventListener('pointerdown', sound.wake, { capture: true });
addEventListener('keydown', sound.wake, { capture: true });
canvas.onpointermove = e => { stage.ask(e); canvas.style.cursor = fight.hover(stage.pick(e).hex) ? 'pointer' : ''; };
canvas.onpointerleave = () => { stage.ask(null); fight.hover(-1); };
canvas.onclick = e => { stage.tap(e); fight.choose(stage.pick(e).hex); };
canvas.onkeydown = e => { if (fight.steer(e.key)) e.preventDefault(); };
addEventListener('keydown', e => {
  if (e.target.matches?.('input') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (steps.covers && ['Enter', ' ', 'Escape'].includes(e.key)) { steps.skip(); e.preventDefault(); return; }
  if (e.key === 'm' || e.key === 'M') settings.set('muted', !settings.get('muted'));
  if (e.key === 'r' || e.key === 'R') { if (training?.active) training.begin(); else if (fight.state) fight.begin(); }
});
const fit = () => { shape.turn(settings.get('screen')); options.fit(); fight.refit(); wild?.refit(); training?.refit(); };
addEventListener('resize', fit);
settings.listen((k, v) => { if (k === 'words') fight.words(); if (k === 'language') speak(v); if (k === 'screen') fit(); if (k === 'all') { menu.write(); setup.write(); panel.write(); } });
document.addEventListener('visibilitychange', () => (document.hidden ? sound.pause() : sound.resume()));

let last = performance.now();
requestAnimationFrame(function frame(now) {
  const real = Math.max(0, Math.min(50, now - last)); last = now;      // the first frame can say it began before this did
  const dt = clock.tick(real);
  if (wild?.active) wild.update(real); else if (training?.active) training.update(real);
  else { world.update(dt, real); fight.follow(); order.follow(!!fight.state && $('end').hidden); menu.update(real); demos.setup.update(real); demos.hint.update(real); stage.draw(); }
  portraits.update(real);
  game.frames++;
  requestAnimationFrame(frame);
});

// for poking around in the browser console
globalThis.game = { frames: 0, world, stage, fight, steps, order, settings, sound, clock, demos, speak, language, journal, records, panel, yard, portraits, open, roam, train, home, get wild() { return wild; }, get training() { return training; } };
