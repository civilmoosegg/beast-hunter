// One cue per event type. The event fields are listed in docs/cues.md.
// A cue says what happens and when. How a beast looks doing it lives in body/, how it sounds in audio/sounds.js.
import { clamp, hump, mix } from '../core/math.js';
import { bodyOf } from '../body/index.js';
import { TUNE, KINDS } from '../rules/index.js';

export const QUIET = new Set(['walk', 'run', 'back', 'fly', 'wait', 'ready', 'watch', 'brace']);

const pace = (w, a, gait, n) => bodyOf(a.kind, w.settings.get('body')).shown.pace[gait](n);
const toward = (a, b, k) => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) });
const mean = (list, k) => list.reduce((n, a) => n + a[k], 0) / list.length;
const heavy = dmg => clamp(dmg / 11, 0.25, 1);

async function stroll(w, e) {
  const a = w.get(e.key);
  a.state = null;
  await w.travel(a, e.path.map(w.spot), pace(w, a, 'walk', e.path.length), { by: e.path.length > 2 ? 'in' : 'both' });
  w.put(a, e.path.at(-1));
  await w.perform(a, 'glance');
}

async function fly(w, e) {
  const a = w.get(e.key);
  a.air = true;
  a.missing = 1 - e.pool[1 - e.side] / TUNE.max;     // the weaker its target, the lower it circles
  await stroll(w, e);
}

// --- hits ---
// n: how much of the damage this blow carries. Two bites share it, and a wall takes its part later.
async function impact(w, hud, tally, a, t, e, { dir = a.face, part = 1, last = true, n = e.dmg } = {}) {
  const power = heavy(e.dmg) * part, f = t.foot();
  w.play('thud', t, { power });
  t.flash = 1;
  w.perform(t, 'hurt', { wait: false });
  w.fx.ring(f.x, f.y, { size: 46 + 40 * power });
  w.fx.dust(f.x, f.y, { n: 4 + Math.round(8 * power), power: 0.4 + power * 0.6, dir: -dir });
  w.camera.shake(0.16 + 0.5 * power);
  w.clock.freeze(45 + 95 * power);
  const left = tally.now(t.side) - n;
  tally.lose(t.side, t, last || left > 0 ? left : 1, n, { dir });
  if (!last) return;
  hud.tell();
  if (e.gain) { w.fx.motes(t.foot(), a, { n: 2 + e.gain * 3 }); w.play('brave', a, { power: 0.5 }); tally.gain(a.side, a, e.pool[a.side], { delay: 430, dir: -dir }); }
}

async function shoved(w, tally, t, e, dir) {
  if (e.push !== undefined) {
    const from = { x: t.x, y: t.y }, to = w.spot(e.push), lift = t.air ? 0 : 20;
    await w.clock.tween(210, k => { const v = 1 - (1 - k) ** 2; t.x = mix(from.x, to.x, v); t.y = mix(from.y, to.y, v); t.z = hump(k) * lift; });
    w.put(t, e.push); t.z = 0;
    w.fx.dust(t.foot().x, t.foot().y, { n: 4, power: 0.5, dir: -dir }); w.play('hoof', t, { power: 0.7 });
  } else if (e.slam) {
    const from = { x: t.x, y: t.y }, wall = toward(t, w.spot(e.against), 0.36);
    await w.clock.tween(90, k => Object.assign(t, toward(from, wall, k)));
    solidHit(w, e.against, dir, 0.6);
    const left = tally.now(t.side);
    if (left > 0) tally.lose(t.side, t, left - e.slam, e.slam, { dir });      // nothing left to lose if the hit already broke it
    w.clock.freeze(70); t.flash = 1;
    await w.clock.tween(180, k => Object.assign(t, toward(wall, from, k)));
  }
}

function solidHit(w, hex, dir, power) {
  const p = w.props.at(hex);
  p.jolt = power * 1.4; p.dir = dir;
  if (p.kind === 'tree') { w.play('crack', p, { power }); w.fx.leaves(p.x, p.y + 10, { n: 10 + Math.round(14 * power), power: 0.7, z: 74 }); }
  else { w.play('boom', p, { power }); w.fx.chips(p.x, p.y + 10, { n: 8 + Math.round(12 * power), power: 0.8, z: 44 }); }
  w.camera.shake(0.3 + 0.45 * power);
}

async function breaks(w, tally, who, e) {
  const { side } = who;
  await w.clock.wait(140);
  tally.burst(side, who, e);
  w.sound.hush(1900); w.play('break', null, { power: 1 });
  w.clock.slow(0.38, 900); w.camera.shake(0.5);
  for (const a of w.side(side)) { w.perform(a, 'stagger', { wait: false }); const f = a.foot(); w.fx.ring(f.x, f.y, { size: 96, color: '#dd3516', life: 700, width: 9 }); }
  w.say(who, 'Broken!', 'hurt', -56);
  await w.clock.wait(1050);
}

