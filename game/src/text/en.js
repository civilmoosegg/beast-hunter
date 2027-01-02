// English.
// Few of these words are on the screen. The long ones are only spoken, for whoever can't see the drawings that say the same: ABOUT, PLACE,
// WHY, sentence(), and what GOAL says besides its title.
import { KINDS, STATS, gives, kindOf, TUNE } from '../rules/index.js';
import { letter, wild, speciesOf } from './letter.js';

export const LANGUAGE = 'English';

// --- beasts ---
export const SHORT = { restless: 'Restless', wary: 'Wary', dominant: 'Dominant', finisher: 'Finisher', scavenger: 'Scavenger', thrower: 'Thrower', nimble: 'Nimble', territorial: 'Territorial', cheeky: 'Cheeky', dummy: 'Dummy', sparring: 'Prairie dog' };
const SPECIES = { bison: 'bison', vulture: 'vulture', dog: 'prairie dog' };
export const NAMES = Object.fromEntries(Object.keys(KINDS).map(k => [k, `${SHORT[k]} ${SPECIES[KINDS[k].species]}`]));
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const word = n => WORDS[n] ?? String(n);
export const ABOUT = {
  restless: 'Never stops running. Charges anything in a straight line, then needs a run before the next one. Once a round, it kicks back a little at whoever hurts it from beside it.',
  wary: 'Never attacks. Rallies its side: the more friends close to it, the more bravery you win. In each round, its brace stops the first two hits from up close.',
  dominant: 'Goes for whatever is closer: an enemy to strike, or a tree or a boulder to work itself up on, which makes its next strike much harder. Worked up twice, it goes for the closest enemy. If a whole round goes by and it hurts nobody, it is enraged: the next time it plays, it also charges in a straight line. It stays away from one you call wary.',
  finisher: `Circles out of reach, and dives once a round: as soon as that breaks the herd, or else on the last beat. It hits for ${STATS.finisher.graze}, and harder the more bravery the herd is missing, up to ${STATS.finisher.dive}. Whoever dodges it still takes half. Once it has landed, it cowers away from the herd.`,
  scavenger: 'Never starts anything. Walks close by, within reach, and whenever something near it gets hurt it adds a hit. You win the bravery it takes.',
  thrower: 'Takes off beside a tree or a boulder, throws a beat later at whoever you call wary or else the closest, and lands beside one again. Placed beside one, it throws twice.',
  nimble: 'Once a round, it comes up from a burrow beside one you call wary, or else the closest, and bites, which no brace stops. Or it drops into one to dodge a charge. Otherwise it dashes in a short straight line and bites. Fragile.',
  territorial: 'Bites whoever stands next to any burrow. While nobody does, its next bite grows.',
  cheeky: 'Never attacks. Twice a round it runs up to somebody and taunts them into charging it, even one that never charges or one that flies, and steps aside so they run into a tree, a boulder or their own herd. Beasts that never attack ignore its taunts. Fragile.',
};
// what the marks on the ground mean for the beast in hand
export const PLACE = {
  restless: 'Restless: charges in a line at the closest target inside the border.',
  wary: 'Wary: each friend inside the border wins you more bravery. With nobody there, it walks to one first.',
  dominant: 'Dominant: best on a marked spot, beside a tree or a boulder, where it works itself up. It strikes inside the border, and charges along it when it is enraged.',
  finisher: 'Finisher: circles above the herd, and can dive on any of them. It has no best place.',
  scavenger: 'Scavenger: adds a hit whenever something is hurt inside the border.',
  nimble: 'Nimble: bites anyone inside the border right away. Farther than that, it runs closer first.',
  territorial: 'Territorial: best on a marked spot, a burrow. It bites anyone inside the border.',
  cheeky: 'Cheeky: whoever it taunts inside the border charges it. At a marked spot, that charge runs into something, or into its own herd.',
  thrower: 'Thrower: best on a marked spot, where it throws twice. It throws inside the border.',
};
export const NEXT = { territorial: n => `Next bite +${n}`, dominant: n => `Next strike +${n}` };
// it ended its last round without hurting anybody
export const RAGING = 'Enraged: it charges this round.';
export const MIGHT = n => `Every hit +${n}`;
// how many more rounds in a row a beast can play
export const LEFT = n => (n === 0 ? 'Resting' : `${n} more ${n === 1 ? 'round' : 'rounds'}, then rests`);

