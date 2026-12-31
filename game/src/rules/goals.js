// How a fight ends. Each goal looks at the fight after a round and says 'won', 'lost', 'left' or null.
import { breaksIn } from './levels.js';

export const GOALS = {
  break: s =>
    s.breaks[0] >= breaksIn(s.area)[0] ? 'lost'
      : s.breaks[1] >= breaksIn(s.area)[1] ? 'won'
        : s.round >= s.limit ? 'left' : null,
};
