// Runs the wild area: lets its beasts live, and turns what the player does with them into what the player knows. Observing, identifying and betting,
// as docs/wild-area.md says. What the beasts do is decided in rules/field.js, and this never changes it.
import { createField, missing, surplus, wanderers, shows, KINDS, ENOUGH, WILDS } from './rules/index.js';
import { COMES, createRoam, outside } from './cues/roam.js';
import { createGaze } from './core/gaze.js';
import { Clock } from './core/clock.js';
import { SPEEDS } from './core/settings.js';
import { clamp } from './core/math.js';
import { GLOW, WRONG } from './view/visitor.js';
import { text } from './text/index.js';
import { screen } from './core/screen.js';

const BEAT = 2100, LONG = 4200;      // the shortest a beat takes, and how long the others wait for something that lasts longer
const MARK = 2300;            // how long the player has to tap something new
const DEAL = 420, RING = 1400;        // how long before the name of the last step goes its tokens leave it, and how long it is shown who they can go on
const FINGER = 46;            // how far above where it touches a finger still covers
const TAP = 300, SLIP = 10;   // a tap is shorter than this, and moves less than this many pixels
const IDLE = 10000;          // how long without doing anything before being shown what to do
const EDGE = 46;              // holding on to one this close to the edge moves the map
const ROLL = [1100, 1100, 1750];      // how long each answer takes. The last one, longer
const NAME = 1500;            // how long the name of a step is on the screen

