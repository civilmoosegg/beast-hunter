// Everything on the stage, and the few verbs the cues use to direct it: perform, travel, say, shake.
// It has no idea what the rules are, and it runs without a screen, which is how the tests play whole fights.
import { mix, ease, clamp, rand } from '../core/math.js';
import { mapOf, breaksIn, most, boost, TUNE, TRAINING } from '../rules/index.js';
import { bodyOf } from '../body/index.js';
import { createLayout } from './layout.js';
import { createCamera } from './camera.js';
import { createFx } from './fx.js';
import { createDials } from './dials.js';
import { createSum } from './sum.js';
import { createVisitor, RIVAL } from './visitor.js';
import { createPoints } from './points.js';
import { createProps } from './scenery.js';
import { createMeadow } from './meadow.js';
import { createBrambles } from './brambles.js';
import { createWind } from './wind.js';
import { createShells } from './shells.js';
import { createHerd } from './stampede.js';
import { Actor } from './actor.js';

// While the ship is there and the round waits for the player, time almost stops for the beasts and the dust: this much of it goes by.
const SLOW = 0.07, SOUNDS_SLOW = 2.6, HUSH = 140;

// brisk: when it is the player's turn, time winds down in half the time
// small: a stage in a corner of the screen. Only their dial is shown on it, and nothing gets much bigger to be readable
// heeds: only in the wild area, where all of them are wild and nothing may show who is with whom. How much of one is heard and felt, 0 to 1
// versus: there are two ships, and two teams that go for the same dummy, which is on a side of its own. What they do is counted in points, and not on dials
export function createWorld({ clock, sound, settings, area = 'plains', small = false, brisk = false, heeds = null, versus = false }) {
  let map = mapOf(area), props, meadow, brambles;
  const layout = createLayout(map), camera = createCamera(settings), fx = createFx(), wind = createWind(() => settings.calm?.()), shells = createShells(() => settings.calm?.());
  const stock = () => { props = createProps(map, layout, small, area); meadow = small ? null : createMeadow(map, layout, area); brambles = createBrambles(map, layout, () => settings.calm?.()); };      // a demo has only what it is about
  stock();
  camera.bounds = layout.bounds;
  const breaks = [...breaksIn(area)], tops = most(area);
  const yard = area === 'yard', dials = versus ? createPoints({ fx, clock, camera, play: (...a) => w.play(...a) }) : createDials({ camera, max: yard ? [TRAINING.plenty, TRAINING.plenty] : tops, breaks, ...(yard && { counts: TUNE.dummy.full }), ...(small && { sides: [1], least: 15, spare: 0, alone: true }) });
  const sum = heeds || small ? null : createSum({ camera, clock });      // in the wild area nothing stops, and a demo has no room for it
  const actors = new Map(), ghosts = new Map(), visitor = createVisitor({ camera, corner: !!heeds, brisk, left: versus }), rival = versus ? createVisitor({ camera, coat: RIVAL, pair: true }) : null;
  let pace = 1, waited = false, still = 0;
  const paceOf = a => (a === visitor.job && !still ? 1 : pace);       // whoever the ship is working on is awake

  const w = {
    get pace() { return pace; },
    hush: false,          // while something is announced, time almost stops for everybody, without turning violet
    get area() { return area; },
    clock, sound, settings, map, layout, camera, fx, wind, dials, sum, props, meadow, brambles, shells, actors, ghosts, visitor, rival,
    add(o) { const a = new Actor({ ...o, ...layout.spot(o.hex) }); actors.set(o.key, a); return a; },
    get: key => actors.get(key),
    remove(key) { actors.delete(key); },
    herd: null,          // the one that may run across a fight, and is nobody's
    // A see-through beast that stands still: where one was, or could be. Nothing else on the stage notices it. `o` empty takes it away.
    ghost(key, o) {
      if (!o) return void ghosts.delete(key);
      let a = ghosts.get(key);
      if (a?.kind !== o.kind) {
        a = new Actor({ key, kind: o.kind, side: 0 });
        a.rest = Infinity; a.threat = 1e4;
        for (let i = 0; i < 90; i++) a.update(20, settings, () => {});     // settles into its own stance
        a.ox = a.oy = 0; a.still = true;
        ghosts.set(key, a);
      }
      a.alpha = o.alpha; a.sign = o.sign ?? null; a.name = o.name ?? ''; w.put(a, o.hex);
    },
    // Another ground of the same size, for the next fight: its rocks, trees and burrows.
    use(name) {
      if (name === area) return;
      area = name; map = mapOf(name); stock(); breaks.splice(0, 2, ...breaksIn(name)); tops.splice(0, 2, ...most(name));
      Object.assign(w, { map, props, meadow, brambles });
    },
    // From the beginning, and somewhere else on the plains: everything on the map looks different. A demo stays as it is, because it starts over and over
    clear() { if (!small) { props.dress(); meadow.grow(); } w.herd?.clear(); brambles.clear(); actors.clear(); ghosts.clear(); fx.clear(); wind.clear(); shells.clear(); dials.clear(); sum?.end(); visitor.clear(); rival?.clear(); props.stand(); camera.relax(); clock.reset(); pace = 1; waited = w.hush = false; still = 0; },
    side: side => [...actors.values()].filter(a => a.side === side),
    allies: a => w.side(a.side).filter(x => x !== a).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y)),     // closest first
    spot: hex => layout.spot(hex),
    put(a, hex) { a.hex = hex; Object.assign(a, layout.spot(hex)); a.px = a.x; a.py = a.y; },

    // Plays a named movement of this beast's body language and waits for it to end.
    perform(a, name, { wait = true } = {}) {
      const { shown, voice } = bodyOf(a.kind, settings.get('body')), clip = shown.clips[name], heard = voice.clips[name];
      if (!clip) return Promise.resolve();
      const marks = shown === voice ? clip.marks || [] : [...(clip.marks || []).filter(m => !m.sound), ...(heard?.marks || []).filter(m => m.sound).map(m => ({ at: m.at, sound: m.sound, power: m.power }))];
      a.start({ ...clip, marks });
      return wait ? clock.wait(clip.ms) : Promise.resolve();
    },
    // Moves along points on the ground while the legs follow a gait.
    async travel(a, points, ms, { gait = 'walk', by = 'both', rise } = {}) {
      const { shown, voice } = bodyOf(a.kind, settings.get('body'));
      const at = [{ x: a.x, y: a.y }, ...points], cuts = [0];
      for (let i = 1; i < at.length; i++) cuts.push(cuts[i - 1] + Math.hypot(at[i].x - at[i - 1].x, at[i].y - at[i - 1].y));
      const long = cuts.at(-1);
      if (long < 1) return;
      a.gait = gait && shown.gaits[gait]; a.steps = shown === voice ? null : voice.gaits[gait]?.step;
      const z0 = a.z;
      await clock.tween(ms, k => {
        const d = ease[by](k) * long; let i = 1; while (i < cuts.length - 1 && cuts[i] < d) i++;
        const u = clamp((d - cuts[i - 1]) / (cuts[i] - cuts[i - 1] || 1)), A = at[i - 1], B = at[i];
        if (gait && Math.abs(B.x - A.x) > 4) a.face = B.x > A.x ? 1 : -1;
        a.x = mix(A.x, B.x, u); a.y = mix(A.y, B.y, u);
        if (rise) a.z = rise(k, z0);
      });
      a.gait = null;
    },
    // A sound, an effect or a turn at one moment of a movement.
    mark(a, m) {
      if (m.sound && m.sound !== a.mutes) w.play(m.sound, a, paceOf(a) < 0.5 ? { power: (m.power ?? 1) * 0.6, slow: SOUNDS_SLOW } : { power: m.power });
      if (m.shake && (!heeds || heeds(a) === 1)) camera.shake(m.shake);
      if (m.turn) a.face = m.turn === 'flip' ? -a.face : (m.turn === 'ally' ? w.allies(a)[0]?.x : a.threat) > a.x ? 1 : -1;
      if (m.fx) {
        const f = a.foot(), o = { n: m.n, power: m.puff ?? m.power, dir: a.face }, h = a.mouth();
        if (m.fx === 'steam') fx.steam(h.x, h.y, { ...o, z: h.z });
        else if (m.fx === 'doze') fx.doze(h.x, h.y, { dir: a.face, z: a.rig.tall * 0.62 });
        else if (m.fx === 'waves') fx.waves(h.x, h.y, { ...o, z: h.z });
        else if (m.fx === 'ring') fx.ring(f.x, f.y, { size: m.size });
        else fx[m.fx](f.x + (m.dx || 0) * a.face, f.y, o);
      }
    },
    play(name, at, o = {}) {
      const near = heeds && at ? heeds(at) : 1; if (near < 0.05) return;
      const x = !at ? 0 : heeds ? camera.toScreen(at.x, at.y).x / camera.view.w * 2 - 1 : (at.x - layout.width / 2) / (layout.width / 2);
      sound.play(name, { ...o, power: (o.power ?? 1) * near, x: clamp(x, -1, 1) });
    },
    // How many beats nothing hurts each side for: a layer of shell for each. still: it was already like that, so nothing moves or sounds
    guard(list, o) {
      const { grew, burst } = shells.set(list, o); if (o?.still) return;
      for (const side of grew) w.play('shell', w.side(side)[0]);
      for (const side of burst) w.play('chink', w.side(side)[0], { power: list[side] ? 0.7 : 1 });
    },
    // it hits harder from now on. A wild one doesn't say how much
    power(a, n, known = true) { const f = a.foot(); fx.power(f.x, f.y, known ? '+' + n : '', { z: a.rig.tall + 34 + a.z }); fx.ring(f.x, f.y, { size: 64, color: '#c81f12', width: 8 }); },
    // it has worked itself up this many times
    fury(a, times) { w.power(a, boost(a.kind, times), a.side === 0); },
    say(at, text, style, z) { if (settings.get('words')) { const f = at.foot ? at.foot() : at; fx.word(f.x, f.y, text, { style, z: z ?? (at.rig ? at.rig.tall + 26 + at.z : 80) }); } },

    update(dt, real) {
      const { waits } = visitor;
      if (waits !== waited) { waited = waits; w.play(waits ? 'slowing' : 'leave', null, waits && (heeds || brisk) ? { slow: 0.7 } : {}); }
      still = clamp(still + (w.hush ? real : -real) / HUSH);
      pace = SLOW ** Math.max(visitor.dusk, still);       // time goes by slower as everything turns violet
      w.herd?.update(dt * pace);
      for (const a of actors.values()) {
        const near = (heeds ? w.allies(a) : w.side(versus && a.side < 2 ? 2 : 1 - a.side)).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];
        a.threat = near ? near.x : a.x + a.face;
        if (waits && a.rest > 160) a.rest = rand(0, 160);      // always in the middle of something, so it shows that time still goes by
        a.update(dt * paceOf(a), settings, w.mark, dt);
      }
      props.update(dt, [...actors.values(), ...ghosts.values()]); brambles.update(dt * pace); wind.update(dt * pace, brambles.all); fx.update(dt, pace); shells.update(dt); dials.update(dt); sum?.update(real); camera.update(real); visitor.update(real); rival?.update(real);
    },
  };
  if (!heeds && !small) w.herd = createHerd(w, { side: 2 });
  return w;
}
