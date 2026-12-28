// What each kind of beast is. To add one: a line here, a file in habits/, a body in src/body/
// and, for a new species, a rig in src/view/rigs/. The tests say what is missing.
import { restless } from './habits/restless.js';
import { wary } from './habits/wary.js';
import { dominant } from './habits/dominant.js';
import { vulture } from './habits/vulture.js';
import { dog } from './habits/dog.js';

// order: who acts first in a beat   dodges: slips the first hit each round   stubborn: ignores Hold and the wait in Bait
// flies: out of reach               frail: takes more damage                 burrows: escapes through burrows
// back: hexes it can retreat        pierces: its charge ignores guards and natural dodges
export const KINDS = {
  restless: { species: 'bison', order: 0, back: 3, stubborn: true, habit: restless },
  dominant: { species: 'bison', order: 1, back: 2, pierces: true, habit: dominant },
  wary: { species: 'bison', order: 2, back: 2, dodges: true, habit: wary },
  dog: { species: 'dog', order: 3, back: 2, dodges: true, frail: true, burrows: true, habit: dog },
  vulture: { species: 'vulture', order: 4, back: 2, flies: true, stubborn: true, habit: vulture },
};

// The beasts you own.
export const ROSTER = [
  { id: 'r', kind: 'restless' }, { id: 'w', kind: 'wary' }, { id: 'd', kind: 'dominant' },
  { id: 'v', kind: 'vulture' }, { id: 'p1', kind: 'dog' }, { id: 'p2', kind: 'dog' },
];
export const kindOf = id => ROSTER.find(b => b.id === id).kind;
