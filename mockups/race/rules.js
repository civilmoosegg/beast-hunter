// The rules of the race mockup. No page and no drawing, so tools/simulate.js can play thousands of them.
// Everything is measured on the ground: x along the course, y across it. Seconds and units.
export const WIDE = 560, LEAD = 420;            // how wide the course is, and how much of it is empty at the start
const BODY = 24, SIZE = { tree: 20, boulder: 38 }, BACK = 74;      // smaller than they look, so a near miss is a miss. BACK: how far a crash throws it back
const PAST = 150, MOST = 620, LEAST = 170;      // how far a charge goes past its lure, and its limits
const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// windup: before a charge. rest: after it. Each one also has a habit of its own, below
export const RUNNERS = {
  restless: { windup: 0.24, speed: 800, rest: 0.3, itch: 1.5 },     // with no lure for this long, it charges straight ahead by itself
  wary: { windup: 0.34, speed: 780, rest: 0.3, braces: 0.7 },       // braces when a rival charges close to it: it loses time, but nobody knocks it over
  dominant: { windup: 0.42, speed: 880, rest: 0.3, horns: 0.6 },   // stops to horn a tree left standing where its charge ends, and shoves whoever it runs into
};

// Everything that makes it easier or harder. The page has a slider for each
export const EASY = { react: 1.4, errors: 0.5, helper: 0.3, reload: 0.4, aloft: 4.5, line: 1, crash: 1.2, trees: 14 };
export const NORMAL = { react: 0.9, errors: 0.34, helper: 0.5, reload: 0.6, aloft: 3.2, line: 0.75, crash: 1.6, trees: 20 };
export const HARD = { react: 0.4, errors: 0.14, helper: 0.9, reload: 0.8, aloft: 2.4, line: 0.4, crash: 2, trees: 26 };

export const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Trees and boulders, the same for both. `trees` is how many there are for every 4,000 units
export function plant(long, trees, rnd) {
  const list = [], n = Math.round(trees * (long - LEAD - 260) / 4000);
  for (let i = 0; i < n; i++) for (let tries = 0; tries < 20; tries++) {
    const p = { id: i, kind: rnd() < 0.18 ? 'boulder' : 'tree', x: LEAD + (i + rnd() * 1.4) * (long - LEAD - 300) / n, y: 34 + rnd() * (WIDE - 68), up: 0 };
    if (list.every(q => near(p, q) > 125)) { list.push(p); break; }
  }
  return list;
}

