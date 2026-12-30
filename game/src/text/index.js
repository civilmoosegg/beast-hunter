// Every word in the game, in one place, so it can be rewritten or translated without touching anything else.
// One file for each language, and all of them have the same names in them. To add one: its file, and a line in ALL.
// `text` holds the language in use. Read from it every time (text.SAY.charge) and never keep a copy, because the player can switch
// in the middle of a fight.
import * as en from './en.js';
import * as es from './es.js';
export { letter, seat } from './letter.js';

export const ALL = { en, es };
export const LANGUAGES = Object.fromEntries(Object.entries(ALL).map(([id, l]) => [id, l.LANGUAGE]));
export const text = { ...en };
let now = 'en';
export const language = () => now;
export function use(id) { now = ALL[id] ? id : 'en'; Object.assign(text, ALL[now]); }
// the first language the browser asks for that there is. `wanted` is a list like ['es-CO', 'en']
export const preferred = (wanted = globalThis.navigator?.languages ?? []) => wanted.map(l => l.slice(0, 2).toLowerCase()).find(l => ALL[l]) ?? 'en';
