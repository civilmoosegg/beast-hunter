// Every number that shapes a fight. Explained in docs/rules.md.
export const TUNE = {
  max: 20, start: 16, reset: 12, breaks: 3, beats: 5, limit: 8,
  wild: 1,      // extra damage from wild beasts
  seen: 2,      // extra damage when you repeat a plan
  crash: 4,     // running into something solid
  slam: 2,      // being pushed into something solid
  clear: 3,     // recovered by Stay clear
  hold: 2,      // recovered by Hold
  breath: 3,    // recovered by the herd each round
  brace: 3,     // damage taken off by bracing
  frail: 2,     // extra damage to frail beasts
  bait: 2,      // extra damage on the late beats of Bait
  roar: 3,      // most a bellow can add
  worked: 3,    // most the boulder can add
  restless: 4, wary: 4, dominant: 5, dive: 0.6,
  reach: 5,     // longest charge, in hexes
};
