# Design log

Newest at the bottom.

## 2026-12-28

**1. The starting worry.** The genre is crowded and new creatures feel like knockoffs. Decision: be distinct through rules, not creature art.

**2. Three combat ideas.** Turns split into three moments, paradigms at army scale, and a bravery pool that builds one big hit. The first and third fit together. The second became a different, larger game.

**3. Prototype 1.** A duel of three attacks against three defences, with a wild beast that follows a hidden habit.
- A regular attack had no use until defenders got a strike it could beat.
- Openings won 85% against random play, and fights could stall. Both were adjusted.
- "Wait for more information" was cut because waiting never told the player enough.

**4. Playtest.** Engaging quickly, but hard to follow mid-turn. High bravery led to one-hit defeats and a cycle of heavy and parry. The reveal was slowed down and shown on the arena, bravery got a cap, and parry took half.

**5. Second playtest.** Better, with a constant back and forth. Halves felt odd next to fixed numbers, and no lead ever felt like power.

**6. Tested in simulation only.** Tokens were clean but too predictable. Costs as stakes worked once defending was no longer free.

**7. Step back to feeling.** You could find an opening but not build one. It played like a sword fight, and the balance work was answering a multiplayer question. Decision: choose the feeling first and let the mechanics serve it.

**8. Three genres compared.** Hunting as the challenge, cards as the method, catching as the reward.

**9. The unknown without the exhaustion.** Two or three behaviors per beast, hard once and quick afterwards. Beasts keep their identity and are never fully controlled.

**10. Bravery alone.** No HP, no MP, no item counts. The three moments move up to become slots in a round, to be tested.

**11. Win conditions as identity.** Each area has one, drawn from its animals' temperament. Regular beasts teach it and the boss twists it.

**12. The plains come first.** Bison, survive eight rounds, and a mix of 60% regular, 30% survive and 10% boss. Actions and costs are parked.

**13. Behaviors are personalities.** A behavior is a set of habits, not a single move. The bison got three: restless, wary and dominant. Instead of choosing actions, the player picks a plan and watches the behaviors collide. This brings back the paradigm idea from the very beginning, at a smaller size.

**14. One personality per animal, and a squad.** Each individual has one personality for life. You own many beasts and bring a few to each event, so preparation is part of the fun. The vulture hits harder the less bravery you have, and the prairie dog evades and lands many small hits.

**15. Prototype 2.** Six beasts, bring four, field two. Simulations changed the rules before anyone played:
- Luring charges into the boulder won everything, and staying clear made surviving trivial. Repeating a plan now lets the wild side see it coming.
- Evasive squads were best at both goals. A limit of eight rounds on break fights, and wild beasts that catch their breath, made aggressive squads the better answer there.

**16. From face to face to a map.** Prototype 2 felt fresh and distinctive, and seeing beasts and obstacles on both sides was the best part. So the beasts now move on a hex map, for five beats instead of three. Distance, obstacles and the herd became real instead of described.

**17. Prototype 3.** The same six beasts on a 9 by 7 hex map, break fight only. A charge that misses keeps going, which turned baiting into something you do with placement. Holding was too safe, so a restless bison kicks through a guard and a repeated Hold no longer protects.

**18. Handover to code.** Prototype 3 keeps getting better. Decisions, rules and a cue plan were written down in one place. The next question is whether behavior patterns are enough to identify each bison, or whether body language and sound have to help.

**19. The game begins.** Prototypes answered what to build, but the feel needs the real thing. The game now lives in `game/` and runs in the browser, which gives the fastest feedback.
- The rules are those of prototype 3, split into modules. A test plays 3,000 random fights through both and compares every event.
- Each personality got its body language and its sounds, following the cue plan. Body language, sound and words can be switched off one by one.
- A workshop page plays any movement or sound on its own.
- The text of an attack now appears when it lands. Before, it gave the result away first.
- Not tested with players yet, so whether the cues are enough is still open.

**20. First look at the real game.** The sounds make sense and the pace feels like a fast auto-battler without the randomness. The flat art was a placeholder and is now the style until further notice, and phones are part of the plan. Bosses wait: how rounds play comes first.
- Nobody can watch the bars and the fight at once, so bravery now appears on a dial where it is won or lost.
- The layout was fixed for phones held sideways, where the bars and buttons left little room for the map.
- Measuring placement showed it matters almost as much as the plan, and that your own wary and dominant bison never use their signature move.
- The project is now tracked with git.

**21. Beasts stop taking orders.** With plans, every beast on your side acted like a soldier and lost its identity: your own wary bison never even bellowed. So plans are gone, and yours act exactly like wild ones.
- The first replacement, boosts that some bison beat, only worked for bison. Weaknesses now belong to the actions instead, so they work for any animal: a charge misses evasion and breaks a brace, a strike in place can't be evaded and a brace stops it.
- Eighteen invented animals were tested in a throwaway copy. Attacks in a line won everything until charges needed a run-up.
- The wary bison became pure support, the dominant one strikes in place, and the vulture got two personalities: finisher and scavenger.
- In that same trial, your own bison could be told apart from one round of actions 95% of the time, up from 64%.
- The test that compared the game with prototype 3 was retired. New ones play thousands of random rounds and check that no event breaks a rule.
- Not balanced on purpose. That waits for more behaviors.

**22. A useful scavenger and a second prairie dog.** Playing the action rules showed that the new moments read well, but the scavenger was too slow to matter against anything that runs.
- It no longer lands and pecks. It hovers within reach and adds a hit whenever something near it is hurt, outside its own beat, so speed stopped mattering.
- The second prairie dog became territorial: it guards every burrow and works itself up while nobody comes close.
- The territorial one first bit only around the burrow it was on, which made it as slow as the old scavenger. Coming out of any burrow nearly doubled its bites against the hardest herd.
- Placement turned out to decide about twice as much as which beasts go in, even though the screen says almost nothing about it. That is the next thing to solve.

**23. Three against three, and two beasts that need company.** Support, territory and combos need more than two beasts on the map, and with four in the team, resting could force a pair that did nothing.
- Three a side, six in the team. Line-ups that get nowhere went from 33% to under 5%. Resting stays, and each card shows how many rounds a beast has left.
- With a quarter more bravery on both sides, a casual player won almost every fight. The herd got 35 bravery, a fourth break and 2 more damage, for about 65%. Bravery alone made fights run out of rounds.
- The finisher's dive became a share of the missing bravery. With a fixed amount per point, a bigger pool made it far stronger.
- The cheeky prairie dog turns charges against the herd. For that, a charge that misses can now hit one of its own.
- The thrower vulture is the first attack from a distance. It is an attack in a line, so it opens braces, which until then only the restless bison and the finisher could do.
- The plan for boosts is to be decisive, and that is why the fight without them is harder now.

**24. The preparing step speaks.** Choosing where to stand was already the biggest decision, and nothing on screen said so.
- Your beasts are placed again every round, with see-through ones where they were before.
- The map shows the first move, the good places and the reach of the beast in hand. The reach is a border and not a fill, so it can be read on top of the orange of a possible charge.
- It shows one beat, as if the herd stood still. With random places that comes true 73% of the time, and what breaks it is always something that moved first.
- The preview never looks at what a wild beast is. The cheeky prairie dog's first move is left out because it depends on who charges.
- Bellows and working up already lasted between rounds, but only the rules knew. Now they show. On a wild beast, working up shows only in its body.
- No round plays out differently: 11,827 rounds compared with the version before gave the same results.

**25. Only what is certain.** The arrows for the first move came out again: they were right 73% of the time, and that made them a distraction. Good places, reach, charge lines and buffs stay.
- Reach is now measured from the hex where the beast stands, not from where it was expected to walk.
- For the nimble prairie dog that would have been useless, because nobody can be placed next to a wild beast. Its border is what it can bite by beat 2.
- The territorial one's border counted burrows with something standing on them, where it can't come out. Fixed.

**26. Skills for delivering.** With nine beasts, what has to be checked no longer fits in anybody's head.
- Three skills: new beast, balance and screen check. They go by task and not by topic, because a new beast touches reach, balance and the screen at once.
- What can be measured became tools: every test side by side, a balance report next to an older version, a portrait of each beast, and a count of the words on each screen.
- The screen check starts from a decision: as few words as possible. Rules are learned by playing, and behaviors are shown in three steps instead of described.

