// The stampede. The ship is broken and can't pick anybody up, and a herd runs across the field again and again until it is fixed.
// Nobody fights: what counts is that yours are still brave when the ship can leave. Yours are placed once, and stay there for good.
//
// Each round the herd plans a lane, straight and three columns wide, along which it would run into the most of yours. The player sees it.
// Then five beats:
//   1       the player uses up to two tools, one after the other. Nobody runs yet, and nothing can be done after this
//   2 to 5  the herd comes in, and gets `pace` farther on each beat. Behind the front they keep coming, so the whole lane is theirs
// Each column runs on its own. An obstacle holds only the column it stands in, for as many beats as it takes to break it, and whoever is behind it is
// safe for that long. Whoever is run over is hurt once a round and thrown out of the lane. Whoever flies, or gets into a burrow, isn't, but sometimes
// one of the herd kicks back at them: it hurts as much, and they stay where they are. The player is never told that it can happen.
// Any burrow they run over falls in.
//
// The ship gets one beat of repairs done in each beat, and `spare` more for each tool the player could have used and didn't.
// No chance here: it is handed in as `rand`, and only plan() uses it, to choose between lanes that are just as bad and for who would be kicked.
import { TUNE } from './tuning.js';
import { KINDS, kindOf } from './kinds.js';
import { STATS } from './stats.js';
import { mapOf } from './map.js';

export const STAMPEDE = {
  field: 5,                                   // how many of yours are out there. All of them stay from start to end
  bravery: 62,                                // how much yours start with, and the most they can have. When it is gone, it is over
  hurt: 6,                                    // what being run over takes. It is more than one charge
  repairs: 40, spare: 2,                      // beats of work on the ship, and how many more get done for each tool that isn't used
  beats: 5, comes: 1,                         // how many there are in a round, and the first one in which the herd runs, counting from 0
  uses: 2,                                    // how many tools the player can use before they come
  pace: 5,                                    // how far the front gets in a beat
  lasts: { boulder: 5, tree: 3, stone: 1 },   // beats of being run into until it breaks. It keeps the cracks from one round to the next
  hold: 2,                                    // beats a column stands still once whoever leads it is tazed
  haul: 4,                                    // how far something can be lifted to
  kick: 0.5, close: 1,                        // how often one of the herd kicks back, and how close to where they run a flier has to be for it, in hexes
  digs: 2,                                    // how many times a burrow can be used before it falls in. It also does when they run over it
  lure: 3, trot: 2,                           // from how far away bait is noticed, and how far they go for it in a beat
  rally: 1,                                   // what a wary one's bellow gives for each friend that hears it, on top of its own
};
const map = mapOf('range'), { cols, rows, cells, next, dist, burrows } = map;
export const range = map;

// --- the lane ---
// A place on the ground. Hexes are one apart, and every other row is half of one to the right
export const spot = p => { const r = Math.floor(p / cols); return { x: p % cols + (r & 1) / 2, y: r * Math.sqrt(3) / 2 }; };
const SPOTS = Array.from({ length: cells }, (_, p) => spot(p)), WAYS = 72, HALF = 1.5, NEAR = 1e-9;
const way = i => ({ c: Math.cos(i * 2 * Math.PI / WAYS), s: Math.sin(i * 2 * Math.PI / WAYS) }), TURNS = Array.from({ length: WAYS }, (_, i) => way(i));
const across = (p, w) => SPOTS[p].y * w.c - SPOTS[p].x * w.s, far = (p, w) => SPOTS[p].x * w.c + SPOTS[p].y * w.s;
// a lane is { way, mid }: which of the 72 ways it runs, and how far to the side its middle is. Which of its columns a place is in, 0, 1 or 2, or -1 outside.
export function columnOf(lane, p) { const d = across(p, TURNS[lane.way]) - lane.mid; return Math.abs(d) > HALF + NEAR ? -1 : Math.max(0, Math.min(2, Math.round(d) + 1)); }
export const along = (lane, p) => far(p, TURNS[lane.way]);
// and back: the place on the ground that is so far along a lane and so far to the side of its middle. Where it begins and ends on the map
export function ground(lane, at, side = 0) { const w = TURNS[lane.way], a = lane.mid + side; return { x: at * w.c - a * w.s, y: at * w.s + a * w.c }; }
export function ends(lane) { let from = Infinity, to = -Infinity; for (let p = 0; p < cells; p++) if (columnOf(lane, p) >= 0) { from = Math.min(from, along(lane, p)); to = Math.max(to, along(lane, p)); } return { from, to }; }
// the column a place is closest to, also outside of the lane
export const nearest = (lane, p) => Math.max(0, Math.min(2, Math.round(across(p, TURNS[lane.way]) - lane.mid) + 1));
// where the herd comes in: just before the first place of the lane that is on the map
function mouth(lane) { let at = Infinity; for (let p = 0; p < cells; p++) if (columnOf(lane, p) >= 0) at = Math.min(at, along(lane, p)); return at - 0.5; }
// the closest place to another that will do, and the first of them on a tie
const closest = (from, fits) => { let to = -1; for (let p = 0; p < cells; p++) if ((to < 0 || dist(p, from) < dist(to, from)) && fits(p)) to = p; return to; };
export const swept = (s, p) => { const k = s.lane ? columnOf(s.lane, p) : -1; return k >= 0 && along(s.lane, p) <= s.fronts[k].at + NEAR; };