// --- wild ones: a letter, and what the player thinks it is ---
export const GUESS = kind => `${SHORT[kind].toLowerCase()}?`;
const called = key => SPECIES[speciesOf(key)], Called = key => called(key).replace(/^./, c => c.toUpperCase());
// how much more or less it does in this fight than its kind always does
export const DIFFERS = (kind, n) => `${gives(kind) ? 'Rallies for' : 'Hits for'} ${n ? `${Math.abs(n)} ${n > 0 ? 'more' : 'less'}` : 'the usual'}`;
const differs = (kind, n) => (typeof n === 'number' ? ` ${DIFFERS(kind, n)}.` : '');
// certain, because it has been investigated. n: how it differs, if that is certain too
export const WAS = (at, kind, said, n, key) => `${Called(key)} ${at} was ${SHORT[kind].toLowerCase()}.${differs(kind, n)}${said ? ` You said ${SHORT[said].toLowerCase()}.` : ''}`;

// --- the goal, and choosing the squad ---
const times = n => ['never', 'once', 'twice'][n] ?? `${word(n)} times`;
// the numbers come from the rules, so the words never say anything else
export const GOAL = {
  title: 'Break the herd',
  times: times(TUNE.breaks[1]),
  about: breaks => `You have ${word(TUNE.limit)} rounds. If your side is broken ${times(breaks)} first, you lose.`,
  how: `Pick ${word(TUNE.bring)} beasts. Each round you place ${word(TUNE.field)} on the map, and they act for themselves. After ${word(TUNE.stay)} rounds in a row, a beast rests for one.`,
  place: `Choose a beast and then a spot, ${times(TUNE.field)}. Red arrows show where a bison you are sure about can charge.`,
  again: `Place ${word(TUNE.field)} beasts again. Tap a see-through one to put it back where it was.`,
};
export const HERDS = {
  each: { name: 'The meadow', about: 'Three bison' },
  colony: { name: 'Dog town', about: 'Six prairie dogs' },
  throwers: { name: 'Bare trees', about: 'Three vultures' },
  mixed: { name: 'Crossing', about: 'Two bison, a prairie dog and a vulture' },
  rush: { name: 'Stampede', about: 'A whole herd of bison' },
  shelter: { name: 'The rocks', about: 'Two bison and two vultures' },
  hard1: { name: 'The briar', about: 'Three prairie dogs and two bison' },
  tricksters: { name: 'The hills', about: 'Four prairie dogs and two bison' },
  unknown: { name: 'Anomaly', about: 'Four beasts at random' },
};
// how hard the fight is
export const LEVELS = {
  regular: { name: 'Regular', about: 'The herd\'s hits don\'t grow' },
  medium: { name: 'Medium', about: 'It hits harder, and a stranger joins it after the second break' },
  boss: { name: 'Boss', about: 'It hits harder, and all of them learn something new after each of the first breaks' },
};
// what all of them have learned to do
export const TRICK = { stampede: 'All of them charge first', brace: 'All of them brace' };
export const JOINS = 'Another bison joins the herd.';
// why a hex can't be chosen. On the screen, whatever is in the way reacts
export const WHY = {
  pick: 'Choose one of your beasts first.', solid: 'Nothing can stand there.',
  full: `Only ${word(TUNE.field)} can play. Tap the one it should replace.`, resting: 'That beast is resting this round.',
};

// --- the wild area: what each card shows, and the rest ---
export const TRAIT = {
  run: 'Runs', charge: 'Charges', counter: 'Kicks back', watch: 'Stands still', bellow: 'Bellows', brace: 'Braces', cower: 'Cowers', horn: 'Horns a tree', strike: 'Strikes', enrage: 'Rages',
  bite: 'Bites', dash: 'Runs and bites', ambush: 'Pops up and bites', vanish: 'Vanishes', home: 'Goes home', chatter: 'Calls', taunt: 'Mocks', sidestep: 'Steps aside', tunnel: 'Goes under',
  circle: 'Circles', dive: 'Dives', hover: 'Stalks', still: 'Does nothing', peck: 'Snatches', rise: 'Picks up', drop: 'Throws', land: 'Comes down',
};
export const WILDS = {
  steps: ['Scan', 'Identify', 'Recognize'],
  hold: 'Press an animal, and hold', stay: 'Stay on it', tap: 'Something new? Tap it!', same: 'Which others are the same?',
  reveal: 'Reveal', caught: 'Caught!', escaped: 'They ran away!', unknown: 'Not caught yet', roam: 'Wild area',
  placed: (n, all) => `${n} of ${all} tokens placed. Press to take the last one back`, taze: 'Taze: choose an animal. It stays still for a moment.',
  need: (n, all) => `Caught ${n} of ${all}. Breaking a herd takes ${all}`,
};