**27. Three beasts that were left waiting.** Two rounds on the map are few, and some beasts spent them doing nothing. One change at a time, each one measured.
- The finisher takes at most 8, and always dives by the last beat, for 3 if it breaks nothing. Rounds in which it takes nothing went from 73% to 30%. With a softer cap or a harder last dive, it won more than 70% of the time.
- The cheeky prairie dog taunts beasts that don't charge, from 2 hexes. A taunt from 3 gave nothing more. Its marked hexes finally help: a round ends 2 bravery better on them.
- The nimble prairie dog dashes 3 hexes and bites in the same beat. It was the biggest change of the three: rounds with no bite went from 31% to 21%.
- Together they took a regular fight from 67% to 73%, so the herd now hits for 4 more instead of 3, and it is 66% again. More bravery would have made one fight in seven run out of rounds.
- The easiest fix was the most useful one: trios that get nowhere went from 10% to 3%, because a finisher now always does something.
- A test found that the finisher still did nothing when the nearest foe was surrounded and there was no room to land. It now takes the nearest one it can land beside.

**28. Pictures instead of text.** Choosing a squad had 287 words and nobody would read them. Now it has 17.
- Every beast has a demo of three steps. A small stage shows the one you point at, or all of them in turn, and it comes back for a moment while you place that beast.
- The demos are boards that the rules play, so changing a habit changes its demo. In a corner of the screen only the herd's dial is shown, because two dials were too much for that size.
- The bar that told what was happening is gone. The list of the last round is made of portraits, letters and numbers.
- A tap that can't work is answered where the reason is: the tree shakes, the ground around the herd turns red, or the cards jump.
- "Works itself up" and "hits +1" became the same burst everywhere: over the beast, on its card, by the bar and in the list. On a wild beast it has no number.
- The words are still there for screen readers.

**29. Provoked means it charges.** A taunt on a beast that didn't charge only made it walk over, so it looked like nothing had happened.
- Whoever is provoked forgets its habits for a beat and charges, even a prairie dog or a vulture. In 9 of 10 taunts it does. In the rest, something pushed it or the taunter out of the line, or it has no room to run.
- Beasts that never attack can't be provoked. That keeps the wary bison calm, and gives the player one more way to recognize it.
- At first the cheeky one only taunted where a good place was already near, and did nothing in up to 58% of rounds. Now it walks to one, and on beat 4 it provokes somebody in any case.
- That was too much: 74% of regular fights were won. Nobody falls for it twice in a round, it only does the last one if it has provoked nobody, and a crash costs 3 instead of 4. Now it is 68%.
- Fewer trios get nowhere: 1.9%, from 3.4%.
- It made two things worse: a dominant bison with two wary ones is too easy, and a restless one with two wary ones runs out of rounds more often.

**30. A target for each kind of round.** Until now only the regular one had a number.
- Won 65% of the time in a regular round, 55% in a harder one and 45% against a boss, and 15 points more with a boost. Only for fights won by breaking the herd.
- A beast that stands out is balanced first, and the round after. Before, all balance between beasts was waiting.
- The balance skill lists what can be changed in a beast and in a round. Each round lever was tried once: the number of breaks moves the most, 14 to 17 points for each one, and buffs almost nothing, because both sides get them.

**31. Good and bad picks are part of it.** An attempt to balance the restless and the dominant bison ended in a better idea of what balanced means.
- A beast has to reach the target on average. Against a single herd it can go from 20% to 80%, and never further. The report now shows the best and worst herd of each one.
- The dominant bison stays as it is. Everything that made it quicker helped the herd as much as you, and hunting the closest or the most aggressive didn't make it a better pick.
- Who a beast goes after is now one of the ways to balance it.
- Paying bravery to swap beasts was simulated and turned down. Three in four swaps are forced by resting, so it would have been a fee. Resting stays, because it makes you change.

**32. A thrower with a good match, and no unfair herds at random.** The report compared each beast with a fixed line, and the herd's own difficulty hid everything else. Next to the average squad, most beasts already had good and bad herds. The finisher and the thrower didn't.
- The thrower aims at whoever is bracing within its reach. Going for the most aggressive, the farthest or the strongest was worse than going for the closest. It now wins 65%, up from 63%, and gains only where there is a wary bison.
- With 4 hexes of reach instead of 3, a regular fight went to 74%, so it stays at 3.
- Two restless bison with a dominant one (25%) and two wary ones with a dominant one (91%) never come up at random. The rule for that was written in three places, and now it is in one.
- Both changes took a regular fight to 72%. Your side now recovers 1 bravery a round instead of 2, and it is 69%.

**33. A nimble one that hunts, and one herd less at random.** Fights with a wary bison went wrong in two ways: two wary ones with a restless one ran out of rounds half of the time, and yours stopped everything two dominant ones did.
- The nimble prairie dog had no idea of its own. Now its burrow is also a way in: once a round it comes up beside whoever has fought the least and bites from below, where a brace doesn't help. If it is charged first, it spends the burrow on getting away. Going for the most defensive one on foot had been worse, because its bites stopped at the brace.
- The same goes for the territorial one when it comes out of another burrow, because it belongs to the action and not to the animal.
- It is a choice of when, not a free extra: from below it bites as hard as always. When that bite also broke the brace, a regular fight went to 74% and more.
- About fifteen other braces, bellows and amounts of bravery were tried. A brace that opens after stopping one attack looked best, until two dominant bison with a restless one fell to 39%. So the brace stays as it was, and two wary ones with a restless one leave the random fights.
- From that came a rule: a herd that gives trouble is left out before several beasts are changed for it. Four herds are left.
- Its demo shows it biting the close one, disappearing, and coming up beside the other.

**34. A brace and a fear you can tell apart.** Both existed, but the brace looked almost like standing still, and a scared wary bison stood tall again every time it stopped to look back.
- They are opposites now, so the outline is enough. Bracing is low, wide and leaning into the attack. Cowering is small, with its head hidden and its tail tucked.
- When the brace holds, it heaves the attacker off. Before, nothing in its body said that it had won that.
- It turns to face the attack. Sometimes it braced with its back to it.
- Its demo shows the brace too: a dominant one strikes, gets heaved off, and then the bellow makes a friend stronger. The friend's charge is gone from it, because with both the demo took more than seven seconds.
- The herd with two dominant bison and a wary one stays in the random fights for now, although a wary one of yours nearly always wins it.

**35. A link to play.** Watching somebody new play needs a way to send them the game.
- The code is public on GitHub, and every push to `main` goes online by itself once the tests pass.
- Only the game is published there. The workshop stays out, because it shows every personality by name.
- itch.io is the next step, for being found and getting comments.

**36. Also in Spanish.** The first testers speak Spanish, and a game they have to translate in their heads can't show whether it is clear.
- It starts in the language of the browser. The settings have both, each one written in its own language.
- All the words are together now, with one file for each language. A test fails when one of them is missing a word, or when a word is written anywhere else.
- To break the herd is "doblegar", the brace is "guardia" and the cheeky one is "burlón". The other words the game always uses are at the top of `game/src/text/es.js`.
- The bars say "Ellos" and not "Manada", because on a phone the longer word covered the number.
- Longer words uncovered two things that also happened in English: a word over a beast at the edge of a phone was cut off, and in the list of the last round a long outcome ran over the picture. Both are fixed.

## 2026-12-29

**37. What the first playtesters didn't understand.** Six things, and most were signs that looked like something else.
- **Hitting harder looked like winning bravery:** both were a yellow number over a beast, and a bellow sent the same particles for either. Hitting harder is now a red plate with claw marks, everywhere, and nothing flies. Bravery won uses the same dial as bravery lost, at the same size.
- **A break looked like it happened to one beast,** because the dial shattered over whoever was hit. The sign is now on that side's bar, and all of them reel at once with the whole map in view.
- **The order was a mystery.** On the first beat your beasts wear 1, 2 and 3 until they act, and yours don't move at the same time then. Wild ones have no number: the order comes from what a beast is, so it would name it.
- **The dots on a card didn't say what they counted.** They end in a moon now, the same one a resting beast shows: two dots and a moon, one dot and a moon, and then the moon.
- **The scavenger looked like it attacked.** Its demo starts right beside an enemy, where it does nothing. Then two different friends hit, and it joins both times. It is the only demo that shows your own dial, because what it takes is yours.
- **The dominant one looked arbitrary.** It went to the boulder, but also worked itself up anywhere when it felt challenged. Now there is one rule: it goes for whatever is closer, an enemy or something solid, and the enemy on a tie. It works itself up beside any tree or the boulder and nowhere else, and gains 2 each time instead of 1, so its strike goes from 3 to 7.
- That made the wild one much stronger, because it starts next to a tree: a regular fight fell from 71% to 50%. Wild beasts hit for 3 more instead of 4, and it is 64% now. The herd with two dominant ones and a wary one went from 85% to 67%.

