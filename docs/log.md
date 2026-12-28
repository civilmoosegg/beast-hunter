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
