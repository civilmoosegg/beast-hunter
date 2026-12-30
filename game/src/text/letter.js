import { KINDS } from '../rules/index.js';

// Wild beasts have a letter instead of a name, the same in every language.
export const letter = key => 'ABCDEFGHI'[+key[1]];
// Which species each of them is, which anybody can see. The fight says it when it begins.
const seats = {};
export const seat = wild => wild.forEach(w => { seats[w.key] = KINDS[w.kind].species; });
export const speciesOf = key => seats[key] ?? 'bison';
export const wild = key => key[0] === 'e';