// --- the training: seven rounds with a dummy, before the first fight ---
export const TRAINS = {
  name: 'Training', of: all => `of ${all}`, order: 'Turn order', pick: n => `Pick ${n}`, over: 'Training over', scores: 'High scores', best: 'New best!',
  took: n => `Damage so far: ${n}`, brave: n => `Bravery: ${n}`, total: n => `Total: ${n}`,
  need: (n, all) => `Caught ${n} of ${all}. The training takes ${all}`, first: 'Finish the training first',
  place: 'Choose a beast and then a spot.', tools: 'The round stops. Use one tool on the dummy or an obstacle, or go on.',
};

// --- the match against the rival ship, around a big dummy ---
export const MATCH = {
  won: 'You win!', lost: 'The rival wins', tied: 'A tie!', goal: 'Highest score wins!', last: 'Last round!', over: 'Final score', choose: 'Choose your team', see: 'See the whole map', put: 'Place', tools: 'The dummy is about to shoot. Choose one tool. The rival chooses at the same time.',
  score: (side, damage, bravery) => `${side ? 'Rival' : 'You'}: ${damage} damage, ${bravery} bravery`,
  tool: { taze: 'Taze', food: 'Feed', haul: 'Lift' },
  use: {
    taze: 'Taze: the dummy shoots at the rival team.',
    food: 'Feed: your three beasts do more to the dummy, until it hits them.',
    haul: 'Lift: choose a tree or a boulder, and then where to. It stops the shot, and is thrown away.',
  },
};

// --- the map that goes between everything ---
export const ROAD = {
  new: 'New', open: 'Not won', won: 'Won', locked: 'Locked', soon: 'Not ready',
  go: 'Go', start: 'Start', play: 'Play', hard: 'Hard fight', boss: 'Boss', random: 'Random', dummy: 'Dummy', race: 'Race', bison: (n, all) => `Caught ${n} of ${all} kinds of bison`, wins: n => `${n} won`,
};

// --- the screen around the map. index.html asks for some of these by name ---
export const UI = { safe: 'Protected',
  name: 'Beast hunter', menu: 'Map', leaving: 'Leave the match?', stay: 'Stay', leave: 'Leave',
  road: 'The map. Arrow keys move along the road, and Home goes to the wild area.',
  map: 'The map. Arrow keys move a cursor, Enter places the selected beast.',
  scores: 'High scores', yard: 'The training map. Arrow keys move a cursor, Enter places the selected beast.', ship: 'Ship', rival: 'Rival', duel: 'The match. Arrow keys move a cursor, Enter places the selected beast or uses the tool.', range: 'The stampede. Arrow keys move a cursor, Enter places the selected beast or uses the tool.',
  wilds: 'The wild area. Hold on to an animal to scan it. Arrow keys move the map, plus and minus zoom, and the space bar presses in the middle.', caught: 'Caught', all: 'Free roam', 
  settings: 'Settings', language: 'Language', speed: 'Speed', turn: 'Turn your phone', volume: 'Volume', clues: 'What tells you about a beast', body: 'Body language', sound: 'Sound', words: 'Words',
  you: 'You', herd: 'Herd', last: 'Last round', result: 'Result', which: 'Which one?',
  pick: 'Pick', fight: 'Fight', begin: 'Start the fight', start: 'Start', round: 'Start round', again: 'Again', squad: 'Change squad', broken: 'Broken!', on: 'Go on', tools: 'What you can do',
};
// what you do in person when a round stops: the name of each tool, and how to use it
export const TOOL = { scan: 'Investigate', taze: 'Taze', pull: 'Pull', haul: 'Lift' };
export const USE = {
  scan: 'Investigate: choose a wild beast, and then what you say it is. If you are right you win bravery, and either way you learn what it is. Investigate it again to see how much more or less than usual it does.',
  taze: 'Taze: choose a wild beast. It is out for the rest of the round, and from then on it goes one step less. Once a fight.',
  pull: 'Pull: choose one of your beasts, and then where to, back or forward. From then on it goes one step more. Once a fight.',
  haul: 'Lift: choose a tree or a boulder, and then where to. It stays there. Once a fight.',
};
// the stampede. goal: what to do, without saying for how long
export const STAMPEDE = {
  name: 'Stampede!', goal: 'Hold on!', ship: 'Ship', about: 'Your ship is damaged. Keep your beasts brave until it is fixed.', won: 'Ship fixed!', lost: 'They ran away!', done: ['complete', 'Almost there!'],
  place: 'Place all five. They stay there until the ship is fixed.', tools: 'Use up to two tools before the herd comes. The ship gets fixed faster with each one you don\'t use.',
  tool: { bait: 'Bait', taze: 'Taze', haul: 'Lift' },
  use: {
    bait: 'Bait: choose a place. Whichever of your beasts are close to it go there. Once a round.',
    taze: 'Taze: choose one of the three columns of the herd. It stops for a while. Once a round.',
    haul: 'Lift: choose a tree, a boulder or a stone, and then where to. It stops whoever runs into it until it breaks. Once a round.',
  },
};
// the name of each step of a fight as it begins, and what to do, only the first time
export const STEP = { place: 'Placement', tap: 'Tap to place', fight: 'Fight!', turn: 'Your turn', pick: 'Pick one', over: 'Round over' };
export const VISIT = 'The round stops. Change the names if you want, and use one tool or go on.';
export const SPEED = { slow: 'Slow', normal: 'Normal', fast: 'Fast' };
export const MUTE = { on: 'Sound on', off: 'Sound off' };
export const MORE = { pick: n => `Pick ${n} more`, place: n => `Place ${n} more` };
export const ROUND = (n, all) => `Round ${n} of ${all}`;
export const BROKEN = (n, all) => `Broken ${n} of ${all}`;
export const RESULT = { won: 'Herd broken!', lost: 'You were broken', left: 'Out of time' };

