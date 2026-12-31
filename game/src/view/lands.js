// What each fight's ground looks like, in its preview and in the fight. Both read it from here, and the tests check that a map has nothing
// its preview doesn't show, and the other way around. Only the flowers around the edge are a surprise, see meadow.js. What stands where is in rules/areas.js, and what a look means is nothing.
//   ground   the preview's, from the top down        things   what stands on the preview, each as [what, how big]. Six at most, or a narrow one leaves some out. The first stands at the left edge, where no beast covers it
//   looks    the only looks a kind of thing can have there, or any        grows    what grows on its empty places
import { LOOKS } from './things/index.js';
import { TREES } from './things/trees.js';

const GOLD = ['#ffe08a', '#e3a93a'], SAND = ['#f7dc94', '#d9a94a'], DUST = ['#e9cf9c', '#b39572'], BARE = { tree: [TREES.cottonBare, TREES.oakBare] };
export const LANDS = {
  meadow: { ground: GOLD, grows: ['grass'], things: [['grass', 0.5], ['tree', 0.32], ['burrow', 0.42], ['grass', 0.42], ['boulder', 0.3], ['tree', 0.28]] },
  colony: { ground: SAND, grows: [], things: [['burrow', 0.46], ['tree', 0.3], ['burrow', 0.36], ['burrow', 0.42]] },
  throwers: { ground: DUST, grows: [], looks: BARE, things: [['tree', 0.32], ['boulder', 0.3], ['tree', 0.36], ['burrow', 0.4], ['tree', 0.28]] },
  steppe: { ground: GOLD, grows: ['grass'], things: [['boulder', 0.32], ['grass', 0.5], ['grass', 0.42], ['grass', 0.55], ['burrow', 0.42], ['grass', 0.46]] },
  rocks: { ground: DUST, grows: ['grass'], things: [['boulder', 0.36], ['grass', 0.45], ['boulder', 0.26], ['burrow', 0.42], ['boulder', 0.32]] },
  hills: { ground: SAND, grows: ['grass'], things: [['burrow', 0.46], ['grass', 0.5], ['boulder', 0.32], ['grass', 0.42], ['burrow', 0.38]] },
  // one of each species, so there is some of everything
  plains: { ground: GOLD, grows: ['grass'], things: [['grass', 0.5], ['burrow', 0.44], ['tree', 0.32], ['boulder', 0.32], ['grass', 0.42], ['burrow', 0.36]] },
};
export const looksOf = (kind, area) => LANDS[area]?.looks?.[kind] ?? LOOKS[kind];
