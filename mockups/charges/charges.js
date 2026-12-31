// A still fight with two bison of yours and a wild one you are certain of, to compare ways to show where they can charge.
// Press the ground to move the one that charges. It uses the game's own map, beasts and rules, and changes nothing of them.
// In the address: ?way=Quiet%20prints to start with one, ?area=briar for another ground, ?calm for reduced motion.
import { Clock } from '../../game/src/core/clock.js';
import { createSettings } from '../../game/src/core/settings.js';
import { createWorld } from '../../game/src/view/world.js';
import { createStage } from '../../game/src/view/stage.js';
import { readable } from '../../game/src/view/layout.js';
import { newFight, lanes, reach, canPlace, TUNE } from '../../game/src/rules/index.js';
import { TRAILS, draw } from './trails.js';

const query = new URLSearchParams(location.search), $ = id => document.getElementById(id);
const settings = createSettings({ getItem: () => null, setItem() {} }), clock = new Clock(), sound = { play() {}, wake() {} }, area = query.get('area') ?? 'plains', world = createWorld({ clock, sound, settings, area });
const fight = newFight(['restless', 'wary'], ['r', 'w'], { area }), at = (c, r) => r * world.map.cols + c, WAYS = ['Arrows', ...Object.keys(TRAILS)];
if (query.has('calm')) settings.calm = () => true;
fight.known.e0 = true; fight.wild[0].pos = at(8, 3); fight.wild[1].pos = at(7, 5);
let way = WAYS.includes(query.get('way')) ? query.get('way') : 'Shadow on a hit', mine = at(3, 5), list = [];
const friend = at(4, 3);

const stage = createStage($('stage'), world), { board } = stage;
for (const w of fight.wild) world.add({ key: w.key, kind: w.kind, side: 1, hex: w.pos });
world.get('e0').reveal('Restless'); world.add({ key: 'r', kind: 'restless', side: 0, hex: mine }); world.add({ key: 'w', kind: 'wary', side: 0, hex: friend });

function look() {
  const o = reach(fight, 'r', [{ id: 'r', pos: mine }, { id: 'w', pos: friend }], mine), wild = lanes(fight), arrows = way === 'Arrows';
  board.danger = arrows ? wild : null; board.outlook = arrows ? { from: mine, rings: [], spots: [], ...o } : null; board.selected = 'r';
  // the first one in the way is who it would hit, unless it is too close to charge at
  const met = (path, clear, is) => { const i = path.findIndex(is); return i >= clear ? i : -1; }, herd = fight.wild.map(w => w.pos);
  list = [...wild.map(l => ({ ...l, clear: TUNE.runup - 1, wild: true, hit: met(l.path, TUNE.runup - 1, p => p === mine || p === friend) })),
    ...o.lines.map((path, i) => { const clear = path.length - o.bars[i].length; return { from: mine, path, clear, hit: met(path, clear, p => herd.includes(p)) }; })];
  $('ways').innerHTML = WAYS.map(n => `<button aria-pressed="${n === way}">${n}</button>`).join('');
  world.camera.insets = { top: 8, bottom: $('ways').offsetHeight };
}
// right on the ground, under everything that stands on it
const { draw: grass } = world.meadow; world.meadow.draw = (ctx, sees) => { grass(ctx, sees); if (way !== 'Arrows') draw(way, ctx, world.layout, list, performance.now(), settings.calm(), Math.min(1.6, readable(world.camera.scale, 27, 15))); };
$('ways').onclick = e => { const b = e.target.closest('button'); if (b) { way = b.textContent; look(); } };
$('stage').onpointerdown = e => { const { hex } = stage.pick(e); if (hex >= 0 && hex !== friend && canPlace(fight, hex)) { mine = hex; world.put(world.get('r'), hex); look(); } };
addEventListener('resize', look); look();

let last = performance.now();
requestAnimationFrame(function frame(now) { const real = Math.min(50, now - last); last = now; world.update(clock.tick(real), real); stage.draw(); requestAnimationFrame(frame); });
