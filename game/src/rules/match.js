// The match against a rival ship: six rounds around a big dummy. Two teams of six, with three on the map each. Everybody attacks the dummy, and whoever
// has done more to it in the end wins. What it is for, and its numbers: docs/modes.md, "The dummy".
//
// A round: both place one at a time. Before beat 3 both ships choose at once: taze the dummy, feed theirs, or lift a tree or a rock. Then the dummy
// shoots, and the round goes on. After beat 5 it jumps somewhere else. The last round begins with a feast: whoever is on the map eats twice.
// Everybody plays by the same habits as in a fight, in the table of round.js. What is here is only of this mode. Chance is always handed in.
import { TUNE } from './tuning.js';
import { KINDS, kindOf } from './kinds.js';
import { AREAS } from './areas.js';
import { mapOf } from './map.js';
import { table } from './round.js';
import { reach } from './reach.js';
import { SHAPES, shotsFrom, caught, struck, aim } from './beam.js';

export const TARGET = 'x';      // the dummy, by its key. The others have the number of their side and then their id, as in '0r'
export const MATCH = {
  rounds: 6, bring: 6, field: 3,
  cols: 13, rows: 9, rocks: 2, trees: 5, burrows: 6,
  times: 1,             // what each bravery counts for. It only goes up: no food makes it more, and no shot takes it away
  loses: 0.05,          // of the damage a team has done so far, for each of its animals that is hit
  last: 2,              // how much everybody on the map eats as the last round begins, before anything else
  step: 1,              // what each food an animal keeps adds: it does double with one, and three times as much with two
  wide: 2,              // columns of a straight shot
  shapes: SHAPES,       // what it shoots, one at random in each round, and there to be seen while placing
  thrown: [2, 4],       // how far a tree or a rock that stops a shot is thrown
  apart: { things: 3, burrows: 4 },      // how far from each other the trees and rocks, and the burrows, are if there is room
  leap: [3, 5],         // and how far the dummy jumps
  think: 4,             // how many ways of placing each animal the rival weighs: how good it is
};
export const TOOLKIT = ['taze', 'food', 'haul'];

// --- the ground ---
// Everything is somewhere else in each match. The dummy takes up three places that touch
// each other, one behind two, and to everybody else they are a single one. Maps are kept by name, so each one has its own.
let grounds = 0;
const pick = (list, rand) => list[Math.floor(rand() * list.length)];
// the ones of a list with most room around: as far as `apart` from all the others, or else as close to that as it can be
function roomy(list, others, dist, apart) { for (let far = apart; far > 1; far--) { const l = list.filter(p => others.every(q => dist(p, q) >= far)); if (l.length) return l; } return list; }
function createGround(P, rand) {
  const { cols, rows, apart } = P, bare = mapOf('arena'), plain = bare.next, body = p => [p, plain[p][4], plain[p][5]], c = ((rows >> 1) - 1) * cols + (cols >> 1), away = (p, q) => Math.min(...body(q).map(x => bare.dist(p, x))), area = `arena ${++grounds}`;
  const open = [...Array(bare.cells).keys()].filter(p => away(p, c) >= 1), at = p => [p % cols, Math.floor(p / cols)];
  const draw = (n, gap, far, done = []) => { for (let i = 0; i < n; i++) { const p = pick(roomy(open.filter(q => away(q, c) >= far), done, bare.dist, gap), rand); open.splice(open.indexOf(p), 1); done.push(p); } return done; }, things = draw(P.rocks + P.trees, apart.things, 2), burrows = draw(P.burrows, apart.burrows, 1);
  AREAS[area] = { ...AREAS.arena, boulders: things.slice(0, P.rocks).map(at), trees: things.slice(P.rocks).map(at), burrows: burrows.map(at) };
  const map = mapOf(area), { next, dist } = map, before = next.map(near => [...near]), world = { area, center: c, body: [], ring: new Set(), far: dist, move, fits };      // ring: what it takes up besides its center
  // The dummy is there from now on. The same lists and questions go on working, because a round that is being played holds on to them
  function move(to) {
    if (world.body.length && world.center === to) return;
    for (let p = 0; p < next.length; p++) next[p] = before[p];
    const all = world.body = body(to), around = [...new Set(all.flatMap(p => before[p]))].filter(q => q >= 0 && !all.includes(q)); world.center = to; world.ring = new Set(all.slice(1));
    for (const p of world.ring) next[p] = before[p].map(() => -1);
    for (const q of around) next[q] = before[q].map(x => (all.includes(x) ? to : x));
    next[to] = around;
  }
  // whether it can stand there: on nothing, with room all around
  function fits(p, solids) { const all = body(p); return all.every(q => q >= 0 && !solids.includes(q) && !map.burrows.includes(q) && before[q].every(x => x >= 0)); }
  const near = (a, b) => Math.min(...(a === world.center ? world.body : [a]).map(p => Math.min(...(b === world.center ? world.body : [b]).map(q => dist(p, q)))));
  map.dist = (a, b) => (world.ring.has(a) || world.ring.has(b) ? 99 : a === b ? 0 : near(a, b));
  map.line = (from, to) => { const x = world.center; for (let d = 0; d < 6 && from !== x; d++) { const path = []; for (let p = next[from][d]; p >= 0; p = p === x ? -1 : next[p][d]) { path.push(p); if (p === to) return { d, path }; } } return null; };
  move(c);
  return world;
}