**38. A break was still easy to miss.** The sign was in the right place, but it was small, at the top, and red for both sides, while the fight went on below it.
- Now the rest of the screen loses its color for two seconds, and the sign grows out of the bar: green when you break them, red when they break you.
- The two feel opposite. Breaking them climbs and bursts, and the picture holds still for half a second until it does. Being broken hits first and sinks.
- They were the same length only at normal speed: on fast, the fight went on before the sound was over. Now they last the same at any speed.
- The designer's computer has animations switched off in Windows, and the game respects that, so the first version of the sign never moved there. It has to be clear standing still too.

**39. The player is in the round.** Playtests felt like an autochess: place, watch, repeat. The guess changed nothing, and nobody was anywhere on the map except through their beasts. Five changes, one at a time. This is the first.
- **The round stops before beat 3.** You are an alien in a ship, which is why you know nothing about these animals, and you do one thing in person.
- **A name is believed.** Your beasts used to know who was wary without anybody telling them: the thrower aimed at the brace, and that gave the answer away. Now they go for the closest until you name somebody, and then they trust you even when you are wrong.
- **Investigating is a bet:** it only works on a named beast, being right wins 3 bravery, and being wrong costs nothing and tells you what it is.
- **The dominant one and the nimble one no longer look for whoever has fought the least.** Nobody could see who that was. Now it is the closest, or one you call wary for the nimble one.
- A regular fight is won 62% of the time without investigating and 75% with it.

**40. Three more things to do in person.** The second of the five changes. Each works once a fight, so they don't snowball.
- **Taze** a wild beast: out for the rest of the round, and one hex slower from then on. **Pull** one of yours along its row, and it goes one hex farther from then on. **Lift** a tree or the boulder and leave it somewhere else.
- The ship flies over to whatever it works on. At first it did everything from its corner, and the light crossed the whole map, over beasts that had nothing to do with it.
- Pull and lift take two taps: what, and where to. Every place it could go has a small light, and a see-through copy shows it there first.
- With all the tools, a regular fight is won 88% of the time, and the limit is 85%. The herd is about to grow with each break, so it stays for now. Without tools nothing changed: 62%.

**41. A bigger place, and no grid.** The third of the five changes. With 63 hexes in sight, the best move was always about the right square, like chess.
- **11 by 9 hexes that nobody sees,** with two more trees and a fifth burrow. The ground is a clearing with a soft edge. Reaches are circles, charges are bars, and shapes that touch melt into one.
- The circles are exact: a beast is inside when its feet are. They only stopped being hexagons.
- **The herd starts farther apart,** so their names no longer cover each other.
- Without the fifth burrow the territorial prairie dog fell to 52%, because it had to walk too far. With it, for the first time every beast is inside its limits: from 55% to 70%. A regular fight went from 62% to 65%.
- It is still 88% with every tool.

**42. The herd doesn't wait for you.** The fourth of the five changes. While you place, now and then one of them takes a step, and the ground it could charge over moves with it.
- **Only steps.** Nobody runs, strikes or bellows before the round, so they give away no more than how they walk, and all of them set off equally often.
- **It never undoes what you did:** they don't walk up to a beast you have placed, and they stay within two steps of where they were, so waiting forever doesn't bring them all into a line.
- A regular fight went from 65% to 70% won, because they end up farther apart than where they start. The last change makes the herd stronger, so both get balanced together.

**43. The herd answers.** The last of the five changes. Breaking the herd was only progress, and being broken was only a loss.
- **Break them and they hit harder,** 1 more each time, starting at 2 instead of 3. The start screen has three levels now: regular is only that, in a medium one a fourth unknown beast joins after the second break, and a boss learns to charge first and then to brace, all of them.
- **Be broken and you learn what one of them is.** It wears the ship's colors, like when you investigate it.
- Won 65%, 55% and 42% of the time, for targets of 65%, 55% and 45%. The herd that wanders had made it too easy, and this brought it back.
- **A boss that dodges was too much:** 26%, and with all three tricks 6%.
- **With tools, 89%, and it stays outside the limit.** Making the tools weaker hardly changes it. The simulated player sees how each use would end, so only people can say if they are too strong.

**44. Place them anywhere.** From the first playtest of the five changes, which felt "lovely". With a herd that moves, keeping two steps away meant waiting for it, so that rule is gone.
- It costs about 3 points in every kind of fight, and brings the tools inside their limit: a regular fight is won 62% of the time, and 84% with tools.
- The dominant bison drops to 51% and a boss without tools to 38%, both a little under their limits.

**45. Charges as wide arrows.** The orange bars with an arrow inside felt bloated.
- Each place on the way of a charge has a ">" pointing where it goes, red for the herd and white for your own beast in hand. A glint runs along them.
- They are solid where it can hit somebody, and faint right beside the beast, where it can't.

**46. Say it and find out, in one step.** Naming a beast and then investigating it were two separate things to press.
- Press Investigate, tap a beast, and tap what you think it is: small pictures in each coat, with a sign of what each one does. It no longer needs a name from before.
- A mistake can't be missed: a pink cross on your picture, the right one lit, and the bravery you didn't win crossed out.
- Names can still be changed as before, because your own beasts act on them.

**47. Time almost stops.** When the round stopped, the beasts went on breathing and pawing as if nothing had happened.
- In about a second time slows down to 7%, and the beasts are caught in the middle of whatever they do. When the ship leaves, it all goes on.
- The ship never slows down, and neither does the beast it is working on.

**48. Only the chosen one keeps its colors.** While the round is stopped the beasts, the trees and the boulder take the same violet as the ground.
- The one under the pointer, the one chosen and the one the ship is working on show their own colors, drawn on top of everything else.

**49. Regular fights first.** Medium and boss fights are hidden from the start screen. They are built from a regular one, so that one has to be right before balancing the others.
- Their rules and tests stay, and one line in `game/src/rules/levels.js` brings them back.

**50. Shadows instead of dark borders.** From the second playtest: the black outlines around arrows, reaches, chosen cards and numbers were hard on the eyes.
- Everything has the same soft shadow now, at half opacity. The ship's marks have it too, in its own dark violet.
- The selected beast stands on a bigger white ring, and its card is lifted off the others.
- The herd's place in the order is a red disc, because the red border that told it apart is gone.

**51. Two beasts that didn't say enough.**
- **The nimble one's demo shows its run now.** It stood one step from its target, so the dash was over before it could be seen. It starts from as far as it can dash, with the same arrow a charge has.
- **The wary one has a border while you place it:** how close a friend has to be for it to bellow. It always had that range, 3 hexes, and nothing said so.

**52. Finding out is what you win.** Arrows around the whole herd showed something about beasts nobody knew yet, and finding out only changed a word.
- The map shows where a wild beast can charge only once you are certain that it does. A name you guessed changes nothing on the map.
- Once it is certain, it changes into its own coat, out of the flash of the ship's light. It keeps it for the rest of the fight, and has it in the tray too.

**53. Symbols instead of names on the map.** Names were long, hard to read over the ground, and said the same with more.
- Nine symbols, for what each beast does: arrows, waves, a burst, folded wings, a bone, a thrown stone, a gust, a flag and a tongue out.
- They are at the feet of each beast, light for yours and red for the herd. Where you choose the squad and on the cards they sit next to the name, so they are learned there.
- Pointing at a beast or tapping it opens its whole name for a moment.

**54. Two seconds to wind down.** Stopping took under half a second, and the violet came even faster, so it felt like a cut.
- Slowing down and turning violet are one movement now, two seconds long, and its sound glides down for as long.
- Nothing waits for it: a tool can be chosen from the first moment. When the ship leaves, everything still wakes up at once.

**55. The dominant bison gets enraged.** It was the weakest beast to bring, at 52%, and being ignored or blocked cost it a whole round. The designer's idea: if it doesn't land an attack in the entire round, it bellows at itself and charges in the next one.
- **For both sides.** Yours went from 52% to 61%. A wild one that ends a round enraged takes about twice as much in the next.
- **On its own it took regular fights from 62% to 52%,** because wild ones get enraged in almost half of their quiet rounds and yours in a fifth. The herd now hits for 1 more instead of 2, and goes back to 23 bravery instead of 21. Regular fights are at 65%.
- **Two dominant with a restless one** can't be made fair without making the rest too easy, so that herd no longer comes up at random.
- An enraged one charges like the restless one: never twice in a row. Softer charges were tried, and they didn't help.
- Over a wild one that isn't certain, the word is "Bellow!" and not "Enraged!", because only one of them gets enraged and the word would name it.

