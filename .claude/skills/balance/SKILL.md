---
name: balance
description: Measures whether Beast hunter is fair and every beast is worth bringing, says which lever to pull when it isn't, and compares it with an earlier version. Use it whenever a number in tuning.js, a habit, a rule, a map or a herd changes, before delivering it, and whenever the user talks about win rates, difficulty, harder rounds, bosses, how strong a boost should be, a beast being too strong, weak, useless or a must, fights being too long or short, or asks how the game is doing. Also part of the new-beast skill.
---

# Balance

Every beast should be a reason to build a squad, and none should be in all of them. Every kind of round has a target.

**Only the main campaign has to be fair.** Its fights are checked one by one against the targets below. A random battle can be too hard, or impossible, like some shuffles in solitaire, so a single herd or a single set of changes outside its limits is no problem there. The averages still matter everywhere: they say whether a beast is worth bringing and whether a change made the game better or worse.

If the user asked only how things are, change nothing: measure, report and let them choose.

## Targets

How often a casual player wins with randomly chosen beasts:

| Round | Without a boost | With a boost |
|---|---|---|
| Regular | 65% | 80% |
| Harder | 55% | 70% |
| Boss | 45% | 60% |

- **They are for fights won by breaking the herd a number of times.** A fight with another goal, like surviving, has no target yet. Ask for one instead of borrowing these.
- **What the user decided for the road,** without tools: the first two are easy on purpose, 100% and about 90%, the woods 85% and the briar 70%. Random battles have no target.
- **It is measured with three of yours against three to six,** in every fight of the road and in random battles. Before a fight with another goal is added, read "Balance that follows the round" in `docs/parked.md`.
- The three levels are in `game/src/rules/levels.js`, and the boost is the player's tools. Only regular fights are offered for now (`OFFERED`), and those are the ones to get right first. The report only plays those.
- **With tools the simulated player is too good:** it sees how each use it weighs would end, so it wins 71% weighing one and 89% weighing six. Weaker tools hardly change that. Trust people over that line.
- A player who understands the beasts should win much more than this.

### When a beast is balanced

- **On average it reaches the target of the round.** Against single herds it can be far from it: a bad pick for one (20%) and a great one for another (80%) is what makes choosing a squad matter. A cheeky prairie dog is wasted on two wary bison, because they can't be provoked, and that is fine.
- **Never under 20% or over 80% against any herd.** No beast solves every problem, and none is the worst beast ever.
- The report shows this under "Where it is worst" and "Where it is best", in points more or less than the average squad. If every beast is outside against the same herd, that herd stands out and not the beasts.
- **To see what a beast is good for, read the last table,** with the points it is better or worse than the average squad against each herd. A herd that is easy for everybody says nothing about a beast. One with only small numbers there has no good match: give it one.
- A squad has five other beasts to make up for a bad pick, so the beast itself is better or worse than its number says.

## How to measure

```
node game/tools/check.js                       # every test, about half a minute
node game/tools/balance.js --against HEAD      # the report, next to the last commit, about two minutes. About one without it
node game/tools/beast.js thrower dominant      # what single beasts do and what they are worth, seconds
```

- `--against` takes any commit. Both versions play the same fights, so a difference between them says more than either number.
- **In each fight the herd differs a little from its default values,** and the report plays it that way. `TUNE='{"vary":0}'` leaves that out, to look at the default values alone. Its numbers are in `shifts.js` and aren't decided yet.
- `TUNE='{"stats":{"restless":{"charge":5}}}'` tries another default value for one animal.
- `TUNE='{"crash":5}' node game/tools/balance.js --against HEAD` tries a number without editing it. Pairs go as a list, yours first: `'{"breaks":[3,5]}'`. The map isn't in `TUNE`: edit `areas.js`, measure, and put it back if it didn't help.
- A line marked `LOOK` is outside its limits. It is a question, not a verdict: read the lines around it before calling it a problem.
- The last line says how far off a number can be. Don't react to a difference smaller than that. Use `--fights 2000` when a decision depends on a few points.

## What to change: first the beast, then the herds, then the round

### 1. A beast that stands out

Look for one before touching the round. A round that makes up for one beast is wrong for all the others.

- **On your side:** its average, under "Points more or less with it in the squad", is outside the limits, or a single herd takes it under 20% or over 80% and doesn't do that to the others. One bad herd inside those limits is no reason to change it.
- **In the wild:** the herds with it are won far more or far less often than the herds without it.

| Lever | Where |
|---|---|
| **Damage** | Its own line in `stats.js`: `charge`, `strike`, `fury`, `bite`, `dive`, `graze`, `stone`, `peck`. For the wary bison, what it gives instead: `rally` |
| **Movement, range, charge distance** | `reach`, `dash`, `lob`, `scraps`, `goad`, `tease`, `call`. How far it walks in a beat is still written in its habit: move that number to `tuning.js` before changing it |
| **Idle time between actions** | The beats it spends without attacking: `hunt` for the finisher, `rouse` for the dominant bison, and what its habit makes it do in between, like the run between two charges |
| **Who it goes after** | The line of its habit that picks the target: the closest, the farthest, the most aggressive, the most defensive, the weakest or the strongest |

