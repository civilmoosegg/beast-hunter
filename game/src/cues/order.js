import { KINDS } from '../rules/index.js';

// Each of your beasts wears its place in the order, and loses it when it acts. A wild one only does once it has a name, and then
// it is the place of whatever the player takes it for: the order comes from what a beast is, so the true one would say it.
export function lineUp(world, names = {}) {
  for (const a of world.actors.values()) a.as = a.side ? names[a.key] : a.kind;
  number(world);
}
export function number(world) {
  for (const a of world.actors.values()) a.turn = 0;
  const place = a => KINDS[a.as].order;
  [...world.side(0), ...world.side(1)].filter(a => a.as).sort((a, b) => place(a) - place(b) || a.side - b.side).forEach((a, i) => { a.turn = i + 1; });
}