**56. A place to learn them.** The tester found the game chaotic, the animals hard to understand, and fights a matter of throwing things to see what sticks. Instead of changing the fight, the designer's idea is to teach what it asks for first: a wild area where animals that look alike are observed, identified and caught.
- Observe by holding, identify by tapping three different behaviors in time, and then bet three tokens on others of the same kind. Two right, and that kind is yours.
- A first version had 2 or 3 animals. With three tokens there was nothing to choose, so now they are 20, in a field that can be dragged and zoomed.
- A simulation of wild animals on their own showed that four of the nine only do two clearly different things. For the scavenger, the finisher and the territorial one, doing nothing in their own way counts. The restless bison got a new habit.
- Turned down: that a caught kind shows itself in fights. The mystery would be over before the first one.

**57. A coat for everybody.** The nimble prairie dog and the finisher vulture wore the plain coat of their species, so finding out what they were didn't show. The nimble one is dark brown now, and the finisher burgundy with a yellow head.

**58. The restless bison hits back.** It only did two different things, run and charge, and identifying a beast takes three. Hurt by somebody right beside it, it now gives them one back.
- With the herd's extra damage on top it took a regular fight from 66% to 48%. It takes 1, whoever does it and however the fight is going, and wins no bravery: 64%.

**59. The wild area is built.** Hold, tap the mark, and bet, in a field of 20 that is dragged and zoomed. What is caught is saved, and fights open with six kinds.
- Everything in a beat is performed at once. One thing at a time, as in a fight, is far too slow with twenty beasts.
- With vultures some beats lasted 15 seconds, one animal pecked ten times while everybody stood waiting. Now whoever is hurt twice is left alone at once, and nobody waits for a long fight between others.
- "Which three are the same?" wasn't always true, because some kinds only have two others in the field. It asks which others are the same.
- Added without being asked for: a setting that unlocks every beast, or whoever already plays would lose theirs.
- Leaving in the middle and coming back froze everybody. Playing it in the browser found it, and now a test does.

**60. The wild area calms down.** The designer played it: animals fought all the time, a slip of the finger lost the one being observed, and it wasn't clear who had come in.

- **Bigger and calmer.** 20 by 20, and nine in ten are idle: they eat, sleep, stand, wander, look out of a burrow or land. With nobody being observed, calls and attacks went from about six a beat to one and a half, and to three around the observed one.
- With so little going on, some kinds took far too long to show what they are. A restless bison only hits back if somebody bites it, so one enemy nearby only goes for the one being observed. And groups no longer get their bravery back, because a finisher dives when it is low. Now every kind shows three things as soon as before.
- **All three species, and they come and go.** 27 animals, so there are three of each kind to bet on. 30% wander off every 30 beats and others come. Nobody of the kind being observed, or that ran out, as the designer asked. Two more were needed: whoever has cards stays, and nobody leaves during a bet, because that would say what they aren't.
- **Arrows** say where each one comes in. After a lost bet four others come at once, instead of the same ones much later.
- **A second of margin** before another animal takes the place of the one being observed, and a **violet shadow** on the one that ran out.
- **The bet is answered in the middle of the beat,** and everything turns violet in one second instead of two. In the fights it still takes two, because there the player has something to decide.

**61. Each step has a name.** Players agreed that the game doesn't say what comes next. The designer's idea is what card games do with their phases: "Observe", "Identify" and "Recognize", huge, in the middle of the screen, as each one begins.

- Time almost stops while the name is there. Otherwise it could cover the animal just when it did something new.
- Once it has gone, the name stays above the panel with three dots, because whoever looked away has to be able to find out where they are.
- After a bet it waits until there has been time to see what was won or lost, and turning to another animal doesn't announce anything.
- It is shorter from the first kind that is caught, and a tap takes it away.

**62. A bellow only gives bravery.** Testers couldn't tell when it would make hits stronger and when it would heal, because it depended on how much bravery was left. Now it always does the same.

- On its own it took a regular fight from 64% to 22%, and half of them ran out of rounds: your hits lost up to 3 each, and the herd healed every beat.
- The herd has about a fifth less bravery, a bellow gives 1 instead of 2, and at the end of a round the herd recovers 2 instead of 3 and you nothing instead of 1. That makes it 63%, and with tools 85% instead of 88%.
- The wary bison went from the best one to bring to an ordinary one. What made it the best was strengthening everybody.

**63. Identify goes above the finger.** The player is holding the animal when that step begins, so the hand covered the name. It is a small sign above the animal and the finger now. If there is no room up there it goes beside them.

- The banners fly in from the left and leave to the right, so they are seen coming.
- They seemed to appear out of nowhere because the designer's Windows has its animation effects switched off, and the game obeys that everywhere: no slides, no shaking, no zooming. The banners still cross the screen then, without the rest.

**63. Two bellows that can't be told apart, until you know who it is.** The designer asked for the wary bison's and the enraged dominant one's to be the same before they are identified. The golden particles said it was a wary one the first time it did it.

- Same word, movement and sound, and the herd's number goes up without a flash. Once it is certain, the wary one's is a "Rally!".
- The list of the last round and the text for screen readers gave it away too. Playing it in the browser found the second one.
- Regular fights stay the same, 62%. A wary bison takes longer to recognize.
- The territorial prairie dog keeps making its own next bite stronger.

**64. The tokens are handed over.** "Recognize" didn't say that three tokens had to be placed. Now its banner has them in it, they fly down to the panel, and a dotted ring shows for a second which animals they can go on.

- The rings go around all of that species, whatever they are, so they don't give anybody away.
- The panel used to light up a chip for each one that was placed. Now it has the ones that are left to place, because that is what the player has just been given.

**65. One beast in each place.** The designer saw two of them in the same spot. It was always a bird: the rules took one in the air as if it weren't there, so others walked, dug up or were pulled to right under it. In the wild area it was so at the end of 4 beats in 100.

- Now a place has one beast, in the air or not. A charge still goes under birds, because if they stopped it, or it stopped short of them, they would be a shield nobody can touch. If it ends below one, the bird flaps aside.
- Regular fights stay the same, 63% against 64%.

**66. Nobody sleeps through a bet.** The last step of the wild area dragged: only the four closest of the species were up to something, and one that sleeps can't be told from another. Now all of the species wake up when one of them is identified, whatever they are.

- Until every one of them has shown something of its own it takes from 2 to 4 beats. It took from 31 to more than 40, over a minute.
- The other two species stay as idle as before, so it isn't the battle it was at the beginning.

**67. Nobody gets there before the other has left.** With the rules right, two of them could still be seen in the same spot for a moment. In the rules they move in turn, and on the stage many move at once.

- Whoever goes to a place waits until it is empty. In 120 rounds of fights, two beasts stood in the same spot for 112 seconds before these two changes, and now it is less than one. In 12 minutes of the wild area it went from 34 seconds to a tenth of one.
- Beats take the same as before.

**68. A main menu.** The game started in the wild area, and everything else shared one screen. Now it starts in a menu with two doors that look different: the wild area in the ship's violet, and the fight in red. Opponents and squad come after the second one.

- The fight is shut until six kinds are caught, with a dot for each. Trying it makes the other door shake, instead of explaining it.
- Passing the pointer over a shadow in the squad played the demo of a beast that hadn't been caught, and "One of each" showed the coats of all three bison. Now neither does.
- The way back goes one step at a time: from the fight to the squad, and from there to the menu.

**69. What moves was measured on its way.** Three things came from the same place, and the screen check found them only now and then.

- On a sideways phone, the bar with the squad covered the lowest row of the map. The map made room for the bar when it was still sliding in, 40 pixels lower. Now it counts where the bar ends up.
- In the wild area on a tall phone, the name of the step went off both sides for a moment. Two animations had the same name, and the one that bounces had replaced the calm one. A test keeps names from being repeated.
- The screen check now waits for everything to arrive before measuring it.

**70. A rally counts who hears it, and nobody rests.** The herd recovered bravery at the end of each round, with the same golden particles as a rally, and even the designer took it for the wary bison's. It is gone, and so is everything that showed it.

