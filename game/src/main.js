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
import { createStampede } from './stampede.js';
import { createHerd } from './view/stampede.js';
import { createStampedePanel } from './ui/stampede.js';
import { createMatch } from './match.js';
import { createShot } from './view/shot.js';
import { createMatchPanel } from './ui/match.js';
import { createMatchScenes } from './ui/scenes.js';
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
import { createMap } from './ui/map.js';
import { createProgress } from './core/progress.js';
import { HERDS } from './core/road.js';
import { createSetup } from './ui/setup.js';
import { createPortraits } from './ui/portrait.js';
import { createOptions } from './ui/options.js';
import { createTilt } from './ui/tilt.js';
import { createLeave } from './ui/leave.js';
import { createFingers } from './ui/fingers.js';

const $ = id => document.getElementById(id), canvas = $('stage');
const settings = createSettings(), clock = new Clock(), sound = createMixer(settings);
shape.fit();      // before anything is measured
const world = createWorld({ clock, sound, settings }), stage = createStage(canvas, world), portraits = createPortraits(settings);
const demos = { setup: createDemo($('demo')), hint: createDemo($('hint')) };       // what a beast does, while choosing the squad and with it in hand
const steps = createSteps({ sound, portraits, calm: settings.calm });
// A fight won counts on the map, unless it was in free roam
const progress = createProgress(), ended = ({ id, free }, how) => { if (id && how === 'won' && !free && !settings.get('all')) progress.win(id); }, fight = createFight({ world, stage, sound, settings, steps, over: ended });

