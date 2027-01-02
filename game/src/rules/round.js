// Plays one round. No randomness: the same choices always give the same round.
// It changes the fight `s` and returns the list of events the playback shows. The events are described in docs/cues.md.
//
// Every beast follows its own habit. What happens when they meet depends only on the actions, never on the kinds:
//                         against evasion    against a brace
//   attack in a line      misses             breaks it and hits harder       charge, dive, anything dropped from the air
//   attack in place       always hits        stopped, and the attacker loses a beat. A few of them wear it out       strike, bite, peck
//   out of a burrow       always hits        goes under it, and leaves it as it was       a bite that starts in another burrow
// A dive reaches whoever slips it too, for part of what it would take.
// Whoever is dazed, or tazed, does neither until it gets over it: it slips nothing, and its brace is down, but not broken.
import { TUNE } from './tuning.js';
import { KINDS, kindOf, boost, charges } from './kinds.js';
import { groundOf } from './map.js';
import { GOALS } from './goals.js';
import { SIDEWAYS, wreck as wreckAt, swoop as swoopAt, shelters } from './lines.js';
import { use, idle, cheer, learn, taken } from './tools.js';
import { bravery, breaksIn, learned, might, join } from './levels.js';
import { STATS, gives } from './stats.js';
import { unread, read } from './shifts.js';
import { hazards } from './hazards.js';

// The first beats of a round, up to where it stops for the player: { events, s }. s.now says where everybody is by then,
// and it isn't there if the fight ended before. The fight it is asked about stays as it was.
export function opening(s, mine) { const c = structuredClone(s), events = playRound(c, mine, { stop: true }); return { events, s: c }; }

