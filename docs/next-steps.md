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

## Next: the dummy

**The highest priority after the wild area.** A dummy in the center of the map, and as much damage as you can do to it in a set number of rounds. It is the step between the wild area and the fights: it asks where to put each beast, with no herd to read at the same time. What is decided, what is only proposed and what is missing is in [Game modes](modes.md#the-dummy).

It takes the place of the last round before the fights that was planned here. That one also had to teach bravery and breaks, and the dummy doesn't, so they still need a place.

Then, one at a time:

1. **[The race](modes.md#the-race),** the second candidate. You clear the way for a bison and never move it. Only bison at first.
2. **The journal,** to look again at the cards of what you have caught.

[High score](modes.md#high-score) and [the hidden beast](modes.md#the-hidden-beast) come later, in no order yet.

## Pending, asked for by the designer

Written down on 2026-12-29 and not started. The first two are small and don't depend on anything else.

1. **Show how close the fights are.** Fights open with the sixth kind caught, and the player has to know it while catching.
   - The menu already has six dots on the fight's button, but nobody sees them from the wild area, where the only count is the nine kinds.
   - Proposed: a bar of six steps in the wild area, ending in the fight's symbol. It fills when something is caught, right after "Caught!", which is when the player asks what it was for. No sentence is needed.
   - The sixth one deserves a moment of its own, with a button that goes straight to the fight. After that the bar goes away.
   - Six and nine side by side could be confusing. To try first: the bar as part of the nine kinds, instead of one more thing on the screen. Sideways there is little room, because they are three by three.
   - It counts kinds and not catches, and takes the number from `WILDS.squad`.
2. **Half the width for the tools on a phone held sideways.** The column of beat 3 covers map that you have to tap.
   - The wild area's cards were already cut in half for the same reason, so it can use the same width, `--thin`, from 76 to 88 pixels.
   - The name doesn't fit beside the symbol at that width, so it goes under it. Check the Spanish ones, and that they are still easy to tap.
   - Only the tools: the squad needs its two columns while you place, and the names to guess are in the same column and have to be looked at apart.
   - The map stays where it is, or it would jump between placing and beat 3.
3. **Decide where the game lives,** and whether it leaves JavaScript. The pros and cons, and a recommendation, are in [Where the game lives](platform.md). The first step is a list of the gestures that fail.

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

**The latest, because nobody knew what came next in a fight:** each step says its name, the order is a bar, "Round over" shows what each beast is left with, and the herd glows red. Sideways, a phone has a column on each side, and the settings can turn the game.

Then play it, and even better, watch somebody who has never seen it:

- **Do they say what comes next before it happens?** Do they look at the order, and at the cards of "Round over"? By the fifth round, does any of it get in the way?
- On a phone, do they hold it upright or sideways, and do they find the setting when it doesn't turn?
- Do they name anybody before being told to? Do they notice that their beasts listen?
- Is stopping once a round the right rhythm, or does it cut the fight?
- Do they understand that the ship is them?
- Can they tell the nine symbols apart on the map, and say what each beast does from them? Do they find the names by pointing or tapping?
- Do they feel that finding out was worth it, now that the coat and the arrows come with it?
- **Do they investigate an animal they already know?** Do they understand that −1, = and +1 are against what it always does, and do they play differently because of it?
- Do they place beasts right beside the herd, and learn why that can go wrong?
- **When a wild bison charges, do they still take it for the restless one?** Do they notice that some bellow in the middle of a round and others at the end, and what each one means?
- **Do they put their wary bison where two can hear it?** Do they see why a rally gives 1 or 2?
- Do they keep the taze or the taunt for an enraged one?
- Do they wait for a good moment to press go, or do they not care that the herd moves? Does it annoy them?
- Do they notice that the herd changes after a break, and that being broken taught them something?
- **How often do they win using the tools?** The simulated player wins 88%, but it sees the future.
- Do they save the tools for the right moment, or spend them in the first rounds?
- Is each demo clear without a word, and what did they tap first?

After that, one at a time:

1. **Wild prairie dogs and vultures.** The rules, movements and tests already cover them, so it is a line in `game/src/rules/areas.js`. The texts and the names still say "bison" for every wild beast. All nine have a coat of their own now.
2. **More behaviors and actions,** then balance all of them together, for [any number of animals and any goal](parked.md#balance-that-follows-the-round).

## Also now: let people in

The game is online at https://civilmoosegg.github.io/beast-hunter/. Next is a page on itch.io, which needs a cover image, a short description and a zip of the game. It can stay a draft until it looks right.

## Known weak spots

A regular fight is won 55% of the time, and 86% with tools. **Only the campaign has to be fair, and random battles don't,** so what is below about herds is only a problem for a fight that goes in the campaign. What stays outside its limits:

- **Tools count for too much:** 31 points, for a target of 15. With 30 rounds and a herd that hits 1 harder, somebody who uses them wins 86% and somebody who never does 55%. The numbers behind it are in [Rules](rules.md#simulated-win-rates). The rest of this list was measured with eight rounds and before the herd hit harder.
- **The territorial prairie dog, the dominant bison and the wary bison are under their limit** of 55%, at 49%, 50% and 53%, since the herd hits harder.
- **How the herd differs in each fight has numbers that nobody has chosen yet.** With eight rounds, 12% of fights ran out of them, almost only because of a wary bison that gives 1 more with each bellow. What to decide is in [Balance that follows the round](parked.md#balance-that-follows-the-round). The rest of this list was measured without it.

- **How much the tools help** waits for people playing it, because the simulated player sees how each use of a tool would end.
- **Two dominant bison and a restless one** went from 44% to 24% when the dominant one could get enraged, and to about 14% when bellows stopped making hits stronger, so they aren't fair. **All three herds that are have a wary one,** so a campaign made only with those would be easy to guess.
- **The finisher has no good or bad herd:** it never moves more than 3 points from the average squad. The thrower was like that until it aimed at braces.
- **Two restless bison and a dominant one** are won 15% of the time. That could be the first "slightly unfair" fight that asks for a boost. If restless bison ran twice between charges it would be about 50%, but regular fights would get much easier too.
- **A restless bison with two wary ones** runs out of rounds in 46% of fights. Both of them give the herd bravery, and neither can be provoked. A brace that opens after stopping one attack made it end sooner, but then two dominant bison with a restless one were won only 39% of the time.
- **Two wary bison and a dominant one** run out of rounds in 47% of fights.
- **The wary bison went from the best one to bring to one of the last,** from 72% to 59%, inside its limits. It is 7 points worse than the average squad against two of the three herds and has no good match, so it needs one.
- **A wild wary bison is harder to recognize** since its bellow says nothing: something only it does is seen in 62% of rounds instead of 88%.
- **Two restless bison and a wary one** are won 85% of the time, right at the limit for being fair. Its bellows give that herd 2.6 bravery a round, against 4.0 with two dominant ones, because the restless ones are seldom both close to it.
- **The restless bison and the cheeky prairie dog are at 72% and 71%,** a little over their limit of 70%, and within what the measure can be off by.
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

- How many rounds should a fight of the campaign have? With eight, slow and safe squads weren't the answer to everything. Random battles have 30 now, and are easier for it.
- What happens when you lose a survive fight?
- Does winning a fight catch anything, now that beasts are caught in the wild area?
