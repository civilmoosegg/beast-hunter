// Every word the player reads, in one place, so it can be rewritten or translated without touching anything else.
import { kindOf, mapOf, TUNE } from '../rules/index.js';

export const NAMES = { restless: 'Restless bison', wary: 'Wary bison', dominant: 'Dominant bison', vulture: 'Vulture', dog: 'Prairie dog' };
export const short = kind => NAMES[kind].replace(' bison', '');
export const ABOUT = {
  restless: 'Never stops running. Charges anything in a straight line, then needs a run before the next one. Kicks through a guard.',
  wary: 'Dodges the first hit. Keeps its distance and bellows to strengthen its partner, until something spooks it.',
  dominant: 'Works itself up on the boulder. Once challenged, it charges whoever has fought the least.',
  vulture: 'Circles out of reach, then dives on beat 4. The more bravery the enemy is missing, the harder it hits.',
  dog: 'Dodges the first hit by dropping into another burrow, then bites with many small nips. Fragile.',
};
export const PLAN = {
  press: ['Press', 'Everyone goes on the attack.'],
  hold: ['Hold', `Brace and strike back at neighbors. Recover ${TUNE.hold}.`],
  clear: ['Stay clear', `Back away and sidestep one hit each. Recover ${TUNE.clear}.`],
  bait: ['Bait', 'Taunt, sidestep the charge, then hit hard on beats 4 and 5.'],
};
export const HERDS = [
  { name: 'Two bison', about: 'One restless, one wary', of: ['restless', 'wary'] },
  { name: 'Unknown herd', about: 'Two bison at random, any personality', of: null },
];
export const letter = key => 'AB'[+key[1]];

const wild = key => key[0] === 'e';
const name = (key, first) => { const t = wild(key) ? `bison ${letter(key)}` : `your ${NAMES[kindOf(key)].toLowerCase()}`; return first ? t[0].toUpperCase() + t.slice(1) : t; };
const broken = side => (side ? ' The herd breaks!' : ' You are broken!');

// One sentence about an event.
export function sentence(e, area = 'plains') {
  if (e.type === 'recover') return `${e.side ? 'The herd catches its breath' : 'You recover'}: +${e.gain}.`;
  const who = name(e.key, true), slips = (e.slips || []).map(x => name(x.key) + (x.burrow ? ' vanishes into a burrow' : ' slips aside')).join(', ');
  const at = e.target && name(e.target), hit = e.dmg ? `: −${e.dmg}.` : '', foe = 1 - e.side, end = e.broke ? broken(e.type === 'charge' && e.end === 'crash' ? e.side : foe) : '';
  if (e.type === 'charge') {
    let t = `${who} ${e.kick ? 'kicks out' : 'charges'}${slips && `, ${slips}`}`;
    if (e.end === 'hit') return `${t}${slips ? ', and it hits' : e.kick ? ' at' : ' into'} ${at}${hit}${e.slam ? ` Slammed for ${e.slam} more.` : ''}${end}`;
    if (e.end === 'crash') return `${t}${slips ? ', and it crashes' : ' and crashes'} into the ${e.into === mapOf(area).boulder ? 'boulder' : 'tree'}: −${e.self}.${end}`;
    return t + (slips ? ' and it runs past.' : '.');
  }
  if (e.type === 'dive') return e.dmg ? `${who} dives on ${at}${hit}${end}` : `${who} dives, but ${slips}.`;
  if (e.type === 'nip') return e.dmg ? `${who} nips ${at}${hit}${end}` : `${who} nips, but ${slips}.`;
  const does = { bellow: 'bellows. Its partner will hit harder', horn: 'horns the boulder and gets worked up', taunt: 'taunts the herd', dazed: 'is dazed', grounded: 'is on the ground, within reach' }[e.type];
  return does ? `${who} ${does}.` : '';
}
