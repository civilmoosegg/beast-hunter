// The default values of each animal: how much what it does takes, or gives, when nothing changes it. One line for each, so any of
// them can be set without touching the others. In a fight the herd can be a little above or below this, see shifts.js.
// What they all share is in tuning.js: ranges, braces, crashes, and `charge`, for whoever has none of its own and is provoked.
import { besides } from './besides.js';

export const STATS = besides({
  restless: { charge: 4, counter: 1 },            // counter: what it takes back, once a round, from whoever hurts it from beside it. Never more, whatever else adds to a hit
  dominant: { strike: 3, fury: 2, charge: 4 },    // fury: what its next strike gains each time it works itself up. It only charges when it is enraged
  wary: { rally: 1 },                             // bravery its bellow gives its side for each of its own that hears it, and it does nothing else
  nimble: { bite: 1 },                            // each of its two bites
  territorial: { bite: 1, fury: 1 },              // each of its two bites, and what it adds to both of them
  cheeky: { bite: 1 },                            // each of its two bites, or its only one on whoever it hasn't mocked
  finisher: { dive: 8, graze: 3 },                // graze: what its dive takes from a side with all its bravery. dive: the most it can take, see `grows` in tuning.js
  scavenger: { peck: 3 },                         // the first one in a round, and then less and less, see `fades` in tuning.js. Its own side gets what it takes
  thrower: { stone: 4 },                          // dropped from the air
}, { dummy: {}, sparring: { charge: 4, bite: 1 } });
// whether what it does is giving bravery to its own, and not taking it from the others
export const gives = kind => 'rally' in STATS[kind];
