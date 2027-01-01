// What each kind of beast is. To add one: a line here and in stats.js, a file in habits/, a body in src/body/
// and, for a new species, a rig in src/view/rigs/. The tests say what is missing.
import { restless } from './habits/restless.js';
import { wary } from './habits/wary.js';
import { dominant } from './habits/dominant.js';
import { finisher } from './habits/finisher.js';
import { scavenger } from './habits/scavenger.js';
import { nimble } from './habits/nimble.js';
import { territorial } from './habits/territorial.js';
import { cheeky } from './habits/cheeky.js';
import { thrower } from './habits/thrower.js';
import { dummy } from './habits/dummy.js';
import { sparring } from './habits/sparring.js';
import { STATS } from './stats.js';
import { besides } from './besides.js';

// order: who acts first in a beat                            charges: attacks in a line along the ground, so a taunt works on it from farther away
// evades: slips the first attack in a line each round, or with 'taunt', the first one after each time it mocks somebody
// braces: stops a few attacks in place, unless a line breaks it first
// dashes: runs up to somebody in a straight line and bites in the same beat, half as far as a charge
// leaps: jumps over whatever rolls along the ground, every time, see hazards.js
// flies: starts the round out of reach                       burrows: escapes through burrows
// hovers: moves over everything, but within reach            snatches: adds a hit whenever something near it is hurt
// frail: takes more damage                                   supports: never attacks first, so nothing provokes it
// rages: after a round without landing an attack it charges in its next one
// answers: once a round, hits back at whoever hurts it from beside it
// steady: it is never dazed. Each time it would be, it loses one of its work-ups instead
// firm: nothing moves it, and nothing that happens to it changes its turn
// spars: nobody goes for it but whoever has to mock somebody, nothing hurts it, and its side wins and loses nothing with what it does
export const KINDS = besides({
  restless: { species: 'bison', order: 0, charges: true, answers: true, habit: restless },
  dominant: { species: 'bison', order: 1, rages: true, steady: true, habit: dominant },
  wary: { species: 'bison', order: 2, braces: true, supports: true, habit: wary },
  nimble: { species: 'dog', order: 3, dashes: true, evades: true, leaps: true, burrows: true, frail: true, habit: nimble },
  territorial: { species: 'dog', order: 4, habit: territorial },
  cheeky: { species: 'dog', order: 5, evades: 'taunt', supports: true, frail: true, habit: cheeky },
  finisher: { species: 'vulture', order: 6, flies: true, habit: finisher },
  scavenger: { species: 'vulture', order: 7, hovers: true, snatches: true, supports: true, habit: scavenger },
  thrower: { species: 'vulture', order: 8, habit: thrower },
}, {
  // only in the training, and the giant one only in the match against the rival ship
  dummy: { species: 'dummy', order: 9, supports: true, firm: true, habit: dummy },
  giant: { species: 'giant', order: 9, supports: true, firm: true, habit: dummy },
  sparring: { species: 'dog', order: -1, charges: true, spars: true, habit: sparring },
});

// The beasts you own.
export const ROSTER = [
  { id: 'r', kind: 'restless' }, { id: 'w', kind: 'wary' }, { id: 'd', kind: 'dominant' },
  { id: 'v', kind: 'finisher' }, { id: 's', kind: 'scavenger' }, { id: 't', kind: 'thrower' },
  { id: 'p1', kind: 'nimble' }, { id: 'p2', kind: 'territorial' }, { id: 'p3', kind: 'cheeky' },
];
export const kindOf = id => ROSTER.find(b => b.id === id).kind;
// Whether it goes for others in a line right now: some always do, and some only while they are enraged.
export const charges = (s, key, kind) => !!(KINDS[kind].charges || s.raging[key]);
// How much harder a beast hits after working itself up `times` times.
export const boost = (kind, times) => times * (STATS[kind].fury ?? 0);
