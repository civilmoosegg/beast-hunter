// Shares jobs between a few threads, so a long measurement ends in about a minute. It leaves half of the computer free.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';

// file: a module that calls answer() when it isn't the main thread
export function share(file, jobs) {
  const todo = jobs.map((job, i) => ({ job, i })), out = [], size = Math.min(jobs.length, Math.max(1, Math.floor(cpus().length / 2)));
  return new Promise((done, fail) => {
    let open = size;
    for (let n = 0; n < size; n++) {
      const w = new Worker(file);
      const next = () => { const t = todo.shift(); if (t) { w.i = t.i; w.postMessage(t.job); } else { w.terminate(); if (!--open) done(out); } };
      w.on('message', r => { out[w.i] = r; next(); }); w.on('error', fail); next();
    }
  });
}
export const answer = work => parentPort.on('message', async job => parentPort.postMessage(await work(job)));
export { isMainThread };
