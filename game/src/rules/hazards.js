// What hurts on the map and is no animal. Hazards have rules of their own, apart from what beasts do to each other: they have no side, nothing
// makes them hit harder, and nobody wins bravery for what they take.
//
// While the player places, each bramble waits outside the map, right where it will come in. As the round starts, before anybody acts, all of them
// cross the whole map in a straight line and are gone. Which way each one goes is there to be seen. Against it:
//   whoever leaps (kinds.js)         jumps over it, every time, and it rolls on
//   a brace                          holds, and it falls apart. It counts as one of those it can stop
//   a tree or a boulder              breaks it
//   whoever is in the air or hovers  is out of its way
//   anybody else                     is hurt, and it rolls on
// On its way it may take root. Then it stays there until the round ends, and hurts whoever steps on it.
//
// In a random battle a stampede may come instead, once. Its lane is there to be seen while the player places, and as that round starts, before
// anybody acts, a herd runs along it, whoever is on it. They are nobody's. It hurts as much as in the stampede (stampede.js), and is met in the same way:
//   a tree or a boulder              stops the column it stands in, and whoever is behind it is safe
//   a brace                          breaks, for a little more
//   a nimble prairie dog             gets into a burrow, if one is free out of the lane. It was going to dodge once, and that was it
//   whoever is in the air            is out of its way
//   anybody else                     is hurt, and thrown out of the lane
//
// Chance is handed in, as `rand`, and all of it is drawn before the player places. s.brambles: [{ way, root }], and s.lane, see lane.js
//   way    every place it goes through, from one edge to another
//   root   which of them it takes root on, counting from 1, or 0. The player isn't told
import { TUNE } from './tuning.js';
import { KINDS } from './kinds.js';
import { AREAS } from './areas.js';
import { mapOf } from './map.js';
import { WAYS, lanesOn } from './lane.js';
import { STAMPEDE } from './stampede.js';

// nothing on the ground touches whoever isn't on it
const aloft = u => u.air || !!KINDS[u.kind].hovers;

// Every straight line across the map that is long enough, one list for each direction
const LEAST = 5, made = {};
export const waysOf = area => made[area] ??= [0, 1, 2, 3, 4, 5].map(d => {
  const { next, cells } = mapOf(area);
  return [...Array(cells).keys()].filter(p => next[p][(d + 3) % 6] < 0).map(p => { const way = []; for (; p >= 0; p = next[p][d]) way.push(p); return way; }).filter(w => w.length >= LEAST);
});
// Before each round: as many brambles as the fight or its area has, from anywhere. No two of them on the same line, or coming in at the same place.
// And the lane, in the round the stampede comes in: any way, through one of the places around the center, so it always crosses the whole map
export function strew(s, rand) {
  const any = l => l[Math.floor(rand() * l.length)], apart = (a, b) => a[0] !== b[0] && a[0] !== b.at(-1);
  s.brambles = [];
  while (s.brambles.length < (s.hazard?.brambles ?? AREAS[s.area].brambles ?? 0)) {
    const way = any(any(waysOf(s.area)));
    if (s.brambles.every(b => apart(b.way, way))) s.brambles.push({ way, root: rand() < TUNE.roots ? 1 + Math.floor(rand() * way.length) : 0 });
  }
  s.lane = null;
  if (s.hazard?.stampede === s.round) { const { cols, rows, cells, dist } = mapOf(s.area), way = Math.floor(rand() * WAYS); s.lane = { way, mid: lanesOn({ cols, rows }).across(any([...Array(cells).keys()].filter(p => dist(p, cells >> 1) <= 1)), way) }; }
}
// The same fight, as far as anybody can tell: without what is still going to take root.
export const unsuspecting = s => (s.brambles?.some(b => b.root) ? { ...s, brambles: s.brambles.map(b => ({ ...b, root: 0 })) } : s);

