// The state of a fight, and the questions the player's side can ask before a round.
import { TUNE } from './tuning.js';
import { mapOf, groundOf } from './map.js';
import { KINDS } from './kinds.js';
import { learned } from './levels.js';

// The state is plain data, so it can be copied, saved and simulated.
// spare: the kind of the one that joins later, in a level where one does
export function newFight(wild, squad, { area = 'plains', goal = 'break', level = 'regular', spare = null } = {}) {
  const map = mapOf(area);
  return {
    area, goal, level, spare, round: 1, over: null, squad,
    pool: [...TUNE.start], // bravery: yours, theirs
    breaks: [0, 0],
    roar: [0, 0],                     // what bellows have added to every hit
    worked: {},                       // what the boulder has added, per beast
    names: {},                        // what the player takes each wild beast for, right or wrong: { e0: 'wary' }
    known: {},                        // the ones that have been investigated, so their name is certain
    used: {},                         // the tools that only work once a fight, once they have
    span: {},                         // how many hexes more or less a beast moves, since the ship has had it: { e0: -1 }
    solids: [...map.solids],          // where the boulder and the trees are, because the ship can move them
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

// The straight ways any wild beast could charge right now, each as { from, path }. They are the same for every personality, so they give nothing away.
// Once it has a name the map believes it, right or wrong: whoever never charges leaves nothing to fear, unless all of them have learned to.
export function lanes(s) {
  const map = groundOf(s), out = [];
  const all = learned(s).includes('stampede');
  for (const w of s.wild) if (all || !s.names[w.key] || KINDS[s.names[w.key]].charges) for (let d = 0; d < 6; d++) {
    const path = [], far = TUNE.reach + (s.span[w.key] || 0);
    for (let p = map.next[w.pos][d]; p >= 0 && path.length < far && !map.solid(p) && !s.wild.some(x => x.pos === p); p = map.next[p][d]) path.push(p);
    if (path.length >= TUNE.runup) out.push({ from: w.pos, path });
  }
  return out;
}
// Every hex along them where a beast could be hit. A neighbor is too close to charge.
export const threatened = s => new Set(lanes(s).flatMap(l => l.path.slice(TUNE.runup - 1)));