- A bellow gives 1 bravery for each of its own within 3 hexes, the border it always had. Both sides follow the same rule.
- The herd starts with 24 instead of 22 and goes back to 21 instead of 19, to make up for it. Regular fights are at 64%, and 9% run out of rounds.
- With both friends inside its border, your wary bison gives 3.5 bravery a round, and with none 2.5.
- Written down for later: a beast's balance shouldn't depend on three against three, nor on the goal.

**71. Every animal has its own numbers, and the herd isn't always at them.** The designer's idea: a bite takes 2, but in this fight the herd's may take 1 more or 1 less, and that is one more thing to find out.

- What each animal takes or gives moved from the shared numbers to a table with a line for each one. Nothing changed with that: 5,553 rounds played with the old version and the new one were the same, event by event.
- In each fight, each kind in the herd does 1 more, 1 less or the same. All of them add up to 0 for now, and the place for a formula is ready.
- Investigating an animal you are certain of shows it. Being broken teaches it too, once you know what the one that did it is.
- For a moment it was a second bet: less, the same or more. The designer took it out: numbers are shown, like with Libra in Final Fantasy, and only behaviors are guessed. That also leaves room for changes of any size.
- Somebody who investigates every round has nobody left in 29% of the stops, instead of 56%.
- A wary bison with 1 more is the hardest thing that can come up, because it adds it to every bellow: 49% won and 25% out of rounds, against 71% and 1% with 1 less.
- The numbers wait for the designer.

**72. Not every battle can be won.** The designer gave up on a formula that makes every fight fair and enjoyable: there isn't one. The main campaign will be fair, and a random battle can be one that can't be beaten, like some shuffles in solitaire.

- It replaces the rule that hard, easy and slow herds never come up at random. All seven come up now, and an unknown herd goes from 63% to 49% won.
- The averages the beasts are balanced with still count only the fair herds, so they can be compared with the older ones.
- What it frees: changes of any size in a random battle, and no more beasts changed to rescue one herd.

**73. The ship takes one.** Winning a bet lifted the identified animal and every one with a right token, two or three more. But a squad has one of each, so what was seen didn't match what could be used in a fight.

- Only the identified one goes up. The others stay in the field, showing their coat, and look like any other on the next visit.
- One comes in to replace it, instead of three or four.

**74. Thirty rounds, and nothing drags forever.** The designer took the limit of eight rounds off random battles, and then set it at 30, with running out of them as a loss. A test that plays random fights had already shown why: without a limit it never finished.

- Taze, pull and lift coming back three rounds after they are used was tried: 94% won with tools. The designer had said to leave them at once a fight if it got too easy, so they stay.
- Instead, when nothing is left to use, the round doesn't stop: the ship cheers your beasts on, for 1 bravery. It hardly changes who wins.
- The 30 rounds alone make it too easy: from 62% to 70%, and from 84% to 92% with tools. The herds with two wary bison went from half won to nearly always.
- More bravery for the herd hardly helps against somebody with tools, and makes fights longer. Harder hits do help, and make them shorter. Which one waits for the designer.

**75. The herd hits 1 harder, and you can find it out.** To make up for the 30 rounds. The designer's idea is that it also gives something to discover to whoever investigates an animal a second time, so it isn't hidden in the level: it is part of how each kind differs.

- What attacks is now at its default value, 1 above or 2 above. At least one kind differs in every fight now. Before, sometimes none did.
- The wary bison stays between 1 less and 1 more, because its number is the bravery it gives.
- With tools a regular fight goes from 92% back to 86% won. Without them, from 70% to 55%.
- The territorial and the dominant one suffer the most, at 49% and 50% with them in the squad.

**76. Four modes besides breaking the herd.** Planned with the designer, and nothing built. The dummy is next, the race after it, and the high score and the hidden beast later.

- A rough simulation says they are different games. The dominant bison goes from second to last at breaking the herd to the best against the dummy, and the cheeky prairie dog from the best to second to last.
- The highest bravery has no maximum, so it is a high score. But today bravery goes down for a casual player and barely holds for a careful one, so something has to make it climb.
- The race began as dragging the animals. That is giving them orders, so you clear their way instead.
- The evasive beast won't be in the wild area. None of today's could play that part: the nimble prairie dog comes to bite, and gets hurt in most rounds.

**77. Each step of a fight says its name.** Everybody who tried it agreed: the game doesn't say enough about what comes next. The designer thought of the big "Main phase 1" of a card game, and it was tried as a mockup before touching the game.

- It starts with the goal: a small scene in which the herd's bravery runs out, a big hit takes a dot, and the herd runs away.
- "Placement", a bell and "Fight!", and "Your turn" cross the screen, each in its own colors.

**78. The order is a bar.** Numbers that moved around with the beasts were hard to follow. Now everybody has a portrait on top, in the order they act.

- The first version had A, B and C on the ones nobody had named, and it looked like their order. They have no letter now.
- It also waited for the round to end before showing what was found out. Now it looks at the map all the time, so both say the same at every moment.

**79. What a round leaves behind.** Nothing said that a beast had used one of its rounds, that it would rest, or that it was still angry, except for small marks here and there.

- "Round over" stops in the middle and the cards of your beasts drop out from under it. They were at the bottom of the screen at first, and the eyes had to run there.
- The herd has a red glow. A tint was tried next to it, and the glow won: a tint changes the coat, and the coat means something.

**80. Sideways, the map gets the height.** With a row on top and another one below, the map on a phone held sideways was a thin strip. The designer drew it with two columns instead, and that is how it is now.

- The three buttons on the corner are one: the way back and the sound are inside the settings.
- "Round over" covers the bars for a moment there, and that is fine.

**81. The game can turn itself.** A phone's own rotation can be locked or fail, and a web page can only ask for it on some phones, never on an iPhone. So the setting doesn't ask: it turns the whole page inside the window, and touches are turned with it. Turning the phone the same way undoes it.

**82. The wild area gets the height too.** Sideways, its panel below and the kinds on top left half of the phone for the animals. The designer asked for the sides, as in the fight.

- The behavior cards are a column at the left, and an empty one lets the field through. They were as wide as the squad in a fight at first, and the designer cut them in half: the field is what there is to look at. The tokens, the reveal and the taze are at the right, and the taze never changes place.
- The nine kinds are three by three, one row for each species.
- The arrows that point at whoever is out of sight stay out of the columns.

**83. The way to the fights is in the wild area.** The six dots were only on the menu, and nobody saw them while catching. Now a bar under the nine kinds fills with each new one, and the sixth turns it into the button to the fight.

**84. Whoever does nothing is told what to do.** "Observe" didn't say that an animal has to be pressed, and the ring that showed it was gone for good after the first one was observed. Now it comes back after five seconds of nothing, with the words, and also when something new went by without a tap.

- Upright, the name of the step covered the animals at the bottom. Making it see-through was the other option, but then it is hard to read over them. It went to the empty corner on top.

**85. The tools are half as wide sideways,** like the cards of the wild area, with the name under the symbol. The map doesn't move, or it would jump between placing and your turn.

**86. The wild area doesn't write what to do.** The designer played with the hints and the words weren't needed: what moves on the map is enough. They are still spoken for whoever can't see it.

- The hint waits ten seconds instead of five, and never comes in the last step, where the wait is for looking at the animals.
- The bar to the fights is gold. In red it looked like something bad. Its empty steps are filled in, because a thin outline got lost on a computer, and the button to the fight is there on every visit.
- The names of the cards were cropped when they took two lines, in Spanish. Now the picture gets smaller instead, and `look()` checks it.

**87. Two bites are two hits.** The designer saw that a prairie dog bit twice "with no rhyme or reason": the rules landed one hit of 2, and the screen drew it as two. Now each bite is a hit of its own, so other things can be built on it.

- A scavenger joins both. With 2 each time it was in 77% of the fights won, and with 1 all of them fell to 43%. The designer's answer was better than both: 3 the first time in a round, then 2, and then 1.
- What a territorial one builds up is in both bites. It was the weakest of all with the dominant bison, at 49%, and now it wins 57%.
- A regular fight went from 55% to 61%, and every beast is inside its limits.
- With more to join, the wild area was a bit busier, so 9% of the animals are up to something instead of 10%.
- A tool that adds a burrow was tried in simulation: dug beside a wild one, it changed nothing, with 87% won instead of 89%. It is [parked](parked.md).

**88. The cheeky prairie dog mocks once a round, and then it bites.** The designer's idea, so it isn't "an evasion god" and always has something to do. It used to dodge from the start and once more after every taunt, and to do nothing in many beats.