// panel: the screen around the map, see ui/field.js. canvas: where the player points. rand: chance, so a test can repeat a visit
export function createWild({ canvas, world, stage, signals, sound, settings, journal, panel, rand = Math.random }) {
  const { clock, camera, visitor } = world, gaze = createGaze(key => journal.has(kindOf(key))), show = new Clock();      // show: the ship's own time, which goes on while everybody else's almost stops
  let field = null, turn = 0;
  let mode = 'off';           // 'watch', 'named' for the moment after identifying one, 'bet', and 'judge' while the answers come
  let found = null;           // the key of the one that has just been identified
  let last = null;            // the one that was being observed until it ran out, until another one is
  let step = 0, hush = 0;     // 1 observe, 2 identify, 3 recognize, and how long its name will still be on the screen
  let undealt = false, spots = null;      // the tokens are still in the name of the step, and who they can go on while that is shown
  let tokens = [], mark = null, armed = false, coming = [], going = [], shift = 0, extra = [], shown = null, asked = false;
  let idle = 0, missed = false;      // how long the player has done nothing, and whether the last mark closed without being tapped
  const absent = new Map();   // since when those that went away have
  const kindOf = key => journal.who(key).kind, known = a => a.sure, subject = () => gaze.key ?? found;
  const complete = () => Object.keys(KINDS).every(k => journal.has(k));      // every kind is caught: there is nothing left to identify or to recognize
  const roam = createRoam(world, { watched: subject });
  const beep = (name, power = 1) => sound.play(name, { power });
  const ring = (a, color = GLOW) => { const f = a.foot(); world.fx.ring(f.x, f.y, { size: 84, color, width: 9, life: 620 }); };

  // --- which step it is ---
  // One begins: its name crosses the screen, and time almost stops until it has gone, so nothing is missed behind it. quietly: the player is already busy with it.
  // a: the one the player has a finger on. The name goes above both of them, or the hand would cover it
  function begin(n, { quietly = false, a = null } = {}) {
    if (n === step) return;
    step = n; if (quietly || complete()) return skip();
    undealt = n === 3; hush = NAME; world.hush = true; beep('turn'); panel.step(n, hush, a && above(a));
  }
  function above(a) { const f = a.foot(), p = camera.toScreen(f.x, f.y - a.z - a.rig.tall); return { x: p.x, y: Math.min(p.y - 10, (press?.y ?? p.y) - FINGER) }; }
  // Its tokens go down to the panel, and then a ring says who they can go on: all that look like the one that has been identified, whatever they are
  function deal() { undealt = false; panel.deal(() => beep('coin', 0.7)); spots = { t: -700, all: looks() }; }
  function skip() { if (undealt) deal(); hush = 0; world.hush = false; panel.step(step, 0); }

  // --- who lives there ---
  const join = o => world.add({ key: o.key, kind: o.kind, side: 1, hex: o.pos });      // the side is the same for all of them, so nothing on the stage can tell their groups
  // Whoever is missing is on its way. Those that went away can be among them, once they have been away for a while
  function refill() { coming.push(...journal.settle(missing(journal.caught, journal.herd, rand), key => !world.get(key) && !(field.beat - absent.get(key) < WILDS.away)).map(h => h.key)); }
  // Out of the field, and others come at once. calm: it wanders off. Otherwise it runs
  function expel(keys, calm = false) {
    field.leave(keys); roam.play(keys.map(key => ({ type: 'exit', key, calm })));
    if (keys.includes(last)) last = null;
    for (const k of keys) absent.set(k, field.beat);
    journal.part(keys); refill();
  }
  // Some wander off now and then, one by one. Nobody of the kind the player is observing, or that ran out, or they would run out of others like it.
  // And nobody with something registered. While the player bets nobody does, because whoever left couldn't be of that kind
  const stays = h => h.seen.length > 0 || coming.includes(h.key) || [gaze.key, last].some(k => k && kindOf(k) === h.kind);
  function drift() {
    if (mode !== 'watch' || field.beat % 2) return;
    if (field.beat >= shift) { shift = field.beat + WILDS.every; going = wanderers(journal.herd, stays, rand); }
    const key = going.find(k => { const h = journal.who(k); return h && field.has(k) && !stays(h) && !field.out(k); });
    if (key) { going = going.filter(k => k !== key); expel([key], true); }
  }
  // Those that look like it, and nothing is certain about yet: a token can go on them
  // Who to hold on to, for whoever doesn't know: the one that is slipping away, or the closest to the middle that could be observed
  function invite() {
    if (gaze.key) return gaze.on ? null : world.get(gaze.key);
    // in full view: not behind a panel, nor down a burrow
    const { view } = camera, fine = a => {
      if (!a || !field.has(a.key) || known(a) || a.sink > 0.3 || a.alpha < 0.9) return false;
      const f = a.foot(), p = camera.toScreen(f.x, f.y - a.z - a.rig.tall * 0.45); return p.x > view.left + EDGE && p.x < view.w - view.right - EDGE && p.y > view.top + EDGE && p.y < view.h - view.bottom - EDGE;
    };
    return fine(signals.ask) ? signals.ask : world.get(middle(fine)) ?? null;
  }
  const looks = () => { const { species } = KINDS[kindOf(found)]; return [...world.actors.values()].filter(a => a.key !== found && !a.sure && field.has(a.key) && KINDS[a.kind].species === species); };
  // From the moment one is identified until the bet is over, nobody of its species is idle, whatever it is. One that sleeps can't be compared with anything
  const alike = () => { const { species } = KINDS[kindOf(found)]; return field.here.filter(h => KINDS[h.kind].species === species).map(h => h.key); };
  // An arrow says where somebody comes in, from before it does until it is there
  function announce(pos) {
    const to = world.spot(pos), from = outside(world, to), far = Math.hypot(to.x - from.x, to.y - from.y), life = COMES.lead + COMES.walk + 500;
    const sign = { x: to.x + (from.x - to.x) * 40 / far, y: to.y + (from.y - to.y) * 40 / far, turn: Math.atan2(to.y - from.y, to.x - from.x), from: clock.now, life };
    signals.coming.push(sign); clock.wait(life).then(() => { signals.coming = signals.coming.filter(x => x !== sign); });
  }
  function arrivals(most = 2) {
    const back = coming.splice(0, most);
    return field.arrive(back.map(k => journal.who(k))).map(o => { join(o).alpha = 0; announce(o.pos); return { type: 'enter', key: o.key, path: [o.pos] }; });
  }

  // --- time goes by ---
  // whoever is closest to the middle of the window
  const middle = fine => { const p = centre(), c = camera.toWorld(p.x, p.y); return [...world.actors.values()].filter(fine).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]?.key; };
  async function live(mine) {
    let before = null;
    while (mine === turn) {
      if (mode === 'judge') { await clock.wait(40); continue; }
      drift(); const come = arrivals(), events = [...extra.splice(0), ...come, ...field.step(subject(), ...(found ? alike() : []))];
      const now = roam.play(events, began);
      await Promise.all([before, clock.wait(BEAT), Promise.race([now, clock.wait(LONG)])]); before = now;
      for (const a of world.actors.values()) if (field.has(a.key) && roam.free(a.key)) { a.raging = field.raging(a.key); a.tazed = field.out(a.key); a.state = field.stance(a.key, key => world.get(key)?.sure); }
    }
  }
  // Something starts to be seen. If it is new, about the one being observed, a mark closes on it
  async function began(e) {
    const { key } = gaze; if (mode !== 'watch' || !gaze.on || mark) return;
    const trait = shows(kindOf(key), key, e); if (!trait || journal.who(key).seen.includes(trait)) return;
    if (e.key !== key) await clock.wait(320);      // somebody else started it
    if (mode === 'watch' && gaze.on && gaze.key === key && !mark) { mark = { key, trait, t: 0 }; beep('blip'); }
  }

  // --- observing, and identifying ---
  function observed(key) {
    const a = world.get(key), { kind, seen } = journal.who(key);
    beep('scan', 0.7); a.flash = 1; ring(a); asked = true; last = null;
    if (journal.has(kind)) { a.reveal(text.SHORT[kind]); beep('eureka', 0.7); gaze.drop(); panel.known(kind); shown = null; rest(2600); return; }
    if (seen.length >= ENOUGH) name(key); else begin(2, { a });
  }
  // back to nobody, once there has been time to read what it says
  const rest = ms => clock.wait(ms).then(() => { if (mode === 'watch' && !gaze.key) { panel.look(); begin(1); } });
  function register() {
    const { key, trait } = mark, seen = journal.note(key, trait), a = world.get(key);
    mark.hit = performance.now(); missed = false; beep('note'); world.fx.motes(a.foot(), a, { n: 4, color: GLOW });
    panel.cards(kindOf(key), seen, trait); panel.say(text.TRAIT[trait]);
    if (seen.length >= ENOUGH) name(key);
  }
  async function name(key) {
    const a = world.get(key), kind = kindOf(key);
    mode = 'named'; found = key; gaze.drop(); press = null; armed = false;
    await clock.wait(450);
    a.reveal(text.SHORT[kind]); a.flash = 1; ring(a); beep('eureka'); visitor.feel(1); world.say(a, text.SHORT[kind], 'sure');
    panel.named(kind, journal.who(key).seen);
    await clock.wait(1500);
    visitor.feel(0); signals.kind = kind; mode = 'bet'; panel.bet(kind, journal.who(key).seen, 0); begin(3);
  }

  // --- betting ---
  function bet(a) {
    if (known(a)) return panel.nudge();
    const on = tokens.findIndex(t => t.key === a.key);
    if (on >= 0) { tokens.splice(on, 1); beep('back'); } else if (tokens.length < WILDS.tokens) { tokens.push({ key: a.key, a, spin: 0 }); beep('coin'); ring(a); } else return panel.nudge();
    panel.tokens(tokens.length);
  }
  // the last one that was put down comes back
  function undo() { if (mode === 'bet' && tokens.length) { tokens.pop(); beep('back'); panel.tokens(tokens.length); } }

  // It is answered at once, wherever everybody is. What they were doing goes on afterwards
  async function judge() {
    if (mode !== 'bet' || tokens.length < WILDS.tokens) return;
    const kind = kindOf(found), right = []; mode = 'judge'; armed = false; press = null; panel.judging();
    show.speed = clock.speed; visitor.come(true); await show.wait(650);
    for (const [i, t] of tokens.entries()) {
      const { a } = t, ok = kindOf(t.key) === kind;
      camera.look(a.x, a.y - 40, 1.25, 1); visitor.over(a); visitor.feel(0); await show.wait(480);
      sound.play('roll', { power: 0.7 + 0.15 * i, slow: ROLL[i] / ROLL[0] });
      await show.tween(ROLL[i], k => { t.spin = 4 * k * k; visitor.shine(a, Math.min(1, k * 4)); });
      t.spin = 0; t.was = ok ? 'right' : 'wrong'; panel.answer(i, ok);
      if (ok) { right.push(t.key); a.reveal(text.SHORT[kind]); a.flash = 1; ring(a); beep('eureka'); visitor.feel(1); } else { ring(a, WRONG); beep('puzzled'); visitor.feel(-1); }
      await show.wait(820); visitor.shine(a, 0);
    }
    camera.relax(); visitor.come();                                                       // and time goes on
    const who = [found, ...tokens.map(t => t.key)], won = right.length >= WILDS.right;
    if (won) await take(kind, [found]); else { beep('lost', 0.8); visitor.feel(-1); panel.lost(); tokens = []; expel(who); }
    tokens = []; found = null; signals.kind = null; visitor.go(); visitor.come(); mode = 'watch'; shown = null;
    if (won) refill();
    roam.play(arrivals(9));      // others come at once, without waiting for the next beat
    rest(2400);
  }
  // The ship takes the one that was identified, and that kind is the player's for good. Only one, because a squad has one of each. Those with the right
  // tokens stay, with their coat on
  async function take(kind, keys) {
    // up it goes as it is. Whatever it was in the middle of ends without it
    const all = keys.map(k => { const a = world.get(k); world.remove(k); return Object.assign(world.add({ key: 'up ' + k, kind: a.kind, side: a.side, hex: a.hex }), a, { key: 'up ' + k, pose: { ...a.pose }, clip: null, gait: null, load: null, sink: 0 }); });
    field.leave(keys); journal.leave(keys); tokens = [];
    const a = all[0]; camera.go(a.x, a.y); visitor.over(a); visitor.feel(1); beep('lift');
    signals.rising = all; for (const x of all) { x.held = true; x.state = null; x.from = x.z; }
    await show.tween(1500, k => { for (const x of all) { x.lift = k; x.z = x.from + 560 * k * k; x.alpha = clamp((1 - k) * 3); } });
    signals.rising = []; for (const x of all) world.remove(x.key);
    journal.catch(kind); beep('won'); panel.caught(kind);
  }

  // --- the taze ---
  function zap(a) {
    const events = field.taze(a.key); if (!events) return;
    armed = false; extra.push(...events); a.tazed = true; a.flash = 1; if (!a.gait && !a.clip && !a.air) a.state = 'dazed';
    beep('taze'); ring(a); visitor.over(a); visitor.shine(a, 1, { wide: 34 }); visitor.spark(1);
    clock.wait(520).then(() => { visitor.spark(0); visitor.shine(a, 0); });
  }

  // --- what the player points at ---
  const points = new Map(); let press = null, pinch = null;
  const spot = e => { const r = screen.box(canvas), p = screen.at(e); return { x: p.x - r.left, y: p.y - r.top }; };
  // Whoever is under a point of the window, with some room to spare, and more for the one the player already has
  function under({ x, y }) {
    const p = camera.toWorld(x, y), least = 30 / camera.scale;
    return [...world.actors.values()].map(a => {
      const f = a.foot(), more = a.key === subject() ? 1.4 : 1, wide = Math.max(50, least) * more, tall = Math.max(a.rig.tall + 12, least * 2) * more, mid = f.y - a.z - a.rig.tall * 0.45;
      return { a, far: Math.hypot((p.x - f.x) / wide, (p.y - mid) / (tall * 0.62)) };
    }).filter(o => o.far < 1 && o.a.alpha > 0.5 && field.has(o.a.key)).sort((p, q) => p.far - q.far)[0]?.a ?? null;
  }
  const onMark = at => mark && !mark.hit && (signals.near(camera.toWorld(at.x, at.y)) || under(at)?.key === mark.key);
  function down(at) {
    idle = 0;
    if (hush) skip();
    const a = under(at), far = mode === 'watch' && signals.arrowAt(at);
    if (far) { camera.go(far.x, far.y); press = { ...at, spent: true, far: 0, t: performance.now() }; return; }      // an arrow takes there
    if (onMark(at)) { register(); press = { ...at, hold: true, spent: true, far: 0, t: performance.now() }; return; }
    press = { ...at, a, far: 0, t: performance.now(), hold: mode === 'watch' && !armed && a && !known(a) };      // otherwise it drags the map
  }
  function move(at) {
    if (!press) return;
    const dx = at.x - press.x, dy = at.y - press.y; press.far += Math.hypot(dx, dy); press.x = at.x; press.y = at.y;
    if (!press.hold && press.far > SLIP) camera.pan(dx, dy);
  }
  function up() {
    const p = press; press = null;
    if (!p || p.spent || p.far > SLIP || !p.a || !field.has(p.a.key)) return;
    if (armed) return zap(p.a);
    if (mode === 'bet') bet(p.a); else if (mode === 'watch' && performance.now() - p.t < TAP && !gaze.on) { panel.nudge(); idle = IDLE; }      // a tap isn't enough
  }
  function pinched() { const [a, b] = [...points.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, far: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; }
  const busy = () => mode === 'off' || mode === 'judge';
  canvas.onpointerdown = e => {
    if (busy() || e.button > 0) return;
    canvas.setPointerCapture?.(e.pointerId); points.set(e.pointerId, spot(e)); signals.cross = false;
    if (points.size === 1) down(spot(e)); else { press = null; pinch = points.size === 2 ? pinched() : null; }
  };
  canvas.onpointermove = e => {
    if (busy()) return;
    if (!points.has(e.pointerId)) { if (e.pointerType === 'mouse') { const at = spot(e); canvas.style.cursor = under(at) || onMark(at) ? 'pointer' : 'grab'; stage.ask(e); } return; }
    points.set(e.pointerId, spot(e));
    if (pinch && points.size === 2) { const now = pinched(); camera.pan(now.x - pinch.x, now.y - pinch.y); camera.zoom(now.far / pinch.far, now.x, now.y); pinch = now; } else move(spot(e));
  };
  canvas.onpointerup = canvas.onpointercancel = e => { if (!points.delete(e.pointerId)) return; pinch = null; if (e.type === 'pointerup') up(); else press = null; };
  canvas.onwheel = e => { if (busy()) return; e.preventDefault(); const at = spot(e); camera.zoom(Math.exp(-clamp(e.deltaY, -120, 120) / 420), at.x, at.y); };
  canvas.oncontextmenu = e => e.preventDefault();
  // with the keyboard, the player points at the middle of what is free of the window
  const centre = () => { const { view } = camera; return { x: view.left + (view.w - view.left - view.right) / 2, y: view.top + (view.h - view.top - view.bottom) / 2 }; };
  const STEP = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  canvas.onkeydown = e => {
    if (busy()) return;
    const step = STEP[e.key], by = { '+': 1.15, '=': 1.15, '-': 1 / 1.15 }[e.key];
    if (step) camera.pan(step[0] * 44, step[1] * 44); else if (by) camera.zoom(by, centre().x, centre().y); else if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) { if (hush && mode === 'bet') skip(); else down(centre()); } } else return;
    e.preventDefault(); signals.cross = true;
  };
  canvas.onkeyup = e => { if (e.key === ' ' || e.key === 'Enter') up(); };

  function hold(real) {
    if (hush) return;
    let held = null;
    if (mode === 'watch' && press?.hold) {
      if (signals.cross) Object.assign(press, centre());
      const a = under(press), { view } = camera; held = a && !known(a) ? a.key : null;
      const x = press.x < view.left + EDGE ? 1 : press.x > view.w - view.right - EDGE ? -1 : 0, y = press.y < view.top + EDGE ? 1 : press.y > view.h - view.bottom - EDGE ? -1 : 0;
      if (!signals.cross && (x || y)) camera.pan(x * real * 0.42, y * real * 0.42);
    }
    const was = gaze.key, had = gaze.on, news = mode === 'watch' ? gaze.update(real, held) : null;
    if (news === 'full') observed(gaze.key);
    if (had && gaze.key !== was) last = was;
    if (news === 'lost') { panel.look(); shown = null; begin(1); }
    // its cards, as soon as it is being observed and not before: they would say which one it is
    const now = gaze.key && `${gaze.key} ${gaze.on}`; if (mode === 'watch' && now && now !== shown) { shown = now; if (!gaze.on) begin(1, { quietly: true }); panel.watch(gaze.on ? kindOf(gaze.key) : null, gaze.on ? journal.who(gaze.key).seen : []); }
    if (gaze.key !== was && gaze.key) beep('blip', 0.5);
    if (mark && (mark.key !== gaze.key && !mark.hit || !world.get(mark.key))) mark = null;
  }

  const wild = {
    get active() { return mode !== 'off'; }, get mode() { return mode; }, get field() { return field; }, gaze, world, signals,
    get state() { return { mode, step, hush, found, mark, last, tokens: tokens.map(t => t.key), coming: [...coming], going: [...going] }; },      // for checking it, see tools/page.js
    // how much of a beast, or of a place, is heard: all of the one being observed, and little of the rest
    heeds: at => (at.key !== undefined && at.key === subject() ? 1 : !camera.sees(at.x, at.y) ? 0 : subject() ? 0.16 : 0.3),
    enter() {
      wild.leave(); turn++;
      const caught = journal.caught; journal.leave(surplus(caught, journal.herd));      // nobody is looking yet
      const more = missing(caught, journal.herd, rand); if (more.length) journal.settle(more);
      field = createField(journal.herd.map(({ key, kind, side }) => ({ key, kind, side })), { rand });
      world.clear(); clock.speed = SPEEDS[settings.get('speed')];
      for (const h of field.here) join(h);
      mode = 'watch'; shift = WILDS.every; asked = caught.length > 0 || journal.herd.some(h => h.seen.length);
      panel.show(true); panel.look(); stage.fit(); wild.refit(true);
      visitor.come(); live(turn); begin(1);
    },
    leave() {
      if (mode === 'off') return;
      turn++; mode = 'off'; world.clear(); show.reset(); roam.clear(); signals.clear(); gaze.drop(); points.clear(); press = pinch = mark = found = shown = last = null; tokens = []; coming = []; going = []; extra = []; absent.clear(); armed = undealt = false; spots = null; step = idle = 0; missed = false; panel.remind(false); skip(); panel.show(false);
    },
    // starts close enough to tell what they are doing, over the middle of the field
    refit(fresh = false) {
      if (mode === 'off') return;
      camera.insets = panel.insets(); const { view } = camera;
      if (fresh) camera.roam({ x: world.layout.width / 2, y: world.layout.height / 2, scale: clamp(Math.min((view.w - view.left - view.right) / 620, (view.h - view.top - view.bottom) / 520), 0.55, 1) });
    },
    arm() { if ((mode === 'watch' || mode === 'bet') && field.charge >= 1) { armed = !armed; beep('blip', 0.6); } },
    undo, judge, skip,
    words() { if (mode !== 'off') { shown = null; if (mode === 'bet') { panel.bet(kindOf(found), journal.who(found).seen, tokens.length); } else if (mode === 'watch') panel.look(); for (const a of world.actors.values()) if (a.sure) a.name = text.SHORT[a.kind]; } },
    update(real) {
      const { pace } = world, dt = clock.tick(real * pace) / pace; show.tick(real); if (mode === 'off') return;
      camera.insets = panel.insets();
      if (hush && (hush -= real) <= 0) skip(); else if (undealt && hush <= DEAL) deal();
      if (spots && ((spots.t += real) > RING || mode !== 'bet')) spots = null;
      hold(real);
      if (mark) { if (!hush) mark.t += real; if (mark.hit ? performance.now() - mark.hit > 320 : mark.t >= MARK) { missed = !mark.hit; mark = null; } }
      const a = gaze.key && world.get(gaze.key);
      if (mode === 'watch') { if (a) { visitor.over(a); visitor.shine(a, 0.35 + 0.65 * gaze.level); } else if (!visitor.job?.tazed) { visitor.shine(null, 0); visitor.over(null); } }
      // whoever does nothing is shown what to do, and on whom. The first time, at once. Not while betting: that is looking at them, and it takes long
      const stuck = !press && !hush && !armed && mode === 'watch' && !gaze.on; idle = stuck ? idle + real : 0;
      if (!gaze.on) missed = false;
      signals.ask = mode === 'watch' && !press && (idle >= IDLE || !asked && !gaze.key) ? invite() : null; panel.remind(idle >= IDLE || missed);
      signals.hold = a ? { a, level: gaze.level, on: gaze.on } : null;
      const to = gaze.next && world.get(gaze.next); signals.next = to ? { a: to, k: gaze.turning } : null;
      signals.last = last !== gaze.key && mode === 'watch' && world.get(last) || null;
      signals.mark = mark ? { a: world.get(mark.key), k: clamp(mark.t / MARK), hit: mark.hit } : null;
      signals.spots = spots?.t > 0 ? { all: spots.all, k: spots.t / RING } : null;
      signals.tokens = tokens; signals.aim = armed;
      world.update(dt, real); panel.level(gaze.level, gaze.on); panel.charge(field.charge, armed); stage.draw();
    },
  };
  return wild;
}
