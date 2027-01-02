// Small questions about the map that both a round and the marks on the map ask, so the two can never disagree.
import { TUNE } from './tuning.js';

export const SIDEWAYS = [1, 5, 2, 4];     // where a beast steps when something comes straight at it, best first

// What `f` would run into if it charged `u` at a hex and `u` stepped aside: 2 for one of its own, 1 for a tree or the boulder, 0 for nothing.
// null if it wouldn't charge, or if `u` had nowhere to step.
// unitAt: who stands on a hex, if anyone    far: from how far it hears a taunt    room: whether `u` could step onto a hex
export function wreck(map, unitAt, f, p, u, far, room) {
  const { next, solid } = map, l = map.line(f.pos, p), open = q => q >= 0 && !solid(q) && (!unitAt(q) || unitAt(q) === u);
  if (!l || l.path.length < TUNE.runup || l.path.length > far || !l.path.every(open) || !SIDEWAYS.some(k => room(next[p][(l.d + k) % 6]))) return null;
  let left = Math.max(TUNE.reach + (f.span || 0) - l.path.length, 2);
  for (let q = next[p][l.d]; q >= 0 && left-- > 0; q = next[q][l.d]) { if (solid(q)) return 1; const t = unitAt(q); if (t && t !== u) return t.side === f.side ? 2 : 0; }
  return 0;
}
// The same for `f` in the air, that dives at whoever taunts it and skids on a little past where they were.
export function swoop(map, unitAt, f, p, u, far, room) {
  const { next, solid } = map, l = map.line(f.pos, p);
  if (!l || l.path.length < TUNE.runup || l.path.length > far || !SIDEWAYS.some(k => room(next[p][(l.d + k) % 6]))) return null;
  for (let q = next[p][l.d], left = TUNE.skid; q >= 0 && left-- > 0; q = next[q][l.d]) { if (solid(q)) return 1; const t = unitAt(q); if (t && t !== u) return t.side === f.side ? 2 : 0; }
  return 0;
}
// Every hex beside a tree or the boulder.
export const shelters = map => map.next.flatMap((near, p) => (!map.solid(p) && near.some(q => q >= 0 && map.solid(q)) ? [p] : []));
