// One cue per event type. The event fields are listed in docs/cues.md.
// A cue says what happens and when. How a beast looks doing it lives in body/, how it sounds in audio/sounds.js.
import { TAU, clamp, ease, hump, mix } from '../core/math.js';
import { bodyOf } from '../body/index.js';
import { TUNE, KINDS, gives, most, stampede } from '../rules/index.js';
import { text } from '../text/index.js';
import { GLOW, WRONG } from '../view/visitor.js';
import { LOADS } from '../view/loads.js';
import { BEAT, bump, gather, pass, trample } from './running.js';

const QUIET = new Set(['walk', 'run', 'back', 'fly', 'wait', 'watch', 'chatter', 'tunnel', 'rise', 'land', 'enrage']);
// Whether it doesn't need the stage to itself. A taunt does, but not from one nobody is certain of, or that would give it away.
export const quiet = (w, e) => QUIET.has(e.type) || e.type === 'taunt' && !certain(w.get(e.key));

const pace = (w, a, gait, n) => bodyOf(a.kind, w.settings.get('body')).shown.pace[gait](n);
const toward = (a, b, k) => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) });
const mean = (list, k) => list.reduce((n, a) => n + a[k], 0) / list.length;
const missing = (w, e) => e.pool.length > 2 ? 0 : Math.max(0, 1 - e.pool[1 - e.side] / most(w.area)[1 - e.side]);      // the dummy has far more than anybody
const heavy = dmg => clamp(dmg / 11, 0.25, 1);

async function stroll(w, e) {
  const a = w.get(e.key), gait = e.type === 'back' ? bodyOf(a.kind, w.settings.get('body')).shown.bolts ?? 'charge' : 'walk';      // it bolts
  if (a.state !== 'shaken') a.state = null;
  await w.travel(a, e.path.map(w.spot), pace(w, a, gait, e.path.length), { gait, by: e.path.length > 2 ? 'in' : 'both' });
  w.put(a, e.path.at(-1));
  await w.perform(a, 'glance');
}

async function fly(w, e) {
  const a = w.get(e.key);
  if (KINDS[a.kind].hovers) return stalk(w, a, e);
  a.air = true;
  a.missing = missing(w, e);     // the weaker its target, the lower it circles
  await stroll(w, e);
}

// A scavenger is on its feet, and it is still within everybody's reach on its way over whatever is in it: it jumps it with a few beats of its wings.
async function stalk(w, a, e) {
  const over = e.path.slice(0, -1).some(h => w.props.at(h) || [...w.actors.values()].some(x => x !== a && !x.air && x.hex === h));
  if (!over) return stroll(w, e);
  a.state = null; w.play('flap', a, { power: 0.6 });
  await w.travel(a, e.path.map(w.spot), pace(w, a, 'walk', e.path.length), { gait: 'charge', by: 'both', rise: k => hump(k) * 62 });
  w.put(a, e.path.at(-1)); a.z = 0;
  await w.perform(a, 'glance');
}

// --- hits ---
// Whoever has a brace turns to the attack when it sees it coming, and plants its feet.
function plant(w, t, e) { if (e.guard) { t.turnTo(w.get(e.key).x); t.state = 'brace'; w.perform(t, 'brace', { wait: false }); } }

// A brace that has stopped all it could: it only drops its guard, and isn't scared.
function worn(w, t) { if (t.state === 'brace') t.state = null; w.play('crack', t, { power: 0.5 }); w.say(t, text.SAY.open, 'hurt', -56); }

// The brace holds: nothing is lost, and the attacker reels.
async function stopped(w, hud, a, t, e) {
  const f = t.foot();
  w.play('block', t, { power: 0.9 });
  w.fx.ring(f.x, f.y, { size: 58, color: '#fff3d6', width: 8 }); w.fx.dust(f.x, f.y, { n: 5, power: 0.5, dir: a.face });
  w.camera.shake(0.18); w.clock.freeze(80);
  w.say(t, text.SAY.blocked); hud.tell();
  w.perform(a, 'hurt', { wait: false }); if (!KINDS[a.kind].steady) a.state = 'dazed';
  w.perform(t, 'held', { wait: false });      // and it stays planted until its next move
  await w.clock.wait(200);
  if (e.spent) worn(w, t);
}
const relax = a => { if (a.state === 'brace') a.state = a.tazed ? 'dazed' : null; };
function shaken(w, t, e) {
  t.state = 'shaken';
  w.play('crack', t, { power: 0.5 }); w.perform(t, 'shaken', { wait: false });
  if (!e.broke) w.say(t, text.SAY.open, 'hurt', -56);
}

// A wall takes its part later.
async function impact(w, hud, tally, a, t, e, { dir = a.face, part = 1 } = {}) {
  const power = heavy(e.dmg) * part, f = t.foot();
  // nothing gets through to a protected side, and whoever hit it takes heart all the same
  if (e.immune) {
    w.play('block', t, { power: 0.5 }); w.shells.hit(t); w.say(t, text.SAY.safe); hud.tell();
    if (e.guard === 'broken') shaken(w, t, e);
    if (e.gain) { w.fx.motes(t.foot(), a, { n: 2 + e.gain * 3 }); w.play('brave', a, { power: 0.5 }); tally.gain(a.side, a, e.pool[a.side], { delay: 430, dir: -dir }); }
    return;
  }
  w.play('thud', t, { power });
  t.flash = 1;
  w.perform(t, 'hurt', { wait: false });
  w.fx.ring(f.x, f.y, { size: 46 + 40 * power });
  w.fx.dust(f.x, f.y, { n: 4 + Math.round(8 * power), power: 0.4 + power * 0.6, dir: -dir });
  w.camera.shake(0.16 + 0.5 * power);
  w.clock.freeze(45 + 95 * power);
  tally.lose(t.side, t, tally.now(t.side) - e.dmg, e.dmg, { dir, by: a, wins: e.gain });
  hud.tell();
  if (e.guard === 'broken') shaken(w, t, e);
  if (e.gain) { w.fx.motes(t.foot(), a, { n: 2 + e.gain * 3 }); w.play('brave', a, { power: 0.5 }); tally.gain(a.side, a, e.pool[a.side], { delay: 430, dir: -dir }); }
}

