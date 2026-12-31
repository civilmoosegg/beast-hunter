// Is the game fair, and is every beast worth bringing? One report, in about a minute.
//   node game/tools/balance.js                     the game as it is
//   node game/tools/balance.js --against HEAD      next to an older version, playing the same fights
//   node game/tools/balance.js --fights 200        fewer fights for each herd, faster and rougher (800)
//   TUNE='{"crash":5}' node game/tools/balance.js --against HEAD      tries numbers without editing them, see tune() in player.js
// The limits are in LIMITS. A line outside them is marked, and that means "look at it", not "it is wrong".
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { player, tune, herdsOf, combos, pc, LONG } from './player.js';
import { share, answer, isMainThread } from './pool.js';

const LIMITS = {
  // Averages are over the herds that are fair enough for the campaign. A random battle can be any, so it has no limits.
  regular: [0.6, 0.7],      // wins of a casual player that uses no tool, half of the time against one of each
  tools: [0.75, 0.85],      // the same, when it does something each time the round stops
  // the harder levels: without tools, and with them
  medium: [0.5, 0.6], mediumTools: [0.65, 0.75],
  boss: [0.4, 0.5], bossTools: [0.55, 0.65],
  herd: [0.4, 0.85],        // wins against any single herd
  beast: [0.55, 0.7],       // wins with a beast in the squad, on average
  match: [0.2, 0.8],        // the same against any single herd: good and bad picks, but never the answer to everything or to nothing
  random: [0, 0.1],         // wins without thinking: choices have to matter
  late: [0, 0.1],           // fights that take more than LONG rounds, or that run out of them
  herdLate: [0, 0.25],      // the same against any single herd
  stuck: [0, 0.05],         // trios that take nothing from a herd
  rounds: [4.5, 7],
  seconds: [0, 30],         // half of the rounds are shorter than this
  longest: [0, 50],
};
const HERE = fileURLToPath(new URL('..', import.meta.url));
const load = (dir, f) => import(pathToFileURL(join(dir, 'src', f)));

// Where a regular herd is fought. Before each fight had ground of its own, all of them were on the plains
const groundOf = ({ AREAS }) => (AREAS.meadow ? 'meadow' : 'plains');

