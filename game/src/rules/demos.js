// What each beast does, in three steps: it gets ready, it does its thing, and what that leaves behind.
// Each one is a small board where the beast can't help showing it, played by the same rules as a fight,
// so a demo changes when the beast does, and can't show something it wouldn't do.
import { KINDS, ROSTER } from './kinds.js';
import { STATS } from './stats.js';
import { TUNE } from './tuning.js';
import { mapOf } from './map.js';
import { newFight } from './fight.js';
import { playRound } from './round.js';

const AREA = 'clearing', NEVER = TUNE.beats;
// at: where the beast stands, as [column, row]. pals and foes: the others, [kind, column, row, the beat they start to act].
// end: the event it stops after, and times: which one of them, if it isn't the first. pool: bravery, yours and theirs. enters: the foe comes from outside the picture.
const BOARDS = {
  restless: { at: [0, 1], foes: [['restless', 4, 1]], end: 'run' },
  dominant: { at: [12, 1], foes: [['restless', 15, 1]], end: 'strike' },
  wary: { at: [3, 1], pals: [['restless', 1, 1]], foes: [['dominant', 4, 1, 1]], end: 'bellow' },
  // it circles while its dive isn't enough yet. A friend takes what was missing, and down it comes
  finisher: { at: [1, 1], pals: [['restless', 6, 1, 1]], foes: [['restless', 3, 1]], pool: [20, STATS.finisher.dive + STATS.restless.charge], end: 'dive' },
  // right beside somebody it does nothing. Then two friends hit, one after the other, and it joins every time, for less and less
  scavenger: { at: [4, 0], pals: [['nimble', 6, 1, 1], ['restless', 0, 1, 2]], foes: [['restless', 4, 1]], pool: [8, TUNE.start[1]], end: 'peck', times: 3 },
  thrower: { at: [21, 1], foes: [['restless', 24, 1]], end: 'land' },
  // as far as it dashes, so the run can be seen
  nimble: { at: [24 - TUNE.dash, 1], foes: [['restless', 24, 1], ['restless', 25, 1]], end: 'nip', times: 4 },
  territorial: { at: [26, 1], foes: [['dominant', 32, 1, 1]], enters: true, end: 'nip', times: 2 },
  cheeky: { at: [22, 1], foes: [['restless', 24, 1, 1]], end: 'nip', times: 2 },
};

export function demo(kind) {
  const b = BOARDS[kind], map = mapOf(AREA), hex = (c, r) => r * map.cols + c, id = k => ROSTER.find(x => x.kind === k).id;
  const mine = [{ id: id(kind), pos: hex(...b.at) }, ...(b.pals || []).map(([k, c, r, still = NEVER]) => ({ id: id(k), pos: hex(c, r), still }))];
  const s = newFight(b.foes.map(([k]) => k), mine.map(m => m.id), { area: AREA });
  b.foes.forEach(([, c, r, still = NEVER], i) => Object.assign(s.wild[i], { pos: hex(c, r), still }));
  if (b.pool) s.pool = [...b.pool];
  const before = { pool: [...s.pool], breaks: [...s.breaks] };
  const cast = [...mine.map(m => ({ key: m.id, kind: ROSTER.find(x => x.id === m.id).kind, side: 0, hex: m.pos })), ...s.wild.map(w => ({ key: w.key, kind: w.kind, side: 1, hex: w.pos }))];
  const all = playRound(s, mine, { alone: true }), last = all.indexOf(all.filter(e => e.type === b.end)[(b.times || 1) - 1]), events = all.slice(0, last + 1).filter(e => e.type !== 'wait');
  // every hex something happens on, so the whole of it can be kept in view
  const frame = [...new Set([...cast.filter(c => !b.enters || c.side === 0).map(c => c.hex), ...events.flatMap(e => [...(e.path || []), e.out, e.push, e.into, ...(e.slips || []).map(x => x.to)])])].filter(p => p >= 0);
  // the straight way its first attack goes, if it runs at somebody, to be shown before it happens. bar: where along it somebody can be hit, as in reach.js
  const first = events.find(e => e.key === mine[0].id && e.target && !KINDS[kind].flies), line = first?.path?.length && ['charge', 'nip'].includes(first.type) && [...first.path, cast.find(c => c.key === first.target).hex];
  const aim = line ? { from: mine[0].pos, line, bar: first.type === 'charge' ? line.slice(TUNE.runup - 1) : line } : null;
  return { area: AREA, star: mine[0].id, cast, events, before, frame, aim, keeps: !!KINDS[kind].snatches };
}
