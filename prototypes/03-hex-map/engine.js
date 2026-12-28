// Prototype 3 rules: beasts act on a hex map. No randomness: the same choices always give the same round.
const COLS = 9, ROWS = 7, MAX = 20, START = 16, RESET = 12, BREAKS = 3, BEATS = 5;
const TUNE = { limit: 8, wild: 1, seen: 2, crash: 4, slam: 2, clear: 3, hold: 2, breath: 3, brace: 3, frail: 2,
  restless: 4, wary: 4, dominant: 5, dive: 0.6, reach: 5 };

const KINDS = {
  restless: { species: 'bison', name: 'Restless bison' }, wary: { species: 'bison', name: 'Wary bison' },
  dominant: { species: 'bison', name: 'Dominant bison' }, vulture: { species: 'vulture', name: 'Vulture' },
  dog: { species: 'dog', name: 'Prairie dog' },
};
const ROSTER = [['r', 'restless'], ['w', 'wary'], ['d', 'dominant'], ['v', 'vulture'], ['p1', 'dog'], ['p2', 'dog']].map(([id, kind]) => ({ id, kind }));
const kindOf = id => ROSTER.find(b => b.id === id).kind;

// --- map -----------------------------------------------------------------
const at = (c, r) => r * COLS + c, CELLS = COLS * ROWS;
const BOULDER = at(4, 3), TREES = [at(6, 1), at(2, 5), at(6, 5)], BURROWS = [at(1, 2), at(4, 0), at(7, 3), at(4, 6)];
const solid = p => p === BOULDER || TREES.includes(p);
const axial = p => { const r = Math.floor(p / COLS), c = p % COLS; return [c - (r - (r & 1)) / 2, r]; };
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const NEXT = Array.from({ length: CELLS }, (_, p) => DIRS.map(([dq, dr]) => {
  const [q, r0] = axial(p), r = r0 + dr, c = q + dq + (r - (r & 1)) / 2;
  return r < 0 || r >= ROWS || c < 0 || c >= COLS ? -1 : at(c, r);
}));
const dist = (a, b) => { const [q, r] = axial(a), [Q, R] = axial(b); return (Math.abs(q - Q) + Math.abs(r - R) + Math.abs(q + r - Q - R)) / 2; };
// straight line from a to b, or null. Returns the direction and every hex up to and including b.
function line(a, b) { for (let d = 0; d < 6; d++) { const path = []; for (let p = NEXT[a][d]; p >= 0; p = NEXT[p][d]) { path.push(p); if (p === b) return { d, path }; } } return null; }

// --- fight ---------------------------------------------------------------
const WILD_START = [at(7, 2), at(7, 4)], MY_START = [at(1, 1), at(1, 4)];
function newFight(wild, squad) {
  return { round: 1, over: null, lastPlan: null, pool: [START, START], breaks: [0, 0], roar: [0, 0], squad,
    worked: {}, streak: Object.fromEntries(squad.map(i => [i, 0])),
    wild: wild.map((kind, i) => ({ key: 'e' + i, kind, pos: WILD_START[i], angry: false })) };
}
const resting = (s, id) => s.streak[id] >= 2;
const canPlace = (s, p) => !solid(p) && s.wild.every(w => dist(w.pos, p) >= 2);
// hexes a wild beast could charge along right now
function threatened(s) { const o = new Set(); for (const w of s.wild) for (let d = 0; d < 6; d++) for (let p = NEXT[w.pos][d], n = 0; p >= 0 && n < TUNE.reach && !solid(p) && !s.wild.some(x => x.pos === p); p = NEXT[p][d], n++) o.add(p); return o; }

