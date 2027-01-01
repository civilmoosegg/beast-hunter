// Which herds may be sent. Chance itself stays outside the rules: whoever draws a herd asks here if it will do.
import { KINDS } from './kinds.js';
import { AREAS } from './areas.js';
import { TUNE } from './tuning.js';

// What a wild one could be, for whoever has to name it: those that live in the area, or else all of its species.
export const mayBe = (area, kind) => (AREAS[area].wild.includes(kind) ? AREAS[area].wild : Object.keys(KINDS).filter(k => KINDS[k].species === KINDS[kind].species && !KINDS[k].spars));
// In a random battle, any that isn't all alike and has someone who can attack. It may be one that can't be beaten, see docs/decisions.md.
export const canCome = herd => new Set(herd).size > 1 && herd.some(k => !KINDS[k].supports);
// A random battle, as { herd, hazard }. Now and then its herd is any species and not only the ones of the area, and now and then something
// crosses the map: a bramble in every round, or a stampede in one of them. Never both.
export function anyBattle(area, rand) {
  const any = l => l[Math.floor(rand() * l.length)], { field, mixed, bramble, stampede, comes } = TUNE.random;
  const kinds = rand() < mixed ? Object.keys(KINDS) : AREAS[area].wild, luck = rand(); let herd;
  do herd = Array.from({ length: field }, () => any(kinds)); while (!canCome(herd));
  return { herd, hazard: luck < bramble ? { brambles: 1 } : luck < bramble + stampede ? { stampede: any(comes) } : {} };
}