// --- a match ---
// squads: the ids of both teams, the player's first. They can come later, with join(), because the map is seen before choosing them
export function newMatch(squads, rand, P = MATCH) {
  const world = createGround(P, rand), { area, center } = world;
  const s = {
    P, area, world, center, squads: null, streak: null, log: [], round: 1, over: null, shape: null, score: [0, 0], food: {},
    solids: [...mapOf(area).solids], pool: [0, 0, TUNE.dummy.full], breaks: [0, 0, 0], safe: [0, 0, 0], worked: {}, raging: {},      // pool: the bravery of both teams, and what the dummy has left
    open: true, training: true, target: 2, level: 'regular', shifts: {}, span: {}, names: {}, known: {},                       // nobody breaks, nobody is unknown, and only the dummy can be hurt
  };
  s.shape = pick(P.shapes, rand); if (squads) join(s, squads);
  return s;
}
export function join(s, squads) { s.squads = squads; s.streak = squads.map(q => Object.fromEntries(q.map(id => [id, 0]))); return s; }
// how much everybody on the map eats as a round begins: only in the last one
export const feast = s => (s.round === s.P.rounds ? s.P.last : 0);
export const totals = s => [0, 1].map(i => s.score[i] + s.P.times * s.pool[i]);
// Whose turn it is to place, one after the other. Who starts changes every round
export const turns = s => Array.from({ length: s.P.field * 2 }, (_, n) => (n + s.round + 1) % 2);
// The ones of a team that can play. Whoever has been on the map two rounds in a row rests for one
export const rested = (s, side) => s.squads[side].filter(id => s.streak[side][id] < TUNE.stay);
// sides: what each team has on the map, [[{ id, pos }], [...]]
export const canStand = (s, sides, p) => p >= 0 && p !== s.center && !s.world.ring.has(p) && !s.solids.includes(p) && !sides.flat().some(u => u.pos === p);

// What one of the player's reaches from a place, as in reach.js. All of them are after the dummy, but a cheeky one, that is after the rival's
export function reaches(s, sides, id, pos) {
  const [mine, theirs] = sides, cheeky = kindOf(id) === 'cheeky', wild = cheeky ? theirs.filter(u => !KINDS[kindOf(u.id)].flies).map(u => ({ key: 1 + u.id, pos: u.pos })) : [{ key: TARGET, pos: s.center }];
  return reach({ ...s, wild, span: Object.fromEntries(wild.map(w => [w.key, 0])), raging: { [id]: s.raging[0 + id] } }, id, mine, pos, theirs.map(u => ({ kind: kindOf(u.id), pos: u.pos })));
}

