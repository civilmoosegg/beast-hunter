// The lane a herd runs along: straight, at any of 72 angles, and three columns wide. Everything about where it is on a map, for the
// stampede (stampede.js) and for the one that crosses a fight (hazards.js).
// A lane is { way, mid }: which of the 72 ways it runs, and how far to the side its middle is.
export const WAYS = 72, HALF = 1.5, NEAR = 1e-9;
const TURNS = Array.from({ length: WAYS }, (_, i) => ({ c: Math.cos(i * 2 * Math.PI / WAYS), s: Math.sin(i * 2 * Math.PI / WAYS) }));

const made = {};
// Lanes don't care what stands on a map, only how big it is
export const lanesOn = ({ cols, rows }) => made[`${cols} ${rows}`] ??= build(cols, rows);
function build(cols, rows) {
  const cells = cols * rows;
  // A place on the ground. Hexes are one apart, and every other row is half of one to the right
  const spot = p => { const r = Math.floor(p / cols); return { x: p % cols + (r & 1) / 2, y: r * Math.sqrt(3) / 2 }; };
  const SPOTS = Array.from({ length: cells }, (_, p) => spot(p));
  // how far to the side a place is, for each of the ways, and how far along
  const across = (p, i) => SPOTS[p].y * TURNS[i].c - SPOTS[p].x * TURNS[i].s, along = (lane, p) => SPOTS[p].x * TURNS[lane.way].c + SPOTS[p].y * TURNS[lane.way].s;
  // which of its columns a place is in, 0, 1 or 2, or -1 outside
  const columnOf = (lane, p) => { const d = across(p, lane.way) - lane.mid; return Math.abs(d) > HALF + NEAR ? -1 : Math.max(0, Math.min(2, Math.round(d) + 1)); };
  // where it begins and ends on the map
  const ends = lane => { let from = Infinity, to = -Infinity; for (let p = 0; p < cells; p++) if (columnOf(lane, p) >= 0) { from = Math.min(from, along(lane, p)); to = Math.max(to, along(lane, p)); } return { from, to }; };
  return {
    spot, across, along, columnOf, ends,
    // and back: the place on the ground that is so far along a lane and so far to the side of its middle
    ground(lane, at, side = 0) { const w = TURNS[lane.way], a = lane.mid + side; return { x: at * w.c - a * w.s, y: at * w.s + a * w.c }; },
    // the column a place is closest to, also outside of the lane
    nearest: (lane, p) => Math.max(0, Math.min(2, Math.round(across(p, lane.way) - lane.mid) + 1)),
    // where the herd comes in: just before the first place of the lane that is on the map
    mouth: lane => ends(lane).from - 0.5,
  };
}
