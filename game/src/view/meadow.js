// Grass and flowers on a few of the empty places. They are only to look at: the rules don't know about them, and everything is drawn over them.
import { mix } from '../core/math.js';
import { FLOWERS, GRASS, bed } from './things/meadow.js';
import { stamp } from './stamp.js';

export const FEW = 0.05, MANY = 0.1;      // how many of the empty places have something, at least and at most
const CLINGS = 0.85;                        // how often the next one goes beside another, on the map where they most do
const KINDS = Object.keys(FLOWERS), GRASSES = Object.keys(GRASS), ROOM = [70, 70, 98, 36], LOW = 12;

// What grows on a map of this size: [{ hex, grass }] or [{ hex, flowers: one to three kinds }]. On some maps they are in clumps, and on others all over.
export function sow(map, rnd = Math.random) {
  const pick = list => list[Math.floor(rnd() * list.length)], free = new Set([...Array(map.cells).keys()].filter(p => !map.solid(p) && !map.burrows.includes(p)));
  const many = Math.round(free.size * mix(FEW, MANY, rnd())), clings = rnd() * CLINGS, all = [];
  while (all.length < many) {
    const beside = all.length && rnd() < clings ? map.next[pick(all).hex].filter(p => free.has(p)) : [], hex = pick(beside.length ? beside : [...free]);
    free.delete(hex);
    if (rnd() < 0.5) { all.push({ hex, grass: pick(GRASSES) }); continue; }
    const kinds = [...KINDS]; all.push({ hex, flowers: Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => kinds.splice(Math.floor(rnd() * kinds.length), 1)[0]) });
  }
  return all;
}

export function createMeadow(map, layout) {
  let all = [];
  const meadow = {
    get all() { return all; },
    // the ones at the back first
    grow() { all = sow(map).map(o => { const seed = 1 + Math.floor(Math.random() * 1e6); return { ...o, ...layout.spot(o.hex), draw: o.grass ? GRASS[o.grass](seed) : bed(o.flowers, seed) }; }).sort((a, b) => a.y - b.y); },
    draw(ctx, sees = () => true) { for (const o of all) if (sees(o.x, o.y)) { ctx.save(); ctx.translate(o.x, o.y + LOW); stamp(ctx, o.draw, ROOM); ctx.restore(); } },
  };
  meadow.grow();
  return meadow;
}