// runners: the kind of each side, 0 for the player and 1 for the rival. cfg: see NORMAL. on(event) is told what happens
export function createRace({ runners, cfg, long = 5200, rnd = Math.random, on = () => {} }) {
  const solids = plant(long, cfg.trees, rnd);
  const beasts = runners.map((kind, side) => ({ side, kind, ...RUNNERS[kind], x: 90, y: WIDE * (side ? 0.3 : 0.7), phase: 'idle', t: 0, dir: { x: 1, y: 0 }, left: 0, bored: 0, calm: 0, done: false }));
  const ships = runners.map(() => ({ lure: null, load: 0, lift: 0, held: null }));
  const race = { solids, beasts, ships, long, cfg, time: 0, winner: null };
  const go = (b, phase, t) => { b.phase = phase; b.t = t; };

  // The first thing in the way of whoever goes `far` from here, and how far it gets
  race.trace = (from, dir, far, soon = 0) => {
    let best = null, at = far;
    for (const s of solids) {
      if (s.up > soon) continue;
      const dx = s.x - from.x, dy = s.y - from.y, along = dx * dir.x + dy * dir.y, r = BODY + SIZE[s.kind], off = Math.abs(dx * dir.y - dy * dir.x);
      if (along < 0 || off > r) continue;
      const d = Math.max(0, along - Math.sqrt(r * r - off * off));
      if (d < at) { at = d; best = s; }
    }
    return { hit: best, far: at };
  };
  // Where a beast will be when it can charge again
  race.next = b => (b.phase === 'charge' ? { x: b.x + b.dir.x * b.left, y: clamp(b.y + b.dir.y * b.left, 0, WIDE) } : { x: b.x, y: b.y });
  // The charge it would make from `from` at a lure there: { dir, far }
  race.aim = (from, to) => { const d = near(from, to) || 1; return { dir: { x: (to.x - from.x) / d, y: (to.y - from.y) / d }, far: clamp(d + PAST, LEAST, MOST) }; };

  // --- what a ship can do ---
  race.lure = (side, x, y) => {
    const s = ships[side]; if (s.load > 0 || race.winner !== null) return false;
    s.lure = { x: clamp(x, 0, long + 260), y: clamp(y, 12, WIDE - 12) }; s.load = cfg.reload; on({ is: 'lure', side, ...s.lure }); return true;
  };
  race.lift = (side, solid) => {
    const s = ships[side]; if (s.lift > 0 || race.winner !== null) return false;
    if (solid.kind !== 'tree') { on({ is: 'heavy', side, solid }); return false; }
    if (solid.up > 0) return false;
    if (s.held?.up > 0 && s.held.up < 1e6) s.held.up = Math.min(s.held.up, 0.12);      // one at a time, so the other one comes down
    solid.up = cfg.aloft; s.held = solid; s.lift = 0.5; on({ is: 'lift', side, solid }); return true;
  };

  function charge(b, dir, far) { b.dir = dir; b.left = far; b.bored = 0; go(b, 'charge', 9); on({ is: 'charge', side: b.side }); }
  function daze(b, t, why, from) { b.left = 0; ships[b.side].lure = null; go(b, 'dazed', t); on({ is: 'dazed', side: b.side, why, from, t }); }      // it forgets the lure, or it would run into the same tree again
  function finish(b) {
    const tree = b.horns && solids.find(s => s.kind === 'tree' && !s.up && near(s, b) < 105);
    if (tree && tree !== b.horned) { b.horned = tree; go(b, 'horn', b.horns); on({ is: 'horn', side: b.side, solid: tree }); } else { go(b, 'rest', b.rest); on({ is: 'stop', side: b.side }); }
  }

  function act(b, dt) {
    const ship = ships[b.side], lure = ship.lure;
    b.t -= dt; b.calm -= dt;
    if (b.phase === 'charge') {
      const step = Math.min(b.left, b.speed * dt), { hit, far } = race.trace(b, b.dir, step);
      b.x += b.dir.x * far; b.y = clamp(b.y + b.dir.y * far, 0, WIDE); b.left -= step;
      if (lure && near(b, lure) < 46) { ship.lure = null; on({ is: 'taken', side: b.side, ...lure }); }
      if (b.x >= long) { b.done = true; b.left = 240; go(b, 'done', 0); if (race.winner === null) { race.winner = b.side; on({ is: 'won', side: b.side }); } return; }
      if (hit) { b.x = Math.max(0, b.x - b.dir.x * BACK); b.y = clamp(b.y - b.dir.y * BACK, 0, WIDE); if (hit.kind === 'tree') hit.up = Infinity; on({ is: 'crash', side: b.side, solid: hit });      // the tree falls, so whoever comes behind finds the way open
        return daze(b, cfg.crash, 'crash'); }
      if (b.left <= 0) finish(b);
      return;
    }
    if (b.phase === 'done') { const step = Math.min(b.left, b.speed * dt * Math.max(0.15, b.left / 240)); b.x += step; b.left -= step; return; }      // runs on for a bit
    if (b.phase === 'idle') {
      if (lure) { go(b, 'windup', b.windup); return on({ is: 'windup', side: b.side, t: b.windup, x: lure.x }); }
      b.bored += dt;
      if (b.itch && b.bored > b.itch) charge(b, { x: 1, y: 0 }, 360);
      return;
    }
    if (b.t > 0 || b.phase === 'done') return;
    if (b.phase === 'windup' && lure) { const { dir, far } = race.aim(b, lure); return charge(b, dir, far); }
    go(b, 'idle', 0); b.bored = 0;
  }

  function meet(a, b, dt) {
    if (a.done || b.done) return;
    for (const [r, o] of [[a, b], [b, a]]) {      // the wary one sees it coming
      if (!o.braces || r.phase !== 'charge' || o.phase === 'charge' || o.phase === 'dazed' || o.phase === 'brace' || o.calm > 0) continue;
      const dx = o.x - r.x, dy = o.y - r.y, along = dx * r.dir.x + dy * r.dir.y;
      if (along > 0 && along < Math.min(r.left, 300) && Math.abs(dx * r.dir.y - dy * r.dir.x) < 85) { go(o, 'brace', o.braces); o.calm = 3; on({ is: 'brace', side: o.side }); }
    }
    const d = near(a, b); if (d > 58) return;
    const push = (o, by, dy) => { o.y = clamp(o.y + dy * by, 0, WIDE); }, away = a.y >= b.y ? 1 : -1;
    const [ca, cb] = [a, b].map(o => o.phase === 'charge');
    if (ca !== cb) {
      const [r, o] = ca ? [a, b] : [b, a];
      if ((o.x - r.x) * r.dir.x + (o.y - r.y) * r.dir.y > 0) {
        on({ is: 'bump', side: r.side });
        if (o.phase === 'brace') daze(r, cfg.crash * 0.6, 'brace', o);
        else { if (o.phase !== 'dazed') daze(o, 0.9, 'bump', r); push(o, 46, o === a ? away : -away); r.left = Math.min(r.left, 90); }
      }
    } else if (ca && cb && a.calm < 2 && b.calm < 2) {      // side by side: they shove each other, and the dominant one doesn't give way
      on({ is: 'bump', side: 0 });
      for (const [o, r, s] of [[a, b, away], [b, a, -away]]) { if (r.horns && !o.horns) daze(o, 0.7, 'bump', r); else push(o, 34, s); o.calm = 2.5; }
    }
    push(a, 90 * dt, away); push(b, 90 * dt, -away);
  }

  race.step = dt => {
    race.time += dt;
    for (const s of ships) { s.load = Math.max(0, s.load - dt); s.lift = Math.max(0, s.lift - dt); }
    for (const s of solids) if (s.up > 0 && s.up < 1e6) {
      s.up -= dt;
      if (s.up <= 0) { if (beasts.some(b => near(b, s) < BODY + SIZE.tree + 6)) s.up = 0.05; else { s.up = 0; on({ is: 'drop', solid: s }); } }      // never on top of anybody
    }
    for (const b of beasts) act(b, dt);
    meet(beasts[0], beasts[1], dt);
  };
  return race;
}

