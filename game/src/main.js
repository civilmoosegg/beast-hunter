// Puts the modules together and turns the crank. To replace a module, change what is created here.
import { Clock } from './core/clock.js';
import { createSettings } from './core/settings.js';
import { createMixer } from './audio/mixer.js';
import { createWorld } from './view/world.js';
import { createStage } from './view/stage.js';
import { createFight } from './fight.js';
import { createDemo } from './demo.js';
import { use, language, preferred } from './text/index.js';
import { dress } from './ui/page.js';
import { createHud } from './ui/hud.js';
import { createSetup } from './ui/setup.js';
import { createPortraits } from './ui/portrait.js';
import { createOptions } from './ui/options.js';
import { createGreeter } from './ui/greeter.js';

const $ = id => document.getElementById(id), canvas = $('stage');
const settings = createSettings(), clock = new Clock(), sound = createMixer(settings);
const world = createWorld({ clock, sound, settings }), stage = createStage(canvas, world), portraits = createPortraits(settings);
const demos = { setup: createDemo($('demo')), hint: createDemo($('hint')) };       // what a beast does, while choosing the squad and with it in hand
const fight = createFight({ world, stage, sound, settings });

const home = () => { fight.leave(); setup.show(true); $('quit').hidden = true; };
const hud = createHud({ settings, portraits, demo: demos.hint, on: { pick: fight.pick, begin: fight.begin, guess: fight.guess, tool: fight.tool, say: fight.say, again: fight.again, quit: home } });
fight.hud = hud;
const setup = createSetup({ portraits, visitor: createGreeter($('alien'), settings.calm), sound, demo: demos.setup, calm: settings.calm, onStart: o => { setup.show(false); $('quit').hidden = false; fight.start(o); } });
const options = createOptions(settings, sound);
// every word on the screen, again. A round that is being played goes on, with the new ones from its next event
function speak(id) { use(id); dress(); options.write(); setup.write(); fight.words(); }
speak(settings.get('language') ?? preferred());
$('quit').onclick = home;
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
  if (e.key === 'm' || e.key === 'M') settings.set('muted', !settings.get('muted'));
  if ((e.key === 'r' || e.key === 'R') && fight.state) fight.begin();
});
addEventListener('resize', fight.refit);
settings.listen((k, v) => { if (k === 'words') fight.words(); if (k === 'language') speak(v); });
document.addEventListener('visibilitychange', () => (document.hidden ? sound.pause() : sound.resume()));

let last = performance.now();
requestAnimationFrame(function frame(now) {
  const real = Math.max(0, Math.min(50, now - last)); last = now;      // the first frame can say it began before this did
  const dt = clock.tick(real);
  world.update(dt, real); fight.follow(); portraits.update(real); setup.update(real); demos.setup.update(real); demos.hint.update(real); stage.draw();
  game.frames++;
  requestAnimationFrame(frame);
});

// for poking around in the browser console
globalThis.game = { frames: 0, world, stage, fight, settings, sound, clock, demos, speak, language };