// --- getting out of the way ---
async function dodge(w, x) {
  const t = w.get(x.key), from = { x: t.x, y: t.y }, to = w.spot(x.to);
  w.play('whoosh', t, { power: 0.7 });
  if (x.burrow) {
    t.held = true;
    w.perform(t, 'slip', { wait: false });
    w.fx.dirt(t.foot().x, t.foot().y, { n: 9, power: 0.6, z: 4 }); w.play('dig', t, { power: 0.7 });
    await w.clock.tween(130, k => { t.sink = k; });
    w.put(t, x.to);
    const hole = w.props.at(x.to); hole.stir = 420; w.play('rustle', hole, { power: 0.7 });   // it stirs before anything comes out
    await w.clock.wait(260);
    w.fx.dirt(hole.x, hole.y + 14, { n: 10, power: 0.8, z: 4 }); w.play('dig', hole, { power: 0.6 });
    w.perform(t, 'pop', { wait: false });
    await w.clock.tween(150, k => { t.sink = 1 - k; });
    t.held = false;
  } else {
    w.perform(t, 'slip', { wait: false });
    w.fx.dust(t.foot().x, t.foot().y, { n: 5, power: 0.6 });
    await w.clock.tween(190, k => { const v = 1 - (1 - k) ** 3; t.x = mix(from.x, to.x, v); t.y = mix(from.y, to.y, v); });
    w.put(t, x.to);
  }
  w.say(t, 'Dodged');
}

