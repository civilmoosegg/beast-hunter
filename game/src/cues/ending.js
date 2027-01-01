// How a side takes the end of it: the ones that lost run off, and the ones that won are happy about it.
import { KINDS } from '../rules/index.js';

const OUT = 170;      // how far past what can be seen they go

// All of a side run off the screen, each one to its closest edge
export async function escape(w, side) {
  const { clock, fx, camera } = w, all = w.side(side), { left, right } = camera.bounds, x0 = Math.min(left, camera.toWorld(0, 0).x) - OUT, x1 = Math.max(right, camera.toWorld(camera.view.w, 0).x) + OUT;
  w.play('gust', null, { power: 0.5 });
  await Promise.all(all.map(async (a, i) => {
    a.state = null; a.held = false; a.air = !!(KINDS[a.kind].flies || KINDS[a.kind].hovers); w.perform(a, 'hurt', { wait: false }); await clock.wait(260 + i * 130);
    const to = { x: a.x < (left + right) / 2 ? x0 : x1, y: a.y + (i % 2 ? 60 : -20) }; if (!a.air) fx.dust(a.foot().x, a.foot().y, { n: 8, power: 0.8 }); w.play('whoosh', a, { power: 0.5 });
    await w.travel(a, [to], Math.abs(to.x - a.x) * 0.95, { gait: a.air ? 'walk' : 'charge', by: 'in' });
    w.remove(a.key);
  }));
}
// All of a side celebrate, each one in its own time, for as long as on() says
export function rejoice(w, side, on) {
  return Promise.all(w.side(side).map(async (a, i) => {
    a.state = null; await w.clock.wait(150 + i * 170);
    while (on()) { await w.perform(a, 'happy'); await w.clock.wait(250 + Math.random() * 900); }
  }));
}
