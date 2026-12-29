// Which herds may be sent. Chance itself stays outside the rules: whoever draws a herd asks here if it will do.
import { KINDS } from './kinds.js';
import { AREAS } from './areas.js';

const same = (a, b) => [...a].sort().join() === [...b].sort().join();
// In a random battle, any that isn't all alike and has someone who can attack. It may be one that can't be beaten, see docs/decisions.md.
export const canCome = herd => new Set(herd).size > 1 && herd.some(k => !KINDS[k].supports);
// In the campaign, and in the averages the game is balanced with, none of those that are too easy, too hard or too slow.
export const fairHerd = (herd, area) => canCome(herd) && !(AREAS[area].unfair || []).some(x => same(x, herd));
