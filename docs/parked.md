# Parked

Good ideas that wait until the first area is fun. Nothing here is rejected.

## Actions and their costs

From the first prototype: attack, heavy and opening against parry, defend and strike. What we learned for when they come back:

- **Costs work like stakes.** Both sides pay for their move and the winner takes the stakes. One rule replaces a table of special amounts.
- **Free defending ruins it.** Both sides hide and fights drag on. Defending must always spend something.
- **Best set in simulation:** attack 200, opening 200, defend 200, parry 300, strike 300, heavy 500.
- **Mixing halves with fixed amounts feels wrong,** because it leaves odd numbers and accidental breaks.
- **A big attack must not refill bravery,** or desperate players use it as a heal.

## Surprise

- Luck decides how much, never who wins the exchange.
- Occasional surges that double a win.
- Small tokens instead of large numbers: easy to read, but too predictable for the feeling we want.

## Features

- **Healing.** With a single resource, recovering bravery may already cover it.
- **Leveling.** Prefer new options over bigger numbers.
- **Fusing or combining beasts.**

- **A tool that adds a burrow,** the designer's idea to help the territorial prairie dog. In simulation it changed nothing, but that player only thinks one round ahead, and a burrow is there for the whole fight. It would need something to do when no prairie dog is on the map.
- **Water that only fliers cross, and grass that beasts eat.** Drawn, with the brambles below, in `mockups/scenery/`: `node mockups/scenery/serve.js`. A river across the whole map needs a ford.
- **Brambles, now in the first hard fight,** that appear when the herd breaks in a medium one, or other obstacles. The fourth beast came first, to add one thing at a time.
- **A boss that dodges after a break.** Tried with all of them slipping the first charge: next to nothing reached them, and it was won 26% of the time. It could work for only one of them.

## Balance that follows the round

The designer's idea. Every number in `game/src/rules/stats.js` and `tuning.js` was chosen for one situation: three against three, breaking the herd. With more animals, fewer, or another goal, the same numbers can make a beast useless or a must.

**The structure is built,** see [How the herd differs in each fight](rules.md#how-the-herd-differs-in-each-fight): default values for each animal, how each kind differs in a fight, and finding it out with the tool and by being broken. **What is left is choosing the numbers.**

**It doesn't have to make every fight fair.** Only the main campaign has to be, and a random battle can be one that can't be beaten. So a rough rule is enough here, or none, and the campaign can set the changes of each fight by hand: `newFight` takes them as `shifts`.

- **The first idea was that what each beast takes, gives and recovers would come from a formula,** with how many animals the other side has and what the goal is, instead of a flat number for a herd we chose beforehand.
- **The rally already goes that way:** it depends on how many of its own hear it. But it counts its own side and not the herd, so in a bigger team it gives more.
- **What changes is part of what you find out.** Decided by the designer. A charge is 4, and in this fight the herd's charges may take 1 more or 1 less. Relearning a number in every fight would be a nuisance if it were just different, but the game is about information, so it is one more thing to discover.
- **It gives investigating something to do all fight long.** When it only worked on beasts you weren't certain of, somebody who investigated every round had nobody left in 56% of the stops: 18% in round 3, and all of them from round 4 on.
- **To measure first:** the same beasts against two, four and five, and with surviving as the goal. The ones that move the most are the ones that need a formula.

To decide, all of it in `stats.js`, `shifts.js` and `tuning.js`:

1. **The total,** `total()` in `shifts.js`. It gets the herd and the goal, and always answers 0. On top of it, everybody that attacks hits 1 harder (`harder`), which was decided. It could also be a different number each time, now that a random battle can be too hard.
2. **How far a kind can be from its default value,** `vary`. It is 1. Since investigating shows the number, it can be as big as we like: 12 more works and fits on the screen.
3. **Whether 1 more is worth the same for every kind.** It isn't today: 1 more is a quarter of a charge and doubles a bite, and a prairie dog bites twice, and two animals of the same kind count once.
4. **Whether a change should be about everything a kind does,** as now, or about one of its attacks, or something else, like how far it goes.
5. **Whether being broken should teach what somebody is before how the one that did it differs.** Today the one that did it always comes first.
6. **Whether it should also change how much bravery the herd has,** or how it recovers.

Measured when fights had eight rounds, 800 for each herd:

| | Nobody differs | Up to 1, adding up to 0 | Limit |
|---|---|---|---|
| A regular fight is won | 64% | 62% | 60% to 70% |
| Using the tools | 85% | 84% | 75% to 85% |
| Fights that run out of rounds | 9% | **12%** | 10% |
| Stops with nobody left to investigate | 56% | 29% | |

**The wary bison's is worth much more than anybody else's,** because it is added to every bellow and it bellowed up to four times a round then, and twice now. Against one of each, 900 fights for each line:

| | With 1 less | With 1 more |
|---|---|---|
| Wary | Won 71%, 1% out of rounds | Won 49%, **25% out of rounds** |
| Dominant | Won 61%, 14% | Won 67%, 7% |
| Restless | Won 52%, 19% | Won 70%, 5% |

A restless one with 1 more looks easier only because then somebody else has 1 less, and that is often the wary one.

## Bigger directions

- **Multiplayer.** The unknown would come naturally from which beasts the other player brings, but it demands balance we don't need yet.
- **Army-scale battles** with commanders and automatic troops. A different, larger game.
- **Wolf ridge and the deer and hare woods.** Next areas, once the plains work.

- **Going back through a round on the map itself.** Swiping the order of the training shows again what each one did, and the map stays as it ended. The designer left the map for another occasion, because it is a big change.
- **A strip like that one in the fights.** Theirs is only the order, and what each one did isn't kept. With it, the game could work out for the player who a wild one is.
