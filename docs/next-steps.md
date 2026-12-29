# Next steps

## Now: play with the new preparing step

Placing now shows where your own beasts do well and how far they reach. You place all three again every round, over see-through marks of the last placement. Bellows and worked-up beasts show what they carry into the next round. ([What the map shows](rules.md#what-the-map-shows-while-placing))

The marked places, the reach, the charge lines and the buffs are approved. Still to find out by playing:

- Is placing three beasts every round engaging, or a chore? With nothing to change, it is three taps.
- How often does a person win? The simulated player doesn't use any of this, so its 65% says nothing about how much it helps.

Possible next part, not decided: **the guess.** Once the player guesses that bison A is wary, the map shows how far a wary bison reaches. It works for wrong guesses too, so it never gives the answer away.

Then, one at a time:

1. **Wild prairie dogs and vultures.** The rules, movements and tests already cover them, so it is a line in `game/src/rules/areas.js`. The texts and the guesses still say "bison" for every wild beast.
2. **More behaviors and actions,** then balance all of them together.
3. **Boosts,** once per event. The rules now leave room for them: a regular fight without one is won about 65% of the time.

Known problems, left for the balance step:

- **Two restless bison and a dominant one are won only 23% of the time.** That could be the first "slightly unfair" fight that asks for a boost.
- A restless bison with two wary ones ends in time running out more than half the time. Both of them heal and strengthen the herd.
- The dominant bison is the weakest choice for a squad, at 55%.
- The cheeky prairie dog spends more than half of each round travelling by burrow, looking for a place to taunt from. When its taunt is answered it works 95% of the time.
- Wary, finisher and scavenger together never get anywhere.
- The win rates come from a simulated player that sees how each of six options would end. How a person does is not measured yet.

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
4. Bring back traps, then costs.

## Open questions

- Is placing three beasts engaging enough, or does it need one whistle per round to call a beast back?
- Is eight rounds the right limit for breaking the herd four times? It was added so that slow, safe squads aren't the answer to everything.
- What should using a beast cost, if anything?
- What does the hunter do personally, besides choosing the squad and placing it?
- How many beasts should you own?
- What happens when you lose a survive fight?
- Does winning always allow the catch, or is there a last step?
