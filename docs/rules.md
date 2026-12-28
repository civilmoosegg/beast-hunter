# Rules

Exactly what `game/src/rules/` does today. They are the rules of prototype 3, and a test checks that both play the same. If this and the code disagree, the code wins and this needs fixing.

## Setup

| | |
|---|---|
| Map | 9 by 7 hexes, one boulder, three trees, four burrows |
| Beats per round | 5 |
| Bravery | Starts at 16, maximum 20, back to 12 after a break |
| You win | Break the herd three times |
| You lose | Broken three times, or eight rounds pass |
| Placement | Any free hex at least two away from every wild beast |

## Order within a beat

In each beat every beast does one thing: it moves or it acts, never both.

Restless, dominant, wary, prairie dog, vulture. On a tie, yours goes first.

## Damage

| Attack | Base |
|---|---|
| Restless charge | 4. Against a braced beast it is a kick: 5, ignoring the guard |
| Wary charge | 4 |
| Dominant charge | 5, plus 1 for each time it horned the boulder, up to 3. Ignores guards and natural dodges, but not a sidestep from Bait or Stay clear |
| Vulture dive | 2, plus 60% of the target side's missing bravery, rounded down |
| Prairie dog nips | 2 in total, from two bites |

Changes to that:

- Wild beasts hit for 1 more.
- Each bellow adds 1 to its partner's hits, up to 3. It resets when the wary bison is hit.
- Prairie dogs take 2 more.
- Bracing takes 3 off, to a minimum of 1.
- Bait adds 2 to your hits on beats 4 and 5.
- If you repeat a plan, the herd hits for 2 more and the plan's protection is gone: no sidestep, no bracing.

Each hit that lands gives its side 1 bravery. The prairie dog's two bites give 2.

## Charging

- Straight line, up to 5 hexes. Needs a clear path to start.
- **Slip:** the target moves aside and the charge keeps going for at least 2 more hexes.
- **Crash:** hitting the boulder or a tree costs 4 bravery and the next beat.
- **Push:** a beast that is hit moves back one hex. If something solid is behind it, it stays and takes 2 more. Braced beasts aren't pushed.

## Dodging

- Wary bison and prairie dogs slip the first hit against them each round.
- Bait and Stay clear give each of your beasts one extra sidestep.
- A prairie dog always escapes to the farthest free burrow. Everyone else steps to a neighboring hex. If there is nowhere to go, the hit lands.

## Plans

| Plan | Your beasts |
|---|---|
| Press | Attack by their own habits, without waiting to be provoked |
| Hold | Stay and brace, strike back at neighbors. Recover 2 |
| Stay clear | Back away. Recover 3 |
| Bait | Taunt on beat 1, wait, then attack on beats 4 and 5 |

Restless bison and vultures ignore Hold. They also ignore the waiting part of Bait.

No plan lets your own wary bison bellow, or your own dominant bison horn the boulder. Only wild ones do. See the open question in [Next steps](next-steps.md#how-a-round-is-decided).

The herd recovers 3 at the end of each round.

## Wild habits

- **Restless.** Charges the nearest target in a clear line. After a charge it must run before the next one. It runs up to 4 hexes in a straight line and prefers to end lined up with a target.
- **Wary.** Within 2 hexes of you it backs away, and if it can't, it is spooked. Otherwise it returns to within 3 hexes of its partner and bellows. Being attacked, dodging or being taunted spooks it for the rest of the round, and then it charges.
- **Dominant.** Walks to the boulder and horns it. It is challenged by being attacked, by a taunt, or by anyone standing next to its boulder. It then hunts whoever has fought the least, and calms down once it lands a hit.

## Simulated win rates

Restless and wary herd, for a player who weighs six options each round:

| Squad | Wins |
|---|---|
| Restless, wary, vulture, prairie dog | 99% |
| Restless, wary, dominant, vulture | 98% |
| Restless, wary, two prairie dogs | 90% |
| Restless, vulture, two prairie dogs | 70% |
| Restless, dominant, two prairie dogs | 64% |

Random choices win 25% at best. A dominant and wary herd is harder. A dominant and restless one is easier.
