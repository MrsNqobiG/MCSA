# Real-phone offline checks: iPhone (G-158) and the silent switch (E-171)

*Session B, 10 Nov 2026. Post-demo workstream 5 item 4. These need the operator's own phones; no automated tool can stand in. What is proven today, and how, is in the claims table of `docs/submission/DEMO_SCRIPT.md` (Chromium, Firefox and Android emulation; **WebKit and iPhone unproven**: under the test tool WebKit completes no offline navigation, so those legs return early and count as unproven, never as passing).*

Use synthetic data only (the demo handles from the runbook). Never your own name or number. For every step write PASS, FAIL or UNSURE and a few words. **Never let a call ring through**: cancel in the dialler.

## A. iPhone offline (G-158)

Phone: any iPhone on a current iOS, Safari. Write down the model and iOS version.

| # | Do | Expect |
|---|---|---|
| A1 | With signal, open the app link in Safari. Let the first screen finish loading. Open Home, then the help card (`/help`). Wait 10 seconds on each. | Each page loads. |
| A2 | Close Safari fully (swipe it away). Turn on airplane mode. Check Wi-Fi is off too. | The status bar shows the plane. |
| A3 | Open Safari and the same link. | Either the app's first screen or the help card, **never** Safari's "You are not connected" page. Write which. |
| A4 | Open `/help` from the address bar. | The help card with every number. |
| A5 | Press one number. | The dialler opens with it. **Cancel.** |
| A6 | Add the app to the Home Screen (Share → Add to Home Screen) **with signal**, open it once, close it, then airplane mode and open it from the icon. | As A3. |
| A7 | Signed in, airplane mode, press "I'm not safe right now". | The numbers stay on screen and it says it is kept on this phone. |
| A8 | Airplane mode off. Wait up to 2 minutes with the app open. | It says it was sent (the demo database shows one ticket). |

## B. The silent switch and Do Not Disturb (E-171)

Why: an alert that only makes a sound fails a Deaf man and fails anyone whose phone is on silent. Our rule: alerts always show in words, and buzz too where the phone allows (`src/lib/access-prefs.js`, `signal`). The browser decides what a silent switch does; we must see it on real phones.

| # | Phone | Do | Expect |
|---|---|---|---|
| B1 | Android | Open `/tools/box`, tick "Buzz when it's time to change", start 1 minute. | A short buzz at each change; the words change too. |
| B2 | Android, ring mode silent / vibrate off | Repeat B1. | Note whether it still buzzes. The words must change either way. |
| B3 | Android | Turn on Calm screen in `/access`, repeat B1. | No buzz at all; the square does not move; the words change. |
| B4 | iPhone | Repeat B1. | Safari has no vibration for web pages: **no buzz is expected**; the words must change. Write what happens. |
| B5 | iPhone, silent switch on | Repeat B4. | As B4. |
| B6 | Either | `/access` → "Read the help numbers aloud", with the silent switch on. | Note whether the voice speaks on silent. The numbers stay on the help card either way. |

## C. A shared phone: what the last man chose (F327)

Why: a phone can keep a whole page alive and show it again on Back. None of the test browsers here does that, so it was only imitated. Two demo handles are needed, each with a Plan and a grootman.

| # | Phone | Do | Expect |
|---|---|---|---|
| C1 | iPhone and Android | As the first man, open "Share with my grootman" on My goals and tick the consent. Do not send. Open Help, log out from Settings, sign in as the second man, then press Back until My goals shows. | Only the second man's goals or none. The consent is not ticked. |
| C2 | iPhone and Android | The same with "Who'll back this Plan?" | As C1. No name the first man picked. |
| C3 | iPhone and Android | The same with a new link-up (the venue tick), a new Plan (the theme) and the Brothers' Fund (what he needs, which brother). | Nothing the first man ticked or picked. |
| C4 | iPhone and Android | Signed out. Join, tick the three boxes on the notice, change a switch, then go to another website in the same tab. Press Back until MCSA shows. | The choice between member and professional. On the notice no box is ticked; after ticking again, the switches as the app sets them. |
| C5 | iPhone and Android | As C4, but press HELP before leaving for the other website. | The help numbers are still up. Leaving HELP shows the choice between member and professional, and the notice after it has no box ticked. |
| C6 | iPhone and Android | As the first man, open your profile in the app and leave it open. Let that sign-in end by itself (or end it from My sessions on another phone). Sign in as the second man in another tab, then go back to the first tab. | At once: "This page is closed." with Help, then MCSA opens for the second man. Nothing of the first man's to read. |
| C7 | iPhone and Android, also as an installed app | As C6, but turn on flight mode before going back to the first tab. | The cover, or MCSA from the phone's own copy, never the browser's error page. Help shows the numbers. |

## Results table

| Phone, OS, browser | Date | Tester |
|---|---|---|
| | | |

| Step | PASS / FAIL / UNSURE | What happened |
|---|---|---|
| A1 | | |

Send the table back as it is. Each FAIL becomes a ledger row with a guard. Until this runs, the report says "unproven on iPhone".
