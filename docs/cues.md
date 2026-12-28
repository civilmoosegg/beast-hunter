# Visual and sound cues

**Goal:** know which bison is which from how it moves, looks and sounds, with no label. All of this is built in `game/`, with synthesized sounds. The designer likes how it sounds and its pace. Whether it is enough to recognize a bison has not been tested yet.

## What we want to learn

Are the behavior patterns enough on their own, or do they need cues? So cues are added in layers, and each layer can be switched off:

1. **Movement only.** Body language and sound switched off in the game's settings. All bison then stand and move alike, as in prototype 3.
2. **Body language.** How it stands and how it prepares to act.
3. **Sound.**

If layer 1 is already enough, the others are there for feel and don't need to carry information.

## Principles

- **Every cue comes from the personality.** It is never a color, an icon or a name.
- **Announce before acting.** A cue is useful if it comes early enough to change your next plan.
- **One strong signature each.** Three clear ideas beat ten subtle ones.
- **Sound is never the only source.** The game must be readable while muted.
- **Your beasts and wild ones share the same cues.** Living with your restless bison teaches you to recognize a wild one.

## The three bison

| | Restless | Wary | Dominant |
|---|---|---|---|
| **Signature** | Never still | Always watching | Owns the place |
| **Idle** | Shifts its weight, paws, turns around | Head high, ears flick, turns to face the nearest threat | Head low, slow and heavy, stands square |
| **Moving** | Fast gallop, dust all along the line | Short quick steps, stops to look back | Slow walk, never hurries |
| **Before acting** | Barely any warning, one hoof scrape | Startles: a small jump back, then lowers its head | Long build-up: scrapes a horn, snorts, and the ground shakes |
| **After a miss** | Turns at once and runs again | Retreats to its partner | Stops and stares |
| **Sound: idle** | Constant hooves | Short alert huffs | Low, slow breathing |
| **Sound: signature** | Galloping that gets louder | A long, rising bellow | Horn grinding on stone, then a deep grunt |
| **Rhythm** | Fast and even | Silence broken by bursts | Slow and heavy |

Rhythm matters most. Fast, broken and slow can be told apart even when several beasts act at once.

## The others

- **Vulture.** A shadow on the ground under it, smaller circles as the dive gets closer, one cry just before. The weaker the target, the lower it circles.
- **Prairie dog.** Pops up and looks around, dirt flies when it enters a burrow, quick chirps. The burrow it will come out of rustles first.

## Shared moments

| Moment | Look | Sound |
|---|---|---|
| Hit | Short freeze, knockback, dust | Dull thud, heavier with more damage |
| Crash | Shake, chips or leaves fly, dazed wobble | Crack for a tree, stone boom for the boulder |
| Slip aside | Quick lean and a dust trail | Whoosh |
| Bravery lost | A dial over the beast drains. The part just lost stays white for a moment, with the amount beside it | The hit itself |
| Bravery won | Particles from loser to winner, then a smaller dial fills over the winner | Soft rising tone |
| Break | The dial shatters and fills up again, with that side's breaks under it. Everything slows, that side staggers | Low drop, then silence |

Bravery belongs to the whole side, so each side has one dial. It jumps to whoever wins or loses some, and at the end of the round it appears between the two beasts. It stays on with **Words** switched off, because it says nothing about personality.

## Hooking into the code

`playRound()` in `game/src/rules/` returns events. Each has a `beat`, a `key` (which beast), a `side` (0 yours, 1 wild) and a `type`. Each type has a cue in `game/src/cues/handlers.js`, and no rule has to change.

| Event | When | Useful fields |
|---|---|---|
| `charge` | Any straight-line attack | `path`, `end` (`hit`, `crash`, `edge`, `open`, `blocked`), `kick`, `slips`, `target`, `dmg`, `push`, `slam`, `against` (what it was slammed into), `into` |
| `run` | Restless running | `from`, `path` |
| `walk`, `back` | Walking, backing away | `from`, `path` |
| `watch`, `bellow` | Wary, calm | |
| `horn` | Dominant at the boulder | `into` |
| `fly`, `dive`, `grounded` | Vulture | `path`, `target`, `slips`, `dmg` |
| `nip` | Prairie dog | `target`, `slips`, `dmg` |
| `taunt`, `ready`, `brace` | Your beasts following a plan | |
| `dazed`, `wait` | Nothing to do | |
| `recover` | End of round, beat 5 counting from 0 | `side`, `gain` |

`broke: true` means a side broke. On a crash it is the side that crashed, otherwise the side that was hit.

The kind of beast isn't in the event. Get it from the squad or the herd using `key`.

## Building sound

- Browsers only allow sound after the player has clicked, so audio starts with the first click.
- The sounds are synthesized, which is enough to test rhythm. To use a recording, change its entry in `game/src/audio/sounds.js`.
- Try each one in the workshop, `workshop.html`.

## The test

1. Pick **Unknown herd** and switch off **Words** in the settings.
2. Watch one full round. Write down what each bison is.
3. Repeat ten fights for each layer: movement, then body language, then sound.

Guessing blindly gets one in three. **Eight in ten after one round** is a good target. Note which pairs get confused: that says which signature needs to be stronger.
