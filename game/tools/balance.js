// Is the game fair, and is every beast worth bringing? One report, in about a minute, or two with --against: every fight of the road, and the random battles.
//   node game/tools/balance.js                     the game as it is
//   node game/tools/balance.js --against HEAD      next to an older version, playing the same fights
//   node game/tools/balance.js --fights 200        fewer of each, faster and rougher (400)
//   TUNE='{"crash":5}' node game/tools/balance.js --against HEAD      tries numbers without editing them, see tune() in player.js
// The limits are in LIMITS. A line outside them is marked, and that means "look at it", not "it is wrong".
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { player, tune, combos, pc, LONG } from './player.js';
import { share, answer, isMainThread } from './pool.js';

const LIMITS = {
  // Wins of a casual player that uses no tool, for the fights of the road that have a target. The first two are easy on purpose
  each: [0.9, 1], colony: [0.85, 0.95], throwers: [0.8, 0.9], hard1: [0.65, 0.75],
  beast: [-0.1, 0.05],      // how much more or less is won with a beast in the squad, on average
  match: [-0.4, 0.2],       // the same in any single fight: good and bad picks, but never the answer to everything or to nothing
  luck: [0, 0.1],           // wins without thinking: choices have to matter. Not in the first ones
  late: [0, 0.25],          // fights that take more than LONG rounds
  stuck: [0, 0.05],         // trios that take nothing from a herd
  seconds: [0, 30],         // half of the rounds are shorter than this
  longest: [0, 50],
};
const HERE = fileURLToPath(new URL('..', import.meta.url));
const load = (dir, f) => import(pathToFileURL(join(dir, 'src', f)));

// Something for each place of a fight of the road, or a random battle. Before these had a rule of their own, they were three of the area's
const RANDOM = 'random';
function battle({ TUNE, AREAS, anyBattle, canCome = () => true }, road, id, p) {
  if (id !== RANDOM) return { area: road[id].area, herd: p.draw(road[id].of.map(k => (Array.isArray(k) ? p.draw(k, 1)[0] : k)), road[id].of.length) };
  const { area } = road.unknown; if (anyBattle) return { area, ...anyBattle(area, p.rand) };
  let herd; do herd = Array.from({ length: TUNE.field }, () => p.draw(AREAS[area].wild, 1)[0]); while (!canCome(herd)); return { area, herd };
}
const TYPES = { bison: b => !b.any, 'any species': b => b.any, 'with a bramble': b => !!b.hazard?.brambles, 'with a stampede': b => !!b.hazard?.stampede };

const JOBS = {
  // whole fights. types: the same, only for the random battles of each type
  async fights({ dir, id, n, seed, K, tools }, rules) {
    const { HERDS: road } = await load(dir, 'core/road.js'), { TUNE, ROSTER, KINDS, newFight, playRound, resting } = rules, p = player(rules, seed, K), r = { n, won: 0, late: 0, rounds: 0, beasts: {}, types: {} };
    for (let i = 0; i < n; i++) {
      const b = battle(rules, road, id, p), squad = p.draw(ROSTER.map(b => b.id), TUNE.bring), s = newFight(b.herd, squad, { area: b.area, shifts: p.deal(b.herd), hazard: b.hazard ?? {} });
      while (!s.over) {
        for (const id of squad) if (!resting(s, id)) (r.beasts[id] ??= [0, 0, 0, 0])[3]++;
        const mine = p.choose(s); if (K) p.round(s, mine, tools); else playRound(s, mine); r.rounds++;
        for (const m of mine) r.beasts[m.id][2]++;
      }
      const won = +(s.over === 'won'); r.won += won; r.late += s.over === 'left' || s.round > LONG;
      for (const id of squad) { r.beasts[id][0] += won; r.beasts[id][1]++; }
      b.any = b.herd.some(k => KINDS[k].species !== 'bison'); if (id === RANDOM) for (const t in TYPES) if (TYPES[t](b)) { const x = r.types[t] ??= [0, 0]; x[0] += won; x[1]++; }
    }
    return r;
  },
  // how much each trio takes from each herd of the road in one round
  async trios({ dir, ids, seed, part, parts }, rules) {
    const { HERDS: road } = await load(dir, 'core/road.js'), { TUNE, ROSTER, newFight, playRound } = rules, p = player(rules, seed), out = [];
    for (const [i, trio] of combos(ROSTER.map(b => b.id), TUNE.field).entries()) if (i % parts === part) for (const id of ids) {
      let took = 0;
      for (let k = 0; k < 12; k++) { const { herd, area } = battle(rules, road, id, p), s = newFight(herd, trio, { area }), had = p.life(s, 1); playRound(s, p.choose(s)); took += (had - p.life(s, 1)) / 12; }
      out.push({ trio, id, took });
    }
    return out;
  },
  // how long rounds last on screen, on every ground
  async seconds({ dir, ids, seed }, rules) {
    const [{ Clock }, { createSettings }, { createWorld }, { playback }, { HERDS: road }] = await Promise.all(['core/clock.js', 'core/settings.js', 'view/world.js', 'cues/index.js', 'core/road.js'].map(f => load(dir, f)));
    const { TUNE, ROSTER, kindOf, newFight, playRound } = rules, p = player(rules, seed), times = [];
    const hud = { beat() {}, tell() {}, broke() {}, bravery() {}, might() {}, judge() {} };
    for (const id of ids) {
      const b = battle(rules, road, id, p), clock = new Clock(), world = createWorld({ clock, sound: { play() {}, hush() {} }, settings: createSettings(null), area: b.area });
      const s = newFight(b.herd, p.draw(ROSTER.map(b => b.id), TUNE.bring), { area: b.area, hazard: b.hazard ?? {} });
      while (!s.over) {
        const mine = p.choose(s); world.clear(); world.props.stand(s.solids); world.brambles.set(s.brambles);
        mine.forEach(m => world.add({ key: m.id, kind: kindOf(m.id), side: 0, hex: m.pos })); s.wild.forEach(w => world.add({ key: w.key, kind: w.kind, side: 1, hex: w.pos }));
        const before = { pool: [...s.pool], breaks: [...s.breaks] }, events = playRound(s, mine); let over = false, t = 0;
        playback(world, hud, events, before).then(() => { over = true; });
        while (!over) { world.update(clock.tick(16), 16); t += 16; await new Promise(r => setImmediate(r)); }
        times.push(t / 1000);
      }
    }
    return times;
  },
};

