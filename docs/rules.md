# Rules

Exactly what `game/src/rules/` does today. If this and the code disagree, the code wins and this needs fixing.

## Setup

| | |
|---|---|
| Map | 11 by 9 hexes, one boulder, five trees, five burrows. The screen never shows the hexes: see [The map](map.md#hexes-nobody-sees) |
| Beats per round | 5 |
| Sides | Three against three. You bring six beasts |
| Your bravery | Starts at 20, maximum 25, back to 15 after a break |
| The herd's bravery | Starts at 24, maximum 28, back to 21 after a break |
| You win | Break the herd three times |
| You lose | Broken three times, or 30 rounds pass. A fight of the campaign can have its own number of rounds |
| After a break | The side can't be hurt until its bravery is back |
| Resting | After two rounds in a row on the map, a beast rests for one |
| Placement | Every round starts with none of your beasts on the map. Any free hex, also right beside a wild beast |
| The herd while you place | It wanders: one step at a time, never more than 2 hexes from where it was, onto a burrow, or next to a beast you have placed. It stops when you press go |
| What lasts between rounds | Bravery, how worked up each beast is, and whether a dominant one is enraged, also while it rests |

## You, in person

You are an alien studying Earth's animals, and you know nothing about them. **The round stops before beat 3, once a round,** and it is your turn. Everybody stays where they are, dazed or shaken as they were.

- **Naming is free,** at that moment or while placing. You say what you take a wild beast for, and **your beasts believe you, right or wrong.** The wild ones have no names for yours, so they are never told anything.
- **One tool a round,** or none.

| Tool | On | Does |
|---|---|---|
| **Investigate** | A wild beast, and what you say it is | Says for certain what it is. If you were right, you win 3 bravery. If you weren't, you lose nothing. As many times in a fight as you want |
| **Investigate, once you are certain of it** | The same one | Shows [how it differs](#how-the-herd-differs-in-each-fight), and that goes for all of its kind. Nothing to guess, and no bravery to win |
| **Taze** | A wild beast | It is out for the rest of the round, and can't dodge or brace. If it was in the air, it falls. From then on it moves and charges **one hex less**, and never less than one. Once a fight |
| **Pull** | One of yours, and then where to | Goes one or two hexes straight back or forward, along its row. On the ground it can't go through anything, and it never stops where another beast is. From then on it moves and charges **one hex more**. Once a fight |
| **Lift** | A tree or the boulder, and then where to | Goes to any free hex up to 3 away, and stays there for the rest of the fight. Whatever used it, for good or bad, uses it there. Once a fight |

**In a round where you use no tool, you cheer your beasts on, and they win 1 bravery** (`cheer`). When nothing is left to use, the round doesn't even stop for it. That takes the three tools used, and nothing left to find out about the herd. The training has no cheer.

What a name changes:

| Whoever you take for | Your beasts |
|---|---|
| Nobody yet | Go for the closest |
| One that braces | The thrower goes for it first, and so does the restless one if it is in a clear line. The dominant, nimble and territorial ones leave it for last, unless they come from below. The finisher counts on the brace to know whether its dive is enough |
| One that never attacks | The nimble one comes up beside it before anybody else |

A brace you have already seen breaking, or wearing out, counts for nothing. **A named beast also wears its turn,** which comes from the name and not from what it is. If it acts out of turn, the name is wrong.

## When a side breaks

**The herd never hits harder than yours.** The same animal takes the same on both sides, give or take the 1 it can differ by, see below. When a herd breaks you, you learn something, so losing a break helps you read them. Every hit of the herd used to take 3 more, never said, and everybody in it that attacks 1 more on top. Players found it unfair that the same animal hurt more for no reason.

**A side that breaks is protected.** Its bravery drops to 0, and **nothing hurts it until it has back what it restarts with** (15 for you, 21 for the herd, unless the fight has its own): half at the end of each of the two beats after the one it broke in, and sooner if a rally, a snatch or a bite gives it more. It acts as usual, and can be dazed, taunted and pushed. Hitting it wins the attacker the same bravery as always, and the scavenger what it would have taken. A finisher waits instead of diving on it, unless it is the last beat. **Everybody on that side has a shell with a layer for each beat that is left,** and one bursts at the end of each. A tab under the bar has as many dots. It was three beats and a third at a time, and players found it too long. Two took the first fight from 88% to 93%, before it was on even ground, and hardly moved the rest.

**A fight of the road can have its own ground, number of breaks and bravery** (`breaks`, `start` and `reset`, in `game/src/rules/areas.js`):

| Fight | Rocks | Trees | Burrows | Breaks, yours and the herd's | The herd's bravery, at first and after a break |
|---|---|---|---|---|---|
| **The meadow,** the first one, on even ground | 1 | 5 | 5 | 3 and 3 | 20 and 15, like yours |
| **Dog town,** the second one | 0 | 6 | 3, one in from three of the corners | 3 and 3 | 27 and 24 |
| **Bare trees** | 1 | 9 | 5 | 3 and 3 | 24 and 21 |
| **The briar** | 1 | 5 | 4 | 3 and 3 | 24 and 21 |
| **The crossing** | 1 | 5 | 5 | 3 and 3 | 27 and 24 |
| **The rocks** | 6 | 0 | 5 | 3 and 2 | 24 and 21 |
| **The hills** | 4 | 0 | 5 | 3 and 3 | 27 and 24 |
| **The anomaly** | 1 | 5 | 5 | 3 and 3 | 24 and 21 |

### Brambles

Hazards have rules of their own, in `game/src/rules/hazards.js`. The briar has **three brambles,** that cross the map once, as the round starts. A random battle can have one.

- **While you place** each one waits outside the map, right where it will come in, with a small arrow that says which way it will go. They hurt nobody.
- **When you press go,** before anybody acts, all of them cross the map in a straight line, from one edge to another, through at least 5 places. They come from any side, in any of the six directions, never two on the same line or from the same place. Then they are gone, and the next round has others.
- **Whoever is in the way loses 3 bravery,** on either side, and it rolls on. Nothing makes it more or less, and nobody wins any. It can break a side, and a scavenger can snatch from who it hurt.

| It meets | What happens |
|---|---|
| A nimble prairie dog | Leaps over it, every time, without spending its burrow |
| A brace | It holds, and the bramble falls apart. It counts as one of the two things it can stop in a round |
| A tree or a boulder | The bramble falls apart |
| Whoever is in the air, and the scavenger, that jumps it | Nothing |
| A side that is protected | Nothing, and it rolls on |

- **Three in ten take root,** anywhere on their way, never on a burrow or under somebody. The arrow doesn't say so. They stay until the round ends and hurt whoever steps on them or is pushed there, in the same way.

The numbers are `thorns` and `roots` in `tuning.js`, and `brambles` in `areas.js` says how many a ground has.

### Random battles

**Four beasts, and now and then something else.** `random` in `tuning.js` has the numbers, and `anyBattle()` in `rules/herds.js` draws them. Nothing says beforehand which one it will be.

- **The herd** is four bison half of the time, and four of any species the other half. Never all of one kind, and always with somebody that attacks.
- **One in four has a single bramble,** another one in every round, like those of the briar.
- **Another one in four has a single stampede,** once, in round 2, 3 or 4. Never both.

**The stampede.** A herd that is nobody's runs across the map as the round starts, before anybody acts. While you place, it waits at the edge and its lane shows on the ground: straight, three columns wide, at any angle, always through the center. It only shows in that round.

| It meets | What happens |
|---|---|
| Anybody on the ground, on either side | Loses 6 bravery, 2 more if it is fragile, and is thrown out of the lane. The same as in [the stampede](stampede.md) |
| A brace | It breaks, for 2 more |
| A nimble prairie dog | Gets into a burrow out of the lane, if there is one free. It was its dodge for that round |
| A tree or a boulder | Stops that column, and whoever is behind it in the same column is safe. It isn't broken |
| Whoever is in the air | Nothing |
| A side that is protected | Nothing |

Nobody wins bravery for it. It can break a side, or both at once, and a scavenger can snatch from who it hurt.

**Only regular fights can be chosen for now.** The other two are built and tested, and come back once a regular one is right (`OFFERED`, in the same file).

| Fight | The herd's hits | And also |
|---|---|---|
| **Regular** | 1 more than yours, and 1 more after each break | |
| **Medium** | The same | After the second break, **a fourth beast joins** at the start of the next round, from the herd's side of the map. Nobody has seen it before, and it can be any of the area's |
| **Boss** | The same | **All of them learn something,** whatever they are, from the next round on. After the first break, whoever has a clear line on beat 1 charges. After the second, all of them brace, like the wary one |

- **Being broken says for certain what one of them is:** the one that did it, or if you already knew, or it was your own crash, another you weren't sure of. It works like investigating, without the bravery. The break that ends the fight teaches nothing.
- **Each break teaches one thing.** If you already knew what the one that did it is, you learn how it differs. If you knew that too, you learn about another one, and what somebody is comes before how it differs.
- Your beasts know what all of them have learned. They leave a boss that braces for last, like a wary one, and once you are certain of one, the map shows its charges whatever it is.

## Order within a beat

**Two beasts are never in the same place, not even with one of them in the air.** A bird over a burrow plugs it, and nobody stops, digs up or gets pulled to where somebody is. The only thing that goes on under a bird is a charge, because nothing on the ground reaches it. If somebody ends up right below it, it flaps to the closest free place, and that doesn't use up its beat.

In each beat every beast does one thing: it moves or it acts, never both. Nobody gives it orders. It follows its own habit, on your side as in the wild.

Restless, dominant, wary, nimble, territorial, cheeky, finisher, scavenger, thrower. On a tie, yours goes first.

The exception is the scavenger's snatch, which happens right after someone else's hit and doesn't use up its beat.

## Actions

**What happens when two beasts meet depends on the actions, never on the species.** A new animal is a new mix of them.

| | Against evasion | Against a brace |
|---|---|---|
| **Attack in a line:** charge, dive, throw | Misses. A dive still takes half | Breaks it, and hits for 2 more |
| **Attack in place:** strike, bite, peck | Always hits | Stopped, twice a round. No damage, and the attacker loses its next beat |
| **Bite out of another burrow** | Always hits | Goes under it. Full damage, and the brace is still up for the next attack |

- **Evasion** works once a round. A cheeky prairie dog's is ready once after each time it mocks somebody, and until then a charge hits it. A nimble prairie dog escapes to the farthest free burrow, unless it has already come up to bite this round. Any other animal steps to a neighboring hex. If there is nowhere to go, the hit lands.
- **A brace** stops two attacks in place in a round, and then it is worn out. Two bites in a row are one of them, because it stops them at the first. An attack in a line breaks it before that. Only that scares a wary bison: one with its brace worn out goes on as before. It is back the next round.
- **A dive that is dodged still lands for half,** of everything it would have taken and of the bravery it would have won, both rounded up. It breaks no brace.
- **Whoever is dazed can't dodge or brace,** on either side, until it has lost its beat. A tazed one can't for the rest of the round. Its brace is only down, not broken, so it isn't scared, and an attack in a line takes nothing extra. Whatever it hadn't used is back once it gets over it. Your beasts can see who is dazed, and don't count on its brace.

## Damage

What each animal does by default. Each has a line of its own in `game/src/rules/stats.js`, so one can change without the others.

| Attack | Base |
|---|---|
| Restless charge | 4 |
| Dominant strike | 3, plus 2 for each time it worked itself up. It goes hunting at two, so up to 7 |
| Finisher dive | 3, and 1 more for each 4 bravery the other side is missing, up to 8 |
| Thrower's stone or branch | 4 |
| Nimble prairie dog's bites | 1 each, and it always bites twice |
| Territorial prairie dog's bites | 1 each, twice. Both take 1 more for each time it worked itself up, up to 3 |
| Scavenger snatch | 3 the first time in a round, then 2, and then 1 every time |
| Restless hit back | 1, and nothing adds to it |

Changes to that:

- Wild beasts hit for 1 more, and 1 more after each time you break the herd.
- The nimble and the cheeky prairie dogs take 2 more. The territorial one doesn't.

What each kind of the herd does more or less in this fight is added too, see below.

**Two bites are two hits.** Whatever makes a hit harder is added to both, and a scavenger snatches after each one. A brace stops them at the first, and a restless bison hits back after the second.

**What a hit wins depends on who lands it.** The restless and dominant bison and the thrower vulture win nothing. The finisher's dive wins 1 to 4, more the harder it hits: 1, 2, 2, 3, 3, 4 for a dive of 3 to 8. A scavenger's side gets what its first 3 snatches of a round take. Everybody else wins 1 for each hit that lands, so two bites give 2, and so does a charge the finisher was provoked into. Hitting back gives nothing.

## How the herd differs in each fight

**Each kind in the herd takes 1 less, the same or 1 more than by default.** The wary bison gives that much less or more. In the first fight nobody differs, and your own beasts never do. `game/src/rules/shifts.js`

- It counts for everything its kind takes with an attack, never for less than 1 in total. Hitting back stays at 1. For the wary bison it is what each bellow gives for those who hear it, however many they are. The 1 it gives for itself never changes, and with nobody to hear it there is nothing to add to.
- First each kind gets 1 more, 1 less or nothing, at random, and all of them add up to 0. With two kinds in the herd it is one of three ways, and with three, one of seven. So in one of every seven fights with three kinds nobody differs, in one of every three with two, and never in one with a single kind.
- **Nobody says so.** You can investigate one you are certain of, which just shows it, be broken, or work it out from the numbers. Until you are certain of what an animal is, nothing even says there is something else to find out.
- An animal with no values of its own has nothing to find out. The cheeky prairie dog, which never attacks, is the only one.

**The numbers aren't decided:** how much they can differ (`vary`), and the total (`total` in `shifts.js`), which can depend on the number of animals and the goal. It doesn't have to make every fight fair: only the campaign has to be.

## Charging

- Straight line, 2 to 5 hexes, with a clear path. **It needs a run-up, so it can't charge a neighbor.**
- **Slip:** the target moves aside and the charge keeps going for at least 2 more hexes.
- **Clash:** if one of its own is behind the target that slipped, that one takes the whole hit: damage, push and broken brace. Nobody wins bravery for it. A charge that starts toward its own side just stops.
- **Crash:** hitting the boulder or a tree costs 3 bravery and the next beat.
- **Push:** a beast that is hit moves back one hex. If something solid is behind it, it stays and takes 2 more.

## Habits

- **Restless bison.** Charges the nearest target in a clear line. After a charge it must run before the next one. It runs up to 4 hexes in a straight line and prefers to end lined up with a target. **Once a round, it hits back at whoever hurts it from beside it,** right then and without using up its beat. Not at something thrown or snatched, and not while it is dazed.
- **Wary bison.** Never attacks. It stays within 3 hexes of the closest of its own, gets its brace ready on beat 1, and then **bellows twice at most, with a beat of rest after each:** on beats 2 and 4, or 3 and 5 if it had to walk first. Its brace is up from the start, whoever sees it or not. **A bellow gives its side 2 bravery for each of its own within those 3 hexes, and 1 more for itself, and nothing else.** It has a brace that stops two attacks in place. Once an attack in a line breaks it, it runs back to the closest of its own and stays quiet for the rest of the round.
- **Dominant bison.** **Goes for whatever is closer: an enemy, or a tree or the boulder. On a tie, the enemy.** Beside something solid it works itself up, one time each beat, and nowhere else. Whoever stands next to it gets struck, worked up or not. After working itself up twice there is nothing left to gain there, so it goes after the closest enemy, wherever they are, and strikes the first one within reach. The strike spends what it had built up. **If a whole round goes by and none of its attacks landed, it ends the round enraged: in the next round it plays, it also charges,** like the restless one. Whenever somebody is in a clear line it charges before anything else, but never twice in a row: in between it does what it always does. Landing any attack calms it, at the end of that round. One of yours stays enraged while it rests. A tazed one that hadn't landed anything is still enraged, so tazing it only puts the charges off. **It is never dazed:** a brace that stops its strike, or a crash, only costs it one of its work-ups.
- **Finisher vulture.** Circles. It dives as soon as that would break the other side, on any beat, even the first. If the last beat comes and it never could, it dives anyway. It takes 3, and 1 more for each 4 bravery the other side is missing, up to 8. A dive that lands wins 1 to 4 bravery in step with that. After a dive it is on the ground, within reach, and in the beats that are left it cowers away from everybody, up to 2 hexes in each. One that was dodged takes and wins half, and stays where it fell. Against a beast without a brace, yours breaks the herd at **8 bravery or less**. A wild one breaks you at 9, and at one more after each break.
- **Scavenger vulture.** Walks, so it can be hit. It gets over whatever is in its way with a few beats of its wings, and passes over everything. **Whenever a beast on the other side is hurt within 4 hexes of it, it darts in and snatches bravery for its own side**, then goes back to where it was: 3 the first time in a round, then 2, and 1 from then on. One stopped by a brace doesn't count. A crash counts too. In its own beat it moves up to 3 hexes to stay about 4 away from every foe. **Only its first 3 snatches of a round win its side bravery.** The later ones only take it.
- **Nimble prairie dog.** **Dashes up to 3 hexes in a clear straight line and bites twice, in the same beat.** That is half of what a bison charges. Without a line it runs 2 hexes closer, and prefers to end lined up. That bite is still an attack in place, so a brace stops it. **Once a round it uses a burrow, for one of two things.** If it is charged first, it drops into one and gets away. If not, from beat 2 on it comes up beside the closest one and bites, and no brace stops that. It needs a free burrow next to them, and prefers one you call wary.
- **Territorial prairie dog.** Goes to the nearest burrow, and treats all of them as its own. **When a foe stands next to one, it comes out of that burrow and bites twice, in the same beat.** When nobody does, it works itself up, and its next two bites spend that. It doesn't evade, and it is the only prairie dog that takes no extra damage. Something standing on a burrow plugs it, and a charge pushes it out of its own.
- **Cheeky prairie dog.** Never attacks. **Twice a round it provokes somebody into charging it, and steps aside.** It runs up to 2 hexes to where one of them can hear it, in a straight line, and taunts in the same beat. Of the places it can get to, it takes one where **stepping aside sends that charge into one of the herd, a tree or the boulder**, and prefers one of the herd. Without any, it taunts all the same. Then it waits for the charge before it goes for the next one.
  - **Whoever is provoked charges it next, whatever kind of beast it is.** It forgets its habits for that beat. It only stays put without room to run, or if somebody was pushed out of the line in between.
  - Beasts that charge hear it from 3 hexes away, an enraged dominant one too, and any other from 2.
  - **Beasts that never attack can't be provoked:** the wary bison, the scavenger and another cheeky one.
  - **A vulture in the air is taunted down,** from 2 hexes away, in a straight line. It dives at the dog, which steps aside, and skids up to 2 hexes on. **A tree, the boulder or one of its own in the way costs its side 3,** and something solid also dazes it. It stays on the ground, and a finisher has lost its dive. A thrower lets go of what it carried.
  - Nobody falls for it twice in a round, even with two of them around.
  - With nobody to taunt within reach, it goes down a burrow if that takes it to where there is, and otherwise walks there. On the last beat it doesn't taunt, because nobody would answer. Once it has nobody left to mock it runs off.
- **Thrower vulture.** Lives on the ground. Beside a tree or the boulder, it takes off with something heavy. On the next beat it throws it at a foe within 3 hexes, or flies closer if there is none. **It prefers one you call wary,** because a throw breaks its brace (with no extra damage, unlike a charge or a dive), and otherwise the closest. Then it comes down beside a tree or the boulder. In the air it is out of reach, and on the ground it isn't. **Placed beside a tree or the boulder, it throws twice, on beats 2 and 5.** Anywhere else it has to walk first and throws once. It never ends a round in the air.

A taunt at a beast that charges and a throw reach 3 hexes, which covers about 21 hexes around a beast. That is the same amount of ground the territorial prairie dog guards: 20 hexes are next to a burrow.

The bar on top shows everybody in the order they act. Wild ones only have a place on it once you have named them, by that name.

Nobody recovers bravery at the end of a round. It comes from some hits that land, from a wary bison's bellows, and yours also from being right about a wild beast, or from being cheered on in a round where you use no tool.

## Simulated win rates

**These are the game as it is, with the herd differing in each fight.** `TUNE='{"vary":0}'` measures the default values alone. See [what is left to decide](parked.md#balance-that-follows-the-round).

**The hits of the herd that nobody saw were most of the difficulty.** Without them three wild bison are always beaten. So the fights of the road were balanced again, first with bravery and then with one more animal, and random battles went from three bison to four of anything. 2000 fights each without tools and 320 with them, somebody casual:

| Fight | Without tools | With tools | Rounds | Target without tools |
|---|---|---|---|---|
| The meadow | 100% | 100% | 4 | None |
| The colony | 90% | 94% | 5 | 90% |
| The vultures' woods | 87% | 95% | 6 | 85% |
| The briar | 71% | 83% | 5 | 70% |
| The crossing | 70% | 82% | 6 | 65% |
| The rocks | 86% | 87% | 12 | 65% |
| The hills | 75% | 89% | 5 | 65% |

Random battles, 1000 of each type without tools and 200 with them:

| Random battle | Without tools | With tools | Rounds |
|---|---|---|---|
| **Any of them** | **86%** | 91% | 7 |
| Four bison | 94% | 97% | 7 |
| Four of any species | 77% | 85% | 6 |

- **What crosses the map hardly changes who wins,** about 3 points, because it is there to be seen. A stampede runs over 0.6 of the herd each time and over 0.2 of yours. The simulated player looks at six ways to place, so a person may be hit more, or do better.
- With three bison it was 99%, and with five 63%, in 9 rounds.

- **The colony is easy on purpose,** as the first area, while players get to know the game. More bravery hardly changes it, 88% with 28 and 28, and a fourth break takes it to 80%.

- **The colony and the woods have their whole ground back.** For a while one had two burrows and the other seven trees, to make them easier. Those animals live from that, so now it is the herd's bravery, or nothing at all, that decides it.
- **The crossing has a second bison,** that isn't wary. With three animals it was won 96% of the time, and 86% with 10 more bravery.
- **The hills have two nimble prairie dogs more.** Its two cheeky ones never hurt anybody now, and with two dominant bison alone it was always won.
- The rocks weren't touched. They take 12 rounds.

What is left in this section was measured before that, with a herd that hit 4 harder.

| Fight | Without tools | Target | With tools | Target |
|---|---|---|---|---|
| **Regular** | 76% | 65% | 91% | 80% |

**It was 73% and 90% before the brace that wears out, the dive on any beat and the sturdier territorial prairie dog.** On the road, where each herd is always the same, they moved much more. Without tools, 800 fights each, so off by about 3 points:

| Fight | Before | After |
|---|---|---|
| One of each bison | 74% | 79%, and 89% with its new number |
| The prairie dogs' colony | 64% | 44%, and 77% with its new numbers |
| The vultures' woods | 58% | 83%, and 65% with its new numbers |
| Mixed | 42% | 32% |
| Five restless bison | 53% | 67% |
| The rocks | 82% | 87% |
| The briar | 59% | 58% |
| The hills | 67% | 66% |

The colony got harder because five of its six are territorial: it is 58% if they are still fragile. It takes three breaks now instead of four. The woods got easier because of both the dive and the territorial one: 70% with a dive that waits for beat 3, and 73% with a fragile territorial one. They have one more tree now, beside the herd.

**Prairie dogs that bite for real and a finisher whose dive grows brought it to its target.** It was 55% until each bite was a hit of its own and a cheeky one also bit, and 60% until the finisher changed: 62% if its dive only grows, 64% if it only cowers after it. With tools it is still 2 points over, and the herd isn't made stronger for that: with 1 more bravery somebody without tools falls to 58%, and with tools nothing changes.

**The herd hits 1 harder since fights have 30 rounds instead of 8.** With 8 a regular fight was won 62% of the time, and 84% with tools. With 30 it went to 70% and 92%, because most fights that used to run out of rounds were won. Hitting harder brings somebody with tools back to where they were, and leaves somebody who never uses them under the target. This is what was tried then, 400 fights for each herd:

| | Without tools | With tools | More than 8 rounds |
|---|---|---|---|
| 30 rounds and nothing else | 70% | 92% | 11% |
| The herd goes back to 24 bravery instead of 21 | 60% | 89% | 15% |
| And also starts with 27 instead of 24 | 60% | 87% | 19% |
| You go back to 13 instead of 15 | 62% | 91% | 9% |
| **The herd hits 1 harder from the start.** Chosen, and with 800 fights it is 55%, 86% and 9% | 53% | 84% | 8% |
| It gets 2 harder with each break instead of 1 | 48% | 82% | 10% |
| Limits | 60% to 70% | 75% to 85% | 10% |

The three tools coming back three rounds after they are used gave 94% with tools, so they stay at once a fight.

The medium and boss fights are hidden, and balanced again when they come back. The last time they were measured they were won 54% and 38% of the time, and 75% and 65% with tools.

**With tools it is won a little too often, and the size of what they do isn't why.** Measured when a regular fight with tools was at 89%: less bravery for being right, shorter pulls and shorter lifts, all at once, only took 4 points off. What counts is how well a tool is chosen, and the simulated player sees exactly how each use it weighs would end: 71% weighing one, 82% weighing three, 89% weighing six. No person sees that, so this waits for people playing it.

The simulated player names a beast once it has seen it do something only its kind does. A bellow isn't one of those things.

**The first fight is on even ground, and has no target.** Players found it unfair that the herd was stronger than they were, so it has the same bravery as you and doesn't differ from what its kind does by default (`even`, in `areas.js`). A casual player wins it every time, and random choices win 66%, in about 4 rounds.

**The three after it have targets of their own, without tools:** about 90% for the second, 85% for the third, so players get to the first hard one, and 70% for that one.

Why the herd has more bravery, a fourth break and harder hits, and not only one of them:

- **More bravery and a fourth break, without harder hits:** at 40 bravery it is still won about 70% of the time, and one fight in five runs out of rounds.
- **Harder hits and a fourth break, without more bravery:** at 4 more damage it is won about 75% of the time, in 4.4 rounds, so there is less time to learn who is who.
- Together (35 bravery, four breaks, 3 more damage) fights took 5 to 6 rounds and about 6% ran out.
- **From 3 to 4 more damage** when the finisher, the cheeky and the nimble one got better, because together they took a regular fight to 73%. More bravery instead gave the same win rate, but 13 to 15% of fights ran out of rounds.
- **From 4 to 3 for a crash** when any beast that attacks could be provoked, because crashes became much more common.
- **From 2 to 1 for what you recover** when the thrower got better and the hardest herd stopped coming up, because together they took a regular fight to 72%. One more damage from the herd instead took it to 63%, but it left the dominant bison at 49%, since it is the one that gets hit the most.
- **Placing right beside a wild beast is allowed** since the herd moves while you place. It took about 3 points off everything, because the ones placed there get struck first.
- **From always 3 more damage to 2, and 1 more with each break,** when the herd began to answer. A fight is won as often as with 3 all along, and the end is harder than the beginning.
- **From 2 to 1 more damage, and from 21 to 23 bravery after a break,** when the dominant bison could get enraged. On its own that took a regular fight from 62% to 52%, because the herd has more of them than you do. Two dominant with a restless one fell to about 25%, so that herd stopped coming up, which made the rest easier: the bravery makes up for it.
- **From 4 to 3 more damage** when the dominant bison could work itself up beside any tree. Wild ones start next to one, so they strike a beat earlier and more often, and a regular fight had fallen to 50%. Its strike also went from 5 to 3, and what it gains each time from 1 to 2. A weaker strike alone wasn't enough: 57%.
- **Less bravery for the herd, from 28, 35 and 23 to 22, 28 and 19,** when bellows stopped making hits stronger. Your side had been hitting for up to 3 more, and without that a regular fight fell from 64% to 22%. The bar looks as full as before.
- **From 2 to 1 for a bellow,** because now it always gives bravery. With 2, half of the fights ran out of rounds.
- **From 3 to 2 for what the herd recovers, and from 1 to 0 for you,** at the same time. Between its bellows and its rest, 11% of fights ran out of rounds, and then 8% did.
- **From 2 to nothing for what the herd recovers, and from 22 and 19 bravery to 24 and 21,** when a bellow began to count who hears it. With 22 and 19 a regular fight was won 71% of the time.

**Where the wary bison stands was worth 1 bravery a round,** when it bellowed on every beat. With both friends inside its border when it is placed, its bellows give 3.5 a round, and with none 2.5, because then it walks to one. The round ends 0.6 better. Measured on the same boards, moving only the wary bison.

- **Hitting back takes 1 and nothing adds to it.** With what the herd adds to every other hit, and 1 bravery won, it alone took a regular fight from 66% to 48%.

By beast, wins with it in the squad go from 49% (territorial) and 50% (dominant) to 66% (cheeky). Those two and the wary one, at 53%, are under the limit of 55%. All of them went down together, and these are the ones that get hit the most or hit the least. **No trio of beasts gets nowhere** against any herd.

## The wild area

The same habits and the same rounds of five beats, in an open field: 20 by 20, 27 beasts in four groups, and nobody can win. `game/src/rules/field.js` decides it, and [The wild area](wild-area.md) says what the player does there.

- Each round, 9% of them act, and also the one being observed and the three closest to it from other groups. One of those three attacks from up close and has eyes for nobody else, unless the observed one is a bird. From the moment one is identified until the bet is over, so does everybody of its species.
- The rest are idle, and choose what to do with the same chances whatever they are: eat for 3 to 7 beats, stepping 22% of the time, sleep for 6 to 13, stand for 2 to 4, or wander for 3 to 6. Prairie dogs can also go to a burrow within 4 hexes and stay 4 to 8. Vultures land first, and take a beat to go up again.
- Nobody chooses one that sleeps or is in a burrow. Whoever is hurt wakes up and stands for 3 beats.
- Every 30 beats, 30% of them leave, one every two beats, and for each one another comes in from the left, the right or the bottom. Those that never leave are in [The wild area](wild-area.md#the-place).
- There are 3 of each kind, and what is left up to 27 goes to those not caught yet, up to 4 of each. With 6 caught that ceiling is 5, with 7 it is 6, and with 8 it is 8, so the last one is 3 in 10 of the field. Of a kind that has been caught there are at least 2. On coming in with 6 or more caught, known ones with nothing registered make way for the others.
- Whoever has been hurt twice, with two bites counting as once, is left alone at once and runs up to 3 hexes away from everybody in its next turn. Nobody chooses it for 4 beats, unless it hurts somebody again.
- Each group has bravery, but no breaks, and it is never shown.
- The taze puts one out for 3 beats, brings it down if it was flying, and needs 16 beats to be ready again.

## What the map shows while placing

Only what is certain from where a beast stands, for the beast in hand. It never predicts a move. `game/src/rules/reach.js` decides it from where the wild ones stand and never from what they are, and a test checks that it is the same for every possible herd.

| Beast | Good places, marked | Border |
|---|---|---|
| Restless bison | | An arrow for each way it can charge, and its shadow runs up to whoever it would hit |
| Wary bison | | How far its bellow is heard: each friend inside is 1 more bravery. With nobody inside, it walks there first |
| Dominant bison | Beside a tree or the boulder | Next to it. Enraged, also what a restless one shows |
| Finisher vulture | | |
| Scavenger vulture | | How far it snatches |
| Thrower vulture | Beside a tree or the boulder | How far it throws |
| Nimble prairie dog | | Next to it. An arrow for each way it can dash, and its shadow runs up to whoever it would bite |
| Territorial prairie dog | Burrows | Next to any burrow that nothing is standing on |
| Cheeky prairie dog | Where stepping aside sends a charge into something | How far any beast that attacks hears its taunt. One that charges by nature hears it from a hex farther |

Tested against herds that stand still: restless, territorial, thrower and nimble attack exactly when a foe is inside the border. A wary one bellows on beat 2 exactly when a friend is, and otherwise walks.

## How much placement decides

Measured when it was still two against two, and not repeated since. The pair of beasts was chosen at random, so that only the place changes:

- **The best and worst places are 19 to 24 bravery apart in one round.** The best and worst pairs are 9 to 11 apart.

| What the player knows when placing | Restless and wary | Restless and dominant | Wary and dominant |
|---|---|---|---|
| Nothing, random places | 5% | 14% | 50% |
| What their own beasts do on beat 1, if the herd stood still | 25% | 19% | 60% |
| Beat 1 with the herd's personalities guessed right | 26% | 40% | 67% |
| How the whole round plays out | 72% | 97% | 96% |

## The bison run

A race, apart from the fights. Its numbers are in `game/src/rules/race.js`, and `node game/tools/race.js` says how often a pretend player beats each level.

- Two bison run three laps of the same loop, each on a line of its own. The first one to finish them wins.
- **A beam drags one thing at a time,** at a speed of its own, and keeps carrying it after the finger lets go. Two beams can't hold the same one.
- **A thing in a bison's line dazes it** when it gets there: 0.9 seconds for a small stone or a pile of them, 2 for a log or a rock. Then it goes over it, and the thing stays for the next lap.
- **On stone a bison runs 230 a second, and on grass 20% more.** The one behind gains up to 80%, all of it once the closest bison in front is 600 ahead. A lap is 3600.
- **A ship grows up to 12 patches of grass at once, 40 long each,** only on its own line, and gets 1.4 of them back each second. It starts with 6. Each wilts as soon as the bison has gone over it.
- **A bramble** is thrown onto the other line and rolls to that bison, over anything in between. It dazes it for 0.9 seconds and falls apart. **From behind** it lands at least 280 away and nothing stops it. **From the front** it lands at least 480 away, comes slowly, and any ship can drag it: off the lines it falls apart, and on the other line it goes for the other bison. The next one takes 9 seconds, and the rival's 18 on easy, 13 on normal and 9 on hard.
- **The rival only throws where its own bison is,** as the player does: from behind when it is losing, and in front when it is winning.
- **What each bison does better,** which the game never says. The rival's does none of it.
  - **Dominant:** stays dazed 15% less, whatever it ran into.
  - **Wary:** bellows as it gets to grass, and runs another 16% of its speed on stone faster while it is on it.
  - **Restless:** the first time a bramble from behind gets to it, it kicks it back, over 0.9 seconds. It is back in about two, and that time it hits like any other.
- **None of them is the best at every level.** The same pretend player wins 74%, 74% and 73% on easy with the dominant, the wary and the restless one, 60%, 65% and 67% on normal, and 60%, 59% and 54% on hard. That is 67%, 66% and 65% on average, against 59% for a bison with no edge.
- **Without an edge, a player about as good as the rival wins about 55% on normal.** One that plans, misses little and keeps its grass for when it is behind wins about as much on hard, although the rival thinks faster. Between two that play alike, the one that is behind after a lap wins 25% on easy, 40% on normal and 50% on hard.
- Both lines get about the same amount of trouble. A few spare things lie off them, to put in the rival's way.

