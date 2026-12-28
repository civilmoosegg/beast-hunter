// The only door into the rules. Everything outside this folder imports from here,
// and nothing in here knows that a screen or a speaker exists.
export { TUNE } from './tuning.js';
export { KINDS, ROSTER, kindOf } from './kinds.js';
export { AREAS } from './areas.js';
export { mapOf } from './map.js';
export { newFight, resting, canPlace, threatened } from './fight.js';
export { playRound, PLANS } from './round.js';
