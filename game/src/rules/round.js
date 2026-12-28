// Plays one round. No randomness: the same choices always give the same round.
// It changes the fight `s` and returns the list of events the playback shows. The events are described in docs/cues.md.
import { TUNE } from './tuning.js';
import { KINDS, kindOf } from './kinds.js';
import { mapOf } from './map.js';
import { GOALS } from './goals.js';

export const PLANS = ['press', 'hold', 'clear', 'bait'];

// mine: [{ id, pos }, { id, pos }]
export function playRound(s, mine, plan) {
  const map = mapOf(s.area), { next, dist, solid } = map;
  const events = [], seen = s.lastPlan === plan;   // repeat a plan and they see it coming

  const unit = (key, kind, side, pos, w) => {
    const K = KINDS[kind];
    return {
      key, kind, side, pos, w,
      dodge: !!K.dodges,
      step: side === 0 && !seen && (plan === 'bait' || plan === 'clear') ? 1 : 0,
      brace: side === 0 && !seen && plan === 'hold' && !K.stubborn,
      air: !!K.flies, dazed: false, turned: false, spooked: false, hurt: false, strikes: 0,
    };
  };
  const units = [...mine.map(m => unit(m.id, kindOf(m.id), 0, m.pos)), ...s.wild.map(w => unit(w.key, w.kind, 1, w.pos, w))];
  const queue = [...units].sort((a, b) => KINDS[a.kind].order - KINDS[b.kind].order || a.side - b.side);

  // --- looking around ---
  const unitAt = p => units.find(u => !u.air && u.pos === p);
  const free = p => p >= 0 && !solid(p) && !unitAt(p);
  const foes = u => units.filter(x => x.side !== u.side && !x.air);
  const ally = u => units.find(x => x.side === u.side && x !== u);
  const nearest = (u, list) => [...list].sort((a, b) => dist(u.pos, a.pos) - dist(u.pos, b.pos))[0];
  const gap = (u, p) => Math.min(...units.filter(x => x.side !== u.side).map(x => dist(p, x.pos)));
  const clearLine = (u, from, t) => {
    const l = map.line(from, t.pos);
    return l && l.path.length <= TUNE.reach && l.path.every(p => p === t.pos || p === u.pos || free(p)) ? l : null;
  };

  const log = (u, type, o = {}) => { events.push({ beat: R.beat, key: u ? u.key : null, side: u ? u.side : o.side, type, pool: [...s.pool], breaks: [...s.breaks], ...o }); };
  const done = () => s.breaks[0] >= TUNE.breaks || s.breaks[1] >= TUNE.breaks;

  // --- bravery ---
  function lose(side, n) {
    s.pool[side] -= n;
    if (s.pool[side] > 0) return false;
    s.breaks[side]++; s.pool[side] = TUNE.reset;
    return true;
  }
  function wound(u, t, dmg, hits = 1, pierce = false) {
    if (u.side === 1) dmg += TUNE.wild + (seen ? TUNE.seen : 0);
    if (u.side === 0 && plan === 'bait' && R.beat >= 3) dmg += TUNE.bait;
    if (u.kind !== 'wary') dmg += s.roar[u.side];
    if (KINDS[t.kind].frail) dmg += TUNE.frail;
    if (t.brace && !pierce) dmg = Math.max(1, dmg - TUNE.brace);
    if (t.kind === 'wary') s.roar[t.side] = 0;
    dmg += hits - 1; t.hurt = t.spooked = true; if (t.w) t.w.angry = true; u.strikes++;
    const broke = lose(t.side, dmg);
    s.pool[u.side] = Math.min(TUNE.max, s.pool[u.side] + hits);
    return { dmg, gain: hits, broke };
  }

  // --- moves ---
  // A beast that slips a hit. Burrowers drop into a burrow, the rest step aside. Returns where it went, or null.
  function slip(t, dir, through) {
    const own = t.dodge && !through, burrow = !!KINDS[t.kind].burrows;
    if (!own && !t.step) return null;
    const to = burrow
      ? map.burrows.filter(b => b !== t.pos && free(b)).sort((a, b) => dist(b, t.pos) - dist(a, t.pos))[0] ?? -1
      : [1, 5, 2, 4].map(k => next[t.pos][(dir + k) % 6]).find(free) ?? -1;
    if (to < 0) return null;
    if (own) t.dodge = false; else t.step = 0;
    const from = t.pos; t.pos = to; t.spooked = true; if (t.w) t.w.angry = true;
    return { key: t.key, from, to, burrow };
  }

  // Runs in a straight line until something stops it. Trees and the boulder hurt.
  function charge(u, d, dmg, o = {}) {
    const from = u.pos, path = [], slips = [];
    let left = TUNE.reach, end = 'open', extra = {};
    u.turned = true;
    while (left-- > 0) {
      const p = next[u.pos][d];
      if (p < 0) { end = 'edge'; break; }
      if (solid(p)) {
        const broke = lose(u.side, TUNE.crash);
        u.dazed = true; end = 'crash'; extra = { into: p, self: TUNE.crash, broke };
        break;
      }
      const t = unitAt(p);
      if (t && t.side === u.side) { end = 'blocked'; break; }
      if (t) {
        const sl = slip(t, d, o.through);
        if (sl) { slips.push({ ...sl, i: path.length }); left = Math.max(left, 2); u.strikes++; }
        else {
          end = 'hit'; extra = { target: t.key, ...wound(u, t, dmg, 1, o.through || o.pierce) };
          if (!t.brace) {
            const b = next[t.pos][d];
            if (free(b)) { extra.push = b; t.pos = b; }
            else if (b >= 0 && solid(b) && !done()) { extra.slam = TUNE.slam; extra.against = b; if (lose(t.side, TUNE.slam)) extra.broke = true; }
          }
          break;
        }
      }
      u.pos = p; path.push(p);
    }
    if (u.w && end === 'hit') u.w.angry = false;
    log(u, 'charge', { from, path, slips, end, kick: !!o.pierce, ...extra });
  }

  // Goes to the best hex within n steps, by lowest score.
  function walk(u, n, score, type = 'walk', stay = false) {
    const prev = new Map([[u.pos, -1]]);
    let edge = [u.pos];
    for (let i = 0; i < n; i++) {
      const more = [];
      for (const p of edge) for (const q of next[p]) if (!prev.has(q) && (u.air ? q >= 0 : free(q))) { prev.set(q, p); more.push(q); }
      edge = more;
    }
    let best = stay ? u.pos : -1, bs = stay ? score(u.pos) : 1e9;
    for (const p of prev.keys()) if (p !== u.pos) { const v = score(p); if (v < bs - 1e-9) { bs = v; best = p; } }
    if (best < 0 || best === u.pos) return log(u, 'wait');
    const path = [], from = u.pos;
    for (let p = best; p !== u.pos; p = prev.get(p)) path.unshift(p);
    u.pos = best;
    log(u, type, { from, path });
  }

  function hunt(u, t, dmg, o) {
    const l = clearLine(u, u.pos, t);
    if (l) return charge(u, l.d, dmg, o);
    walk(u, 2, p => (clearLine(u, p, t) ? 0 : 20) + dist(p, t.pos));
  }

  // Everything a habit may use. Habits only talk to the round through this.
  const R = { s, map, plan, beat: 0, units, unitAt, free, foes, ally, nearest, gap, clearLine, log, wound, slip, charge, walk, hunt };

  // --- the plan, then the beast's own habit ---
  function act(u) {
    const K = KINDS[u.kind], order = u.side === 0 ? plan : 'wild';
    if (u.dazed) { u.dazed = false; return log(u, 'dazed'); }
    if (K.flies && !u.air) return log(u, 'grounded');
    if (!foes(u).length && !K.flies) return log(u, 'wait');
    if (order === 'clear')
      return walk(u, K.back, q => -gap(u, q) * 3 + (foes(u).some(f => clearLine(f, f.pos, { pos: q })) ? 2 : 0), K.flies ? 'fly' : 'back', true);
    if (order === 'hold' && !K.stubborn) {
      const t = foes(u).find(f => dist(f.pos, u.pos) === 1);
      if (!t) return log(u, 'brace');
      if (u.kind === 'dog') return K.habit(u, false, R);
      return charge(u, next[u.pos].indexOf(t.pos), TUNE[u.kind], { through: !!K.pierces });
    }
    if (order === 'bait' && !K.stubborn) {
      if (R.beat === 0) {
        units.forEach(x => { if (x.side === 1) { x.spooked = true; x.w.angry = true; } });
        return log(u, 'taunt');
      }
      if (R.beat < 3) return log(u, 'ready');
    }
    K.habit(u, order === 'press' || order === 'bait', R);
  }

  for (R.beat = 0; R.beat < TUNE.beats && !done(); R.beat++) for (const u of queue) { if (done()) break; act(u); }

  if (!done()) {
    R.beat = TUNE.beats;
    const recover = (side, n) => {
      const before = s.pool[side];
      s.pool[side] = Math.min(TUNE.max, before + n);
      if (s.pool[side] > before) log(null, 'recover', { side, gain: s.pool[side] - before });
    };
    recover(0, plan === 'clear' ? TUNE.clear : plan === 'hold' ? TUNE.hold : 0);
    recover(1, TUNE.breath);
  }

  s.wild.forEach(w => { w.pos = units.find(u => u.key === w.key).pos; });
  s.mine = units.filter(u => u.side === 0).map(u => ({ id: u.key, pos: u.pos }));
  s.squad.forEach(id => { s.streak[id] = mine.some(m => m.id === id) ? s.streak[id] + 1 : 0; });
  s.lastPlan = plan;
  s.over = GOALS[s.goal](s);
  if (!s.over) s.round++;
  return events;
}
