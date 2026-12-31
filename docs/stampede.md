# The stampede

The ship breaks after the first hard fight and can't pick anybody up. A herd runs across the field again and again, and yours have to stay brave until it is fixed. Nobody fights: it is about the alien keeping everybody safe.

**The rules are built and measured. It has no screen yet, and it isn't on the map.** They are in `game/src/rules/stampede.js`, every number in `STAMPEDE`, and `node game/tools/stampede.js` plays it with pretend players.

## Decided

- **It is the second kind of round of the road,** and not a mode off to one side. It takes the place of the steppe, right after the briar.
- **Hard fights have to be won to go on.** They could be skipped before. Most games like this one don't let you skip a mini boss. The road doesn't do it yet.
- **Yours are placed once** and stay for good. Nobody rests, nobody is swapped, and nothing is investigated.
- **Each round the herd plans a straight lane, three columns wide,** along which it would run into the most of yours, and the player sees it. With nothing in the way it always catches at least two of those on the ground.
- **All of them run at the same time, like a beam.** The front gets farther on each beat, and behind it they keep coming.
- **Two moments to use a tool:** right before they come, and halfway. The time it takes to slow down is half of what it is in a fight.
- **Each tool works once a round, and it is back in the next one.** Bait, taze and lift. There is no pull here, or it would be too easy.
- **Bait instead of investigating.** It is a lure and not an order: whoever is close enough goes for it, also into the lane.
- **Obstacles break.** One only holds the column it stands in, so where it goes has to be thought about. They keep their cracks.
- **One bar of bravery that can't be broken,** much bigger than in a fight. When it is gone, it is lost.
- **Not using a tool is a gamble:** the ship gets fixed faster. It is counted in beats, and the player only sees the ship getting fixed, never a number.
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
| Bravery | 55 |
| The front | 5 hexes a beat, as far as the longest charge |
| Being run over | 6, once a round, and thrown out of the lane. 2 more for whoever takes more from every hit in a fight, like the nimble prairie dog, and 2 more for a wary bison, whose brace breaks |
| A boulder, a tree, a small stone | Hold 5 beats, 3 and 1 |
| Taze | The column of whoever falls stands still for 2 beats |
| Lift | Up to 4 hexes, never to where they already run |
| Bait | Noticed from 4 hexes away, and they go 2 for it on each beat |
| The ship | 40 beats of work. One gets done on each beat, and 2 more each time no tool is used |
| A wary bison | 1, and 1 more for each friend within 3 hexes, once a round |
| The finisher | It flies, so nothing touches it |
| A nimble prairie dog | Gets into a burrow outside the lane, once a round |

## Measured

300 stampedes for each line, with five beasts at random. A casual player weighs 6 ways to use a tool each time, and a careful one 30. Both see how the round would end, so they know more than a person.

| Player | Wins | Rounds |
|---|---|---|
| Does nothing | 5% | 3.4 |
| Uses tools at random | 0% | 4.0 |
| **Casual** | **59%** | 5.8 |
| Careful | 95% | 6.5 |
| Careful, and always uses a tool | 79% | 7.8 |
| Careful, only with bait, taze or lift | 92%, 55%, 63% | |

- **With 30 beats of work and 60 bravery, doing nothing won every time.** Skipping both tools fixed the ship before the herd could hurt enough. With 40 beats and less bravery it doesn't, and mixing both beats always using a tool, so the gamble is worth thinking about.
- **Four, five or six beasts are about as hard** once the bravery follows: 45%, 49% and 52% with 10 bravery for each.
- **Bait does nearly as much as the three together.** It saves several at once.
- **The finisher and the nimble prairie dog stand out:** 71% and 72% with one of them, and 49 to 56% with any other.

## To decide

- How often it should be won. The 65% of a regular fight is for breaking a herd.
- Whether the finisher should be safe for free, and what the nimble one's dodge should cost.
- Whether bait should be weaker: noticed from closer, or slower.
- What happens when it is lost.