// Where a round is played, whoever plays it: who is there, and everything one of them can do. A fight and the wild area share it, see field.js.
// cast: [{ key, kind, side, pos, still }]. `still` keeps a beast from acting until that beat.
// tricks: what all of side 1 have learned. In an open field (s.open) there can be any number of sides, and nobody wins or loses.
export function table(s, cast, tricks = []) {
  let map = groundOf(s), { solid } = map;      // the ship can move what stands on it
  const { next, dist } = map, events = [];

  const unit = ({ key, kind, side, pos, still = 0 }) => ({
    key, kind, side, pos, still,
    stats: { charge: TUNE.charge, ...STATS[kind] }, shift: side === 1 && !s.open ? s.shifts[kind] ?? 0 : 0,      // what it does by default, and how much more or less in this fight
    evade: KINDS[kind].evades === true, brace: KINDS[kind].braces || side === 1 && tricks.includes('brace') ? TUNE.holds : 0,/* how many more it stops */ air: !!KINDS[kind].flies,
    hears: KINDS[kind].supports ? 0 : charges(s, key, kind) ? TUNE.goad : TUNE.tease,      // from how far a taunt works on it. Whoever never attacks, never
    get span() { return s.span[key] || 0; },      // how many hexes more or less it moves
    raging: !!s.raging[key], landed: false,      // it is enraged this round, and it has hurt a foe in it
    out: false,       // out for the rest of the round
    dazed: false, turned: false, quiet: false, loaded: false,
    open: false, missed: false,      // its brace is gone, and whoever it dived on slipped it
    taunted: null,    // whoever taunted it, until it answers
    fooled: false, mocked: null, mocks: 0,      // it has been taunted this round, whom it taunted last, and how many times it has
    answered: false,  // it has already hit back this round
    snatched: 0,      // times it has snatched something this round
  });
  const units = cast.map(unit), first = (a, b) => KINDS[a.kind].order - KINDS[b.kind].order || a.side - b.side, queue = [...units].sort(first);

  // --- looking around ---
  // on the ground: whoever can be hit, and is in the way of a charge
  const unitAt = p => units.find(u => !u.air && u.pos === p), passes = p => p >= 0 && !solid(p) && !unitAt(p);
  // Two of them never share a place, not even when one is in the air. me: whoever asks, when it may be there already
  const alone = (p, me) => !units.some(u => u !== me && u.pos === p), free = (p, me) => p >= 0 && !solid(p) && alone(p, me);
  const spars = u => !!KINDS[u.kind].spars, mocks = u => KINDS[u.kind].evades === 'taunt';
  const foes = u => units.filter(x => x.side !== u.side && !x.air && !x.spared && (!spars(x) || mocks(u)) && (!u.after || u.after === x.key));      // in an open field, whoever ran away is left alone for a while, and one can be after somebody
  // what its side takes a foe for. A brace that has been seen breaking is no reason to go for it, or to stay away
  const seems = (u, f) => taken(s, u, f), braced = (u, f) => (!!seems(u, f)?.braces || u.side === 0 && tricks.includes('brace')) && !f.open && !f.dazed;
  const up = t => (t.dazed ? 0 : t.brace);      // the brace it has up right now
  // whoever a brace won't stop, unless that is everybody
  const softer = (u, list) => { const l = list.filter(f => !braced(u, f)); return l.length ? l : list; };
  const nearest = (u, list) => [...list].sort((a, b) => dist(u.pos, a.pos) - dist(u.pos, b.pos))[0];
  const allies = u => units.filter(x => x.side === u.side && x !== u), ally = u => nearest(u, allies(u));
  const gap = (u, p) => Math.min(...units.filter(x => x.side !== u.side).map(x => dist(p, x.pos)));
  // a straight way to run at `t` from a hex, with enough room for a run-up
  const clearLine = (u, from, t, far = TUNE.reach) => {
    const l = map.line(from, t.pos);
    return l && l.path.length >= TUNE.runup && l.path.length <= far + u.span && l.path.every(p => p === t.pos || p === u.pos || passes(p)) ? l : null;
  };
  const wreck = (f, p, u) => (f.air ? swoopAt : wreckAt)(map, unitAt, f, p, u, f.hears, q => free(q, u));
  // whoever is in the air on the other side: nothing but a taunt reaches it
  const flyers = u => units.filter(x => x.side !== u.side && x.air && !x.spared);
  // how far a hex is from the nearest free place beside a tree or the boulder, 0 when it is one
  let shelter = shelters(map);
  const cover = p => Math.min(...shelter.filter(q => q === p || free(q)).map(q => dist(p, q)));
  const haul = (i, to) => { s.solids[i] = to; map = groundOf(s); solid = map.solid; shelter = shelters(map); };
  const steps = (u, n) => Math.max(1, n + u.span);      // how far it really goes when its habit says n
  const landing = (u, t) => next[t.pos].filter(p => free(p, u)).sort((a, b) => dist(a, u.pos) - dist(b, u.pos))[0] ?? -1;

  let fell = s.breaks[0];
  const log = (u, type, o = {}) => { const e = { beat: R.beat, key: u ? u.key : null, side: u ? u.side : o.side, type, pool: [...s.pool], breaks: [...s.breaks], safe: [...(s.safe ?? [0, 0])], might: might(s), ...o, ...(!s.open && s.breaks[0] > fell && !done() && lesson(u)) }; events.push(e); return e; };
  // Being broken teaches the player one thing, about the one that did it if there is any left: what it is, and once that is certain, how it
  // differs from its default values. Otherwise about another one, and what somebody is comes first.
  function lesson(u) {
    fell = s.breaks[0];
    const blank = x => !s.known[x.key], open = x => unread(s, x.key);
    const w = s.wild.find(x => x.key === u?.key && (blank(x) || open(x))) ?? s.wild.find(blank) ?? s.wild.find(open);
    if (!w) return;
    if (blank(w)) { learn(s, w.key); return { shows: { key: w.key, kind: w.kind } }; }
    return { shows: { key: w.key, kind: w.kind, shift: read(s, w.key) } };
  }
  const done = () => !s.open && s.breaks.some((n, i) => n >= breaksIn(s.area)[i]);

  // --- bravery ---
  const safe = side => (s.safe?.[side] ?? 0) > 0, fresh = new Set();      // fresh: whoever broke on this beat
  const mark = (name, side) => s.open ? TUNE[name][0] : bravery(s.area, name, side);      // in an open field every group has as much as yours would
  function lose(side, n) {
    if (s.training) { if (side === (s.target ?? 1)) s.pool[side] -= n; return false; }      // only the dummy, and there is no end to it
    if (safe(side)) return false;
    s.pool[side] -= n;
    if (s.pool[side] > 0) return false;
    s.breaks[side]++; s.pool[side] = mark('reset', side);
    // nobody breaks in an open field, so only in a fight: it starts from nothing, and can't be hurt until it has that back
    if (!s.open) { s.safe[side] = s.pool[side]; s.pool[side] = 0; fresh.add(side); }
    return true;
  }
  function gain(side, n) {
    const before = s.pool[side];
    s.pool[side] = Math.min(s.training ? Infinity : mark('max', side), before + n);
    if (safe(side) && s.pool[side] >= s.safe[side]) s.safe[side] = 0;
    return s.pool[side] - before;
  }

  // The end of a beat: whoever broke before it gets some of its bravery back.
  function refill() {
    for (const side of [0, 1]) if (safe(side) && !fresh.delete(side)) { const heal = gain(side, Math.min(Math.ceil(s.safe[side] / TUNE.refill), s.safe[side] - s.pool[side])); log(null, 'refill', { side, heal }); }
  }

  // --- attacks meet defenses ---
  const damage = (u, t, base, line, brace = up(t)) =>
    Math.max(1, base + (gives(u.kind) ? 0 : u.shift)) + might(s)[u.side] + (KINDS[t.kind].frail ? TUNE.frail : 0) + (line && brace ? TUNE.shatter : 0);
  const expect = (u, t, base) => damage(u, t, base, true, braced(u, t));      // what it thinks an attack in a line will take

  // A brace stops something. It is worn out after a few of them, and that scares nobody: only an attack in a line does. Returns what the event should tell.
  function hold(t) { t.open = !--t.brace; return { dmg: 0, guard: 'held', ...(t.open && { spent: true }) }; }

  // An attack reaches its target. Returns what the event should tell.
  // Running into one of its own counts just the same, and wins nothing. glance: the target slipped it, so it takes and wins only part, and no brace breaks.
  function hit(u, t, base, { line = false, below = false, shatter = true, wins = u.stats.wins ?? 1, steals = false, flat = false, glance = false } = {}) {
    if (spars(t)) return { dmg: 0, gain: 0 };
    if (up(t) && !line && !below) { if (!KINDS[u.kind].steady) u.dazed = true; return hold(t); }
    const part = n => (glance ? Math.ceil(n * TUNE.glance) : n);
    const immune = safe(t.side), whole = flat ? base : damage(u, t, base, line && shatter && !glance), dmg = part(whole), guard = up(t) && line && !glance ? 'broken' : undefined;
    if (guard) { t.brace = 0; t.open = t.quiet = true; }
    if (t.side !== u.side) u.landed = true;
    const broke = !immune && lose(t.side, dmg), won = t.side === u.side || spars(u) ? 0 : steals ? dmg : part(wins);
    gain(u.side, won);
    return { dmg: immune ? 0 : dmg, gain: won, broke, ...(glance && { whole }), ...(guard && { guard }), ...(immune && { immune }) };
  }

  // A beast that slips a hit. Burrowers drop into a burrow, the rest step aside. Returns where it went, or null.
  function slip(t, dir) {
    if (!t.evade || t.dazed) return null;
    const burrow = !!KINDS[t.kind].burrows, from = t.pos;
    const to = burrow
      ? map.burrows.filter(b => b !== from && free(b)).sort((a, b) => dist(b, from) - dist(a, from))[0] ?? -1
      : SIDEWAYS.map(k => next[from][(dir + k) % 6]).find(free) ?? -1;
    if (to < 0) return null;
    t.evade = false; t.pos = to;
    return { key: t.key, from, to, burrow };
  }

  // Someone was hurt. Scavengers on the other side that are close enough dart in for a piece of it, and go back to where they were.
  function scraps(t) {
    for (const u of queue) {
      if (done() || u.side === t.side || !KINDS[u.kind].snatches || u.dazed || dist(u.pos, t.pos) > TUNE.scraps) continue;
      const e = hit(u, t, Math.max(1, u.stats.peck - TUNE.fades * u.snatched), u.snatched < u.stats.takes ? { steals: true } : { wins: 0 });
      if (e.dmg || e.immune) u.snatched++;
      log(u, 'peck', { target: t.key, ...e });
    }
  }

  // Whoever was just hurt hits back, if that is in its nature and the one that did it is still beside it. It doesn't use up its beat,
  // nothing makes it stronger, and it wins nothing.
  function answer(t, u) {
    if (done() || !KINDS[t.kind].answers || t.answered || t.out || t.dazed || R.beat < t.still || u.side === t.side || u.air || dist(t.pos, u.pos) !== 1) return;
    t.answered = true;
    const e = hit(t, u, t.stats.counter, { flat: true, wins: 0 });
    log(t, 'counter', { target: u.key, ...e });
    if (e.dmg) scraps(u);
  }

  // In place: at a neighbor, and nothing slips it. `also` is anything else the event should tell.
  // With `out`, it has just come out of that burrow, and a brace doesn't see it coming.
  function strike(u, t, base, type, o, also) {
    const e = hit(u, t, base, { ...o, below: also?.out !== undefined });
    log(u, type, { target: t.key, ...e, ...also });
    if (e.dmg) { scraps(t); answer(t, u); }
  }

  // Two bites, one right after the other, and each one counts as a hit: whatever makes them harder is in both, and whoever snatches does it
  // twice. A brace stops them at the first. Whoever hits back waits for the second. `more` and `again` say which one it is.
  // once: only the first.
  function bites(u, t, base, { worked, once, ...also } = {}) {
    let last;
    for (const again of once ? [false] : [false, true]) {
      const e = hit(u, t, base, { below: also.out !== undefined });
      if (last) last.more = true;
      last = log(u, 'nip', { target: t.key, ...e, ...(again ? { again } : also) });
      if (!e.dmg && !e.immune) break;
      if (e.dmg) scraps(t);
      if (done()) break;
      if (e.dmg && (again || once)) answer(t, u);
    }
    if (worked !== undefined) last.worked = worked;      // spent, once it is over
  }

  // A charge goes under whoever is in the air. One that would end up right above somebody gets out of the way
  const giveWay = () => units.filter(v => v.air && !alone(v.pos, v)).map(v => {
    const from = v.pos, to = [...Array(map.cells).keys()].filter(p => alone(p)).sort((a, b) => dist(a, from) - dist(b, from) || solid(a) - solid(b))[0];
    v.pos = to; return { key: v.key, from, to };
  });

  const what = p => map.what(map.solids.indexOf(p));
  // In a line: runs straight until something stops it. Trees and the boulder hurt.
  function charge(u, d, base) {
    const from = u.pos, path = [], slips = [];
    let left = TUNE.reach + u.span, end = 'open', extra = {}, bled = null;
    u.turned = true;
    while (left-- > 0) {
      const p = next[u.pos][d];
      if (p < 0) { end = 'edge'; break; }
      if (solid(p)) {
        const cost = spars(u) || safe(u.side) ? 0 : TUNE.crash, broke = lose(u.side, cost);
        bled = cost ? u : null; end = 'crash'; extra = { into: p, on: what(p), self: cost, broke, ...(safe(u.side) && !broke && { immune: true }) };
        if (KINDS[u.kind].steady) extra.worked = s.worked[u.key] = Math.max(0, (s.worked[u.key] || 0) - 1); else u.dazed = true;
        break;
      }
      const t = unitAt(p);
      const own = t && t.side === u.side;
      if (own && !slips.length) { end = 'blocked'; break; }
      if (t) {
        const sl = !own && slip(t, d);
        if (sl) { slips.push({ ...sl, i: path.length }); left = Math.max(left, 2); }
        else {
          end = own ? 'clash' : 'hit'; bled = t; extra = { target: t.key, ...hit(u, t, base, { line: true }) };
          const b = next[t.pos][d];
          if (KINDS[t.kind].firm) break;
          if (passes(b)) { extra.push = b; t.pos = b; }
          else if (b >= 0 && solid(b) && !done()) { extra.slam = safe(t.side) ? 0 : TUNE.slam; extra.against = b; if (lose(t.side, TUNE.slam)) extra.broke = true; }
          break;
        }
      }
      u.pos = p; path.push(p);
    }
    const aside = giveWay();
    log(u, 'charge', { from, path, slips, end, ...extra, ...(aside.length && { aside }) });
    if (bled && !extra.immune) { scraps(bled); if (bled !== u) answer(bled, u); }
  }

  // Charges the nearest target in a clear line, or whoever it takes for one that braces, because a charge breaks that.
  // Not twice in a row: after a charge it has to do something else first. Returns whether it did.
  function rush(u) {
    const l = !u.turned && foes(u).map(t => ({ ...clearLine(u, u.pos, t), t })).filter(x => x.path).sort((a, b) => braced(u, b.t) - braced(u, a.t) || a.path.length - b.path.length)[0];
    u.turned = false;
    if (l) charge(u, l.d, u.stats.charge);
    return !!l;
  }

  // In a line too, but from the air. It ends on the ground. Whoever slips it is still caught by part of it.
  // sum: what its number is made of, for whoever shows it
  function dive(u, t, base, land, sum) {
    const from = u.pos, sl = slip(t, 0);
    if (!free(land, u)) land = sl.from;      // it stepped aside to right there, and left its own place empty
    u.air = false; u.pos = land; u.missed = !!sl;
    const e = { ...(sl && { slips: [sl] }), ...hit(u, t, base, { line: true, wins: sum?.won, glance: !!sl }) };
    log(u, 'dive', { from, path: [land], target: t.key, sum, ...e });
    if (e.dmg) { scraps(t); answer(t, u); }
  }

  // Taunted out of the air: it dives in a straight line at whoever did it, and if they get out of the way it skids on. A tree, the boulder
  // or one of its own in its way costs it as any crash does.
  function taunted(u, t, d) {
    const from = u.pos, sl = slip(t, d);
    u.air = u.loaded = false; u.missed = !!sl;
    if (!sl) {
      const land = landing(u, t), e = hit(u, t, u.stats.charge, { line: true });
      if (land >= 0) u.pos = land;
      log(u, 'dive', { from, path: [u.pos], target: t.key, mocked: true, ...e });
      if (e.dmg) { scraps(t); answer(t, u); }
      return;
    }
    u.pos = sl.from;
    let extra = {};
    for (let i = 0; i < TUNE.skid; i++) {
      const q = next[u.pos][d];
      if (q < 0) break;
      const o = unitAt(q);
      if (solid(q) || o?.side === u.side) {
        const cost = safe(u.side) ? 0 : TUNE.crash, broke = lose(u.side, cost);
        extra = { end: o ? 'clash' : 'crash', ...(o ? { ally: o.key } : { into: q, on: what(q) }), self: cost, broke };
        if (!o) u.dazed = true;
        break;
      }
      if (!alone(q, u)) break;
      u.pos = q;
    }
    log(u, 'dive', { from, path: [u.pos], target: t.key, mocked: true, slips: [sl], ...extra });
    if (extra.self) scraps(u);
  }

  // Something heavy, dropped from the air. It flies, so it can be slipped, and it breaks a brace.
  function drop(u, t, base) {
    const sl = slip(t, 0);
    u.loaded = false;
    const e = sl ? { slips: [sl] } : hit(u, t, base, { line: true, shatter: false });
    log(u, 'drop', { target: t.key, ...e });
    if (e.dmg) scraps(t);
  }

  // Walks and calls out in the same beat. Whoever is taunted charges on its next beat, and the taunter is ready to step aside, once.
  function taunt(u, t, path) {
    const from = u.pos;
    if (path.length) u.pos = path.at(-1);
    u.evade = t.fooled = true; u.mocked = t.key; u.mocks++; t.taunted = u;
    log(u, 'taunt', { from, path, target: t.key });
  }

  // --- moves ---
  // Down into the ground and out of a burrow.
  function tunnel(u, out) { const from = u.pos; u.pos = out; log(u, 'tunnel', { from, out }); }
  // Down from the air, beside the nearest tree or boulder. With few of them there may be no room, and then wherever there is.
  function settle(u) {
    const spots = [shelter, [...Array(map.cells).keys()]].map(all => all.filter(p => free(p, u))).find(all => all.length), from = u.pos;
    const land = spots.sort((a, b) => dist(a, u.pos) - dist(b, u.pos) || gap(u, b) - gap(u, a))[0];
    u.air = u.loaded = false; u.pos = land;
    log(u, 'land', { from, path: [land] });
  }
  // Every hex a beast on the ground could reach from another in n steps, with the way there. Staying counts, with no steps.
  function within(u, from, n) {
    const found = new Map([[from, []]]);
    let edge = [from];
    for (let i = 0; i < n; i++) { const more = []; for (const p of edge) for (const q of next[p]) if (!found.has(q) && (free(q) || q === u.pos)) { found.set(q, [...found.get(p), q]); more.push(q); } edge = more; }
    return found;
  }
  // Goes to the best hex within n steps, by lowest score. A beast that hovers passes over anything, but needs a free place to stop.
  function walk(u, n, score, type = 'walk', stay = false) {
    const prev = new Map([[u.pos, -1]]);
    let edge = [u.pos]; const over = u.air || KINDS[u.kind].hovers; n = steps(u, n);
    for (let i = 0; i < n; i++) {
      const more = [];
      for (const p of edge) for (const q of next[p]) if (!prev.has(q) && (over ? q >= 0 : free(q))) { prev.set(q, p); more.push(q); }
      edge = more;
    }
    let best = stay ? u.pos : -1, bs = stay ? score(u.pos) : 1e9;
    for (const p of prev.keys()) if (p !== u.pos && (u.air ? alone(p) : free(p))) { const v = score(p); if (v < bs - 1e-9) { bs = v; best = p; } }
    if (best < 0 || best === u.pos) return log(u, 'wait');
    const path = [], from = u.pos;
    for (let p = best; p !== u.pos; p = prev.get(p)) path.unshift(p);
    u.pos = best;
    log(u, type, { from, path });
  }
  function circle(u) {
    const t = nearest(u, foes(u));
    if (!t) return log(u, 'wait');
    walk(u, 2, p => Math.abs(dist(p, t.pos) - 1), 'fly');
  }

  // Everything a habit may use. Habits only talk to the round through this.
  const R = { s, get map() { return map; }, get solid() { return solid; }, beat: 0, get: key => units.find(u => u.key === key), haul, steps, what, free, within, wreck, cover, flyers, taunt, tunnel, drop, settle, foes, allies, ally, nearest, gap, clearLine, landing, boost, log, gain, expect, seems, up, braced, softer, strike, bites, charge, rush, dive, walk, circle };

  function act(u) {
    if (KINDS[u.kind].firm) return KINDS[u.kind].habit(u, R);
    if (R.beat < u.still || u.out) return;
    if (u.dazed) { u.dazed = false; return log(u, 'dazed'); }
    if (!foes(u).length && !u.air) return log(u, 'wait');
    // provoked: whatever it is, it forgets its habits for a beat and charges, no matter who has stepped in the way.
    // It only gets over it without room to run, or if whoever mocked it is no longer in a straight line
    if (u.taunted) {
      const t = u.taunted, l = map.line(u.pos, t.pos);
      u.taunted = null;
      if (u.air) { if (l && l.path.length >= TUNE.runup) return taunted(u, t, l.d); } else
      if (l && l.path.length >= TUNE.runup && passes(l.path[0])) return charge(u, l.d, u.stats.charge);
    }
    if (R.beat === 0 && u.side === 1 && tricks.includes('stampede')) {
      const l = foes(u).map(f => clearLine(u, u.pos, f)).filter(Boolean).sort((a, b) => a.path.length - b.path.length)[0];
      if (l) return charge(u, l.d, u.stats.charge);
    }
    KINDS[u.kind].habit(u, R);
  }
  // What is on the map and is no animal. It only happens in a fight
  const wild = hazards({ s: s.open ? {} : s, units, events, log, lose, up, hold, safe, scraps, done, get map() { return map; } });
  // The beats are over.
  function close() {
    R.beat = TUNE.beats;
    for (const u of queue) if (u.air && !KINDS[u.kind].flies) settle(u);      // nobody but a flier starts the next round in the air
    // a whole round without hurting anybody is more than some can take. Landing something calms them down
    for (const u of queue) if (KINDS[u.kind].rages) { s.raging[u.key] = !u.landed && !u.grazed; if (s.raging[u.key]) log(u, 'enrage'); }
  }
  // Only in an open field: one more, and one less.
  const enter = o => { const u = unit(o); units.push(u); queue.push(u); queue.sort(first); return u; };
  const leave = key => { for (const l of [units, queue]) l.splice(l.findIndex(u => u.key === key), 1); for (const u of units) if (u.taunted?.key === key) u.taunted = null; };
  return { R, units, queue, events, act, done, close, enter, leave, refill, hazards: wild };
}

