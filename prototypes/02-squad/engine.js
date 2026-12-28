// Prototype 2 rules. No randomness: the same choices always give the same round.
const MAX = 20, START = 16, RESET = 12, BREAKS = 3, ROUNDS = 8, BEATS = 3;
const TUNE = { crash: 3, seen: 2, clear: 3, hold: 2, wild: 1, heat: 2, breath: 3, frail: 3, limit: 8, dom: 6, dive: 0.6 };

const KINDS = {
  restless: { species: 'bison', name: 'Restless bison' },
  wary:     { species: 'bison', name: 'Wary bison' },
  dominant: { species: 'bison', name: 'Dominant bison' },
  vulture:  { species: 'vulture', name: 'Vulture' },
  dog:      { species: 'dog', name: 'Prairie dog' },
};
const ROSTER = [
  { id: 'r', kind: 'restless' }, { id: 'w', kind: 'wary' }, { id: 'd', kind: 'dominant' },
  { id: 'v', kind: 'vulture' }, { id: 'p1', kind: 'dog' }, { id: 'p2', kind: 'dog' },
];

function newFight(goal, enemies, squad) {
  return {
    goal, round: 1, over: null, lastPlan: null,
    pool: [START, START], breaks: [0, 0],          // index 0 is the player, 1 is the wild side
    roar: [0, 0],                                  // bonus from a wary bison's bellow
    worked: {},                                    // how worked up each dominant bison is
    streak: Object.fromEntries(squad.map(id => [id, 0])),
    squad, enemies,
  };
}
const kindOf = id => ROSTER.find(b => b.id === id).kind;
const resting = (s, id) => s.streak[id] >= 2;