async function shoved(w, tally, t, e, dir) {
  if (e.push !== undefined) {
    const from = { x: t.x, y: t.y }, to = w.spot(e.push), lift = t.air ? 0 : 20;
    await w.clock.tween(210, k => { const v = 1 - (1 - k) ** 2; t.x = mix(from.x, to.x, v); t.y = mix(from.y, to.y, v); t.z = hump(k) * lift; });
    w.put(t, e.push); t.z = 0;
    w.fx.dust(t.foot().x, t.foot().y, { n: 4, power: 0.5, dir: -dir }); w.play('hoof', t, { power: 0.7 });
  } else if (e.against !== undefined) {
    const from = { x: t.x, y: t.y }, wall = toward(t, w.spot(e.against), 0.36);
    await w.clock.tween(90, k => Object.assign(t, toward(from, wall, k)));
    solidHit(w, e.against, dir, 0.6);
    const left = tally.now(t.side);
    if (left > 0) tally.lose(t.side, t, left - e.slam, e.slam, { dir, by: w.get(e.key) });      // nothing left to lose if the hit already broke it
    w.clock.freeze(70); t.flash = 1;
    await w.clock.tween(180, k => Object.assign(t, toward(wall, from, k)));
  }
}

// leaves or chips come off a thing on the map, in its own colors
const sheds = (w, p, n, power, at = p) => { const { bits: colors, high } = p.look; if (p.kind === 'tree') w.fx.leaves(at.x, at.y + 10, { n, power, z: high, colors }); else w.fx.chips(at.x, at.y + 10, { n, power, z: 34, colors }); };
function solidHit(w, hex, dir, power) {
  const p = w.props.at(hex);
  p.jolt = power * 1.4; p.dir = dir;
  if (p.kind === 'tree') { w.play('crack', p, { power }); sheds(w, p, 10 + Math.round(14 * power), 0.7); }
  else { w.play('boom', p, { power }); sheds(w, p, 8 + Math.round(12 * power), 0.8); }
  w.camera.shake(0.3 + 0.45 * power);
}

// It is the whole side that breaks, not whoever was hit: all of them reel together, in view, and the sign is on that side's bar.
// When it is theirs, everything holds still while the sound climbs, and they reel as it bursts. When it is yours, it falls on you at once.
// It takes the same at every speed, because the sound and the sign do.
const PEAK = 460;
async function breaks(w, tally, who, e) {
  const { side } = who;
  await w.clock.wait(140);
  w.camera.relax();
  tally.burst(side, who, e);
  w.sound.hush(side ? 2400 : 1900); w.play(side ? 'break' : 'broken', null, { power: 1 });
  if (side) { w.clock.freeze(PEAK); await w.clock.wait(1); }
  w.clock.slow(0.38, 900); w.camera.shake(0.5);
  for (const a of w.side(side)) { a.flash = 1; w.perform(a, 'stagger', { wait: false }); const f = a.foot(); w.fx.ring(f.x, f.y, { size: 96, color: side ? '#3fbf5a' : '#dd3516', life: 700, width: 9 }); }
  await w.clock.wait(1050 * w.clock.speed);
  if (side && e.breaks[1] < TUNE.breaks[1]) await enraged(w, e);
  if (e.shows) await lesson(w, e.shows);
}
// A herd that breaks and isn't done hits harder from now on. They rear up, and their plates say how much.
async function enraged(w, e) {
  if (!e.might?.[1]) return;
  for (const a of w.side(1)) { w.power(a, e.might[1]); w.perform(a, 'provoked', { wait: false }); }
  await w.clock.wait(620);
}
// Being broken teaches the player what one of them is, or how it differs. It is as certain as if the ship had looked, so it wears the ship's colors.
async function lesson(w, { key, kind, shift }) {
  const t = w.get(key), f = t.foot();
  learn(w, t, kind, shift);
  w.play('eureka', t); w.fx.ring(f.x, f.y, { size: 84, color: '#74f1ff', width: 9, life: 620 });
  await w.clock.wait(760);
}
// The moment something about a wild one becomes certain: what it is, or with a shift, how much more or less it does than its kind always does.
// That is true for all of its kind, so it goes on every one that is certain.
function learn(w, t, kind, shift) {
  t.flash = 1;
  if (shift === undefined) { t.reveal(text.SHORT[kind]); w.say(t, text.SHORT[kind], 'sure'); }
  const same = w.side(1).filter(a => a.sure && a.kind === kind), n = shift ?? same.find(a => a.shift !== null)?.shift ?? null;
  for (const a of same) a.shift = n;
  if (shift !== undefined) { const f = t.foot(); w.fx.differs(f.x, f.y, shift, gives(kind), { z: t.rig.tall + 30 + t.z }); }
}

// --- getting out of the way ---
// down one burrow and out of another
async function tunnel(w, t, to) {
  t.held = true;
  w.perform(t, 'slip', { wait: false });
  w.fx.dirt(t.foot().x, t.foot().y, { n: 9, power: 0.6, z: 4 }); w.play('dig', t, { power: 0.7 });
  await w.clock.tween(130, k => { t.sink = k; });
  w.put(t, to);
  const hole = w.props.at(to); hole.stir = 420; w.play('rustle', hole, { power: 0.7 });   // it stirs before anything comes out
  await w.clock.wait(260);
  w.fx.dirt(hole.x, hole.y + 14, { n: 10, power: 0.8, z: 4 }); w.play('dig', hole, { power: 0.6 });
  w.perform(t, 'pop', { wait: false });
  await w.clock.tween(150, k => { t.sink = 1 - k; });
  t.held = false;
}
// low: its word goes under it, because it was hurt too and the dial is above
async function dodge(w, x, low = false) {
  const t = w.get(x.key), from = { x: t.x, y: t.y }, to = w.spot(x.to);
  w.play('whoosh', t, { power: 0.7 });
  if (x.burrow) await tunnel(w, t, x.to);
  else {
    w.perform(t, 'slip', { wait: false });
    w.fx.dust(t.foot().x, t.foot().y, { n: 5, power: 0.6 });
    await w.clock.tween(190, k => { const v = 1 - (1 - k) ** 3; t.x = mix(from.x, to.x, v); t.y = mix(from.y, to.y, v); });
    w.put(t, x.to);
  }
  w.say(t, text.SAY.dodged, undefined, low ? -56 : undefined);
}