// --- a round: one word over a beast, and one for each line of the list of the last round ---
export const SAY = {
  safe: 'Protected',
  charge: 'Charge!', dive: 'Dive!', drop: 'Throw!', strike: 'Strike!', peck: 'Snatch!', counter: 'Kick!', bellow: 'Bellow!', rally: 'Rally!', yip: 'Yip!', taunt: 'Taunt!', enrage: 'Enraged!',
  dodged: 'Dodged', blocked: 'Blocked!', open: 'Brace gone', braces: 'Brace!', provoked: 'Provoked', dazed: 'Dazed', clash: 'Own side!',
};
export const DID = { charge: 'Charge', dive: 'Dive', drop: 'Throw', taunt: 'Taunt', strike: 'Strike', nip: 'Bite', peck: 'Snatch', counter: 'Kick', bellow: 'Bellow', rally: 'Rally', yip: 'Yip', horn: 'Worked up', chatter: 'Worked up', enrage: 'Enraged', scan: 'Investigate', taze: 'Taze', pull: 'Pull', haul: 'Lift', cheer: 'Cheer' };
export const CAME = { safe: 'Protected', right: 'Right', wrong: 'Wrong', dodged: 'Dodged', blocked: 'Blocked', crash: 'Crash', clash: 'Own side' };

const name = (key, first) => { const t = wild(key) ? `${called(key)} ${letter(key)}` : `your ${NAMES[kindOf(key)].toLowerCase()}`; return first ? t[0].toUpperCase() + t.slice(1) : t; };
const broken = side => (side ? ' The herd breaks!' : ' You are broken!');

