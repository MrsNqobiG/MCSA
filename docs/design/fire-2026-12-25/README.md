# Pull up to the fire (approved 25 Dec 2026)

**Limits first:** `index.html` is a picture you can tap, not app code. Its people, posts and counts are made up. Its fire ran only on a computer without a graphics chip, never on a real phone. Its photos are AI-made stand-ins; new ones are coming from the operator.

Open `index.html` in a browser from this folder. Start with Home and Rooms. **The newest section below wins over older ones.**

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

## Balance: withdrawn
The operator withdrew this request the same day: "ignore what I said about the previous balance thing". There are no fixed balance rules and no measuring test. The prototype keeps its current layout as a picture, not a rule.

## Check-in and rally (operator, 25 Dec: "Yes, build both")
The prototype (`index.html#check`, `index.html#rally`) is the look and feel. The rules below win over it.

**Check-in: bring the man who looks like today to the fire**
- Five drawn men, no faces-as-emotions: Heavy carries a log, Low sits on a stump, Okay folds his arms, Sharp gives a thumbs-up, Strong flexes. Each always shows its word.
- Drag, tap and arrow keys all work. Nothing is saved until "Check in". "Not today" is always there. He can change or take back his pick.
- The man stands beside the fire, never in it. No pick makes the fire look like it is failing.
- No points, streaks or counts. The scale, the consent gate, what is stored and where Heavy and Low lead stay exactly as built.
- The lines under each man are new wording: COPY-UNREVIEWED and ⟦CLINICIAN-UNSIGNED⟧.

**Rally: walk in and stand with him**
- Opens only after the author said yes, as decided (Q2b). Words still go through review as built ("In review").
- The line shows only men who really stood with him, up to what fits. One man is one man; the picture must look right with 1, 2 and 5. Never pad it.
- "Stand with him" is the Solidarity reaction that exists today, not a new count. "Step back" undoes it. His man walks in only after the server says yes; if it fails, say so.
- No confetti, raised fists, weapons or flags. It is steady, not a party.
- Where it opens from stays as built; the band on the prototype's Home is only a way in for the demo.

**Both**
- Best experience: photo, full motion. Offline-ready: no photo, motion stays. Battery saver and reduced motion: the finished picture, still.
- Draw the men in code (one jointed figure, no image download) until the Gemini pictures arrive. Stay inside the size budgets. Stop drawing when the screen is hidden. Measure on a slowed-down phone profile.
- Vibration is short and only answers a touch. No sound.
- Help stays in its place on both screens. The help and crisis screens are not touched.

## First page, colours, accessibility and rally photos (operator, 25 Dec, later)
The operator said "Yes, build it" to the first page and colours, then changed three things: light colours, the pill, and no avatars in the rally.

**First page (`#hi`)**
- It is the website's own logo moment (mcsaworld `LogoMoment.tsx`). **It plays by itself when the app opens; nothing depends on a swipe or scroll** (operator, 25 Dec, later; this replaces the scroll version): light behind, the emblem rises, M C S Λ opens into Men's Conference South Africa.
- **Opens in the light colours**, because light is the app's default. Dark only if he picked dark.
- It takes about 4 seconds. "I need help now" is there from the first moment and works before anything has loaded; it never waits for the animation. "Pull up a chair" and "Make it easier to read or hear" arrive as the full name lands.
- A tap or a key finishes it early. It does not replay when he comes back from Help or the reading settings. If the script fails or is slow, all the buttons show.
- The light slows down and stops within a minute, to spare the battery.
- "Make it easier to read or hear" now matches "I need help now": same width, border, font and 3px corners, with a small icon (operator, 25 Dec, later: "blend in more with the other buttons"; the pill is gone).
- **Keep everything the landing page does today:** "MCSA is for men 18 and over", the "I'm 18 or older" step, "I'm under 18", "What is MCSA?", "I'm here for someone else", the five languages, "Help is always one tap away", the form fallback on the help button. The prototype leaves these out to show the look; the app must not. The 18+ step has to stay on the landing before any content, so "Pull up a chair" can't replace it. If one screen can't hold them all at 320px and large text, let the page scroll and put the secondary links under the reveal.
- Reduced motion, Battery saver and Calm screen: the finished logo and full name, still. No WebGL: the CSS light.
- The light shader is the one in mcsaworld `fx/godrays.ts`, a port of MIT "Shaders" (© 2026 Shader Effects Inc.). Keep that credit and read the licence before it goes in.
- Two font files are new here (Montserrat 500, Cormorant Garamond 500 italic). Read each file's licence and record it before adding it, and stay in the first-visit budget. Use fonts the app already has if they don't fit.

**Colours**
Cream #f7f0e6, sand #d8c8b4, copper #cf9c74 (fill) and #e2b78f (words on dark), ink #0c0806, raised #1d1510 and #2a1f17, brown #6a432b (accent on light). Change them in the tokens override, never in a component. Avatar backdrops and photo skies are graded warm: no purple, bright yellow or teal. Contrast was measured on this prototype only; run the app's own check.

**Rally: photos, no avatars in Best experience**
- This replaces the row of avatars. Hard times: one photo before, and on "Stand with him" (after the server says yes) it fades to men standing together. Good news: one bright photo.
- The photo is a scene. It never claims to show the men who stood; the words say how many did.
- Today's photos are stand-ins from the website. The operator is making three: rally-hard-alone, rally-hard-together, rally-good.
- Offline-ready and Battery saver have no photo, so they keep the drawn men, and those show only men who really stood.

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
