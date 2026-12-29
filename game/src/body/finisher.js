// Patient. The weaker the other side is, the lower it circles: a low finisher is a warning.
import { vulture, circling } from './vulture.js';

export const finisher = { ...vulture, float: circling(82, 40) };
