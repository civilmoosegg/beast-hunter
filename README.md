# Beast hunter (working title)

A single-player, turn-based monster-catching game about understanding beasts.

> Every monster is a mystery once, and a tool forever.

You meet a beast you don't understand. You study how it behaves, work out what this fight asks of you, beat it, and catch it. It never becomes a puppet: it keeps its nature, and now you can count on it.

**[Play it in the browser](https://civilmoosegg.github.io/beast-hunter/)**

## Where to start reading

| Document | What it covers |
|---|---|
| [**Decisions so far**](docs/decisions.md) | Everything settled, on one page. Start here |
| [Vision](docs/vision.md) | The feeling we are chasing and the pillars that protect it |
| [Core loop](docs/core-loop.md) | What the player does, from one round up to a whole area |
| [Combat](docs/combat.md) | Bravery, breaking, actions, and how a round plays out |
| [The map](docs/map.md) | Hexes, terrain, and how each beast moves |
| [Rules](docs/rules.md) | Exact rules and numbers of the game today |
| [Visual and sound cues](docs/cues.md) | How each beast should look, move and sound |
| [Win conditions](docs/win-conditions.md) | How each fight can ask for something different |
| [Game modes](docs/modes.md) | What else to do with your beasts. The training is built, the rest is planned |
| [Beasts](docs/beasts/README.md) | Behaviors, catching, control, and the beast template |
| [The plains](docs/areas/plains.md) | The first area: fight mix, order, and boss |
| [Bison](docs/beasts/bison.md), [vulture](docs/beasts/vulture.md), [prairie dog](docs/beasts/prairie-dog.md) | The beasts of the plains |
| [Next steps](docs/next-steps.md) | What to test next, and the open questions |
| [Parked](docs/parked.md) | Good ideas that wait their turn |
| [References](docs/references.md) | Games we compared ourselves to, and what we took |
| [Log](docs/log.md) | How the design got here |

## What else is here

- `game/`: **the game.** Double-click `play.cmd` to play. [Its notes](game/README.md) explain the modules and the workshop for animations and sounds.
- `prototypes/03-hex-map/`: the prototype the game started from. The rules have changed a lot since.
- `prototypes/02-squad/`: the same beasts face to face, with a break fight and a survive fight.
- `prototypes/01-three-moments/`: the first playable duel. It uses the older attack and defence rules, not the current direction.
- `tools/balance/`: simulators for that prototype. See [its notes](tools/balance/README.md).

Prototypes are throwaway. Each one answers a question, then stays as a record.