// One in the air leaves room for whoever ends up right below it
async function giveWay(w, { key, to }) {
  const t = w.get(key); w.play('flap', t, { power: 0.5 });
  await w.travel(t, [w.spot(to)], 420, { gait: 'walk', by: 'both' }); w.put(t, to);
}

// --- attacks ---
async function charge(w, e, hud, tally) {
  const a = w.get(e.key), t = e.target && w.get(e.target), { by } = bodyOf(a.kind, w.settings.get('body')).shown;
  const aim = e.path[0] ?? e.into ?? (t ? t.hex : e.slips[0]?.from);
  a.state = null;
  if (aim !== undefined) a.turnTo(w.spot(aim).x);
  const dir = a.face;
  w.camera.look(a.x, a.y);
  w.say(a, text.SAY.charge);
  if (t) plant(w, t, e);
  await w.perform(a, 'windup');

  // straight through every beast that slipped aside
  const hexes = e.path, going = (e.aside ?? []).map(x => giveWay(w, x));
  const leg = (points, n, how) => w.travel(a, points, pace(w, a, 'charge', Math.max(n, 0.6)), { gait: 'charge', by: how });
  let done = 0;
  for (const x of e.slips) {
    if (x.i > done) { await leg(hexes.slice(done, x.i).map(w.spot), x.i - done, done ? 'line' : by); done = x.i; }
    going.push(dodge(w, x));
    await w.clock.wait(75);
  }
  const rest = hexes.slice(done).map(w.spot), end = hexes.length ? w.spot(hexes.at(-1)) : w.spot(a.hex);
  const how = done || !rest.length ? 'line' : by;

  if (e.end === 'hit' || e.end === 'clash') {        // a clash is the same, against one of its own
    const near = toward(end, t, 0.42);
    await leg([...rest, near], rest.length + 0.42, how);
    w.perform(a, 'strike', { wait: false });
    await impact(w, hud, tally, a, t, e, { dir });
    if (e.end === 'clash') w.say(t, text.SAY.clash, 'hurt', -56);
    const back = w.clock.tween(230, k => Object.assign(a, toward(near, end, k)));
    await Promise.all([back, shoved(w, tally, t, e, dir)]);
    w.put(a, hexes.at(-1) ?? a.hex);
    if (e.broke) await breaks(w, tally, t, e);
    await w.clock.wait(320);
  } else if (e.end === 'crash') {
    const near = toward(end, w.spot(e.into), 0.4);
    await leg([...rest, near], rest.length + 0.4, how);
    solidHit(w, e.into, dir, 1);
    a.flash = 1; w.perform(a, 'hurt', { wait: false }); w.clock.freeze(130);
    tally.lose(a.side, a, tally.now(a.side) - e.self, e.self, { dir: -dir }); hud.tell();
    if (KINDS[a.kind].steady) a.worked = e.worked; else a.state = 'dazed';
    await w.clock.tween(260, k => { Object.assign(a, toward(near, end, 1 - (1 - k) ** 2)); a.z = hump(k) * 12; });
    a.z = 0; w.put(a, hexes.at(-1) ?? a.hex);
    if (e.broke) await breaks(w, tally, a, e);
    await w.clock.wait(380);
  } else {
    if (rest.length) await leg(rest, rest.length, how);
    hud.tell();
    w.put(a, hexes.at(-1) ?? a.hex);
    await w.perform(a, 'miss');
  }
  await Promise.all(going);
  w.camera.relax();
}

async function dive(w, e, hud, tally) {
  const a = w.get(e.key), t = w.get(e.target), slip = e.slips?.[0], land = w.spot(e.path[0]);
  a.missing = missing(w, e);
  a.turnTo(t.x); a.held = true;
  a.state = a.load = null;      // one that was taunted down lets go of whatever it carried
  w.camera.look(t.x, t.y);
  w.say(a, text.SAY.dive);
  a.start({ ms: 1, marks: [] });
  plant(w, t, e);
  await w.perform(a, 'windup');
  if (e.sum) await w.sum?.play(w, a, t, e.sum, e.whole ?? e.plain ?? e.dmg);      // where its number comes from. Slipping it leaves only part of that
  const top = a.z, start = { x: a.x + a.ox, y: a.y + a.oy };
  a.ox = a.oy = 0; Object.assign(a, start); a.px = a.x; a.py = a.y;
  w.play('swoop', a, { power: 0.8 });
  let going;
  const close = toward(start, t, 0.86), caught = !slip || e.dmg || (e.immune && !e.end), late = caught ? 0.8 : 0.55;      // whoever slips it leaves so late that part of it lands
  a.air = false;                                     // from here it comes down, and can be reached
  await w.travel(a, [close], 250, { gait: 'charge', by: 'in', rise: k => { if (slip && k > late) going ??= dodge(w, slip, caught); return mix(top, 14, k * k); } });
  w.sum?.end();
  if (caught) { w.perform(a, 'strike', { wait: false }); await impact(w, hud, tally, a, t, e); }
  if (slip) await (going ??= dodge(w, slip, caught));
  const at = { x: a.x, y: a.y, z: a.z };
  if (slip) w.perform(a, 'miss', { wait: false });
  await w.clock.tween(300, k => { Object.assign(a, toward(at, land, 1 - (1 - k) ** 2)); a.z = at.z * (1 - k) + hump(k) * 16; });
  w.put(a, e.path[0]); a.z = 0; a.held = false; if (e.end === 'crash') a.state = 'dazed'; else if (!slip) a.state = 'shaken';      // it has done its part, and now it keeps small
  w.fx.dust(a.foot().x, a.foot().y, { n: 5, power: 0.4 });
  if (e.self !== undefined) await crashes(w, hud, tally, a, e);
  if (e.broke) await breaks(w, tally, e.self !== undefined ? a : t, e);
  await w.clock.wait(280);
  w.camera.relax();
}