// --- the fight ---
const aloft = u => !!KINDS[u.kind].flies;
const solidAt = (s, p) => s.solids.find(o => o.left > 0 && o.pos === p), unitAt = (s, p) => s.mine.find(u => u.pos === p);
export const open = (s, p) => p >= 0 && p < cells && !solidAt(s, p) && !unitAt(s, p);

// ids: who comes, as many as STAMPEDE.field. places: where each one stands, all of them different and free
export function newStampede(ids, places) {
  const solids = map.solids.map((pos, i) => ({ what: map.what(i), pos, left: STAMPEDE.lasts[map.what(i)] }));
  return {
    mine: ids.map((id, i) => ({ key: id, kind: kindOf(id), pos: places[i] })), solids,
    bravery: STAMPEDE.bravery, repaired: 0, round: 1, beat: 0,
    burrows: burrows.map(pos => ({ pos, left: STAMPEDE.digs })),
    kicks: [], kicked: [],      // who will be kicked in this round if they get the chance, which nobody is told, and who has been
    lane: null, fronts: [], used: {}, bait: null, hurt: [], dodged: [], over: null,
  };
}
export const canStand = p => p >= 0 && p < cells && !map.solid(p);

// The herd looks for the lane that would hurt the most of yours if nobody did anything, behind what stands there too. Before beat 1 of each round.
export function plan(s, rand) {
  const ground = s.mine.filter(u => !aloft(u)); let most = -1, best = [];
  for (let i = 0; i < WAYS; i++) {
    const sides = ground.map(u => across(u.pos, TURNS[i])).sort((a, b) => a - b);
    for (let a = 0; a < sides.length; a++) {
      let b = a; while (b + 1 < sides.length && sides[b + 1] - sides[a] <= 2 * HALF) b++;
      if (b - a + 1 < most) continue;      // not even without anything in the way
      const lane = { way: i, mid: (sides[a] + sides[b]) / 2 }, n = doomed(s, lane).length;
      if (n > most) { most = n; best = [lane]; } else if (n === most) best.push(lane);
    }
  }
  setOff(s, best[Math.floor(rand() * best.length)] ?? { way: 0, mid: across(s.mine[0].pos, TURNS[0]) });
  s.kicks = s.mine.filter(() => rand() < STAMPEDE.kick).map(u => u.key);
  return { type: 'plan', beat: 0, lane: s.lane, after: doomed(s, s.lane) };
}
// The same stampede, as far as anybody can tell: without who is going to be kicked
export const unsuspecting = s => ({ ...s, kicks: [] });
function setOff(s, lane) { const at = mouth(lane); s.lane = lane; s.fronts = [0, 1, 2].map(() => ({ at, held: 0 })); }
// Who will be run over if the player does nothing more, from here to the end of the round
export function doomed(s, lane = s.lane) {
  const c = { ...s, mine: s.mine.map(u => ({ ...u })), solids: s.solids.map(o => ({ ...o })), burrows: s.burrows.map(o => ({ ...o })), kicks: [], fronts: s.fronts.map(f => ({ ...f })), used: { ...s.used }, hurt: [...s.hurt], dodged: [...s.dodged], bravery: 1e9, repaired: -1e9, calm: true };
  if (lane !== s.lane) setOff(c, lane);
  const { round } = c, before = s.hurt.length; let hurt = c.hurt;
  while (c.round === round) { beat(c); if (c.round === round) hurt = c.hurt; else hurt = c.last; }
  return hurt.slice(before);
}

