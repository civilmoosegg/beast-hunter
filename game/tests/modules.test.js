// Keeps the modules replaceable: each one has what the others ask of it, and knows nothing it shouldn't.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { KINDS, AREAS, mapOf } from '../src/rules/index.js';
import { RIGS, FLASH } from '../src/view/rigs/index.js';
import { bodyOf } from '../src/body/index.js';
import { SOUNDS } from '../src/audio/sounds.js';
import { Actor } from '../src/view/actor.js';
import { CLAWS, SIGNS } from '../src/core/shapes.js';
import { createFx } from '../src/view/fx.js';
import { createLayout, CORNERS, ACROSS } from '../src/view/layout.js';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const files = readdirSync(SRC, { recursive: true }).filter(f => f.endsWith('.js')).map(f => f.replaceAll('\\', '/'));
const importsOf = f => [...readFileSync(join(SRC, f), 'utf8').matchAll(/from '(\.[^']+)'/g)].map(m => relative(SRC, join(SRC, f, '..', m[1])).replaceAll('\\', '/'));

test('no two animations of the page share a name: the last one would replace the other everywhere', () => {
  const css = fileURLToPath(new URL('../css/', import.meta.url));
  for (const f of readdirSync(css).filter(f => f.endsWith('.css'))) {
    const names = [...readFileSync(join(css, f), 'utf8').matchAll(/@keyframes\s+([\w-]+)/g)].map(m => m[1]);
    assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), [], f);
  }
});

// The two that are only in the training. Nothing finds them by going over the list, so they are asked for by name
const ALL = [...Object.entries(KINDS), ...['dummy', 'giant', 'sparring'].map(k => [k, KINDS[k]])];
// Movements the cues ask for by name. Optional ones are skipped when a body doesn't have them.
const NEEDED = ['windup', 'miss', 'strike', 'hurt', 'slip', 'stagger', 'brace', 'recover', 'arrive', 'provoked'];
const EXTRA = { bison: ['smash', 'horn', 'bellow', 'watch', 'cry'], vulture: ['grounded', 'rise', 'toss', 'settle'], dog: ['pop', 'chatter', 'taunt', 'yip'], dummy: ['stretch', 'signal'], giant: ['stretch', 'signal'] };

test('once its brace is broken, a wary bison stays small in everything it does', () => {
  const { shown } = bodyOf('wary'), { rest } = RIGS.bison;
  for (const [name, move] of [...['glance', 'hurt', 'recover'].map(n => [n, shown.clips[n].pose]), ['back', (p, k) => { Object.assign(p, rest); shown.gaits.charge.pose(p, k * 6); }]]) for (let k = 0; k <= 1; k += 0.05) {
    const p = { ...rest }; shown.states.shaken(p, k * 9); move(p, k, { state: 'shaken' });
    assert.ok(p.y < 0 && p.head > 0, `it stands tall in ${name}`);
  }
});

test('every kind of beast has a rig, a body and every movement it needs', () => {
  for (const [kind, K] of ALL) {
    const rig = RIGS[K.species];
    assert.ok(rig?.draw && rig.rest && rig.looks.wild && rig.scale && rig.mouth, `${K.species} has an incomplete rig`);
    // a portrait finds its face in any pose. The dummies have none
    if (!K.firm) for (const on of [true, false]) for (const [name, state] of Object.entries(bodyOf(kind, on).shown.states)) { const p = { ...rig.rest }; state(p, 1, { state: name }); const { x, y, r } = rig.face(p); assert.ok(r > 0 && x > 0 && x < 90 && y < 0 && y > -130, `the face of a ${kind} is nowhere when it is ${name}: ${x}, ${y}`); }
    for (const color of Object.keys(rig.looks.wild)) assert.ok(color in FLASH, `FLASH is missing ${color}`);
    for (const on of [true, false]) {
      const { shown } = bodyOf(kind, on);
      for (const c of [...(K.firm ? ['hurt'] : NEEDED), ...EXTRA[K.species]]) assert.ok(shown.clips[c]?.ms > 0, `${kind} (body ${on}) is missing ${c}`);
      for (const g of ['walk', 'charge']) assert.ok(shown.gaits[g]?.stride > 0 && shown.pace[g](2) > 0, `${kind} is missing the gait ${g}`);
    }
  }
});

test('no two sounds share a name: the last one would replace the other everywhere', () => {
  const names = [...readFileSync(join(SRC, 'audio/sounds.js'), 'utf8').matchAll(/^  (\w+): /gm)].map(m => m[1]);
  assert.deepEqual([...new Set(names)].sort(), Object.keys(SOUNDS).sort()); assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});