// Plays one side. It has the same lures and the same lifts as the player: what changes is how fast it answers and how often it doesn't look.
// how: { react, errors, helper } helper: how often it lifts a tree that is in its way
export function createPilot(race, side, how, rnd = Math.random) {
  let think = 0;
  return dt => {
    const b = race.beasts[side], ship = race.ships[side];
    if (b.done || ship.lure || ship.load > 0 || b.phase === 'dazed' && b.t > 0.4) { think = how.react * (0.7 + rnd() * 0.6); return; }
    if ((think -= dt) > 0) return;
    const from = race.next(b), blind = rnd() < how.errors, options = [];
    for (let a = -80; a <= 80; a += 8) for (const d of [240, 340, 460]) {
      const r = a * Math.PI / 180, to = { x: from.x + Math.cos(r) * d, y: from.y + Math.sin(r) * d };
      if (to.y < 20 || to.y > WIDE - 20) continue;
      const { dir, far } = race.aim(from, to), { hit, far: got } = race.trace(from, dir, far, 0.9), end = from.y + dir.y * far;
      const other = race.beasts[1 - side], crowded = Math.hypot(other.x - to.x, other.y - to.y) < 80;
      options.push({ to, hit, worth: dir.x * got - (hit ? 420 : 0) - (crowded ? 60 : 0) - (end < 0 || end > WIDE ? 60 : 0) + rnd() * 30, free: dir.x * far });
    }
    if (!options.length) return void race.lure(side, from.x + 260, WIDE / 2);
    let best = options.reduce((p, q) => (q.worth > p.worth ? q : p));
    // straight on, with a tree in the way: take it away, or don't even see it
    const ahead = options.reduce((p, q) => (q.free > p.free ? q : p));
    if (blind) best = ahead;
    else if (ahead.hit?.kind === 'tree' && ahead.free > best.worth + 60 && rnd() < how.helper && race.lift(side, ahead.hit)) best = ahead;
    race.lure(side, best.to.x, best.to.y);
  };
}