// --- what the player does before they come. Each tool once a round, and it is back in the next one ---
// Every way to use one, as plain acts: { type, target, to }
export const HANDS = {
  // Something that smells good. Whoever of yours is close enough goes for it, a little each beat, until the round ends
  bait: {
    acts: s => [...Array(cells).keys()].filter(p => open(s, p) && !swept(s, p)).map(to => ({ type: 'bait', to })),
    use(s, { to }) { s.bait = to; return { after: s.mine.filter(u => dist(u.pos, to) <= STAMPEDE.lure).map(u => u.key) }; },
  },
  // Whoever leads a column falls, and nobody behind it gets past
  taze: {
    acts: () => [0, 1, 2].map(target => ({ type: 'taze', target })),
    use(s, { target }) { s.fronts[target].held = STAMPEDE.hold; return {}; },
  },
  // Something that stands there goes somewhere else, cracks and all. Not to where they are running
  haul: {
    acts: s => s.solids.flatMap((o, target) => (o.left > 0 ? [...Array(cells).keys()].filter(p => dist(p, o.pos) <= STAMPEDE.haul && open(s, p) && !swept(s, p)).map(to => ({ type: 'haul', target, to })) : [])),
    use(s, { target, to }) { const from = s.solids[target].pos; s.solids[target].pos = to; return { from, what: s.solids[target].what }; },
  },
};
// how many more can be used in this round
export const spare = s => (s.over || s.beat ? 0 : STAMPEDE.uses - Object.keys(s.used).length);
export const choices = s => (spare(s) ? Object.keys(HANDS).filter(t => !s.used[t]).flatMap(t => HANDS[t].acts(s)) : []);

const said = (s, type, o) => ({ beat: s.beat, type, bravery: s.bravery, repaired: s.repaired, ...o });
// Uses one of them, right now. It changes `s` and says what happened
export function use(s, act) {
  if (!spare(s) || s.used[act.type]) throw new Error(`${act.type} can't be used now`);
  s.used[act.type] = true; const more = HANDS[act.type].use(s, act); return said(s, act.type, { ...act, ...more });
}

