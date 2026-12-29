// Maps are data. Places are [column, row].
export const AREAS = {
  // Nobody goes there: a strip of ground for the demos, with room for one of them around each thing on it.
  clearing: {
    cols: 34, rows: 3,
    boulder: [11, 1],
    trees: [[20, 1]],
    burrows: [[26, 1], [29, 1]],
    wildStart: [[4, 1], [5, 1], [6, 1]],
    wild: ['restless'],
  },
  // Nor here: the workshop's, small and with everything at hand.
  bench: {
    cols: 9, rows: 7,
    boulder: [4, 3],
    trees: [[6, 1], [2, 5], [6, 5]],
    burrows: [[1, 2], [4, 0], [7, 3], [4, 6]],
    wildStart: [[7, 2], [7, 4], [8, 3]],
    wild: ['restless'],
  },
  // The wild area. Nobody fights there: who lives in it is in field.js.
  wilds: {
    cols: 15, rows: 15,
    boulder: [7, 7],
    trees: [[2, 2], [6, 1], [12, 3], [4, 5], [10, 8], [1, 9], [5, 11], [12, 12], [8, 13]],
    burrows: [[4, 2], [9, 2], [13, 6], [1, 5], [7, 4], [3, 9], [11, 10], [8, 10], [2, 13], [11, 14]],
    wildStart: [], wild: [],
  },
  plains: {
    cols: 11, rows: 9,
    boulder: [5, 4],
    trees: [[7, 2], [3, 6], [8, 6], [2, 2], [6, 7]],
    burrows: [[1, 3], [5, 0], [9, 4], [5, 8], [4, 2]],
    wildStart: [[9, 2], [9, 6], [10, 4]],
    wild: ['restless', 'wary', 'dominant'],
    // Too hard, too easy or too slow to come up at random. game/tools/balance.js measures them too, and says when one could come back.
    unfair: [['restless', 'restless', 'dominant'], ['wary', 'wary', 'dominant'], ['restless', 'wary', 'wary'], ['restless', 'dominant', 'dominant']],
  },
};