// The wild area is another map, with its own clock and its own canvas. It isn't made until somebody goes there
const journal = createJournal(), records = createRecords(), owns = kind => settings.get('all') || journal.has(kind), trained = () => settings.get('all') || records.trained;
let wild = null;
const panel = createFieldPanel({ portraits, journal, owns, trained, calm: settings.calm, on: { arm: () => wild.arm(), undo: () => wild.undo(), judge: () => wild.judge(), skip: () => wild.skip(), hunt: () => { sound.play('tap'); home(); map.next(); }, train: () => { sound.play('tap'); open('training'); } } });
function makeWild() {
  const on = $('wilds'), time = new Clock(), place = createWorld({ clock: time, sound, settings, area: 'wilds', heeds: at => wild?.heeds(at) ?? 0 }), signals = createSignals(place);
  return createWild({ canvas: on, world: place, stage: createStage(on, place, { green: true, rings: false, over: signals.draw, under: signals.ground }), signals, sound, settings, journal, panel });
}
// And so is the training
let training = null;
const yard = createTrainingPanel({ portraits, sound, calm: settings.calm, on: { pick: id => training.pick(id), tool: t => training.tool(t), begin: () => training.begin() } });
function makeTraining() {
  const on = $('yard'), place = createWorld({ clock: new Clock(), sound, settings, area: 'yard' }), light = createSpotlight(place);
  return createTraining({ canvas: on, world: place, stage: createStage(on, place, { under: light.draw }), light, sound, settings, steps, panel: yard, records, leave: home });
}
// And the stampede
let run = null;
const rail = createStampedePanel({ portraits, calm: settings.calm, on: { pick: id => run.pick(id), tool: t => run.tool(t), begin: () => run.begin(), again: () => run.again(), squad: () => back(), map: () => home() } });
function makeStampede() {
  const on = $('range'), place = createWorld({ clock: new Clock(), sound, settings, area: 'range', brisk: true }), herd = createHerd(place), ground = createStage(on, place, { rings: false, under: c => herd.under(c, ground.board.selected), over: herd.over });
  return createStampede({ canvas: on, world: place, stage: ground, herd, sound, settings, steps, panel: rail, over: ended });
}
// And the match against the rival ship
let duel = null, queue = null;
const podium = createMatchPanel({ portraits, calm: settings.calm, on: { pick: id => duel.pick(id), tool: t => duel.tool(t), begin: () => (duel.peeking ? peek(false) : duel.begin()), again: () => { duel.enter(); setup.show(true, 'dummy'); }, map: () => home() } });
// the map whole, before choosing who plays, and back
function peek(on) { duel.peek(on); setup.show(!on, 'dummy'); }
// and the same for a random battle, whose ground is drawn behind the squad
let looking = false;
const bare = { top: 0, bottom: 0 };
function survey(on) { looking = on; sound.play('tap'); world.camera.insets = on ? { ...bare, top: 56 } : bare; setup.show(!on, 'unknown'); }
function makeMatch() {
  const on = $('duel'), place = createWorld({ clock: new Clock(), sound, settings, area: 'arena', versus: true }), shot = createShot(place); queue = createOrder({ box: $('queue'), world: place, portraits, calm: settings.calm, first: () => duel.first });
  return createMatch({ canvas: on, world: place, stage: createStage(on, place, { known: true, lit: shot.draw, over: shot.over }), shot, sound, settings, steps, panel: podium, scenes: createMatchScenes({ steps, sound, portraits, calm: settings.calm }) });
}
// The screens: the map goes to the wild area, to the training, or to choosing who fights a herd, and from there to the fight. The way back is one step at a time
const BACK = { wild: 'menu', squad: 'menu', fight: 'squad', stampede: 'squad', training: 'menu', dummy: 'menu', scores: 'menu' }; let screen = null;
// id: the fight picked on the map, on the way to choosing the squad
function open(to, id) {
  screen = to; looking = false; wild?.leave(); training?.leave(); run?.leave(); duel?.leave(); fight.leave(); yard.close();
  $('wilds').hidden = to !== 'wild'; $('yard').hidden = to !== 'training'; $('stage').hidden = ['menu', 'wild', 'training', 'stampede', 'dummy'].includes(to); $('range').hidden = to !== 'stampede'; $('duel').hidden = to !== 'dummy'; map.show(to === 'menu'); setup.show(to === 'squad', id);
  if (to === 'wild') { wild ??= makeWild(); wild.enter(); } else if (to === 'training') { training ??= makeTraining(); training.enter(ROSTER.map(b => b.kind).filter(owns)); } else if (to === 'dummy') { duel ??= makeMatch(); duel.enter(); setup.show(true, 'dummy'); } else if (to === 'stampede') run ??= makeStampede(); else if (to !== 'menu') stage.fit();
  if (to === 'squad' && HERDS[id]?.hidden) { world.use(HERDS[id].area); world.clear(); stage.fit(); world.camera.insets = bare; }
  if (to === 'scores') yard.scores(records.top, null, { leave: home });
  $('quit').hidden = !BACK[to]; $('quit').dataset.label = BACK[to] ?? 'menu'; dress();
}
const roam = () => open('wild'), train = () => open('training'), home = () => open('menu'), back = () => open(BACK[screen]);
const hud = createHud({ settings, portraits, demo: demos.hint, on: { pick: fight.pick, begin: fight.begin, tool: fight.tool, say: fight.say, again: fight.again, quit: back, map: () => home() } });
fight.hud = hud;
const order = createOrder({ box: $('order'), world, portraits, calm: settings.calm, letter });
const map = createMap({ canvas: $('road'), portraits, sound, settings, journal, records, progress, go: { wild: roam, training: train, fight: id => open('squad', id), dummy: () => open('dummy'), race: () => { location.href = 'race.html'; }, scores: () => open('scores') } });
const setup = createSetup({ portraits, sound, demo: demos.setup, calm: settings.calm, owns, onMap: id => (id === 'dummy' ? peek(true) : survey(true)), over: id => { const { camera: c } = id === 'dummy' ? duel.world : world, { left, right, top, bottom } = c.bounds, a = c.toScreen(left, top), b = c.toScreen(right, bottom), on = $(id === 'dummy' ? 'duel' : 'stage'), k = on.width / c.view.w; return { canvas: on, box: { x: a.x * k, y: a.y * k, w: (b.x - a.x) * k, h: (b.y - a.y) * k } }; }, onStart: o => {
  if (o.id === 'dummy') { setup.show(false); return void duel.start(ROSTER.filter(b => o.squad.includes(b.id)).map(b => b.kind)); }
  const to = HERDS[o.id].runs ? 'stampede' : 'fight'; open(to); (to === 'fight' ? fight : run).start({ ...o, free: !!settings.get('all') }); } });
