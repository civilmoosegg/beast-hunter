# Next steps

## Now: put the player in the round

Playtests felt like an autochess, and the guess changed nothing. Five changes, agreed with the designer, one at a time:

1. **Done. The round stops before beat 3,** and you do one thing in person. Naming, and investigating.
2. **Done. Three tools, once a fight each:** taze a wild beast, pull or push one of yours, move an obstacle.
3. **Done. A bigger map without a grid:** 11 by 9, two more trees and a burrow, and soft shapes instead of hexes.
4. **Done. A herd that roams** until you press go.
5. **Done. A herd that grows each time you break it.** Plain numbers in a regular fight, a fourth beast in a medium one, and new behaviors in a boss. When they break you, you learn what one of them is.

**Also done, from the first playtest:** beasts can be placed anywhere, charges are wide arrows, investigating asks what the beast is and answers at once, time almost stops while you choose, and only the chosen one keeps its colors.

**And from the second:** only regular fights can be chosen, soft shadows instead of dark borders, symbols instead of names on the map, what a beast is shows in its coat and its arrows only once it is certain, and time takes two seconds to wind down.

Then play it, and even better, watch somebody who has never seen it:

- Do they name anybody before being told to? Do they notice that their beasts listen?
- Is stopping once a round the right rhythm, or does it cut the fight?
- Do they understand that the ship is them?
- Can they tell the nine symbols apart on the map, and say what each beast does from them? Do they find the names by pointing or tapping?
- Do they feel that finding out was worth it, now that the coat and the arrows come with it?
- Do they place beasts right beside the herd, and learn why that can go wrong?
- Do they wait for a good moment to press go, or do they not care that the herd moves? Does it annoy them?
- Do they notice that the herd changes after a break, and that being broken taught them something?
- **How often do they win using the tools?** The simulated player wins 84%, but it sees the future.
- Do they save the tools for the right moment, or spend them in the first rounds?
- Is each demo clear without a word, and what did they tap first?

After that, one at a time:

1. **Wild prairie dogs and vultures.** The rules, movements and tests already cover them, so it is a line in `game/src/rules/areas.js`. The texts and the names still say "bison" for every wild beast. The nimble one and the finisher have no coat of their own, so finding out what they are wouldn't show: they need one first.
2. **More behaviors and actions,** then balance all of them together.

## Also now: let people in

The game is online at https://civilmoosegg.github.io/beast-hunter/. Next is a page on itch.io, which needs a cover image, a short description and a zip of the game. It can stay a draft until it looks right.

## Known weak spots

A regular fight is won 62% of the time. What stays outside its limits, and waits for a decision:

- **The dominant bison is still the weakest choice,** at 51%, under its limit of 55% since beasts can be placed right beside the herd. It takes as much as the others, 7.5 a round, but loses 10.4, more than anybody, because it trades blows with no brace, dodge or wings. More strength, speed or working up doesn't change that. **Suggested, not decided:** its strike shakes whoever it hits, once a round each, so they lose their next beat, for both sides. It would be at 57%, regular fights at 63%, and your wary one against two dominant and a wary would go from 93% to 81%. But two dominant with a restless one would go from 41% to 37%, and fights with the tools from 84% to 86%, just outside their limits. The territorial prairie dog is at 54%. Its marked places, now beside any tree too, went from 1.5 bravery worse to no difference. A third time working itself up, and other strengths were tried again with the new rule. Going hunting after working itself up once gave 2 points, not enough to be sure, and would take away what its demo shows.
- **Two dominant bison and a wary one** are won 73% of the time. Only a wary one of yours still wins too much there, 93%, because every attack in place stops at its brace.
- **The finisher has no good or bad herd:** it never moves more than 3 points from the average squad. The thrower was like that until it aimed at braces.
- **Two restless bison and a dominant one** are won 27% of the time, so they never come up at random. That could be the first "slightly unfair" fight that asks for a boost. If restless bison ran twice between charges it would be about 50%, but regular fights would get much easier too.
- **A restless bison with two wary ones** runs out of rounds more than half of the time, so it doesn't come up at random. Both of them heal and strengthen the herd, and neither can be provoked. A brace that opens after stopping one attack made it end sooner, but then two dominant bison with a restless one were won only 39% of the time.
- **Two wary bison and a dominant one** are won 80% of the time, so they could come up at random again. **Not decided:** it would be a fifth herd, and an easy one.
- **The wary bison is at the top, at 69%,** almost at its limit.
- The finisher never gives itself away before beat 3, and the nimble prairie dog uses a burrow, one way or the other, in about two rounds out of three. Fine while they are only yours, a problem once they are wild.

The win rates come from a simulated player that sees how each of six options would end. How a person does is not measured yet.

## Also now: make the bison recognizable

**The question: are behavior patterns enough to tell the bison apart, or do they need visual and sound cues?**

Work on `game/`. Body language, synthesized sound and a switch for each layer are built. What is left needs players:

1. **Judge the feel.** The sounds and the pace are approved. Use the workshop to note any movement that is wrong, too much or too little.
2. **Measure movement alone.** Run the test in [Cues](cues.md#the-test) with body language and sound off, so there is something to compare with.
3. **Test with body language, then with sound.**
4. **Strengthen** whichever pair gets confused.

Done when a player names eight in ten bison after one round, without any label.

Also watch for:
- Do you place beasts with an idea in mind, or just anywhere?
- Did you ever make a bison crash on purpose?

## What prototype 2 taught us

The squad and the beasts on both sides feel fresh and distinctive. In simulation, the goal changes which squad is best. Its survive fight is probably too easy.

## What the simulations say about the map

- Each personality shows up clearly in how it moves: a restless bison runs about three times a round, a wary one mostly follows it and bellows.

## After that

1. Bring the survive fight to the map. A new goal goes in `game/src/rules/goals.js`.
2. **Bring back the medium and boss fights,** once a regular one is right. They are hidden (`OFFERED` in `game/src/rules/levels.js`), and need balancing again: a boss was won only 38% of the time without tools, for a target of 45%. The boss also needs its own look and its own goal.
3. Add catching and the journal.
4. Bring back traps.

## Open questions

- Is eight rounds the right limit for breaking the herd four times? It was added so that slow, safe squads aren't the answer to everything.
- How many beasts should you own?
- What happens when you lose a survive fight?
- Does winning always allow the catch, or is there a last step?
