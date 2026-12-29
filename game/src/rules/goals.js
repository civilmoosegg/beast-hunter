// How a fight ends. Each goal looks at the fight after a round and says 'won', 'lost', 'left' or null.
import { TUNE } from './tuning.js';

export const GOALS = {
  break: s =>
    s.breaks[0] >= TUNE.breaks[0] ? 'lost'
      : s.breaks[1] >= TUNE.breaks[1] ? 'won'
        : s.round >= TUNE.limit ? 'left' : null,
};