function playRound(s, lanes, plan) {
  const ev = [];
  const mk = (kind, side, lane, key) => ({ kind, side, lane, key, attacked: false, strikes: 0, stunned: false,
    dodge: kind === 'wary' || kind === 'dog',
    brace: side === 0 && plan === 'hold' && kind !== 'restless' && kind !== 'vulture' });
  const U = [lanes.map((id, i) => mk(kindOf(id), 0, i, id)), s.enemies.map((k, i) => mk(k, 1, i, 'e' + i))];
  const heat = s.goal === 'survive' ? Math.floor((s.round - 1) / TUNE.heat) : 0;   // the herd warms up
  const seen = s.lastPlan === plan;              // repeat a plan and they see it coming
  let beat = 0;
  const log = (u, act, o = {}) => ev.push({ beat, side: u.side, lane: u.lane, kind: u.kind, act, pool: [...s.pool], breaks: [...s.breaks], ...o });

  function lose(side, n) {
    s.pool[side] -= n;
    if (s.pool[side] > 0) return false;
    s.breaks[side]++; s.pool[side] = RESET; return true;
  }
  function strike(u, t, move) {
    u.strikes++;
    const known = t.attacked; t.attacked = true;
    const at = { target: [t.side, t.lane] };
    if (t.side === 0 && plan === 'clear' && !seen && move.act !== 'dive') { const broke = lose(u.side, 1); return log(u, move.act, { ...at, result: 'empty', self: 1, brokeSelf: broke }); }
    if (t.side === 0 && plan === 'bait' && !seen && beat === 1 && move.charge) { u.stunned = true; const broke = lose(u.side, TUNE.crash); return log(u, move.act, { ...at, result: 'crash', self: TUNE.crash, brokeSelf: broke }); }
    if (t.kind === 'vulture' && beat < 2) return log(u, move.act, { ...at, result: 'high' });
    if (t.dodge && !move.through) { t.dodge = false; return log(u, move.act, { ...at, result: 'dodged' }); }
    if (move.act === 'poke') return log(u, 'poke', { ...at, result: 'poked', first: !known });
    let dmg = move.dmg + (u.side === 1 ? heat + TUNE.wild + (seen ? TUNE.seen : 0) : 0) + (u.kind === 'wary' ? 0 : s.roar[u.side]);
    if (t.side === 0 && plan === 'bait' && beat === 0) dmg += 2;
    if (u.side === 0 && plan === 'bait' && beat === 2) dmg += 2;
    if (t.brace && !move.pierce) dmg = Math.max(1, dmg - 2);
    if (t.kind === 'dog') dmg += TUNE.frail;
    if (t.kind === 'wary') s.roar[t.side] = 0;
    const hits = move.hits || 1, total = dmg + (hits - 1);                 // bonuses count once, extra hits add 1

    const broke = lose(t.side, total);
    s.pool[u.side] = Math.min(MAX, s.pool[u.side] + hits);
    log(u, move.act, { ...at, result: 'hit', dmg: total, gain: hits, hits, broke });
  }
  const facing = u => U[1 - u.side][u.lane];
  const passive = u => [...U[1 - u.side]].sort((a, b) => (b.brace - a.brace) || (a.strikes - b.strikes) || (Math.abs(a.lane - u.lane) - Math.abs(b.lane - u.lane)))[0];

  function intent(u) {
    const mine = u.side === 0, p = mine ? plan : 'wild', hurt = u.attacked;
    const clear = p === 'clear', hold = p === 'hold', bait = p === 'bait', press = p === 'press';
    if (u.stunned) return { act: 'stunned' };
    if (bait && beat === 0 && u.kind !== 'restless' && u.kind !== 'vulture') return { act: 'poke', at: facing(u) };
    if (bait && beat === 1) return { act: 'wait' };
    switch (u.kind) {
      case 'restless':
        if (clear || beat === 1) return { act: 'run' };
        return facing(u).brace ? { act: 'kick', dmg: 5, pierce: true, at: facing(u) } : { act: 'charge', charge: true, dmg: 4, at: facing(u) };
      case 'wary': {
        const go = { act: 'charge', charge: true, dmg: 4, at: facing(u) };
        if (press) return beat > 0 ? go : { act: 'watch' };
        if (bait) return go;
        if (hurt && !clear) return go;
        return beat === 2 ? { act: 'bellow' } : { act: 'watch' };
      }
      case 'dominant': {
        const w = s.worked[u.key] || 0, go = { act: 'charge', charge: true, dmg: TUNE.dom + w, pierce: true, through: true, at: passive(u), spend: true };
        if ((press && beat === 1) || bait || (hurt && !clear && !press)) return go;
        if (hold) return { act: 'watch' };
        return beat === 1 ? { act: 'watch' } : { act: 'horn' };
      }
      case 'vulture':
        if (beat < 2 || clear) return { act: 'circle' };
        return { act: 'dive', dmg: 2 + Math.floor((MAX - s.pool[1 - u.side]) * TUNE.dive), at: facing(u) };
      case 'dog':
        if (clear || beat === 0 || (hold && !hurt)) return { act: 'hide' };
        return { act: 'nip', dmg: 1, hits: 2, at: facing(u) };
    }
  }
  const done = () => s.breaks[0] >= BREAKS || (s.goal === 'break' && s.breaks[1] >= BREAKS);

  for (beat = 0; beat < BEATS && !done(); beat++) {
    const plans = [...U[0], ...U[1]].map(u => [u, intent(u)]);
    for (const [u, m] of plans) {
      if (done()) break;
      if (u.stunned && m.act !== 'stunned') continue;
      if (m.at) { if (m.spend) s.worked[u.key] = 0; strike(u, m.at, m); continue; }
      if (m.act === 'bellow') s.roar[u.side] = Math.min(3, s.roar[u.side] + 1);
      if (m.act === 'horn') s.worked[u.key] = Math.min(3, (s.worked[u.key] || 0) + 1);
      log(u, m.act);
    }
  }
  beat = 3;
  const rest = plan === 'clear' ? TUNE.clear : plan === 'hold' ? TUNE.hold : 0;
  if (rest && !done()) { const b = s.pool[0]; s.pool[0] = Math.min(MAX, b + rest); ev.push({ beat, side: 0, act: 'recover', gain: s.pool[0] - b, pool: [...s.pool], breaks: [...s.breaks] }); }
  if (s.goal === 'break' && !done()) { const b = s.pool[1]; s.pool[1] = Math.min(MAX, b + TUNE.breath); if (s.pool[1] > b) ev.push({ beat, side: 1, act: 'recover', gain: s.pool[1] - b, pool: [...s.pool], breaks: [...s.breaks] }); }
  s.squad.forEach(id => { s.streak[id] = lanes.includes(id) ? s.streak[id] + 1 : 0; });
  s.lastPlan = plan;
  if (s.breaks[0] >= BREAKS) s.over = 'lost';
  else if (s.goal === 'break' && s.breaks[1] >= BREAKS) s.over = 'won';
  else if (s.goal === 'survive' && s.round >= ROUNDS) s.over = 'won';
  else if (s.goal === 'break' && s.round >= TUNE.limit) s.over = 'left';
  else s.round++;
  return ev;
}
if (typeof module !== 'undefined') module.exports = { TUNE, MAX, START, RESET, BREAKS, ROUNDS, KINDS, ROSTER, newFight, playRound, resting, kindOf };
