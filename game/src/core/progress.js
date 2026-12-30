// How far along the road the player is, remembered between visits: what they have won, what they have already looked at,
// and how many random fights they have won.
const KEY = 'beast-hunter-road';

export function createProgress(store = globalThis.localStorage) {
  let saved = {};
  try { saved = JSON.parse(store?.getItem(KEY)) || {}; } catch { /* private window */ }
  const list = v => (Array.isArray(v) ? v : []), won = new Set(list(saved.won)), seen = new Set(list(saved.seen));
  let random = +saved.random || 0;
  const save = () => { try { store?.setItem(KEY, JSON.stringify({ won: [...won], seen: [...seen], random })); } catch { /* private window */ } };
  return {
    won, seen,
    get random() { return random; },
    // a fight was won. The random one can be won any number of times
    win(id) { if (id === 'unknown') random++; else won.add(id); save(); },
    see(id) { if (!seen.has(id)) { seen.add(id); save(); } },
  };
}
