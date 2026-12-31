// The bison run. Two bison run laps of the same loop of bare stone, each on a line of its own. The two ships drag things out of
// their way or into the other's, grow grass on their line, and throw brambles at the other bison. Seconds and units: x along the loop, y across it. No chance here: it is handed in as `rnd`.
// A bison's x is all the way it has run, and a thing's is where it lies on the loop, from 0 to lap.
export const RACE = {
  lap: 3600, laps: 3, wide: 490,
  lines: [310, 130],          // where each one runs, across the course: 0 is yours and 1 the rival's
  speed: 230, up: 2.2,        // how fast a bison runs on stone, and how much of that it gets back each second once it is on its feet
  body: 24,                   // half of how wide a bison is, across
  bramble: 9,                 // seconds until there is another one to throw
};
// Hooves do better on grass, and it wilts behind them. cell: how long each patch is. full: how many patches a ship can grow at once, and back: how many it
// gets back each second. faster: how much faster a bison runs on it. The one behind gets more, up to `most`, once it is `far` behind
export const GRASS = { cell: 40, full: 12, back: 1.4, faster: 0.2, most: 0.8, far: 600 };
// It is thrown onto the other's line and rolls to its bison. Behind it, it always gets there. In front, it comes slowly and can be
// moved. near: never closer than this, behind and in front. air: how long it flies first
export const BRAMBLE = { kind: 'bramble', r: 24, drag: 430, daze: 0.9, big: false, behind: 540, ahead: 90, near: [280, 480], air: 0.45 };
// Everything that can be in the way. r: how much ground it takes. drag: how fast a beam can pull it. daze: what running into it costs
export const THINGS = {
  pile: { r: 22, drag: 430, daze: 0.9, big: false },
  pebble: { r: 21, drag: 390, daze: 0.9, big: false },
  log: { r: 36, drag: 95, daze: 2, big: true },
  rock: { r: 40, drag: 75, daze: 2, big: true },
};
// What each bison does better than a plain one, and no screen says it. up: how much of the time it stays dazed. rally: how much faster still
// it runs on grass, once it has bellowed. kick: the first time a bramble from behind gets to it, how many seconds it sends it back for and how fast.
// Then it comes again, and that time it lands
export const EDGES = {
  dominant: { up: 0.85 },
  wary: { rally: 0.16 },
  restless: { kick: { time: 0.9, speed: 150 } },
};
// How the rival plays. think: seconds it takes to react. miss: how often it doesn't see what is coming.
// spite: seconds between one thing it puts in your way and the next. bramble: seconds until it has another one,
// and dodge: how often it gets one of yours off its line, when it comes from the front.
// grow: how often it thinks of growing grass when it can
export const RIVALS = {
  easy: { think: 0.9, miss: 0.3, spite: 14, bramble: 18, dodge: 0.4, grow: 0.12 },
  normal: { think: 0.6, miss: 0.18, spite: 6, bramble: 13, dodge: 0.65, grow: 0.4 },
  hard: { think: 0.25, miss: 0.05, spite: 3, bramble: 9, dodge: 0.95, grow: 1 },
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mod = (v, n) => ((v % n) + n) % n;
// the shortest way round the loop from one spot to another, so `d` of one lap is 0
export const along = d => mod(d + RACE.lap / 2, RACE.lap) - RACE.lap / 2;
const apart = (a, b) => Math.hypot(along(a.x - b.x), a.y - b.y);

// Both lines get the same sizes at about the same places, so neither is luckier. Between and around them lie a few spare ones
export function course(rnd) {
  const all = [], pick = big => (big ? (rnd() < 0.5 ? 'log' : 'rock') : rnd() < 0.5 ? 'pile' : 'pebble');
  const put = (kind, x, y) => {
    const t = { id: all.length, kind, ...THINGS[kind], x, y: clamp(y, 24, RACE.wide - 24), gone: false, moves: 0 };
    if (all.every(o => apart(o, t) > o.r + t.r + 26)) all.push(t);
  };
  for (let x = 700; x < RACE.lap - 250; x += 380 + rnd() * 230) {
    const big = rnd() < 0.45;
    for (const line of RACE.lines) put(pick(big), x + (rnd() - 0.5) * 150, line + (rnd() - 0.5) * 34);
  }
  const [mine, theirs] = RACE.lines;
  for (let x = 550; x < RACE.lap - 250; x += 240 + rnd() * 280) {
    const where = rnd();
    put(pick(rnd() < 0.4), x, where < 0.5 ? (mine + theirs) / 2 + (rnd() - 0.5) * 30 : where < 0.75 ? 34 + rnd() * 20 : RACE.wide - 24 - rnd() * 16);
  }
  return all;
}

// level: a name from RIVALS. kinds: which bison each one is, or nothing for a plain one. on(event) is told what happens
export function createRace({ rnd, level = 'normal', kinds = [], on = () => {}, things = course(rnd) }) {
  // over: what it has run into and is still getting past
  const bisons = RACE.lines.map((y, side) => ({ side, x: 0, y, v: 0, dazed: 0, edge: EDGES[kinds[side]] ?? {}, cheer: 0, done: false, lap: 1, over: new Set() }));
  const end = RACE.lap * RACE.laps;
  // juice: how many patches of grass it can grow. grass: which patches of its line have it
  const ships = [RACE.bramble, RIVALS[level].bramble].map(wait => ({ held: null, to: null, holding: false, cool: wait / 2, wait, juice: GRASS.full / 2 }));
  const grass = RACE.lines.map(() => new Uint8Array(RACE.lap / GRASS.cell)), brambles = [];
  const race = { things, brambles, grass, bisons, ships, level, time: 0, winner: null };

  race.blocks = (side, t) => Math.abs(t.y - RACE.lines[side]) < t.r + RACE.body;
  // a bramble that rolls from behind can't be stopped
  race.sure = t => t.kind === 'bramble' && t.way > 0;
  race.holder = t => ships.findIndex(s => s.held === t);

  // --- what a ship can do ---
  race.grab = (side, t) => {
    const s = ships[side]; if (race.winner !== null || t.gone || race.holder(t) === 1 - side || race.sure(t)) return false;
    if (s.held && s.held !== t) race.drop(side);
    const was = s.held === t;
    Object.assign(s, { held: t, to: { x: t.x, y: t.y }, holding: true });
    if (!was) on({ is: 'grab', side, thing: t });
    return true;
  };
  race.pull = (side, x, y) => { const s = ships[side]; if (s.held) s.to = { x, y: clamp(y, 24, RACE.wide - 24) }; };
  // the finger lets go, and the ship carries it the rest of the way
  race.release = side => { ships[side].holding = false; };
  race.drop = side => {
    const s = ships[side], t = s.held; if (!t) return;
    Object.assign(s, { held: null, to: null, holding: false });
    // a bramble goes on along the line it is let go on, and falls apart off them
    if (t.kind === 'bramble') { const on = RACE.lines.findIndex((_, i) => race.blocks(i, t)); if (on < 0) remove(t); else aim(t, on); }
    else for (let i = 0; i < 4; i++) for (const o of things) if (o !== t && !o.gone && apart(o, t) < o.r + t.r) t.x = mod(o.x + (along(t.x - o.x) >= 0 ? 1 : -1) * (o.r + t.r + 2), RACE.lap);      // never on top of another
    on({ is: 'drop', side, thing: t });
  };
  const remove = t => { t.gone = true; ships.forEach(s => { if (s.held === t) Object.assign(s, { held: null, to: null, holding: false }); }); };
  const daze = (b, t) => { b.dazed = Math.max(b.dazed, t.daze * (b.edge.up ?? 1)); b.v = 0; on({ is: 'crash', side: b.side, thing: t }); };
  const aim = (t, side) => { t.to = side; t.way = along(bisons[side].x - t.x) >= 0 ? 1 : -1; };
  // throws a bramble onto the other's line, at x
  race.hurl = (side, x) => {
    const s = ships[side], b = bisons[1 - side]; if (race.winner !== null || s.cool > 0) return false;
    const d = along(x - b.x), t = { ...BRAMBLE, id: 'b' + side + race.time, side, y: b.y, x: mod(b.x + (d > 0 ? Math.max(d, BRAMBLE.near[1]) : Math.min(d, -BRAMBLE.near[0])), RACE.lap), gone: false, moves: 0 };
    aim(t, 1 - side); s.cool = s.wait; brambles.push(t); on({ is: 'hurl', side, thing: t }); return true;
  };
  // grows a patch of grass at x of its own line, and says whether it did
  race.grows = (side, x) => {
    const s = ships[side], i = Math.floor(mod(x, RACE.lap) / GRASS.cell); if (race.winner !== null || s.juice < 1 || grass[side][i]) return false;
    grass[side][i] = 1; s.juice--; on({ is: 'grow', side, patch: i }); return true;
  };
  race.onGrass = b => !!grass[b.side][Math.floor(mod(b.x, RACE.lap) / GRASS.cell)];
  // how fast it can go where it is. On grass, the farther ahead the closest one in front of it is, the faster
  race.top = b => {
    if (!race.onGrass(b)) return RACE.speed;
    const gaps = bisons.map(o => o.x - b.x).filter(d => d > 0);
    return RACE.speed * (1 + GRASS.faster + (b.edge.rally ?? 0) + (gaps.length ? clamp(Math.min(...gaps) / GRASS.far, 0, 1) * (GRASS.most - GRASS.faster) : 0));
  };

  race.step = dt => {
    race.time += dt;
    ships.forEach((s, side) => {
      s.cool = Math.max(0, s.cool - dt); s.juice = Math.min(GRASS.full, s.juice + GRASS.back * dt);
      const t = s.held; if (!t) return;
      const far = apart(s.to, t), go = Math.min(far, t.drag * dt);
      if (far > 0.5) { t.x = mod(t.x + along(s.to.x - t.x) / far * go, RACE.lap); t.y += (s.to.y - t.y) / far * go; t.moves++; }
      else if (!s.holding) race.drop(side);
    });
    for (const b of bisons) {
      if (b.dazed > 0) { if ((b.dazed -= dt) <= 0) { b.dazed = 0; on({ is: 'up', side: b.side }); } continue; }
      // it bellows as it gets to the grass, and not again for a few patches with stone in between
      if (b.edge.rally && race.onGrass(b)) { if (b.cheer <= 0 && !b.done) on({ is: 'rally', side: b.side }); b.cheer = 1.5; } else b.cheer -= dt;
      // past the end it runs out of steam
      b.v = b.done && b.x > end + 180 ? Math.max(0, b.v - RACE.speed * 2 * dt) : Math.min(Math.max(race.top(b), b.v - RACE.speed * 2 * dt), b.v + RACE.speed * RACE.up * dt);
      const was = Math.floor(mod(b.x, RACE.lap) / GRASS.cell); b.x += b.v * dt;
      if (grass[b.side][was] && was !== Math.floor(mod(b.x, RACE.lap) / GRASS.cell)) { grass[b.side][was] = 0; on({ is: 'wilt', side: b.side, patch: was }); }
      for (const t of b.over) if (t.gone || apart(t, b) > t.r + RACE.body + 2) b.over.delete(t);
      if (b.done) continue;
      // it stays where it is, so it is there again on the next lap. The bison goes over it once it is back on its feet
      const hit = things.find(t => !t.gone && !b.over.has(t) && along(t.x - b.x) > -10 && apart(t, b) < t.r + RACE.body);
      if (hit) { b.over.add(hit); daze(b, hit); continue; }
      if (b.x >= end) { b.done = true; on({ is: 'finish', side: b.side }); if (race.winner === null) { race.winner = b.side; ships.forEach((s, i) => race.drop(i)); on({ is: 'won', side: b.side }); } }
      else if (b.x >= RACE.lap * b.lap) { b.lap++; on({ is: 'lap', side: b.side, lap: b.lap }); }
    }
    for (const t of brambles) {
      const b = bisons[t.to]; if (t.gone) continue;
      if (t.air > 0) { t.air -= dt; continue; }
      if (t.flung > 0) { t.flung -= dt; t.x = mod(t.x - t.way * b.edge.kick.speed * dt, RACE.lap); continue; }
      if (race.holder(t) < 0) t.x = mod(t.x + t.way * (t.way > 0 ? BRAMBLE.behind : BRAMBLE.ahead) * dt, RACE.lap);
      if (b.done) { remove(t); on({ is: 'fall', thing: t }); continue; }
      if (apart(t, b) >= t.r + RACE.body) continue;
      const { kick } = b.edge;
      if (kick && race.sure(t) && t.flung === undefined && !b.dazed) { t.flung = kick.time; on({ is: 'kick', side: b.side, thing: t }); continue; }
      remove(t); daze(b, t);
    }
    for (let i = brambles.length; i--;) if (brambles[i].gone) brambles.splice(i, 1);
  };
  return race;
}

// Plays one side, with the same beam, grass and brambles as the player. how: one of RIVALS, or numbers like them. With
// `saves` it keeps its grass for when it is behind
export function createRival(race, side, how, rnd) {
  const seen = new Map(), me = race.bisons[side], other = race.bisons[1 - side], ship = race.ships[side];
  let think = how.think, spite = how.spite, growing = false;
  const sees = t => { const key = t.id + ':' + t.moves + ':' + me.lap; if (!seen.has(key)) seen.set(key, rnd() >= how.miss); return seen.get(key); };
  const dodges = t => { if (!seen.has(t)) seen.set(t, rnd() < how.dodge); return seen.get(t); };
  const before = (b, t) => mod(t.x - b.x, RACE.lap);                          // how far that bison has to run to get to it
  const until = (b, t) => (before(b, t) - t.r - RACE.body) / RACE.speed;      // and in how many seconds
  const send = (t, x, y) => { if (race.grab(side, t)) { race.pull(side, x, y); race.release(side); return true; } return false; };

  return dt => {
    spite -= dt;
    if (growing && ship.juice >= 1) race.grows(side, me.x + 260); else growing = false;
    if (race.winner !== null || (think -= dt) > 0) return;
    // a bramble that comes for it goes first
    const coming = race.brambles.find(t => t.to === side && t.air <= 0 && !race.sure(t) && race.holder(t) < 0 && dodges(t));
    if (coming) { growing = false; send(coming, coming.x, me.y + coming.r + RACE.body + 12); think = how.think * (0.7 + rnd() * 0.6); return; }
    const ahead = race.things.filter(t => !t.gone && !me.over.has(t) && before(me, t) < 950 && race.holder(t) < 0 && race.blocks(side, t) && sees(t)).sort((a, b) => before(me, a) - before(me, b))[0];
    if (ahead && !(ship.held && before(me, ship.held) < before(me, ahead))) {
      growing = false;
      const line = RACE.lines[side], need = ahead.r + RACE.body + 8, away = ahead.y > line ? line + need : line - need, left = until(me, ahead);
      const theirs = RACE.lines[1 - side], there = Math.abs(theirs - ahead.y) / ahead.drag;
      // out of its way, and into the other's if there is time for both
      if (spite <= 0 && there + 0.3 < left && there + 0.5 < until(other, ahead)) { if (send(ahead, ahead.x, theirs)) spite = how.spite; }
      else send(ahead, ahead.x, away);
      think = how.think * (0.7 + rnd() * 0.6); return;
    }
    // it only throws where its bison is, like the player, who sees no more than that: behind the other if that one is ahead, or else in front
    if (ship.cool <= 0 && !other.dazed && !other.done) race.hurl(side, other.x > me.x ? Math.max(me.x - 250, other.x - 300 - rnd() * 300) : Math.max(me.x - 250, other.x + 480 + rnd() * 200));
    if (how.saves ? ship.juice > (other.x - me.x > 150 ? 3 : 11) : ship.juice > 5 && rnd() < how.grow) growing = true;
    if (spite <= 0 && !ship.held) {
      const ammo = race.things.filter(t => !t.gone && race.holder(t) < 0 && !race.blocks(0, t) && !race.blocks(1, t) && until(other, t) > Math.abs(RACE.lines[1 - side] - t.y) / t.drag + 0.6 && before(other, t) < 900)
        .sort((a, b) => before(other, a) - before(other, b))[0];
      if (ammo && send(ammo, ammo.x, RACE.lines[1 - side])) spite = how.spite * (0.7 + rnd() * 0.6);
    }
    think = how.think * (0.7 + rnd() * 0.6);
  };
}
