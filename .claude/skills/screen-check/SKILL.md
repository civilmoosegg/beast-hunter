---
name: screen-check
description: Checks everything the player sees in Beast hunter - text, marks on the map, cards, bars, menus, animations that explain a beast - on desktop and phone, and keeps words to a minimum. Use it whenever something visible is added, changed or removed, before delivering it, and whenever the user talks about the screen, the interface, readability, clutter, tutorials, "too much text", phones, or asks what the current screens look like. Also part of the new-beast skill.
---

# Screen check

The player should look at beasts, not read about them. Finding out how things work is the game, so every rule we spell out takes away something to discover, and a wall of text drives people away before the first fight.

If the user asked only for a check, change nothing: report and let them choose.

## What earns a place on the screen

Say it with the first of these that works:

1. **How a beast moves or stands.**
2. **A mark on the map:** a border, a marked place, a line. Never a hex: the player doesn't know there are any.
3. **A number, a dot or a bar** next to the thing it is about.
4. **One word,** two at most: a name, a button.
5. **A sentence.** Last resort. It has to be something the player can't act without and can't find out by trying.

So these don't belong on the screen:

- **Rules.** "Charges miss a beast that dodges and break a brace" is learned the first time it happens.
- **Descriptions of a behavior.** That is a three-step demo, below.
- **Instructions for something that can be tried safely.** A tap that does nothing, or a button that lights up, teaches faster.
- **Telling what just happened,** if the fight already showed it.
- **Predictions.** Only what is certain from where things stand. Arrows for a beast's first move were right 73% of the time and got removed as a distraction.

Words that leave the screen stay as labels for screen readers (`aria-label`), because a drawing says nothing to someone who can't see it.

## The three-step demo

How a beast is introduced, instead of a paragraph. A small looping scene in three steps: **it gets ready, it does its thing, and what that leaves behind.**

> Restless bison: it lines up, and its shadow runs along its line. It charges and hits. It runs back to prepare the next one.

- No words inside it. If it needs a caption, the scene is wrong.
- It reuses what exists: the beast's rig, its body language, the cues, the trees, boulder and burrows. Nothing drawn only for the demo.
- **Its events come from the rules,** by playing a small board that is set up for it. Then it can't show something the beast doesn't do, and it changes when the beast changes.
- Three steps in about five seconds. One habit, the one that decides whether to bring this beast. The rest is there to be discovered.
- Only one moves at a time. Nine loops at once are noise, and heavy on a phone.
- It has to be understood at the size of a card on a phone, and with the sound off.

## How to check

The game has to be running (see `CLAUDE.md`). Work in your own browser tab and at an address of your own, like `http://test.localhost:8123`. Settings and caught beasts are saved for each address, and `localhost:8123` has the user's.

1. In the console: `window.t = await import('/tools/page.js'); await t.look()`. It goes through every screen, counts the words, lists the sentences and finds what is cut off, covered, off the screen or too small to tap.
2. Do it at three sizes: **1280 by 800, 844 by 390 and 667 by 331,** which is a small phone with the bars of its browser. The game is always horizontal, so there is no upright one: at 390 by 844 only look at the drawing that asks for the phone to be turned. Reload after changing the size. If a word changed, also in Spanish, with `t.look('es')`: its words are longer, and that is where things stop fitting.
3. Take a screenshot of each screen that changed, at each size, and look at it. `t.start(herd, squad, places)` sets a board up. The numbers can't see whether something is ugly, confusing or in the wrong place.
4. `await t.demos()` draws every demo as a row of six pictures at the size of a phone. Look at each row and say what the beast does. If you need to know the rules to understand it, the scene is wrong.
5. `await t.fights(3)` plays whole fights. There should be no errors. It also says so when nothing is being drawn any more.
6. Answer the questions below, with the screenshots in front of you.

| Limits | Words |
|---|---|
| Choosing the squad | 50 |
| Placing | 40 |
| While a round plays | None in the bar. One or two over a beast, at most |
| The result | 15 |
| Any single text | 6 |

They are a starting point. Move them only with the user, not to make a check pass.

## Questions

- **Can someone who has never played start a fight without reading?** What would they tap first?
- **Which words could go today** without anybody missing them?
- **Is everything shown certain?**
- **Does anything give a wild beast away?** No label, color, icon, mark or order may say which personality it has. What was visible in the fight may stay visible in its body.
- **Does it work with the sound off?**
- **What does the eye go to first,** and is that the most important thing at that moment?
- **Is the same thing said twice?**
- **Is each mark different enough from the others** when they are on top of each other?

## Report

Give the user, in this order:

1. The verdict in one or two sentences.
2. A table: each screen, its words against the limit, and what doesn't fit, for the worst of the three sizes.
3. What to change, most important first. For each text: remove it, or what replaces it.
4. The screenshots worth looking at.
5. What only a person can judge, as two or three things to try.
