// A beast living in a small canvas, using the same rig and body language as on the map. From close by, only its face, or all of it.
import { Actor } from '../view/actor.js';
import { bodyOf } from '../body/index.js';
import { clamp, ease, mix } from '../core/math.js';
import { ACTS, pose, room, under, surround } from './acts.js';

const PLAIN = { get: () => false };       // no body language: a wild one in a picture may not say who it is
const BACK = 260, LONG = [1700, 2900];      // how long the picture takes to go from the face to all of it, and the least and the most that it does something for

export function createPortraits(settings) {
  const list = new Map(), still = {};
  // Where the picture looks: the point in its middle, and how big a unit is
  const whole = (c, zoom) => { const k = zoom * c.height / 112; return { x: 0, y: 28 - c.height / 2 / k, k }; };
  const busy = (c, trait) => { const k = Math.min(c.height / (room(trait) + under(trait) - 10), c.width / 170); return { x: 0, y: under(trait) - c.height / 2 / k, k }; };
  // a wide picture leaves its room in front of the face, which is also where its symbol goes
  const face = (c, a, near = 1) => { const { x, y, r } = a.rig.face(a.pose), f = a.foot(), s = a.rig.scale, k = near * Math.min(c.height, c.width * 1.1) / (2 * r * s); return { x: f.x + (x * s + Math.max(0, c.width - c.height * 1.1) * 0.24 / k) * a.face, y: f.y - a.z + y * s, k }; };
  const between = (a, b, k) => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), k: a.k * (b.k / a.k) ** k });
  const paint = (c, a, { x, y, k }, trait, t) => {
    const ctx = c.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height);
    ctx.setTransform(k, 0, 0, k, c.width / 2 - x * k, c.height / 2 - y * k);
    if (trait) surround(ctx, a, trait, t, false);
    a.drawShadow(ctx); a.draw(ctx);
    if (trait) surround(ctx, a, trait, t, true);
  };
  const step = (a, dt, how, near) => {
    a.missing = 0.4;
    a.update(dt, how, () => {});
    if (near) { a.ox = a.oy = 0; return; }
    if (a.air) { a.z = 14; a.ox *= 0.4; a.oy = 0; a.face = 1; a.threat = 1e4; }   // keep fliers inside the frame, and looking one way, or they stay halfway through a turn
  };
  // its face, following its head a little late, so it can be seen to move
  function close(c, one, dt) {
    const to = face(c, one.a, +one.near), k = one.cam ? 1 - Math.exp(-dt / 260) : 1;
    return one.cam = { ...between(one.cam ?? to, to, k), k: to.k };
  }
  // the same beast in the same picture goes on from the pose it had
  function put(canvas, one) {
    const was = list.get(canvas), { a } = one;
    if (was && was.a.kind === a.kind && was.a.side === a.side && one.near && was.near) { a.pose = { ...was.a.pose }; a.t = was.a.t; one.cam = was.cam; }
    list.set(canvas, one);
  }
  // It does one thing for a moment, seen whole, and then the picture goes back to its face
  function perform(c, one, dt) {
    const { a, play } = one; play.t += dt;
    const on = play.t < play.ms; play.far = clamp(play.far + (on ? dt : -dt) / BACK);
    if (on) pose(a, play.trait, dt, play.t - dt, bodyOf(a.kind, true));
    else {
      const k = Math.exp(-dt / 70); a.z *= k; a.sink *= k; a.x *= k; a.y *= k; a.px = a.x; a.py = a.y; a.state = one.state; a.gait = a.load = a.clip = null; a.air = false;
      a.update(dt, one.how, () => {}); a.ox = a.oy = 0;
      if (!play.far) { one.play = null; a.x = a.y = a.px = a.py = a.z = a.sink = 0; }
    }
    paint(c, a, between(close(c, one, dt), busy(c, play.trait), ease.both(play.far)), on && play.trait, play.t);
  }
  return {
    // Draws one of the things a kind does, over and over. It has been seen doing it, so it moves like itself, but in the coat all wild ones share. mine: in its own. near: only its face, or a number under 1 for a little more than that
    act(canvas, kind, trait, { mine = false, near = false } = {}) { put(canvas, { a: new Actor({ key: kind, kind, side: mine ? 0 : 1 }), trait, t: 0, near, body: bodyOf(kind, true) }); },
    // Draws `kind` into a canvas until the canvas leaves the page. near: only its face, if it has one. wild: one of the herd, in the coat they all share. flip: it looks to the left. asleep: it breathes slowly, and from close by its eyes are closed. lies: it lies down. tazed: only for the dummy
    show(canvas, kind, { zoom = 1, near = false, asleep = false, wild = false, flip = false, lies = false, tazed = false } = {}) {
      const a = new Actor({ key: kind, kind, side: wild ? 1 : 0 }); near &&= !!a.rig.face;
      a.threat = (wild && !near) || flip ? -1e4 : 1e4; a.face = a.flip = flip || (wild && !near) ? -1 : 1; if (lies || near && asleep) a.state = 'asleep'; if (tazed) { a.tazed = true; a.state = 'dazed'; }
      if (near) a.air = false; a.z = a.air ? 46 : 0;      // a face is on the ground, whoever it is: flying would say which wild one it is
      put(canvas, { a, zoom, near, asleep, state: a.state, how: wild ? PLAIN : settings });
    },
    // whoever is in that picture does one of its things, once, and goes back to showing its face
    perform(canvas, trait) {
      const one = list.get(canvas); if (!one?.near) return;
      const { every } = ACTS[trait]; one.play = { trait, t: 0, far: one.play?.far ?? 0, ms: clamp(every ? every * Math.ceil(LONG[0] / every) : LONG[0], ...LONG) };
    },
    // a picture of its face that doesn't move, as an address for an <img>
    picture(kind) {
      if (still[kind]) return still[kind];
      const c = document.createElement('canvas'), a = new Actor({ key: kind, kind, side: 0 });
      c.width = 108; c.height = 84; a.threat = 1e4; a.rest = 1e9; a.air = false;
      for (let i = 0; i < 60; i++) step(a, 20, settings, true);
      paint(c, a, face(c, a));
      return still[kind] = c.toDataURL();
    },
    update(dt) {
      const dpr = Math.min(2, devicePixelRatio || 1);
      for (const [c, one] of list) {
        const { a, zoom, near, asleep, how, trait } = one;
        if (!c.isConnected) { list.delete(c); continue; }
        const w = c.clientWidth, h = c.clientHeight;
        if (!w) continue;
        if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
        if (one.play) { perform(c, one, dt); continue; }
        if (trait) { pose(a, trait, dt, one.t, one.body); paint(c, a, near ? close(c, one, dt) : busy(c, trait), trait, one.t); one.t += dt; continue; }
        step(a, asleep && !near ? dt * 0.35 : dt, how, near);
        paint(c, a, near ? close(c, one, dt) : whole(c, zoom));
      }
    },
  };
}
