# The map

The map of the fights. The wild area has one of its own, bigger and moved by hand: see [The wild area](wild-area.md).

Beasts move on their own, by personality, in a clearing. You place them, watch, and step in once a round. **How a beast moves is how you recognize it**, so movement does the job that text did before.

It is not a real-time strategy game. Rounds stay, a round stops once for you and never in a hurry, and the whole map fits on one screen.

## Hexes nobody sees

The rules count in hexes, 11 by 9 of them, and **the screen never shows one.** With a grid it looked like chess. So:

- The ground is a clearing with a soft edge, and patches of light and dark that follow no order.
- Whatever reaches as far as a distance is a **circle**, and circles that touch melt into one. A beast is inside when its feet are. A charge is **a small arrow at the feet of whoever can make it,** one for each way, and its shadow.
- The good places for a beast are one soft shape around whatever makes them good, like a tree.
- A see-through beast shows exactly where yours would stand, so you never have to guess where the hexes are.

`game/src/view/soft.js` draws the circles, and `lanes.js` the charges.

Why hexes underneath:

- Every neighbor is the same distance away.
- There are six clean straight lines, which is exactly what a charging bison needs.
- Distance is simple enough to judge by eye.

## A round

1. **Place** three beasts anywhere free, also right beside a wild one. Every round starts with none of yours on the map, and see-through ones show where you placed them last round. Tap one to put it back.
2. **Wait for the right moment.** The herd grazes while you place, and what it could charge at moves with it. Nothing you have placed stops being allowed, and there is no hurry. When you press go, whoever was walking finishes its step.
3. **Watch** five beats. It was three before, but moving takes time.

While you place a beast, the map shows its good places as dashed shapes, how far it reaches as a border, and the ways a restless bison can charge or a nimble prairie dog can dash. It never predicts what will happen. ([What it shows](rules.md#what-the-map-shows-while-placing))

**If somebody would be hit, the shadow of the beast runs up to them,** raises some dust, waits a moment and fades, every 5 seconds. It is dark for yours and red for a wild one. Nothing runs at whoever is right beside it, because a charge needs a run-up. With the pointer over a place, or while dragging a beast, the shadows are the ones there would be if it stood there, so the danger shows before you let go. With reduced motion the shadow just stands beside whoever would be hit.

Red arrows and shadows show what a wild bison can charge at, and what a nimble prairie dog can dash at, **once you are certain of what it is.** Before that the map says nothing, and a name you gave it doesn't change that, or it would tell you whether you were right. One that is walking shows nothing until it gets there.

## Terrain

- **Boulders:** block the way and hurt whoever crashes into them. Most maps have one, and the open ones have more and no trees.
- **Trees:** block and hurt in the same way. Thrower vultures take off beside trees and boulders, and land there. Dominant bison work themselves up on both.
- **Burrows:** prairie dogs drop into one and come out of another. Standing next to one is dangerous if a territorial prairie dog is around, and standing on one plugs it.
- **Brambles:** three cross the map from any side as the round starts, and hurt whoever they meet, of either side. Trees, boulders and a brace break them, and some take root for the rest of the round. Only the first hard fight has them. ([Rules](rules.md#brambles))
- **Grass and flowers:** only to look at. No beast notices them.

**Every tree, stone and burrow looks different, and it never means anything.** A tree is a cottonwood or a bur oak, in leaf, in autumn, bare, young or bent by the wind. A boulder is one of eight stones, and a burrow one of five. Each map keeps to one or two kinds of tree and one or two of burrow. A fight only has what its preview shows and some flowers around the edge, and both read it from `game/src/view/lands.js`: the vultures' trees are always bare. They change with every fight and every visit to the wild area, and stay the same until it ends. What falls off them, and what a vulture takes from them, has their colors.

**A few of the empty places have grass or flowers:** between 1 in 20 and 1 in 10, so a bigger map has more. The wild area and the training have both, a fight has the grass its preview shows, or none, and flowers around its edge, and each map keeps to one or two of each. Any empty place can have them. How much they keep together is chance too, so some maps have clumps and others have them all over. The demos have none, because they show only what a beast does.

## Charging

- A charge runs in a straight line until something stops it.
- It needs a run-up, so standing next to a charging beast is safe from its charge.
- If the target slips aside, **the charge keeps going.** With a boulder or tree behind the target, it crashes. With one of its own behind the target, it hits that one.
- A beast that is hit gets pushed back, and it hurts more if something solid is behind it.

So baiting is not a special rule. You put a beast that evades in front of the boulder. The cheeky prairie dog does it by itself.

## How each beast moves

| Beast | On the map |
|---|---|
| Restless bison | Always running, in long straight lines. Charges, then needs a run before charging again |
| Wary bison | Stays near the closest of its own and bellows. Runs back once an attack in a line breaks its brace |
| Dominant bison | Goes for the closer of the two: an enemy to strike, or a tree or the boulder to work itself up on. Worked up twice, it walks up to the closest enemy and strikes. Enraged, it also charges along any clear line |
| Finisher vulture | Circles, lower the weaker you are. Dives on any beat if that breaks you, and on the last one in any case. Then it gets away from you |
| Scavenger vulture | Hovers low, about 4 hexes from every foe. Darts in when one is hurt, and back |
| Thrower vulture | On the ground beside a tree or the boulder. Up on one beat, throws on the next, and down beside one again |
| Nimble prairie dog | Dashes in a short straight line and bites. Once a round, comes up from a burrow beside the closest one, or drops into one when charged |
| Territorial prairie dog | Stays on a burrow. Comes out of whichever one somebody gets close to |
| Cheeky prairie dog | Runs up to a beast that attacks, with something hard behind itself if it can, and provokes it into charging, twice a round. Gets to where somebody can hear it on foot or by burrow, and runs off when it is done |
