# Beast hunter

Single-player, turn-based monster-catching game about understanding beasts. Working title.

> Every monster is a mystery once, and a tool forever.

Read `docs/decisions.md` first, then `docs/next-steps.md` for the current task.

## Current state

- **The game is in `game/`.** Read `game/README.md` for its modules. All three prototypes are records: don't change them.
- It runs in the browser. Plain HTML, CSS and JavaScript modules. No build step, no dependencies. The final engine is not chosen, so don't add a framework unless asked.

## Running it

- Play: double-click `game/play.cmd`, or `node game/serve.js --open`. It opens http://localhost:8123.
- Online: https://civilmoosegg.github.io/beast-hunter/. **Every push to `main` goes live there** once the tests pass (`.github/workflows/publish.yml`). Work on a branch.
- **It starts on the map:** the wild area is always open, the training opens with three kinds caught, and fights with six and the training finished once, each win opening the next two. The hard fight opens with the one after it. The race opens with the three kinds of bison caught, and the dummy with six kinds and the training finished once. Free roam, in the settings, opens everything.
- To try things in a browser, use an address of your own, like http://test.localhost:8123. What the player has caught is saved for each address, and http://localhost:8123 is the user's.
- Workshop, every movement and sound on its own: http://localhost:8123/workshop.html
- Test: `node game/tools/check.js`, every test side by side in about half a minute. Run it after every change.
- Measure: `node game/tools/balance.js --against HEAD` for the whole game, `node game/tools/beast.js thrower` for one beast, `node game/tools/match.js` for the dummy.
- Simulate a single herd: `node game/tools/simulate.js 500 restless,wary,dominant`
  - The second argument is the herd: kinds separated by commas, `any` for a random battle each time, or a fight of the road, like `hard1`, on its own ground.
  - `K=6` sets how many options the simulated player weighs. `V=1` prints how often each wild beast does each thing. `TUNE='{"crash":5}'` overrides numbers, and `TUNE='{"stats":{"restless":{"charge":5}}}'` what one animal does by default.

## Skills

They hold what has to be true before delivering. Use them without being asked:

- **new-beast** when a beast or a habit is added or changed. It uses the other two.
- **balance** when a number, a rule, a map or a herd changes.
- **screen-check** when anything the player sees changes.

## How the code is split

- `game/src/rules/` holds every rule. It never touches the page and has no randomness: the same choices always give the same round. `playRound()` returns a list of events. In the wild area `createField()` does, one beat at a time, and chance is handed to it.
- `game/src/cues/` performs those events. It must not decide or change any result.
- How a personality moves belongs in `game/src/body/`, how a sound is made in `game/src/audio/sounds.js`, and what happens on an event in `game/src/cues/handlers.js`. See `docs/cues.md`.
- Every word is in `game/src/text/`, in one file for each language. A new word goes in all of them, and the tests say which one is missing. The game is in English and Spanish, and the docs and the code are in English.
- Modules only talk through their front door, so any of them can be replaced. Only `fight.js`, `training.js`, `stampede.js`, `match.js`, `wild.js` and `main.js` know them all.

## Rules for changes

- **Never reveal a wild bison's personality through labels, colors or interface.** The player has to work it out from how it behaves, looks and sounds. Only investigating it, or being broken, says for certain. Until then all wild bison share the same coat, the map says nothing about their charges, and the game and the player's own beasts only know the name the player gave it, right or wrong. Once it is certain it shows its own coat, and where it can charge.
- **Whatever the player does in person looks and sounds alien,** and nothing else does. See "The ship" in `docs/cues.md`.
- **Horizontal only. Never design, build or test anything for a vertical screen:** no vertical layouts, styles, mock-ups, screenshots or test sizes, on phones either. There are two layouts, a phone (at least 640 wide, up to 500 high) and a desktop (at least 1024 wide), and `game/src/core/screen.js` turns or shrinks them to fit any window, so nothing else has to think about it. The only thing a vertical phone shows is the animation that asks to turn it (`game/src/ui/tilt.js`). Check that one only when one of those two files changes.
- Everything a cue tells the player must also be readable with sound off.
- **What the player decides goes on the left, and what is about the match on the right** (the bars, the way back, the settings). See "Building it" in `docs/decisions.md`.
- **As few words as possible.** Rules are learned by playing, and a behavior is shown with a short animation, not described.
- After changing a number or a behavior, keep regular fights near 65% and update `docs/rules.md`.
- When a decision changes, update `docs/decisions.md` and add a line to `docs/log.md`.
- Ideas outside the current task go to `docs/parked.md`.
- Add one system at a time, so it is clear what made the game better or worse.
