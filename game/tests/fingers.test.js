// Two fingers bring the map closer, one carries a beast or moves the map, and a tap is still a tap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFingers } from '../src/ui/fingers.js';
import { createCamera } from '../src/view/camera.js';

function made({ yours = true, own = {}, held = null } = {}) {
  const canvas = { style: {}, getBoundingClientRect: () => ({ left: 0, top: 0, right: 400, bottom: 400, width: 400, height: 400 }) }, did = [];
  const camera = createCamera({ calm: () => true }); camera.resize(400, 400); camera.bounds = { left: 0, right: 1000, top: 0, bottom: 1000 }; camera.update(16);
  const layout = () => ({ hexAt: (x, y) => (x < 0 || y < 0 || x > 1000 || y > 1000 ? -1 : Math.floor(y / 100) * 10 + Math.floor(x / 100)) });
  const game = { yours, held, own: hex => own[hex] ?? null, pick(id) { game.held = id; did.push(['pick', id]); }, choose: hex => did.push(['choose', hex]), hover: hex => { game.over = hex; return false; } };
  const cards = { handlers: {}, addEventListener(what, f) { this.handlers[what] = f; } };
  const fingers = createFingers({ canvas, stage: { ask() {}, tap() {}, pick: e => ({ hex: layout().hexAt(e.clientX * 2.5, e.clientY * 2.5) }) }, camera, layout, game, cards });
  const send = (what, x, y, id = 1, type = 'touch') => canvas[`onpointer${what}`]({ type: `pointer${what}`, pointerId: id, pointerType: type, button: 0, clientX: x, clientY: y });
  const click = (x, y) => canvas.onclick({ clientX: x, clientY: y, detail: 1 });
  return { canvas, camera, game, did, fingers, send, click };
}

test('a tap chooses, and a finger that moved doesn\'t', () => {
  const t = made(); t.send('down', 100, 100); t.send('move', 103, 102); t.send('up', 103, 102); t.click(103, 102);
  assert.deepEqual(t.did, [['choose', 22]]);
  t.send('down', 100, 100); t.send('move', 160, 100); t.send('up', 160, 100); t.click(160, 100);
  assert.equal(t.did.length, 1); assert.ok(!t.camera.roams, 'the whole map is already there, so there is nothing to move');
});

test('two fingers bring it closer, one moves it then, and all the way out it looks after itself again', () => {
  const t = made(), far = t.camera.scale;
  t.send('down', 150, 200, 1); t.send('down', 250, 200, 2); t.send('move', 50, 200, 1); t.send('move', 350, 200, 2);
  assert.ok(t.camera.scale > far * 2.5 && t.camera.roams);
  t.send('up', 50, 200, 1); t.send('up', 350, 200, 2); t.click(350, 200); assert.equal(t.did.length, 0);
  const was = t.camera.toWorld(200, 200); t.send('down', 200, 200); t.send('move', 150, 200); t.send('up', 150, 200);
  assert.ok(t.camera.toWorld(200, 200).x > was.x + 10);
  t.send('down', 50, 200, 1); t.send('down', 350, 200, 2); t.send('move', 190, 200, 1); t.send('move', 210, 200, 2); assert.ok(!t.camera.roams);
});

test('one of yours is carried a little above the finger, and lands there. The mouse carries it right under it', () => {
  for (const [type, lands] of [['touch', 45], ['mouse', 55]]) {
    const t = made({ own: { 22: 'r' } });
    t.send('down', 100, 100, 1, type); t.send('move', 210, 230, 1, type); assert.equal(t.game.over, type === 'mouse' ? 55 : 45);
    t.send('up', 210, 230, 1, type); t.click(210, 230);
    assert.deepEqual(t.did, [['pick', 'r'], ['choose', lands]]); assert.equal(t.game.over, -1);
  }
});

test('while a round is played the map isn\'t the player\'s: it goes back, and nobody stays in hand', () => {
  const t = made({ own: { 22: 'r' } }); t.canvas.onwheel({ deltaY: -120, clientX: 200, clientY: 200, preventDefault() {} }); assert.ok(t.camera.roams);
  t.game.yours = false; t.fingers.update(); assert.ok(!t.camera.roams);
  t.canvas.onwheel({ deltaY: -120, clientX: 200, clientY: 200, preventDefault() {} }); assert.ok(!t.camera.roams);
  t.game.yours = true; t.camera.update(5000); t.send('down', 100, 100); t.send('move', 210, 230); t.game.yours = false; t.fingers.update(); t.send('up', 210, 230); t.click(210, 230);
  assert.ok(!t.did.some(d => d[0] === 'choose')); assert.equal(t.game.over, -1);
});
