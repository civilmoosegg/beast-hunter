// Español. The same names as in en.js, and written as a person would say it, not word by word.
// The player is "tú". The game's own words are always the same ones:
//   beast bestia · herd manada · side bando · squad equipo · round ronda · beat tiempo · spot sitio · bravery valentía
//   break doblegar · brace guardia · charge embestida · bellow bramido · rally ánimo · burrow madriguera · boulder roca · worked up furia · enraged con rabia
import { KINDS, STATS, gives, kindOf, TUNE } from '../rules/index.js';
import { letter, wild, speciesOf } from './letter.js';

export const LANGUAGE = 'Español';

// --- beasts ---
export const SHORT = { restless: 'Inquieto', wary: 'Cauteloso', dominant: 'Dominante', finisher: 'Rematador', scavenger: 'Carroñero', thrower: 'Lanzador', nimble: 'Ágil', territorial: 'Territorial', cheeky: 'Burlón', dummy: 'Muñeco', sparring: 'Perrito' };
const SPECIES = { bison: 'Bisonte', vulture: 'Buitre', dog: 'Perrito de la pradera' };
export const NAMES = Object.fromEntries(Object.keys(KINDS).map(k => [k, `${SPECIES[KINDS[k].species]} ${SHORT[k].toLowerCase()}`]));
const WORDS = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];       // always counting something feminine
const word = n => WORDS[n] ?? String(n);
export const ABOUT = {
  restless: 'No para de correr. Embiste todo lo que tenga en línea recta, y luego necesita correr antes de la siguiente. Una vez por ronda le da una coz floja a quien lo hiera desde al lado.',
  wary: 'Nunca ataca. Da ánimo a los suyos: cuantos más tenga cerca, más valentía ganas. En cada ronda, su guardia frena los dos primeros golpes de cerca.',
  dominant: 'Va por lo que tenga más cerca: un enemigo para golpearlo, o un árbol o una roca para enfurecerse, y así su próximo golpe es mucho más fuerte. Enfurecido dos veces, va por el enemigo más cercano. Si pasa una ronda entera sin herir a nadie, se llena de rabia: la próxima vez que juegue, también embiste en línea recta. Evita al que tú llames cauteloso.',
  finisher: `Vuela en círculos, fuera de alcance, y se lanza en picada una vez por ronda: en cuanto eso doblegue a la manada, o si no en el último tiempo. Quita ${STATS.finisher.graze}, y más cuanta más valentía le falte a la manada, hasta ${STATS.finisher.dive}. A quien lo esquiva le quita la mitad. Después de golpear, se encoge lejos de la manada.`,
  scavenger: 'Nunca empieza nada. Camina cerca, al alcance, y cada vez que algo cerca sale herido le da un picotazo. Tú ganas la valentía que quita.',
  thrower: 'Despega junto a un árbol o a una roca, un tiempo después le lanza algo al que tú llames cauteloso o, si no, al más cercano, y vuelve a posarse junto a uno de ellos. Si empieza junto a uno, lanza dos veces.',
  nimble: 'Una vez por ronda sale de una madriguera junto al que tú llames cauteloso o, si no, al más cercano, y lo muerde, y ninguna guardia lo frena. O se mete en una para esquivar una embestida. Si no, corre un tramo corto en línea recta y muerde. Frágil.',
  territorial: 'Muerde a quien se ponga junto a cualquier madriguera. Mientras nadie lo haga, su próxima mordida crece.',
  cheeky: 'Nunca ataca. Dos veces por ronda corre hasta alguien y lo provoca para que lo embista, incluso a uno que nunca embiste o que vuela, y se aparta para que choque contra un árbol, una roca o su propia manada. Las bestias que nunca atacan ignoran sus burlas. Frágil.',
};
export const PLACE = {
  restless: 'Inquieto: embiste en línea recta al más cercano dentro del borde.',
  wary: 'Cauteloso: cada compañero dentro del borde te da más valentía. Si no hay ninguno, primero caminará hacia uno.',
  dominant: 'Dominante: mejor en un sitio marcado, junto a un árbol o a una roca, donde se enfurece. Golpea dentro del borde, y con rabia también embiste a lo largo de él.',
  finisher: 'Rematador: vuela en círculos sobre la manada, y puede lanzarse sobre cualquiera. No tiene un lugar mejor que otro.',
  scavenger: 'Carroñero: da un picotazo cada vez que algo sale herido dentro del borde.',
  nimble: 'Ágil: muerde enseguida a cualquiera dentro del borde. Si está más lejos, primero se acerca corriendo.',
  territorial: 'Territorial: mejor en un sitio marcado, una madriguera. Muerde a cualquiera dentro del borde.',
  cheeky: 'Burlón: a quien provoque dentro del borde, lo embiste. En un sitio marcado, esa embestida choca contra algo, o contra su propia manada.',
  thrower: 'Lanzador: mejor en un sitio marcado, donde lanza dos veces. Lanza dentro del borde.',
};
export const NEXT = { territorial: n => `Próxima mordida +${n}`, dominant: n => `Próximo golpe +${n}` };
export const RAGING = 'Con rabia: esta ronda embiste.';
export const MIGHT = n => `Cada ataque +${n}`;
export const LEFT = n => (n === 0 ? 'Descansa' : `${n} ${n === 1 ? 'ronda' : 'rondas'} más, y descansa`);

