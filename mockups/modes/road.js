// MOCKUP: where everything stands. The three dots of modes are gone, and the dummy and the race have a land each.
export const NODES = [
  { id: 'wild', type: 'wild', s: -0.35, a: 0 },
  { id: 'training', type: 'training', s: 1.25, a: -0.5 },
  { id: 'each', type: 'fight', s: 2.2, a: 0.35 },
  { id: 'colony', type: 'fight', s: 3.2, a: -0.3 },
  { id: 'throwers', type: 'fight', s: 4.2, a: 0.45 },
  { id: 'hard1', type: 'hard', s: 5.2, a: -0.3 },
  { id: 'mixed', type: 'fight', s: 6.2, a: 0.4 },
  { id: 'stampede', type: 'fight', s: 7.2, a: -0.35 },
  { id: 'hard2', type: 'hard', s: 8.2, a: 0.3 },
  { id: 'shelter', type: 'fight', s: 9.2, a: -0.35 },
  { id: 'tricksters', type: 'fight', s: 10.2, a: 0.4 },
  { id: 'boss', type: 'boss', s: 11.7, a: 0.05 },
  { id: 'unknown', type: 'anomaly', s: 3.75, a: -1.8, from: 'colony' },
  { id: 'dummy', type: 'dummy', s: 1.55, a: 1.8, from: 'training' },
  { id: 'race', type: 'race', s: 5.55, a: 1.9, from: 'mixed' },
];
export const ROAD = NODES.filter(n => !n.from);
