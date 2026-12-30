// Every training that was finished, remembered between visits: what it ended with, and the three animals that did it. Having finished one is what opens the fights.
// One finished in free roam is in the high scores, but opens nothing.
const KEY = 'beast-hunter-training';

export function createRecords(store = globalThis.localStorage) {
  let saved = {};
  try { saved = JSON.parse(store?.getItem(KEY)) || {}; } catch { /* private window */ }
  const runs = (Array.isArray(saved.runs) ? saved.runs : []).filter(r => Number.isFinite(r?.n) && Array.isArray(r.kinds));
  return {
    get trained() { return runs.some(r => !r.free); },
    // the best first, and of two that are the same, the one that got there first
    get top() { return [...runs].sort((a, b) => b.n - a.n); },
    get last() { return runs.at(-1); },
    // returns the run, to find it among the others
    add(n, kinds, free = false) { const run = { n, kinds: [...kinds], ...(free && { free }) }; runs.push(run); try { store?.setItem(KEY, JSON.stringify({ runs })); } catch { /* private window */ } return run; },
  };
}
