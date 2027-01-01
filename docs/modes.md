# Game modes

Other things to do with the beasts you have caught, besides breaking a herd. Agreed with the designer on 2026-12-29. **The training and [the bison run](#the-race) are built, and [the dummy](#the-dummy) has a first version to play.**

| Order | Mode | In one line |
|---|---|---|
| **Built** | [The training](#the-training) | Seven rounds with a dummy, to see how combat works. It opens the fights |
| **1. First version** | [The dummy](#the-dummy) | Against a rival ship: the most damage to a dummy in the center of the map, in six rounds |
| **2** | [The race](#the-race) | A beast runs, and you clear the way for it |
| Later | [High score](#high-score) | The highest bravery you can reach, with no maximum |
| Later | [The hidden beast](#the-hidden-beast) | Something that only flees, and that the wild area doesn't have |

**Decided** is what the designer said. **Proposed** is an idea nobody has confirmed, so ask before building it.

## The training

It shows how combat works, with a dummy that never breaks. It isn't the game with the dummy, which comes after it. It is in the game since 2026-12-29, on the branch `action-rules`.

**Decided**

- **It opens with the third kind caught, and it has to be played once: finishing it opens the fights.** On the map it is the first stop after the wild area.
- **Three animals, seven rounds.** One different animal in each of the first three, two at a time in rounds 4, 5 and 6, and all of them in the last. So nothing already shown is repeated, and there is some interaction.
- **The dummy can't be broken,** and what it has taken adds up from round to round.
- **It has its turn like everybody else,** and spends it stretching, signaling or spinning. That is what explains the order. Tazed, it only sparks and spins, so it can be seen that nothing is played.
- **The order of the turns is shown after placing.** Slowly in round 1, with the beats, in round 4, the first one with two animals, and in round 7, with three. In the others it is short.
- **The order is a strip with one turn in the middle,** everybody in it and the next turn looking in from the edge. It moves five times a round. All five turns at once took a quarter of a phone, with 25 portraits.
- **When the game stops, the strip can be swiped,** before the third turn and in "Round over". A tapped symbol is done again, together with whoever it needed or whatever it caused. It never moves by hand while there is something to watch.
- **In the first three rounds everything is about one animal:** it is lit, and the cards of the wild area light up as it does each thing. A round where it does no damage is fine.
- **With an animal that dodges or braces there is also a wild prairie dog,** that only attacks and charges. Without it there would be nothing to dodge or brace against.
- **From round 4, what an animal did because of another one is shown with both cards together.**
- **The ship's tools are learned in rounds 4, 5 and 6, before the third beat:** taze the dummy, move an obstacle, or investigate it. Investigating it has a surprise inside.
- **The finisher hits for the damage so far.** 3, and one more for each 10 the dummy has taken, up to 10. It strikes once a round, on the third beat.
- **Before it strikes, time almost stops and the sum is seen:** a dial on the dummy counts what it has taken, and each notch it passes flies to the finisher's number, which grows by one.
- **After landing its dive, the finisher cowers away** from the others instead of staying where it fell.
- **Your bravery has a bar. It starts at 1, only grows, and at the end counts three times** on top of the damage. It is there so the scavenger's snatch and the wary one's rally are understood.
- **Nobody has to rest,** and breaks aren't shown either. Both are learned in the real fights, because they are close to being staggered and being tired. The designer will check it with testers.
- **"Round over" is slower here,** and the end shows the damage, the bravery and the total.
- **Every run is kept,** and so will every game with the dummy. The best five are shown. The high scores show the number and the three animals that did it, where an arcade game has three letters.

**Also in the game, and not confirmed yet**

- **What the wild prairie dog does to yours is only seen.** It takes no bravery from you.
- **The fights ask for six kinds caught besides the training,** because a squad is six. Whoever already had six has to do the training once. Free roam skips it.
- **With more than three kinds caught you choose who goes.** The three of the last time are chosen already.

**Proposed**

- **Only what is snatched or rallied could count three times,** and not the 1 that every hit wins. See the measurements.

**Measured on its map,** 9 by 7, with every place to put the animal alone. Without the wild prairie dog no brace and no dodge is ever seen. With it, the wary one shows its brace in every place and loses it in 97% of them, the cheeky one always steps aside, and the nimble one vanishes in 84%.

**Measured with whole trainings,** the 84 trios, with a player who weighs six places each round. The damage ends near 80 and the bravery near 50, from about 20 to 110. The average total with each animal in the trio:

| What counts three times | Best | | | | | | | | Worst |
|---|---|---|---|---|---|---|---|---|---|
| **All the bravery** | Territorial 289 | Nimble 280 | Dominant 243 | Scavenger 239 | Restless 224 | Thrower 205 | Cheeky 204 | Finisher 196 | Wary 190 |
| **Only snatched or rallied** | Scavenger 150 | Dominant 123 | Territorial 122 | Nimble 120 | Restless 115 | Thrower 103 | Wary 101 | Finisher 99 | Cheeky 94 |

- With all of it, bravery is about two thirds of the total, and who wins the most is whoever bites twice, because every hit wins 1.
- **The wary one's rally is hardly seen.** Alone it has nobody to call, so in its own round it wins 0. With two it wins about 3 in a round and with three about 5, because the wild prairie dog breaks its brace and it goes quiet.

**To decide**

- **How the wary one shows its rally in its own round,** with nobody to call.
- Whether all the bravery counts three times, or only what is snatched or rallied.

## The dummy

The step between the training and the fights. A rival ship is there too, and whoever takes the most from the dummy wins. **It can be played** since 2026-12-31, and is online since 2027-01-01. The designer likes how it plays.

**Decided**

- **A dummy of its own, a machine on three legs,** not the one of the training. **It takes up three places in a triangle,** one foot on each, and is as close as the closest of them.
- It begins in the center. **Everything else is somewhere else in each match,** with room between the burrows and between what stands.
- **The map is seen before choosing the six,** and the animals show what they do, as before a fight.
- **Two teams of six animals, three on the map at a time. Nobody attacks the other team, only the dummy.**
- **Placing is seen by both, and takes turns.**
- **All the animals are known.** Here it is about outsmarting the other ship, not about finding anything out.
- **Six rounds.** Before beat 3 both ships choose at the same time, and every tool is there in every round:
  - **Taze** the dummy, so it shoots at the other team. If both do it, it shoots both ways.
  - **Food** for your team. Each animal keeps it, and it adds up: double with one, three times with two, until that animal is hit.
  - **Lift** a tree or a rock.
- **On beat 3 the dummy shoots at both teams:** it looks for a shot that reaches both, and then for the one that hits the most. Each one that is hit costs its team 5% of its damage by then.
- **The shot has a shape, another one in each round,** and while placing it is a sign over its head: a line two columns wide, a star with three points, a fan, or half of everything around it. **Where it goes is only shown when the ship's turn comes.**
- **A tree or a rock that is hit stops the shot and is thrown away,** 2 to 4 places, and nobody knows where. It lands where there is room, so they don't end up together.
- **The dummy jumps once a round, at the end of beat 5,** so what is seen while placing stays true for the whole round.
- **The last round begins with a feast:** everybody that has been placed eats twice, before anybody moves. So whoever is hit by the shot has already had beats 0 to 2 to use it. The food of the ship is the same as always.
- **The scavenger only joins the hits of its own team, and the finisher only adds up what its own team has done.**
- **Bravery is a bank.** Each one is a point, whoever wins it. Food doesn't make it more, and no shot takes it away, so a team can plan around it.
- **The cheeky one mocks the rival's animals,** since it doesn't bite any more. Provoked, they hit the dummy and that is points for them: it is what it costs to place it badly.

**How the first version does the rest,** not confirmed

- It opens with six kinds caught and the training finished once. It is never marked as won.
- Who places first changes every round. Each animal can play two rounds in a row, and then rests one.
- In the training each bravery is still three points.
- The dummy aims before what is lifted lands. If both ships lift the same thing, it stays where it was.
- Animals in the air are hit too, and nothing dodges or braces against the shot.
- It jumps 3 to 5 places, and whoever is there gets out of its way. After round six it doesn't.
- When two shots are as good, it goes more against one team in one round and against the other in the next. Who is ahead doesn't matter.
- What the rival could do isn't shown. With the taze in hand the shot turns to where it would go, and with food the score goes up by what that is worth if nobody else changes the shot.
- The rival weighs four places for each animal. That number is how hard it is.
- No high score is kept.

**Why it works there.** The wild area teaches who each beast is, and a fight asks where to put it. The dummy asks only that, with no herd to read at the same time.

**Measured** with `node game/tools/match.js`, where both ships weigh 4 places for each animal, like the rival. 64 matches as it was, 48 with only the feast, and 96 as it is now. A guess is a round where no single choice is safe.

| | Before | With the feast | And bravery once, as it is now |
|---|---|---|---|
| What a team ends with | 118 of damage and 55 of bravery | 134 and 54 | 141 and 49 |
| How far apart they end | 56 points | 62 | 48 |
| Hit in a round | 1.4 of 3, which costs 3.8 | 1.3, 3.9 | 1.4, 4.0 |
| Taze, food, lift | 31, 52, 17 | 32, 50, 19 | 31, 50, 18 |
| Rounds with a guess | 26% | 27% | 26%. By round: 5, 27, 16, 32, 29, 48 |
| The first to place wins | 58% | 63% | 56% |
| Ahead at half time wins | 77% | 71% | 79% |
| Always the same tool wins | Taze 32%, food 44%, lift 20% | 40, 40, 24 | 40, 34, 17 |
| What the nimble one makes in a round | 20.7 points | 21.2 | 15.2 |
| The only team with it wins | Nimble 76%, scavenger 56, cheeky 53, territorial 50, finisher 50, dominant 43, thrower 42, wary 38, restless 38 | Nimble 85%, scavenger 56, territorial 50, finisher 50, thrower 47, wary 46, cheeky 43, dominant 41, restless 22 | Nimble 80%, dominant 64, scavenger 61, finisher 45, cheeky 45, wary 40, territorial 39, restless 35, thrower 32 |

- **Feeding every time isn't the safe choice any more:** 34%, from 44%, because the last round doesn't pay for it twice.
- **The nimble prairie dog makes a quarter less, and its team still wins as much.** What it wins bravery with is how often it bites.
- Left alone, the shot hits both teams in 96% of the rounds. A tree or a rock ends 3.6 places from the closest one.
- **Placing well is what wins:** before this, weighing 2 places against 8 won 16%, and 4 against 8, 21%.
- Each number for a beast is off by about 10 points, and the guesses by about 3 to 6.

**What was tried before, in simulation**

- **As first agreed there was hardly anything to guess,** 10% of the rounds, because lifting never beat tazing. Jumping is what helped the most on its own. Everything together, with two jumps, 31%.
- **If one hit takes all the food of the team, nobody feeds.** Somebody is hit in almost every round.
- **A lift that fails isn't a catastrophe.** It costs about 5 points, of more than 200.
- **Teams of three end farther apart,** 67 points instead of 46, and nobody rests, so there is less to choose.
- **With 10% for each hit** it is about the same.
- **Left aside:** a stopped shot that goes back to the ship that tazed, and only the bravery of a bellow counting.

**To decide, after playing it**

- **What to do about the nimble prairie dog,** and about the restless bison and the thrower, which are hardly worth bringing.
- Whether one jump is enough, or the first rounds have too little to guess.
- Whether tazing costs the ship that does it anything. Now it doesn't.
- Whether your own best is kept, with the animals that did it. It was decided when there was no rival.
- **What the cheeky one does in the training.** It doesn't bite any more, and what hurt the dummy were its bites: alone, it takes something from it in 1 of 59 places, from 44.

## The race

**The bison run is built.** It opens on the map with the three kinds of bison caught, and runs on a page of its own, `game/race.html`. The map never says it is won, because there are always other medals to go for: its card only says "Play".

**Decided**

- **You never move the animal.** You clear the way for it, and it does what it always does. Dragging it was the first idea, and it was giving it an order.
- It is the second candidate, after the dummy.
- **The first version only has bison.** Each species runs in its own way, so with all three at once it would be three games to get right.
- **The bison runs straight on.** What you handle is what is on the ground. A first mockup steered it with a lure, and that made the run about the animal.
- **Things are moved, not removed.** A beam drags them: small stones and piles of them fast, logs and rocks slowly. What you take out of your way can go into the rival's.
- **The course is stone, which is bad for hooves.** Holding a finger on your half grows patches of grass on your line as the ground goes by. A bison runs faster on grass, and much faster when it is far behind. A bar under your ship says how much you can still grow. The grass wilts once the bison has stepped on it.
- **Tapping the rival's half twice throws a bramble** onto its line. It rolls to that bison and dazes it. The next one hangs under the ship when it is ready. One that comes from the front can be dragged off your line, and has a red mark. One from behind can't be stopped, and has a dark one.
- **Three laps of a loop,** with a ring at the top that shows where each bison is and its lap.
- **Against another ship,** on the same ground, with the same beam, grass and brambles. Three levels: easy, normal, hard.
- **You pick your bison,** and each one keeps a bronze, silver or gold medal for each level it has won.
- **Each bison has an edge that nothing on the screen explains:** the dominant one gets up sooner, the wary one rallies itself on grass, and the restless one kicks a bramble back once. The numbers are in [the rules](rules.md#the-bison-run).
- **Time runs all along.**
- **Running into something** dazes the bison, 0.9 seconds for a small one and 2 for a big one, and then it goes over it. The thing stays for the next lap.
- **Every run is new:** where things are, what they look like, and the grass, flowers, brambles, burrows and water around them.

**How the other species could run.** Only ideas, from before the bison changed:

| Species | What it does | What you take care of |
|---|---|---|
| **Prairie dog** | Goes underground, and comes up at the next burrow | That the burrow is there in time. The designer's idea is to dig it by drawing circles on the ground |
| **Vulture** | Follows a piece of meat | That it stays close without catching it, because then it stops to eat |

**Proposed**

- **The other species also get an edge each,** once they can run. A cheeky prairie dog could provoke the others off their way.

**To decide**

- What winning it gives, besides the medals.
- Whether the rival's bison should have an edge of its own, for the player to work out.

## High score

**Decided**

- The highest bravery after a set number of rounds, **with no maximum,** as in an arcade game. What counts is the number you reach.

**Why only yours counts.** Measured against the herd's, it is almost the same game as breaking it: the best beasts are the same, and the wary one is still the worst. With only yours, the wary one goes from last to third, and the restless one falls from the top to seventh.

**The problem to solve first: today the number goes down.** After eight rounds without a maximum or breaks, compared with where it started:

| The player | On average | The best game |
|---|---|---|
| Places anything anywhere | −127 | −22 |
| Weighs 6 options each round | −37 | +26 |
| Weighs 20 | +3 | +51 |

Playing well makes a big difference, which is what a high score needs. But a score has to climb, and here even a careful player only stays where they were.

**To decide**

- What makes it climb: hits that win more, a herd that hits less, or something else that can be seen happening.
- What happens if you are broken: the game ends there, or you go on with less.
- **What breaking the herd gives.** Some beasts are about that, and here it would be worth nothing.
- Tools that help yours instead of harming the herd, such as lending one a brace or a dodge. Those are the [boosts](combat.md#boosts) that were left for later.
- How many rounds, and whether it replaces the plains' [survive eight rounds](areas/plains.md). They ask for almost the same thing.

## The hidden beast

**Decided**

- You have to find out which one it is, and break it before the rounds run out. Obstacles matter more than in any other mode.
- **It isn't in the wild area.** It is another species, or a behavior that can't be caught there. It should feel like the hidden grottoes of Pokémon Black and White 2: a place you come across, with something that isn't anywhere else.

**Why it needs something new.** The nimble prairie dog is the closest there is, but it comes to bite, so in simulation even random places hurt it in 77% of rounds. This one has to flee and nothing else.

**What the rules already give it.** A prairie dog that is charged always goes to the farthest free burrow. Whatever stands on a burrow plugs it, and so does a tree the ship leaves there. There are five, and three beasts and a tree plug four. So the player can choose where it comes out, and have somebody waiting who strikes in place, because that can't be dodged.

**The pale prairie dog, its first sign.** The designer likes it and wants it saved to connect it with other modes. In the training, investigating the dummy makes it jump out from inside, and it only flees until it is gone down a burrow.

- **How it looks:** a coat the wild area doesn't have, almost white with a cold violet shade. In `game/src/cues/yard.js`, `#efe9ff` for the coat, `#ffffff` for the belly and `#b9a9e8` for the dark parts.
- **What it has done so far:** hide inside something of the ship, run, and leave through a burrow. It never attacks and it can't be caught there.
- **Where it could be seen next, only ideas:** a head that looks out of a burrow in the wild area and is gone, something pale that crosses the course in [the race](#the-race), or its shape among the [high scores](#high-score). Each glimpse says it exists, and none says how to reach it.

**To decide**

- Whether the pale prairie dog is the hidden beast itself, or only leads to it.
- Another species, or a hidden behavior of one we have.
- How the place is found, and whether it goes away.
- Whether breaking it catches it.
- How it fits with the [deer and hare woods](win-conditions.md#areas), whose condition is to break it once before it flees, with decoys.

## Which beast is good at what

Who helps the most in each mode, from best to worst. It is why these are different games and not the same one with another number on top.

| | Best | | | | | | | | Worst |
|---|---|---|---|---|---|---|---|---|---|
| **Break the herd** | Cheeky | Restless | Scavenger | Finisher | Thrower | Nimble | Territorial | Dominant | Wary |
| **The dummy** | Dominant | Restless | Nimble | Scavenger | Thrower | Territorial | Finisher | Cheeky | Wary |
| **High score** | Cheeky | Scavenger | Wary | Finisher | Thrower | Nimble | Restless | Territorial | Dominant |

**A rough measure, to choose a direction and not to balance anything.** Three beasts chosen at random each round, in the best of six places, without tools. The dummy was alone, and in the other two there was one bison of each kind. About 2,000 rounds for each mode, before the herd began to hit 1 harder. Neighbors in a row can be tied. The table of the high score was measured after that change, with squads of six.