// Taunted down, it skidded into a tree, the boulder or one of its own.
async function crashes(w, hud, tally, a, e) {
  const from = { x: a.x, y: a.y }, into = e.end === 'crash' ? w.spot(e.into) : w.get(e.ally), wall = toward(from, into, 0.4), dir = into.x < a.x ? -1 : 1;
  a.turnTo(into.x);
  await w.clock.tween(110, k => Object.assign(a, toward(from, wall, k * k)));
  if (e.end === 'crash') solidHit(w, e.into, dir, 0.9); else { const o = w.get(e.ally); w.play('thud', o, { power: 0.7 }); w.perform(o, 'hurt', { wait: false }); }
  a.flash = 1; w.perform(a, 'hurt', { wait: false }); w.camera.shake(0.35); w.clock.freeze(70);
  if (e.self) tally.lose(a.side, a, tally.now(a.side) - e.self, e.self, { dir, by: a }); else w.say(a, text.SAY.safe);
  hud.tell();
  await w.clock.tween(190, k => Object.assign(a, toward(wall, from, k)));
}

// Slings what it carries from the air. It takes a moment to come down, so there is time to see it and to step aside.
async function drop(w, e, hud, tally) {
  const a = w.get(e.key), t = w.get(e.target), slip = e.slips?.[0], what = a.load || 'stone', clip = bodyOf(a.kind, w.settings.get('body')).shown.clips.toss, to = { ...t.foot(), z: slip ? 4 : 34 };
  a.turnTo(t.x); a.held = true;
  w.camera.look((a.x + t.x) / 2, (a.y + t.y) / 2, 1.05);
  w.say(a, text.SAY.drop); plant(w, t, e);
  const thrown = w.perform(a, 'toss');
  await w.clock.wait(clip.ms * clip.hit);
  a.load = null;
  const ms = 300 + Math.hypot(t.x - a.x, t.y - a.y) * 0.5;
  w.fx.fling(what, { ...a.foot(), z: a.z }, to, ms); w.play('fall', a, { power: 0.8 });
  let going;
  if (slip) { await w.clock.wait(ms * 0.5); going = dodge(w, slip); await w.clock.wait(ms * 0.5); } else await w.clock.wait(ms);
  burst(w, what, to, slip ? 0.5 : 0.8);
  if (slip) { w.fx.dust(to.x, to.y, { n: 6, power: 0.5 }); w.camera.shake(0.15); await going; } else await impact(w, hud, tally, a, t, e, { dir: t.x > a.x ? 1 : -1 });
  await thrown;
  a.held = false;
  if (e.broke) await breaks(w, tally, t, e);
  await w.clock.wait(260);
  w.camera.relax();
}
// a stone or a branch coming apart
function burst(w, what, at, power) {
  const { bits: colors, wood } = LOADS[what];
  if (wood) { w.play('crack', at, { power }); w.fx.leaves(at.x, at.y, { n: 10, power: 0.7, z: at.z + 8, colors }); } else { w.play('boom', at, { power: power * 0.6 }); w.fx.chips(at.x, at.y, { n: 9, power: 0.8, z: at.z, colors }); }
}

// In place, and heavy: it closes in, and hits at the moment its movement says so.
async function strike(w, e, hud, tally) {
  const a = w.get(e.key), t = w.get(e.target), clip = bodyOf(a.kind, w.settings.get('body')).shown.clips.smash, home = { x: a.x, y: a.y }, near = toward(home, t, 0.4);
  a.state = null; a.spends = true; a.turnTo(t.x);
  w.camera.look(t.x, t.y, 1.05);
  w.say(a, text.SAY.strike); plant(w, t, e);
  w.perform(a, 'smash', { wait: false });
  await w.clock.tween(clip.ms * clip.hit, k => Object.assign(a, toward(home, near, k * k)));
  await (e.guard === 'held' ? stopped(w, hud, a, t, e) : impact(w, hud, tally, a, t, e));
  a.worked = e.worked ?? 0; a.spends = false;
  await w.clock.tween(300, k => Object.assign(a, toward(near, home, k)));
  w.put(a, a.hex);
  if (e.broke) await breaks(w, tally, t, e);
  await w.clock.wait(280);
  w.camera.relax();
}

// In place, and quick. They come in twos: `more` is the first, and `again` the second. With `out`, it comes out of another burrow first.
// With `path`, it dashes up to its target.
async function nip(w, e, hud, tally) {
  const a = w.get(e.key), t = w.get(e.target);
  a.state = null; a.spends = true;
  if (!e.again) await close(w, a, t, e);
  const home = { x: a.x, y: a.y }, near = toward(home, t, 0.52);
  w.perform(a, 'strike', { wait: false });
  await w.clock.tween(85, k => { Object.assign(a, toward(home, near, k)); a.z = hump(k) * 10; });
  w.play('nip', a, { power: 0.8 });
  await (e.guard === 'held' ? stopped(w, hud, a, t, e) : impact(w, hud, tally, a, t, e, { part: 0.5 }));
  await w.clock.tween(120, k => { Object.assign(a, toward(near, home, k)); a.z = hump(k) * 8; });
  a.z = 0;
  if (e.broke) await breaks(w, tally, t, e);
  if (e.more) return;
  a.worked = 0; a.spends = false;
  await w.clock.wait(150);
  w.camera.relax();
}
// up to whoever it is about to bite
async function close(w, a, t, e) {
  w.camera.look(t.x, t.y, 1.05);
  if (e.out !== undefined) await tunnel(w, a, e.out);
  a.turnTo(t.x); plant(w, t, e);
  await w.perform(a, 'windup');
  if (e.path?.length) {
    w.play('whoosh', a, { power: 0.5 }); w.fx.dust(a.foot().x, a.foot().y, { n: 5, power: 0.6, dir: a.face });
    await w.travel(a, e.path.map(w.spot), pace(w, a, 'charge', e.path.length), { gait: 'charge', by: 'in' });
    w.put(a, e.path.at(-1));
  }
}

