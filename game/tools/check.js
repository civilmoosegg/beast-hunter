// Every test, as many side by side as help. Prints what failed and the numbers worth reading.
//   node game/tools/check.js
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../tests/', import.meta.url)), start = Date.now();
// The slow ones are split. Playback: body language on and off, and a quarter of the herds each. Rules: its two slowest tests, and all the others.
// The wild area: everything performed, by who has been caught, and then its visits in parts
const SLOW = ['believe the names', 'says for certain|goes for whatever'];
const LONG = 'always somewhere|three different things', VISITS = ['answers come at once|taze keeps', 'observed, identified|lost bet|leaving in', 'tokens go from', 'nobody of that species|easy to find', 'some wander off|each step says', 'long fight between|whoever does nothing'];
const SPLIT = { 'playback.test.js': ['on', 'off'].flatMap(b => ['0/4', '1/4', '2/4', '3/4'].map(part => ({ only: `language ${b}`, part }))), 'rules.test.js': [...SLOW.map(only => ({ only })), { skip: SLOW.join('|') }],
  'field.test.js': [{ only: LONG }, { skip: LONG }], 'wild.test.js': [...['nothing', 'the bison', 'the prairie dogs'].map(c => ({ only: `rules say: ${c} caught` })), ...VISITS.map(only => ({ only })), { skip: ['rules say', ...VISITS].join('|') }] };
const runs = readdirSync(dir).filter(f => f.endsWith('.test.js')).flatMap(f => (SPLIT[f] || [{}]).map(o => ({ f, ...o })));
const run = ({ f, only, skip, part }) => new Promise(done => {
  const p = spawn(process.execPath, ['--test', ...(only ? [`--test-name-pattern=${only}`] : []), ...(skip ? [`--test-skip-pattern=${skip}`] : []), dir + f], { env: { ...process.env, ...(part && { PART: part }) } }); let out = '';
  p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('close', code => done({ f, out, code }));
});
// The longest first, and not all of them at once: they would only get in each other's way
const long = r => ['wild', 'rules', 'field', 'playback', 'reach', 'shifts', 'training'].findLastIndex(f => r.f.startsWith(f)), queue = runs.sort((a, b) => (long(a) < 0) - (long(b) < 0) || long(a) - long(b)), all = [];
const next = async () => { while (queue.length) all.push(await run(queue.shift())); };
await Promise.all(Array.from({ length: Math.max(2, Math.ceil(availableParallelism() * 0.65)) }, next));
const sum = k => all.reduce((n, r) => n + +(r.out.match(new RegExp(`^ℹ ${k} (\\d+)`, 'm'))?.[1] || 0), 0);
for (const r of all) {
  if (r.code) console.log(`\n${r.f}\n${r.out.slice(Math.max(0, r.out.indexOf('failing tests'))).trim().slice(0, 3000)}`);
  for (const l of r.out.split('\n')) if (/^  \d+ rounds/.test(l)) console.log(l.trim());
}
const bad = all.some(r => r.code);
console.log(`${bad ? 'FAILED' : 'All good'}: ${sum('pass')} passed, ${sum('fail')} failed, in ${((Date.now() - start) / 1000).toFixed(0)} s`);
process.exitCode = +bad;