test('poses only move joints the rig has, and marks only name sounds and effects that exist', () => {
  const fx = createFx();
  for (const [kind, K] of ALL) for (const on of [true, false]) {
    const { shown } = bodyOf(kind, on), rest = RIGS[K.species].rest, a = { air: true, tight: 0, missing: 0, worked: 2, pose: rest };
    const check = (name, pose) => { for (const k of [0, 0.3, 0.7, 1]) { const p = { ...rest }; pose?.(p, k, a); for (const j in p) assert.ok(j in rest && Number.isFinite(p[j]), `${kind} ${name} sets ${j}`); } };
    const marks = (name, list = []) => { for (const m of list) { assert.ok(!m.sound || SOUNDS[m.sound], `${kind} ${name}: no sound ${m.sound}`); assert.ok(!m.fx || fx[m.fx], `${kind} ${name}: no effect ${m.fx}`); } };
    check('idle', shown.idle);
    for (const [n, f] of Object.entries(shown.states)) check(n, f);
    for (const [n, g] of Object.entries(shown.gaits)) { check(n, g.pose); marks(n, [g.step]); }
    for (const [n, c] of Object.entries(shown.clips)) { check(n, c.pose); marks(n, c.marks); }
    shown.fidgets.forEach((f, i) => { check('fidget ' + i, f.pose); marks('fidget ' + i, f.marks); });
    marks('pulse', shown.pulse?.marks);
  }
});

for (const species of new Set(Object.values(KINDS).map(K => K.species))) test(`wild ones share one coat until it is certain what they are, and look the same with body language off: ${species}`, () => {
  const wild = Object.keys(KINDS).filter(k => KINDS[k].species === species).map(kind => new Actor({ key: 'e0', kind, side: 1 }));
  assert.equal(new Set(wild.map(a => a.look)).size, 1);
  wild.forEach(a => a.dress(true)); assert.equal(new Set(wild.map(a => a.look)).size, wild.length);
  wild.forEach(a => { a.dress(false); assert.equal(a.look, a.rig.looks.wild); assert.equal(new Actor({ key: 'r', kind: a.kind, side: 0 }).look, a.rig.looks[a.kind]); });
  assert.equal(new Set(wild.map(a => bodyOf(a.kind, false).shown)).size, 1);
});

test('every beast has a symbol of its own', () => {
  const all = Object.keys(KINDS).map(k => { assert.ok(SIGNS[k] && (SIGNS[k].line || SIGNS[k].solid), `${k} has no symbol`); return JSON.stringify(SIGNS[k]); });
  assert.equal(new Set([...all, CLAWS]).size, all.length + 1);
});

test('only core/screen.js asks the window for its size or where something is, because the game can be turned inside it', () => {
  for (const f of files.filter(f => f !== 'core/screen.js')) assert.doesNotMatch(readFileSync(join(SRC, f), 'utf8'), /\b(innerWidth|innerHeight|clientX|clientY|pageX|pageY|offsetX|offsetY|getBoundingClientRect)\b/, f);
  for (const f of ['style', 'training', 'map']) { const css = readFileSync(fileURLToPath(new URL(`../css/${f}.css`, import.meta.url)), 'utf8'); assert.doesNotMatch(css, /\d(vw|vh|dvh|svh|vmin|vmax)\b/); assert.doesNotMatch(css, /@media[^{]*(width|height|orientation)/); }
});

test('the rules never look outside their folder, and use no page and no chance', () => {
  for (const f of files.filter(f => f.startsWith('rules/'))) {
    for (const i of importsOf(f)) assert.ok(i.startsWith('rules/'), `${f} imports ${i}`);
    assert.doesNotMatch(readFileSync(join(SRC, f), 'utf8'), /\b(document|window|Math\.random|performance|setTimeout)\b/, f);
  }
});

test('everyone else enters the rules through the front door, and only the fight and the training play a round', () => {
  for (const f of files.filter(f => !f.startsWith('rules/'))) {
    for (const i of importsOf(f)) assert.ok(!i.startsWith('rules/') || i === 'rules/index.js', `${f} imports ${i}`);
    if (!['fight.js', 'training.js'].includes(f)) assert.doesNotMatch(readFileSync(join(SRC, f), 'utf8'), /playRound/, f);
  }
});

test('areas fit on their map', () => {
  for (const [name, a] of Object.entries(AREAS)) for (const [c, r] of [...a.boulders, ...a.trees, ...a.burrows, ...a.wildStart]) assert.ok(c >= 0 && c < a.cols && r >= 0 && r < a.rows, `${name}: ${c},${r}`);
});

test('the border of a range is drawn on the side it belongs to', () => {
  const map = mapOf('plains'), { spot } = createLayout(map), p = 4 * map.cols + 4;
  ACROSS.forEach((d, i) => {
    const a = spot(p), b = spot(map.next[p][d]), m = [0, 1].map(j => (CORNERS[i][j] + CORNERS[(i + 1) % 6][j]) / 2);
    assert.ok(Math.hypot((b.x - a.x) / 2 - m[0], (b.y - a.y) / 2 - m[1]) < 0.01, `edge ${i}`);
  });
});
