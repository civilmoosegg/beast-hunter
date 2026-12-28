# Next steps

## Now: make the bison recognizable

**The question: are behavior patterns enough to tell the bison apart, or do they need visual and sound cues?**

Work on `game/`. Body language, synthesized sound and a switch for each layer are built. What is left needs players:

1. **Judge the feel.** Play, then use the workshop to note which movements or sounds are wrong, too much or too little.
2. **Measure movement alone.** Run the test in [Cues](cues.md#the-test) with body language and sound off, so there is something to compare with.
3. **Test with body language, then with sound.**
4. **Strengthen** whichever pair gets confused.

Done when a player names eight in ten bison after one round, without any label.

Also watch for:
- Do you place beasts with an idea in mind, or just anywhere?
- Did you ever make a bison crash on purpose?
- Do five beats feel right, or long?

## What prototype 2 taught us

The squad and the beasts on both sides feel fresh and distinctive. In simulation, the goal changes which squad is best. Its survive fight is probably too easy.

## What the simulations say about the map

- Each personality shows up clearly in how it moves: a restless bison runs about three times a round, a wary one mostly walks and backs away.
- Squads with two prairie dogs are the weakest at breaking a herd, so they may need help or a better reason to exist.
- Staying clear every round never wins a break fight, which is right for this goal. It needs testing in a survive fight.

## After that

1. Bring the survive fight to the map. A new goal goes in `game/src/rules/goals.js`.
2. Add wild vultures and prairie dogs, and the boss.
3. Add catching and the journal.
4. Bring back traps, then costs and balance.

## Open questions

- Is picking a plan engaging enough, or does it need one whistle per round to call a beast back?
- Is eight rounds the right limit for breaking three times? It was added so that slow, safe squads aren't the answer to everything.
- What should using a beast cost, if anything?
- What does the hunter do personally, besides choosing the squad and the plan?
- How many beasts should you own, bring and field?
- What happens when you lose a survive fight?
- Does winning always allow the catch, or is there a last step?
