// Every number that shapes a fight, except what each animal does by default, in stats.js, and how hard it is, in levels.js. Explained in docs/rules.md.
export const TUNE = {
  beats: 5,
  limit: 30,                      // rounds in a random battle. If the herd isn't broken by then, it is lost
  field: 3, bring: 6,             // beasts on the map, and in the team
  stay: 2,                        // rounds in a row before a beast must rest for one

  // bravery: your side, the herd
  max: [25, 28], start: [20, 24], reset: [15, 21], breaks: [3, 3],
  frail: 2,         // extra damage to frail beasts
  refill: 2,        // a side that breaks can't be hurt while it gets back what it restarts with: in this many beats, or sooner

  // attacks in a line
  reach: 5,         // longest charge, in hexes
  runup: 2,         // shortest one: a neighbor is too close to charge
  holds: 2,         // how many attacks in place, or brambles, a brace stops in a round. The last one wears it out
  shatter: 2,       // extra damage when a charge or a dive breaks a brace. A stone breaks it too, with nothing extra
  crash: 3,         // running into something solid
  slam: 2,          // being pushed into something solid
  charge: 4,        // of whoever has no charge of its own: anybody that attacks can be provoked into one
  lob: 3,           // how far from it a thrower can drop something, in hexes
  hunt: 3,          // the beat a finisher dives on in the training, where nobody breaks. In a fight, any beat will do
  glance: 0.5,      // the part of a dive that whoever slips it still takes, and of the bravery it wins. Rounded up
  grows: 4,         // how much bravery the other side has to be missing for each 1 more that its dive takes
  flees: 2,         // how far it gets away once it has landed, in hexes a beat

  // the dummy of the training
  dummy: { full: 9999, grows: 10, dive: 10 },      // more bravery than anybody could take. A finisher's dive takes 1 more for each 10 that are gone, up to 10

  // attacks in place
  dig: 2,           // the first beat a nimble one may come up beside somebody. Before that, nobody has fought more or less than anybody
  dash: 3,          // how far a nimble one bites in a straight line, running up to it in the same beat: half a charge, rounded up
  scraps: 4,        // how close a scavenger must be to snatch at whoever was just hurt
  fades: 1,         // how much less each snatch takes than the one before, in the same round. Never less than 1

  // hazards, see hazards.js
  thorns: 3,        // what a bramble takes, whoever it is
  roots: 0.3,       // how often one takes root on its way

  // random battles. How many come, how often they are any species and not only bison, how often a bramble crosses in every round, how often there is a
  // stampede instead, and the rounds that one may come in
  random: { field: 4, mixed: 0.5, bramble: 0.25, stampede: 0.25, comes: [2, 3, 4] },

  // support
  goad: 3,          // how far a taunt reaches a beast that charges by nature, in hexes
  skid: 2,          // how far past its place a flyer that was taunted down carries on, once whoever did it has stepped aside
  mocks: 2,         // how many times a cheeky one does it in a round, each at somebody else
  tease: 2,         // and any other that attacks: half, rounded up
  call: 3,          // how far a wary one's bellow is heard, in hexes. With none of its own that close, it walks to one first
  breath: 1,        // and the beats it rests after each one
  worked: 3,        // most a beast can work itself up
  rouse: 2,         // worked up this much, it goes hunting on its own

  // the player in person
  pause: 2,         // the round stops before this beat, counting from 0
  prize: 3,         // bravery for being right about what a wild beast is
  cheer: 1,         // bravery for yours in a round where you use no tool
  pull: 2,          // how far one of yours can be pulled or pushed
  haul: 3,          // how far a tree or the boulder can be moved

  // how the herd differs from its default values in each fight, see shifts.js
  vary: 1,          // the most a kind can be above or below them. With 0 it never differs, and there is nothing to find out

  // the herd, while you place
  roam: 2,          // how far from where it was a wild beast may wander
};
