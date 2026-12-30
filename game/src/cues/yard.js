// What is only seen in the training: the ship brings the dummy, the one that spars digs its way up, and somebody turns out to live inside the dummy.
import { DUMMY, SPAR } from '../rules/index.js';
import { text } from '../text/index.js';
import { GLOW } from '../view/visitor.js';

// the pale prairie dog. Nobody has seen its coat in the wild area
const PALE = { coat: '#efe9ff', belly: '#fff', dark: '#b9a9e8' };

// the first time, from the sky
export async function bring(w, hex) {
  const v = w.visitor, a = w.add({ key: DUMMY, kind: 'dummy', side: 1, hex }), f = a.foot(); a.rest = 1e9; a.z = 260; a.held = true; v.come(); v.over(a); w.play('arrive');
  await w.clock.wait(700); w.play('lift');
  await w.clock.tween(900, k => { a.z = 260 * (1 - k * k); v.shine({ x: a.x, y: a.y, z: 0 }, Math.min(1, k * 4), { wide: 56 }); });
  a.z = 0; a.held = false; w.play('boom', a, { power: 0.6 }); w.camera.shake(0.35); w.fx.dust(f.x, f.y, { n: 12, power: 0.9 }); w.fx.ring(f.x, f.y, { size: 96, color: GLOW, width: 9, life: 620 }); w.perform(a, 'hurt', { wait: false });
  v.shine(a, 0); v.over(null); v.come(); await w.clock.wait(500);
}

export async function sprout(w, hex) {
  const a = w.add({ key: SPAR, kind: 'sparring', side: 1, hex }), f = a.foot(); a.sink = 1; a.name = text.SHORT.sparring; a.turnTo(w.get(DUMMY).x);
  w.play('rustle', a, { power: 0.7 }); w.fx.dirt(f.x, f.y, { n: 9, power: 0.6, z: 4 }); await w.clock.wait(280);
  w.play('dig', a); w.fx.dirt(f.x, f.y, { n: 11, power: 0.9, z: 4 }); w.perform(a, 'pop', { wait: false });
  await w.clock.tween(170, k => { a.sink = 1 - k; }); w.play('yip', a, { power: 0.5 }); await w.clock.wait(360);
}

// The ship looks inside the dummy. Somebody pops out, and only runs, until it is gone down the farthest burrow. Nothing explains it, see docs/modes.md
export async function surprise(w) {
  const { clock, visitor: v, map } = w, a = w.get(DUMMY), f = a.foot();
  v.come(true); v.over(a); w.play('blip'); await clock.wait(620);
  w.play('scan'); await clock.tween(260, k => v.shine(a, k, { sweep: 0 }));
  await clock.tween(980, k => v.shine(a, 1, { sweep: 0.5 - 0.5 * Math.cos(k * 4 * Math.PI) }));
  v.feel(-1); w.play('puzzled'); await clock.wait(420);
  w.play('rustle', a); await clock.tween(170, k => { a.peek = 0.32 * k; }); await clock.wait(520);
  v.shine(a, 0); w.play('eureka'); w.play('chirp', a, { power: 0.8 }); v.feel(1);
  await clock.tween(210, k => { a.peek = 0.32 + 0.76 * k; }); await clock.tween(120, k => { a.peek = 1.08 - 0.08 * k; });
  w.fx.ring(f.x, f.y, { size: 90, color: GLOW, width: 9, life: 620 }); w.fx.word(f.x, f.y, '!?', { z: 190 });
  await clock.wait(1300); w.play('yip', a, { power: 0.7 });

  const taken = [...w.actors.values()].map(x => x.hex), hole = map.burrows.filter(b => !taken.includes(b)).sort((p, q) => map.dist(q, a.hex) - map.dist(p, a.hex))[0], home = w.spot(a.hex), to = w.props.at(hole);
  const pale = w.add({ key: 'pale', kind: 'nimble', side: 0, hex: a.hex }); pale.look = PALE; pale.turnTo(to.x); a.peek = 0; w.perform(a, 'hurt', { wait: false });
  await clock.tween(330, k => { pale.x = home.x + (to.x - home.x) * 0.2 * k; pale.y = home.y + (to.y - home.y) * 0.2 * k; pale.z = 70 * (1 - k) + 46 * Math.sin(k * Math.PI); }); pale.z = 0; w.play('thud', pale, { power: 0.4 });
  await w.travel(pale, [to], 620, { gait: 'charge', by: 'in' }); w.play('dig', pale); w.fx.dirt(to.x, to.y + 14, { n: 12, power: 0.8, z: 4 }); to.stir = 500;
  await clock.tween(150, k => { pale.sink = k; }); w.remove('pale'); w.fx.ring(to.x, to.y + 10, { size: 78, color: PALE.coat, width: 8, life: 700 });
  v.over(to); await clock.wait(560); v.feel(-1); w.play('puzzled'); w.fx.word(to.x, to.y, '?', { style: 'sure', z: 40 });
  await clock.wait(1000); v.go();
}
