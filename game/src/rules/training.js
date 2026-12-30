// The training: seven rounds with a dummy that nobody can break, to see what each beast does before the first fight. What counts is how much it
// takes, and how much bravery yours win. A round of it is played like any other, in round.js. Here is what only the training has: who plays in
// each round, who comes to spar with them, and what each one did.
import { TUNE } from './tuning.js';
import { KINDS, kindOf } from './kinds.js';
import { mapOf } from './map.js';
import { newFight, canPlace } from './fight.js';
import { shows } from './traits.js';
import { STATS } from './stats.js';

export const DUMMY = 'e0', SPAR = 'e1';      // the two that aren't yours, by their key
export const TRAINING = {
  rounds: 7, brings: 3,
  times: 3,                           // what each bravery you have won counts for at the end
  plenty: 100,                        // where the bar of your bravery is full. There is no most of it, but only the best ones get there
  alone: 3,                           // up to this round they play one at a time, and then in pairs, until the last one, with all of them
  tools: ['scan', 'taze', 'haul'],    // what you can do in person, once each, in the rounds with pairs
};
const PAIRS = [[0, 1], [0, 2], [1, 2]];
const paired = round => round > TRAINING.alone && round < TRAINING.rounds;

// squad: three ids. It is a fight like the others, where nobody can lose anything but the dummy, and it has more than anybody could take
export function newTraining(squad) {
  const s = newFight(['dummy'], squad, { area: 'yard', limit: TRAINING.rounds, shifts: { dummy: 0 }, training: true });
  return Object.assign(s, { pool: [1, TUNE.dummy.full], known: { [DUMMY]: true }, used: { pull: true } });
}
// how it is going: what the dummy has taken, your bravery, and what both of them are worth
export function tallied(s) { const damage = TUNE.dummy.full - s.pool[1], bravery = s.pool[0]; return { damage, bravery, total: damage + TRAINING.times * bravery }; }

// A round begins: the dummy is back in its place, and whoever sparred has left.
export function reset(s) { s.wild = [{ key: DUMMY, kind: 'dummy', pos: mapOf(s.area).wildStart[0] }]; s.span[SPAR] = s.span[DUMMY] = 0; }
// Who can play in this round, and how many of them do. shown: those who have already played alone, in that order
export function dealt(s, shown) {
  if (s.round <= TRAINING.alone) return { deal: s.squad.filter(id => !shown.includes(id)), need: 1 };
  const order = shown.length === s.squad.length ? shown : s.squad;
  return paired(s.round) ? { deal: PAIRS[s.round - TRAINING.alone - 1].map(i => order[i]), need: 2 } : { deal: order, need: order.length };
}
// whether the round stops for you
export const visited = s => paired(s.round);

// Somebody that dodges or braces needs something to dodge, or to brace against.
export const spars = id => { const K = KINDS[kindOf(id)]; return !!(K.evades || K.braces); };
// It always comes at the same place, or as close to it as it can. taken: places that are already somebody's. Returns where
export function invite(s, taken = []) {
  const map = mapOf(s.area), home = map.wildStart[1], open = [...Array(map.cells).keys()].filter(p => canPlace(s, p) && !taken.includes(p) && !map.burrows.includes(p));
  const pos = open.sort((a, b) => map.dist(a, home) - map.dist(b, home))[0];
  s.wild.push({ key: SPAR, kind: 'sparring', pos }); s.known[SPAR] = true;
  return pos;
}

// --- what each one did ---
// Whose doing it is. When the sparring one runs past somebody that got out of its way and into the dummy, it is the doing of whoever got out of the way
export const doer = e => (e.key === SPAR ? e.slips?.[0]?.key : e.side === 0 ? e.key : null) ?? null;
// What somebody did only because of what another one of yours had just done, as a Map from the event to [{ id, trait, won }, ...], the first one first
export function together(events) {
  const out = new Map(), trait = (e, id) => shows(kindOf(id), id, e);
  // of two bites only the first one says something, so the second one is told as that one
  const did = (e, id) => ({ id, trait: trait(e, id) ?? events.filter(x => x.beat === e.beat && x.key === e.key && x.target === e.target).map(x => trait(x, id)).find(Boolean) });
  events.forEach((e, i) => {
    if (e.type === 'peck' && e.dmg) {
      const cause = events.slice(0, i).reverse().find(x => x.beat === e.beat && x.dmg && x.type !== 'peck' && x.target === e.target), by = cause && doer(cause);
      if (by && by !== e.key) out.set(e, [did(cause, by), { ...did(e, e.key), won: e.gain }]);
    }
    // the ones that hear a bellow do nothing, so they have no trait
    if (e.type === 'bellow' && e.heal && e.heard.length) out.set(e, [did(e, e.key), ...e.heard.map(id => ({ id, won: Math.round((e.heal - STATS.wary.own) / e.heard.length) }))]);
  });
  return out;
}
// What each of these did in a round, beat by beat: what it took from the dummy, the bravery its bellows gave, and whether it did it with somebody.
// won: all the bravery it won
export function report(events, ids) {
  const each = () => Array(TUNE.beats).fill(0), per = Object.fromEntries(ids.map(id => [id, { hits: each(), gave: each(), tied: each().map(() => false), won: 0 }])), ties = together(events);
  for (const e of events) {
    const b = Math.min(e.beat, TUNE.beats - 1), by = per[doer(e)];
    if (by && e.dmg && e.target === DUMMY) by.hits[b] += e.dmg;
    if (e.side === 0 && per[e.key]) { per[e.key].won += (e.gain || 0) + (e.heal || 0); per[e.key].gave[b] += e.heal || 0; }
    for (const x of ties.get(e) ?? []) if (x.trait) per[x.id].tied[b] = true;
  }
  return per;
}
