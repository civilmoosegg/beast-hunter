// The prairie dog that spars in the training. It moves like the nimble one, and stands up and yips before it charges, so there is time to see who it goes for.
import { dog } from './dog.js';
export const sparring = { ...dog, clips: { ...dog.clips, windup: { ms: 260, pose: (p, k) => { p.stand = 0.12; p.x = -12 * k + Math.sin(k * 40) * 1.5; p.sq = 0.88; p.tail = 0.9; }, marks: [{ at: 0.1, sound: 'yip', power: 0.4 }] } } };