const JOBS = {
  // whole fights against one herd
  async fights({ herd, n, seed, K, tools, level = 'regular' }, rules) {
    const { TUNE, ROSTER, AREAS, LEVELS, newFight, playRound, resting } = rules, p = player(rules, seed, K), r = { n, won: 0, late: 0, stuck: 0, rounds: 0, beasts: {} };
    for (let i = 0; i < n; i++) {
      const squad = p.draw(ROSTER.map(b => b.id), TUNE.bring), wild = p.draw(herd, herd.length), spare = LEVELS?.[level].joins ? p.draw(AREAS.plains.wild, 1)[0] : null, s = newFight(wild, squad, { area: groundOf(rules), level, spare, shifts: p.deal(spare ? [...wild, spare] : wild) });
      while (!s.over) {
        for (const id of squad) if (!resting(s, id)) (r.beasts[id] ??= [0, 0, 0, 0])[3]++;
        const mine = p.choose(s); if (K) p.round(s, mine, tools); else playRound(s, mine); r.rounds++;
        for (const m of mine) r.beasts[m.id][2]++;
      }
      const won = +(s.over === 'won'); r.won += won; r.late += s.over === 'left' || s.round > LONG; r.stuck += s.over === 'left';
      for (const id of squad) { r.beasts[id][0] += won; r.beasts[id][1]++; }
    }
    return r;
  },
  // how much each trio takes from each herd in one round
  async trios({ herds, seed, part, parts }, rules) {
    const { TUNE, ROSTER, newFight, playRound } = rules, p = player(rules, seed), full = TUNE.start[1] + TUNE.reset[1] * TUNE.breaks[1], out = [];
    for (const [i, trio] of combos(ROSTER.map(b => b.id), TUNE.field).entries()) if (i % parts === part) for (const herd of herds) {
      let took = 0;
      for (let k = 0; k < 20; k++) { const s = newFight(herd, trio, { area: groundOf(rules) }); playRound(s, p.choose(s)); took += (full - p.life(s, 1)) / 20; }
      out.push({ trio, herd, took });
    }
    return out;
  },
  // how long rounds last on screen
  async seconds({ dir, herds, seed }, rules) {
    const [{ Clock }, { createSettings }, { createWorld }, { playback }] = await Promise.all(['core/clock.js', 'core/settings.js', 'view/world.js', 'cues/index.js'].map(f => load(dir, f)));
    const { TUNE, ROSTER, KINDS, kindOf, newFight, playRound } = rules, p = player(rules, seed), clock = new Clock(), times = [];
    const world = createWorld({ clock, sound: { play() {}, hush() {} }, settings: createSettings(null), area: groundOf(rules) }), hud = { beat() {}, tell() {}, broke() {}, bravery() {}, might() {}, judge() {} };
    for (const herd of [...herds, ...herds]) {
      const s = newFight(herd, p.draw(ROSTER.map(b => b.id), TUNE.bring), { area: groundOf(rules) });
      while (!s.over) {
        const mine = p.choose(s); world.clear();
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

// the levels above a regular one that can be chosen. Versions from before that could be limited offered all they had
const harderOf = ({ LEVELS = {}, OFFERED = Object.keys(LEVELS) }) => OFFERED.filter(l => l !== 'regular');

async function measure(dir, fights) {
  const rules = await load(dir, 'rules/index.js'), herds = herdsOf(rules, groundOf(rules)), lists = herds.filter(h => h.share).map(h => h.herd), one = lists.find(h => new Set(h).size === h.length);
  const jobs = [
    // herds that aren't fair don't count in the averages, so half of the fights are enough
    ...herds.flatMap(({ herd, share }, h) => (share ? [0, 1, 2, 3] : [0, 1]).map(part => ({ type: 'fights', h, herd, n: Math.ceil(fights / 4), seed: 100 * h + part, K: 6 }))),
    ...herds.flatMap(({ herd, share }, h) => (share ? [0, 1].map(part => ({ type: 'fights', tooled: h, herd, n: Math.ceil(fights / 4), seed: 100 * h + 50 + part, K: 6, tools: 6 })) : [])),
    // the harder levels, when they are offered
    ...herds.flatMap(({ herd, share }, h) => (share ? harderOf(rules).flatMap((level, l) => [0, 6].map(tools => ({ type: 'fights', hard: level + (tools ? 'Tools' : ''), of: h, level, herd, n: Math.ceil(fights / 4), seed: 7400 + 100 * l + 10 * h + tools, K: 6, tools }))) : [])),
    { type: 'fights', as: 'random', herd: one, n: fights, seed: 7001, K: 0 },
    ...[0, 1].map(part => ({ type: 'fights', as: 'careful', herd: one, n: Math.ceil(fights / 8), seed: 7100 + part, K: 25 })),
    ...[0, 1, 2, 3].map(part => ({ type: 'trios', herds: lists, seed: 7200 + part, part, parts: 4 })),
    ...[0, 1, 2].map(part => ({ type: 'seconds', herds: lists.filter((_, i) => i % 3 === part), seed: 7300 + part })),
  ].map(j => ({ ...j, dir, tune: dir === HERE ? process.env.TUNE : null }));
  const add = (a, b) => { for (const k of ['n', 'won', 'late', 'stuck', 'rounds']) a[k] = (a[k] || 0) + b[k]; return a; };
  return { jobs, read(out) {
    const of = f => jobs.map((j, i) => [j, out[i]]).filter(([j]) => f(j)), byHerd = herds.map((h, i) => ({ ...h, ...of(j => j.h === i).reduce((a, [, r]) => add(a, r), {}) })), beasts = {};
    for (const [j, r] of of(j => j.h !== undefined)) for (const [id, v] of Object.entries(r.beasts)) { const b = beasts[id] ??= [0, 0, 0, 0], w = herds[j.h].share; v.forEach((x, i) => { b[i] += x * w; }); }
    // each beast against each fair herd. next: how much better or worse than any squad does there, because some herds are easy for everybody
    const fair = byHerd.filter(h => h.share), left = byHerd.filter(h => !h.share), initials = h => h.herd.map(k => k[0].toUpperCase()).join('');
    const against = rules.ROSTER.map(({ id, kind }) => ({ kind, herds: fair.map(h => { const [won, all] = of(j => j.h === byHerd.indexOf(h)).reduce(([a, b], [, r]) => [a + (r.beasts[id]?.[0] || 0), b + (r.beasts[id]?.[1] || 0)], [0, 0]); return { rate: won / all, next: won / all - h.won / h.n, name: h.herd.join(' ') }; }) }));
    const worst = b => b.herds.reduce((a, x) => (x.rate < a.rate ? x : a)), top = b => b.herds.reduce((a, x) => (x.rate > a.rate ? x : a)), sign = x => (Math.round(100 * x) > 0 ? '+' : '') + Math.round(100 * x);
    // half of it is one of each, and the other half any fair herd
    const single = byHerd.find(h => new Set(h.herd).size === h.herd.length), mean = (f, all = byHerd) => (f(all[byHerd.indexOf(single)]) + all.reduce((n, h) => n + (h.share && h.share * f(h)), 0)) / 2;
    const unknown = f => byHerd.reduce((n, h) => n + (h.often && h.often * f(h)), 0);
    const tooled = herds.map((h, i) => ({ ...h, ...of(j => j.tooled === i).reduce((a, [, r]) => add(a, r), {}) }));
    const hard = name => of(j => j.hard === name).reduce((n, [j, r]) => n + herds[j.of].share * r.won / r.n, 0), harder = name => (harderOf(rules).includes(name) ? [['Against a ' + (name === 'medium' ? 'medium herd' : name), hard(name), LIMITS[name], pc], [`  with the tools, ${name}`, hard(name + 'Tools'), LIMITS[name + 'Tools'], pc]] : []);
    const extra = as => of(j => j.as === as).reduce((a, [, r]) => add(a, r), {}), trios = of(j => j.type === 'trios').flatMap(([, r]) => r), times = of(j => j.type === 'seconds').flatMap(([, r]) => r).sort((a, b) => a - b);
    const random = extra('random'), careful = extra('careful'), took = {};
    for (const t of trios) { const k = t.trio.map(rules.kindOf).join(' + '); (took[k] ??= []).push(t.took); }
    const everywhere = Object.entries(took).filter(([, l]) => l.every(x => x <= 1)).map(([k]) => k), ranked = Object.entries(took).map(([k, l]) => [k, l.reduce((a, b) => a + b) / l.length]).sort((a, b) => b[1] - a[1]);
    return {
      lines: [
        ['A regular fight is won', mean(h => h.won / h.n), LIMITS.regular, pc], ['  using the tools', mean(h => h.won / h.n, tooled), LIMITS.tools, pc], ['  one of each', single.won / single.n, null, pc], ['  unknown herd', unknown(h => h.won / h.n), null, pc],
        ['  by random choices', random.won / random.n, LIMITS.random, pc], ['  by a careful player', careful.won / careful.n, null, pc],
        ...harder('medium'), ...harder('boss'),
        ['Rounds in a fight', mean(h => h.rounds / h.n), LIMITS.rounds, x => x.toFixed(1)], [`Fights longer than ${LONG} rounds`, mean(h => h.late / h.n), LIMITS.late, pc], ['  with an unknown herd', unknown(h => h.late / h.n), null, pc], ['  that run out of them', unknown(h => h.stuck / h.n), null, x => (100 * x).toFixed(1) + '%'],
        ['Seconds in half of the rounds', times[times.length >> 1], LIMITS.seconds, x => x.toFixed(0) + ' s'], ['  in the longest', times.at(-1), LIMITS.longest, x => x.toFixed(0) + ' s'],
        ['Trios that get nowhere', trios.filter(t => t.took <= 1).length / trios.length, LIMITS.stuck, x => (x * 100).toFixed(1) + '%'],
        ['Won against'],
        ...fair.map(h => ['  ' + h.herd.join(' '), h.won / h.n, LIMITS.herd, pc]),
        ...(left.length ? [['Not fair, only in random battles']] : []),
        ...left.map(h => ['  ' + h.herd.join(' '), h.won / h.n, LIMITS.herd, pc, { left: h.late / h.n > LIMITS.herdLate[1] ? `   takes more than ${LONG} rounds in ${pc(h.late / h.n)}` : '   <-- fair enough now' }]),
        [`Takes more than ${LONG} rounds against`],
        ...fair.map(h => ['  ' + h.herd.join(' '), h.late / h.n, LIMITS.herdLate, pc]),
        ['Won with it in the squad'],
        ...rules.ROSTER.map(b => ['  ' + b.kind, beasts[b.id][0] / beasts[b.id][1], LIMITS.beast, pc]),
        ['Its worst herd'],
        ...against.map(b => ['  ' + b.kind, worst(b).rate, LIMITS.match, pc, { which: worst(b).name }]),
        ['Its best herd'],
        ...against.map(b => ['  ' + b.kind, top(b).rate, LIMITS.match, pc, { which: top(b).name }]),
        ['Placed when it could be'],
        ...rules.ROSTER.map(b => ['  ' + b.kind, beasts[b.id][2] / beasts[b.id][3], null, pc]),
      ],
      notes: [`Points better or worse than the average squad against each herd:\n${''.padEnd(14)}${fair.map(h => initials(h).padStart(6)).join('')}\n${against.map(b => ('  ' + b.kind).padEnd(14) + b.herds.map(x => sign(x.next).padStart(6)).join('')).join('\n')}`, `Trios that get nowhere, by herd: ${lists.map(h => `${h.join(' ')} ${pc(trios.filter(t => t.herd.join() === h.join() && t.took <= 1).length, trios.length / lists.length)}`).join(', ')}`, `Never get anywhere against any herd: ${everywhere.join(', ') || 'none'}`, `Take the most: ${ranked.slice(0, 3).map(([k, v]) => `${k} (${v.toFixed(0)})`).join(', ')}`, `Take the least: ${ranked.slice(-3).map(([k, v]) => `${k} (${v.toFixed(0)})`).join(', ')}`],
    };
  } };
}

if (!isMainThread) answer(async job => {
  const rules = await load(job.dir, 'rules/index.js');
  if (job.tune) tune(rules, job.tune);
  return JOBS[job.type](job, rules);
});
else {
  const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; }, fights = +(arg('fights') || 800), ref = arg('against'), start = Date.now();
  let old = null;
  if (ref) { old = mkdtempSync(join(tmpdir(), 'beast-')); execFileSync('tar', ['-xf', '-'], { cwd: old, input: execFileSync('git', ['archive', '--format=tar', `${ref}:game`], { cwd: join(HERE, '..'), maxBuffer: 1 << 28 }) }); }
  try {
    const now = await measure(HERE, fights), was = old && await measure(old, fights), out = await share(new URL(import.meta.url), [...now.jobs, ...(was?.jobs || [])]);
    const a = now.read(out.slice(0, now.jobs.length)), b = was?.read(out.slice(now.jobs.length)), then = new Map(b?.lines.map(l => [l[0], l]));
    // a name can come up under several headings
    let head = ''; const keyed = lines => { let h = ''; return new Map(lines.map(l => { if (l.length === 1) h = l[0]; return [h + l[0], l]; })); }, before = b && keyed(b.lines);
    console.log(`${''.padEnd(34)}${'now'.padStart(7)}${b ? ref.slice(0, 9).padStart(11) : ''}   limits`);
    for (const l of a.lines) {
      const [name, v, limit, show, { which, left } = {}] = l;
      if (l.length === 1) { head = name; console.log(name); continue; }
      const off = limit && (v < limit[0] || v > limit[1]), w = (before?.get(head + name) ?? (left && before?.get('Won against' + name)))?.[1];
      console.log(`${name.padEnd(34)}${show(v).padStart(7)}${b ? (w === undefined ? '-' : show(w)).padStart(11) : ''}${limit ? `   ${show(limit[0])} to ${show(limit[1])}${which ? `   ${which}` : ''}${left ? (off ? '' : left) : off ? '   <-- LOOK' : ''}` : ''}`);
    }
    a.notes.forEach(n => console.log(n));
    // two versions play the same fights, so a difference is less noisy than each number on its own
    console.log(`${fights} fights for each herd: a herd's or a beast's number can be off by about ${Math.round(200 * Math.sqrt(0.24 / fights))} points. ${((Date.now() - start) / 1000).toFixed(0)} s.`);
  } finally { if (old) rmSync(old, { recursive: true, force: true }); }
}
