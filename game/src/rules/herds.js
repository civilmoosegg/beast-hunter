// Which herds a random fight may send. Chance itself stays outside the rules: whoever draws a herd asks here if it will do.
import { KINDS } from './kinds.js';
import { AREAS } from './areas.js';

const same = (a, b) => [...a].sort().join() === [...b].sort().join();
// Never all alike, someone has to be able to attack, and none of those the area leaves out for being too easy or too hard.
export const fairHerd = (herd, area) => new Set(herd).size > 1 && herd.some(k => !KINDS[k].supports) && !(AREAS[area].unfair || []).some(x => same(x, herd));