// The ones there are in a round. T: what round.js knows how to do: { s, units, events, log, lose, up, hold, safe, scraps, done }, and the map as it is by then
export function hazards(T) {
  const { s, units, events, log, lose, up, hold, safe, scraps, done } = T, all = (s.brambles ?? []).map((b, i) => ({ ...b, i, on: -1 })), hurt = [];      // on: where it took root
  // the two of them meet. Returns what the event should tell
  function meet(u) {
    if (KINDS[u.kind].leaps) return { target: u.key, leaps: true };
    if (up(u)) return { target: u.key, ...hold(u) };
    if (safe(u.side)) return { target: u.key, dmg: 0, immune: true };
    const broke = lose(u.side, TUNE.thorns); hurt.push(u);
    return { target: u.key, dmg: TUNE.thorns, left: s.pool[u.side], ...(broke && { broke }) };
  }
  const tell = (b, e) => { log(null, 'roll', { bramble: b.i, way: [], hits: [], ...e, ...(e.hits?.some(h => h.broke) && { broke: true }) }); while (hurt.length) scraps(hurt.shift()); };

  // A herd runs along the lane, and it is gone. moves: how far each column gets, and what stops it, if anything
  function overrun() {
    const { map } = T, { lane } = s, on = lanesOn(map), { to } = on.ends(lane), hits = [];
    const moves = [0, 1, 2].map(k => { const into = map.solids.filter(p => on.columnOf(lane, p) === k).sort((a, b) => on.along(lane, a) - on.along(lane, b))[0]; return into === undefined ? { to } : { to: on.along(lane, into) - 0.5, into, on: map.what(map.solids.indexOf(into)) }; });
    const open = p => !map.solid(p) && units.every(u => u.pos !== p) && on.columnOf(lane, p) < 0, under = units.filter(u => { const k = on.columnOf(lane, u.pos); return k >= 0 && !u.air && !KINDS[u.kind].flies && on.along(lane, u.pos) < moves[k].to; });
    for (const u of under.sort((a, b) => on.along(lane, a.pos) - on.along(lane, b.pos))) {
      if (done()) break;
      const at = u.pos, close = l => l.sort((a, b) => map.dist(a, at) - map.dist(b, at));
      if (safe(u.side)) { hits.push({ target: u.key, from: at, dmg: 0, immune: true }); continue; }
      const hole = KINDS[u.kind].evades === true && u.evade ? close(map.burrows.filter(open)).at(-1) : undefined;
      if (hole !== undefined) { u.evade = false; u.pos = hole; hits.push({ target: u.key, from: at, to: hole, burrow: true }); continue; }
      const guard = up(u) ? 'broken' : undefined, dmg = STAMPEDE.hurt + (KINDS[u.kind].frail ? TUNE.frail : 0) + (guard ? TUNE.shatter : 0);
      if (guard) { u.brace = 0; u.open = u.quiet = true; }
      u.pos = close([...Array(map.cells).keys()].filter(open))[0] ?? at;
      const broke = lose(u.side, dmg); hurt.push(u); hits.push({ target: u.key, from: at, to: u.pos, dmg, left: s.pool[u.side], ...(guard && { guard }), ...(broke && { broke }) });
    }
    log(null, 'overrun', { lane, start: on.mouth(lane), moves, hits, ...(hits.some(h => h.broke) && { broke: true }) }); while (hurt.length) scraps(hurt.shift());
  }

  return {
    // The round starts, and all of them cross the map
    roll() {
      const { map } = T;
      if (s.lane) overrun();
      for (const b of all) {
        const e = { way: [], hits: [], end: 'out' };
        for (const p of b.way) {
          if (done()) break;
          e.way.push(p); const u = units.find(x => x.pos === p), n = e.way.length;
          if (map.solid(p)) { Object.assign(e, { end: 'crash', into: p, on: map.what(map.solids.indexOf(p)) }); break; }
          if (u && !aloft(u)) { const h = { after: n, ...meet(u) }; e.hits.push(h); if (h.guard) { e.end = 'held'; break; } }
          else if (b.root && n >= b.root && !u && !map.burrows.includes(p)) { b.on = p; e.end = 'root'; break; }
        }
        if (e.way.length) tell(b, e);
      }
    },
    // Somebody has just done something: everything since event `n`. Whoever went over a bramble on the ground, or was sent there, is hurt too.
    step(n) {
      if (!all.some(b => b.on >= 0)) return;
      const { map } = T;
      for (const e of events.slice(n)) {
        for (const b of all) if (b.on >= 0 && map.solid(b.on)) { const p = b.on; b.on = -1; tell(b, { end: 'crash', into: p, on: map.what(map.solids.indexOf(p)) }); }      // the ship put something on it
        const went = [[e.key, e.path], [e.key, [e.out]], [e.target, [e.push]], [e.target, e.type === 'pull' ? [e.to] : []], ...(e.slips ?? []).map(x => [x.key, [x.to]])];
        for (const [key, places] of went) for (const p of places ?? []) {
          const b = p >= 0 && all.find(x => x.on === p), u = b && units.find(x => x.key === key); if (!u || aloft(u) || KINDS[u.kind].leaps || done()) continue;
          const h = { after: 0, ...meet(u) }; if (h.guard) b.on = -1;
          tell(b, { at: p, hits: [h], end: h.guard ? 'held' : 'root' });
        }
      }
    },
  };
}