// --- one beat. It changes `s` and says what happened, in order. The first one is when the player has nothing more to do ---
export function beat(s) {
  const events = [], tell = (type, o = {}) => events.push(said(s, type, o));
  const fix = n => { s.repaired = Math.min(STAMPEDE.repairs, s.repaired + n); if (s.repaired >= STAMPEDE.repairs) s.over = 'won'; };
  if (s.over) return events;
  const kept = spare(s); if (kept) { fix(kept * STAMPEDE.spare); tell('spare', { kept }); if (s.over) { tell('over', { how: s.over }); return events; } }
  if (s.bait !== null) lured(s, tell);
  if (s.beat >= STAMPEDE.comes) rush(s, tell);
  if (!s.over && s.beat === STAMPEDE.beats - 1) bellow(s, tell);
  if (!s.over) fix(1);
  if (s.over) { tell('over', { how: s.over }); return events; }
  if (++s.beat === STAMPEDE.beats) Object.assign(s, { round: s.round + 1, beat: 0, last: s.hurt, lane: null, fronts: [], used: {}, bait: null, hurt: [], dodged: [], kicks: [], kicked: [] });
  return events;
}
// Whoever smells it, a few steps closer. They only care about the bait, so they also run in front of the herd
function lured(s, tell) {
  for (const u of [...s.mine].sort((a, b) => dist(a.pos, s.bait) - dist(b.pos, s.bait))) {
    if (dist(u.pos, s.bait) > STAMPEDE.lure || u.pos === s.bait) continue;
    const from = u.pos, prev = new Map([[from, -1]]); let edge = [from], to = from;
    for (let i = 0; i < STAMPEDE.trot; i++) { const more = []; for (const p of edge) for (const q of next[p]) if (!prev.has(q) && open(s, q)) { prev.set(q, p); more.push(q); if (dist(q, s.bait) < dist(to, s.bait)) to = q; } edge = more; }
    if (to === from) continue;
    const path = []; for (let p = to; p !== from; p = prev.get(p)) path.unshift(p);
    u.pos = to; tell('lured', { key: u.key, from, path });
  }
}
// The herd gets a beat farther. First how far each column gets, and then everybody it goes over, in the order it gets to them
function rush(s, tell) {
  const moves = s.fronts.map((f, k) => {
    const from = f.at;
    if (f.held) { f.held--; return { from, to: from, held: true }; }
    const o = s.solids.filter(x => x.left > 0 && columnOf(s.lane, x.pos) === k && along(s.lane, x.pos) > from + NEAR).sort((a, b) => along(s.lane, a.pos) - along(s.lane, b.pos))[0];
    if (o && along(s.lane, o.pos) <= from + STAMPEDE.pace + NEAR) { f.at = Math.max(from, along(s.lane, o.pos) - 0.5); o.left--; return { from, to: f.at, into: o.pos, what: o.what, left: o.left }; }
    f.at += STAMPEDE.pace; return { from, to: f.at };
  });
  tell('rush', { moves });
  // a burrow doesn't stop anybody, and falls in under so many hooves
  for (const b of s.burrows) if (b.left > 0 && swept(s, b.pos)) { b.left = 0; tell('cave', { pos: b.pos }); }
  const under = s.mine.filter(u => !aloft(u) && !s.hurt.includes(u.key) && !s.dodged.includes(u.key) && swept(s, u.pos) && !moves[columnOf(s.lane, u.pos)].held);
  for (const u of under.sort((a, b) => along(s.lane, a.pos) - along(s.lane, b.pos))) {
    const from = u.pos, safe = p => open(s, p) && columnOf(s.lane, p) < 0;
    const hole = KINDS[u.kind].evades === true && s.burrows.filter(b => b.left > 0 && safe(b.pos)).sort((a, b) => dist(b.pos, from) - dist(a.pos, from))[0];
    if (hole) { u.pos = hole.pos; hole.left--; s.dodged.push(u.key); tell('slip', { key: u.key, from, to: hole.pos, left: hole.left }); if (kick(u)) return; continue; }
    // a brace doesn't stop a line, and breaks. It is back in the next round
    const dmg = harm(u) + (KINDS[u.kind].braces ? TUNE.shatter : 0), out = closest(from, safe), to = out < 0 ? from : out;
    u.pos = to; s.hurt.push(u.key); s.bravery = Math.max(0, s.bravery - dmg);
    tell('trample', { key: u.key, from, to, dmg });
    if (!s.bravery) { s.over = 'lost'; return; }
  }
  // and whoever flies too close to them
  for (const u of s.mine) if (aloft(u) && (swept(s, u.pos) || near(s, u.pos)) && kick(u)) return;

  // One of the herd kicks at somebody it can't run over, at most once a round. Returns whether that was the end of it
  function kick(u) {
    if (!s.kicks.includes(u.key) || s.kicked.includes(u.key)) return false;
    const dmg = harm(u); s.kicked.push(u.key); s.bravery = Math.max(0, s.bravery - dmg);
    tell('kick', { key: u.key, dmg });
    if (!s.bravery) s.over = 'lost';
    return !s.bravery;
  }
}
const harm = u => STAMPEDE.hurt + (KINDS[u.kind].frail ? TUNE.frail : 0);
// whether they run by, within `close` of a place
function near(s, p) { for (let q = 0; q < cells; q++) if (dist(p, q) <= STAMPEDE.close && swept(s, q)) return true; return false; }
// Once the herd is through, a wary one calls the others: something for itself, and more for each one that is close enough to hear it
function bellow(s, tell) {
  if (s.calm) return;
  for (const u of s.mine.filter(x => KINDS[x.kind].braces)) {
    const heard = s.mine.filter(x => x !== u && dist(x.pos, u.pos) <= TUNE.call).map(x => x.key), heal = Math.min(STAMPEDE.bravery - s.bravery, STATS[u.kind].own + STAMPEDE.rally * heard.length);
    s.bravery += heal; tell('bellow', { key: u.key, heard, heal });
  }
}
