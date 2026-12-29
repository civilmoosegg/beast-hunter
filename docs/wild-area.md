# The wild area

Where beasts are met, recognized and caught, before and between fights. Agreed with the designer on 2026-12-29, and built that same day as it is told here.

**Why it exists.** The tester found the game chaotic: the animals were hard to understand, and a fight was throwing things to see what sticks. The fight isn't the problem. It asks for something nobody has taught: placing beasts because of what you know about them. Here there is nothing to win or lose but knowledge.

**What it has to teach:** animals that look the same behave differently, always in the same way, and you can tell which one is which by watching.

## The place

| | |
|---|---|
| Field | 15 by 15, open. It is dragged around, and zoomed with the wheel or two fingers. With the keyboard, the arrows move it, plus and minus zoom, and the space bar presses in the middle |
| Animals | 20, all in the plain coat of their species |
| Species | Two at a time, ten of each. Bison and prairie dogs first. Once the three personalities of a species are caught, it moves on and the next one comes in |
| Of each personality | Three or four, so two or three others match the one you identify |
| Groups | Four, hidden. Animals of the same group are friends, and all the others are enemies. Nothing on the screen says who is with whom |
| Yours | None. Only you, in the ship |
| Never shown | Bravery, breaks, how hard anybody hits, turns, rounds |

Time never stops, except for the drumroll at the end. Every animal follows the same habits as in a fight. Four in ten are up to something at any moment and the rest graze, so the field isn't a battle, but **the one you are observing and the six around it are always awake.** Before you observe any, it is whoever is in the middle of the screen. Grazing looks the same for all, so it says nothing.

**Nobody gets stuck in a brawl.** Whoever is hurt twice is left alone from that moment, runs off, and stays out of it for four beats. Everything in a beat happens at once, and nobody waits for a long fight between others.

## Step 1. Observe

- Press on an animal and hold. The bar fills in **5 seconds**. A finger works like a mouse.
- If it moves away from under you, the bar goes down slowly, so there is time to go after it without letting go.
- When the bar is full, you are observing it. From then on the bar goes down on its own, slowly, and holding the animal again fills it back up.
- One animal at a time. Each one keeps what you have found out about it when you look away.

**An animal of a kind you have already caught shows what it is as soon as the bar is full.** Steps 2 and 3 don't happen.

## Step 2. Identify

- When the animal you are observing does something you haven't registered yet, a mark closes on it. **Tap it before it closes** and that behavior becomes a card.
- It takes a little over two seconds to close. Missing it costs nothing. It will do it again.
- **Three different behaviors** say what it is: it gets its own coat, its symbol and its name.

### What each one does

| | | | | |
|---|---|---|---|---|
| **Restless bison** | Runs | Charges | Hits back | |
| **Wary bison** | Watches, and does nothing else | Bellows | Braces | Cowers |
| **Dominant bison** | Horns a tree or the boulder | Strikes | Bellows in anger | Charges |
| **Nimble prairie dog** | Bites | Dashes and bites | Comes up from a burrow and bites | Vanishes into a burrow |
| **Territorial prairie dog** | Goes home to a burrow | Calls with a jump | Bites | Comes up from a burrow and bites |
| **Cheeky prairie dog** | Taunts | Steps aside | Travels by burrow | |
| **Finisher vulture** | Circles | Dives | Stays on the ground | |
| **Scavenger vulture** | Follows from a distance | Does nothing | Snatches | |
| **Thrower vulture** | Picks something up | Throws it | Comes down | |

- **Doing nothing counts when it is part of who it is.** A scavenger that hovers and stares is telling you something.
- Some are shared, like charging. It is the three together that name an animal.
- **How long it takes:** half of them show three within 4 to 9 beats of about 3 seconds, depending on the kind, and nine in ten within 21.
- The restless bison needed a third one, so it now hits back. That is a rule of the whole game, see [Rules](rules.md).

## Step 3. Bet

You have three tokens. Place each one on an animal you think is the same as the one you have just identified.

- **It is a bet, so nothing answers until the end.** Tap an animal to put a token on it, and tap it again to take the token back.
- The identified animal stays there with its cards, to compare with.
- With the three placed, you call it. Time stops, and the three are revealed one after another, with a drumroll.
- **Two out of three, and that kind is yours forever.** The ship takes the ones you were right about.
- **Otherwise all four run away:** the identified one and the three with tokens. They come back later, looking like any other. If you happen to observe one of them again, the cards you had of it are still there.
- A wrong token only says no. It doesn't say what that animal was.

Without looking, among the ones of its species, the bet is won 8% of the time when only two others match, and 23% when three do.

## The taze

It keeps an animal still for a while, to observe it or to put a token on it, and then takes long to be ready again: 3 beats still, and 16 until the next one, which is under a minute. Unlike in a fight, it doesn't make the animal slower for good. An animal that is out does nothing new, so it helps with steps 1 and 3 and not with 2.

## What you win

- **A kind you have caught can be used in fights.** Breaking the herd takes a squad of six, so it opens with six kinds. Other games with other sizes will come.
- **It changes nothing else.** In a fight, wild beasts of a kind you have caught still look like any other.
- You can come back whenever you want.
- For whoever has played before, a setting makes every beast available. It wasn't in the plan: without it, whoever already plays would lose their beasts.
- **Whoever has fewer than six starts here,** and the start screen shows the ones that are missing as shadows.

## On the screen

The panel at the bottom is the one from the fights, with other things in it: the bar, the cards, the tokens and the taze. On the map there is only the ship and its light over the animal, the mark that closes, and the tokens. On top, the nine symbols, lit as they are caught.

Until the first kind is caught, a line of a few words says what to do now, and until the first time you observe one, an animal shows the gesture: press, and stay. After that there are no instructions.

## Where it is in the code

| To change | Edit |
|---|---|
| How many animals, groups, the taze, the tokens | `WILDS` in `game/src/rules/field.js` |
| Which behaviors give a kind away | `game/src/rules/traits.js`. Each needs its words in `TRAIT`, and its picture in `game/src/ui/acts.js` |
| How long to hold, and how fast the bar goes down | `game/src/core/gaze.js` |
| How long the mark waits, and the drumroll | The top of `game/src/wild.js` |
| What everything in a beat looks like at once | `game/src/cues/roam.js` |
| The mark, the tokens, the lights | `game/src/view/signals.js` |
| What is remembered between visits | `game/src/core/journal.js` |

## To find out by playing

- Do they understand that they have to hold, and follow?
- Do they look at what the animal did, or only at the mark?
- **In step 3, do they watch before betting?** That is the whole point.
- Do they recognize the same beasts later, in a fight?
- Is 20 too many? Is it still chaotic?

## Later

- A last round before the fights, small, that teaches placing, the order, bravery and breaks.
- Other games with other goals and team sizes.
- The journal: the cards of every kind you have caught, to look at whenever you want.
