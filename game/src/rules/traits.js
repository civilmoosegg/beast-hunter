// What gives each kind away: what it does that can be seen, as { name: whether an event is `key` doing it }.
// Three different ones say what it is. Some are shared, like charging: it is the three together that name a beast.
// Of two bites only the first one counts. Doing nothing is one too, when it is part of who it is.
import { besides } from './besides.js';

const does = (type, also = () => true) => (e, key) => e.key === key && e.type === type && also(e);
const slips = below => (e, key) => !!e.slips?.some(x => x.key === key && x.burrow === below);
const guards = how => (e, key) => e.target === key && e.guard === how;
const either = (...list) => (e, key) => list.some(f => f(e, key));

export const TRAITS = besides({
  restless: { run: does('run'), charge: does('charge'), counter: does('counter') },
  wary: { watch: does('watch'), bellow: does('bellow'), brace: guards('held'), cower: either(guards('broken'), does('back')) },
  dominant: { horn: does('horn'), strike: does('strike'), enrage: does('enrage'), charge: does('charge') },
  nimble: { bite: does('nip', e => !e.again && e.out === undefined && !e.path), dash: does('nip', e => !!e.path), ambush: does('nip', e => e.out !== undefined), vanish: slips(true) },
  territorial: { home: does('walk', e => e.home), chatter: does('chatter'), bite: does('nip', e => !e.again && e.out === undefined), ambush: does('nip', e => e.out !== undefined) },
  cheeky: { taunt: does('taunt'), sidestep: slips(false), bite: does('nip', e => !e.again), tunnel: does('tunnel') },
  finisher: { circle: does('fly'), dive: does('dive'), cower: either(does('back'), does('grounded')) },
  scavenger: { hover: does('fly'), still: does('wait'), peck: does('peck') },
  thrower: { rise: does('rise'), drop: does('drop'), land: does('land') },
}, { dummy: {}, sparring: { charge: does('charge'), bite: does('nip') } });
export const ENOUGH = 3;      // different ones that say what it is

// what `key`, of this kind, shows in an event: the name of a trait, or undefined
export const shows = (kind, key, e) => Object.keys(TRAITS[kind]).find(t => TRAITS[kind][t](e, key));