// One sentence about an event. sure: whether it is certain what did it. Without it, it says no more than what anybody can see
export function sentence(e, sure) {
  if (e.type === 'refill') return '';
  if (e.type === 'scan' && e.shift !== undefined) return `You investigate ${name(e.target)}.${differs(e.kind, e.shift)}`;
  if (e.type === 'scan') return `You investigate ${name(e.target)}: it is ${SHORT[e.kind].toLowerCase()}. ${e.right ? `You were right: +${e.gain}.` : `You said ${SHORT[e.as].toLowerCase()}, so you win no bravery.`}`;
  if (e.type === 'taze') return `You taze ${name(e.target)}. It is out for the rest of the round, and slower from now on.`;
  if (e.type === 'pull') return `You pull ${name(e.target)}. It goes farther from now on.`;
  if (e.type === 'haul') return `You move the ${e.on}.`;
  if (e.type === 'cheer') return `You cheer your beasts on: +${e.gain}.`;
  if (e.type === 'roll') return e.hits.map(h => (h.leaps ? `${name(h.target, true)} jumps over a bramble.` : h.guard ? `${name(h.target, true)} braces, and a bramble falls apart.` : `A bramble reaches ${name(h.target)}: ${h.immune ? 'it is protected' : `−${h.dmg}`}.${h.broke ? broken(+wild(h.target)) : ''}`)).join(' ') + (e.shows ? ` Now you know ${name(e.shows.key)}: it is ${SHORT[e.shows.kind].toLowerCase()}.${differs(e.shows.kind, e.shows.shift)}` : '');
  if (e.type === 'overrun') return ['A stampede crosses the map.', ...e.hits.map(h => (h.burrow ? `${name(h.target, true)} vanishes into a burrow.` : `It runs over ${name(h.target)}: ${h.immune ? 'it is protected' : `−${h.dmg}`}.${h.broke ? broken(+wild(h.target)) : ''}`))].join(' ') + (e.shows ? ` Now you know ${name(e.shows.key)}: it is ${SHORT[e.shows.kind].toLowerCase()}.${differs(e.shows.kind, e.shows.shift)}` : '');
  const who = name(e.key, true), slips = (e.slips || []).map(x => name(x.key) + (x.burrow ? ' vanishes into a burrow' : ' slips aside')).join(', ');
  const at = e.target && name(e.target), foe = 1 - e.side, end = (e.broke ? broken(e.end === 'crash' || e.end === 'clash' ? e.side : foe) : '') + (e.shows ? ` Now you know ${name(e.shows.key)}: it is ${SHORT[e.shows.kind].toLowerCase()}.${differs(e.shows.kind, e.shows.shift)}` : '');
  const hit = e.immune ? ': it is protected.' : `${e.guard === 'broken' ? ' and breaks its brace' : ''}: −${e.dmg}.`;
  if (e.type === 'charge') {
    const t = `${who} charges${slips && `, ${slips}`}`;
    if (e.end === 'hit') return `${t}${slips ? ', and it hits' : ' into'} ${at}${hit}${e.slam ? ` Slammed for ${e.slam} more.` : ''}${end}`;
    if (e.end === 'crash') return `${t}${slips ? ', and it crashes' : ' and crashes'} into the ${e.on}: ${e.immune ? '0' : `−${e.self}`}.${end}`;
    if (e.end === 'clash') return `${t} and it hits ${at}, on its own side${hit}${e.slam ? ` Slammed for ${e.slam} more.` : ''}${end}`;
    return t + (slips ? ' and it runs past.' : '.');
  }
  if (e.type === 'dive' && e.self !== undefined) return `${who} dives, ${slips}, and crashes into ${e.end === 'clash' ? name(e.ally) : `the ${e.on}`}: −${e.self}.${end}`;
  if (e.type === 'dive' && slips && e.dmg) return `${who} dives, ${slips}, and half of it still lands${hit}${end}`;
  if (e.type === 'dive') return e.dmg || e.immune ? `${who} dives on ${at}${hit}${end}` : `${who} dives, but ${slips}.`;
  if (e.type === 'drop') return e.dmg || e.immune ? `${who} throws something heavy at ${at}${hit}${end}` : `${who} throws something heavy, but ${slips}.`;
  if (!sure && ['taunt', 'chatter'].includes(e.type)) return `${who} jumps and yips.`;
  if (e.type === 'taunt') return `${who} taunts ${at}.`;
  const verb = { strike: 'strikes', nip: e.out === undefined ? 'bites' : 'comes out of a burrow and bites', peck: 'snatches at', counter: 'kicks back at' }[e.type];
  if (verb) return e.guard === 'held' ? `${who} ${verb}, but ${at} braces and stops it.${e.spent ? ' Its brace is gone.' : ''}` : `${who} ${verb} ${at}${e.again ? ' again' : ''}${hit}${e.type === 'peck' && e.gain ? ` It keeps ${e.gain}.` : ''}${end}`;
  if (!sure && ['bellow', 'enrage'].includes(e.type)) return `${who} bellows.`;
  if (e.type === 'bellow') return `${who} rallies its side${e.heal ? `: +${e.heal}` : ''}.`;
  const does = { horn: `horns the ${e.on} and gets worked up`, chatter: 'calls out and gets worked up', enrage: 'hurt nobody and is enraged. It will charge', dazed: 'is dazed', grounded: 'is on the ground, within reach' }[e.type];
  return does ? `${who} ${does}.` : '';
}

// --- the bison run, on a page of its own ---
export const RACE = {
  goal: 'Win the race!',
  title: 'Bison run', before: 'The bison before', after: 'The next bison', easy: 'Easy', normal: 'Normal', hard: 'Hard', go: 'Run', again: 'Again', won: 'You win!', lost: 'The rival wins', hold: 'Hold', tap: 'Double tap', click: 'Double click', lap: (n, of) => `Lap ${n} of ${of}.`,
  medals: { easy: 'Bronze medal', normal: 'Silver medal', hard: 'Gold medal' },
  field: 'The bison run. Drag things out of the way of your bison, or into the way of the rival. Hold a finger on your line to grow grass, where it runs faster. Tap the rival\'s line twice to throw a bramble.', crashed: 'Your bison is dazed.', theirs: 'The rival bison is dazed.',
};
