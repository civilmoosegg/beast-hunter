# Visual and sound cues

**Goal:** know which bison is which from how it moves, looks and sounds, with no label. All of this is built in `game/`, with synthesized sounds. The designer likes how it sounds and its pace. Whether it is enough to recognize a bison has not been tested yet.

## What we want to learn

Are the behavior patterns enough on their own, or do they need cues? So cues are added in layers, and each layer can be switched off:

1. **Movement only.** Body language and sound switched off in the game's settings. All bison then stand and move alike, as in prototype 3.
2. **Body language.** How it stands and how it prepares to act.
3. **Sound.**

If layer 1 is already enough, the others are there for feel and don't need to carry information.

## Principles

- **Every cue comes from the personality.** It is never a color, an icon or a name. Only the ship says a name, once you have investigated.
- **Each beast wears a small symbol at its feet,** for what it does. The dark letter of a wild one becomes the symbol of the name you gave it, with a question mark, and in the ship's colors once it is certain. Its whole name opens beside it when you point at it, tap it or reach it with the keyboard.
- **Announce before acting.** A cue is useful if it comes early enough to change your next placement.
- **One strong signature each.** Three clear ideas beat ten subtle ones.
- **Sound is never the only source.** The game must be readable while muted.
- **Your beasts and wild ones share the same cues.** Living with your restless bison teaches you to recognize a wild one.

## The three bison

| | Restless | Wary | Dominant |
|---|---|---|---|
| **Signature** | Never still | Always watching | Owns the place |
| **Idle** | Shifts its weight, paws, turns around | Head high, ears flick, turns to face the nearest threat | Head low, slow and heavy, stands square |
| **Moving** | Fast gallop, dust all along the line | Short quick steps, stops to look back. Once its brace breaks it bolts, low and with its tail tucked | Slow walk, never hurries |
| **Before acting** | Barely any warning, one hoof scrape | Lifts its head before each bellow | Works itself up for a whole beat, horns against a tree or the boulder. Then rears up |
| **When its attack or defense fails** | Turns at once and runs again | A startled jump, then curled up: head hidden, eyes shut, trembling, with a quick look now and then | Reels from a brace |
| **After a round without hurting anybody** | | | Enraged: roars at nobody with its head up and stamps twice, or only bellows like a wary one if you aren't certain of it. Until its next round is over it trembles, glares and paws |
| **Sound: idle** | Constant hooves | Short alert huffs | Low, slow breathing |
| **Sound: signature** | Galloping that gets louder | A long, rising bellow | Horn grinding on stone, then a deep grunt |
| **Rhythm** | Fast and even | Silence broken by bursts | Slow and heavy |

Rhythm matters most. Fast, broken and slow can be told apart even when several beasts act at once.

## The others

- **Finisher vulture.** A shadow on the ground under it, one cry just before the dive. The weaker the other side, the lower it circles.
  - **Where its number comes from:** right before it strikes, the ground goes dark and time almost stops. A dial over whoever is about to be hit runs from full down to the bravery its side has left, and each notch it passes flies to the finisher's red plate, which grows by one. It ends on what it is going to take. (`view/sum.js`)
  - **After landing it,** it keeps low with its wings around it and looks over its shoulder, and flaps away from everybody.
- **Scavenger vulture.** Walks with short, hurried steps, and stares at whoever is closest. Flutters over whatever is in its way. Hisses as it darts in.
- **Thrower vulture.** Picks through whatever lies around, then looks up. It takes off with a stone or a branch in its claws and beats slow and deep while it carries it, so there is a whole beat to see it coming. What it throws whistles on the way down.
- **Cheeky prairie dog.** Hops from foot to foot. To taunt, it turns its back, shakes its tail, spins around and jumps, with a mocking nya-nya. A wild one only yips until you are certain of it.
- **Territorial prairie dog.** Stands tall and still on its burrow, stamps and stares. Works itself up with a jump-yip, like real ones do: head back, paws up, off the ground. Its yip is lower than a chirp.
- **Nimble prairie dog.** Pops up and looks around, dirt flies when it enters a burrow, quick chirps. The burrow it will come out of rustles first.

