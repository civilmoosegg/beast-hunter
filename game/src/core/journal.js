// What the player knows about the wild area, remembered between visits: the kinds they have caught, and who lives there with what has been
// registered of each one. It is the only thing that is ever saved besides the settings.
const KEY = 'beast-hunter-journal';

export function createJournal(store = globalThis.localStorage) {
  let saved = {};
  try { saved = JSON.parse(store?.getItem(KEY)) || {}; } catch { /* private window */ }
  const list = v => (Array.isArray(v) ? v : []), caught = list(saved.caught), listeners = new Set();
  const beasts = v => list(v).filter(h => h?.key && h.kind && Array.isArray(h.seen));
  let herd = beasts(saved.herd), away = beasts(saved.away), next = +saved.next || 0;
  const save = () => { try { store?.setItem(KEY, JSON.stringify({ caught, herd, away, next })); } catch { /* private window */ } };
  return {
    get caught() { return [...caught]; },
    has: kind => caught.includes(kind),
    catch(kind) { if (!caught.includes(kind)) caught.push(kind); save(); listeners.forEach(f => f(kind)); },
    listen(f) { listeners.add(f); },
    // --- who lives there: [{ key, kind, side, seen }]. seen: the names of its traits that have been registered
    get herd() { return herd; },
    get away() { return away; },      // those that went away with something registered. They can come back
    who: key => herd.find(h => h.key === key) ?? away.find(h => h.key === key),
    // Somebody comes for each of these: one of its kind that had gone away, if ready(key) says that it can, or somebody new
    settle(more, ready = () => true) {
      const come = more.map(h => { const back = away.find(x => x.kind === h.kind && ready(x.key)); away = away.filter(x => x !== back); return back ? { ...back, side: h.side } : { ...h, key: 'e' + next++, seen: [] }; });
      herd.push(...come); save(); return come;
    },
    // for good, or only until they come back
    leave(keys) { herd = herd.filter(h => !keys.includes(h.key)); save(); },
    part(keys) { away.push(...herd.filter(h => keys.includes(h.key) && h.seen.length)); this.leave(keys); },
    note(key, trait) { const { seen } = herd.find(h => h.key === key); if (!seen.includes(trait)) seen.push(trait); save(); return [...seen]; },
  };
}
