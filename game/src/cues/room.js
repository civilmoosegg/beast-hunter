// In the rules everybody moves in turn. On the stage many move at once, so somebody could get to a place before the one that was there has left it.
// Whoever goes to one waits for that. Not forever: the one that has to leave could be busy with something longer.
const NEAR = 62, STEP = 40, PATIENCE = 4000;

// where an event leaves somebody, and who takes part in it
const others = e => [...(e.slips ?? []), ...(e.aside ?? [])], ends = e => [e.path?.at(-1), e.out, e.push, ...others(e).map(x => x.to)].filter(p => p !== undefined);
const cast = e => [e.key, e.target, ...others(e).map(x => x.key)];
// whether `e` leaves somebody where one that comes before it still has to pass, or to arrive
export const crossed = (first, e) => { const its = [...ends(first), ...(first.type === 'charge' ? first.path : [])]; return ends(e).some(p => its.includes(p)); };

export async function room(world, e) {
  const to = ends(e).map(world.spot), us = cast(e); if (!to.length) return;
  const taken = () => [...world.actors.values()].some(a => !us.includes(a.key) && to.some(p => Math.hypot(a.x - p.x, a.y - p.y) < NEAR));
  for (let t = 0; t < PATIENCE && taken(); t += STEP) await world.clock.wait(STEP);
}