## The ship

You, in person: a small alien in a saucer, above the plains, whenever it is your turn. It leaves while the beasts act.

- **Look:** violet and a cold blue light, rounded, glowing. It is used for the ship, its tools, the frames around what they can be used on, and the symbols that are certain. Nothing else in the game may use it.
- **Sound:** pure tones that glide and wobble, with a buzz inside and never any noise. Everything on the plains has noise in it.
- **The round stops:** the ship flies in, and over two seconds time winds down until it almost stands still, while everything turns violet. Both are the same movement, and the sound glides down with them. You can already choose while it happens. The beasts are always halfway through some small movement of their own, dust hangs in the air, and what they sound like comes out low and long. Whoever the ship works on wakes up. The rest go on when it leaves. (`SLOW` in `view/world.js`, `WINDS` in `view/visitor.js`)
- **Everything turns violet, the beasts too.** Only what the ship is pointed at, or working on, keeps its own colors, whether it is a beast, a tree or the boulder. Symbols, numbers and whatever is the ship's stay bright.
- **In a stampede the ship is broken,** so the alien is out of it, on a disc that floats, and works with a tool in its hand. Time winds down in one second and never quite stops. ([The stampede](stampede.md#the-rhythm))
- **Any tool:** what it can be used on is framed. The ship flies over to what you chose, and works from right above it.
- **Investigating:** you press the tool, tap a beast, and a small picture of each kind appears beside it, in its own coat and with a sign of what it does: arrows for charging, waves for calling, a burst for striking. The one you press stays there under a cone of light while a ring goes over the beast twice. Then its name comes up in a violet pill.
  - **Right:** your picture lights up with a tick, the alien hops with its eyes closed, and bravery flies to your side.
  - **Wrong:** your picture goes gray under a pink cross, the light turns pink and stutters out, and the sound buzzes down twice. The right picture lights up, and the 3 bravery you didn't win are under them, crossed out. Pink is only for this.
- **Taze:** a whine that climbs, and lightning down a narrow light. The beast flashes and stays dazed, with sparks on it, until the round ends.
- **Pull and lift:** the light takes it off the ground, humming, and carries it to where you said. While you choose, every place it could go has a small light, and a see-through copy shows it there. A tree loses leaves, and the boulder lands with a boom.
- **Farther, or not as far:** a violet pill with arrows, »+1 or «−1, next to the symbol of the beast for the rest of the fight. It is on its card too.

## The wild area, at once

In a fight, anything that matters gets the stage to itself. With 27 beasts that is far too slow, so in the wild area **everything in a beat happens at the same time,** and each one waits only for whoever it is dealing with, and for its place to be empty. `game/src/cues/roam.js` performs the same cues with some things taken out, because they would say what the player has to find out:

- No bravery, no breaks, no red plates, no bubbles from a bellow to its friends, and no colored rings on the ground.
- The camera never moves by itself, except for the answers. Time never slows down but for them, and for the name of a step.
- Only the one being observed says a word when it acts, and it is heard in full. The others are quiet, and those out of view are silent.
- Some things only happen here. **What the idle ones do** is the same for a whole species, with body language on or off: eating, standing, strolling, and sleeping, which can be read by its closed eyes and a Z that floats up. A prairie dog goes down a burrow and only its head is seen, and vultures come down and take off again. **Running off** after being hurt twice. And **coming in and leaving,** at a walk, or running if a bet was lost.

The ship's part, all in its colors:

- **A step begins:** a slanted dark violet band flies in from the left across the middle, with a gust and two notes, a gleam crosses it, and it leaves to the right with the wind behind it. When a finger is on the animal it is a small sign right above both, in the light of the ship. With the animations of the system switched off it is one plain slide, because it still has to be seen coming. Time almost stops for everybody meanwhile, also for whoever the ship is over, and nothing turns violet.
- **Holding:** a ring around its feet fills while the ship's light gets stronger. A thin white ring on another one: it is about to take its place.
- **The one that ran out:** a violet shadow that breathes, and a violet arrow at the edge of the window when it can't be seen.
- **Somebody comes in:** a blue arrow on the border that points into the field. Out of the window, it is at its edge and points there.
- **Something new:** a disc with an eye, and a circle that closes on it. Tapped, it bursts with three rising notes.
- **Identified:** its own coat, its symbol and its name.
- **The tokens arrive:** the name of the last step has three chips in it. They jump out of it, spin down to the panel one after another, and land with a clink. Then a dotted ring turns around every animal they can go on, for a second.
- **A token:** a chip with that symbol, over its head, and one less in the panel.
- **The answers:** dusk falls at once, in one second instead of two. The ship has its own clock, so whoever was in the middle of something stays there, almost still, and goes on afterwards. For each one the camera goes there, the chip spins with a drumroll that climbs, and the last takes longer. Right, and it shows its coat. Wrong, a pink cross and nothing else.
- **Caught:** a light takes up the one that was identified, and nobody else. The ones with the right tokens stay, in their own coat.

## The steps of a fight

A band crosses the screen from left to right with the name of the step, in the colors of whose step it is. It moves like the one in the wild area. They run in real time, whatever the speed of the fight, and a tap skips them. `game/src/ui/steps.js` shows them, and `game/src/fight.js` says when.

| Step | Look | Sound |
|---|---|---|
| The goal, once | "Beat the herd" over a dark screen. Three hits take their bravery down, a bison charges and takes it all with a dot, and the herd runs off as the other dots go. Then their bar flies to its place on top | A small thud for each hit, and a crack and a boom for the big one |
| Placement | Earth and gold. The first time it also says "Tap to place" | Whoosh |
| Fight! | Red and white, and the word swings like a bell. The round waits for it | A bell, struck twice. **In a hard fight, three slow blows on a big drum,** each harder than the one before, and the word beats with them |
| Your turn | The ship's violet and light blue, because it is you in person. The first time it also says "Pick one" | The ship's, the same as a step of the wild area |
| Round over | Light, with dark lines. It stops in the middle, moves up a little, and the cards drop out from under it, so the eyes don't have to go anywhere else. On each card a dot is used up. Whoever has none left turns dark and lies down, under a moon. Then the plates come out: the red ones for harder hits and anger, and the pill for how far it goes | Whoosh, or in a hard fight three blows of the drum that go away. A tap for each dot, a breath for whoever lies down, and a stomp for each card with plates |

## The training

The same as a fight, with these on top. What is decided about it is in [Game modes](modes.md#the-training).

| Moment | Look | Sound |
|---|---|---|
| The dummy | The ship's: violet, glowing, round, on a spring. The ship brings it down the first time | The ship arriving, and a boom |
| Its turn | It stretches, signals or spins once, a different one each beat. Tazed, it spins twice and sparks, so it can be seen that it had nothing to lose | Whoosh, or an electric snap |
| The one that spars | It digs its way up at the edge of the map, in red like a wild one | Dirt, and a yip |
| The first three rounds | Everything darkens a little, and a warm light follows the one that plays. Its cards of the wild area light up as it does each thing | Each one's own |
| Because of somebody else | Both cards together with a plus between them, and what it was worth | |
| The order | It is built after placing, with the beats, slowly in rounds 1, 4 and 7. Each portrait turns into what that one did, with what it was worth. Only one turn is in the middle, and the strip slides to the next as it begins | Taps |
| Swiping the order | Only when the game has stopped. The strip follows the finger and stops at a turn. A tapped symbol gets a gold ring, and its card does it again under it for two seconds. The first times a round is over, the strip moves a little by itself | A tap for each turn, and a blip |
| Damage and bravery | A number in the ship's colors, and a bar with a gold number | |
| Round over | Each animal with its five beats, under the strip, and then both numbers go up. The button waits until they have been counted | Taps, and a coin |
| The end | How much each one did, damage plus bravery three times, and one big number | A coin |
| Investigating it | Something moves inside, the lid opens, and a pale prairie dog looks out, jumps and is gone down the farthest burrow. Nobody explains it | The alien's surprise, a yip and dirt |

## The match at the dummy

The same as a fight, with these on top. What is decided about it is in [Game modes](modes.md#the-dummy).

| Moment | Look | Sound |
|---|---|---|
| What it is about, before the first one | Both teams hit the dummy, a bellow wins bravery, both add up to one number, and the shot takes 5% of it. Then the two scores fly to their places and glow three times | A blow for each, the bellow, the shot |
| The dummy | Nobody's: pale, on three legs, with one pink eye that shoots. Each foot is on one of the places it takes up. It squats before it jumps, and turns see-through when somebody is behind it | A boom when it lands |
| What it is going to shoot | While placing, only a pink sign over its head with the shape. In the ship's turn, the ground it covers, with −5% over whoever is in it | |
| The taze in hand | The shot swings from where it was to where it would go, and turns into the ship's color | Whoosh |
| The food in hand | Berries fall on yours again and again, what each has goes up, and so does the score, with how much under it | Two soft notes |
| A hit, in points | A white number beside the dummy, with a blue edge for yours and a red one for the rival's, and next to it, at the same time, a smaller yellow one with the bravery of the same blow, and a darker edge. The more points, the bigger it is. From about 10 on the screen shakes and bits fly. Up to three of each team, one over the other | A blow that gets deeper, with more notes going up over it |
| A hit with food | The number comes as it would have been, the berries fly from the animal into it, and it grows where it is and turns light blue, or orange for the rival. The yellow one stays the same | The blow, and then a coin and a bigger one |
| The shot hits somebody | −5% in pink over each one. Then the score of that team flashes, with the whole percentage under it, and goes down little by little | The blow, and something lost if it had food |
| Round over | One bar, blue from the left and red from the right, where both scores push each other. How much of each is bravery is a gold strip along the bottom. Under it, what each team did, won and lost in the round, and then the cards as in a fight. Three and a half seconds, and a tap skips it | A blow, taps, and a breath if somebody rests |
| The last round | A red band that beats, with two meals, and the round number glows until the end. Once everybody is placed, both ships drop them | Three drums, and two notes for each meal |
| The end | Two bars fill round by round, the bravery in gold from the wall and the damage after it, with what food was used and what the shots took under them. Then the totals roll like drums until they stop | It gets louder with every round, and ends in drums and a boom |

## Shared moments

| Moment | Look | Sound |
|---|---|---|
| Whose each beast is | A white ring for yours, and a red one with a red glow around the whole beast for the herd. In the wild area nobody has either | |
| Hit | Short freeze, knockback, dust | Dull thud, heavier with more damage |
| Brace holds | It turns to the attack, rears, and stomps down low and wide with its horns first. It slides back a little and heaves the attacker off. Pale ring, and the attacker reels. It stays planted until its next move | Knock of horn on horn |
| Brace worn out | The last one it can hold. The same, and then "Brace gone" under it, and it stands up again. It isn't scared | Knock of horn on horn, and a crack |
| Brace breaks | Startled jump back, and it comes down curled up. It stays like that for the rest of the round, also when it is hit again | Crack |
| Crash | Shake, chips or leaves fly, dazed wobble | Crack for a tree, stone boom for the boulder |
| Clash | The same as a hit, on one of its own, with "Own side!" over it | The same as a hit |
| Hits harder from now on | **A red plate with claw marks,** and how much. It never uses the dial, and no particles fly, because no bravery changes hands. A wild one that works itself up shows the plate without a number, and a prairie dog only once you are certain of it | The call or the grinding that caused it |
| Provoked | Head up, then low and glaring, steam, and it paws until it charges. A prairie dog drops on all fours and shakes, a vulture stretches its neck and half opens its wings | Snort and a stomp, a yelp, or a cry |
| Slip aside | Quick lean and a dust trail | Whoosh |
| Slip a dive | It leaves too late: the dive lands for half, and then it is gone. The plate says the whole dive and the dial what is lost. "Dodged" goes under it, because the dial is above | Thud and whoosh |
| Worked up | Breathes harder and faster, with more steam, until it attacks. It lasts between rounds. Yours also keep a small plate at their feet, which swells as they strike and is gone. Wild ones don't | Heavier breathing |
| How much more or less its kind does in this fight, once you know | **A pill in the ship's colors, beside its symbol** and on its card: claws and +1, −1 or =. For the wary bison, the waves of its call instead of claws, because claws never mean bravery. All of its kind that you are certain of wear it. The moment you find out, the same pill appears big over it | The same as when you find out what it is |
| A bellow from a wild one you aren't certain of | **The same for a wary one and for a dominant one that gets enraged** (`cry`, in `game/src/body/bison.js`): head up, waves, and "Bellow!". No particles, no dial. If it gave bravery, the number on the bar goes up without a flash | The same long bellow |
| A wary bison gets its brace ready, on beat 1 | It stomps down with its feet far apart, and stays low until it bellows or walks. **Only yours, and one you are certain of.** Any other lifts its head and stands there, as it does when it rests | A stomp and a huff |
| Several bellows in a row | **A chorus:** each starts a third of a second after the one before, while that one still goes on. They only give bravery, so there is no blow to miss. (`CHORUS` in `cues/index.js`) | The calls on top of each other |
| A call from a wild prairie dog you aren't certain of | **The same for a cheeky one that mocks somebody and for a territorial one that works itself up** (`yip`, in `game/src/body/dog.js`): head back, a jump, waves, and "Yip!". No red plate, and whoever is mocked doesn't show it. What comes next tells them apart: somebody charges it, or its bites are harder | The same yip |
| "Rally!", from yours or from one you are certain of | Golden particles go from the wary bison to each friend that hears it, and only they take heart. That side's bar goes up by as many. With the bar full, only the bellow. **Nothing else in a fight uses these particles.** **It never shows the red plate,** because it never makes anybody hit harder | The bellow itself |
| Breaks add up | A tab under the herd's bar: the same red plate and "+2". It stays for the rest of the fight | |
| The herd answers a break | All of them rear up with the red plate and how much, and so does the tab under their bar | Each one's own |
| All of a boss's beasts learn something | When you place again, all of them do it at once: they paw the ground, or plant their feet, with the word. From then on the tab under their bar has its sign: an arrow, or a shield | Hooves |
| Another one joins | It walks in from outside the map while you place, with the next letter | Hooves |
| Being broken teaches you something | That beast gets its symbol in the ship's colors, and its own coat, like when you investigate it, because it is just as certain | Bright, the ship's |
| A side that has just broken | **A shell of two pale rings closes around each of them,** the same whatever they are. At the end of each beat the outer one bursts, so what is left can be counted. A tab under their bar, with a shield, has a dot for each. If the round ends first, they still have it while you place | Two hard clacks as it closes, and a chink for each layer that bursts |
| Something hits a protected one | Its shell fills with light and swells, with "Protected" | A knock |
| Bravery lost | A dial over the beast drains. The part just lost stays white for a moment, with the amount beside it | The hit itself |
| Bravery won | Particles from loser to winner, then the same dial over the winner. The part just won is white before it fills up | Soft rising tone |
| You break them | **It happens to the side, so it is said on its bar, and it stops everything.** The screen loses most of its color, except for a green sign that grows out of their bar with the breaks they have left. The picture holds still while the sound climbs. Then the sign bursts and all of them reel at once, with the whole map in view | A roll that gets louder and faster for half a second, and a bright, sharp burst |
| They break you | The same in red, over your bar, with no wait: it falls at its biggest and slowly sinks | The sharp hit comes first, and three echoes sink and fade |
| A fight ends | **The side that lost runs off the screen,** each one to its closest edge, and the vultures fly off. **The one that won celebrates where it stands,** each in its own time: a bison rears and bucks, a prairie dog jumps and spins, and a vulture opens its wings and bobs. After a win, yours have the map to themselves for about two seconds. Then the result comes up and the map moves over it, so they are still seen | Snorts, chirps and cries, over the tune of winning or losing |
| Whoever a charge or a dash would hit | While you place, **the beast's own shadow runs ahead of it up to them,** raises some dust, waits and fades, every 5 seconds and one after another. Dark for yours, red for a wild one you are certain of. A small arrow at its feet says each way it can go, brighter where somebody would be hit | |
| Brambles | While you place, each waits where it will come in, bouncing on the spot, with **a small light arrow that points the way it will go.** As the round starts they bounce across the map in a straight line, one bounce for each place. **The shadow stays on the ground,** and they squash and raise dust where they land. **One that takes root sinks, spreads and grows long canes,** so it can't be taken for one that rolls | Rustle, and dirt when it takes root |
| The wind | It carries the brambles, so **each one has a current of its own, along its way:** a few light lines and grains of sand while it waits, and a strong gust that gets there just before it goes. Some lines curl. None of it is seen with reduced motion, because the arrow says the same | A gust that swells and howls a little |
| A bramble hurts somebody | Leaves and twigs fly, a flash and a ring, and the dial drains. No particles, because nobody wins it | Rustle and a soft thud |
| A bramble breaks | On a brace, a tree or a boulder: twigs everywhere. The brace says "Blocked!" | Crack |
| A stampede crosses a fight | While you place, **the same red band with arrows as in the stampede** shows where they will run, and the first of them wait where it begins. They have the wild coat but no red glow, ring or letter, because they aren't the herd's. As the round starts they run along it, those behind keep coming, and whoever is hit flies out of the lane. A column that meets a tree or a boulder stops there. Then the last ones go by and fade | Four deep bellows when it shows, hooves, a heavy thud for each hit |
| A nimble prairie dog leaps over one | High up and down in the same place, with "Dodged" | Whoosh |
| Whose turn it is | A portrait of everybody on the bar on top, in the order they act. Whoever acts grows, with an arrow under it. The first time each one acts, and again after the round stops, no two of those with a place move at once. A wild one has the place of the name you gave it, on a red ring, and the ship's colors once it is certain. One without a name is a "?" after the line. When something is found out, it changes and slides to its place at that moment | |

The two breaks can be told apart without color: green is dark on light and red is light on dark, each one is on its own side of the screen, and one grows while the other sinks. They last the same at every game speed, because the sound does. With **reduced motion** on in the player's system the sign only fades in and out, already at full size, and the color still goes away.

Bravery belongs to the whole side, so each side has one dial. It jumps to whoever wins or loses some, and at the end of the round it appears between that side's beasts. In a demo there are no bars, so there the dial shatters when a side breaks. It stays on with **Words** switched off, because it says nothing about personality.

## Hooking into the code

`playRound()` in `game/src/rules/` returns events. Each has a `beat`, a `key` (which beast), a `side` (0 yours, 1 wild) and a `type`. Each type has a cue in `game/src/cues/handlers.js`, and no rule has to change.

Any event also says how things are after it: `pool`, `breaks` and `might`, what breaks have added to every hit of each side. The one that breaks you has `shows` too, `{ key, kind }`: the wild beast you now know for certain. With `shift` as well, you already knew what it is, and now you know how it differs.

| Event | When | Useful fields |
|---|---|---|
| `charge` | Any straight-line attack on the ground. Any beast that attacks can do it when it is provoked | `path`, `end` (`hit`, `clash`, `crash`, `edge`, `open`, `blocked`), `slips`, `target`, `dmg`, `push`, `slam`, `against` (what it was slammed into), `into`, `aside` (who was in the air right above where somebody ends up, and flaps out of the way meanwhile) |
| `run` | Restless running | `from`, `path` |
| `walk`, `back` | Walking. Bolting back to its own, or a finisher getting away once it has landed its dive | `from`, `path` |
| `watch`, `bellow` | Wary | `heard`: who of its own is close enough to hear it. `heal`: the bravery its side wins, 0 when it can't have more. `ready`: it gets its brace ready, on beat 1 |
| `horn` | Dominant working itself up | `worked`: how many times it has. `boost()` says how much harder it hits. `into`: where the tree or the boulder is, and `on`: which of the two. A `charge` that crashes has `on` too |
| `strike`, `nip` | Attacks in place: dominant, prairie dogs | `target`, `dmg`, `gain`. A bite from another burrow adds `from` and `out`, and a dash before it adds `from` and `path`. Bites come in twos, one event each: the first has `more` and the second `again`. A cheeky one's only bite has neither. `worked: 0` when it spends what was built up |
| `refill` | The end of a beat, for a side that broke on an earlier one and is still protected | `side`, `heal`. It has no `key`. Every event also says what each side still has to get back, in `safe`, and a hit that a protected side shrugs off has `immune` and no `dmg` |
| `enrage` | A dominant one that landed no attack in the whole round, at the end of it, beat 5 counting from 0 | None. Over a wild one that isn't certain it is the same as `bellow` |
| `peck` | Scavenger's snatch, always right after the hit that caused it, so one after each bite | `target`, `dmg`, `gain` |
| `counter` | The restless bison kicks whoever just hurt it from beside it. It turns its back first. Out of turn too | `target`, `dmg`, `guard` |
| `chatter` | Territorial prairie dog working itself up | `worked` |
| `taunt` | Cheeky prairie dog, twice a round, after running there in the same beat | `from`, `path`, `target` |
| `tunnel` | Cheeky prairie dog travelling by burrow | `from`, `out` |
| `rise`, `drop`, `land` | Thrower vulture taking off, throwing, coming down | `from` (the tree or boulder), `target`, `dmg`, `slips`, `path` |
| `fly`, `dive`, `grounded` | Vultures in the air, and the finisher. `grounded` is one that stays where it is | `path`, `target`, `slips`, `dmg`. `whole`: only when it is slipped, what it would have taken. `sum`: what a dive is made of, `base` and `more`, 1 for `each` so much that is gone from `full`, `most` at the most, and what is `left` |
| `roll` | A bramble crosses the map as the round starts, or is stepped on. It has no `key` | `bramble`: which one. `way`: the places it goes through, none if it was lying there. `hits`: who it met, `after` how many places, with `target`, `dmg`, `broke`, and `leaps`, `guard` or `immune`. `end`: `out`, `crash`, `held` or `root`. `into`, `on`: what broke it. `at`: where it was stepped on |
| `overrun` | A stampede crosses the map as the round starts. It has no `key` | `lane`: where, see `rules/lane.js`. `start`: where the front begins. `moves`: for each column, how far it gets, `to`, and `into` and `on` if something stops it. `hits`: who it met, in order, with `target`, `from`, `to`, `dmg`, `guard`, `broke`, and `burrow` or `immune` |
| `dazed`, `wait` | Nothing to do | |
| `idle` | The dummy's turn, in the training | `how`: `stretch`, `signal`, `spin`, or `fizz` when it is tazed |
| `scan` | You investigate, at the start of beat 3 (2, counting from 0) | `target`, `as` (what the player said), `kind`, `right`, `gain`. It has no `key`. When what it is was already certain there is no bet, so only `target`, `kind` and `shift`: how much more or less it does. The light goes over it once instead of twice. **No other event ever says it** |
| `taze` | You daze a wild beast, at the same moment | `target`. A `land` comes right after if it was in the air |
| `pull` | You move one of yours | `target`, `from`, `to` |
| `haul` | You move a tree or the boulder | `target`: which one, in `s.solids`. `from`, `to`, `on` (`boulder` or `tree`) |
| `cheer` | You have nothing left to use, so the round goes on without stopping. The ship flies over your beasts, with nothing going dark, and its lights reach each of them | `gain`. It has no `key` |

`guard` says what a brace did: `held` or `broken`. `spent`: it held, and that was the last one it could. A bite with `out` goes under it, so it never has one. `might` says how much breaks add to each side's hits after the event.

`broke: true` means a side broke. On a crash or a clash it is the side that charged, otherwise the side that was hit.

The round is played in two halves, because it stops for the player: `opening()` gives the first one, and `playRound()` with what the player decided gives all of it. The first half is always the same in both.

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
