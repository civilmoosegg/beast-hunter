// Puts the modules together and turns the crank. To replace a module, change what is created here.
import { Clock } from './core/clock.js';
import { createSettings } from './core/settings.js';
import { createMixer } from './audio/mixer.js';
import { createWorld } from './view/world.js';
import { createStage } from './view/stage.js';
import { createFight } from './fight.js';
import { createHud } from './ui/hud.js';
import { createSetup } from './ui/setup.js';
import { createPortraits } from './ui/portrait.js';
import { createOptions } from './ui/options.js';

const $ = id => document.getElementById(id), canvas = $('stage');
const settings = createSettings(), clock = new Clock(), sound = createMixer(settings);
const world = createWorld({ clock, sound, settings }), stage = createStage(canvas, world), portraits = createPortraits(settings);
const fight = createFight({ world, stage, sound, settings });

const home = () => { fight.leave(); setup.show(true); $('quit').hidden = true; };
const hud = createHud({ settings, portraits, on: { pick: fight.pick, plan: fight.plan, guess: fight.guess, again: fight.again, quit: home } });
fight.hud = hud;
const setup = createSetup({ portraits, sound, onStart: o => { setup.show(false); $('quit').hidden = false; fight.start(o); } });
createOptions(settings, sound);
$('quit').onclick = home;
home();

// input
addEventListener('pointerdown', sound.wake, { capture: true });
addEventListener('keydown', sound.wake, { capture: true });
canvas.onpointermove = e => { canvas.style.cursor = fight.hover(stage.pick(e).hex) ? 'pointer' : ''; };
canvas.onpointerleave = () => fight.hover(-1);
canvas.onclick = e => fight.choose(stage.pick(e).hex);
canvas.onkeydown = e => { if (fight.steer(e.key)) e.preventDefault(); };
addEventListener('keydown', e => {
  if (e.target.matches?.('input') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'm' || e.key === 'M') settings.set('muted', !settings.get('muted'));
  const plan = ['press', 'hold', 'clear', 'bait'][+e.key - 1];
  if (plan && fight.state) fight.plan(plan);
});
addEventListener('resize', fight.refit);
settings.listen(k => { if (k === 'words') fight.words(); });
document.addEventListener('visibilitychange', () => (document.hidden ? sound.pause() : sound.resume()));

let last = performance.now();
requestAnimationFrame(function frame(now) {
  const real = Math.min(50, now - last); last = now;
  const dt = clock.tick(real);
  world.update(dt, real); portraits.update(real); stage.draw();
  requestAnimationFrame(frame);
});

// for poking around in the browser console
globalThis.game = { world, fight, settings, sound, clock };