// --- a round ---
// does: what each ship does, or null. rand: only for where what stops a shot lands. Without it, it always lands in the same place.
// stop: only up to where the ships choose, and it says who is where by then. Changes `s`.
function play(s, sides, does, { rand = () => 0.5, stop = false } = {}) {
  const { P, world } = s; world.move(s.center);
  const cast = sides.flatMap((l, side) => l.map(({ id, pos }) => ({ key: side + id, kind: kindOf(id), side, pos }))), T = table(s, [...cast, { key: TARGET, kind: 'giant', side: 2, pos: s.center }]), { R, units, queue, events } = T;
  // everybody goes for the dummy, but a cheeky one, that mocks the other team
  const mocks = u => u.kind === 'cheeky', foes = R.foes, fed = key => s.food[key] || 0;
  for (const u of units) if (u.side < 2 && !mocks(u)) u.after = TARGET;
  R.foes = u => (mocks(u) ? units.filter(x => x.side === 1 - u.side && !x.air) : foes(u));
  // of two of the same kind, whoever goes first changes every round
  const first = s.round % 2; queue.sort((a, b) => KINDS[a.kind].order - KINDS[b.kind].order || (a.side ^ first) - (b.side ^ first));

  // What somebody did, in points: food makes it more, and only what is done to the dummy counts
  function count(from) {
    const off = [0, 0, 0];
    for (const e of events.slice(from)) {
      if (e.target === TARGET && e.dmg) { const more = e.dmg * P.step * fed(e.key); if (more) Object.assign(e, { plain: e.dmg, fed: fed(e.key) });      // what it would have been, and how much food there was
        e.dmg += more; off[2] -= more; s.score[e.side] += e.dmg; } else if (e.gain) { off[e.side] -= e.gain; e.gain = 0; }
      e.pool = e.pool.map((n, i) => n + off[i]);
    }
    off.forEach((n, i) => { s.pool[i] += n; });
  }
  // Both ships at once, and then the dummy
  function ships() {
    const before = [...R.map.solids], tug = does.every(a => a?.type === 'haul') && does[0].target === does[1].target;      // both pull at the same one, and it stays where it is
    const moved = does.map(a => { if (a?.type !== 'haul' || tug || !canLand(a.to)) return null; const from = R.map.solids[a.target]; R.haul(a.target, a.to); return { from, to: a.to }; });
    does.forEach((a, side) => { if (a?.type === 'food') for (const { id } of sides[side]) s.food[side + id] = fed(side + id) + 1; });
    R.log(null, 'ships', { side: null, does, moved, tug, ...(tug && { from: before[does[0].target] }) });
    // it has made up its mind before anything that was lifted lands
    const shots = aims(s, units, before, does), hits = new Set(shots.flatMap(x => caught(x, R.solid, standing(units)))), runs = [...new Set(shots.flatMap(x => struck(x, R.map.solids)))], lost = [0, 1].map(side => { const n = [...hits].filter(u => u.side === side).length; return Math.min(s.score[side], Math.round(s.score[side] * P.loses * n)); });
    const stood = [...R.map.solids], thrown = [];
    for (const from of runs) {
      const all = [...Array(R.map.cells).keys()].filter(p => world.far(from, p) >= P.thrown[0] && world.far(from, p) <= P.thrown[1] && canLand(p) && !R.map.burrows.includes(p)); if (!all.length) continue;
      // where there is room, and then away from the dummy, which is where the shot takes it
      const free = roomy(all, R.map.solids.filter(p => p !== from), world.far, P.apart.things), off = p => Math.min(...world.body.map(q => world.far(p, q))), on = free.filter(p => off(p) > off(from)), to = pick(on.length ? on : free, rand); R.haul(R.map.solids.indexOf(from), to); thrown.push({ from, to });
    }
    const hit = [...hits].map(u => ({ key: u.key, food: fed(u.key) })); for (const u of hits) s.food[u.key] = 0;
    lost.forEach((n, side) => { s.score[side] -= n; });
    R.log(null, 'shot', { side: null, shots: shots.map(({ shape, way, wide }) => ({ shape, way, wide })), hits: hit, lost, solids: stood, thrown });
  }
  const canLand = p => !world.ring.has(p) && p !== s.center && R.free(p);

  const eats = feast(s); if (eats) { for (const u of units) if (u.side < 2) s.food[u.key] = fed(u.key) + eats; R.log(null, 'feast', { side: null, n: eats }); }
  for (; R.beat < TUNE.beats; R.beat++) {
    if (R.beat === TUNE.pause) { if (stop) return { events, units, solids: [...s.solids], burrows: R.map.burrows, cells: R.map.cells, dist: world.far }; ships(); }
    for (const u of queue) {
      const n = events.length, away = units.filter(x => KINDS[x.kind].snatches && x.side !== u.side && !x.dazed);      // a scavenger only joins its own
      for (const x of away) x.dazed = true;
      T.act(u);
      for (const x of away) x.dazed = false;
      count(n);
    }
  }
  T.close();
  return { events, units };
}
const standing = units => units.filter(u => u.side < 2);      // whoever is in the air can be hit too