async function measure(dir, fights) {
  const rules = await load(dir, 'rules/index.js'), { HERDS: road } = await load(dir, 'core/road.js'), ids = [...Object.keys(road).filter(id => road[id].of && !road[id].runs), RANDOM], split = (n, o) => Array.from({ length: n }, (_, part) => ({ ...o, part, parts: n, seed: o.seed + part }));
  // the random battles are of many types, so there are more of them
  const many = id => (id === RANDOM ? 3 : 1), jobs = [
    ...ids.flatMap((id, h) => split(3 * many(id), { type: 'fights', as: 'plain', id, n: Math.ceil(fights / 3), seed: 100 * h, K: 6 })),
    ...ids.flatMap((id, h) => split(2, { type: 'fights', as: 'tools', id, n: Math.ceil(fights / 8), seed: 100 * h + 50, K: 6, tools: 6 })),
    ...ids.map((id, h) => ({ type: 'fights', as: 'luck', id, n: Math.ceil(fights / 2), seed: 7000 + h, K: 0 })),
    ...split(4, { type: 'trios', ids: ids.filter(id => id !== RANDOM), seed: 7200 }),
    ...ids.map((id, h) => ({ type: 'seconds', ids: [id], seed: 7300 + h })),
  ].map(j => ({ ...j, dir, tune: dir === HERE ? process.env.TUNE : null }));
  const add = (a, b) => { for (const k of ['n', 'won', 'late', 'rounds']) a[k] = (a[k] || 0) + b[k]; for (const g of ['beasts', 'types']) { a[g] ??= {}; for (const [k, v] of Object.entries(b[g])) { const x = a[g][k] ??= v.map(() => 0); v.forEach((n, i) => { x[i] += n; }); } } return a; };
  return { jobs, read(out) {
    const of = f => jobs.map((j, i) => [j, out[i]]).filter(([j]) => f(j)), sum = (as, id) => of(j => j.as === as && j.id === id).reduce((a, [, r]) => add(a, r), {});
    const all = ids.map(id => ({ id, ...sum('plain', id) })), tooled = ids.map(id => sum('tools', id)), luck = ids.map(id => sum('luck', id)), rate = x => x.won / x.n;
    // how much more or less is won with each beast in the squad than in general, in each fight. The easy ones say nothing about anybody
    const says = all.filter(x => rate(x) < 0.95), beasts = rules.ROSTER.map(({ id, kind }) => { const next = says.map(x => x.beasts[id][0] / x.beasts[id][1] - rate(x)), at = f => next.indexOf(f(...next)); return { id, kind, next, mean: next.reduce((a, b) => a + b, 0) / next.length, worst: at(Math.min), best: at(Math.max) }; });
    const placed = id => all.reduce((a, x) => a + x.beasts[id][2], 0) / all.reduce((a, x) => a + x.beasts[id][3], 0), sign = x => (Math.round(100 * x) > 0 ? '+' : '') + Math.round(100 * x);
    const trios = of(j => j.type === 'trios').flatMap(([, r]) => r), times = of(j => j.type === 'seconds').flatMap(([, r]) => r).sort((a, b) => a - b), took = {};
    for (const t of trios) (took[t.trio.map(rules.kindOf).join(' + ')] ??= []).push(t.took);
    const ranked = Object.entries(took).map(([k, l]) => [k, l.reduce((a, b) => a + b) / l.length]).sort((a, b) => b[1] - a[1]), nowhere = Object.entries(took).filter(([, l]) => l.every(x => x <= 1)).map(([k]) => k), types = all.at(-1).types;
    return {
      lines: [
        ['Won'], ...all.map(x => ['  ' + x.id, rate(x), LIMITS[x.id], pc]), ...Object.keys(TYPES).filter(t => types[t]).map(t => ['    ' + t, types[t][0] / types[t][1], null, pc]),
        ['Won using the tools'], ...all.map((x, i) => ['  ' + x.id, rate(tooled[i]), null, pc]),
        ['Won by random choices'], ...all.map((x, i) => ['  ' + x.id, rate(luck[i]), LIMITS[x.id]?.[0] >= 0.8 ? null : LIMITS.luck, pc]),
        ['Rounds'], ...all.map(x => ['  ' + x.id, x.rounds / x.n, null, x => x.toFixed(1)]),
        [`Takes more than ${LONG} rounds`], ...all.map(x => ['  ' + x.id, x.late / x.n, LIMITS.late, pc]),
        ['Seconds in half of the rounds', times[times.length >> 1], LIMITS.seconds, x => x.toFixed(0) + ' s'], ['  in the longest', times.at(-1), LIMITS.longest, x => x.toFixed(0) + ' s'],
        ['Trios that get nowhere', trios.filter(t => t.took <= 1).length / trios.length, LIMITS.stuck, x => (x * 100).toFixed(1) + '%'],
        ['Points more or less with it in the squad'], ...beasts.map(b => ['  ' + b.kind, b.mean, LIMITS.beast, sign]),
        ['Where it is worst'], ...beasts.map(b => ['  ' + b.kind, b.next[b.worst], LIMITS.match, sign, says[b.worst].id]),
        ['Where it is best'], ...beasts.map(b => ['  ' + b.kind, b.next[b.best], LIMITS.match, sign, says[b.best].id]),
        ['Placed when it could be'], ...beasts.map(b => ['  ' + b.kind, placed(b.id), null, pc]),
      ],
      notes: [`Points more or less with it in the squad, in each fight that isn't always won:\n${''.padEnd(14)}${says.map(x => x.id.slice(0, 9).padStart(11)).join('')}\n${beasts.map(b => ('  ' + b.kind).padEnd(14) + b.next.map(x => sign(x).padStart(11)).join('')).join('\n')}`,
        `Trios that get nowhere against anybody: ${nowhere.join(', ') || 'none'}`, `Trios that take the most: ${ranked.slice(0, 3).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`],
    };
  } };
}

