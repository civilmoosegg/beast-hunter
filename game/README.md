# The game

The browser version of Beast hunter. Plain JavaScript modules, no build step, no dependencies. It needs [Node](https://nodejs.org) only to serve the files, because browsers don't load modules from a double-clicked page.

| | |
|---|---|
| Play | Double-click `play.cmd`, or `node game/serve.js --open` |
| Workshop | http://localhost:8123/workshop.html. Every movement and sound on its own, in slow motion and frame by frame |
| Test | `node game/tools/check.js`, every test side by side |
| Measure | `node game/tools/balance.js --against HEAD` for the whole game next to the last commit, `node game/tools/beast.js thrower` for one beast |
| Bison run | http://localhost:8123/race.html, or its land on the map with the three bison caught. `node game/tools/race.js` says how often a pretend player beats each level |
| Measure the dummy | `node game/tools/match.js 120`: how close matches are, what each tool and animal is worth, and how often there is something to guess. `TUNE='{"times":3}'` tries a number |
| Play the wild area alone | `(await import('/tools/page.js')).wild()` in the browser's console, with a pointer, from the first animal to the answers. `.cards()` draws every behavior card |
| Look | `await (await import('/tools/page.js')).look()` in the browser's console: words on each screen, and what doesn't fit. `.look('es')` does it in Spanish. `.demos()` draws every demo as a row of pictures. `.train(['wary', 'finisher', 'nimble'])` plays a whole training |
| Simulate | `node game/tools/simulate.js 500 restless,wary,dominant`, `any` for random battles, or a fight of the road, like `hard1` |

## Modules

Each folder has one job and one way in.

| Folder | Job | Knows about |
|---|---|---|
| `src/rules/` | Decides everything. No page, no chance | Nothing else |
| `src/cues/` | Turns the events of a round into a performance: what happens, and when | World, body, words |
| `src/body/` | How each personality stands, moves and reacts, and which sound goes with it | Rig joints, sound names |
| `src/view/` | Draws. World, camera, effects, scenery, `rigs/` for the beasts, `things/` for what stands and grows, and `roadmap.js`, `areas.js` and `life.js` for the map between everything | Poses |
| `src/audio/` | Makes the sounds, by name | Nothing else |
| `src/ui/` | Bars, buttons, screens. `map.js` is the first one. The symbols are in `icons.js`, and those of what a beast does in `moves.js` | What it is told, words |
| `src/text/` | Every word, with one file for each language | The numbers in the rules |
| `src/core/` | Clock, settings, small math, shared outlines, what is remembered, and the road across the map in `road.js` | Nothing else |
| `src/demo.js` | A small stage that shows what a beast does, over and over | Rules, cues, view |
| `src/fight.js` | Runs a fight. With `training.js` and `wild.js`, the only places where rules, stage and screen meet | All of them |
| `src/stampede.js` | Runs a stampede: placing, the tools, the herd and how it ended | All of them |
| `src/training.js` | Runs the training: placing, the round, your turn, what each one did, and the high scores | All of them |
| `src/wild.js` | Runs the wild area: observing, identifying and betting | All of them |
| `src/main.js` | Creates the modules and connects them | All of them |

A round goes one way: **rules → events → cues → world, sound and bars**. Nothing flows back. The wild area goes the same way, one beat at a time instead of a round, and performs all of it at once.

## Changing things

| To change | Edit |
|---|---|
| A number that everybody shares | `rules/tuning.js` |
| What one animal takes or gives by default | Its line in `rules/stats.js` |
| How the herd differs from that in each fight | `rules/shifts.js`: what all of them add up to, and every way to share it out. The mark that shows it is `differs`, in `view/badges.js` for the map and in `ui/hud.js` for the cards |
| How a beast behaves | `rules/habits/` |
| The stampede | `rules/stampede.js`, with every number in `STAMPEDE`. What is performed, `cues/stampede.js`. The lane, the herd and the bait, `view/stampede.js`. The broken ship, `view/wreck.js`. The scene before it, `mission` in `ui/steps.js`. What is over the map, `ui/stampede.js` and `css/stampede.css`. `node game/tools/stampede.js` plays it with pretend players, see [The stampede](../docs/stampede.md) |
| Pinching, and dragging the map or a beast | `ui/fingers.js`, for fights and the training |
| Brambles | What they do, `rules/hazards.js`. How many a ground has, `brambles` in `rules/areas.js`. How they roll, `view/brambles.js`, and what is seen when they meet somebody, `roll` in `cues/handlers.js`. The wind that brings them, `view/wind.js`. The color of the ground, `coat` in `view/lands.js` and `COATS` in `view/scenery.js`. Around a fight on the map, `THORNS` in `view/roadmap.js` |
| A random battle | Who comes and what crosses the map, `anyBattle` in `rules/herds.js` with `random` in `rules/tuning.js`. The stampede that can cross it, `overrun` in `rules/hazards.js` and in `cues/handlers.js`. What it shares with the big one, `rules/lane.js`, `cues/running.js` and `view/stampede.js` |
| What an action does when it meets a defense | `hit` and `slip` in `rules/round.js` |
| How a personality looks | Its file in `body/`. A clip is a length, a pose from 0 to 1, and marks for sounds and effects |
| A sound | Its entry in `audio/sounds.js`. For a recording, replace `play` with `files: ['sounds/thud-1.ogg']` |
| How a species is drawn | Its line in `view/rigs/index.js`. A new rig needs `scale`, `tall`, `mouth`, `rest`, `looks` and `draw(ctx, pose, look)`, and `hold` if it can carry things |
| What a beast can carry and throw | `view/loads.js` |
| What a tree, the boulder or a burrow can look like | `view/things/`. A new look is one more entry in its list, and the tests say what it is missing. Who gets which, `deal` in `things/index.js`, and how many looks a map has, `few` |
| What stands on the ground of each fight, and in its preview | `rules/areas.js` for where, `view/lands.js` for the preview and the looks. The tests check that both have the same |
| Grass and flowers, and how many there are | `view/meadow.js`: `FEW`, `MANY` and `CLINGS`. How they are drawn, `view/things/meadow.js` |
| What happens on an event | Its cue in `cues/handlers.js` |
| How a fight ends | `escape` and `rejoice` in `cues/ending.js`. How each species is happy or sad, `happy` and `sad` in its file in `body/`. Nothing uses `sad` yet |
| A word, in any language | Its file in `text/`. Every language has the same names in it |
| Another language | A new file in `text/`, and a line in `text/index.js`. The settings show it by themselves |
| The bar with the order they act in | `ui/order.js`. It reads what each beast wears on the map |
| The red plate for hitting harder | `view/badges.js`. The claw marks are in `core/shapes.js`, because the interface uses them too |
| A beast's symbol | `SIGNS` in `core/shapes.js`, once for the map and the interface. `emblem` in `view/badges.js` puts it at its feet |
| The herd's glow | `body` in `view/stage.js` |
| The shell around a side that has just broken | `view/shells.js`. For how many beats, `refill` in `rules/tuning.js` and `guarded` in `rules/levels.js`. The tab under the bar, `safe` in `ui/hud.js` |
| The bravery dial | Its look in `view/dials.js`. When and how much it moves in `cues/tally.js` |
| Where everything goes on a phone. The game is always horizontal | The end of `css/style.css`. How much of the window the map gets is `insets()` in `ui/hud.js` and `ui/field.js`. What counts as a phone, how wide its two columns are, and how the game is turned or made smaller to fit the window, `core/screen.js`. What asks for the phone to be turned, `ui/tilt.js` |
| Which way the game is held | `core/screen.js` turns the page. Nothing else may ask the window how big it is or where something is: it uses `screen.w`, `screen.h`, `screen.at()` and `screen.box()`, and the styles use `@container`, `cqw` and `cqh` |
| A map, and which herds aren't fair there | `rules/areas.js` |
| What a beast's demo shows | Its board in `rules/demos.js`: who stands where, when the others start to act, and the event it stops after |
| How hard a fight is, which levels can be chosen, and how the herd answers a break | `rules/levels.js`. A new trick also needs its icon, its words in `TRICK`, and how they show it in `REHEARSAL`, in `fight.js` |
| The goal, the name of each step of a fight, and the cards at the end of a round | `ui/steps.js`. When each one comes, `fight.js` |
| What the player can do when the round stops | `rules/tools.js`: what a tool can be used on, and what it does. Its cue, its icon, its words and its sound |
| The ship and the alien | `view/visitor.js` |
| How investigating asks what a beast is, and says how it went | `ui/bet.js`, and `scan` in `cues/handlers.js` |
| What the map shows about a beast while you place it | `rules/reach.js`. How that is drawn, `view/outlook.js`, the circles themselves, `view/soft.js`, and the ways to charge or dash, yours and the herd's, with the shadow that runs along them, `view/lanes.js`. What tapping a place does, `intent` in `fight.js` |

| Who plays in each round of the training, what counts at the end, and when the prairie dog comes to spar | `rules/training.js`. What the dummy does with its turn, `rules/habits/dummy.js`. The map, `yard` in `rules/areas.js` |
| What the training looks like | `ui/training.js` and `css/training.css` for what is over the map, `view/spotlight.js` for the light, `cues/yard.js` for the dummy coming down and the surprise inside it |
| The turns of the training, and swiping them | `ui/strip.js` |
| The match at the dummy | `rules/match.js`, with its numbers in `MATCH`: who places when, what the ships do, the shot, the food and the jump. The shapes of the shot, `rules/beam.js`. How the rival thinks, `rules/pilot.js`. What ties it together, `match.js` |
| What asks before a match is dropped | `ui/leave.js` |
| The scene before the first run of the bison | `ui/raceScene.js` |
| What the match looks like | `ui/match.js` and `css/match.css` for what is over the map, `ui/scenes.js` for the opening, the round over and the final bars, `view/rigs/giant.js` and `body/giant.js` for its dummy, `view/shot.js` for where the shot goes, `view/points.js` for the numbers that fly up, `cues/match.js` for what the ships and the dummy do |
| How every training is remembered | `core/records.js`. How many are shown is `ROWS` in `ui/training.js` |
| Where each thing is on the map, who is in each fight, and what opens what | `core/road.js`. What has been won is kept by `core/progress.js` |
| What the map looks like, and who lives on it | `view/roadmap.js`, `view/life.js` and `view/areas.js` (the lands of the other modes), with `css/map.css` for the card and the arrows, and `view/backdrop.js` for the land behind a herd |
| The wild area | See the table in [The wild area](../docs/wild-area.md#where-it-is-in-the-code) |

**Adding a beast:** a line in `rules/kinds.js`, its habit, what gives it away in `rules/traits.js` with a symbol for each in `ui/moves.js` and what its portrait does in `ui/acts.js`, what it reaches in `rules/reach.js`, its demo in `rules/demos.js`, its body, its texts in every file of `text/`, and a rig if the species is new. The tests say what is missing.

## What the tests protect

- No round breaks a rule: thousands of random rounds, with every kind of beast on both sides, are checked event by event.
- Whole fights are performed without a screen: every beast ends where the rules left it, and the bars and the dial show the rules' numbers, with body language on and off.
- Breaking them climbs and bursts with its sound, being broken hits at once, and both last the same at any speed.
- A break is said once and for the whole side, hitting harder never uses the bravery dial, and a wild beast only has the place in the order of the name it was given.
- What the player does when the round stops can't change what came before, your beasts believe any name, and the wild ones never hear one.
- What the map shows while placing is true, and it is the same whatever the wild beasts are.
- Every kind has all the movements and sounds it needs, and a demo in which it does what it is brought for.
- The wild area is played from start to end without a screen: a bet that is won, one that is lost, leaving in the middle, and others coming and going. Nothing on that stage says what a beast is or who it is with.
- Whole trainings are played without a screen, with random choices and every tool: the damage and the bravery at the end are what each animal did, nobody loses anything but the dummy, and leaving halfway leaves nothing behind. A broken memory of the high scores doesn't matter.
- The rules don't import anything from outside, and only `fight.js` and `training.js` play rounds.
- Every language says everything, and no word is written outside `src/text/`.
- Wild bison share one coat until it is certain what they are (`dress` in `view/actor.js`), and are identical with body language off.