// mine: [{ id, pos }, { id, pos }]
function playRound(s, mine, plan) {
  const ev = [], seen = s.lastPlan === plan;      // repeat a plan and they see it coming
  const mk = (key, kind, side, pos, w) => ({ key, kind, side, pos, w, dodge: kind === 'wary' || kind === 'dog', step: side === 0 && !seen && (plan === 'bait' || plan === 'clear') ? 1 : 0,
    brace: side === 0 && plan === 'hold' && !seen && kind !== 'restless' && kind !== 'vulture', air: kind === 'vulture', dazed: false, turned: false, spooked: false, hurt: false, strikes: 0 });
  const U = [...mine.map(m => mk(m.id, kindOf(m.id), 0, m.pos)), ...s.wild.map(w => mk(w.key, w.kind, 1, w.pos, w))];
  const ORDER = ['restless', 'dominant', 'wary', 'dog', 'vulture'];
  const queue = [...U].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.side - b.side);
  let beat = 0;
  const unitAt = p => U.find(u => !u.air && u.pos === p), free = p => p >= 0 && !solid(p) && !unitAt(p);
  const foes = u => U.filter(x => x.side !== u.side && !x.air), ally = u => U.find(x => x.side === u.side && x !== u);
  const near = (u, L) => [...L].sort((a, b) => dist(u.pos, a.pos) - dist(u.pos, b.pos))[0];
  const log = (u, type, o = {}) => { const e = { beat, key: u && u.key, side: u ? u.side : o.side, type, pool: [...s.pool], breaks: [...s.breaks], ...o }; ev.push(e); return e; };
  const done = () => s.breaks[0] >= BREAKS || s.breaks[1] >= BREAKS;

  function lose(side, n) { s.pool[side] -= n; if (s.pool[side] > 0) return false; s.breaks[side]++; s.pool[side] = RESET; return true; }
  function wound(u, t, dmg, hits = 1, pierce = false) {
    if (u.side === 1) dmg += TUNE.wild + (seen ? TUNE.seen : 0);
    if (u.side === 0 && plan === 'bait' && beat >= 3) dmg += 2;
    if (u.kind !== 'wary') dmg += s.roar[u.side];
    if (t.kind === 'dog') dmg += TUNE.frail;
    if (t.brace && !pierce) dmg = Math.max(1, dmg - TUNE.brace);
    if (t.kind === 'wary') s.roar[t.side] = 0;
    dmg += hits - 1; t.hurt = t.spooked = true; if (t.w) t.w.angry = true; u.strikes++;
    const broke = lose(t.side, dmg); s.pool[u.side] = Math.min(MAX, s.pool[u.side] + hits);
    return { dmg, gain: hits, broke };
  }
  // A beast that slips a hit. Dogs drop into a burrow, the rest step aside. Returns where it went, or null.
  function slip(t, dir, through) {
    const own = t.dodge && !through; if (!own && !t.step) return null;
    let to = -1;
    if (t.kind === 'dog') to = BURROWS.filter(b => b !== t.pos && free(b)).sort((a, b) => dist(b, t.pos) - dist(a, t.pos))[0] ?? -1;
    else to = [1, 5, 2, 4].map(k => NEXT[t.pos][(dir + k) % 6]).find(free) ?? -1;
    if (to < 0) return null;
    if (own) t.dodge = false; else t.step = 0;
    const from = t.pos; t.pos = to; t.spooked = true; if (t.w) t.w.angry = true;
    return { key: t.key, from, to, burrow: t.kind === 'dog' };
  }
  // Runs in a straight line until something stops it. Trees and the boulder hurt.
  function charge(u, d, dmg, o = {}) {
    const from = u.pos, path = [], slips = []; let left = TUNE.reach, end = 'open', extra = {};
    u.turned = true;
    while (left-- > 0) {
      const p = NEXT[u.pos][d]; if (p < 0) { end = 'edge'; break; }
      if (solid(p)) { const broke = lose(u.side, TUNE.crash); u.dazed = true; end = 'crash'; extra = { into: p, self: TUNE.crash, broke }; break; }
      const t = unitAt(p);
      if (t && t.side === u.side) { end = 'blocked'; break; }
      if (t) {
        const sl = slip(t, d, o.through);
        if (sl) { slips.push({ ...sl, i: path.length }); left = Math.max(left, 2); u.strikes++; }
        else {
          const w = wound(u, t, dmg, 1, o.through || o.pierce); end = 'hit'; extra = { target: t.key, ...w };
          if (!t.brace) { const b = NEXT[t.pos][d]; if (free(b)) { extra.push = b; t.pos = b; } else if (b >= 0 && solid(b) && !done()) { extra.slam = TUNE.slam; if (lose(t.side, TUNE.slam)) extra.broke = true; } }
          break;
        }
      }
      u.pos = p; path.push(p);
    }
    if (u.w && end === 'hit') u.w.angry = false;
    log(u, 'charge', { from, path, slips, end, kick: !!o.pierce, ...extra });
  }
  // best hex within n steps, by lowest score
  function walk(u, n, score, type = 'walk', stay = false) {
    const prev = new Map([[u.pos, -1]]); let edge = [u.pos];
    for (let i = 0; i < n; i++) { const nx = []; for (const p of edge) for (const q of NEXT[p]) if (!prev.has(q) && (u.air ? q >= 0 : free(q))) { prev.set(q, p); nx.push(q); } edge = nx; }
    let best = stay ? u.pos : -1, bs = stay ? score(u.pos) : 1e9;
    for (const p of prev.keys()) if (p !== u.pos) { const v = score(p); if (v < bs - 1e-9) { bs = v; best = p; } }
    if (best < 0 || best === u.pos) return log(u, 'wait');
    const path = []; for (let p = best; p !== u.pos; p = prev.get(p)) path.unshift(p);
    const from = u.pos; u.pos = best; log(u, type, { from, path });
  }
  const clearLine = (u, from, t) => { const l = line(from, t.pos); return l && l.path.length <= TUNE.reach && l.path.every(p => p === t.pos || p === u.pos || free(p)) ? l : null; };
  function hunt(u, t, dmg, o) { const l = clearLine(u, u.pos, t); if (l) return charge(u, l.d, dmg, o); walk(u, 2, p => (clearLine(u, p, t) ? 0 : 20) + dist(p, t.pos)); }
  const gap = (u, p) => Math.min(...U.filter(x => x.side !== u.side).map(x => dist(p, x.pos)));

  function restless(u) {
    if (!u.turned) { const c = foes(u).map(t => clearLine(u, u.pos, t)).filter(Boolean).sort((a, b) => a.path.length - b.path.length)[0]; if (c) { const t = unitAt(c.path.at(-1)); return charge(u, c.d, TUNE.restless + (t.brace ? 1 : 0), { pierce: t.brace }); } }
    u.turned = false;                              // it always needs a run before the next charge
    let best = null, bs = -1e9;
    for (let d = 0; d < 6; d++) { const path = []; for (let p = NEXT[u.pos][d]; free(p) && path.length < 4; p = NEXT[p][d]) { path.push(p); const v = path.length + (foes(u).some(t => clearLine(u, p, t)) ? 4 : 0); if (path.length > 1 && v > bs) { bs = v; best = [...path]; } } }
    if (!best) return walk(u, 1, p => -gap(u, p), 'run');
    const from = u.pos; u.pos = best.at(-1); log(u, 'run', { from, path: best });
  }
  function wary(u, go) {
    if (go || u.spooked) return hunt(u, near(u, foes(u)), TUNE.wary);
    const a = ally(u), g = gap(u, u.pos);
    if (g <= 2) { const b = u.pos; walk(u, 2, p => -gap(u, p) * 3 + (a ? dist(p, a.pos) : 0), 'back', true); if (u.pos === b) u.spooked = true; return; }
    if (a && dist(u.pos, a.pos) > 3) return walk(u, 2, p => dist(p, a.pos) + (gap(u, p) <= 2 ? 5 : 0), 'walk', true);
    if (beat === 0) return log(u, 'watch');
    s.roar[u.side] = Math.min(3, s.roar[u.side] + 1); log(u, 'bellow');
  }
  function dominant(u, go) {
    const w = s.worked[u.key] || 0, byRock = p => NEXT[BOULDER].includes(p), F = foes(u);
    if (go || (u.w ? u.w.angry : u.hurt) || F.some(f => byRock(f.pos))) {
      const t = [...F].sort((a, b) => (b.brace - a.brace) || a.strikes - b.strikes || dist(u.pos, a.pos) - dist(u.pos, b.pos))[0];
      const b = u.strikes; hunt(u, t, TUNE.dominant + w, { through: true }); if (u.strikes > b) s.worked[u.key] = 0; return;
    }
    if (byRock(u.pos)) { s.worked[u.key] = Math.min(3, w + 1); return log(u, 'horn', { into: BOULDER }); }
    walk(u, 2, p => dist(p, BOULDER) * 2 + dist(p, near(u, F).pos) / 9);
  }
  function dog(u) {
    const t = near(u, foes(u));
    if (dist(u.pos, t.pos) === 1) { const sl = slip(t, 0, false); if (sl) { u.strikes++; return log(u, 'nip', { target: t.key, slips: [sl] }); } return log(u, 'nip', { target: t.key, ...wound(u, t, 1, 2) }); }
    walk(u, 2, p => dist(p, t.pos));
  }
  function vulture(u) {
    u.air = true; const t = near(u, foes(u)); if (!t) return log(u, 'wait');
    if (beat !== 3) return walk(u, 2, p => Math.abs(dist(p, t.pos) - 1), 'fly');
    const land = [...NEXT[t.pos], u.pos].filter(free).sort((a, b) => dist(a, u.pos) - dist(b, u.pos))[0], from = u.pos;
    if (land === undefined) return log(u, 'wait');
    u.pos = land; const sl = slip(t, 0, false), miss = MAX - s.pool[t.side];
    u.air = false;                                 // on the ground, and reachable, for the last beat
    log(u, 'dive', sl ? { from, path: [land], target: t.key, slips: [sl] } : { from, path: [land], target: t.key, ...wound(u, t, 2 + Math.floor(miss * TUNE.dive)) });
  }
  function act(u) {
    if (u.dazed) { u.dazed = false; return log(u, 'dazed'); }
    if (u.kind === 'vulture' && !u.air) return log(u, 'grounded');
    const p = u.side === 0 ? plan : 'wild';
    if (!foes(u).length && u.kind !== 'vulture') return log(u, 'wait');
    if (p === 'clear') return walk(u, u.kind === 'restless' ? 3 : 2, q => -gap(u, q) * 3 + (foes(u).some(f => clearLine(f, f.pos, { pos: q })) ? 2 : 0), u.kind === 'vulture' ? 'fly' : 'back', true);
    if (p === 'hold' && u.kind !== 'restless' && u.kind !== 'vulture') {
      const t = foes(u).find(f => dist(f.pos, u.pos) === 1); if (!t) return log(u, 'brace');
      if (u.kind === 'dog') return dog(u);
      return charge(u, NEXT[u.pos].indexOf(t.pos), u.kind === 'wary' ? TUNE.wary : TUNE.dominant, { through: u.kind === 'dominant' });
    }
    if (p === 'bait' && u.kind !== 'restless' && u.kind !== 'vulture') {
      if (beat === 0) { U.forEach(x => { if (x.side === 1) { x.spooked = true; x.w.angry = true; } }); return log(u, 'taunt'); }
      if (beat < 3) return log(u, 'ready');
    }
    const go = p === 'press' || p === 'bait';
    ({ restless, wary, dominant, dog, vulture })[u.kind](u, go);
  }

  for (beat = 0; beat < BEATS && !done(); beat++) for (const u of queue) { if (done()) break; act(u); }
  if (!done()) {
    beat = BEATS;
    const up = (side, n) => { const b = s.pool[side]; s.pool[side] = Math.min(MAX, b + n); if (s.pool[side] > b) log(null, 'recover', { side, gain: s.pool[side] - b }); };
    up(0, plan === 'clear' ? TUNE.clear : plan === 'hold' ? TUNE.hold : 0); up(1, TUNE.breath);
  }
  s.wild.forEach(w => { const u = U.find(x => x.key === w.key); w.pos = u.pos; });
  s.mine = U.filter(u => u.side === 0).map(u => ({ id: u.key, pos: u.pos }));
  s.squad.forEach(id => { s.streak[id] = mine.some(m => m.id === id) ? s.streak[id] + 1 : 0; });
  s.lastPlan = plan;
  s.over = s.breaks[0] >= BREAKS ? 'lost' : s.breaks[1] >= BREAKS ? 'won' : s.round >= TUNE.limit ? 'left' : null;
  if (!s.over) s.round++;
  return ev;
}
if (typeof module !== 'undefined') module.exports = { TUNE, COLS, ROWS, CELLS, MAX, KINDS, ROSTER, BOULDER, TREES, BURROWS, NEXT, MY_START, dist, solid, newFight, playRound, resting, canPlace, threatened, kindOf };
