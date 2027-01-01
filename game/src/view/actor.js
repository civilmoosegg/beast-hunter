// One beast on the stage. It mixes the pose for this moment from its body language and draws it with its rig.
import { TAU, mix, clamp, rand, pick } from '../core/math.js';
import { SLANT } from './layout.js';
import { RIGS, FLASH } from './rigs/index.js';
import { LOADS } from './loads.js';
import { bodyOf } from '../body/index.js';
import { KINDS } from '../rules/index.js';

const NAP = 1700;  // how often one that is asleep says so
const FOOT = 16;   // beasts stand a little below the middle of their hex

export class Actor {
  constructor({ key, kind, side, hex = 0, x = 0, y = 0 }) {
    Object.assign(this, { key, kind, side, hex, x, y });
    this.rig = RIGS[KINDS[kind].species];
    this.dress(side === 0);
    this.pose = { ...this.rig.rest };
    this.face = this.flip = side === 1 ? -1 : 1;
    this.px = x; this.py = y;
    this.z = 0; this.ox = 0; this.oy = 0; this.sink = 0; this.flash = 0; this.alpha = 1; this.shrink = 1;
    this.air = !!(KINDS[kind].flies || KINDS[kind].hovers);
    this.t = rand(0, 20); this.phase = Math.random(); this.beat = 0;
    this.gait = null; this.clip = null; this.state = null;
    this.rest = rand(300, 1400);     // until the next fidget
    this.doze = rand(0, NAP);        // until the next sign that it is asleep
    this.load = null;                // what it carries: a name from loads.js
    this.threat = null; this.missing = 0; this.tight = 0; this.worked = 0;
    this.raging = false;             // it is enraged, so it charges too
    this.spends = false;             // it is using up what it had built up
    this.acts = false;               // it is its turn right now
    this.waits = false;              // it has a place in the order, and hasn't acted since the round began or went on
    this.food = 0;                   // how many it has eaten and kept, in the match against the rival ship
    this.more = 0;                   // and how many more it would have, with what the player has in hand
    this.span = 0;                   // how many hexes more or less it moves, since the ship has had it
    this.shift = null;               // how much more or less it does than its kind always does, once that is certain. 0: the same
    this.tazed = false;              // out for the rest of the round
    this.sign = null;                // what it wears at its feet: a kind, for its symbol, or a letter while nobody has said what it is
    this.name = '';                  // what that means, for whoever asks
    this.guess = false;              // the player only thinks so
    this.sure = false;               // it is certain, and wears it in the ship's colors
  }
  // Every wild beast of a species shares one coat, until it is certain what it is. known: whether it shows its own
  dress(known) { const { looks } = this.rig; this.look = known && looks[this.kind] || looks.wild; }
  // from now on the player is certain of what it is. How it differs is the next thing to find out
  reveal(name) { Object.assign(this, { sign: this.kind, name, guess: false, sure: true }); this.dress(true); }
  get dir() { return this.face; }
  mouth() { const m = this.rig.mouth; return { x: this.x + this.ox + m.x * this.face, y: this.y + this.oy + FOOT, z: m.z + this.z }; }
  foot() { return { x: this.x + this.ox, y: this.y + this.oy + FOOT }; }
  turnTo(x) { if (Math.abs(x - this.x) > 4) this.face = x > this.x ? 1 : -1; }