// Right after someone else's hit: darts in low, takes a piece, and is back where it was.
async function peck(w, e, hud, tally) {
  const a = w.get(e.key), t = w.get(e.target), top = a.z, start = { x: a.x + a.ox, y: a.y + a.oy }, far = Math.hypot(t.x - start.x, t.y - start.y);
  a.state = null; a.held = true;
  a.ox = a.oy = 0; Object.assign(a, start); a.px = a.x; a.py = a.y;
  a.turnTo(t.x);
  w.play('hiss', a, { power: 0.6 }); w.say(a, text.SAY.peck);
  const near = toward(start, t, clamp(1 - 46 / far, 0.1));
  await w.travel(a, [near], 130 + far * 0.45, { gait: 'charge', by: 'in', rise: k => mix(top, 9, k * k) });
  a.turnTo(t.x);
  w.perform(a, 'strike', { wait: false }); w.play('nip', a, { power: 0.8 });
  await (e.guard === 'held' ? stopped(w, hud, a, t, e) : impact(w, hud, tally, a, t, e, { part: 0.6 }));
  await w.clock.wait(70);
  const home = w.spot(a.hex);
  w.play('flap', a, { power: 0.6 });
  await w.clock.tween(150 + far * 0.5, k => { Object.assign(a, toward(near, home, 1 - (1 - k) ** 2)); a.z = mix(9, top, k) + hump(k) * 14; });
  w.put(a, a.hex); a.held = false;
  if (e.broke) await breaks(w, tally, t, e);
}

// Hurt by somebody right beside it, it turns its back on them and kicks, as it does with a bramble in the race. Quick, and it is where it was.
async function counter(w, e, hud, tally) {
  const a = w.get(e.key), t = w.get(e.target), home = { x: a.x, y: a.y }, near = toward(home, t, 0.36), { kick } = bodyOf(a.kind, w.settings.get('body')).shown.clips, lands = kick.ms * kick.hit;
  a.turnTo(2 * a.x - t.x); w.say(a, text.SAY.counter); plant(w, t, e);
  await w.clock.wait(110);
  w.perform(a, 'kick', { wait: false });
  await w.clock.tween(lands, k => Object.assign(a, toward(home, near, k * k)));
  await (e.guard === 'held' ? stopped(w, hud, a, t, e) : impact(w, hud, tally, a, t, e, { dir: -a.face, part: 0.7 }));
  await w.clock.tween(190, k => Object.assign(a, toward(near, home, k)));
  w.put(a, a.hex); a.turnTo(t.x);
  if (e.broke) await breaks(w, tally, t, e);
  await w.clock.wait(140);
}

// --- everything else ---
// Some of the bravery of a protected side comes back.
async function refill(w, e, hud, tally) { tally.quiet(e.side, e.pool[e.side]); await w.clock.wait(90); }
async function horn(w, e, hud) {
  const a = w.get(e.key);
  a.state = null;
  const rock = w.props.at(e.into), tree = rock.kind === 'tree', clip = bodyOf(a.kind, w.settings.get('body')).shown.clips.horn, home = { x: a.x, y: a.y };
  a.turnTo(rock.x);
  hud.tell();
  // leans its horns into it, and chips or leaves fly at every scrape. Each time leaves it hitting harder
  const near = toward(home, rock, 0.24), chip = () => { rock.jolt = 0.5; rock.dir = a.face; if (tree) w.play('crack', rock, { power: 0.3 }); sheds(w, rock, 6, 0.5, tree ? rock : { x: (a.x + rock.x) / 2, y: (a.y + rock.y) / 2 + 4 }); };
  await w.clock.tween(160, k => Object.assign(a, toward(home, near, k)));
  w.perform(a, 'horn', { wait: false });
  const touches = (clip.marks || []).filter(m => m.touch);
  for (const m of touches.length ? touches : [{ at: 0.3 }]) w.clock.wait(m.at * clip.ms).then(chip);
  await w.clock.wait(clip.ms * 0.72);
  w.fury(a, e.worked); a.worked = e.worked;
  await w.clock.wait(clip.ms * 0.28);
  await w.clock.tween(180, k => Object.assign(a, toward(near, home, k)));
  w.put(a, a.hex);
}

async function chatter(w, e) {
  const a = w.get(e.key); a.state = null;
  if (!certain(a)) await yip(w, a); else { w.fury(a, e.worked); a.worked = e.worked; await w.perform(a, 'chatter'); }
  a.worked = e.worked;
}

// Whether the player knows what it is: one of theirs, or a wild one they are certain of.
export const certain = a => !a?.side || a.sure;
// Encouraging its side and getting enraged look and sound the same in a wild one until then: the same word, movement and sound, and nothing else.
// When it does it, and what it does later, are what tells them apart
// The next thing starts while its head still comes down
const CRY = 900;
async function cry(w, a) { w.say(a, text.SAY.bellow); w.perform(a, 'cry', { wait: false }); await w.clock.wait(CRY); }
// And so do mocking somebody and working itself up in a prairie dog. Then somebody charges it, or its bites are harder
async function yip(w, a) { w.say(a, text.SAY.yip, undefined, a.rig.tall + 46); await w.perform(a, 'yip'); }

// the whole round went by and it hurt nobody. From here on its body shows it, whoever it is
async function enrage(w, e) {
  const a = w.get(e.key), f = a.foot(); if (!a.tazed) a.state = null;
  if (certain(a)) { a.raging = true; w.say(a, text.SAY.enrage); w.fx.ring(f.x, f.y, { size: 70, color: '#c81f12', width: 9 }); await w.perform(a, 'enrage'); } else await cry(w, a);
  a.raging = true;
}

const HEARD = 700;      // how far into a bellow the others take heart
async function bellow(w, e, hud, tally) {
  const a = w.get(e.key), friends = e.heard.map(k => w.get(k)), color = '#ffe27a';      // whoever was too far away gets nothing, and shows it
  relax(a); hud.tell();
  if (!certain(a)) { await cry(w, a); return tally.quiet(e.side, Math.max(tally.now(e.side), e.pool[e.side])); }      // the bar never lies, but nothing points at it
  w.say(a, text.SAY.rally);
  w.perform(a, 'bellow', { wait: false });
  if (!e.heal) return w.clock.wait(CRY);      // its side has all the bravery it can have
  await w.clock.wait(HEARD);
  for (const f of friends) w.fx.motes(a.foot(), f, { n: 5, color });        // the others take heart
  await w.clock.wait(380);
  for (const x of [a, ...friends]) { const f = x.foot(); w.fx.ring(f.x, f.y, { color, size: 56 }); }      // itself too
  tally.gain(e.side, friends[0] ?? a, e.pool[e.side]);
  for (const f of friends) if (!f.acts) w.perform(f, 'recover', { wait: false });      // one that is bellowing too goes on with it
  await w.clock.wait(200);
}

