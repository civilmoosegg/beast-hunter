---
name: balance
description: Measures whether Beast hunter is fair and every beast is worth bringing, and compares it with an earlier version. Use it whenever a number in tuning.js, a habit, a rule, a map or a herd changes, before delivering it, and whenever the user talks about win rates, difficulty, a beast being too strong, weak, useless or a must, fights being too long or short, or asks how the game is doing. Also part of the new-beast skill.
---

# Balance

A regular fight without boosts should be won about 65% of the time by a casual player. That leaves room for boosts to be decisive, and for a player who understands the beasts to win much more. Every beast should be a reason to build a squad, and none should be in all of them.

If the user asked only how things are, change nothing: measure, report and let them choose.

## How to measure

```
node game/tools/check.js                       # every test, about 15 s
node game/tools/balance.js --against HEAD      # the report, next to the last commit, about a minute
node game/tools/beast.js thrower dominant      # what single beasts do and what they are worth, seconds
```

- `--against` takes any commit. Both versions play the same fights, so a difference between them says more than either number.
- `TUNE='{"wild":2}' node game/tools/balance.js --against HEAD` tries a number without editing it.
- A line marked `LOOK` is outside its limits. It is a question, not a verdict: read the lines around it before calling it a problem.
- The last line says how far off a number can be. Don't react to a difference smaller than that. Use `--fights 2000` when a decision depends on a few points.

## How to change something

1. **One change at a time.** Two at once can hide each other, and then nobody knows which one helped.
2. **Say what you expect** before measuring. A surprise is worth more than a confirmation.
3. **Prefer changing what a beast does over what it costs.** A beast that never gets to act isn't fixed by a bigger number.
4. **Weaknesses belong to actions, not to species.** Never fix a match-up with a rule about bison.
5. **Look for what it broke:** other herds, other trios, longer rounds.
6. If something ends outside its limits, either fix it or tell the user why it should stay. The limits are in `LIMITS`, in `game/tools/balance.js`. Move them only with the user, never to make a report look better.

`docs/next-steps.md` lists the problems that are already known and wait for a decision. Say whether they got better or worse instead of discovering them again.

## What these numbers can't say

- They come from a simulated player that sees how six random options would end. It knows more than a person in some ways (it sees the outcome) and less in others (it never learns, guesses or plans). The 65% is a way to compare versions, not a promise about people.
- They don't know whether a fight is fun, whether a loss felt fair or whether a beast has character.

## Before delivering

- `check.js` passes.
- The numbers in `docs/rules.md` are the new ones, and so is anything the player reads that mentions them.
- A decision that changed is in `docs/decisions.md`, with a line in `docs/log.md`.

## Report

Give the user, in this order:

1. The verdict in one or two sentences: is it fair, and what got better or worse.
2. A small table with **before, after and limit,** only for the lines that moved or are outside.
3. Why it happens, in terms of what beasts do on the map. Not only numbers.
4. What you would change next, one thing, and what you expect from it.
5. Two or three things to try by playing, for what the numbers can't say.
