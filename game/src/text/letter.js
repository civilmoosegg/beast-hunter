// Wild beasts have a letter instead of a name, the same in every language.
export const letter = key => 'ABCD'[+key[1]];
export const wild = key => key[0] === 'e';
