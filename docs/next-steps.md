# Next steps

## Now: the wild area

The tester found the game chaotic, the animals hard to understand, and fights a matter of throwing things to see what sticks. So before the fights comes a place to learn them: [The wild area](wild-area.md).

Built on 2026-12-29 on the branch `action-rules`. The designer has played it, and it was too busy: it is bigger and calmer now, with all three species, animals that come and go, and arrows for them. Those who tried it didn't know what came next, so each step is announced now. Watch somebody who has never seen the game:

- Do they know what to do next at every moment, now that each step has a name?
- Do they understand that they have to hold, and then follow?
- Do they look at what the animal did, or only at the mark that closes?
- **Do they watch the others before betting, or put the tokens anywhere?**
- **Later, in a fight, do they place beasts because of what they saw there?** This is what it is for.
- Is it calm enough now, or too calm to find something to look at?

Then, one at a time:

1. **A last round before the fights** that teaches the rest: placing, the order, bravery and breaks. Small, with what you have caught.
2. **The journal,** to look again at the cards of what you have caught.

## Before that: put the player in the round

Playtests felt like an autochess, and the guess changed nothing. Five changes, agreed with the designer, one at a time:

1. **Done. The round stops before beat 3,** and you do one thing in person. Naming, and investigating.
2. **Done. Three tools, once a fight each:** taze a wild beast, pull or push one of yours, move an obstacle.
3. **Done. A bigger map without a grid:** 11 by 9, two more trees and a burrow, and soft shapes instead of hexes.
4. **Done. A herd that roams** until you press go.
5. **Done. A herd that grows each time you break it.** Plain numbers in a regular fight, a fourth beast in a medium one, and new behaviors in a boss. When they break you, you learn what one of them is.

**Also done, from the first playtest:** beasts can be placed anywhere, charges are wide arrows, investigating asks what the beast is and answers at once, time almost stops while you choose, and only the chosen one keeps its colors.

**And from the second:** only regular fights can be chosen, soft shadows instead of dark borders, symbols instead of names on the map, what a beast is shows in its coat and its arrows only once it is certain, and time takes two seconds to wind down.

**And after that, the dominant bison gets enraged:** a round without landing an attack, and in the next one it charges.

Then play it, and even better, watch somebody who has never seen it:

- Do they name anybody before being told to? Do they notice that their beasts listen?
- Is stopping once a round the right rhythm, or does it cut the fight?
- Do they understand that the ship is them?
- Can they tell the nine symbols apart on the map, and say what each beast does from them? Do they find the names by pointing or tapping?
- Do they feel that finding out was worth it, now that the coat and the arrows come with it?
- Do they place beasts right beside the herd, and learn why that can go wrong?
- **When a wild bison charges, do they still take it for the restless one?** Do they notice the bellow at the end of the round, and what it means?
- Do they keep the taze or the taunt for an enraged one?
- Do they wait for a good moment to press go, or do they not care that the herd moves? Does it annoy them?
- Do they notice that the herd changes after a break, and that being broken taught them something?
- **How often do they win using the tools?** The simulated player wins 88%, but it sees the future.
- Do they save the tools for the right moment, or spend them in the first rounds?
- Is each demo clear without a word, and what did they tap first?

After that, one at a time:

1. **Wild prairie dogs and vultures.** The rules, movements and tests already cover them, so it is a line in `game/src/rules/areas.js`. The texts and the names still say "bison" for every wild beast. All nine have a coat of their own now.
2. **More behaviors and actions,** then balance all of them together.

## Also now: let people in

The game is online at https://civilmoosegg.github.io/beast-hunter/. Next is a page on itch.io, which needs a cover image, a short description and a zip of the game. It can stay a draft until it looks right.

## Known weak spots

A regular fight is won 65% of the time. What stays outside its limits, and waits for a decision:

- **With the tools a regular fight is won 88% of the time,** over its limit of 85%. It was 85% before the dominant bison could get enraged. It waits for people playing it, because the simulated player sees how each use of a tool would end.
- **Two dominant bison and a restless one** went from 44% to 24% when the dominant one could get enraged, so they no longer come up at random. **All three herds that do have a wary one,** and somebody who notices could count on it.
- **Two dominant bison and a wary one** are won 65% of the time. A wary one of yours still wins a little too much there, 82%, because every attack in place stops at its brace. It was 93%, and now a round of blocking them leaves them enraged.
- **The finisher has no good or bad herd:** it never moves more than 3 points from the average squad. The thrower was like that until it aimed at braces.
- **Two restless bison and a dominant one** are won 21% of the time, so they never come up at random. That could be the first "slightly unfair" fight that asks for a boost. If restless bison ran twice between charges it would be about 50%, but regular fights would get much easier too.
- **A restless bison with two wary ones** runs out of rounds in 41% of fights, so it doesn't come up at random. Both of them heal and strengthen the herd, and neither can be provoked. A brace that opens after stopping one attack made it end sooner, but then two dominant bison with a restless one were won only 39% of the time.
- **Two wary bison and a dominant one** are won 77% of the time, so they could come up at random again. **Not decided:** it would be a fifth herd, and an easy one.
- **The wary bison is at the top, at 72%,** just over its limit of 70%.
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
3. Add the journal.
4. Bring back traps.

## Open questions

- Is eight rounds the right limit for breaking the herd four times? It was added so that slow, safe squads aren't the answer to everything.
- What happens when you lose a survive fight?
- Does winning a fight catch anything, now that beasts are caught in the wild area?
