# Beast hunter

Single-player, turn-based monster-catching game about understanding beasts. Working title.

> Every monster is a mystery once, and a tool forever.

Read `docs/decisions.md` first, then `docs/next-steps.md` for the current task.

## Current state

- **The game is in `game/`.** Read `game/README.md` for its modules. All three prototypes are records: don't change them.
- It runs in the browser. Plain HTML, CSS and JavaScript modules. No build step, no dependencies. The final engine is not chosen, so don't add a framework unless asked.

## Running it

- Play: double-click `game/play.cmd`, or `node game/serve.js --open`. It opens http://localhost:8123.
- Workshop, every movement and sound on its own: http://localhost:8123/workshop.html
- Test: `node --test "game/tests/*.test.js"`. Run it after every change.
- Simulate random squads: `node game/tools/simulate.js 500 restless,wary,dominant`
  - The second argument is the herd: three of `restless`, `wary`, `dominant`, or `any` for a random one each time.
  - `K=6` sets how many options the simulated player weighs. `V=1` prints how often each wild beast does each thing. `TUNE='{"crash":5}'` overrides numbers.

## How the code is split

- `game/src/rules/` holds every rule. It never touches the page and has no randomness: the same choices always give the same round. `playRound()` returns a list of events.
- `game/src/cues/` performs those events. It must not decide or change any result.
- How a personality moves belongs in `game/src/body/`, how a sound is made in `game/src/audio/sounds.js`, and what happens on an event in `game/src/cues/handlers.js`. See `docs/cues.md`.
- Modules only talk through their front door, so any of them can be replaced. Only `fight.js` and `main.js` know them all.

## Rules for changes

- **Never reveal a wild bison's personality through labels, colors or interface.** The player has to work it out from how it behaves, looks and sounds. All wild bison share the same coat.
- Everything a cue tells the player must also be readable with sound off.
- After changing a number or a behavior, run the simulator for one of each and for `any`, keep regular fights near 65%, and update `docs/rules.md`.
- When a decision changes, update `docs/decisions.md` and add a line to `docs/log.md`.
- Ideas outside the current task go to `docs/parked.md`.
- Add one system at a time, so it is clear what made the game better or worse.
