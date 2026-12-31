// The shadows that run ahead of a charge, drawn on a screen that only counts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, mapOf } from '../src/rules/index.js';
import { createLayout } from '../src/view/layout.js';
import { createLanes } from '../src/view/lanes.js';

// alphas: how dark each shadow was, and where. A canvas that takes anything it is asked
function screen() {
  const shadows = []; let at = null;
  const own = { drawImage: () => shadows.push({ dark: ctx.globalAlpha, x: at[4] }), transform: (...m) => { assert.ok(m.every(Number.isFinite)); at = m; } }, ctx = new Proxy({}, { get: (o, k) => (k in own ? own[k] : k in o ? o[k] : k === 'getTransform' ? () => ({ a: 1, b: 0 }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  return { ctx, shadows };
}
globalThis.document ??= { createElement: () => ({ getContext: () => screen().ctx }) };
globalThis.Path2D ??= class { constructor() { return new Proxy(this, { get: () => () => {} }); } };
const map = mapOf('plains'), layout = createLayout(map), from = 5 * map.cols + 1, path = [1, 2, 3].map(n => from + n), way = (o = {}) => ({ from, path, kind: 'restless', hit: 2, ...o });
// how it looks for a while, as [ms, the darkest shadow, where it is]
function watch(list, ms = 6000, o) { const { ctx, shadows } = screen(), lanes = createLanes(layout, o), out = []; for (let t = 0; t <= ms; t += 20) { shadows.length = 0; lanes(ctx, typeof list === 'function' ? list(t) : list, 1000 + t); const s = shadows.sort((a, b) => b.dark - a.dark)[0]; out.push([t, s?.dark ?? 0, s?.x]); } return out; }

test('any beast can have a shadow, and it goes from it up to whoever it would hit', () => {
  for (const kind of Object.keys(KINDS)) {
    const seen = watch([way({ kind })], 1200).filter(s => s[1] > 0.02), xs = seen.map(s => s[2]);
    assert.ok(seen.length > 20, kind); assert.ok(xs.every((x, i) => !i || x >= xs[i - 1] - 40)); assert.ok(xs.at(-1) > layout.spot(path[1]).x && xs.at(-1) < layout.spot(path[2]).x, kind);
  }
});
test('nobody to hit, no shadow', () => assert.ok(watch([way({ hit: -1 })]).every(s => !s[1])));
test('it rests most of the time, and passing over a place starts nothing', () => {
  const seen = watch([way()], 5200).filter(s => s[1] > 0.02); assert.ok(seen.length / 261 < 0.6, `${seen.length}`);
  assert.ok(watch(t => (t < 100 ? [way()] : []), 2000).every(s => !s[1]));
});
test('with reduced motion it stands still beside whoever it would hit', () => {
  const xs = watch([way()], 6000, { calm: () => true }).filter(s => s[1] > 0.02).map(s => s[2]); assert.ok(xs.length > 280); assert.equal(new Set(xs).size, 1);
});