- The dodge comes with the taunt. Whoever it mocked gets two bites each time, and anybody else only one. Two on everybody took it to 74% of fights won in a first simulation.
- It waits for the charge before it goes near, because up close there is no room for one.
- It attacks now, so another cheeky one can provoke it, and it has a bite that can differ in each fight.
- A regular fight stays at 60%, and with it in the squad 68%. Rounds are fuller: 28 seconds instead of 24, and fights are half a round shorter.
- **Its marked places help less:** against bison a round ends 1.3 bravery better on one than somewhere else, and it was 6.3. They are in line with a bison, and a restless one acts first, so in 71% of those rounds it is charged before it has mocked anybody. If it acted before everybody it would be 15%, but the wild ones turn before the rest too: a regular fight fell from 60% to 53%, so it stays.

**89. A taunt and a call are the same yip.** The designer wanted some uncertainty in finding out which prairie dog it is. Until you are certain of a wild one, mocking somebody and working itself up are the same jump, sound and word, as already happened with the two bellows.

- The red plate and the reaction of whoever is mocked would have given it away, so they wait too. In a fight a taunt also had the stage to itself, and now it doesn't until then.
- What comes next tells them apart: somebody charges it, or its next bites are harder. In the wild area the card still says which one it was.
- In the fights there are today all wild beasts are bison, so for now it is only seen in the wild area.

**90. A training before the fights, only planned.** The designer wants to show how combat works with a dummy that never breaks, apart from the game with the dummy. It was tried as a playable mock outside the game, and nothing in the game has changed.

