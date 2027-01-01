// The map, with a page that is only pretended: wherever the player clicks, the ship goes there, its card is shown and its button goes in.
import test from 'node:test';
import assert from 'node:assert/strict';

// Anything that is asked of it is there and does nothing, which is enough to draw on
const nothing = () => new Proxy(function () {}, { get: (o, k) => (k === Symbol.toPrimitive ? () => 0 : o[k] ??= nothing()), set: (o, k, v) => { o[k] = v; return true; }, apply: () => nothing(), construct: () => nothing() });
function element() {
  const found = {}, e = {
    style: { setProperty() {} }, dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, attributes: {}, children: [], clientWidth: 0, clientHeight: 0, offsetTop: 600, innerHTML: '', firstChild: null,
    setAttribute: (k, v) => { e.attributes[k] = v; }, addEventListener() {}, append: (...all) => e.children.push(...all), matches: () => false, getContext: nothing,
    querySelectorAll: () => [], querySelector: q => (q === '.go' && !/class="go/.test(e.innerHTML) ? null : ['.go', 's'].includes(q) ? found[q] ??= element() : null),
  };
  return e;
}
const page = {};
Object.assign(globalThis, {
  document: { body: element(), createElement: element, getElementById: id => page[id] ??= element() },
  innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), Path2D: nothing(), Image: class { addEventListener() {} }, OffscreenCanvas: class { getContext() { return nothing(); } },
});
const { createMap } = await import('../src/ui/map.js');
const { NODES } = await import('../src/core/road.js');
const { createSettings } = await import('../src/core/settings.js');
const { createProgress } = await import('../src/core/progress.js');
const { text } = await import('../src/text/index.js');

function setup(free) {
  const went = [], settings = createSettings(null), to = name => id => went.push(id ?? name);
  settings.set('all', free);
  const map = createMap({
    canvas: element(), portraits: { show() {} }, sound: { play() {} }, settings, journal: { has: () => false }, records: { trained: false, top: [] }, progress: createProgress(null),
    go: { wild: to('wild'), training: to('training'), fight: to('fight'), dummy: to('dummy'), race: to('race'), scores: to('scores') },
  });
  map.show(true);
  return { map, went, click: id => page.places.children.slice(-NODES.length)[NODES.findIndex(n => n.id === id)].onclick({ detail: 1 }) };
}
const title = () => page.card.innerHTML.match(/<h2>(.*?)<\/h2>/)[1];

test('a click on any place of the map takes the ship there and shows its card, and the button goes in', () => {
  const { map, went, click } = setup(true), titles = new Set();
  for (const { id } of [...NODES].reverse()) {
    click(id); map.update(16);
    assert.equal(map.chosen, id); titles.add(title());
    const button = page.card.querySelector('.go');
    assert.equal(!button, map.states[id] === 'soon', `the button of ${id}`);
    if (button) { went.length = 0; button.onclick(); assert.deepEqual(went, [id]); }
  }
  assert.equal(titles.size, NODES.length, 'two places show the same card');
});

test('the button of a closed place goes to where what it asks for is', () => {
  const { map, went, click } = setup(false);
  for (const id of ['training', 'each', 'unknown', 'dummy', 'race']) {
    click(id); assert.equal(map.chosen, id); assert.equal(map.states[id], 'locked');
    page.card.querySelector('.go').onclick();
    assert.equal(map.chosen, 'wild'); assert.equal(title(), text.WILDS.roam); assert.deepEqual(went, []);
  }
});