// --- wild ones: a letter, and what the player thinks it is ---
export const GUESS = kind => `¿${SHORT[kind].toLowerCase()}?`;
const called = key => SPECIES[speciesOf(key)].toLowerCase();
// how much more or less it does in this fight than its kind always does
export const DIFFERS = (kind, n) => `${gives(kind) ? 'Da' : 'Quita'} ${n ? `${Math.abs(n)} ${n > 0 ? 'más' : 'menos'}` : 'lo de siempre'}`;
const differs = (kind, n) => (typeof n === 'number' ? ` ${DIFFERS(kind, n)}.` : '');
// n: how it differs, if that is certain too
export const WAS = (at, kind, said, n, key) => `El ${called(key)} ${at} era ${SHORT[kind].toLowerCase()}.${differs(kind, n)}${said ? ` Dijiste ${SHORT[said].toLowerCase()}.` : ''}`;

// --- the goal, and choosing the squad ---
const times = n => ['nunca', 'una vez'][n] ?? `${word(n)} veces`;
export const GOAL = {
  title: 'Doblega a la manada',
  times: times(TUNE.breaks[1]),
  about: breaks => `Tienes ${word(TUNE.limit)} rondas. Si antes doblegan a tu bando ${times(breaks)}, pierdes.`,
  how: `Elige ${word(TUNE.bring)} bestias. En cada ronda pones ${word(TUNE.field)} en el mapa, y actúan por su cuenta. Después de ${word(TUNE.stay)} rondas seguidas, una bestia descansa una.`,
  place: `Elige una bestia y luego un sitio, ${times(TUNE.field)}. Las flechas rojas muestran por dónde puede embestir un bisonte del que ya estás seguro.`,
  again: `Pon ${word(TUNE.field)} bestias otra vez. Toca una transparente para devolverla a donde estaba.`,
};
export const HERDS = {
  each: { name: 'La pradera', about: 'Tres bisontes' },
  colony: { name: 'La colonia', about: 'Seis perritos de la pradera' },
  throwers: { name: 'Árboles secos', about: 'Tres buitres' },
  mixed: { name: 'El cruce', about: 'Dos bisontes, un perrito y un buitre' },
  rush: { name: 'Estampida', about: 'Una manada entera de bisontes' },
  shelter: { name: 'Las rocas', about: 'Dos bisontes y dos buitres' },
  hard1: { name: 'El zarzal', about: 'Tres perritos y dos bisontes' },
  tricksters: { name: 'Las lomas', about: 'Cuatro perritos y dos bisontes' },
  unknown: { name: 'Anomalía', about: 'Cuatro bestias al azar' },
};
export const LEVELS = {
  regular: { name: 'Normal', about: 'Los golpes de la manada no crecen' },
  medium: { name: 'Media', about: 'Golpea más fuerte, y un desconocido se le une después de doblegarla dos veces' },
  boss: { name: 'Jefe', about: 'Golpea más fuerte, y las primeras veces que la doblegas todos aprenden algo nuevo' },
};
export const TRICK = { stampede: 'Todos embisten primero', brace: 'Todos se ponen en guardia' };
export const JOINS = 'Otro bisonte se une a la manada.';
export const WHY = {
  pick: 'Primero elige una de tus bestias.', solid: 'Ahí no se puede poner nada.',
  full: `Solo pueden jugar ${word(TUNE.field)}. Toca la que quieras reemplazar.`, resting: 'Esa bestia descansa esta ronda.',
};

