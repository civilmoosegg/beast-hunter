// What a tree, a boulder or a burrow can look like. Which one it gets is chance, and never means anything.
import { BURROWS, caved } from './burrows.js';
import { STONES } from './stones.js';
import { TREES } from './trees.js';

const ROOM = [66, 84, 42, 42];      // what any burrow takes
// The same stone, only smaller: the first thing to break in the stampede
const TINY = 0.56, tiny = l => { const less = draw => c => { c.save(); c.scale(TINY, TINY); draw(c); c.restore(); }; return { ...l, box: l.box.map(n => n * TINY), tall: l.tall * TINY, half: l.half * TINY, ground: less(l.ground), body: less(l.body) }; };
export const LOOKS = {
  tree: Object.values(TREES), boulder: Object.values(STONES), burrow: Object.values(BURROWS).map(body => ({ body, box: ROOM })), stone: ['plain', 'granite', 'mossy', 'split'].map(k => tiny(STONES[k])),
};
export const CAVED = { body: caved, box: ROOM };
const LOW = 150;      // where there is little room over the ground, nothing is taller than this

// One or two of a list, by chance. A map keeps to so few of each thing that it looks like a bouquet, and not like a bit of everything.
export function few(list, rnd = Math.random) { const left = [...list]; return Array.from({ length: Math.min(left.length, 1 + Math.floor(rnd() * 2)) }, () => left.splice(Math.floor(rnd() * left.length), 1)[0]); }

// A look for each of these, all on the same map: one or two for each kind, and with two there are as many of one as of the other.
// of: the looks a kind can have there
export function deal(kinds, { small = false, rnd = Math.random, of = kind => LOOKS[kind] } = {}) {
  const picked = {}, decks = {};
  return kinds.map(kind => {
    picked[kind] ??= few(of(kind).filter(l => !small || !(l.tall > LOW)), rnd);
    const deck = decks[kind]?.length ? decks[kind] : decks[kind] = [...picked[kind]];
    return deck.splice(Math.floor(rnd() * deck.length), 1)[0];
  });
}
