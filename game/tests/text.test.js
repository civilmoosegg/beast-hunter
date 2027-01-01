// Every language says everything, and every word on the screen comes from src/text/.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AREAS, KINDS, newFight, playRound, strew } from '../src/rules/index.js';
import { ALL, LANGUAGES, text, use, language, preferred } from '../src/text/index.js';
import { SPEEDS } from '../src/core/settings.js';
import { icon } from '../src/ui/icons.js';
import { rng, randomChoice, randomTurn, HERDS, SQUADS, ENOUGH } from './helpers.js';

const SRC = fileURLToPath(new URL('../src/', import.meta.url)), PAGE = readFileSync(SRC + '../index.html', 'utf8');
const code = readdirSync(SRC, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => f.endsWith('.js') && !f.startsWith('text/') && f !== 'workshop.js').map(f => [f, readFileSync(SRC + f, 'utf8')]);
const others = Object.keys(ALL).filter(l => l !== 'en');

test('every language has the same names in it, and nothing is empty', () => {
  const same = (a, b, at) => {
    assert.equal(typeof b, typeof a, `${at} is missing, or it isn't the same kind of thing`);
    if (typeof a === 'string') assert.ok(b.trim(), `${at} is empty`);
    else if (typeof a === 'function') assert.equal(b.length, a.length, `${at} takes other things`);
    else { assert.deepEqual(Object.keys(b).sort(), Object.keys(a).sort(), at); for (const k in a) same(a[k], b[k], `${at}.${k}`); }
  };
  for (const l of others) same({ ...ALL.en }, { ...ALL[l] }, l);
});

test('every kind of beast and every speed has its words', () => {
  for (const l in ALL) {
    for (const k in KINDS) for (const g of ['SHORT', 'NAMES', 'ABOUT', 'PLACE']) assert.ok(ALL[l][g][k] && !/undefined/.test(ALL[l][g][k]), `${l}.${g}.${k}`);
    for (const s in SPEEDS) assert.ok(ALL[l].SPEED[s], `${l}.SPEED.${s}`);
  }
});

