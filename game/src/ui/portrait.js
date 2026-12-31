// A beast living in a small canvas, using the same rig and body language as on the map.
import { Actor } from '../view/actor.js';
import { bodyOf } from '../body/index.js';
import { pose, room, under, surround } from './acts.js';

const PLAIN = { get: () => false };       // no body language: a wild one in a picture may not say who it is

export function createPortraits(settings) {
  const list = new Map(), still = {};
  const paint = (c, a, zoom) => {
    const ctx = c.getContext('2d'), k = zoom * c.height / 112;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height);
    ctx.setTransform(k, 0, 0, k, c.width / 2, c.height - 28 * k);
    a.drawShadow(ctx); a.draw(ctx);
  };
  const step = (a, dt, how) => {
    a.missing = 0.4;
    a.update(dt, how, () => {});
    if (a.air) { a.z = 14; a.ox *= 0.4; a.oy = 0; a.face = 1; a.threat = 1e4; }   // keep fliers inside the frame, and looking one way, or they stay halfway through a turn
  };
  // the same, with whatever goes around it when it is doing something
  const perform = (c, a, trait, t) => {
    const ctx = c.getContext('2d'), k = Math.min(c.height / (room(trait) + under(trait) - 10), c.width / 170);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height);
    ctx.setTransform(k, 0, 0, k, c.width / 2, c.height - under(trait) * k);
    surround(ctx, a, trait, t, false); a.drawShadow(ctx); a.draw(ctx); surround(ctx, a, trait, t, true);
  };
  return {
    // Draws one of the things a kind does, over and over. It has been seen doing it, so it moves like itself, but in the coat all wild ones share. mine: in its own
    act(canvas, kind, trait, { mine = false } = {}) { list.set(canvas, { a: new Actor({ key: kind, kind, side: mine ? 0 : 1 }), trait, t: 0, body: bodyOf(kind, true) }); },
    // Draws `kind` into a canvas until the canvas leaves the page. wild: one of the herd, in the coat they all share. flip: it looks to the left. asleep: it breathes slowly. lies: it lies down. tazed: only for the dummy
    show(canvas, kind, { zoom = 1, asleep = false, wild = false, flip = false, lies = false, tazed = false } = {}) {
      const a = new Actor({ key: kind, kind, side: wild ? 1 : 0 });
      a.threat = wild || flip ? -1e4 : 1e4; if (flip) a.face = a.flip = -1; if (lies) a.state = 'asleep'; if (tazed) { a.tazed = true; a.state = 'dazed'; } a.z = a.air ? 46 : 0;
      list.set(canvas, { a, zoom, asleep, how: wild ? PLAIN : settings });
    },
    // a picture of it that doesn't move, as an address for an <img>
    picture(kind) {
      if (still[kind]) return still[kind];
      const c = document.createElement('canvas'), a = new Actor({ key: kind, kind, side: 0 });
      c.width = 108; c.height = 84; a.threat = 1e4; a.rest = 1e9;
      for (let i = 0; i < 60; i++) step(a, 20, settings);
      paint(c, a, 1);
      return still[kind] = c.toDataURL();
    },
    update(dt) {
      const dpr = Math.min(2, devicePixelRatio || 1);
      for (const [c, one] of list) {
        const { a, zoom, asleep, how, trait } = one;
        if (!c.isConnected) { list.delete(c); continue; }
        const w = c.clientWidth, h = c.clientHeight;
        if (!w) continue;
        if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
        if (trait) { pose(a, trait, dt, one.t, one.body); perform(c, a, trait, one.t); one.t += dt; continue; }
        step(a, asleep ? dt * 0.35 : dt, how);
        paint(c, a, zoom);
      }
    },
  };
}
