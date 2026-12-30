// Adds to a list of all the beasts what has a place in a round and isn't one of them: the dummy of the training, and the prairie dog that spars there.
// They can be asked for by name, but whoever goes over the list never finds them. So nobody catches them, meets them in the wild area or brings them to a fight.
export function besides(list, more) { for (const k in more) Object.defineProperty(list, k, { value: more[k] }); return list; }