// --- the wild area: what each card shows, and the rest ---
export const TRAIT = {
  run: 'Corre', charge: 'Embiste', counter: 'Da coces', watch: 'Solo mira', bellow: 'Brama', brace: 'En guardia', cower: 'Se encoge', horn: 'Cornea un árbol', strike: 'Golpea', enrage: 'Se enfurece',
  bite: 'Muerde', dash: 'Corre y muerde', ambush: 'Sale y muerde', vanish: 'Desaparece', home: 'Vuelve a casa', chatter: 'Chilla', taunt: 'Se burla', sidestep: 'Se aparta', tunnel: 'Va bajo tierra',
  circle: 'Da vueltas', dive: 'Se lanza', hover: 'Acecha', still: 'No hace nada', peck: 'Da un picotazo', rise: 'Levanta algo', drop: 'Lo tira', land: 'Se posa',
};
export const WILDS = {
  steps: ['Escanea', 'Identifica', 'Reconoce'],
  hold: 'Mantén presionado un animal', stay: 'No lo sueltes', tap: '¿Hace algo nuevo? ¡Tócalo!', same: '¿Cuáles más son iguales?',
  reveal: 'Revelar', caught: '¡Atrapado!', escaped: '¡Escaparon!', unknown: 'Aún sin atrapar', roam: 'Zona salvaje',
  placed: (n, all) => `${n} de ${all} fichas puestas. Presiona para recuperar la última`, taze: 'Paralizar: elige un animal. Se queda quieto un momento.',
  need: (n, all) => `Atrapaste ${n} de ${all}. Para doblegar a una manada hacen falta ${all}`,
};

// --- the training: seven rounds with a dummy, before the first fight ---
export const TRAINS = {
  name: 'Entrenamiento', of: all => `de ${all}`, order: 'Orden de turnos', pick: n => `Elige ${n}`, over: 'Fin del entrenamiento', scores: 'Mejores puntajes', best: '¡Nuevo récord!',
  took: n => `Daño hasta ahora: ${n}`, brave: n => `Valentía: ${n}`, total: n => `Total: ${n}`,
  need: (n, all) => `Atrapaste ${n} de ${all}. Para entrenar hacen falta ${all}`, first: 'Primero termina el entrenamiento',
  place: 'Elige una bestia y luego un sitio.', tools: 'La ronda se detiene. Usa una herramienta con el muñeco o con un obstáculo, o sigue.',
};

// --- the match against the rival ship, around a big dummy ---
export const MATCH = {
  won: '¡Ganaste!', lost: 'Ganó el rival', tied: '¡Empate!', goal: '¡Gana el mayor puntaje!', last: '¡Última ronda!', over: 'Puntaje final', choose: 'Elegir equipo', see: 'Ver todo el mapa', put: 'Poner', tools: 'El muñeco está a punto de disparar. Elige una herramienta. El rival elige al mismo tiempo.',
  score: (side, damage, bravery) => `${side ? 'Rival' : 'Tú'}: ${damage} de daño, ${bravery} de valentía`,
  tool: { taze: 'Paralizar', food: 'Alimentar', haul: 'Levantar' },
  use: {
    taze: 'Paralizar: el muñeco le dispara al equipo rival.',
    food: 'Alimentar: tus tres bestias le hacen más al muñeco, hasta que las alcance.',
    haul: 'Levantar: elige un árbol o una roca, y luego a dónde. Detiene el disparo, y sale volando.',
  },
};

// --- the map that goes between everything ---
export const ROAD = {
  new: 'Nueva', open: 'Sin ganar', won: 'Ganada', locked: 'Cerrada', soon: 'En camino',
  go: 'Ir', start: 'Empezar', play: 'Jugar', hard: 'Pelea difícil', boss: 'Jefe', random: 'Al azar', dummy: 'Muñeco', race: 'Carrera', bison: (n, all) => `Atrapaste ${n} de ${all} tipos de bisonte`, wins: n => `${n} ganadas`,
};