  // `mark` plays a sound or an effect at a moment of a movement. The stage provides it.
  // whole: how much time went by for everybody else, if this one is slowed down. It turns around by that, or it would be seen edge on
  update(dt, settings, mark, whole = dt) {
    if (!dt) return;
    const s = dt / 1000, { shown, voice } = bodyOf(this.kind, settings.get('body'));
    this.t += s;
    const p = { ...this.rig.rest };
    const moved = Math.hypot(this.x - this.px, (this.y - this.py) / SLANT);
    this.px = this.x; this.py = this.y;
    let rate = this.state === 'asleep' ? 5 : 13;      // it lies down slowly

    if (this.gait) {
      const before = this.phase;
      this.phase += moved / this.gait.stride;
      this.gait.pose(p, this.phase * TAU, this);
      rate = 34;
      for (const b of this.gait.beats) if (Math.floor(this.phase - b) > Math.floor(before - b)) mark(this, { ...this.gait.step, ...(this.steps && { sound: this.steps.sound, power: this.steps.power }) });
    } else {
      (this.state && shown.states[this.state] || shown.idle)(p, this.t, this);
      if (this.state === 'asleep' && (this.doze -= dt) < 0) { this.doze = NAP; mark(this, { fx: 'doze' }); }
      if (!this.clip && !this.state) this.fidget(dt, shown, voice, mark);
    }
    if (this.clip) {
      const c = this.clip, before = c.t;
      c.t += dt;
      for (const m of c.marks) if (m.at * c.ms >= before && m.at * c.ms < c.t) mark(this, m);
      c.pose?.(p, clamp(c.t / c.ms), this);
      rate = c.rate || 26;
      if (c.t >= c.ms) this.clip = null;
    }

    const k = 1 - Math.exp(-rate * s);
    for (const key in p) this.pose[key] = mix(this.pose[key], p[key], k);
    this.flip = mix(this.flip, this.face, 1 - Math.exp(-(shown.turn || 16) * whole / 1000));
    this.flash = Math.max(0, this.flash - s * 9);
    shown.float?.(this, s);
  }

  // Small things it does while nothing happens. The rhythm is part of the personality.
  fidget(dt, shown, voice, mark) {
    const v = voice.pulse;
    if (v) {
      this.beat += dt * (1 + this.worked / 2 + (this.raging ? 1.6 : 0));      // the more worked up or enraged, the harder it breathes
      if (this.beat >= v.ms) { this.beat = 0; v.marks.forEach(m => mark(this, shown === voice ? { ...m, n: m.fx && m.n + this.worked * 2 } : { sound: m.sound, power: m.power })); }
    }
    this.rest -= dt;
    if (this.rest > 0 || !voice.fidgets.length) return;
    this.rest = rand(...voice.every);
    const f = pick(voice.fidgets);
    // with body language off only the sound is left
    this.start(shown === voice ? f : { ms: f.ms, marks: (f.marks || []).filter(m => m.sound).map(m => ({ at: m.at, sound: m.sound, power: m.power })) });
  }
  start(clip) { this.clip = { ...clip, marks: clip.marks || [], t: 0 }; }

  draw(ctx) {
    const f = this.foot(), k = this.rig.scale * this.shrink;
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(f.x, f.y - this.z);
    if (this.sink > 0) { ctx.beginPath(); ctx.rect(-90, -160, 180, 160); ctx.clip(); ctx.translate(0, this.sink * (this.rig.tall + 14)); }
    ctx.scale((Math.abs(this.flip) < 0.08 ? 0.08 * this.face : this.flip) * k, k);
    if (this.load) { ctx.save(); ctx.translate(this.rig.hold.x + this.pose.x, this.rig.hold.y - this.pose.y); LOADS[this.load].draw(ctx); ctx.restore(); }
    this.rig.draw(ctx, this.pose, this.flash > 0.35 ? FLASH : this.look);
    ctx.restore();
  }
  drawShadow(ctx) {
    if (this.sink > 0.9) return;
    const f = this.foot(), k = clamp(1 - this.z / 190, 0.45);
    ctx.fillStyle = `rgba(42,21,11,${0.3 * this.alpha * (0.5 + k / 2)})`;
    ctx.beginPath(); ctx.ellipse(f.x, f.y, this.rig.scale * (this.rig.wide ?? 66) * k * (1 - this.sink), (this.rig.deep ?? 12) * k, 0, 0, TAU); ctx.fill();
  }
}
