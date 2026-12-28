// Body language by kind of beast. Swapping or adding a personality means changing one line here.
import { bison } from './bison.js';
import { restless } from './restless.js';
import { wary } from './wary.js';
import { dominant } from './dominant.js';
import { vulture } from './vulture.js';
import { dog } from './dog.js';

export const BODIES = { restless, wary, dominant, vulture, dog };
// What a kind looks like with body language switched off. A species with one personality has nothing to hide.
const PLAIN = { restless: bison, wary: bison, dominant: bison };

// `shown` is how it moves, `voice` is where its sounds come from, so each layer can be tested alone.
export const bodyOf = (kind, on = true) => ({ shown: on ? BODIES[kind] : PLAIN[kind] || BODIES[kind], voice: BODIES[kind] });
