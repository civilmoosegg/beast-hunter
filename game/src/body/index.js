// Body language by kind of beast. Swapping or adding a personality means changing one line here.
import { bison } from './bison.js';
import { restless } from './restless.js';
import { wary } from './wary.js';
import { dominant } from './dominant.js';
import { vulture } from './vulture.js';
import { finisher } from './finisher.js';
import { scavenger } from './scavenger.js';
import { thrower } from './thrower.js';
import { dog } from './dog.js';
import { territorial } from './territorial.js';
import { cheeky } from './cheeky.js';
import { dummy } from './dummy.js';
import { giant } from './giant.js';
import { sparring } from './sparring.js';

export const BODIES = { restless, wary, dominant, finisher, scavenger, thrower, nimble: dog, territorial, cheeky, dummy, giant, sparring };
// What a kind looks like with body language switched off.
const PLAIN = { restless: bison, wary: bison, dominant: bison, finisher: vulture, scavenger: vulture, thrower: vulture, territorial: dog, cheeky: dog };

// `shown` is how it moves, `voice` is where its sounds come from, so each layer can be tested alone.
export const bodyOf = (kind, on = true) => ({ shown: on ? BODIES[kind] : PLAIN[kind] || BODIES[kind], voice: BODIES[kind] });