// Runs up to where it wants to be, and mocks. Whoever it mocks keeps glaring until it gets to answer.
async function taunt(w, e, hud) {
  const a = w.get(e.key), t = w.get(e.target);
  a.state = null;
  if (e.path.length) { await w.travel(a, e.path.map(w.spot), pace(w, a, 'walk', e.path.length), { by: 'line' }); w.put(a, e.path.at(-1)); }
  if (!certain(a)) return yip(w, a);      // and whoever it mocks doesn't show it either
  a.turnTo(t.x);
  w.camera.look((a.x + t.x) / 2, (a.y + t.y) / 2, 1.05);
  w.say(a, text.SAY.taunt, undefined, a.rig.tall + 46); hud.tell();
  await w.perform(a, 'taunt');
  t.turnTo(a.x);
  if (t.state !== 'dazed') t.state = 'provoked';
  w.say(t, text.SAY.provoked);
  w.perform(t, 'provoked', { wait: false });
  await w.clock.wait(420);
  w.camera.relax();
}

// --- off the ground, and under it ---
async function dig(w, e) { const a = w.get(e.key); a.state = null; await tunnel(w, a, e.out); }
async function rise(w, e) {
  const a = w.get(e.key), from = w.props.at(e.from), tree = from.kind === 'tree';
  a.state = null; a.turnTo(from.x);
  w.perform(a, 'rise', { wait: false });
  await w.clock.wait(230);
  a.load = from.look.load; a.air = true;            // its body language takes it up from here
  from.jolt = 0.7; from.dir = a.face;
  if (tree) w.play('crack', from, { power: 0.35 }); else w.play('scrape', from, { power: 0.7 });
  sheds(w, from, tree ? 7 : 5, 0.5);
  await w.clock.wait(520);
}
async function land(w, e) {
  const a = w.get(e.key), to = w.spot(e.path[0]), from = { x: a.x + a.ox, y: a.y + a.oy }, top = a.z;
  a.state = null; a.held = true; a.ox = a.oy = 0; a.turnTo(to.x);
  w.perform(a, 'settle', { wait: false });
  await w.clock.tween(480, k => { const v = 1 - (1 - k) ** 2; Object.assign(a, toward(from, to, v)); a.z = mix(top, 0, k * k); });
  w.put(a, e.path[0]);
  a.z = 0; a.air = a.held = false; a.load = null;
}

async function dazed(w, e) { const a = w.get(e.key); a.state = 'dazed'; w.say(a, text.SAY.dazed); await w.clock.wait(560); a.state = null; }
async function grounded(w, e) { await w.perform(w.get(e.key), 'grounded'); }
// ready: its brace. Only one the player is certain of shows it, and any other just stands there, or it would give itself away
async function watch(w, e) { const a = w.get(e.key); relax(a); if (e.ready && certain(a) && !a.tazed) { a.state = 'brace'; await w.perform(a, 'brace'); } else await w.perform(a, 'watch'); }


// --- the player in person ---
// The ship flies over to what it is going to work on, with everything else in the dark.
async function approach(w, at) { w.visitor.come(true); w.visitor.over(at); w.play('blip', at); await w.clock.wait(520 * w.clock.speed); }

// The ship's light goes over it from the ground up, twice, and then its name is certain. On one that already was, once is enough: there is
// no bet to wait for, it just shows how it differs.
async function scan(w, e, hud, tally) {
  const t = w.get(e.target), { visitor } = w, wrong = e.right === false, times = e.shift === undefined ? 2 : 1;
  await approach(w, t);
  w.play('scan', t);
  await w.clock.tween(260, k => visitor.shine(t, k, { sweep: 0 }));
  await w.clock.tween(490 * times, k => visitor.shine(t, 1, { sweep: 0.5 - 0.5 * Math.cos(k * 2 * times * Math.PI) }));
  learn(w, t, e.kind, e.shift);      // out of the flash comes its own coat
  visitor.feel(wrong ? -1 : 1); w.play(wrong ? 'puzzled' : 'eureka', t); hud.judge(e);
  const f = t.foot(); w.fx.ring(f.x, f.y, { size: 84, color: wrong ? WRONG : GLOW, width: 9, life: 620 });
  hud.tell();
  if (e.gain) {
    const mine = w.side(0), at = { x: mean(mine, 'x'), y: mean(mine, 'y') + 16 };
    for (const a of mine) w.fx.motes(f, a, { n: 3, color: GLOW });
    tally.gain(0, at, e.pool[0], { delay: 430, size: 1 });
    for (const a of mine) w.perform(a, 'recover', { wait: false });
  }
  // a mistake makes the light stutter before it goes out
  await w.clock.tween(wrong ? 620 : 240, k => visitor.shine(t, (1 - k) * (wrong && Math.floor(k * 9) % 2 ? 0.25 : 1), { wrong }));
  visitor.shine(t, 0);
  await w.clock.wait(wrong ? 1000 : 900);
  hud.judge(); visitor.go();
}

// Nothing is left to use, so nothing goes dark and nobody waits: it only flies over yours and cheers them on.
async function cheer(w, e, hud, tally) {
  const { visitor } = w, mine = w.side(0), at = { x: mean(mine, 'x'), y: mean(mine, 'y') + 16 };
  visitor.come(); visitor.over(at); await w.clock.wait(620);
  visitor.feel(1); w.play('eureka', at, { power: 0.6 }); hud.tell();
  for (const a of mine) w.fx.motes(visitor.foot(), a, { n: 3, color: GLOW });
  tally.gain(0, at, e.pool[0], { delay: 430, size: 1 });
  await Promise.all(mine.map(a => w.perform(a, 'recover')));
  await w.clock.wait(500); visitor.go();
}

