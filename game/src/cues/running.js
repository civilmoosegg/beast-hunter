// What a running herd does wherever it runs: in the stampede, and across a fight. herd: view/stampede.js
import { clamp, hump, mix } from '../core/math.js';

const COMES = 2.6;      // how far before the edge they come from, in places
export const BEAT = 860;      // how long they take to run as far as they do in a beat of the stampede

// They gather at the edge, and the lane shows where they are headed. at: where the front of each column will wait
export async function gather(w, herd, lane, at) {
  herd.set(lane, at.map(f => f - COMES)); herd.there = 0; herd.going = [true, true, true];
  w.play('herd', null); w.play('rumble', null); w.camera.shake(0.35);
  await w.clock.tween(600, k => { herd.show = clamp(k * 3); herd.there = clamp(k * 1.6); herd.at = at.map(f => f - COMES * (1 - k)); });
  if (!herd.lane) return;
  herd.going = [false, false, false]; for (let k = 0; k < 3; k++) w.perform(herd.lead(k), 'bellow', { wait: false });
}
// The last of them go by, and the dust settles
export async function pass(w, herd) {
  const from = [...herd.at]; herd.going = [true, true, true]; for (let k = 0; k < 3; k++) { const a = herd.lead(k); a.tazed = false; a.state = null; }
  w.play('rumble', null, { power: 0.5 }); await w.clock.tween(850, k => { herd.at = from.map(f => f + 10 * k); herd.show = 1 - clamp(k * 1.6); herd.there = 1 - clamp(k * 2 - 1); });
  herd.clear();
}
// leaves or chips come off something they run into
export const leaves = (w, p, n, power) => { const { bits: colors, high } = p.look; if (p.kind === 'tree') w.fx.leaves(p.x, p.y + 10, { n, power, z: high, colors }); else w.fx.chips(p.x, p.y + 10, { n, power, z: 34, colors }); };
// Whoever leads a column runs into something. Returns it
export function bump(w, herd, k, hex) {
  const p = w.props.at(hex), a = herd.lead(k); if (!p) return null;
  p.jolt = 1.1; p.dir = a.face; w.perform(a, 'strike', { wait: false }); w.camera.shake(0.3); w.play(p.kind === 'tree' ? 'crack' : 'boom', p, { power: 0.7 }); leaves(w, p, 10, 0.6);
  return p;
}
// Somebody is run over, and lands out of the way. lose(): what it takes shows on their bar
export async function trample(w, a, to, lose) {
  const { clock, fx } = w, home = { x: a.x, y: a.y }, spot = w.spot(to), f = a.foot(), top = a.z;
  a.flash = 1; a.state = null; w.play('thud', a, { power: 1 }); w.play('yelp', a, { power: 0.5 }); w.camera.shake(0.45); fx.ring(f.x, f.y, { size: 82 }); fx.dust(f.x, f.y, { n: 9, power: 0.9 }); clock.freeze(30); lose();
  w.perform(a, 'hurt', { wait: false }); a.held = true;
  await clock.tween(440, k => { a.x = mix(home.x, spot.x, k); a.y = mix(home.y, spot.y, k); a.z = top * (1 - k) + hump(k) * 130; });
  w.put(a, to); a.z = 0; a.held = false; const g = a.foot(); fx.dust(g.x, g.y, { n: 6, power: 0.6 }); w.play('thud', a, { power: 0.35 });
  await w.perform(a, 'stagger');
}