// Which way it shoots, one for each ship that tazes it against the other, or only one if none does
function aims(s, units, solids, does) {
  const shots = shotsFrom(AREAS.arena, s.world.body, s.shape, s.P.wide), solid = p => solids.includes(p), against = [0, 1].filter(side => does[side]?.type === 'taze').map(side => 1 - side);
  return (against.length ? against : [null]).map(x => aim(shots, solid, standing(units), x, s.round % 2));
}
// A copy to try things on. What changes in a round is its own, and the ground is the same
const copy = s => ({ ...s, food: { ...s.food }, solids: [...s.solids], worked: { ...s.worked }, raging: { ...s.raging }, pool: [...s.pool], breaks: [...s.breaks], safe: [...s.safe], score: [...s.score] });

// Up to where the ships choose: what has happened, and who is where by then, for whoever has to choose. `s` stays as it was.
// now: { s, events, units, solids }
export function halfway(s, sides) { const c = copy(s), r = play(c, sides, [null, null], { stop: true }); return { ...r, s: c }; }
// What the dummy is going to do if nobody else changes its mind: taze is whoever tazes it, 0 or 1, or null. It is certain from where everybody stands
export const sight = (now, taze = null) => { const does = [null, null]; if (taze !== null) does[taze] = { type: 'taze' }; return aims(now.s, now.units, now.solids, does)[0]; };
// whom a shot hits, by their keys, with those trees and rocks there
export const whom = (now, { shape, way, wide }, solids = now.solids) => caught(shotsFrom(AREAS.arena, now.s.world.body, shape, wide)[way], p => solids.includes(p), standing(now.units)).map(u => u.key);
// where a tree or a rock can be taken
export function lands(now, target) {
  const { s, solids, units, cells, dist } = now, from = solids[target];
  return [...Array(cells).keys()].filter(p => dist(from, p) <= TUNE.haul && p !== s.center && !s.world.ring.has(p) && !solids.includes(p) && !units.some(u => u.pos === p));
}
// How a round would end, without playing it: the match as it would be by then
export function foresee(s, sides, does) { const c = copy(s); play(c, sides, does); return c; }

// Plays it. Returns the events, and the last one is the jump, if there is another round
export function playMatch(s, sides, does, rand) {
  const { P, world } = s, had = [...s.score], eats = feast(s), { events, units } = play(s, sides, does, { rand }), { lost, hits } = events.find(e => e.type === 'shot');
  // how the round went for each team: what it did, what the shot took from it, how many it hit, how much food there was, and what it has now
  s.log.push([0, 1].map(side => ({ did: s.score[side] - had[side] + lost[side], lost: lost[side], hits: hits.filter(h => +h.key[0] === side).length, fed: eats + (does[side]?.type === 'food'), score: s.score[side], brave: s.pool[side] })));
  s.squads.forEach((q, side) => { for (const id of q) s.streak[side][id] = sides[side].some(u => u.id === id) ? s.streak[side][id] + 1 : 0; });
  if (s.round === P.rounds) { const [a, b] = totals(s); s.over = a > b ? 'won' : a < b ? 'lost' : 'tied'; return events; }
  s.round++; s.shape = pick(P.shapes, rand);
  const all = [...Array(P.cols * P.rows).keys()].filter(p => { const d = world.far(p, s.center); return d >= P.leap[0] && d <= P.leap[1] && world.fits(p, s.solids); });
  if (all.length) events.push(jump(s, units, pick(all, rand)));
  return events;
}
// Whoever is where it lands gets out of its way
function jump(s, units, to) {
  const { world } = s, from = s.center, at = new Map(standing(units).map(u => [u.key, u.pos])), aside = []; world.move(s.center = to);
  const room = p => p !== to && !world.ring.has(p) && !s.solids.includes(p) && ![...at.values()].includes(p);
  for (const [key, pos] of at) if (world.ring.has(pos) || pos === to) { const out = [...Array(s.P.cols * s.P.rows).keys()].filter(room).sort((a, b) => world.far(a, pos) - world.far(b, pos))[0]; at.set(key, out); aside.push({ key, from: pos, to: out }); }
  return { beat: TUNE.beats, key: TARGET, side: 2, type: 'jump', from, to, aside, pool: [...s.pool], breaks: [...s.breaks], safe: [...s.safe] };
}
