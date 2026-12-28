// The state of a fight, and the questions the player's side can ask before a round.
import { TUNE } from './tuning.js';
import { mapOf } from './map.js';

// The state is plain data, so it can be copied, saved and simulated.
export function newFight(wild, squad, { area = 'plains', goal = 'break' } = {}) {
  const map = mapOf(area);
  return {
    area, goal, round: 1, over: null, lastPlan: null, squad,
    pool: [TUNE.start, TUNE.start],   // bravery: yours, theirs
    breaks: [0, 0],
    roar: [0, 0],                     // what bellows have added
    worked: {},                       // what the boulder has added, per beast
    streak: Object.fromEntries(squad.map(id => [id, 0])),
    wild: wild.map((kind, i) => ({ key: 'e' + i, kind, pos: map.wildStart[i], angry: false })),
  };
}

export const resting = (s, id) => s.streak[id] >= 2;

export function canPlace(s, p) {
  const map = mapOf(s.area);
  return !map.solid(p) && s.wild.every(w => map.dist(w.pos, p) >= 2);
}

// Hexes any wild beast could charge along right now. The same for every personality, so it gives nothing away.
export function threatened(s) {
  const map = mapOf(s.area), out = new Set();
  for (const w of s.wild) for (let d = 0; d < 6; d++) {
    let p = map.next[w.pos][d];
    for (let n = 0; p >= 0 && n < TUNE.reach && !map.solid(p) && !s.wild.some(x => x.pos === p); n++) { out.add(p); p = map.next[p][d]; }
  }
  return out;
}
