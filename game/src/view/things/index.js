// What a tree, the boulder or a burrow can look like. Which one it gets is chance, and never means anything.
import { BURROWS } from './burrows.js';
import { STONES } from './stones.js';
import { TREES } from './trees.js';

const ROOM = [66, 84, 42, 42];      // what any burrow takes
export const LOOKS = {
  tree: Object.values(TREES), boulder: Object.values(STONES), burrow: Object.values(BURROWS).map(body => ({ body, box: ROOM })),
};
const LOW = 150;      // where there is little room over the ground, nothing is taller than this

// A look for each of these kinds. They are dealt like cards, so none comes up again before all the others have.
export function deal(kinds, { small = false, rnd = Math.random } = {}) {
  const decks = {};
  return kinds.map(kind => {
    const deck = decks[kind]?.length ? decks[kind] : decks[kind] = LOOKS[kind].filter(l => !small || !(l.tall > LOW));
    return deck.splice(Math.floor(rnd() * deck.length), 1)[0];
  });
}