- One animal at a time first, then two, then three. Two at a time was the designer's idea, so nothing is repeated.
- Alone against a still dummy, braces and dodges were never seen. The designer's answer is a wild prairie dog that only attacks and charges, and now they are seen in at least 84% of the places.
- The dummy has its own turn and wastes it, which explains the order better than a word.
- Finishing it once opens the fights, and every run counts for the high scores. ([The training](modes.md#the-training))

**91. The training counts bravery, and the finisher's hit explains itself.** Still only in the mock and in the docs.

- The designer wants the snatch and the rally to be understood, so your bravery has a bar that starts at 1, only grows, and counts three times at the end.
- Measured, that helps whoever bites twice more than the scavenger, and the wary one is still last: alone it has nobody to call.
- Nobody knew how much the finisher was going to hit for. Now time almost stops before it strikes, and what the other side is missing is added to its number, one notch at a time.
- That needed a hit that grows. Before, in a fight it was 8 or 3. A dive that grows with what is missing had been tried before and was too strong. This one only grows on the last beat.
- The designer found it too much of a liability on the ground, so after landing it cowers away. In a copy of the game both things together take a regular fight from 60% to 65%.
- The pale prairie dog that hides in the dummy is saved for other modes. ([The hidden beast](modes.md#the-hidden-beast))

**92. The finisher's new dive is in the fights.** The designer said yes to what was tried in a copy: it takes 3, and 1 more for each 4 bravery the other side is missing, up to 8. The sum is seen first, and after landing it cowers away.

- A regular fight went from 60% to 65%, its target, as the copy said. Fights with the finisher went from 63% to 67%.
- Everybody else went up with it, and that leaves the scavenger at 73% and the cheeky prairie dog at 71%, over their limit of 70%.
- One that is dodged doesn't cower. It stays where it fell, so stepping aside is still the answer to it.
- In the wild area its third card is "Cowers" now, and it replaces "Stays on the ground".

**93. The training is in the game.** The designer liked the mock and asked for all of it as part of the game itself. It opens with the third kind caught, and finishing it once opens the fights, which still take six kinds.

- The menu has a smaller button for it on top of the one of the fights. What is shut shows what it is missing, without a sentence.
- The bar in the wild area leads to it first: three steps, and then a button. After it, the six steps to the fight.
- The high scores are behind a cup in the menu, with the best number under it.
- The rules of a real fight are the same: 6,000 fights played before and after end the same, round by round.
- A test that plays whole trainings found that your own run was missing from the high scores the moment it ended.
- "Entrenamiento" didn't fit in the wild area sideways, so there the button is only the drawing of the dummy.
- It is online for the testers. The designer comes back to it, and to the game with the dummy, later.

**94. The plains have cottonwoods, bur oaks and flowers.** The designer asked for more scenery, saw a sheet of it and wanted it in the game: a look by chance for every tree, stone and burrow, and a little grass and flowers that are only to look at.

- Two that were drawn are left out because they would lie: a burrow that has caved in, since beasts do come out of all of them, and low stones, which look like something to walk over.
- The crater was too tall, and prairie dogs seemed to come out through its wall. It is flatter in the game.
- With up to 13% of the empty places it was too much on a phone. The most is 10%.
- A tall tree hides more, so it turns see-through for whoever is farther behind it. Where there is little room, in the demos and the cards, only the low ones come up.
- Water, brambles that move, and grass that gets eaten are drawn too, and wait in `mockups/scenery/`. They need rules first.

**95. A bouquet and not a potpourri.** Seen on the map, there was too much variety. Now each map picks one or two trees, burrows, grasses and flowers, and uses only those. The next map picks again, so all of them still come up.

**96. A short ring for who you know.** Testers kept coming back to the wild area and running into kinds they had. Now the bar fills in 2 seconds on a caught kind. At least three of each missing kind live there already, and the tests now check it with five and eight caught.

**97. Bravery changes hands.** The restless and dominant bison and the thrower no longer win bravery by hitting, the finisher's dive wins 1 to 4, a bellow gives 2 for each that hears it and 1 for itself, a stone does nothing extra to a brace, and not using a tool gives 1. The numbers are measured, and the outliers are still to be gone over.

**98. The last ones don't hide.** The ceiling on a missing kind goes up with six caught or more, to 8 when one is left, which is 3 in 10 of the field. A saved field makes room for them. Blind bets get easier with it, about 65% for the last kind.

**99. Other herds.** Six more fights: a colony of prairie dogs, three throwers, one of each species, and three of our own (five restless bison; two wary with a finisher and a scavenger; two cheeky dogs with two dominant bison). The dominant bison can't be dazed any more, and the scavenger's bravery stops at three snatches a round.

**100. A map with a road.** The main menu became a map, tried first as a mockup. The road goes from the wild area through the training and the seven fights, with places for two harder fights and a boss that are still empty, and the random fight as an anomaly off to one side. Animals live on it, and water and brambles grow by the road, only to be looked at. Each win opens the next two fights, so whoever already played starts the road at the first one. The switch that unlocked every beast is now free roam.

**101. The map says less about the herds.** Previews showed coats and had names like Stampede, so the answer was read before the fight. Now a herd is a place, a head count and the land of its species. The wild area turned green inside too, the ground by the boss turned to stone, grass and flowers replaced most brambles, the anomaly got a patch of its own, and the animals keep off water and holes, some in coats of their own.

**102. The map goes on past the screen.** Zoomed out, on a fold phone or panned to the anomaly there was bare ground, and held upright the river was a long lake. Trees, rocks, burrows, ponds and grass now carry on well past the usual view, the river runs off both sides, and on an upright phone the camera leans further to the anomaly, so the ship fits.

**103. Lands for the other modes.** The anomaly's land was liked so much that the three '?' dots are gone, and the dummy and the race each have a land: a bison charging the dummy, and two running round a track with stones in the way. Tried first as a mockup. Both stay locked until each is connected.

**104. The bison run.** The first race mockup steered the bison with a lure, and that made it about the animal. Now the bison only runs straight on, and you drag trees and stones out of its way or into the rival's, with a laser on a cooldown. It is in the game on a page of its own, `race.html`, against a ship at three levels.

**105. Laps.** On a straight course a rival far behind was out of reach. Now the run is three laps of a loop, drawn going by, with a ring that shows both bison. A crash no longer removes what was run into, and the laser is a double tap, so the finger never leaves the ground.

**106. The colony gets its own fight.** Simulated, a casual player won it 5% of the time: every break made twelve bites a turn hit harder, and five burrows reached most of the map. Now it never hits harder, four burrows sit one in from each corner, and one nimble became territorial. Six breaks were tried to make it longer, and only made it harder.

**107. A broken side is protected.** The designer's idea, for every fight: a side that breaks can't be hurt while its bravery comes back, a third each beat, and hitting it still wins bravery. The colony is won 70% of the time in 4.5 rounds. Regular fights went from 47% to 41% and from 6.3 rounds to 7.7, and are the next to balance.

**108. The map in two fingers.** On a phone the camera leaned by itself and couldn't be dragged off the road, so the anomaly was hard to find. Now with fingers it never leans: it is dragged both ways and pinched to zoom. With a mouse nothing changed. Under six beasts, the names at the end of a fight ran into each other on a narrow screen, so there their symbols say who they were.

**109. A curved course, and back.** The loop going by was bent away at both sides, to feel like a ring. On a phone held upright it looked weird, so the course is straight again.

**110. Stone, grass and brambles.** The designer's idea, so that a bison behind can come back: the course is bare stone, holding a finger grows grass that is faster the farther behind you are, and a bramble thrown on the rival's line replaces the laser. A side behind after a lap went from winning 15% to 41%. Trees made no sense on stone, so there are logs and piles of rock.

**111. Grass that wilts, brambles that hit.** Grass stayed, so the run could turn into covering your line. Now each patch is good for one pass. The rival on hard got rid of nearly every bramble, so one from behind can't be stopped any more, and only one from the front can. With that alone the lead was worth nothing and grass neither, so grass got stronger and brambles weaker. The simulator has a player that plans ahead, because the others made hard look worse than it is.

**112. The race on the map, and a bison of your own.** The land opens with the three kinds of bison caught, and goes online. You pick which one runs, and each keeps a medal for each level it has won. The words left the card: the levels are the bison you picked asleep, on its feet and bellowing. The designer also gave each one an edge that the game never mentions. The first numbers made the dominant and the restless one too good, so they were cut until the three win about the same.

**113. Three breaks, and a number to find.** With one of each, the bison fight was long and mostly lost, because the herd hit harder with each of four breaks. A regular herd now takes three breaks and hits 3 harder from the start, which is only shown once an animal is investigated a second time. Simulated, a casual player wins a regular fight 63% of the time in 6 rounds, against 41% in 8.

**114. Scan, not observe.** The first thing the wild area says is what to do, and "observe" sounded like waiting and watching. Now it says "Scan", and "Escanea" in Spanish. Nothing else about the step changed.

**115. The vultures' woods.** Three throwers were almost never beaten, because each stone did 8. Their fight now has its own ground, with no extra damage and three more trees, and a simulated casual player wins it 66% of the time.

**116. The ground its preview shows.** The fight called "Bare trees" had trees in leaf, so each fight now has only what its preview shows, and both read it from the same list. The steppe, the rocks and the hills lost their trees and got more rocks. Without burrows prairie dogs were useless and most fights got much harder, so the designer put them on every map, and the trees back in the meadow. The three open grounds got easier numbers to make up for it.

**117. Flowers as a treat.** Leaving fights with only what their preview shows took the flowers away, and the designer missed how they came up. Every fight has some again, around the edge of its ground, and no preview says so.

**118. The race is never over.** After one win its card said "Won" and "Again", as if there were nothing left, with eight medals still to go for. Now it always says "Play", and there is no flag on its land. Choosing who trains also stopped fading in again with every beast picked.

**119. Faces and symbols.** On a phone, animals inside cards were too small to tell apart, and their actions even more. The designer's idea: big faces, and a symbol for each action. The faces are on the squad, the turn order, the naming, the end of a round and the training. In the wild area a portrait performs whatever card is tapped, and the 27 actions got a symbol each. The race has one big portrait with arrows, and it sleeps, stands or bellows with the level.

**120. The nine kinds in a strip.** On a phone held sideways, the block of three by three took a corner of the field. The designer's idea: a strip beside the name of the step. Both share one thin line on top now, with the way to the fights at its end.

**121. The first hard fight, and brambles.** The designer's idea: three nimble prairie dogs and two wary bison, with brambles rolling from top to bottom that hurt either side, and sometimes stay. They are a hazard with rules of its own and not an animal. They already roll while you place, like the herd grazes, so they can be read. The fight can be skipped, but the boss will ask for it. It is won 56% of the time, and 71% with tools.

**122. Bellows together.** Half of the briar's rounds took more than 41 seconds to watch. The two wary bison bellowed eight times a round, one after the other, and that was 11 of them. Bellows in a row are a chorus now, whatever comes next starts while the head still comes down, and bites and brambles are a little quicker. It is 33 seconds in the briar, and 26 instead of 29 in regular fights. Nothing changed in who wins.

**123. Two bellows, and a brace that is seen.** The designer's idea: a wary bison nobody attacked gave too much. It bellows twice a round at most now, with a beat of rest after each, and on beat 1 it gets its brace ready, which is only seen on one that is certain. Fights that take more than eight rounds went from 8% to 1%, and a regular one from 65% to 73%.

**124. Brambles that bounce.** The designer's idea: straight down they looked like they fell from the sky, so now they bounce, in a diagonal, and there are three. The briar has the ground of the plains and three breaks for the herd, and is won 55% of the time.

**125. Brambles only at the start.** The designer's: between beats they looked like they floated. Now three cross the map from random directions as the round starts, and that is all. While you place they wait at the edge, with an arrow for the way they will go. Neither their damage nor their number changed who won, so the burrow beside the herd went instead, and the briar is won 58% of the time, 70% with tools. The bison fight stays easy, at 73%, because it is the first one.

**126. The stampede, only its rules.** The designer's idea, for after the first hard fight: the ship is broken, a herd runs along a lane three columns wide that the player sees, and yours have to last until it is fixed. Obstacles break, bait takes the place of investigating, and a round without a tool fixes the ship faster. The first numbers were won every time by doing nothing, so the ship takes longer now. A casual player wins 59%.

**127. Pinch and drag in fights.** The designer's, for phones: two fingers bring the map closer, and one moves it. One of yours, or its card, can be dragged to its place, a little above the finger so it can be seen. When the round starts the camera goes back. The training has it too.

**128. A brace that wears out, a dive that waits for nothing.** The designer's, from playing: a wary bison stopped every bite of the prairie dogs, a dodge wasted the finisher's only dive, and the territorial one was too easy to hurt. In simulation, not one of 845 bites from the colony got past a brace, unless it came from below. Now a brace stops two attacks in place in a round, and wearing it out scares nobody. The finisher dives on any beat that would break the other side, and dodging it only halves what it takes and wins. The territorial prairie dog takes no extra damage. A regular fight goes from 73% to 76%, but the road moves much more: the colony is won 44% of the time, from 64%, and the vultures' woods 83%, from 58%. Those are still to be balanced.

**129. The herd kicks back.** The designer's idea, from the race: sometimes one of the stampede kicks at a finisher that flies close or at a prairie dog that has just dodged, and the game never says so. It hurts and doesn't throw them out of the lane. The finisher was the one to bring, at 78%, and is level with the others now. Bait works from 3 hexes instead of 4, bravery is 60, and burrows fall in after two uses, though none is ever used that much. A casual player wins 58%.

**130. The colony and the woods, back in place.** Only their grounds changed, and no beast. The colony takes three breaks instead of four, and as that alone was a little easy it has a fifth burrow: 67% won. In the woods one more break or 1 more damage was far too much, so there is one more tree to take off from, beside the herd: 65%. It went online before the briar and the two bellows did, and there a regular fight is won 69% of the time, from 60%, the colony 72% and the woods 70%.

**131. A storm and a drum.** The designer played the briar: the arrows are clear, they move their beasts out of the way, and one taking root is a good surprise. The brambles were still there just because, so now a wind of their own brings each one, on ground of another color. Hard fights start with three blows of a drum in place of the bell, and end each round with three softer ones.

**132. A shadow runs ahead.** The designer's: like the wind of the brambles, could the ground show a charge instead of abstract arrows? Dust was blurry and torn ground too heavy. Hoofprints were clear, but drew all the attention and looked like where it had been. Showing them only where somebody would be hit, with small arrows for the rest, was the designer's idea, and the shadow in place of the prints came with it. The prairie dog's dash has one too, also a wild one's once it is certain. The versions are in `mockups/charges`.

**133. Out of it is out of it.** The designer's: a dazed or tazed animal could still dodge and brace. Now it does neither until it gets over it. Its brace is down and not broken, so it doesn't cower. It hardly moves who wins: a regular fight stays at 76%, and at 91% with tools from 90%.

**134. One turn at a time.** A tester: the order of the training takes too much of the screen, with so many portraits, so could it be a strip that moves and can be scrolled back when the round is over? It was 25 portraits in five columns, a quarter of a phone, and the same order five times. Now one turn is in the middle and the strip slides once for each, and it can be swiped whenever the game has stopped. Tapping a symbol shows it again. Going back on the map itself is for another occasion.

**135. The herd breaks burrows, and the answer is a kick.** The designer's: the herd should break the burrows it runs over, because none ever fell in from being used. Now almost three of the five are gone by the end, and nothing else had to change: a casual player wins 56% of the time. And the restless bison now answers with a kick in fights, the same one it has in the race, so that the hidden kick of the stampede looks like the way bison kick here.

**136. The stampede can be played.** It took the steppe's place on the road, after the briar. The lane is a red band with arrows, and thirty-six bison run along it. The ship is crooked, cracked and smoking, and its lights come back one at a time instead of a number. With a finger the first tap shows what a tool would do and the second one does it. Nothing says who will be run over, because knowing it took a player from winning 56% of the time to 90%.

**137. A first fight to win.** Testers: the first fight felt fair, but losing it over and over made them want to stop. The designer asked to take the 3 extra damage of its herd away, for 90% won by somebody casual without tools. With none of it nobody lost, 100%, so it hits for 2 extra and not 3: 89%, from 77%. Only there: the anomaly and the crossing keep the 3.

**138. And a second one that isn't a wall.** From 89% in the first fight players fell to 67% in the colony, so the designer set 75% to 80% for it. It has three burrows now instead of five, in from three of the corners: 77%. Taking breaks away was far too much, over 90%.

**139. The stampede says what it is about, and never stops.** The designer played it: the field is right, but it wasn't clear that the ship is broken or that one has to hold on, too many things stopped everything, the herd floated when it came from above, and tazing at the edge didn't work. Now a short scene says it, the ship has its own bar, the alien is out of it with its tools, the herd comes from the horizon and tools work while it runs. A round takes 5.5 seconds instead of 10.7. Tazing failed because a tap outside of the map did nothing.

**140. Two tools, and then it runs.** The second turn of the stampede still felt strange, so the designer moved both tools to the start of the round: 51% for a casual player, and 59% with 62 bravery instead of 60. In the scene before it the hits seemed to fix the ship, so now they happen somewhere else. A kick is held for 0.3 seconds, the herd bellows as a group, 50% and 75% are announced, and at the end yours run away or leave in the ship.

**141. Two beats, and a shell.** Players: a broken side was protected for too long, and it was hard to see. Now it gets half of its bravery back each beat, so it lasts two, and everybody on that side is inside a shell with two layers. One bursts each beat.

**142. Even ground.** Players found it unfair that the first herd was stronger than they were. The designer asked for equal ground there, even if it is easy, 85% for the two fights after it and 70% for the first hard one. The first herd has the same bravery and the same hits as you now, and is always beaten. To get there the colony lost a burrow and the woods two trees, which didn't last, see 143.

**143. The ground stays.** The designer didn't want the burrows and the trees gone from the fights that depend on them. They are back, and what makes a fight easier or harder is the herd's bravery first. It is a rule of the balance skill now.

**144. The same animal, the same hit.** The designer, from the players: theirs hit harder for no reason. Every hit of a herd took 4 more and nobody said so, and that was most of the difficulty: three wild bison went from 76% to 99% won. The colony and the crossing have more bravery, the crossing a second bison and the hills two more prairie dogs, and the woods and the briar needed nothing. Random fights wait for a decision.

**145. All it does is mock.** The designer's: the cheeky prairie dog runs and taunts in the same beat, twice a round, and doesn't bite any more. Somebody falls for it by beat 2 in nine of ten rounds, from half of them, and only some crash. It is as good as the average, so its crashes didn't have to hurt less. Alone in the training it hardly does anything to the dummy now, because that was its bites.

**146. Anything can come.** The designer's: random battles send four beasts now, half of the time of any species, and one in four has a single bramble and another one in four a single stampede. The stampede is one lane in one round, seen while placing, and a herd that is nobody's runs over whoever is on it. It borrows the lane, the animals and the hits of the stampede. They are won 86% of the time, from 99% with three bison, and what crosses the map hardly changes that. The colony stays at 90% because the first area should be easy, and the animals added to the crossing and the hills stay. The balance report plays every fight of the road and random battles now, instead of herds of three bison, so the lists of unfair herds are gone.

**147. They are happy to win.** The designer's: the winners celebrate and the losers run off, so they feel like animals and not like chess. Each species has a happy and a sad movement. In a fight nobody is sad, because they are already running, so that one waits for another mode. The result comes up about two seconds later after a win, and the map moves over it so nobody is covered. The designer has played random battles and finds them fair, and the single stampede stays as it is.

**148. Horizontal only.** Testers played upright, and most of what they said was about how that looked. Every screen had two designs and two rounds of tests, and the fields are wide anyway. So the designer dropped it: the vertical layout, the map that went up and the setting are gone, and an upright phone shows a drawing of a phone that turns until the bison in it stands. Small windows get the same layout, smaller, instead of one of their own.

**149. No steps with everything caught.** The designer's: once all the kinds are caught, the wild area stops announcing and showing Scan, Identify and Recognize, which made it look like one was still missing. The empty dashed boxes of the portrait and the cards go too.

**150. A rival at the dummy.** The designer's: another ship places animals too, and the team that takes the most from the dummy wins. Nobody attacks the other team, the dummy shoots at both, and both ships taze it, feed theirs or lift something at the same time. Only played in simulation so far. As agreed there is something to guess in 10% of the rounds, because a lift never beats a taze, and the nimble prairie dog decides the match. Proposed: a shot that is stopped goes back, each hit costs 10%, and only the bravery of a bellow counts. With that it is 35%, and 54% from round 4 on.

**151. The dummy jumps.** The designer's: bravery has to count the same everywhere, so instead the dummy jumps, its shot has other shapes, food adds up until somebody is hit, and a rock that stops a shot is thrown away so nobody can plan on moving it. In simulation all of it together has something to guess in 31% of the rounds, from 10%, and in the end the three tools are used as much. Losing the food of the whole team at once made nobody feed. The nimble prairie dog still wins too much.

**152. The dummy can be played.** The designer's: only one jump, at the end of beat 5, so a round can be planned from what is seen at its start, and then see what playing it says. Each round shows the shape of the shot while placing, and the dummy turns see-through when somebody is behind it. With one jump there is something to guess in 23% of the rounds, from 31% with two, and hardly anything in the first three. The nimble prairie dog still wins too much, and it waits for the game to be played.

**153. What playing the dummy said.** The designer's, seventeen changes. The dummy is another one, on three legs, and takes up the three places it looks like it does. Its shot looks for both teams, because on a tie it always went against whoever was ahead, which felt like being picked on: left alone it now hits both in 94% of the rounds, from 82%. The finisher only adds up what its own team did. What is thrown lands where there is room, 3.7 places from the closest one at the end, from 2.4. The map is seen before choosing. The last round feeds twice. The turning area and the "maybe" one are gone: a sign says the shape, and each tool shows what it would do before it is used. There is an opening scene, a turn order, a round over with both scores, bigger numbers for bigger hits, and bars that fill at the end. The nimble prairie dog wins 76% of the time it is only in one team, from 87%.

**154. A feast, and bravery as a bank.** The designer's, after playing again. Feeding twice in the last round was no use to whoever was tazed in it, so now everybody that is placed eats twice before it begins. Each bravery is one point and not two: a nimble bite was worth three. Nothing makes it more and nothing takes it away. Damage and bravery are seen together, a big number and a smaller yellow one, the round over is a single bar where blue pushes red, and bravery is there round by round, also in the end. In simulation feeding every time wins 34%, from 44%. The nimble prairie dog makes 15 points a round, from 21, and its team still wins 80%.

**155. The dummy goes online.** The designer likes how it plays. The last changes are only of how it looks: numbers have no box, only an edge in the color of the team, what food made bigger is light blue or orange, and bravery is smaller and yellow. The round over stays for three and a half seconds.

**156. The way back, scenes and a wider fight on phones.** The designer's, from watching testers: the way back stays in sight and asks before a match is dropped, because some thought the wild area was the whole game. Scenes that only played once after opening the game now play each time you come from the map, and the bison run got one. A random battle shows its ground before you choose, and the dummy of the training stands beside its stop on the map. On a phone the fight takes its bars to the top and its order to the bottom, and on every screen it loses the buttons for naming. What you decide goes on the left and what is about the match on the right.
157. **From testers: tap the animal itself, a walking scavenger with outlines on what flies, and a cheeky dog that taunts vultures down.** With choices at random the tricksters went from 75% to 49% and the vultures' woods from 85% to 94%: not settled yet.
