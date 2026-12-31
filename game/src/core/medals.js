// The medals of the race, remembered between visits: which levels each bison has won.
const KEY = 'beast-hunter-medals';
export const LEVELS = ['easy', 'normal', 'hard'];      // bronze, silver and gold

export function createMedals(store = globalThis.localStorage) {
  let saved = {};
  try { saved = JSON.parse(store?.getItem(KEY)) || {}; } catch { /* private window */ }
  const of = kind => LEVELS.filter(l => Array.isArray(saved[kind]) && saved[kind].includes(l));
  return {
    of,
    // that bison won at that level. It says whether the medal is new
    win(kind, level) {
      if (of(kind).includes(level)) return false;
      saved[kind] = [...of(kind), level]; try { store?.setItem(KEY, JSON.stringify(saved)); } catch { /* private window */ }
      return true;
    },
  };
}