// mine: [{ id, pos }, ...], as many as TUNE.field says. In a demo, `still` keeps a beast from acting until that beat.
// names and act: what the player says and does when the round stops. The beats before it are the same without them.
// With nothing done, the player cheers theirs on, unless nobody is there to do it (alone, for the demos).
export function playRound(s, mine, { names, act: does, stop, alone } = {}) {
  const { R, units, queue, events, act, done, close, refill, hazards: wild } = table(s, [...mine.map(m => ({ ...m, key: m.id, kind: kindOf(m.id), side: 0 })), ...s.wild.map(w => ({ ...w, side: 1 }))], learned(s));
  wild.roll();
  for (; R.beat < TUNE.beats && !done(); R.beat++) {
    if (R.beat === TUNE.pause) {
      s.now = units.map(({ key, side, pos, air }) => ({ key, side, pos, air }));
      const rest = idle(s);
      if (stop && !rest) return events;
      delete s.now;
      if (names) s.names = { ...names };
      s.wild.forEach(w => { if (s.known[w.key]) s.names[w.key] = w.kind; });
      const n = events.length;
      if (does && !rest) { use(does, R); wild.step(n); } else if (!s.training && !alone) cheer(R);
    }
    for (const u of queue) { if (done()) break; const n = events.length; act(u); wild.step(n); }
    if (!done()) refill();
  }

  if (!done()) close();

  s.wild.forEach(w => { w.pos = units.find(u => u.key === w.key).pos; });
  s.mine = units.filter(u => u.side === 0).map(u => ({ id: u.key, pos: u.pos }));
  s.squad.forEach(id => { s.streak[id] = mine.some(m => m.id === id) ? s.streak[id] + 1 : 0; });
  s.over = GOALS[s.goal](s);
  if (!s.over) { s.round++; join(s, R.map); }
  return events;
}
