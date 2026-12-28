# Decisions so far

What is settled, on one page. Details live in the linked documents. Anything can be reopened by playing.

## The game

- **Single player.** Balance only has to be fair enough to be interesting. ([Vision](vision.md))
- **Originality comes from behavior,** not from creature art. Familiar animals with a twist.
- **The feeling:** survival the first time, recognition later, power once it is yours.

## Beasts

- **A behavior is a personality:** a set of consistent habits, not a single move. ([Beasts](beasts/README.md))
- **Each individual animal has one personality for life,** wild or caught.
- **Beasts are never fully controlled.** You choose who comes, where they stand and the plan. They act for themselves.
- **The unknown must not exhaust.** Which bison this is should be clear within a round or two.

| Beast | In one line |
|---|---|
| [Restless bison](beasts/bison.md) | Runs and charges constantly, and kicks whoever stands in its way |
| Wary bison | Dodges the first hit, keeps its distance, bellows for its partner, charges only once spooked |
| Dominant bison | Horns the boulder to assert itself, then charges whoever fights the least |
| [Vulture](beasts/vulture.md) | One dive, stronger the more bravery you are missing |
| [Prairie dog](beasts/prairie-dog.md) | Evades, and lands many small hits |

## Combat

- **Bravery is the only resource.** No HP, MP, items or cooldowns. At zero, that side breaks. ([Combat](combat.md))
- **Beasts move on a [hex map](map.md)** and act for five beats a round.
- **You pick plans, not actions:** press, hold, stay clear or bait.
- **Repeating a plan backfires.**
- **Squad:** own many, bring four, field two. Two rounds in a row means one round of rest. Choosing the squad is part of the fun.

## Win conditions

- **They come from the beast's temperament, and each area has its own.** ([Win conditions](win-conditions.md))
- **Per area:** 60% break three times, 30% the area's own condition, 10% boss.
- **The plains come first:** bison, and survive eight rounds. ([The plains](areas/plains.md))

## Building it

- **The game runs in the browser for now,** because it gives the fastest feedback. ([The game](../game/README.md))
- **It is made of replaceable modules:** rules, cues, body language, drawing and sound don't know each other's insides.
- **Rules decide, everything else performs.** The rules send events and nothing flows back.
- **Flat, cut-out art.** It started as a placeholder and it stays. A more expensive style can be decided later.
- **Phones count too.** It is a strategy game, so tapping should be enough. Screens have to work upright and sideways.
- **The pace is right:** a round of about 15 seconds, like a fast auto-battler where you choose the troops and the strategy, and nothing is random.
- **Bravery is shown where it is won or lost,** on a dial over the beast, so nobody has to look away from the fight. The bars on top stay.

## Working assumptions

Used in the game, and not yet confirmed by play:

- Being broken three times is how you lose.
- Break fights have a limit of eight rounds.
- Every hit that lands wins its side a little bravery.
- You catch the individual you met, with the personality it showed.
- All the numbers in [Rules](rules.md).

## Not decided

- The final engine and platform. The browser version is for feedback, not a commitment.
- How much the player gets to know before a round about who will move and who will attack.
- What using a beast costs, if anything.
- Whether you get one whistle per round to call a beast back.
- How catching, the journal and traps work in detail.
- The name.