// --- the screen around the map ---
export const UI = { safe: 'Protegido',
  name: 'Beast hunter', menu: 'Mapa', leaving: '¿Salir de la partida?', stay: 'Seguir', leave: 'Salir',
  road: 'El mapa. Las flechas avanzan por el camino, e Inicio va a la zona salvaje.',
  map: 'El mapa. Las flechas mueven un cursor, y Enter pone la bestia elegida.',
  scores: 'Mejores puntajes', yard: 'El mapa del entrenamiento. Las flechas mueven un cursor, y Enter pone la bestia elegida.', ship: 'Nave', rival: 'Rival', duel: 'La partida. Las flechas mueven un cursor, y Enter pone la bestia elegida o usa la herramienta.', range: 'La estampida. Las flechas mueven un cursor, y Enter pone la bestia elegida o usa la herramienta.',
  wilds: 'La zona salvaje. Mantén presionado un animal para escanearlo. Las flechas mueven el mapa, más y menos lo acercan o alejan, y la barra espaciadora presiona en el centro.', caught: 'Atrapados', all: 'Modo libre', 
  settings: 'Ajustes', language: 'Idioma', speed: 'Velocidad', turn: 'Gira el teléfono', volume: 'Volumen', clues: 'Qué delata a una bestia', body: 'Lenguaje corporal', sound: 'Sonido', words: 'Palabras',
  you: 'Tú', herd: 'Ellos',        // "Manada" leaves no room for the number on a phone
  last: 'Última ronda', result: 'Resultado', which: '¿Cuál es?',
  pick: 'Elige', fight: 'Luchar', begin: 'Empezar la pelea', start: 'Empezar', round: 'Empezar la ronda', again: 'Otra vez', squad: 'Cambiar de equipo', broken: '¡Doblegados!', on: 'Seguir', tools: 'Lo que puedes hacer',
};
export const TOOL = { scan: 'Investigar', taze: 'Paralizar', pull: 'Arrastrar', haul: 'Levantar' };
export const USE = {
  scan: 'Investigar: elige una bestia salvaje, y después lo que dices que es. Si aciertas ganas valentía, y en cualquier caso descubres qué es. Investígala otra vez para ver cuánto más o menos que siempre hace.',
  taze: 'Paralizar: elige una bestia salvaje. Queda fuera el resto de la ronda, y desde entonces avanza un paso menos. Una vez por combate.',
  pull: 'Arrastrar: elige una de tus bestias y luego a dónde, atrás o adelante. Desde entonces avanza un paso más. Una vez por combate.',
  haul: 'Levantar: elige un árbol o una roca, y luego a dónde. Ahí se queda. Una vez por combate.',
};
// la estampida. goal: qué hay que hacer, sin decir por cuánto tiempo
export const STAMPEDE = {
  name: '¡Estampida!', goal: '¡Aguanta!', ship: 'Nave', about: 'Tu nave está dañada. Que tus bestias no pierdan el valor hasta que esté reparada.', won: '¡Nave reparada!', lost: '¡Se escaparon!', done: ['reparada', '¡Ya casi!'],
  place: 'Coloca a las cinco. Se quedan ahí hasta que la nave esté reparada.', tools: 'Usa hasta dos herramientas antes de que venga la manada. La nave se repara más rápido con cada una que no uses.',
  tool: { bait: 'Cebo', taze: 'Paralizar', haul: 'Levantar' },
  use: {
    bait: 'Cebo: elige un lugar. Tus bestias que estén cerca van hacia él. Una vez por ronda.',
    taze: 'Paralizar: elige una de las tres columnas de la manada. Se detiene un rato. Una vez por ronda.',
    haul: 'Levantar: elige un árbol, una roca o una piedra, y luego a dónde. Detiene a quien choque con ella hasta que se rompa. Una vez por ronda.',
  },
};
// el nombre de cada paso de un combate cuando empieza, y qué hacer, solo la primera vez
export const STEP = { place: 'Colocación', tap: 'Toca para colocar', fight: '¡A luchar!', turn: 'Tu turno', pick: 'Elige una', over: 'Fin de ronda' };
export const VISIT = 'La ronda se detiene. Cambia los nombres si quieres, y usa una herramienta o sigue.';
export const SPEED = { slow: 'Lenta', normal: 'Normal', fast: 'Rápida' };
export const MUTE = { on: 'Con sonido', off: 'Sin sonido' };
export const MORE = { pick: n => `Elige ${n} más`, place: n => `Pon ${n} más` };
export const ROUND = (n, all) => `Ronda ${n} de ${all}`;
export const BROKEN = (n, all) => `Doblegado ${n} de ${all}`;
export const RESULT = { won: '¡Manada doblegada!', lost: 'Te doblegaron', left: 'Se acabó el tiempo' };

