# The stampede

The ship breaks after the first hard fight and can't pick anybody up. A herd runs across the field again and again, and yours have to stay brave until it is fixed. Nobody fights: it is about the alien keeping everybody safe.

**It can be played, and it is on the map right after the briar.** The rules are in `game/src/rules/stampede.js`, every number in `STAMPEDE`, and `node game/tools/stampede.js` plays it with pretend players. Its screen is described [below](#what-is-seen).

## Decided

- **It is the second kind of round of the road,** and not a mode off to one side. It takes the place of the steppe, right after the briar.
- **Hard fights have to be won to go on.** They could be skipped before. Most games like this one don't let you skip a mini boss. The road doesn't do it yet.
- **Yours are placed once** and stay for good. Nobody rests, nobody is swapped, and nothing is investigated.
- **Each round the herd plans a straight lane, three columns wide,** along which it would run into the most of yours, and the player sees it. With nothing in the way it always catches at least two of those on the ground.
- **All of them run at the same time, like a beam.** The front gets farther on each beat, and behind it they keep coming.
- **Two moments to use a tool:** right before they come, and halfway. Nothing ever stops for them, see [the rhythm](#the-rhythm).
- **Each tool works once a round, and it is back in the next one.** Bait, taze and lift. There is no pull here, or it would be too easy.
- **Bait instead of investigating.** It is a lure and not an order: whoever is close enough goes for it, also into the lane.
- **Obstacles break.** One only holds the column it stands in, so where it goes has to be thought about. They keep their cracks.
- **One bar of bravery that can't be broken,** much bigger than in a fight. When it is gone, it is lost.
- **Not using a tool is a gamble:** the ship gets fixed faster. It is counted in beats, and the player sees a bar that fills up, never a number. Without the bar nobody could tell that this is about holding on.
- **Sometimes one of the herd kicks back** at a finisher that flies close to them, or at a prairie dog that has just dodged, like the restless bison with a bramble in the race. It hurts as much as being run over, but they aren't thrown out of the lane. It is hidden: the game never says it can happen.
- **A burrow falls in after two uses, or when the herd runs over it.** It stops nobody on the way. About three of the five are gone by the end.
- **Bait only works from close by.**
- **It should be won about 60% of the time.**
- **A wary bison gives less here,** without being useless.
- **No stray for now.** If bait isn't enough to keep yours from only standing there, a young bison that picks fights comes next.

## A round

| Beat | |
|---|---|
| 1 | The lane is there. **The player does something** |
| 2 | The herd comes in |
| 3 | **The player does something else,** and it runs on |
| 4 and 5 | What came of it. At the end a wary bison bellows |

| | |
|---|---|
| Field | 17 by 13, with 3 boulders, 4 trees, 5 small stones and 5 burrows |
| Yours | 5 |
| Bravery | 60 |
| The front | 5 hexes a beat, as far as the longest charge |
| Being run over | 6, once a round, and thrown out of the lane. 2 more for whoever takes more from every hit in a fight, like the nimble prairie dog, and 2 more for a wary bison, whose brace breaks |
| A boulder, a tree, a small stone | Hold 5 beats, 3 and 1 |
| Taze | The column of whoever falls stands still for 2 beats |
| Lift | Up to 4 hexes, never to where they already run |
| Bait | Noticed from 3 hexes away, and they go 2 for it on each beat |
| The ship | 40 beats of work. One gets done on each beat, and 2 more each time no tool is used |
| A wary bison | 1, and 1 more for each friend within 3 hexes, once a round |
| The finisher | It flies, so nobody runs it over. Kicked half of the times it is within a hex of where they run, once a round |
| A nimble prairie dog | Gets into the farthest burrow outside the lane, once a round. Kicked half of the times |
| A burrow | Falls in after 2 uses, or as soon as the herd runs over it |

## What is seen

- **What it is about** comes first, in a scene of under five seconds, the way the goal does in a fight. The ship is broken, the alien gets out, the herd goes by three times while a bar fills up, and the ship works again. Then the bar flies to its place. It is only seen the first time after opening the game, and a tap skips it.
- **The lane** is a red band on the ground, with arrows that run the way the herd will. It is there from the moment they gather at the edge until they are gone.
- **They come from the horizon.** Above the map the ground goes on to it, and whoever is there is smaller and closer together. Nobody is ever in the sky, and a lane that leaves upwards ends there too.
- **The herd** is thirty-six bison, twelve in each column, all with the coat of any wild one. Whatever stands in the way holds its column, and those behind wait in line.
- **A thing about to break** has more and more cracks, and leaves a stump or some rubble. A burrow that fell in is a dent in the ground.
- **Bait** glows like everything the alien makes. Before it is dropped, a circle shows how far it is noticed from, and those of yours it would reach light up. Nothing says who will be run over with it: that is for the player to work out.
- **Taze** has a round button for each column, on a clear part of the lane, and any other place lights the closest column, also outside of the map where they come from. **Lift** takes a thing first, and then a place.
- **With a finger, the first tap shows and the second one does it,** or the big button. With a mouse, passing over a place already shows it.
- **The ship** is broken, and it isn't on the field: it is in a bar of its own, in the colors of the alien, next to the bravery. It is crooked, cracked and smoking. As the bar fills, its lights come back one at a time, and in the end it takes off. When no tool is used the bar jumps, with sparks.
- **The alien** is out of it, on a disc that floats, and everything the player does comes from the tool in its hand.
- **The kick** is the same one any restless bison answers with in a fight. One of the herd steps to the side, turns its back and kicks, with the same word over it as in a fight, and the bar goes down with a number, like any other hit.

## The rhythm

The first version stopped for everything: a tool, a bellow, each time the player had to choose. A round took 10.7 seconds without counting what the player thought about, and now it takes 5.5.

- **The first turn doesn't slow anything down,** because they are still gathering at the horizon.
- **At the second they don't stop.** Time winds down in 0.3 seconds instead of a whole one, and they keep creeping forward, never into anybody.
- **A tool works while they run.** Only something that is lifted has to land before they go on, and it is carried much faster than in a fight.
- **A bellow, and whoever is getting up,** happen while the last of the herd goes by.

## Measured

300 stampedes for each line, with five beasts at random. A casual player weighs 6 ways to use a tool each time, and a careful one 30. Both see how the round would end, except for the kicks, so they know more than a person.

| Player | Wins | Rounds |
|---|---|---|
| Does nothing | 5% | 3.6 |
| Uses tools at random | 0% | 4.1 |
| **Casual** | **56%** | 5.7 |
| Careful | 90% | 6.5 |
| Careful, and always uses a tool | 59% | 7.7 |
| Careful, only with bait, taze or lift | 70%, 57%, 64% | |

| With it, a casual player wins | |
|---|---|
| Nimble | 67% |
| Finisher | 61% |
| Scavenger, thrower, dominant | 58% |
| Wary, restless | 56 to 57% |
| Territorial | 53% |
| Cheeky | 45% |

- **With 30 beats of work and 60 bravery, doing nothing won every time,** when being run over took 4. Mixing both beats always using a tool, so the gamble is worth thinking about.
- **The kick took the finisher from 78% to 51%** on its own, level with the others, and the nimble one from 75% to 63%.
- **Bait noticed from 3 hexes instead of 4** took somebody who only uses bait from 86% to 61%. The bravery went from 55 to 60 to make up for both.
- **No burrow ever fell in from being used.** The nimble one dodges 0.9 times in a whole stampede: the first time leaves it far from the others, and the herd hardly goes there again. Now that the herd breaks the ones it runs over, 2.8 of the 5 are gone by the end, and the nimble one went from 70% to 67%.
- **Four, five or six beasts were about as hard** when the bravery followed.

## To decide

- **Whether the second turn should go.** The designer's idea: both tools at the start, and then nothing in between. It would be the smoothest, but nobody could answer to what the first tool did. If they still feel cut short, this is next, and it has to be measured again.
- **What happens when it is lost.** For now it is played again.
- **Whether an upright phone needs help.** The whole map fits, and there a place is 22 pixels wide. Two fingers bring it closer.
- When to make hard fights something that has to be won.
