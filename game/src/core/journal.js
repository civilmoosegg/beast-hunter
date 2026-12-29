// What the player knows about the wild area, remembered between visits: the kinds they have caught, and who lives there with what has been
// registered of each one. It is the only thing that is ever saved besides the settings.
const KEY = 'beast-hunter-journal';

export function createJournal(store = globalThis.localStorage) {
  let saved = {};
  try { saved = JSON.parse(store?.getItem(KEY)) || {}; } catch { /* private window */ }
  const list = v => (Array.isArray(v) ? v : []), caught = list(saved.caught), listeners = new Set();
  let herd = list(saved.herd).filter(h => h?.key && h.kind && Array.isArray(h.seen)), next = +saved.next || 0;
  const save = () => { try { store?.setItem(KEY, JSON.stringify({ caught, herd, next })); } catch { /* private window */ } };
  return {
    get caught() { return [...caught]; },
    has: kind => caught.includes(kind),
    catch(kind) { if (!caught.includes(kind)) caught.push(kind); save(); listeners.forEach(f => f(kind)); },
    listen(f) { listeners.add(f); },
    // --- who lives there: [{ key, kind, side, seen }]. seen: the names of its traits that have been registered
    get herd() { return herd; },
    who: key => herd.find(h => h.key === key),
    settle(more) { const come = more.map(h => ({ ...h, key: 'e' + next++, seen: [] })); herd.push(...come); save(); return come; },
    leave(keys) { herd = herd.filter(h => !keys.includes(h.key)); save(); },
    note(key, trait) { const { seen } = herd.find(h => h.key === key); if (!seen.includes(trait)) seen.push(trait); save(); return [...seen]; },
  };
}
