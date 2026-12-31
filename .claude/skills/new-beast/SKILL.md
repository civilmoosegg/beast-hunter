---
name: new-beast
description: Takes a Beast hunter animal or personality from an idea to a finished delivery - habits, reach, good places, movement, sound, its three-step demo, tests, balance and docs. Use it whenever a beast or behavior is added, changed, split or removed, whenever a species becomes wild in an area, and when the user describes an idea for an animal ("what if there was a bird that..."), even if they don't call it a new beast. Also use it to review the beasts there are.
---

# New beast

A beast is a personality: two or three habits that never break, so a player can recognize it, plan around it and later rely on it. The mystery is which one this is, never what it will do once you know.

If the user asked only for a review, change nothing: do steps 4 to 6 for the beasts in question and report.

## 1. Agree on what it is

Fill this in before writing code. Whatever the user already said counts, and the rest is a proposal: show it and wait for a yes, because changing a sentence is cheap and changing a finished beast isn't.

- **In one sentence,** the way a player would tell a friend after one fight.
- **Habits:** two or three, as "when this happens, it does that". No chance involved.
- **Actions:** which of the shared ones it uses (`docs/combat.md`): move, attack in a line, attack in place, evade, brace, buff, heal. A new action needs its own decision, because every beast has to answer to it.
- **How to recognize it** within a round or two, by its body and its rhythm.
- **What beats it.** From the actions, never "beats bison".
- **Whom it goes for.** The closest, unless the player has named somebody it would rather attack or avoid. It can only ask `R.braced` or `R.seems`, never what a wild beast really is.
- **What it adds to a trio** that no other beast does. If the answer is "the same but stronger", it isn't a new beast.
- **Where it wants to stand,** and why that is a decision and not a fixed answer.
- **What the real animal does.** The best habits so far came from there: prairie dogs guard burrows and jump when they call.

## 2. Build it

Rules first, and play them in the simulator before drawing anything: half of the ideas change there.

| Part | Where |
|---|---|
| Numbers | What it takes or gives, its line in `game/src/rules/stats.js`. Ranges and beats, `tuning.js`. Never inside a habit |
| Flags and turn order | `game/src/rules/kinds.js` |
| Habits | `game/src/rules/habits/<kind>.js`. It only talks to the round through `R` |
| Good places, reach, lines | `game/src/rules/reach.js`. Only what is certain, never what a wild beast is |
| Stance, gait, clips | `game/src/body/<kind>.js` |
| How it is drawn | `game/src/view/rigs/`, only if the species is new or it carries something |
| Sounds | `game/src/audio/sounds.js` |
| What a new event looks like | `game/src/cues/handlers.js` |
| Its name | `game/src/text/`, in every language. A name, not an explanation |
| Its symbol | `SIGNS` in `game/src/core/shapes.js`, for what it does. It has to be told apart from the others at 16 pixels |
| What gives it away in the wild area | At least three behaviors in `game/src/rules/traits.js`, no three shared with another of its species. Each needs its words in `TRAIT`, its symbol in `game/src/ui/moves.js`, and what its portrait does in `game/src/ui/acts.js`. See them with `cards()` in `/tools/page.js` |
| Its three-step demo | Its board in `game/src/rules/demos.js`, and its line in `game/tests/demos.test.js`. This is how the player meets it, see the screen-check skill |
| Wild somewhere | `game/src/rules/areas.js` |

If it can be wild: what gives it away goes in `SIGNS` in `game/tools/player.js`, so the simulated player can name it. Until the player is certain of what it is, it shares the coat of its species, its name and its reach appear nowhere, and what it builds up shows only in its body.

## 3. Test it

- `node game/tools/check.js`. The tests say which parts are missing.
- Add a test for each habit to `game/tests/rules.test.js`, as something that has to be true in thousands of random rounds. Count how often it happened, so the test can't pass by never seeing it.
- Add its border to `game/tests/reach.test.js`: it attacks when a foe is inside, and never outside.
- Add its movements to the workshop, and look at them slowly at http://localhost:8123/workshop.html.

## 4. Read its portrait

`node game/tools/beast.js <kind>`, and the others of its species.

- **Does it do its thing?** Its main habit should show in most rounds. Many rounds with nothing need a reason, like the finisher that waits.
- **Does it give itself away** soon enough? Something none of its cousins does, in most rounds, by the second beat if possible. A wild one needs this much more than one that is only yours.
- **Do the marked places help?** The map says "it does well here", so it has to be true. If the round doesn't end better there, change the mark or the habit.
- **Does something beat it,** and is it what step 1 said?

## 5. Balance it

Follow the **balance** skill. Compare with the commit before the beast existed, and look at the other beasts too: a new one can make an old one useless.

## 6. Check the screen

Follow the **screen-check** skill, with the beast in hand, placed, and shown on the squad screen.

## 7. Write it down

`docs/beasts/<species>.md` from the template in `docs/beasts/README.md`, its row in `docs/rules.md` and `docs/map.md`, its cues in `docs/cues.md`, and a line in `docs/log.md` with what changed on the way and why.

## Report

1. The beast in one sentence, and whether it is ready.
2. A table with each part of steps 2 to 6: done, missing, or needs a look.
3. What surprised you.
4. The balance table and the screenshots from the other two skills.
5. What only a person can judge: is it fun, does it have character, do the sounds fit. Two or three things to try.
