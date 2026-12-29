// Every number that shapes a fight, except how hard it is: that is in levels.js. Explained in docs/rules.md.
export const TUNE = {
  beats: 5, limit: 8,
  field: 3, bring: 6,             // beasts on the map, and in the team
  stay: 2,                        // rounds in a row before a beast must rest for one

  // bravery: your side, the herd
  max: [25, 35], start: [20, 28], reset: [15, 23], breaks: [3, 4],
  breath: [1, 3],   // recovered at the end of a round: your side, the herd
  frail: 2,         // extra damage to frail beasts

  // attacks in a line
  reach: 5,         // longest charge, in hexes
  runup: 2,         // shortest one: a neighbor is too close to charge
  shatter: 2,       // extra damage when it breaks a brace
  crash: 3,         // running into something solid
  slam: 2,          // being pushed into something solid
  charge: 4,
  dive: 8,          // the most a finisher takes, and only when that breaks the other side
  graze: 3,         // what it takes on the last beat when it couldn't
  stone: 4,         // dropped from the air
  lob: 3,           // how far from it a thrower can drop something, in hexes
  hunt: 3,          // the first beat a finisher may dive

  // attacks in place
  strike: 3,
  fury: 2,          // what a dominant one's strike gains each time it works itself up
  bite: 2,          // two bites of 1, and each wins 1 bravery
  dig: 2,           // the first beat a nimble one may come up beside somebody. Before that, nobody has fought more or less than anybody
  dash: 3,          // how far a nimble one bites in a straight line, running up to it in the same beat: half a charge, rounded up
  counter: 1,       // what a restless one takes back, once a round, from whoever hurts it from beside it. Never more, whatever else adds to a hit
  peck: 2,          // what it takes, its own side gets
  scraps: 4,        // how close a scavenger must be to snatch at whoever was just hurt

  // support
  goad: 3,          // how far a taunt reaches a beast that charges by nature, in hexes
  tease: 2,         // and any other that attacks: half, rounded up
  call: 3,          // how close a wary one has to be to one of its own to bellow, in hexes. Farther than that, it walks there first
  roar: 3,          // most that bellows can add to every hit
  mend: 2,          // recovered by a healing bellow
  low: 0.5,         // with this share of its bravery or less, a bellow heals
  worked: 3,        // most a beast can work itself up
  rouse: 2,         // worked up this much, it goes hunting on its own

  // the player in person
  pause: 2,         // the round stops before this beat, counting from 0
  prize: 3,         // bravery for being right about a wild beast
  pull: 2,          // how far one of yours can be pulled or pushed
  haul: 3,          // how far a tree or the boulder can be moved

  // the herd, while you place
  roam: 2,          // how far from where it was a wild beast may wander
};
