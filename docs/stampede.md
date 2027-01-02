# The stampede

**A random battle can have a single one,** once, in one round. That one has rules of its own: see [Rules](rules.md#random-battles).

The ship breaks after the first hard fight and can't pick anybody up. A herd runs across the field again and again, and yours have to stay brave until it is fixed. Nobody fights: it is about the alien keeping everybody safe.

**It can be played, and it is on the map right after the briar.** The rules are in `game/src/rules/stampede.js`, every number in `STAMPEDE`, and `node game/tools/stampede.js` plays it with pretend players. Its screen is described [below](#what-is-seen).

## Decided

- **It is the second kind of round of the road,** and not a mode off to one side. It takes the place of the steppe, right after the briar.
- **Hard fights have to be won to go on.** They could be skipped before. Most games like this one don't let you skip a mini boss. The road doesn't do it yet.
- **Yours are placed once** and stay for good. Nobody rests, nobody is swapped, and nothing is investigated.
- **Each round the herd plans a straight lane, three columns wide,** along which it would run into the most of yours, and the player sees it. With nothing in the way it always catches at least two of those on the ground.
- **All of them run at the same time, like a beam.** The front gets farther on each beat, and behind it they keep coming.
- **Two tools at once, before they come,** and after that the round plays out. There used to be a second moment halfway, and it cut the run short. Now the player has to think ahead. See [the rhythm](#the-rhythm).
- **Each tool works once a round, and it is back in the next one.** Bait, taze and lift. There is no pull here, or it would be too easy.
- **Bait instead of investigating.** It is a lure and not an order: whoever is close enough goes for it, also into the lane.
- **Obstacles break.** One only holds the column it stands in, so where it goes has to be thought about. They keep their cracks.
- **One bar of bravery that can't be broken,** much bigger than in a fight. When it is gone, it is lost.
- **Not using a tool is a gamble:** the ship gets fixed faster for each of the two that isn't used. It is counted in beats, and the player sees a bar that fills up, never a number. Without the bar nobody could tell that this is about holding on.
- **Sometimes one of the herd kicks back** at a finisher that flies close to them, or at a prairie dog that has just dodged, like the restless bison with a bramble in the race. It hurts as much as being run over, but they aren't thrown out of the lane. It is hidden: the game never says it can happen.
- **A burrow falls in after two uses, or when the herd runs over it.** It stops nobody on the way. About three of the five are gone by the end.
- **Bait only works from close by.**
- **It should be won about 60% of the time.**
- **A wary bison gives less here,** without being useless.
- **No stray for now.** If bait isn't enough to keep yours from only standing there, a young bison that picks fights comes next.

## A round

| Beat | |
|---|---|
| 1 | The lane is there. **The player uses up to two tools** |
| 2 to 5 | The herd comes in and runs through. At the end a wary bison bellows |

| | |
|---|---|
| Field | 17 by 13, with 3 boulders, 4 trees, 5 small stones and 5 burrows |
| Yours | 5 |
| Bravery | 62 |
| The front | 5 hexes a beat, as far as the longest charge |
| Being run over | 6, once a round, and thrown out of the lane. 2 more for whoever takes more from every hit in a fight, like the nimble prairie dog, and 2 more for a wary bison, whose brace breaks |
| A boulder, a tree, a small stone | Hold 5 beats, 3 and 1 |
| Taze | The column of whoever falls stands still for 2 beats |
| Lift | Up to 4 hexes, never to where they already run |
| Bait | Noticed from 3 hexes away, and they go 2 for it on each beat |
| The ship | 40 beats of work. One gets done on each beat, and 2 more for each tool that isn't used |
| A wary bison | 1, and 1 more for each friend within 3 hexes, once a round |
| The finisher | It flies, so nobody runs it over. Kicked half of the times it is within a hex of where they run, once a round |
| A nimble prairie dog | Gets into the farthest burrow outside the lane, once a round. Kicked half of the times |
| A burrow | Falls in after 2 uses, or as soon as the herd runs over it |

## What is seen

- **What it is about** comes first, in a scene of under five seconds, the way the goal does in a fight. Two places at the same time: on a strip of the field the herd runs through yours, and apart from it the alien fixes the ship with its tool while a bar fills up. The hits have nothing to do with the ship, and it can't look as if they did. Then the bar flies to its place. It is seen each time you come from the map, not when you try again, and a tap skips it.
- **The lane** is a red band on the ground, with arrows that run the way the herd will. It is there from the moment they gather at the edge until they are gone.
- **They come from the horizon.** Above the map the ground goes on to it, and whoever is there is smaller and closer together. Nobody is ever in the sky, and a lane that leaves upwards ends there too.
- **The herd** is thirty-six bison, twelve in each column, all with the coat of any wild one. Whatever stands in the way holds its column, and those behind wait in line.
- **A thing about to break** has more and more cracks, and leaves a stump or some rubble. A burrow that fell in is a dent in the ground.
- **Bait** glows like everything the alien makes. Before it is dropped, a circle shows how far it is noticed from, and those of yours it would reach light up. Nothing says who will be run over with it: that is for the player to work out.
- **Taze** has a round button for each column, on a clear part of the lane, and any other place lights the closest column, also outside of the map where they come from. **Lift** takes a thing first, and then a place.
- **With a finger, the first tap shows and the second one does it,** or the big button. With a mouse, passing over a place already shows it.
- **The ship** is broken, and it isn't on the field: it is in a bar of its own, in the colors of the alien, next to the bravery. It is crooked, cracked and smoking. As the bar fills, its lights come back one at a time, and in the end it takes off. When a tool isn't used the bar jumps, with sparks. **At 50% and at 75%** a band says so, with drums.
- **The alien** is out of it, on a disc that floats, and everything the player does comes from the tool in its hand.
- **The kick** is the same one any restless bison answers with in a fight. One of the herd steps to the side, turns its back and kicks, with the same word over it as in a fight. When it lands, everything almost stops for 0.3 seconds: the field goes dark behind a burst, and only the two of them are left, closer than they are.
- **The herd is heard as one:** four deep bellows, never at the same intervals. It is the same on the map when a herd runs by.
- **When it is lost** yours run away, each one its own way. It is only seen: nobody is taken out of the journal.
- **When it is won** the ship flies out of its bar, takes all of them up in its light and goes off over the horizon.

## The rhythm

The first version stopped for everything: a tool, a bellow, each time the player had to choose. A round took 10.7 seconds without counting what the player thought about, and now it takes 5.7.

- **There is one turn, before they run.** Time winds down in a second while they gather, and they keep creeping forward, never into anybody. After it nothing stops, except for a kick.
- **A tool works at once,** much faster than in a fight, and the other one can be chosen meanwhile. The button has a dot for each one that is left.
- **A bellow, and whoever is getting up,** happen while the last of the herd goes by.

## Measured

300 stampedes for each line, with five beasts at random. A casual player weighs 6 ways to use a tool each time, and a careful one 30. Both see how the round would end, except for the kicks, so they know more than a person.

| Player | Wins | Rounds |
|---|---|---|
| Does nothing | 11% | 3.7 |
| Places well, and does nothing | 40% | 4.3 |
| Uses tools at random | 0% | 4.2 |
| **Casual** | **59%** | 5.6 |
| Careful | 95% | 6.8 |
| Careful, and always uses both tools | 81% | 7.9 |
| Careful, only with bait, taze or lift | 82%, 68%, 76% | |

| With it, a casual player wins | |
|---|---|
| Nimble | 66% |
| Finisher | 63% |
| Territorial | 59% |
| Scavenger, thrower | 57% |
| Restless, wary, dominant | 55 to 56% |
| Cheeky | 53% |

- **With both tools at the start a casual player went from 56% to 51%,** and a careful one from 90% to 93%: it pays more to think ahead. The bravery went from 60 to 62 to make up for it. With 64 it was 64%, and with 66, 68%.
- **With 30 beats of work and 60 bravery, doing nothing won every time,** when being run over took 4. Mixing both beats always using a tool, so the gamble is worth thinking about.
- **The kick took the finisher from 78% to 51%** on its own, level with the others, and the nimble one from 75% to 63%.
- **Bait noticed from 3 hexes instead of 4** took somebody who only uses bait from 86% to 61%. The bravery went from 55 to 60 to make up for both.
- **No burrow ever fell in from being used.** The nimble one dodges 0.9 times in a whole stampede: the first time leaves it far from the others, and the herd hardly goes there again. Now that the herd breaks the ones it runs over, 2.8 of the 5 are gone by the end, and the nimble one went from 70% to 67%.
- **Four, five or six beasts were about as hard** when the bravery followed.

## To decide

- **What happens when it is lost.** Yours are seen running away, but it costs nothing and it is played again.
- **Whether a phone needs help.** The whole map fits, and there a place is 27 pixels wide. Two fingers bring it closer.
- When to make hard fights something that has to be won.
