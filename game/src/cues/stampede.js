// Performs what the rules of the stampede say happened. A beat of running always takes the same time, and everything in it comes when the front gets there.
// It never decides or changes any result.
import { clamp, hump, mix } from '../core/math.js';
import { stampede as rules } from '../rules/index.js';
import { bodyOf } from '../body/index.js';
import { text } from '../text/index.js';
import { GLOW } from '../view/visitor.js';

const { STAMPEDE } = rules, BEAT = 860, BLOW = 300;      // how long a beat of running takes, and how long a kick is held, in real time

// brave(n): the bar has this much from now on. mended(k): how much of the ship works
export function createRush(w, herd, { brave, mended }) {
  const { clock, visitor, fx } = w, busy = new Map(); let left = STAMPEDE.bravery, waits = false;      // waits: it is the player's turn
  // whoever is still in the middle of something finishes it first
  const then = (key, does) => { const p = (busy.get(key) ?? Promise.resolve()).then(does); busy.set(key, p); return p; };
  const lose = (a, n) => { left = Math.max(0, left - n); brave(left); const f = a.foot(); fx.word(f.x, f.y, `−${n}`, { style: 'hurt', z: a.rig.tall + 30 + a.z }); };
  const leaves = (p, n, power) => { const { bits: colors, high } = p.look; if (p.kind === 'tree') fx.leaves(p.x, p.y + 10, { n, power, z: high, colors }); else fx.chips(p.x, p.y + 10, { n, power, z: 34, colors }); };

  // --- what the player does. It is quick, and the herd is already on its way: only something that is lifted has to be there before they are ---
  const DROP = 240;      // how long bait takes to fall
  const beam = (at, ms, from, to, wide) => clock.tween(ms, k => visitor.shine(at(), mix(from, to, k), { wide }));
  const tools = {
    async taze(e) {
      const a = herd.lead(e.target), f = a.foot(); visitor.over(a); visitor.spark(1); w.play('taze', a); a.tazed = true; a.state = 'dazed'; a.flash = 1; w.camera.shake(0.45);
      w.perform(a, 'hurt', { wait: false }); fx.ring(f.x, f.y, { size: 92, color: GLOW, width: 11, life: 560 }); w.say(a, text.SAY.dazed, 'sure');
      for (let i = 0; i < 4; i++) { visitor.shine(a, 1, { wide: 34 }); visitor.spark(i % 2 ? 0.4 : 1); await clock.wait(85); a.flash = i % 2 ? 1 : 0; }
      visitor.spark(0); visitor.feel(1); await beam(() => a, 160, 1, 0, 34); visitor.shine(a, 0);
    },
    async haul(e) {
      const p = w.props.at(e.from), from = { x: p.x, y: p.y }, to = w.spot(e.to), under = () => ({ x: p.x, y: p.y, z: 0 }), s = k => k * k * (3 - 2 * k);
      p.jolt = 0.6; leaves(p, 8, 0.5); visitor.over(p); w.play('lift', p); visitor.shine(under(), 1, { wide: 66 });
      await clock.tween(140, k => { p.z = 84 * s(k); visitor.shine(under(), 1, { wide: 66 }); });
      await clock.tween(150 + Math.hypot(to.x - from.x, to.y - from.y) * 0.35, k => { p.x = mix(from.x, to.x, s(k)); p.y = mix(from.y, to.y, s(k)); visitor.shine(under(), 1, { wide: 66 }); });
      await clock.tween(110, k => { p.z = 84 * (1 - k * k); });
      p.z = 0; p.hex = e.to; Object.assign(p, to); p.jolt = 1.2; w.play(p.kind === 'tree' ? 'crack' : 'boom', p, { power: 0.7 }); w.camera.shake(0.4); fx.dust(p.x, p.y + 24, { n: 11, power: 0.9 }); fx.ring(p.x, p.y + 20, { size: 104, color: GLOW, width: 9, life: 560 }); visitor.shine(p, 0); visitor.feel(1);
    },
    async bait({ to }) {
      const at = w.spot(to), light = { ...at, z: 0 }, b = herd.bait = { ...at, z: 170 }; visitor.over(at); w.play('lift', at);
      await clock.tween(DROP, k => { b.z = 170 * (1 - k * k); visitor.shine(light, 1, { wide: 40 }); });
      b.z = 0; w.play('eureka', at, { power: 0.6 }); fx.ring(at.x, at.y + 14, { size: 96, color: GLOW, width: 9, life: 560 }); visitor.feel(1); beam(() => light, 180, 1, 0, 40).then(() => visitor.shine(light, 0));
    },
  };

  // --- what they run into, and over ---
  function meets(k, m) {
    const p = w.props.at(m.into), a = herd.lead(k); if (!p) return;
    p.jolt = 1.1; p.dir = a.face; w.perform(a, 'strike', { wait: false }); w.camera.shake(0.3); w.play(p.kind === 'tree' ? 'crack' : 'boom', p, { power: 0.7 }); leaves(p, 10, 0.6);
    p.cracks = 1 - m.left / STAMPEDE.lasts[m.what];
  }
  function breaks(m) { const p = w.props.at(m.into); if (!p) return; leaves(p, 24, 1); fx.dust(p.x, p.y + 22, { n: 10, power: 0.9 }); w.play('crack', p, { power: 1 }); w.play('boom', p, { power: 0.8 }); w.camera.shake(0.45); p.broken = true; p.cracks = 0; }
  function cave(hex) { const p = w.props.at(hex); if (!p || p.caved) return; p.caved = true; fx.dirt(p.x, p.y + 14, { n: 16, power: 0.9, z: 4 }); fx.dust(p.x, p.y + 14, { n: 6, power: 0.6 }); w.play('dig', p, { power: 1 }); w.play('thud', p, { power: 0.4 }); }

  async function trample(e) {
    const a = w.get(e.key), home = { x: a.x, y: a.y }, to = w.spot(e.to), f = a.foot(), top = a.z;
    a.flash = 1; a.state = null; w.play('thud', a, { power: 1 }); w.play('yelp', a, { power: 0.5 }); w.camera.shake(0.45); fx.ring(f.x, f.y, { size: 82 }); fx.dust(f.x, f.y, { n: 9, power: 0.9 }); clock.freeze(30); lose(a, e.dmg);
    w.perform(a, 'hurt', { wait: false }); a.held = true;
    await clock.tween(440, k => { a.x = mix(home.x, to.x, k); a.y = mix(home.y, to.y, k); a.z = top * (1 - k) + hump(k) * 130; });
    w.put(a, e.to); a.z = 0; a.held = false; const g = a.foot(); fx.dust(g.x, g.y, { n: 6, power: 0.6 }); w.play('thud', a, { power: 0.35 });
    await w.perform(a, 'stagger');
  }
  // One of them kicks out to the side as it runs by, the way any bison does
  async function kick(e) {
    const a = w.get(e.key), m = herd.closest(a), { kick: clip } = bodyOf('restless', w.settings.get('body')).shown.clips, lands = clip.ms * clip.hit;
    if (m) {
      const dx = (a.x - m.a.x) * 0.55, dy = (a.y - m.a.y) * 0.55; m.a.turnTo(2 * m.a.x - a.x); w.say(m.a, text.SAY.counter); w.perform(m.a, 'kick', { wait: false });
      await clock.tween(lands, k => { m.dx = dx * k; m.dy = dy * k; }); clock.tween(280, k => { m.dx = dx * (1 - k); m.dy = dy * (1 - k); });
    }
    const f = a.foot(); a.flash = 1; w.play('thud', a, { power: 0.8 }); w.play('crack', a, { power: 0.8 }); fx.ring(f.x, f.y - a.z, { size: 70 }); w.camera.shake(0.45); lose(a, e.dmg);
    // everything almost stops for a moment, with only the two of them in sight
    if (m) herd.blow = { kicker: m.a, hit: a, left: BLOW }; clock.slow(0.08, BLOW);
    w.perform(a, 'hurt', { wait: false }); await clock.wait(260);
  }
  async function slip(e, kicked) {
    const a = w.get(e.key), hole = w.props.at(e.to); a.held = true; w.say(a, text.SAY.dodged);
    if (kicked) await kick(kicked);
    w.perform(a, 'slip', { wait: false }); fx.dirt(a.foot().x, a.foot().y, { n: 9, power: 0.6, z: 4 }); w.play('dig', a, { power: 0.7 });
    await clock.tween(130, k => { a.sink = k; }); w.put(a, e.to); hole.stir = 420; w.play('rustle', hole, { power: 0.7 }); await clock.wait(260);
    fx.dirt(hole.x, hole.y + 14, { n: 10, power: 0.8, z: 4 }); w.play('dig', hole, { power: 0.6 }); w.perform(a, 'pop', { wait: false });
    await clock.tween(150, k => { a.sink = 1 - k; }); a.held = false; if (!e.left) { await clock.wait(200); cave(e.to); }
  }
  async function lured(e) { const a = w.get(e.key); a.turnTo(herd.bait?.x ?? a.x); await w.travel(a, e.path.map(w.spot), 250 * e.path.length, { by: 'both' }); w.put(a, e.path.at(-1)); w.perform(a, 'glance', { wait: false }); }
  async function bellow(e) {
    const a = w.get(e.key), friends = e.heard.map(w.get), color = '#ffe27a'; w.say(a, text.SAY.rally); w.perform(a, 'bellow', { wait: false }); await clock.wait(220);
    if (!e.heal) return;
    for (const f of friends) fx.motes(a.foot(), f, { n: 4, color }); await clock.wait(260);
    for (const x of [a, ...friends]) { const f = x.foot(); fx.ring(f.x, f.y, { color, size: 56 }); }
    left += e.heal; brave(left); w.play('brave', a, { power: 0.6 });
  }

  return {
    // what the player did. It comes back as soon as the herd can go on
    act(e) { const done = then('ship', () => tools[e.type](e)).then(() => { visitor.go(); visitor.come(waits); }); return e.type === 'taze' ? Promise.resolve() : done; },
    // without a tool it gets to work on the ship, that isn't here but in its bar
    spare() { visitor.feel(1); w.play('block', null, { power: 0.6 }); w.play('eureka', null, { power: 0.4 }); },
    waits(v) { waits = v; visitor.come(v); },
    settle: () => Promise.all(busy.values()), start() { left = STAMPEDE.bravery; waits = false; busy.clear(); },
    // they gather at the edge, and the lane shows where they are headed
    async gather(lane, fronts) {
      herd.set(lane, fronts.map(f => f.at - 2.6)); herd.there = 0; herd.going = [true, true, true];
      w.play('herd', null); w.play('rumble', null); w.camera.shake(0.35);
      await clock.tween(600, k => { herd.show = clamp(k * 3); herd.there = clamp(k * 1.6); herd.at = fronts.map(f => f.at - 2.6 * (1 - k)); });
      herd.going = [false, false, false]; for (let k = 0; k < 3; k++) w.perform(herd.lead(k), 'bellow', { wait: false });
    },
    // events: those of one beat, without what the ship did
    async beat(events) {
      herd.room = null;
      const rush = events.find(e => e.type === 'rush'), kicks = events.filter(e => e.type === 'kick'), { lane } = herd;
      for (const e of events) if (e.type === 'lured') then(e.key, () => lured(e));
      if (rush) {
        w.play('rumble', null, { power: 0.8 });
        const from = rush.moves.map(m => m.from), speed = BEAT / STAMPEDE.pace, when = (hex, k = rules.nearest(lane, hex)) => clamp((herd.along(hex) - from[k]) * speed, 0, BEAT * 0.92), at = (ms, does) => clock.wait(ms).then(does);
        rush.moves.forEach(async (m, k) => {
          const a = herd.lead(k); if (m.held) { herd.going[k] = false; return; }
          if (a.tazed) { a.tazed = false; a.state = null; w.perform(a, 'recover', { wait: false }); }
          // from wherever it had crept to
          const ms = (m.to - m.from) * speed, crept = herd.ahead[k]; herd.going[k] = ms > 0;
          await clock.tween(ms, q => { herd.at[k] = mix(m.from, m.to, q); herd.ahead[k] = crept * (1 - q); });
          if (m.into === undefined) return;
          herd.going[k] = false; meets(k, m); if (!m.left) { await clock.wait(Math.max(0, BEAT * 0.9 - ms)); breaks(m); }
        });
        for (const e of events) {
          if (e.type === 'cave') at(when(e.pos), () => cave(e.pos));
          if (e.type === 'trample') then(e.key, () => at(when(e.from), () => trample(e)));
          if (e.type === 'slip') { const hit = kicks.find(x => x.key === e.key); then(e.key, () => at(Math.max(0, when(e.from) - 120), () => slip(e, hit))); }
        }
        for (const e of kicks) if (!events.some(x => x.type === 'slip' && x.key === e.key)) then(e.key, () => at(when(w.get(e.key).hex), () => kick(e)));
      }
      // before they come there is only what the player did to look at
      await clock.wait(rush ? BEAT : events.some(e => e.type === 'lured') ? 560 : 1);
      for (const e of events) if (e.type === 'bellow') then(e.key, () => bellow(e));
      mended();
    },
    // the last of them go by, and the dust settles
    async pass() {
      const from = [...herd.at]; herd.going = [true, true, true]; for (let k = 0; k < 3; k++) { const a = herd.lead(k); a.tazed = false; a.state = null; }
      w.play('rumble', null, { power: 0.5 }); await clock.tween(850, k => { herd.at = from.map(f => f + 10 * k); herd.show = 1 - clamp(k * 1.6); herd.there = 1 - clamp(k * 2 - 1); });
      herd.clear();
    },
    // --- how it ends ---
    // All of them run off, each one its own way
    async flee() {
      visitor.come(); visitor.feel(-1); herd.ended = true; const { left: x0, right: x1 } = w.camera.bounds, mid = (x0 + x1) / 2, all = w.side(0);
      w.play('gust', null, { power: 0.5 });
      await Promise.all(all.map(async (a, i) => {
        a.sign = a.state = null; a.held = false; w.perform(a, 'hurt', { wait: false }); await clock.wait(260 + i * 130);
        const way = a.x < mid ? -1 : 1, to = { x: mid + way * (x1 - x0) * 1.6, y: a.y + (i % 2 ? 60 : -20) }; if (!a.air) fx.dust(a.foot().x, a.foot().y, { n: 8, power: 0.8 }); w.play('whoosh', a, { power: 0.5 });
        await w.travel(a, [to], Math.abs(to.x - a.x) * 0.95, { gait: a.air ? 'walk' : 'charge', by: 'in' });
      }));
      for (const a of all) w.remove(a.key);
    },
    // The ship leaves its bar, picks up all of them at once and goes off over the horizon. from: where it was, on the ground
    async leave(from) {
      visitor.come(); visitor.feel(1); herd.ended = true;
      const all = w.side(0), mid = f => all.reduce((n, a) => n + a[f], 0) / all.length, s = k => k * k * (3 - 2 * k), { camera } = w, { w: wide, top } = camera.view;
      const big = clamp(wide / 760, 0.75, 1.5) / camera.scale, over = { x: mix(mid('x'), camera.toWorld(wide / 2, 0).x, 0.35), y: Math.max(mid('y') - 330, camera.toWorld(0, top + 60).y) }, ship = herd.ship = { ...from, k: big * 0.45, beam: 0, tilt: 0 };
      w.play('arrive', null); visitor.over(over);
      await clock.tween(750, k => { const q = s(k); ship.x = mix(from.x, over.x, q); ship.y = mix(from.y, over.y, q); ship.k = big * mix(0.45, 1, q); ship.tilt = hump(k) * 0.22; });
      visitor.go(); w.play('lift', null);
      await clock.tween(260, k => { ship.beam = k; });
      await Promise.all(all.map(async (a, i) => {
        await clock.wait(i * 110); a.sign = a.state = null; a.held = true; const at = { x: a.x, y: a.y, z: a.z }; w.perform(a, 'recover', { wait: false }); if (!a.air) fx.dust(a.foot().x, a.foot().y, { n: 4, power: 0.4 });
        await clock.tween(780, k => { const q = k * k; a.x = mix(at.x, ship.x, s(k)); a.y = mix(at.y, ship.y + 10, q); a.z = at.z * (1 - k); a.shrink = 1 - 0.85 * q; }); w.play('blip', null, { power: 0.7 }); w.remove(a.key);
      }));
      await clock.tween(200, k => { ship.beam = 1 - k; }); ship.beam = 0; w.play('leave', null); w.play('whoosh', null);
      const at = { ...ship }; await clock.tween(850, k => { const q = k * k * k; ship.x = at.x + q * 900; ship.y = at.y - q * 260; ship.k = at.k * (1 - 0.9 * q); ship.tilt = -0.3 * k; });
      herd.ship = null;
    },
  };
}
