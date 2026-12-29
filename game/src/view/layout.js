// Where each hex sits in the world. The ground is seen at a slant, so rows are squashed.
export const HEX = 58, SLANT = 0.78;
export const WIDE = HEX * Math.sqrt(3);      // from the middle of one to the middle of the next
const W = WIDE, H = HEX * 1.5 * SLANT;
export const CORNERS = Array.from({ length: 6 }, (_, i) => {
  const a = Math.PI / 3 * i - Math.PI / 2;
  return [Math.cos(a) * HEX, Math.sin(a) * HEX * SLANT];
});
// The direction (as in map.next) of the neighbor across each edge. Edge i goes from corner i to the next one.
export const ACROSS = [1, 0, 5, 4, 3, 2];

// How much to enlarge something `size` world units big so it is at least `least` pixels on a small screen.
export const readable = (scale, size, least) => Math.min(2.4, Math.max(1, least / (size * scale)));

export function createLayout(map) {
  const spot = p => { const r = Math.floor(p / map.cols), c = p % map.cols; return { x: (c + (r & 1) / 2) * W, y: r * H }; };
  const spots = Array.from({ length: map.cells }, (_, p) => spot(p));
  const width = (map.cols - 0.5) * W, height = (map.rows - 1) * H;
  return {
    spot: p => spots[p], width, height,
    bounds: { left: -66, right: width + 62, top: -112, bottom: height + 62 },   // room for tall beasts at the top
    hexAt(x, y) {
      let best = -1, bd = HEX * 0.95;
      spots.forEach((s, p) => { const d = Math.hypot(s.x - x, (s.y - y) / SLANT); if (d < bd) { bd = d; best = p; } });
      return best;
    },
  };
}
