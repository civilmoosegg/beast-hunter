// Every test, side by side. Prints what failed and the numbers worth reading.
//   node game/tools/check.js
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../tests/', import.meta.url)), start = Date.now();
// the playback tests are slow, so they are split: body language on and off, and half of the herds each
const runs = readdirSync(dir).filter(f => f.endsWith('.test.js')).flatMap(f => (f.startsWith('playback') ? ['on', 'off'].flatMap(b => ['0/2', '1/2'].map(part => ({ f, only: `language ${b}`, part }))) : [{ f }]));
const run = ({ f, only, part }) => new Promise(done => {
  const p = spawn(process.execPath, ['--test', ...(only ? [`--test-name-pattern=${only}`] : []), dir + f], { env: { ...process.env, ...(part && { PART: part }) } }); let out = '';
  p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('close', code => done({ f, out, code }));
});
const all = await Promise.all(runs.map(run)), sum = k => all.reduce((n, r) => n + +(r.out.match(new RegExp(`^ℹ ${k} (\\d+)`, 'm'))?.[1] || 0), 0);
for (const r of all) {
  if (r.code) console.log(`\n${r.f}\n${r.out.slice(Math.max(0, r.out.indexOf('failing tests'))).trim().slice(0, 3000)}`);
  for (const l of r.out.split('\n')) if (/^  \d+ rounds/.test(l)) console.log(l.trim());
}
const bad = all.some(r => r.code);
console.log(`${bad ? 'FAILED' : 'All good'}: ${sum('pass')} passed, ${sum('fail')} failed, in ${((Date.now() - start) / 1000).toFixed(0)} s`);
process.exitCode = +bad;
