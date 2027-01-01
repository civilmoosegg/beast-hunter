// The state of a fight, and the questions the player's side can ask before a round.
import { TUNE } from './tuning.js';
import { mapOf, groundOf } from './map.js';
import { KINDS, kindOf, charges } from './kinds.js';
import { learned, bravery } from './levels.js';
import { AREAS } from './areas.js';

// The state is plain data, so it can be copied, saved and simulated.
// spare: the kind of the one that joins later, in a level where one does
// shifts: how each kind of the herd differs from its default values, one of deals() in shifts.js. Without it nobody does, and there is nothing to find out, which is always so on even ground
// limit: how many rounds there are to break the herd. A fight of the campaign can have its own
// hazard: what crosses the map in this fight and not in any other on the same ground, { brambles: how many } or { stampede: the round it comes in }, see hazards.js
// training: nobody breaks. Yours lose no bravery and there is no most of it, and what the dummy loses is what counts, see training.js
export function newFight(wild, squad, { area = 'plains', goal = 'break', level = 'regular', spare = null, shifts = {}, limit = TUNE.limit, training = false, hazard = {} } = {}) {
  const map = mapOf(area);
  return {
    area, goal, level, spare, shifts: AREAS[area].even ? {} : shifts, limit, ...(training && { training }), round: 1, over: null, squad,
    pool: [0, 1].map(side => bravery(area, 'start', side)), // bravery: yours, theirs
    breaks: [0, 0],
    safe: [0, 0],                     // a side that has just broken can't be hurt until it has this much bravery again
    worked: {},                       // what the boulder has added, per beast
    raging: {},                       // who ended its last round without landing an attack, and will charge in its next one: { e0: true }
    names: {},                        // what the player takes each wild beast for, right or wrong: { e0: 'wary' }
    known: {},                        // the ones that have been investigated, so their name is certain
    read: {},                         // the kinds whose difference has been found out: { restless: true }
    used: {},                         // the tools that only work once a fight, once they have
    span: {},                         // how many hexes more or less a beast moves, since the ship has had it: { e0: -1 }
    solids: [...map.solids],          // where the boulder and the trees are, because the ship can move them
    hazard,
    brambles: [],                     // what rolls over the map, once strew() in hazards.js has sent it: [{ way, root }]
    lane: null,                       // where a herd is about to run through, in the round it does, see lane.js
    streak: Object.fromEntries(squad.map(id => [id, 0])),
    wild: wild.map((kind, i) => ({ key: 'e' + i, kind, pos: map.wildStart[i] })),
  };
}

// How many more rounds in a row a beast can stay on the map. At 0 it rests for one.
export const roundsLeft = (s, id) => Math.max(0, TUNE.stay - s.streak[id]);
export const resting = (s, id) => roundsLeft(s, id) === 0;

// Anywhere nothing stands, also right beside a wild one: the herd moves while the player places, so any distance would mean waiting for it.
export const canPlace = (s, p) => !groundOf(s).solid(p) && !s.wild.some(w => w.pos === p);

// The herd grazes while the player places: now and then one of them takes a step. Every step one could take right now, as { key, to }.
// They are the same for every personality. home: where each one was when the placing began, like { e0: 40 }.
// It never goes far from there, onto a burrow, or next to a beast that is already placed, so it never spoils what the player set up.
export function strolls(s, mine, home) {
  const map = groundOf(s), { dist } = map;
  return s.wild.flatMap(w => map.next[w.pos].filter(p => p >= 0 && !map.solid(p) && !map.burrows.includes(p) && dist(p, home[w.key]) <= TUNE.roam && mine.every(m => dist(m.pos, p) >= 2)
    && s.wild.every(x => x === w || dist(x.pos, p) >= Math.min(2, dist(x.pos, w.pos)))).map(to => ({ key: w.key, to })));
}

// The straight ways the herd could charge or dash right now, each as { key, from, path, kind, dash, hit }. Only of those the player knows for
// certain, and that do. A name isn't enough, right or wrong, or the map would say which one it was.
// mine: the beasts placed so far, [{ id, pos }]. hit: which place of the path has the one it would hit, or -1. One right beside it is in the way.
export function lanes(s, mine = []) {
  const map = groundOf(s), out = [], grounded = mine.filter(m => !KINDS[kindOf(m.id)].flies);
  const all = learned(s).includes('stampede');
  for (const w of s.wild) if (s.known[w.key] && (all || KINDS[w.kind].dashes || charges(s, w.key, w.kind))) for (let d = 0; d < 6; d++) {
    const dash = !all && !charges(s, w.key, w.kind), path = [], far = (dash ? TUNE.dash : TUNE.reach) + (s.span[w.key] || 0);
    for (let p = map.next[w.pos][d]; p >= 0 && path.length < far && !map.solid(p) && !s.wild.some(x => x.pos === p); p = map.next[p][d]) path.push(p);
    const hit = path.findIndex(p => grounded.some(m => m.pos === p));
    if (path.length >= TUNE.runup && hit !== 0) out.push({ key: w.key, from: w.pos, path, kind: w.kind, dash, hit });
  }
  return out;
}
// Every hex where a beast could be charged. A neighbor is too close.
export const threatened = s => new Set(lanes(s).filter(l => !l.dash).flatMap(l => l.path.slice(TUNE.runup - 1)));