const options = createOptions(settings, sound);
// every word on the screen, again. A round that is being played goes on, with the new ones from its next event
function speak(id) { use(id); dress(); options.write(); map.write(); setup.write(); fight.words(); panel.write(); wild?.words(); yard.words(); training?.words(); run?.words(); duel?.words(); }
speak(settings.get('language') ?? preferred());
// the way back asks first when there is a match to lose
const leave = createLeave(sound), playing = () => ({ fight, stampede: run, dummy: duel, training })[screen]?.started;
$('quit').onclick = () => { if (duel?.peeking) peek(false); else if (looking) survey(false); else if (playing()) leave.ask(back); else back(); };
home();
// The race is another page. Back from it, the ship is over it, and what was won there counts
if (location.hash === '#race') { map.select('race', true); history.replaceState(null, '', location.pathname); }
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

// input
addEventListener('pointerdown', sound.wake, { capture: true });
addEventListener('keydown', sound.wake, { capture: true });
const fingers = createFingers({ canvas, stage, camera: world.camera, layout: () => world.layout, game: fight, cards: $('squad') });
canvas.onkeydown = e => { if (fight.steer(e.key)) e.preventDefault(); };
addEventListener('keydown', e => {
  if (e.target.matches?.('input') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (steps.covers && ['Enter', ' ', 'Escape'].includes(e.key)) { steps.skip(); e.preventDefault(); return; }
  if (e.key === 'm' || e.key === 'M') settings.set('muted', !settings.get('muted'));
  if (e.key === 'r' || e.key === 'R') { if (training?.active) training.begin(); else if (run?.active) run.begin(); else if (duel?.active) { if (duel.peeking) peek(false); else duel.begin(); } else if (fight.state) fight.begin(); }
});
// a phone held upright: everything waits until it is turned
const tilt = createTilt({ portraits, on: up => (up ? sound.pause() : sound.resume()) });
const fit = () => { shape.fit(); tilt.fit(); options.fit(); fight.refit(); wild?.refit(); training?.refit(); run?.refit(); duel?.refit(); };
shape.watch(fit); tilt.fit();
settings.listen((k, v) => { if (k === 'words') fight.words(); if (k === 'language') speak(v); if (k === 'all') { map.write(); setup.write(); panel.write(); } });
document.addEventListener('visibilitychange', () => (document.hidden || tilt.up ? sound.pause() : sound.resume()));

let last = performance.now();
requestAnimationFrame(function frame(now) {
  const real = Math.max(0, Math.min(50, now - last)); last = now;      // the first frame can say it began before this did
  const held = tilt.up || leave.up, dt = held ? 0 : clock.tick(real);
  if (held); else if (wild?.active) wild.update(real); else if (training?.active) training.update(real); else if (run?.active) run.update(real); else if (duel?.active) {
    duel.update(real); queue.follow(!duel.choosing && $('outcome').hidden); if (duel.choosing && !duel.peeking) { setup.chart(); demos.setup.update(real); }
  }
  else if (screen === 'menu') map.update(real);
  else { fingers.update(); world.update(dt, real); fight.follow(); order.follow(!!fight.state && $('end').hidden); demos.setup.update(real); demos.hint.update(real); stage.draw(); if (screen === 'squad' && !looking) setup.chart(); }
  portraits.update(real);
  game.frames++;
  requestAnimationFrame(frame);
});

// for poking around in the browser console
globalThis.game = { frames: 0, world, stage, fight, steps, order, settings, sound, clock, demos, speak, language, journal, records, progress, map, panel, yard, portraits, open, roam, train, home, get wild() { return wild; }, get training() { return training; }, get run() { return run; }, get duel() { return duel; } };