if (!isMainThread) answer(async job => {
  const rules = await load(job.dir, 'rules/index.js');
  if (job.tune) tune(rules, job.tune);
  return JOBS[job.type](job, rules);
});
else {
  const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; }, fights = +(arg('fights') || 400), ref = arg('against'), start = Date.now();
  let old = null;
  if (ref) { old = mkdtempSync(join(tmpdir(), 'beast-')); execFileSync('tar', ['-xf', '-'], { cwd: old, input: execFileSync('git', ['archive', '--format=tar', `${ref}:game`], { cwd: join(HERE, '..'), maxBuffer: 1 << 28 }) }); }
  try {
    const now = await measure(HERE, fights), was = old && await measure(old, fights), out = await share(new URL(import.meta.url), [...now.jobs, ...(was?.jobs || [])]);
    const a = now.read(out.slice(0, now.jobs.length)), b = was?.read(out.slice(now.jobs.length)), then = new Map(b?.lines.map(l => [l[0], l]));
    // a name can come up under several headings
    let head = ''; const keyed = lines => { let h = ''; return new Map(lines.map(l => { if (l.length === 1) h = l[0]; return [h + l[0], l]; })); }, before = b && keyed(b.lines);
    console.log(`${''.padEnd(34)}${'now'.padStart(7)}${b ? ref.slice(0, 9).padStart(11) : ''}   limits`);
    for (const l of a.lines) {
      const [name, v, limit, show, where] = l;
      if (l.length === 1) { head = name; console.log(name); continue; }
      const off = limit && (v < limit[0] || v > limit[1]), w = before?.get(head + name)?.[1];
      console.log(`${name.padEnd(34)}${show(v).padStart(7)}${b ? (w === undefined ? '-' : show(w)).padStart(11) : ''}${limit ? `   ${show(limit[0])} to ${show(limit[1])}${where ? `   ${where}` : ''}${off ? '   <-- LOOK' : ''}` : ''}`);
    }
    a.notes.forEach(n => console.log(n));
    // two versions play the same fights, so a difference is less noisy than each number on its own
    console.log(`${fights} of each fight: a number can be off by about ${Math.round(200 * Math.sqrt(0.24 / fights))} points. ${((Date.now() - start) / 1000).toFixed(0)} s.`);
  } finally { if (old) rmSync(old, { recursive: true, force: true }); }
}
