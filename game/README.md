# The game

The browser version of Beast hunter. Plain JavaScript modules, no build step, no dependencies. It needs [Node](https://nodejs.org) only to serve the files, because browsers don't load modules from a double-clicked page.

| | |
|---|---|
| Play | Double-click `play.cmd`, or `node game/serve.js --open` |
| Workshop | http://localhost:8123/workshop.html. Every movement and sound on its own, in slow motion and frame by frame |
| Test | `node game/tools/check.js`, every test side by side |
| Measure | `node game/tools/balance.js --against HEAD` for the whole game next to the last commit, `node game/tools/beast.js thrower` for one beast |
| Look | `await (await import('/tools/page.js')).look()` in the browser's console: words on each screen, and what doesn't fit. `.look('es')` does it in Spanish. `.demos()` draws every demo as a row of pictures |
| Simulate | `node game/tools/simulate.js 500 restless,wary,dominant`, or `any` for random herds |

## Modules

Each folder has one job and one way in.

| Folder | Job | Knows about |
|---|---|---|
| `src/rules/` | Decides everything. No page, no chance | Nothing else |
| `src/cues/` | Turns the events of a round into a performance: what happens, and when | World, body, words |
| `src/body/` | How each personality stands, moves and reacts, and which sound goes with it | Rig joints, sound names |
| `src/view/` | Draws. World, camera, effects, scenery, and `rigs/` for the beasts | Poses |
| `src/audio/` | Makes the sounds, by name | Nothing else |
| `src/ui/` | Bars, buttons, screens. The symbols are in `icons.js` | What it is told, words |
| `src/text/` | Every word, with one file for each language | The numbers in the rules |
| `src/core/` | Clock, settings, small math, shared outlines | Nothing else |
| `src/demo.js` | A small stage that shows what a beast does, over and over | Rules, cues, view |
| `src/fight.js` | Runs a fight. The only place where rules, stage and screen meet | All of them |
| `src/main.js` | Creates the modules and connects them | All of them |

A round goes one way: **rules → events → cues → world, sound and bars**. Nothing flows back.

## Changing things

| To change | Edit |
|---|---|
| A number | `rules/tuning.js` |
| How a beast behaves | `rules/habits/` |
| What an action does when it meets a defense | `hit` and `slip` in `rules/round.js` |
| How a personality looks | Its file in `body/`. A clip is a length, a pose from 0 to 1, and marks for sounds and effects |
| A sound | Its entry in `audio/sounds.js`. For a recording, replace `play` with `files: ['sounds/thud-1.ogg']` |
| How a species is drawn | Its line in `view/rigs/index.js`. A new rig needs `scale`, `tall`, `mouth`, `rest`, `looks` and `draw(ctx, pose, look)`, and `hold` if it can carry things |
| What a beast can carry and throw | `view/loads.js` |
| What happens on an event | Its cue in `cues/handlers.js` |
| A word, in any language | Its file in `text/`. Every language has the same names in it |
| Another language | A new file in `text/`, and a line in `text/index.js`. The settings show it by themselves |
| The red plate for hitting harder, and the numbers of the first beat | `view/badges.js`. The claw marks are in `core/shapes.js`, because the interface uses them too |
| A beast's symbol | `SIGNS` in `core/shapes.js`, once for the map and the interface. `emblem` in `view/badges.js` puts it at its feet |
| The bravery dial | Its look in `view/dials.js`. When and how much it moves in `cues/tally.js` |
| A map, and which herds never come up at random there | `rules/areas.js` |
| What a beast's demo shows | Its board in `rules/demos.js`: who stands where, when the others start to act, and the event it stops after |
| How hard a fight is, which levels can be chosen, and how the herd answers a break | `rules/levels.js`. A new trick also needs its icon, its words in `TRICK`, and how they show it in `REHEARSAL`, in `fight.js` |
| What the player can do when the round stops | `rules/tools.js`: what a tool can be used on, and what it does. Its cue, its icon, its words and its sound |
| The ship and the alien | `view/visitor.js` |
| How investigating asks what a beast is, and says how it went | `ui/bet.js`, and `scan` in `cues/handlers.js` |
| What the map shows about a beast while you place it | `rules/reach.js`. How that is drawn, `view/outlook.js`, the circles themselves, `view/soft.js`, and the ways to charge, yours and the herd's, `view/lanes.js`. What tapping a place does, `intent` in `fight.js` |

**Adding a beast:** a line in `rules/kinds.js`, its habit, what it reaches in `rules/reach.js`, its demo in `rules/demos.js`, its body, its texts in every file of `text/`, and a rig if the species is new. The tests say what is missing.

## What the tests protect

- No round breaks a rule: thousands of random rounds, with every kind of beast on both sides, are checked event by event.
- Whole fights are performed without a screen: every beast ends where the rules left it, and the bars and the dial show the rules' numbers, with body language on and off.
- Breaking them climbs and bursts with its sound, being broken hits at once, and both last the same at any speed.
- A break is said once and for the whole side, hitting harder never uses the bravery dial, and a wild beast only wears the number of the name it was given.
- What the player does when the round stops can't change what came before, your beasts believe any name, and the wild ones never hear one.
- What the map shows while placing is true, and it is the same whatever the wild beasts are.
- Every kind has all the movements and sounds it needs, and a demo in which it does what it is brought for.
- The rules don't import anything from outside, and only `fight.js` plays rounds.
- Every language says everything, and no word is written outside `src/text/`.
- Wild bison share one coat until it is certain what they are (`dress` in `view/actor.js`), and are identical with body language off.
