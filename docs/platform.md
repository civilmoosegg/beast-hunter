# Where the game lives

**Pending: nothing is decided here.** The question came up because dragging and long presses don't always feel under control on a phone. It is about two different things: the language, and where the game runs.

## The language is not what limits touch

The browser decides which gestures it keeps for itself, whatever language the game is written in. TypeScript, or anything else that ends up in a page, has the same limits. What gives more control is leaving the browser's window.

Much can still be done from here:

- **Done already:** the wild area tells the browser to leave its gestures alone, follows a finger that leaves the canvas, and blocks the menu of a long press.
- **Not done:** the fight's map only listens to taps, so nothing can be dragged or held there. The menu of a long press is only blocked on the wild area's canvas, not on buttons and cards. Nothing asks iPhones to skip their own long press menu. When the system takes a finger away, the hold is lost with no grace.
- **Out of reach in a browser tab:** swipes from the edge of the screen, the bars that come and go, and vibration on an iPhone.

## Where it can run

| | For | Against |
|---|---|---|
| **A page of its own,** as now | One link and nothing to install. Every push is live in minutes. The same game on a computer and a phone | The browser's bars and edge swipes. Safari can erase what was caught after seven days of using it without a visit |
| **The same page, installed** on the home screen | No bars, and its own icon. Little work, and the link still works | Few people know how to install one. Edge swipes and vibration on an iPhone stay the same |
| **Inside another page,** like itch.io | People find it there, and leave comments | The least control: less room, the page around it can scroll, and it may not keep what was caught. On a phone it needs a button to open it whole |
| **An app that wraps this same code** (Capacitor, for example) | Full screen, a fixed orientation, vibration, a save that stays, and the stores. The code stays as it is | Accounts, reviews and slower updates. Google charges once and Apple every year, and an iPhone build needs a Mac or a service that has one. It is still a web view, so drawing is no faster |
| **Rewritten in an engine** (Godot, for example) | The most control and tools for animation, and every platform | About 6,000 lines again, with the drawing, movement and sound that are made by hand. Months without testing ideas, and its web version is heavier to load |

## Recommendation

Stay in JavaScript, and go one step at a time, stopping when touch feels right:

1. **Write down each gesture that fails,** with the phone and the browser. Without that list we can't tell which step fixes it.
2. **Fix them here,** starting with what is listed as not done.
3. **Make the page installable.**
4. **Wrap it as an app** when there is a reason to be in a store, or a gesture that only an app can fix.

itch.io is for being found, not for control. It should offer the game whole, not in a small frame.

**When to think about an engine again:** the game is fun and its rules have settled, and something we need is impossible or too slow here. The rules never touch the page, so they are the easiest part to take along. That is a reason not to hurry: waiting doesn't make moving much harder.
