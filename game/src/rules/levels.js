// How hard a fight is, and how the herd answers each time it is broken. The harder the fight, the stranger the answer.
//   wild     extra damage from every wild beast, from the start. The player isn't told: it is found out like the rest of how the
//            herd differs, see shifts.js
//   rage     and how much more for each time the herd has been broken
//   joins    one more beast, that nobody has seen yet, comes after this many breaks
//   learns   what all of them can do from the next round on, one thing for each of the first breaks, in this order
import { TUNE } from './tuning.js';
import { AREAS } from './areas.js';

export const LEVELS = {
  regular: { wild: 3, rage: 0 },
  medium: { wild: 1, rage: 1, joins: 2 },
  boss: { wild: 1, rage: 1, learns: ['stampede', 'brace'] },
};
// The ones the start screen offers. The harder ones wait until a regular fight is right, because they are made from it.
export const OFFERED = ['regular'];
// Both are in some beasts already, so they need no rules of their own:
//   stampede   on the first beat, whoever has a clear line to somebody charges
//   brace      stops a few attacks in place, unless a line breaks it first
// Dodging was tried too. With all of them slipping away, next to nothing reached them: 26% won, and one fight in four ran out of rounds.
export const learned = s => (LEVELS[s.level].learns || []).slice(0, s.breaks[1]);

// How many breaks end a fight there, yours and the herd's.
export const breaksIn = area => AREAS[area].breaks ?? TUNE.breaks;

// What breaks have added to every hit of each side: only the herd's grow, and the break that ends the fight adds nothing. In an open field nobody's do.
export const might = s => s.pool.map((_, side) => (side === 1 && !s.open ? (AREAS[s.area].rage ?? LEVELS[s.level].rage) * Math.min(s.breaks[1], breaksIn(s.area)[1] - 1) : 0));

// The new one comes in from the side the herd started on, as far as it can from everybody.
export function join(s, map) {
  if (!s.spare || s.breaks[1] < LEVELS[s.level].joins) return;
  const edge = [...Array(map.cells).keys()].filter(p => p % map.cols >= map.cols - 2 && !map.solid(p) && !map.burrows.includes(p)), room = p => Math.min(...[...s.wild, ...s.mine].map(u => map.dist(u.pos, p)));
  s.wild.push({ key: 'e' + s.wild.length, kind: s.spare, pos: edge.sort((a, b) => room(b) - room(a))[0] });
  s.spare = null;
}
