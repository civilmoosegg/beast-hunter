// How the herd differs from its default values (stats.js) in one fight: each kind in it takes, or gives, a little more, a little less, or
// the same as always. The player isn't told. It is one more thing to find out: by watching, by investigating one that is already certain,
// which just shows it, or by being broken. Only the herd differs, never the player's side.
import { STATS, gives } from './stats.js';
import { TUNE } from './tuning.js';
import { AREAS } from './areas.js';
import { LEVELS } from './levels.js';

// NOT DECIDED YET. What all of them add up to, before `harder`: above 0 the herd is stronger, and below 0 weaker. It can depend on
// how many animals there are and on the goal, but it doesn't have to make every fight fair: only the campaign has to be, see docs/decisions.md.
export const total = ({ herd, goal }) => 0;

// How much one kind can differ by, from the least to the most, before `harder`. Nothing else depends on how big these are: a fight can be given any others.
export const differences = () => Array.from({ length: 2 * TUNE.vary + 1 }, (_, i) => i - TUNE.vary);
// Every way a herd could differ, each as { restless: 2, wary: 0, dominant: 0 }. The ones that come closest to the total, and then everybody
// that attacks hits harder. It isn't hidden in the level (`wild`, in levels.js) because it is something to find out.
export function deals(herd, goal = 'break') {
  const kinds = [...new Set(herd)].filter(k => Object.keys(STATS[k]).length), sum = w => Object.values(w).reduce((a, b) => a + b, 0), aim = total({ herd, goal });
  if (!TUNE.vary || !kinds.length) return [{}];
  const all = kinds.reduce((list, k) => list.flatMap(w => differences().map(n => ({ ...w, [k]: n }))), [{}]), off = w => Math.abs(sum(w) - aim), least = Math.min(...all.map(off));
  return all.filter(w => off(w) === least).map(w => Object.fromEntries(kinds.map(k => [k, w[k] + (gives(k) ? 0 : TUNE.harder)])));
}

// Whether there is still something to find out about how this one differs. What is learned about one is true for all of its kind.
export const unread = (s, key) => { const { kind } = s.wild.find(w => w.key === key); return kind in s.shifts && !s.read[kind]; };
// Everything a kind does more or less than by default in this fight: how it differs, and what the level adds to whatever attacks.
export const beyond = (s, kind) => (kind in s.shifts ? s.shifts[kind] + (gives(kind) || s.open ? 0 : AREAS[s.area].extra ?? LEVELS[s.level].wild) : null);
// How much more or less this one does, or null while the player doesn't know it for certain. Nothing on the screen may say more than this.
export const told = (s, key) => { const { kind } = s.wild.find(w => w.key === key); return s.known[key] && s.read[kind] ? beyond(s, kind) : null; };
// The player finds out, and can't be wrong about it any more.
export function read(s, key) { const { kind } = s.wild.find(w => w.key === key); s.read[kind] = true; return beyond(s, kind); }
