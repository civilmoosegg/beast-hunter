// Grass and flowers on a few of the empty places. They are only to look at: the rules don't know about them, and everything is drawn over them.
import { mix } from '../core/math.js';
import { FLOWERS, GRASS, bed } from './things/meadow.js';
import { few } from './things/index.js';
import { stamp } from './stamp.js';
import { LANDS } from './lands.js';

export const FEW = 0.05, MANY = 0.1;      // how many of the empty places have something, at least and at most
const CLINGS = 0.85;                        // how often the next one goes beside another, on the map where they most do
const BOTH = ['grass', 'flowers'], KINDS = Object.keys(FLOWERS), GRASSES = Object.keys(GRASS), ROOM = [70, 70, 98, 36], LOW = 12;

// What grows on a map of this size: [{ hex, grass }] or [{ hex, flowers: one kind or two }]. The whole map keeps to one or two grasses and one or two flowers. On some maps they are in clumps, and on others all over.
// grows: what can, one of the two, both or nothing
export function sow(map, rnd = Math.random, grows = BOTH) {
  if (!grows.length) return [];
  const pick = list => list[Math.floor(rnd() * list.length)], free = new Set([...Array(map.cells).keys()].filter(p => !map.solid(p) && !map.burrows.includes(p)));
  const many = Math.round(free.size * mix(FEW, MANY, rnd())), clings = rnd() * CLINGS, grasses = few(GRASSES, rnd), kinds = few(KINDS, rnd), all = [];
  while (all.length < many) {
    const beside = all.length && rnd() < clings ? map.next[pick(all).hex].filter(p => free.has(p)) : [], hex = pick(beside.length ? beside : [...free]);
    free.delete(hex);
    const grassy = grows.length < 2 ? grows[0] === 'grass' : all.length < 2 ? !all.length : rnd() < 0.5;      // the first is grass and the second flowers, so no map with both goes without either
    all.push(grassy ? { hex, grass: pick(grasses) } : { hex, flowers: few(kinds, rnd) });
  }
  return all;
}

// Flowers around the edge of a fight's ground: [{ hex, flowers }]. No preview shows them, so they are a small surprise when it opens. taken: where something grows already
export const RIM = [4, 7];      // how many places have them, at least and at most
export const rimOf = map => [...Array(map.cells).keys()].filter(p => map.next[p].some(q => q < 0));
export function edge(map, rnd = Math.random, taken = []) {
  const pick = list => list[Math.floor(rnd() * list.length)], free = new Set(rimOf(map).filter(p => !map.solid(p) && !map.burrows.includes(p) && !taken.includes(p)));
  const many = Math.round(mix(...RIM, rnd())), clings = rnd() * CLINGS, kinds = few(KINDS, rnd), all = [];
  while (all.length < many && free.size) {
    const beside = all.length && rnd() < clings ? map.next[pick(all).hex].filter(p => free.has(p)) : [], hex = pick(beside.length ? beside : [...free]);
    free.delete(hex); all.push({ hex, flowers: few(kinds, rnd) });
  }
  return all;
}

export function createMeadow(map, layout, area) {
  let all = [];
  // a fight has the grass its preview shows, and flowers around it. Everywhere else both grow all over
  const sown = () => { const land = LANDS[area]; if (!land) return sow(map); const grass = sow(map, Math.random, land.grows); return [...grass, ...edge(map, Math.random, grass.map(o => o.hex))]; };
  const meadow = {
    get all() { return all; },
    // the ones at the back first
    grow() { all = sown().map(o => { const seed = 1 + Math.floor(Math.random() * 1e6); return { ...o, ...layout.spot(o.hex), draw: o.grass ? GRASS[o.grass](seed) : bed(o.flowers, seed) }; }).sort((a, b) => a.y - b.y); },
    draw(ctx, sees = () => true) { for (const o of all) if (sees(o.x, o.y)) { ctx.save(); ctx.translate(o.x, o.y + LOW); stamp(ctx, o.draw, ROOM); ctx.restore(); } },
  };
  meadow.grow();
  return meadow;
}
