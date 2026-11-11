# TalkBack test plan: for the operator, on his own Android phone

*Session B, L400 (10 Nov 2026). Post-demo build, workstream 2 item 1. TalkBack has **never** been run on a real phone for this app. Everything automated so far (axe on every screen at 320 px, scan steps, text spacing) checks markup. It does not check what a man hears. This plan is the human check. Nothing is "accessible" until a person has run it, and after that the report still only says what was tested.*

## Before you start (10 minutes, once)

1. Use your own Android phone. Write down its make, model and Android version in the results table at the end.
2. Open the app link in **Chrome**. Let the first screen load fully **with signal** (the app keeps itself on the phone after one full visit).
3. Turn TalkBack on: **Settings → Accessibility → TalkBack → On**. On most phones, holding both volume keys for 3 seconds also toggles it. Practise turning it **off** first, so you can always get out.
4. The TalkBack moves you will use:
   - **swipe right / left**: next / previous item;
   - **double-tap anywhere**: press the item TalkBack is on;
   - **swipe up then down**: change what swiping moves by (headings, links, controls). Set it to **Headings** for step H below;
   - **two-finger swipe**: scroll.
5. Use **synthetic data only**: the demo handle the runbook gives you. Never your own name or number.
6. For each step write **PASS**, **FAIL** or **UNSURE** with a few words on what you heard. UNSURE is a good answer: it tells us what to look at.

## What "pass" means for every step

- Every control is read with a **name** you could say out loud, and a **role** ("button", "link", "switch", "heading", "edit box").
- A switch says whether it is **on or off**.
- Nothing important is said **only by colour** (for example, the mood: you should hear a word, not just a colour).
- When something is sent, fails, or is kept on the phone because there is no signal, you **hear it** without moving your finger.
- You never get stuck: swiping always moves on, and the back gesture always works.

## Part 1: the crisis path (do this first, and twice: once with signal, once in airplane mode)

| # | Screen | What to do | What you should hear |
|---|---|---|---|
| C1 | Any first screen (A0 Landing) | Open the app. Swipe right **once**. | The first thing after the page title is the help link: "Help — talk to someone now", link or button. Count your swipes to it and write the number. |
| C2 | A0 → Help | Double-tap the help link. | The help card opens. The first thing read is a heading, then the **numbers**, each read as a phone number with the organisation's name. |
| C3 | Help card | Swipe through every row. | Each row: the name, what it is for, then a "call" link. The WhatsApp row says it opens WhatsApp. Nothing is read as just "link". |
| C4 | Help card | Double-tap one call link, then **cancel the call in the dialler before it rings**. | The phone's dialler opens with the number filled in. **Do not let it ring.** |
| C5 | A8 Help (inside the app) | From Home, find and press the help button. | Same as C2: numbers first. |
| C6 | A7 Crisis routing | Open `?screen=crisis` (the runbook link). Swipe through. | The numbers are read **before** any question. "I'm not safe right now" is a button with that name. |
| C7 | A9 Check-in | Open the check-in. Swipe through the faces. | Each face is read as a **word** ("Not okay", "Okay"…), not a colour or an emoji name. The heaviest face says what it will do. |
| C8 | A9 → heaviest face | Double-tap the heaviest face. | The help card or crisis screen opens, numbers first. You hear that it opened. |
| C9 | Airplane mode | Turn on airplane mode. Close Chrome fully. Open the app again. Repeat C1–C3. | Everything in C1–C3 still works. If anything is read as "page not available", write FAIL. |
| C10 | Airplane mode, signed in | Press "I'm not safe right now". | You hear that it is **kept on this phone and will be sent when the signal is back**, and the numbers are still there. |
| C11 | Signal back | Turn airplane mode off. Wait 30 seconds. | You hear (or can find) that it was sent. |

## Part 2: joining and consent

| # | Screen | What to do | What you should hear |
|---|---|---|---|
| J1 | A1 Role fork | Swipe through. | Two choices, each a button with its full words. |
| J2 | A2 Informed consent | Swipe through the whole notice. | All of it is read in order. Links say where they go. |
| J3 | A2b Your data, your call | Swipe to each switch. Double-tap one. | Each is a **switch** with its name and "on" or "off". After the tap you hear the new state. "Not now — just show me the help numbers" is a button. |
| J4 | A3 Describe your avatar | Type a short description with the TalkBack keyboard. | The edit box has a name. The choices that come back each have a name. |
| J5 | Join panel | Choose a handle and passphrase. | Each box is named. An error is read **at once** when it appears. |
| J6 | Recovery codes | Swipe through. | Each code is read character by character on request. The "I've saved them" control is named. |

## Part 3: member screens (every screen once)

For each: open it, swipe from the top to the bottom, then press its main button. Write the number of swipes to the help link (Part 1 C1 method) and anything unnamed.

| # | Screen | Main button to try |
|---|---|---|
| M1 | A4 Home feed | Respect on a post; Report on a post (must be a button, never a long press) |
| M2 | A5 Composer | Write a short post and send it. You hear "sent", or "kept on this phone" with no signal. |
| M3 | A6 Sticker picker | Pick a sticker. Each sticker has a name. |
| M4 | A10 Room | Join or leave. You hear the change. |
| M5 | A11 Room discovery | Open a room. |
| M6 | A12 Rally moment | Solidarity. |
| M7 | A13 Brotherhood map | Swipe through. Nothing is only a dot or colour. |
| M8 | A14 Profile / A15 Member | Report a member (button). |
| M9 | A16 Search | Type in the search box. Results are announced. |
| M10 | A17 Saved | Swipe through. |
| M11 | A18 Room settings | Each switch reads on/off. |
| M12 | A19 / A20 DMs | Open a conversation, send a message. You hear it was sent. |
| M13 | A26 Notifications | "Mark all read". |
| M14 | A22–A24 Experts and booking | Pick a time. Unavailable times say "unavailable". |
| M15 | L1 Learn / L2 Lesson | Play a lesson; mark it done. |
| M16 | S1 Settings / S2 Privacy | Each row and switch. |
| M17 | Accessibility settings (N31) | Each setting reads its name and its state; change text size and listen that the page still reads in order. |

## Part 4: headings and moving fast

| # | What to do | What you should hear |
|---|---|---|
| H1 | On any screen, set TalkBack to move by **Headings**, then swipe down. | One main heading per screen, with the screen's own title. |
| H2 | Move between screens with the bottom tabs. | When a new screen opens, its name is announced. |

## Part 5: staff pages (only with a synthetic staff account from the runbook)

| # | Page | What you should hear |
|---|---|---|
| S1 | `/expert` | Each ticket as a heading or list item, with its time and state read as words. "Claim ticket from 14:02", not just "Claim". The "why" box has a label. A new ticket is announced without moving your finger. |
| S2 | `/review` | Each item, its label, the "why" box. |
| S3 | `/moderate` | Each queue item and its actions. |

## Results table (fill in)

| Phone, Android version, Chrome version | Date | Tester |
|---|---|---|
| | | |

| Step | PASS / FAIL / UNSURE | What you heard (a few words) | Swipes to help |
|---|---|---|---|
| C1 | | | |
| … | | | |

Send the table back as it is. Each FAIL becomes a ledger row with a test that would have caught it (the ratchet). Nothing in this plan is marked passed until you have run it.