- **Who it goes after can give it herds it is good against.** Look at the single herds, because the average may hardly move: that is what happened when the dominant bison was tried with the closest and the most aggressive. The thrower going for whoever braces gave it a good match with wary bison. Most of the others go for the closest. Aggressive and defensive are who has attacked the most or the least this round (`strikes`). Bravery belongs to the whole side, so weak means `frail`, and strong means worked up (`s.worked`). Never pick by species.
- **It is also part of who a beast is** and of how a wild one is recognized, so its page in `docs/beasts/` and its demo have to follow.
- **Idle time counts in beats.** How long an animation lasts changes how long a round takes to watch, never who wins.
- **A beast that hardly gets to act needs range or less idle time,** not more damage. `beast.js` says in how many rounds it takes nothing.
- **See who else uses the number.** What is in `stats.js` belongs to one animal. In `tuning.js` everybody shares it: any beast without a charge of its own uses `charge` when it is provoked, and all of them use `reach`.
- **A kind that is also wild gets the change on both sides,** and it can cancel itself out. A dominant strike of 7 instead of 5 left the win rate of the dominant bison, and of the whole game, where they were.

### 2. The herds that come up

**A herd outside its limits doesn't go in the campaign.** Outside means won less than 40% or more than 85% of the time, or taking more than 8 rounds in more than 25%.

**A random battle can be any,** with four beasts of any species. Each type has its line in the report, without limits. Never change a beast to protect one of them. What makes them harder or easier is `random` in `tuning.js`, and how many come is the strongest.

**When one herd gives trouble in the campaign, leave it out instead of changing several beasts to fix it.** Changing beasts for one herd moves all the others too: a brace that opens after one stop helped two wary bison finish, and made two dominant ones with a restless one too hard. But say how many herds are left. With fewer there is less to find out, and every kind has to be able to come up.

### 3. The round

Only when no beast stands out, or when what is left is the same for all of them.

- **Never start with the ground of a herd that lives from it.** Prairie dogs have their burrows and throwers their trees, and taking them away takes away what the fight is about. Try the herd's bravery first, then its breaks or who is in it. The ground comes last, and only with the user.
- **The herd never hits harder than the player's own beasts.** The same animal does the same on both sides, or it feels like cheating. A flat bonus used to be hidden there (`wild`, `extra` and `harder`), and players found it unfair. What makes a herd stronger has to be seen: its bravery on the bar, how many animals there are, how many breaks it takes.
- **Bravery moves a small herd little.** Three wild bison are always beaten, with 10 more bravery too, while each animal more is worth 20 to 30 points. A herd that is still too easy needs company.

| Lever | Where | Regular fights won, from 68% |
|---|---|---|
| **Breaks needed** | `breaks` | 82% with 3 for the herd, 51% with 5. The strongest, and it makes fights shorter or longer |
| **Bravery** | `start` and `reset` of one fight in `areas.js`, or of all of them in `tuning.js` | 3 more of each took 5 to 10 points from the fights of the road. The most a herd can have is 28 |
| **How many animals** | `of` in `game/src/core/road.js` | The crossing went from 96% with three to 77% with four and 47% with five |
| **Obstacles** | `trees` in `areas.js` | 52% without trees, 72% with five instead of three |
| **Number of rounds** | `limit` | 63% with 7, 72% with 10, measured when it was 8. It is 30 now, and hardly any fight gets there. It mostly changes herds with a wary one |
| **Burrows** | `burrows` in `areas.js` | 64% with two, 71% with six instead of four |
| **Size of the map** | `cols` and `rows` in `areas.js`, and everything standing on it | 64% with 11 by 9, and more fights run out of rounds |
| **Buffs** | `rally` in `stats.js`, `call`, `worked`, `rouse` | `rally` is strong: from 1 to 2 took 13 points and half of the fights ran out of rounds. A bellow heard from 2 hexes instead of 3 gave 11 points. Both sides get them. `worked` alone did nothing, because the dominant bison already goes hunting at `rouse` |

Measured in December 2026, and off by about 3 points. They are for choosing what to try, so measure again.

These also work, but try the ones above first:

- `rage` in `levels.js`, how much harder the herd hits after each break. Only the hidden levels use it.

## How to change it

1. **One change at a time.** Two at once can hide each other, and then nobody knows which one helped.
2. **Say what you expect** before measuring. A surprise is worth more than a confirmation.
3. **Weaknesses belong to actions, not to species.** Never fix a match-up with a rule about bison.
4. **Look for what it broke:** other herds, other trios, longer rounds.
5. If something ends outside its limits, either fix it or tell the user why it should stay. The limits are in `LIMITS`, in `game/tools/balance.js`. Move them only with the user, never to make a report look better.

`docs/next-steps.md` lists the problems that are already known and wait for a decision. Say whether they got better or worse instead of discovering them again.

## What these numbers can't say

- They come from a simulated player that sees how six random options would end. It knows more than a person in some ways (it sees the outcome) and less in others (it never learns, guesses or plans). The targets are a way to compare versions, not a promise about people.
- They don't know whether a fight is fun, whether a loss felt fair or whether a beast has character.

## Before delivering

- `check.js` passes.
- The numbers in `docs/rules.md` are the new ones, and so is anything the player reads that mentions them.
- A decision that changed is in `docs/decisions.md`, with a line in `docs/log.md`.

## Report

Give the user, in this order:

1. The verdict in one or two sentences: is it fair for its target, does a beast stand out, and what got better or worse.
2. A small table with **before, after and limit,** only for the lines that moved or are outside.
3. Why it happens, in terms of what beasts do on the map. Not only numbers.
4. What you would change next, one thing, and what you expect from it.
5. Two or three things to try by playing, for what the numbers can't say.
