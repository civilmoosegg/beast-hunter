# Next steps

## Now: how a round is decided

**The question: does the player know enough to place beasts with an idea in mind?**

Measured by playing thousands of random situations, where the herd's behavior is known to the simulator but not to a player:

- **Placement matters almost as much as the plan.** Changing only the place moves a round's result by about 6 bravery, and changing only the plan by about 6.5.
- **Good placement does reduce the herd's actions.** Pressing from the best tenth of places, the herd attacks 2.4 times a round. From the worst tenth, 4.8. Your own hits go from 2.8 to 4.5.
- **Starting lined up is worth a beat.** A restless bison that starts with a clear line charges on beat 1 and gets 2.5 charges instead of 1.7.
- **Orange hexes only speak about beat 1.** Two beasts on them cost about 4 to 5 more bravery under Press, Hold or Bait. After that the herd has moved.
- **The boulder is a switch.** Standing next to it makes a calm dominant bison attack 2 times a round instead of 0.6.

To decide:

1. **Preview the guess.** When the player guesses that bison A is wary, the board shows what a wary bison would do from there. It works for wrong guesses too, so it never gives the answer away, and a preview that fails is a clue.
2. **Preview your own first beat,** as if the herd stood still.
3. **Your own wary and dominant bison never use their signature.** Every plan makes them attack, brace or back away, so yours never bellow or horn, though the squad screen says the wary one bellows. Either a plan should allow it, or the text should change.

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

- Each personality shows up clearly in how it moves: a restless bison runs about three times a round, a wary one mostly walks and backs away.
- Squads with two prairie dogs are the weakest at breaking a herd, so they may need help or a better reason to exist.
- Staying clear every round never wins a break fight, which is right for this goal. It needs testing in a survive fight.

## After that

1. Bring the survive fight to the map. A new goal goes in `game/src/rules/goals.js`.
2. Add wild vultures and prairie dogs.
3. Add the boss, once regular rounds feel right.
4. Add catching and the journal.
5. Bring back traps, then costs and balance.

## Open questions

- Is picking a plan engaging enough, or does it need one whistle per round to call a beast back?
- Is eight rounds the right limit for breaking three times? It was added so that slow, safe squads aren't the answer to everything.
- What should using a beast cost, if anything?
- What does the hunter do personally, besides choosing the squad and the plan?
- How many beasts should you own, bring and field?
- What happens when you lose a survive fight?
- Does winning always allow the catch, or is there a last step?
