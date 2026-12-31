// Maps are data. Places are [column, row].
export const AREAS = {
  // The training: the dummy in the center, something for everybody around it, and where the one that spars comes in.
  yard: {
    cols: 9, rows: 7,
    boulders: [[6, 1]],
    trees: [[2, 2], [5, 5]],
    burrows: [[3, 3], [7, 3], [1, 5]],
    wildStart: [[4, 3], [5, 0]], wild: [],
  },
  // Nobody goes there: a strip of ground for the demos, with room for one of them around each thing on it.
  clearing: {
    cols: 34, rows: 3,
    boulders: [[11, 1]],
    trees: [[20, 1]],
    burrows: [[26, 1], [29, 1]],
    wildStart: [[4, 1], [5, 1], [6, 1]],
    wild: ['restless'],
  },
  // Nor here: the workshop's, small and with everything at hand.
  bench: {
    cols: 9, rows: 7,
    boulders: [[4, 3]],
    trees: [[6, 1], [2, 5], [6, 5]],
    burrows: [[1, 2], [4, 0], [7, 3], [4, 6]],
    wildStart: [[7, 2], [7, 4], [8, 3]],
    wild: ['restless'],
  },
  // The wild area. Nobody fights there: who lives in it is in field.js.
  wilds: {
    cols: 20, rows: 20,
    boulders: [[10, 9]],
    trees: [[4, 1], [7, 4], [12, 4], [16, 4], [1, 7], [6, 8], [15, 8], [2, 11], [17, 11], [14, 12], [8, 13], [4, 15], [17, 15], [1, 17], [8, 17], [13, 18]],
    burrows: [[1, 2], [8, 2], [13, 2], [18, 2], [5, 5], [9, 6], [14, 6], [18, 7], [8, 11], [4, 13], [18, 13], [0, 14], [11, 14], [14, 15], [0, 19], [5, 19], [17, 19]],
    wildStart: [], wild: [],
  },
  plains: {
    cols: 11, rows: 9,
    boulders: [[5, 4]],
    trees: [[7, 2], [3, 6], [8, 6], [2, 2], [6, 7]],
    burrows: [[1, 3], [5, 0], [9, 4], [5, 8], [4, 2]],
    wildStart: [[9, 2], [9, 6], [10, 4], [10, 1], [10, 7], [8, 4]],      // the first three, and more for the bigger herds
    wild: ['restless', 'wary', 'dominant'],
    // Too hard, too easy or too slow for the campaign. Random battles send them anyway. game/tools/balance.js says when one becomes fair.
    unfair: [['restless', 'restless', 'dominant'], ['wary', 'wary', 'dominant'], ['restless', 'wary', 'wary'], ['restless', 'dominant', 'dominant']],
  },
};
// Each fight of the road has ground of its own, with nothing on it that its preview doesn't show, see view/lands.js. All of them have
// burrows, so prairie dogs are worth bringing anywhere. It can also have its own answer to breaks. breaks: how many it takes, yours and the
// herd's, instead of the ones in tuning.js. extra: what every hit of the herd takes on top, and rage: how much more for each break, instead of the level's.
const { plains } = AREAS, own = { wild: [], unfair: [] }, calm = { extra: 0, rage: 0 };
// Where bison live, one of each or three at random: the plains as they are.
AREAS.meadow = { ...plains };
// The first fight of the road: the same ground, and a herd that hits for 2 extra and not 3. Losing it over and over drove players away, so somebody
// casual without tools should win it 90% of the time. With 1 it is 97%, and with none nobody loses.
AREAS.pasture = { ...plains, extra: 2 };
// The prairie dogs' colony: trees and no rocks, and a burrow in from three of the corners. The second fight, so it is still a little easy: each
// burrow more helps the herd, and with five it was won 67% of the time.
AREAS.colony = { ...plains, ...own, ...calm, boulders: [], trees: [[5, 4], ...plains.trees], burrows: [[1, 1], [9, 1], [1, 7]] };
// The vultures' woods: four more trees to take off from, one of them right beside the herd.
AREAS.throwers = { ...plains, ...own, ...calm, trees: [...plains.trees, [6, 1], [4, 6], [1, 7], [9, 3]] };
// Where the herd stampedes: big and open. Nobody fights there, see stampede.js. stones: small ones, that break at once. The ship can move any of these.
AREAS.range = {
  cols: 17, rows: 13,
  boulders: [[4, 3], [12, 9], [8, 6]],
  trees: [[12, 3], [4, 9], [8, 1], [8, 11]],
  stones: [[1, 6], [15, 6], [6, 4], [10, 8], [6, 8]],
  burrows: [[2, 1], [14, 1], [2, 11], [14, 11], [10, 5]],
  wildStart: [], wild: [],
};
// More rocks and no trees, for bison and vultures.
AREAS.rocks = { ...plains, ...own, ...calm, trees: [], boulders: [[5, 4], [7, 2], [3, 6], [8, 6], [2, 2], [6, 7]], breaks: [3, 2] };
// The plains with brambles that cross them, for the first hard fight, and without the burrow beside the herd. brambles: how many. The trees and the rock break them.
AREAS.briar = { ...plains, ...own, ...calm, burrows: [[1, 3], [5, 0], [5, 8], [4, 2]], brambles: 3 };
// In between, for prairie dogs and bison.
AREAS.hills = { ...plains, ...own, ...calm, trees: [], boulders: [[5, 4], [7, 2], [3, 6], [8, 6]] };
