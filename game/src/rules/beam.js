// The shot of the dummy, in the match against the rival ship: what it can look like, whom it reaches and what stops it.
// It leaves the dummy at any of 72 angles. A shot is { shape, way }. Shapes:
//   line   straight, two columns wide, and a tree or a rock stops the column it stands in
//   star   three thin ones at once, as far from each other as they can be
//   fan    a sixth of everything around it
//   half   half of everything around it
// Whoever is right behind a tree or a rock is safe from the last three, so one close to the dummy covers more than one animal.
import { WAYS, lanesOn } from './lane.js';

export const SHAPES = ['line', 'star', 'fan', 'half'];
const TURN = 2 * Math.PI / WAYS, OPENS = { fan: Math.PI / 6, half: Math.PI / 2 }, COVER = 0.55, NEAR = 1e-9;      // COVER: how far to the side of it a tree or a rock still covers
const made = {};

// The middle of the places that the dummy takes up, where its shots leave from
const middle = (spot, body) => { const l = body.map(spot); return { x: l.reduce((n, a) => n + a.x, 0) / l.length, y: l.reduce((n, a) => n + a.y, 0) / l.length }; };
// Every shot of a shape from there. body: the places it takes up. Each has reach, a Map from each place it gets to, to the places where something would stop it before that
export function shotsFrom({ cols, rows }, body, shape, wide) { return made[`${cols} ${rows} ${body} ${shape} ${wide}`] ??= build({ cols, rows }, body, shape, wide); }
function build({ cols, rows }, body, shape, wide) {
  const { spot } = lanesOn({ cols, rows }), o = middle(spot, body), cells = [...Array(cols * rows).keys()], P = cells.map(p => { const a = spot(p); return { x: a.x - o.x, y: a.y - o.y }; }), far = P.map(q => Math.hypot(q.x, q.y));
  const rel = (p, a) => ({ along: P[p].x * Math.cos(a) + P[p].y * Math.sin(a), side: P[p].y * Math.cos(a) - P[p].x * Math.sin(a) });
  const behind = cells.map(p => cells.filter(q => { if (q === p || body.includes(q) || far[q] >= far[p]) return false; const along = (P[q].x * P[p].x + P[q].y * P[p].y) / far[p], side = (P[q].x * P[p].y - P[q].y * P[p].x) / far[p]; return along > 0 && Math.abs(side) <= COVER; }));
  return Array.from({ length: shape === 'star' ? WAYS / 3 : WAYS }, (_, way) => {
    const reach = new Map(), turn = way * TURN;
    if (shape === 'line') {
      const columns = Array.from({ length: wide }, () => []);
      for (const p of cells) { if (body.includes(p)) continue; const { along, side } = rel(p, turn); if (along > 0.1 && Math.abs(side) <= wide / 2 + NEAR) columns[Math.min(wide - 1, Math.floor(side + wide / 2 + NEAR))].push([along, p]); }
      for (const l of columns) { l.sort((a, b) => a[0] - b[0]); l.forEach(([, p], i) => reach.set(p, l.slice(0, i).map(x => x[1]))); }
    } else for (const p of cells) {
      if (body.includes(p)) continue;
      const inside = shape === 'star' ? [0, 1, 2].some(k => { const { along, side } = rel(p, turn + k * 2 * Math.PI / 3); return along > 0.1 && Math.abs(side) <= 0.5 + NEAR; }) : (({ along, side }) => Math.abs(Math.atan2(side, along)) <= OPENS[shape] + NEAR)(rel(p, turn));
      if (inside) reach.set(p, behind[p]);
    }
    return { shape, way, wide, reach };
  });
}

// at: everybody who can be hit, as [{ side, pos }]. solid(p): whether something stands there
export const caught = (shot, solid, at) => at.filter(u => { const by = shot.reach.get(u.pos); return by && !by.some(solid); });
// the trees and rocks that it runs into, and not those behind them
export const struck = (shot, solids) => solids.filter(p => shot.reach.has(p) && !shot.reach.get(p).some(q => solids.includes(q)));
// Which one it takes. against: the side it has been tazed against. Without one it goes for both teams: as many as it can of the one it hits less, then as
// many as it can, and then on a tie whoever is `next`, which changes every round
export function aim(shots, solid, at, against = null, next = 0) {
  let best = null, top = -Infinity;
  for (const shot of shots) {
    const hits = caught(shot, solid, at), a = hits.filter(u => u.side === 0).length, b = hits.length - a, its = against === 0 ? a : b;
    const score = against === null ? 1000 * Math.min(a, b) + 10 * (a + b) + (next ? b : a) : 10 * its - (a + b - its);
    if (score > top) { top = score; best = shot; }
  }
  return best;
}

// The ground a shot covers, to be drawn: shapes made of points, as far from the dummy as they are, in places. far: how long it is with nothing in the way
export function outline({ shape, way, wide }, { cols, rows }, body, solids, far) {
  const { spot } = lanesOn({ cols, rows }), o = middle(spot, body), S = solids.map(p => { const a = spot(p); return { x: a.x - o.x, y: a.y - o.y }; }), turn = way * TURN;
  // how far something goes at an angle, when what stops it stands up to `left` and `right` to the side of that
  const stops = (a, left, right) => Math.min(far, ...S.map(q => ({ along: q.x * Math.cos(a) + q.y * Math.sin(a), side: q.y * Math.cos(a) - q.x * Math.sin(a) })).filter(q => q.along > 0.1 && q.side >= left && q.side <= right).map(q => q.along));
  const at = (a, along, side) => ({ x: along * Math.cos(a) - side * Math.sin(a), y: along * Math.sin(a) + side * Math.cos(a) }), bar = (a, left, right, long) => [at(a, 0, left), at(a, long, left), at(a, long, right), at(a, 0, right)];
  if (shape === 'line') return Array.from({ length: wide }, (_, i) => { const left = i - wide / 2; return bar(turn, left, left + 1, stops(turn, left - (i ? 0 : NEAR), left + 1 - (i < wide - 1 ? 1e-6 : -NEAR))); });
  if (shape === 'star') return [0, 1, 2].map(k => { const a = turn + k * 2 * Math.PI / 3; return bar(a, -0.5, 0.5, stops(a, -COVER, COVER)); });
  const n = Math.round(OPENS[shape] * 2 * 180 / Math.PI);
  return [[{ x: 0, y: 0 }, ...Array.from({ length: n + 1 }, (_, i) => { const a = turn - OPENS[shape] + i * 2 * OPENS[shape] / n; return at(a, stops(a, -COVER, COVER), 0); })]];
}
