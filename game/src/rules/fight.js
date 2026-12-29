// The state of a fight, and the questions the player's side can ask before a round.
import { TUNE } from './tuning.js';
import { mapOf, groundOf } from './map.js';
import { KINDS } from './kinds.js';

// The state is plain data, so it can be copied, saved and simulated.
export function newFight(wild, squad, { area = 'plains', goal = 'break' } = {}) {
  const map = mapOf(area);
  return {
    area, goal, round: 1, over: null, squad,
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

export function canPlace(s, p) {
  const map = groundOf(s);
  return !map.solid(p) && s.wild.every(w => map.dist(w.pos, p) >= 2);
}

// Hexes any wild beast could charge along right now. It is the same for every personality, so it gives nothing away.
// Once it has a name the map believes it, right or wrong: whoever never charges leaves nothing to fear. A neighbor is too close to charge.
export function threatened(s) {
  const map = groundOf(s), out = new Set();
  for (const w of s.wild) if (!s.names[w.key] || KINDS[s.names[w.key]].charges) for (let d = 0; d < 6; d++) {
    let p = map.next[w.pos][d];
    for (let n = 0; p >= 0 && n < TUNE.reach + (s.span[w.key] || 0) && !map.solid(p) && !s.wild.some(x => x.pos === p); n++) { if (n + 1 >= TUNE.runup) out.add(p); p = map.next[p][d]; }
  }
  return out;
}