// --- a round: one word over a beast, and one for each line of the list of the last round ---
export const SAY = {
  safe: '¡Protegido!',
  charge: '¡Embestida!', dive: '¡Picada!', drop: '¡Tiro!', strike: '¡Golpe!', peck: '¡Picotazo!', counter: '¡Coz!', bellow: '¡Bramido!', rally: '¡Ánimo!', yip: '¡Chillido!', taunt: '¡Burla!', enrage: '¡Rabia!',
  dodged: 'Esquivó', blocked: '¡Bloqueado!', open: 'Sin guardia', braces: '¡En guardia!', provoked: 'Provocado', dazed: 'Aturdido', clash: '¡A los suyos!',
};
export const DID = { charge: 'Embestida', dive: 'Picada', drop: 'Tiro', taunt: 'Burla', strike: 'Golpe', nip: 'Mordida', peck: 'Picotazo', counter: 'Coz', bellow: 'Bramido', rally: 'Ánimo', yip: 'Chillido', horn: 'Furia', chatter: 'Furia', enrage: 'Rabia', scan: 'Investigar', taze: 'Paralizar', pull: 'Arrastrar', haul: 'Levantar', cheer: 'Aliento' };
export const CAME = { safe: 'Protegido', right: 'Acierto', wrong: 'Error', dodged: 'Esquivado', blocked: 'Bloqueado', crash: 'Choque', clash: 'A los suyos' };

const name = key => (wild(key) ? `el ${called(key)} ${letter(key)}` : `tu ${NAMES[kindOf(key)].toLowerCase()}`);
const to = key => (wild(key) ? `al ${called(key)} ${letter(key)}` : `a ${name(key)}`);
const first = t => t[0].toUpperCase() + t.slice(1);
const broken = side => (side ? ' ¡La manada queda doblegada!' : ' ¡Te doblegan!');