test('everything that happens in a round can be said in every language', () => {
  const rand = rng(11), seen = new Set(), told = new Set(code.find(([f]) => f === 'fight.js')[1].match(/TOLD = new Set\(\[([^\]]+)/)[1].match(/\w+/g));
  for (let i = 0; i < HERDS.length; i++) {
    const s = newFight(HERDS[i], SQUADS[(i * 4) % SQUADS.length], { limit: ENOUGH });
    const next = () => { const mine = randomChoice(s, rand); return playRound(s, mine, randomTurn(s, mine, rand)); };
    while (!s.over) for (const e of next()) {
      const said = Object.keys(ALL).map(l => ALL[l].sentence(e, true));
      // until it is certain who did it, nobody says which bellow it was
      if (['bellow', 'enrage'].includes(e.type)) for (const l in ALL) for (const not of [false, undefined]) { const t = ALL[l].sentence(e, not); assert.equal(t, ALL[l].sentence({ ...e, type: 'bellow', heal: 0 }, false)); assert.notEqual(t, ALL[l].sentence(e, true)); }
      if (['taunt', 'chatter'].includes(e.type)) for (const l in ALL) for (const not of [false, undefined]) { const t = ALL[l].sentence(e, not); assert.equal(t, ALL[l].sentence({ ...e, type: 'chatter', target: undefined }, false)); assert.notEqual(t, ALL[l].sentence(e, true)); }      // nor which call
      said.forEach((t, n) => assert.doesNotMatch(t, /undefined|null|NaN|\[object|  | a el |^,|,,/, `${Object.keys(ALL)[n]}: ${t}`));
      assert.equal(new Set(said.map(t => !!t)).size, 1, `only some languages say something about ${e.type}`);
      if (said[0]) { assert.equal(new Set(said).size, said.length, `the same in two languages: ${said[0]}`); seen.add(e.type); }
      if (told.has(e.type)) for (const l in ALL) assert.ok(ALL[l].DID[e.type], `${l}.DID.${e.type}`);
    }
  }
  // and brambles, on the ground that has them
  let rolled = 0;
  for (let i = 0; i < 60; i++) {
    const s = newFight(['nimble', 'wary', 'restless'], SQUADS[(i * 4) % SQUADS.length], { area: 'briar', limit: ENOUGH });
    while (!s.over) { strew(s, rand); for (const e of playRound(s, randomChoice(s, rand))) if (e.type === 'roll') { const said = Object.keys(ALL).map(l => ALL[l].sentence(e, true)); rolled += !!said[0]; for (const t of said) { assert.equal(!!t, e.hits.length > 0); assert.doesNotMatch(t, /undefined|null|NaN|\[object|  | a el |^,|,,/, t); } } }
  }
  assert.ok(rolled > 40);
  // and a stampede, in whatever round it comes
  let ran = 0;
  for (let i = 0; i < 60; i++) {
    const s = newFight(['nimble', 'wary', 'restless', 'cheeky'], SQUADS[(i * 4) % SQUADS.length], { area: 'meadow', hazard: { stampede: 1 } }); strew(s, rand);
    for (const e of playRound(s, randomChoice(s, rand))) if (e.type === 'overrun') { ran += e.hits.length; const said = Object.keys(ALL).map(l => ALL[l].sentence(e, true)); assert.equal(new Set(said).size, said.length); for (const t of said) assert.doesNotMatch(t, /undefined|null|NaN| de el | a el |  /, t); }
  }
  assert.ok(ran > 40);
  for (const l in ALL) assert.ok(ALL[l].DID.yip && ALL[l].DID.rally && ALL[l].SAY.rally !== ALL[l].SAY.bellow, l);
  for (const t of told) assert.ok(seen.has(t), `${t} never happened, so nobody knows how it reads`);
});

test('the words the page and the code ask for exist', () => {
  const page = [...PAGE.matchAll(/data-(?:text|label)="(\w+)"/g)].map(m => ['index.html', 'UI', m[1]]);
  const asked = code.flatMap(([f, s]) => [...s.matchAll(/\btext\.([A-Z]+)(?:\.(\w+))?/g)].map(m => [f, m[1], m[2]]));
  assert.ok(page.length > 10 && asked.length > 40);
  for (const [f, group, name] of [...page, ...asked]) assert.ok(name ? text[group]?.[name] : text[group], `${f} asks for ${group}.${name}`);
});

test('no word is written anywhere else', () => {
  const none = (s, what, where) => assert.equal(s.match(what)?.[0], undefined, `${where} has words of its own`);
  none(PAGE.replace(/<head>.*<\/head>/s, ''), /(aria-label|title|alt|placeholder)="[^"]+|>\s*\p{L}[^<]*</u, 'index.html');
  for (const [f, s] of code) {
    none(s, /\bw\.say\(\w+, (?!text\.(SAY|SHORT)\b)[^)]*/, f);
    none(s, /(aria-label|title)(="|', ['`])\p{L}[^"'`]*|\.title = ['`][^;]*|[>}]\p{Lu}\p{Ll}+</u, f);
  }
});

test('it starts in the language of the browser, or else in English, and can change', () => {
  assert.equal(preferred(['es-CO', 'en-US']), 'es');
  assert.equal(preferred(['fr', 'ES-mx', 'en']), 'es');
  assert.equal(preferred(['en-US', 'es']), 'en');
  assert.equal(preferred(['fr-FR']), 'en');
  assert.equal(preferred([]), 'en');
  for (const l of [...others, 'en']) { use(l); assert.equal(language(), l); assert.equal(text.UI, ALL[l].UI); assert.ok(LANGUAGES[l]); }
  use('es'); use('xx'); assert.equal(language(), 'en');
});

test('every kind that lives anywhere has a sign of what it does', () => {
  for (const { wild } of Object.values(AREAS)) for (const k of wild) assert.ok(!icon(k).includes('undefined'), k);
});