// Lightning, and it is out. It stays dazed, with sparks on it, until the round ends.
async function taze(w, e, hud) {
  const t = w.get(e.target), { visitor } = w, f = t.foot();
  await approach(w, t);
  w.play('charged', t);
  await w.clock.tween(420, k => visitor.shine(t, k, { wide: 34 }));
  w.play('taze', t); visitor.spark(1); t.tazed = true; t.state = 'dazed'; t.flash = 1; w.camera.shake(0.45);
  w.perform(t, 'hurt', { wait: false }); hud.tell();
  w.fx.ring(f.x, f.y, { size: 92, color: '#74f1ff', width: 11, life: 640 });
  for (let i = 0; i < 4; i++) { await w.clock.wait(110); t.flash = i % 2 ? 1 : 0; visitor.spark(i % 2 ? 1 : 0.4); }
  visitor.spark(0); visitor.feel(1);
  w.say(t, text.SAY.dazed, 'sure'); t.span -= 1;
  await w.clock.tween(260, k => visitor.shine(t, 1 - k, { wide: 34 }));
  visitor.shine(t, 0);
  await w.clock.wait(560);
  visitor.go();
}

// Takes something off the ground, carries it and puts it down. thing: a beast, or a tree or a boulder
async function carry(w, thing, to, { up, wide, down }) {
  const { visitor } = w, from = { x: thing.x, y: thing.y }, z0 = thing.z, far = Math.hypot(to.x - from.x, to.y - from.y), under = () => ({ x: thing.x, y: thing.y, z: 0 });
  await approach(w, thing);
  await w.clock.tween(300, k => visitor.shine(under(), k, { wide }));
  w.play('lift', thing);
  await w.clock.tween(380, k => { const v = k * k * (3 - 2 * k); thing.z = mix(z0, up, v); visitor.shine(under(), 1, { wide }); });
  await w.clock.tween(260 + far * 1.5, k => { const v = k * k * (3 - 2 * k); Object.assign(thing, toward(from, to, v)); visitor.shine(under(), 1, { wide }); });
  await w.clock.tween(200, k => { thing.z = mix(up, z0, k * k); visitor.shine(under(), 1 - k * 0.6, { wide }); });
  thing.z = z0; down(); visitor.feel(1);
  await w.clock.tween(220, k => visitor.shine(under(), 0.4 * (1 - k), { wide }));
  visitor.shine(thing, 0);
}
async function pull(w, e, hud) {
  const a = w.get(e.target), start = { x: a.x + a.ox, y: a.y + a.oy };
  a.held = true; a.ox = a.oy = 0; Object.assign(a, start); a.px = a.x; a.py = a.y;
  await carry(w, a, w.spot(e.to), { up: a.z + 58, wide: 46, down() {
    w.put(a, e.to); a.held = false; a.span += 1; hud.tell();
    const f = a.foot(); w.play('eureka', a); if (!a.air) w.fx.dust(f.x, f.y, { n: 7, power: 0.6 }); w.fx.ring(f.x, f.y, { size: 84, color: '#74f1ff', width: 9, life: 620 }); w.perform(a, 'arrive', { wait: false });
  } });
  await w.clock.wait(520);
  w.visitor.go();
}
async function haul(w, e, hud) {
  const p = w.props.at(e.from), tree = p.kind === 'tree';
  p.jolt = 0.6; if (tree) sheds(w, p, 8, 0.5); else w.fx.dirt(p.x, p.y + 22, { n: 9, power: 0.6, z: 4 });
  await carry(w, p, w.spot(e.to), { up: 84, wide: 66, down() {
    p.hex = e.to; Object.assign(p, w.spot(e.to)); hud.tell();
    p.jolt = 1.2; w.play(tree ? 'crack' : 'boom', p, { power: 0.7 }); w.camera.shake(tree ? 0.3 : 0.5); w.fx.dust(p.x, p.y + 24, { n: 11, power: 0.9 }); w.fx.ring(p.x, p.y + 20, { size: 104, color: '#74f1ff', width: 9, life: 620 });
    if (tree) sheds(w, p, 10, 0.6);
  } });
  await w.clock.wait(520);
  w.visitor.go();
}

