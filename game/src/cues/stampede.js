// Performs what the rules of the stampede say happened. A beat of running always takes the same time, and everything in it comes when the front gets there.
// It never decides or changes any result.
import { clamp, hump, mix } from '../core/math.js';
import { stampede as rules } from '../rules/index.js';
import { bodyOf } from '../body/index.js';
import { text } from '../text/index.js';
import { GLOW } from '../view/visitor.js';
import { CUES } from './handlers.js';

const { STAMPEDE } = rules, BEAT = 860;      // how long a beat of running takes
const nobody = { tell() {}, judge() {} };

// brave(n): the bar has this much from now on. mended(k): how much of the ship works
export function createRush(w, herd, { brave, mended }) {
  const { clock, visitor, fx } = w, busy = new Map(); let left = STAMPEDE.bravery;
  // whoever is still in the middle of something finishes it first
  const then = (key, does) => { const p = (busy.get(key) ?? Promise.resolve()).then(does); busy.set(key, p); return p; };
  const lose = (a, n) => { left = Math.max(0, left - n); brave(left); const f = a.foot(); fx.word(f.x, f.y, `−${n}`, { style: 'hurt', z: a.rig.tall + 30 + a.z }); };
  const leaves = (p, n, power) => { const { bits: colors, high } = p.look; if (p.kind === 'tree') fx.leaves(p.x, p.y + 10, { n, power, z: high, colors }); else fx.chips(p.x, p.y + 10, { n, power, z: 34, colors }); };

  // --- what the ship does. The herd waits for as long as it takes ---
  const ship = {
    taze: e => CUES.taze(w, { target: herd.lead(e.target).key }, nobody),
    haul: e => CUES.haul(w, e, nobody),
    async bait({ to }) {
      const at = w.spot(to), light = { ...at, z: 0 }; visitor.come(true); visitor.over(at); w.play('blip', at); await clock.wait(520 * clock.speed);
      const b = herd.bait = { ...at, z: 170 }; w.play('lift', at);
      await clock.tween(420, k => { b.z = 170 * (1 - k * k); visitor.shine(light, Math.min(1, k * 3), { wide: 40 }); });
      b.z = 0; w.play('eureka', at, { power: 0.6 }); fx.ring(at.x, at.y + 14, { size: 96, color: GLOW, width: 9, life: 620 }); visitor.feel(1);
      await clock.tween(260, k => visitor.shine(light, 1 - k, { wide: 40 })); visitor.shine(light, 0); await clock.wait(200); visitor.go();
    },
    // the alien gets out its tools: sparks, and something works again. The herd doesn't wait for this
    async spare() {
      visitor.feel(1);
      for (let i = 0; i < 3; i++) { const f = visitor.foot(); w.play('block', null, { power: 0.45 }); fx.chips(f.x, f.y, { n: 5, power: 0.6, z: 6, colors: [GLOW, '#fff', '#8d6bff'] }); await clock.wait(170); }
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
    a.flash = 1; a.state = null; w.play('thud', a, { power: 1 }); w.play('yelp', a, { power: 0.5 }); w.camera.shake(0.45); fx.ring(f.x, f.y, { size: 82 }); fx.dust(f.x, f.y, { n: 9, power: 0.9 }); clock.freeze(50); lose(a, e.dmg);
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
    const f = a.foot(); a.flash = 1; w.play('thud', a, { power: 0.8 }); w.play('crack', a, { power: 0.5 }); fx.ring(f.x, f.y - a.z, { size: 70 }); w.camera.shake(0.35); clock.freeze(70); lose(a, e.dmg);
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
    const a = w.get(e.key), friends = e.heard.map(w.get), color = '#ffe27a'; w.say(a, text.SAY.rally); w.perform(a, 'bellow', { wait: false }); await clock.wait(500);
    if (!e.heal) return;
    for (const f of friends) fx.motes(a.foot(), f, { n: 4, color }); await clock.wait(380);
    for (const x of [a, ...friends]) { const f = x.foot(); fx.ring(f.x, f.y, { color, size: 56 }); }
    left += e.heal; brave(left); w.play('brave', a, { power: 0.6 });
  }

  return {
    ship, settle: () => Promise.all(busy.values()), start() { left = STAMPEDE.bravery; busy.clear(); },
    // they gather at the edge, and the lane shows where they are headed
    async gather(lane, fronts) {
      herd.set(lane, fronts.map(f => f.at - 2.6)); herd.there = 0; herd.going = [true, true, true];
      w.play('gust', null); w.play('rumble', null); w.camera.shake(0.35);
      await clock.tween(700, k => { herd.show = clamp(k * 2); herd.there = clamp(k * 1.6); herd.at = fronts.map(f => f.at - 2.6 * (1 - k)); });
      herd.going = [false, false, false]; for (let k = 0; k < 3; k++) w.perform(herd.lead(k), 'bellow', { wait: false });
      await clock.wait(260);
    },
    // events: those of one beat, without what the ship did
    async beat(events) {
      const rush = events.find(e => e.type === 'rush'), kicks = events.filter(e => e.type === 'kick'), { lane } = herd;
      for (const e of events) if (e.type === 'lured') then(e.key, () => lured(e));
      if (rush) {
        w.play('rumble', null, { power: 0.8 });
        const from = rush.moves.map(m => m.from), speed = BEAT / STAMPEDE.pace, when = (hex, k = rules.nearest(lane, hex)) => clamp((herd.along(hex) - from[k]) * speed, 0, BEAT * 0.92), at = (ms, does) => clock.wait(ms).then(does);
        rush.moves.forEach(async (m, k) => {
          const a = herd.lead(k); if (m.held) { herd.going[k] = false; return; }
          if (a.tazed) { a.tazed = false; a.state = null; w.perform(a, 'recover', { wait: false }); }
          const ms = (m.to - m.from) * speed; herd.going[k] = ms > 0;
          await clock.tween(ms, q => { herd.at[k] = mix(m.from, m.to, q); });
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
      await clock.wait(BEAT);
      for (const e of events) if (e.type === 'bellow') then(e.key, () => bellow(e));
      mended();
    },
    // the last of them go by, and the dust settles
    async pass() {
      const from = [...herd.at]; herd.going = [true, true, true]; for (let k = 0; k < 3; k++) { const a = herd.lead(k); a.tazed = false; a.state = null; }
      w.play('rumble', null, { power: 0.5 }); await clock.tween(1100, k => { herd.at = from.map(f => f + 12 * k); herd.show = 1 - clamp(k * 1.6); herd.there = 1 - clamp(k * 2 - 1); });
      herd.clear();
    },
  };
}