// One sentence about an event. sure: whether it is certain what did it. Without it, it says no more than what anybody can see
const ON = { boulder: 'la roca', tree: 'el árbol' };
export function sentence(e, sure) {
  if (e.type === 'refill') return '';
  if (e.type === 'scan' && e.shift !== undefined) return `Investigas ${to(e.target)}.${differs(e.kind, e.shift)}`;
  if (e.type === 'scan') return `Investigas ${to(e.target)}: es ${SHORT[e.kind].toLowerCase()}. ${e.right ? `Acertaste: +${e.gain}.` : `Dijiste ${SHORT[e.as].toLowerCase()}, así que no ganas valentía.`}`;
  if (e.type === 'taze') return `Paralizas ${to(e.target)}. Queda fuera el resto de la ronda, y desde ahora es más lento.`;
  if (e.type === 'pull') return `Arrastras ${to(e.target)}. Desde ahora llega más lejos.`;
  if (e.type === 'cheer') return `Alientas a tus bestias: +${e.gain}.`;
  if (e.type === 'haul') return `Mueves ${ON[e.on]}.`;
  if (e.type === 'roll') return e.hits.map(h => (h.leaps ? `${first(name(h.target))} salta sobre una zarza.` : h.guard ? `${first(name(h.target))} se pone en guardia y deshace una zarza.` : `Una zarza alcanza ${to(h.target)}: ${h.immune ? 'está protegido' : `−${h.dmg}`}.${h.broke ? broken(+wild(h.target)) : ''}`)).join(' ') + (e.shows ? ` Ahora conoces ${to(e.shows.key)}: es ${SHORT[e.shows.kind].toLowerCase()}.${differs(e.shows.kind, e.shows.shift)}` : '');
  if (e.type === 'overrun') return ['Una estampida cruza el mapa.', ...e.hits.map(h => (h.burrow ? `${first(name(h.target))} desaparece en una madriguera.` : `Arrolla ${to(h.target)}: ${h.immune ? 'está protegido' : `−${h.dmg}`}.${h.broke ? broken(+wild(h.target)) : ''}`))].join(' ') + (e.shows ? ` Ahora conoces ${to(e.shows.key)}: es ${SHORT[e.shows.kind].toLowerCase()}.${differs(e.shows.kind, e.shows.shift)}` : '');
  const who = first(name(e.key)), slips = (e.slips || []).map(x => name(x.key) + (x.burrow ? ' desaparece en una madriguera' : ' se aparta')).join(', ');
  const at = e.target && name(e.target), whom = e.target && to(e.target), foe = 1 - e.side, end = (e.broke ? broken(e.end === 'crash' || e.end === 'clash' ? e.side : foe) : '') + (e.shows ? ` Ahora conoces ${to(e.shows.key)}: es ${SHORT[e.shows.kind].toLowerCase()}.${differs(e.shows.kind, e.shows.shift)}` : '');
  const hit = e.immune ? ': está protegido.' : `${e.guard === 'broken' ? ' y rompe su guardia' : ''}: −${e.dmg}.`, slam = e.slam ? ` El choque le quita ${e.slam} más.` : '';
  if (e.type === 'charge') {
    const t = `${who} embiste${slips && `, ${slips}`}`;
    if (e.end === 'hit') return `${t}${slips && ', y golpea'} ${whom}${hit}${slam}${end}`;
    if (e.end === 'crash') return `${t}${slips && ','} y se estrella contra ${ON[e.on]}: ${e.immune ? '0' : `−${e.self}`}.${end}`;
    if (e.end === 'clash') return `${t}${slips && ','} y golpea ${whom}, de su propio bando${hit}${slam}${end}`;
    return t + (slips ? ', y pasa de largo.' : '.');
  }
  if (e.type === 'dive' && e.self !== undefined) return `${who} se lanza en picada, ${slips}, y se estrella contra ${e.end === 'clash' ? name(e.ally) : ON[e.on]}: −${e.self}.${end}`;
  if (e.type === 'dive' && slips && e.dmg) return `${who} se lanza en picada, ${slips}, y aun así le llega la mitad${hit}${end}`;
  if (e.type === 'dive') return e.dmg || e.immune ? `${who} se lanza en picada sobre ${at}${hit}${end}` : `${who} se lanza en picada, pero ${slips}.`;
  if (e.type === 'drop') return e.dmg || e.immune ? `${who} le lanza algo pesado ${whom}${hit}${end}` : `${who} lanza algo pesado, pero ${slips}.`;
  if (!sure && ['taunt', 'chatter'].includes(e.type)) return `${who} salta y chilla.`;
  if (e.type === 'taunt') return `${who} provoca ${whom}.`;
  const verb = { strike: 'golpea', nip: e.again ? 'vuelve a morder' : e.out === undefined ? 'muerde' : 'sale de una madriguera y muerde', peck: 'le da un picotazo', counter: 'le da una coz' }[e.type];
  if (verb) return e.guard === 'held' ? `${first(at)} se pone en guardia y frena ${to(e.key)}.${e.spent ? ' Ya no le queda guardia.' : ''}` : `${who} ${verb} ${whom}${hit}${e.type === 'peck' && e.gain ? ` Se queda con ${e.gain}.` : ''}${end}`;
  if (!sure && ['bellow', 'enrage'].includes(e.type)) return `${who} brama.`;
  if (e.type === 'bellow') return `${who} le da ánimo a su bando${e.heal ? `: +${e.heal}` : ''}.`;
  const does = { horn: `cornea ${ON[e.on]} y se enfurece`, chatter: 'chilla y se enfurece', enrage: 'no hirió a nadie y se llena de rabia. Va a embestir', dazed: 'queda aturdido', grounded: 'está en el suelo, al alcance' }[e.type];
  return does ? `${who} ${does}.` : '';
}

// --- la carrera de bisontes, en una página propia ---
export const RACE = {
  goal: '¡Gana la carrera!',
  title: 'Carrera de bisontes', before: 'El bisonte anterior', after: 'El bisonte siguiente', easy: 'Fácil', normal: 'Normal', hard: 'Difícil', go: 'Correr', again: 'Otra vez', won: '¡Ganaste!', lost: 'Ganó el rival', hold: 'Mantén', tap: 'Doble toque', click: 'Doble clic', lap: (n, of) => `Vuelta ${n} de ${of}.`,
  medals: { easy: 'Medalla de bronce', normal: 'Medalla de plata', hard: 'Medalla de oro' },
  field: 'La carrera de bisontes. Arrastra cosas fuera del camino de tu bisonte, o al camino del rival. Mantén el dedo en tu línea para que crezca hierba, donde corre más. Toca dos veces la línea del rival para lanzar una zarza.', crashed: 'Tu bisonte está aturdido.', theirs: 'El bisonte rival está aturdido.',
};