// --- hazards ---
// One that comes apart, in twigs and leaves
const TWIGS = ['#85593a', '#5a3722', '#86a23a', '#5d7a26'];
export function crumble(w, i, { hex, dir = 1 } = {}) {
  const o = w.brambles.at(i), rock = hex === undefined ? null : w.props.at(hex);
  w.brambles.burst(i); w.play('crack', o, { power: 0.45 }); w.play('rustle', o, { power: 0.8 }); w.fx.leaves(o.x, o.y + 12, { n: 22, power: 0.9, z: 36, colors: TWIGS });
  if (rock) { rock.jolt = 0.6; rock.dir = dir; if (rock.kind === 'tree') sheds(w, rock, 5, 0.5); }
}
// It touches the ground on its way, and goes on
function lands(w, i) { const o = w.brambles.at(i); if (o && !o.gone && o.shown > 0.5) w.fx.dust(o.x, o.y + 16, { n: 2, power: 0.3, dir: -Math.sign(o.go.x) }); }
// Up and over it, and down again in the same place
async function leap(w, t) {
  const top = t.z; t.held = true; w.play('whoosh', t, { power: 0.6 }); w.fx.dust(t.foot().x, t.foot().y, { n: 4, power: 0.5 });
  await w.clock.tween(LEAP, k => { t.z = top + hump(k) * 104; });
  t.z = top; t.held = false; w.fx.dust(t.foot().x, t.foot().y, { n: 4, power: 0.4 });
}
const LAP = 200, LEAP = 460, GUST = 260;      // how long it takes from one place to the next, how long a leap over it does, and how long before it the wind comes
// A bramble crosses the map, and meets whoever is in its way. Without a way it is on the ground, and somebody has stepped on it
async function roll(w, e, hud, tally) {
  const { brambles } = w, met = n => e.hits.filter(h => h.after === n), going = [], last = e.way.length;
  // the wind gets there first, and takes it along
  if (last) { const o = brambles.at(e.bramble); w.play('gust', o); w.wind.gust(o); await w.clock.wait(GUST); w.play('rustle', o, { power: 0.6 }); }
  // whoever leaps starts before it gets there, and is as high as it goes when it does
  for (const h of e.hits) if (h.leaps) going.push(w.clock.wait(Math.max(1, h.after * LAP - LEAP / 2)).then(() => { const t = w.get(h.target); if (!t.held) { w.say(t, text.SAY.dodged); return leap(w, t); } }));
  // and so does a scavenger that it would roll right through: it is on its feet, and it is never hurt by one
  for (const [i, p] of e.way.entries()) for (const t of w.actors.values()) if (t.hex === p && KINDS[t.kind].hovers) going.push(w.clock.wait(Math.max(1, (i + 1) * LAP - LEAP / 2)).then(() => { if (!t.held) { w.say(t, text.SAY.dodged); return leap(w, t); } }));
  for (let n = 0; n <= last; n++) {
    if (n) {
      const crash = e.end === 'crash' && n === last;      // it only gets as far as the edge of what breaks it
      await brambles.step(w.clock, e.bramble, n - (crash ? 1.45 : 1), crash ? LAP * 0.55 : LAP); if (!crash) lands(w, e.bramble);
    }
    for (const h of met(n)) if (!h.leaps) await prick(w, hud, tally, e, h);
  }
  if (e.end === 'out') await brambles.step(w.clock, e.bramble, last, LAP, { out: true });
  if (e.end === 'crash') crumble(w, e.bramble, { hex: e.into });
  if (e.end === 'root' && last) { const o = brambles.at(e.bramble); brambles.root(e.bramble); w.play('dig', o, { power: 0.8 }); w.fx.dirt(o.x, o.y + 14, { n: 12, power: 0.7, z: 4 }); w.fx.ring(o.x, o.y + 14, { size: 74, color: '#5a3722', width: 8 }); }
  await Promise.all(going);
  if (e.hits.length) await w.clock.wait(e.hits.every(h => h.leaps) ? 60 : 240);
}
// A herd that is nobody's runs across the map, over whoever is in its way. Whoever gets into a burrow does it just before
async function overrun(w, e, hud, tally) {
  const { herd, clock } = w, speed = BEAT / stampede.STAMPEDE.pace, going = [];
  w.camera.relax(); if (!herd.lane) await gather(w, herd, e.lane, [0, 1, 2].map(() => e.start));
  const when = hex => (herd.along(hex) - e.start) * speed, last = Math.max(...e.moves.map(m => m.to - e.start)) * speed;
  herd.going = [true, true, true]; for (let t = 0; t < last; t += BEAT) going.push(clock.wait(Math.max(1, t)).then(() => { w.play('rumble', null, { power: 0.8 }); w.camera.shake(0.2); }));
  going.push(...e.moves.map(async (m, k) => { await clock.tween(Math.max(1, (m.to - e.start) * speed), q => { herd.at[k] = mix(e.start, m.to, q); }); if (m.into !== undefined) { herd.going[k] = false; bump(w, herd, k, m.into); } }));
  going.push(...e.hits.map(async h => {
    const t = w.get(h.target); await clock.wait(Math.max(1, when(h.from) - (h.burrow ? 200 : 0)));
    if (h.burrow) { w.say(t, text.SAY.dodged); return tunnel(w, t, h.to); }
    if (h.immune) { w.play('block', t, { power: 0.5 }); w.shells.hit(t); return w.say(t, text.SAY.safe); }
    await trample(w, t, h.to, () => { tally.lose(t.side, t, tally.now(t.side) - h.dmg, h.dmg, { dir: herd.lead(1).face }); if (h.guard) shaken(w, t, h); });
  }));
  await Promise.all(going); hud.tell(); await pass(w, herd);
  // it can be too much for both sides at once, and only yours learns something from it
  for (const h of e.hits) if (h.broke) { const t = w.get(h.target); await breaks(w, tally, t, { ...e, shows: t.side ? undefined : e.shows }); }
}
async function prick(w, hud, tally, e, h) {
  const t = w.get(h.target), o = w.brambles.at(e.bramble), f = t.foot();
  if (h.guard) {
    if (t.state !== 'dazed') { t.turnTo(o.x); t.state = 'brace'; w.perform(t, 'brace', { wait: false }); }
    w.play('block', t, { power: 0.8 }); w.fx.ring(f.x, f.y, { size: 58, color: '#fff3d6', width: 8 }); w.camera.shake(0.15); w.say(t, text.SAY.blocked); if (h.spent) worn(w, t);
    return crumble(w, e.bramble);
  }
  if (h.immune) { w.play('block', t, { power: 0.5 }); w.shells.hit(t); w.say(t, text.SAY.safe); return; }
  w.play('rustle', o, { power: 1 }); w.play('thud', t, { power: 0.35 }); t.flash = 1; w.perform(t, 'hurt', { wait: false });
  w.fx.leaves(o.x, o.y + 10, { n: 9, power: 0.7, z: 34, colors: TWIGS }); w.fx.ring(f.x, f.y, { size: 58 }); w.camera.shake(0.25); w.clock.freeze(60);
  tally.lose(t.side, t, tally.now(t.side) - h.dmg, h.dmg, { dir: 1 });
  hud.tell();
  if (h.broke) await breaks(w, tally, t, e);
}

// The turn of the training's dummy, which does nothing with it. Tazed, it only spins and sparks
const TURNS = { spin: 1, fizz: 2 };
async function idle(w, { key, how }) {
  const a = w.get(key), f = a.foot(), turns = TURNS[how];
  if (!turns) return w.perform(a, how);
  if (how === 'fizz') { w.play('charged', a, { power: 0.35 }); w.fx.ring(f.x, f.y, { size: 62, color: GLOW, width: 7, life: 420 }); } else w.play('whoosh', a, { power: 0.3 });
  await w.clock.tween(how === 'fizz' ? 760 : 640, k => { a.pose.spin = ease.both(k) * turns * TAU; });
  a.pose.spin = 0;
}

export const CUES = { refill,
  walk: stroll, run: stroll, back: stroll, fly,
  wait: async () => {}, watch,
  charge, dive, drop, strike, nip, peck, counter,
  rise, land, tunnel: dig,
  taunt, horn, chatter, enrage, bellow, dazed, grounded,
  scan, taze, pull, haul, cheer, roll, overrun,
  idle,
};
