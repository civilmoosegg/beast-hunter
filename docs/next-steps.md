# Next steps

## Now: play it without reading

The sentences are gone from every screen. Three-step demos show what a beast does, and symbols do the rest. The finisher, the cheeky and the nimble one also changed. To find out by playing, and even better by watching somebody who has never seen it:

- **Is each demo clear without a word?** Which beast is misunderstood after watching it once?
- **What did they tap first,** and did they get stuck before the first round started?
- Does the finisher's last dive feel like something, or like a consolation prize?
- Is placing three beasts every round engaging, or a chore? With nothing to change, it is three taps.
- How often does a person win? The simulated player doesn't look at any of this.

Possible next part, not decided: **the guess.** Once the player guesses that bison A is wary, the map shows how far a wary bison reaches. It works for wrong guesses too, so it never gives the answer away.

Then, one at a time:

1. **Wild prairie dogs and vultures.** The rules, movements and tests already cover them, so it is a line in `game/src/rules/areas.js`. The texts and the guesses still say "bison" for every wild beast.
2. **More behaviors and actions,** then balance all of them together.
3. **Boosts,** once per event. The rules now leave room for them: a regular fight without one is won about 65% of the time.

## Also now: let people in

The game is online at https://civilmoosegg.github.io/beast-hunter/. Next is a page on itch.io, which needs a cover image, a short description and a zip of the game. It can stay a draft until it looks right.

## Known weak spots

A regular fight is won 71% of the time. What stays outside its limits, and waits for a decision:

- **The dominant bison is the weakest choice,** at 55%, and its marked places by the boulder are never better for you: a round ends 1 bravery worse on them. A wild dominant one hunts whoever has fought the least, and a beast working itself up is exactly that. **It stays as it is for now.** Other targets, a faster start and a better boulder were tried, and none made it a better pick.
- **Two dominant bison and a wary one** are won 85% of the time, right at the limit. Seven of the nine beasts win more than 80% there, and a wary one 99%, because every attack in place stops at its brace. **Without this herd no beast passes 80% anywhere** and a regular fight is about 69%, but only three herds would be left, all of them with a restless bison. **It stays for now,** at least until something else is wild and there are more herds.
- **The finisher has no good or bad herd:** it never moves more than 3 points from the average squad. The thrower was like that until it aimed at braces.
- **Two restless bison and a dominant one** are won 22% of the time, so they never come up at random. That could be the first "slightly unfair" fight that asks for a boost. If restless bison ran twice between charges it would be about 50%, but regular fights would get much easier too.
- **A restless bison with two wary ones** runs out of rounds about half of the time, so it doesn't come up at random. Both of them heal and strengthen the herd, and neither can be provoked. A brace that opens after stopping one attack made it end sooner, but then two dominant bison with a restless one were won only 39% of the time.
- **Two wary bison and a dominant one** are won 89% of the time, so they never come up at random either. The only one that attacks can be provoked, and then it doesn't work itself up.
- **The wary bison is at the top, at 75%,** over its limit of 70%. Almost all of that comes from the herd with two dominant ones: without it, it would be about 69%.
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
2. Add the boss, once regular rounds feel right.
3. Add catching and the journal.
4. Bring back traps.

## Open questions

- Is placing three beasts engaging enough, or does it need one whistle per round to call a beast back?
- Is eight rounds the right limit for breaking the herd four times? It was added so that slow, safe squads aren't the answer to everything.
- What does the hunter do personally, besides choosing the squad and placing it?
- How many beasts should you own?
- What happens when you lose a survive fight?
- Does winning always allow the catch, or is there a last step?
