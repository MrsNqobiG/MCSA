# Pull up to the fire (approved 25 Dec 2026)

**Limits first:** `index.html` is a picture you can tap, not app code. Its people, posts and counts are made up. Its fire ran only on a computer without a graphics chip, never on a real phone. Its photos are AI-made stand-ins; new ones are coming from the operator.

Open `index.html` in a browser from this folder. Start with Home and Rooms.

## The idea
One live fire runs through the app and answers what a man does. Each screen has one strong thing on it. Everything else is type, space and thin lines. Photos are for places and moments; drawings are for people.

## What each screen gets
| Screen | The strong thing | Around it |
|---|---|---|
| Home | Six of the posts Home already shows, their avatars in a ring round the fire. Drag, or use the arrows, to bring a man forward; his words appear large. Respect and Solidarity throw sparks and lift the flame. | Today, the check-in strip, then every post newest first in open rows |
| Rooms | Full-width bands, one per room. The band a man taps becomes the room's header. | No counts. Everything the page does today still works |
| Check-in | The flame grows or sinks as he moves the coal | Same choices, words, faces and routing as today |
| A room | His brothers' words, without boxes | Who said it, when, and the reply box |
| Map | The country lit by embers | Same opt-in and rounding as today |
| Learn | One lesson large | The rest in a plain list, never sideways only |
| You | His avatar, large | Settings as ordinary rows |

A container stays where it does a job: a button, a field, a picture he taps, or one item unlike its neighbours.

## What must not change
- Words, order, notifications and logic stay as built (11 Nov decision). The prototype's words are samples. If a screen needs new words, mark them ⟦COPY-UNREVIEWED⟧. If the layout can't work without changing the order, stop and ask.
- Help and crisis screens, the crisis card and the heavy-day card: untouched and plain. Help stays the first focusable element and within three taps everywhere.
- The ring shows only posts his feed already shows him, under the same mute, block and support-room rules. It never suggests who is online. No streaks, scores or rankings.
- Light by default, dark ready. 3px corners. No new library. Within 140 kB of scripts and 18 kB of styles for the first visit, 300 kB a route, and 520 / 96 kB in total.

## Balance (operator, 25 Dec: "a little bit more like perfectionism", "can they all be like the same size", "overall like visual balance")
These hold on every screen. Where one can't, say why in the PR.

- **One margin.** 24px left and right on every screen, 16px on phones 345px wide or less. Nothing else sets its own.
- **One button size.** 52px high, 3px corners, one typeface. The main button fills the width. Two side by side are equal halves with 12px between. Two stacked are the same width and height.
- **Icon buttons** are 48 by 48. Help is 80 by 48, in the same place on every screen the look covers. The help pages themselves are not touched.
- **One axis per block.** What belongs to the fire or his avatar is centred on it: name, words, arrows and buttons. Lists, rooms and settings align left. Never both in one block.
- **Mirrored things match.** Arrows sit the same distance from each edge. Avatars in the ring sit level left and right when a man is in front.
- **Spacing steps:** 8, 12, 16, 24, 32, 48. No in-between values.
- **Page titles** start at the same height, with the same gap to the line under them and to what follows.
- **Things hold still.** Going from man to man, the words keep one fixed space so the buttons never jump. The chosen tab changes colour and fill, never position.
- **Rows match:** 48px avatars, 16px gap, 16px above and below, one thin line. Grids fill their last row where the content allows.
- **No stray last words.** Balance short centred lines; avoid one word alone on a line.
- **Larger text wins over the fixed sizes:** heights become minimums, and nothing is cut off.

**GUARD:** a browser test that measures button heights, margins and paired widths on each rebuilt screen at 320 and 390px, so balance can't drift.

## The three phone modes
- **Best experience:** photos, live fire, sparks.
- **Offline-ready:** no photos, live fire over plain warm tones.
- **Battery saver, or reduced motion:** one still flame. Nothing moves.

## The fire
- A small WebGL shader on a low-resolution canvas, loaded only by the screens that show it.
- It stops when the tab is hidden, when it scrolls out of view, and when the screen changes.
- No WebGL, a lost context, or a slow phone: show the still flame. Measure frame time and step down by itself.
- It is decoration: hidden from screen readers. Every meaning is also in words.

## Must work without dragging
Arrows and the keyboard move the ring and the check-in coal. The man in front is announced once. Targets are 48px. It holds at 320px and at large text.

## Open
- **Clinician:** whether a small flame for "Heavy" could read as failing. Until signed, treat as ⟦CLINICIAN-UNSIGNED⟧.
- **People:** a real cheap Android, TalkBack, and a handful of men trying Home and Rooms.