// --- attacks ---
async function charge(w, e, hud, tally) {
  const a = w.get(e.key), t = e.target && w.get(e.target), { by } = bodyOf(a.kind, w.settings.get('body')).shown;
  const aim = e.path[0] ?? e.into ?? (t ? t.hex : e.slips[0]?.from);
  a.state = null;
  if (aim !== undefined) a.turnTo(w.spot(aim).x);
  const dir = a.face;
  w.camera.look(a.x, a.y);
  w.say(a, e.kick ? 'Kick!' : 'Charge!');
  await w.perform(a, 'windup');

  // straight through every beast that slipped aside
  const hexes = e.path, going = [];
  const leg = (points, n, how) => w.travel(a, points, pace(w, a, 'charge', Math.max(n, 0.6)), { gait: 'charge', by: how });
  let done = 0;
  for (const x of e.slips) {
    if (x.i > done) { await leg(hexes.slice(done, x.i).map(w.spot), x.i - done, done ? 'line' : by); done = x.i; }
    going.push(dodge(w, x));
    await w.clock.wait(75);
  }
  const rest = hexes.slice(done).map(w.spot), end = hexes.length ? w.spot(hexes.at(-1)) : w.spot(a.hex);
  const how = done || !rest.length ? 'line' : by;

  if (e.end === 'hit') {
    const near = toward(end, t, 0.42);
    await leg([...rest, near], rest.length + 0.42, how);
    if (e.kick) { a.face = -dir; a.flip = -dir; w.perform(a, 'kick', { wait: false }); await w.clock.wait(110); } else w.perform(a, 'strike', { wait: false });
    await impact(w, hud, tally, a, t, e, { dir });
    const back = w.clock.tween(230, k => Object.assign(a, toward(near, end, k)));
    await Promise.all([back, shoved(w, tally, t, e, dir)]);
    if (e.kick) a.face = dir;
    w.put(a, hexes.at(-1) ?? a.hex);
    if (e.broke) await breaks(w, tally, t, e);
    await w.clock.wait(320);
  } else if (e.end === 'crash') {
    const near = toward(end, w.spot(e.into), 0.4);
    await leg([...rest, near], rest.length + 0.4, how);
    solidHit(w, e.into, dir, 1);
    a.flash = 1; w.perform(a, 'hurt', { wait: false }); w.clock.freeze(130);
    tally.lose(a.side, a, tally.now(a.side) - e.self, e.self, { dir: -dir }); hud.tell();
    a.state = 'dazed';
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
  a.missing = 1 - e.pool[1 - e.side] / TUNE.max;
  a.turnTo(t.x); a.held = true;
  w.camera.look(t.x, t.y);
  w.say(a, 'Dive!');
  a.start({ ms: 1, marks: [] });
  await w.perform(a, 'windup');
  const top = a.z, start = { x: a.x + a.ox, y: a.y + a.oy };
  a.ox = a.oy = 0; Object.assign(a, start); a.px = a.x; a.py = a.y;
  w.play('swoop', a, { power: 0.8 });
  let going;
  const close = toward(start, t, 0.86);
  a.air = false;                                     // from here it comes down, and can be reached
  await w.travel(a, [close], 250, { gait: 'charge', by: 'in', rise: k => { if (slip && k > 0.55) going ??= dodge(w, slip); return mix(top, 14, k * k); } });
  if (slip) await (going ??= dodge(w, slip));
  else { w.perform(a, 'strike', { wait: false }); await impact(w, hud, tally, a, t, e); }
  const at = { x: a.x, y: a.y, z: a.z };
  if (slip) w.perform(a, 'miss', { wait: false });
  await w.clock.tween(300, k => { Object.assign(a, toward(at, land, 1 - (1 - k) ** 2)); a.z = at.z * (1 - k) + hump(k) * 16; });
  w.put(a, e.path[0]); a.z = 0; a.held = false;
  w.fx.dust(a.foot().x, a.foot().y, { n: 5, power: 0.4 });
  if (e.broke) await breaks(w, tally, t, e);
  await w.clock.wait(280);
  w.camera.relax();
}

async function nip(w, e, hud, tally) {
  const a = w.get(e.key), t = w.get(e.target), slip = e.slips?.[0], home = { x: a.x, y: a.y };
  a.turnTo(t.x);
  w.camera.look(t.x, t.y, 1.05);
  await w.perform(a, 'windup');
  for (const bite of slip ? [1] : [1, 2]) {
    const near = toward(home, t, 0.52);
    w.perform(a, 'strike', { wait: false });
    await w.clock.tween(85, k => { Object.assign(a, toward(home, near, k)); a.z = hump(k) * 10; });
    if (slip) { await dodge(w, slip); }
    else { w.play('nip', a, { power: 0.8 }); const half = Math.floor(e.dmg / 2); await impact(w, hud, tally, a, t, e, { part: 0.5, last: bite === 2, n: bite === 2 ? e.dmg - half : half }); }
    await w.clock.tween(120, k => { Object.assign(a, toward(near, home, k)); a.z = hump(k) * 8; });
    a.z = 0;
  }
  if (e.broke) await breaks(w, tally, t, e);
  await w.clock.wait(260);
  w.camera.relax();
}

// --- everything else ---
const inState = state => async (w, e) => { const a = w.get(e.key); if (a.state !== state) { a.state = state; await w.perform(a, state); } else await w.clock.wait(60); };

async function horn(w, e, hud) {
  const a = w.get(e.key), rock = w.props.at(e.into), clip = bodyOf(a.kind, w.settings.get('body')).shown.clips.horn, home = { x: a.x, y: a.y };
  a.turnTo(rock.x);
  w.say(a, 'Worked up'); hud.tell();
  // leans its horns into the stone, and chips fly at every scrape
  const near = toward(home, rock, 0.24), chip = () => { rock.jolt = 0.5; rock.dir = a.face; w.fx.chips((a.x + rock.x) / 2, (a.y + rock.y) / 2 + 14, { n: 6, power: 0.45, z: 34 }); };
  await w.clock.tween(160, k => Object.assign(a, toward(home, near, k)));
  w.perform(a, 'horn', { wait: false });
  const touches = (clip.marks || []).filter(m => m.touch);
  for (const m of touches.length ? touches : [{ at: 0.3 }]) w.clock.wait(m.at * clip.ms).then(chip);
  await w.clock.wait(clip.ms);
  await w.clock.tween(180, k => Object.assign(a, toward(near, home, k)));
  w.put(a, a.hex);
}

async function bellow(w, e, hud) {
  const a = w.get(e.key), friend = w.ally(a);
  w.say(a, 'Bellow!'); hud.tell();
  await w.perform(a, 'bellow');
  if (!friend) return;
  w.fx.motes(a.foot(), friend, { n: 6, color: '#ffb35c' });        // the partner takes heart
  await w.clock.wait(380);
  const f = friend.foot(); w.fx.ring(f.x, f.y, { color: '#ffb35c', size: 56 });
  await w.perform(friend, 'recover');
}

async function taunt(w, e, hud) { const a = w.get(e.key); hud.tell(); a.face = a.threat > a.x ? 1 : -1; w.say(a, 'Taunt!'); await w.perform(a, 'taunt'); a.state = 'ready'; }
async function dazed(w, e) { const a = w.get(e.key); a.state = 'dazed'; w.say(a, 'Dazed'); await w.clock.wait(560); a.state = null; }
async function grounded(w, e) { await w.perform(w.get(e.key), 'grounded'); }
async function watch(w, e) { await w.perform(w.get(e.key), 'watch'); }
async function ready(w, e) { const a = w.get(e.key); a.state = 'ready'; await w.clock.wait(60); }

async function recover(w, e, hud, tally) {
  hud.tell();
  w.play('recover', w.side(e.side)[0], { power: 0.6 });
  const all = w.side(e.side);
  // one pool for the whole side, so it gathers between them
  const at = { x: mean(all, 'x'), y: mean(all, 'y') + 16 };
  for (const a of all) w.fx.motes(a.foot(), at, { n: 4, color: '#ffe27a' });
  tally.gain(e.side, at, e.pool[e.side], { delay: 380, size: 1 });
  await Promise.all(all.map(a => w.perform(a, 'recover')));
  await w.clock.wait(160);
}

export const CUES = {
  walk: stroll, run: stroll, back: stroll, fly,
  wait: async () => {}, ready, watch, brace: inState('brace'),
  charge, dive, nip, horn, bellow, taunt, dazed, grounded, recover,
};
