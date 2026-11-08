# Demo on an Android phone over USB, and the demo-day checklist (10 Nov 2026)

**For:** the operator, running the demo from a laptop with an Android phone attached by USB (Master Plan §2.6 U11; operator 8 Nov: no hosting). **Status:** written 8 Nov by Claude Code; **not yet rehearsed on the operator's phone**. Every step below is one the build's tests prove on a desktop browser, but nothing here has been tried on that device.

## Why USB
Nothing is deployed, so the phone reaches the laptop through USB with `adb reverse`. The phone's Chrome then sees the app at `http://localhost:3000`. Chrome treats `localhost` as a secure origin, so the service worker (which keeps the app working with no signal) and the secure session cookie are allowed. No tunnel, no hosting and no iPhone: an iPhone needs a tunnel or hosting, which is a §12.2 stop.

## One-time setup (the day before)
1. Phone: Settings → About phone → tap **Build number** 7 times; then Developer options → **USB debugging** on.
2. Laptop: install Android platform-tools (`adb`) from developer.android.com (the official site only). Check: `adb devices` lists the phone after you accept the prompt on it.
3. Clean phone profile (risk **Y2**): sign out of personal accounts in Chrome on that profile, and turn on **Do Not Disturb**.

## On the day, in this order
1. **A fresh database with demo data only** (so no test accounts appear in lists):
   ```
   npm run migrate && npm run provision:db
   node tools/seed-demo.mjs        # prints the passphrases for Mod_demo and the demo experts — note them
   node tools/seed-gbv-demo.mjs
   node tools/demo-preflight.mjs  # must print PASS: no test expert on A22, no test account on the on-call roster
   npm run build && node --env-file=.env build/index.js
   ```
2. **Connect the phone:** `adb reverse tcp:3000 tcp:3000`. On the phone, open Chrome at `http://localhost:3000`.
3. **Open the app twice with signal (risk Y4):** load Home, wait about 5 seconds, close the tab, and open it again. That installs the service worker and caches the app and its pictures. Skip this and the cold open in step 5 fails.
4. **Second device for the expert (risk Y3):** sign in as a demo expert on the laptop (or a second phone) and switch **On call**, so that if a judge taps "I'm not safe" a person can claim it live.
5. **Airplane mode, then a cold open:** swipe Chrome away, switch on airplane mode, open `http://localhost:3000` again. The app opens and the numbers are one tap away (script section 1c).
   - With no signal from the start, the app cannot confirm he is signed in. "I'm not safe" then shows the numbers but **keeps no request**. Show the "saved on this phone" line only by dropping signal **while** the app is open (script 1b.3).
6. **/help** at `http://localhost:3000/help`: the numbers, with no script and no account.

## Demo-day checklist (risks Y1–Y6, from `MCSA_Weaknesses_Threats_v1.md` §14)
- [ ] **Y1 — venue Wi-Fi fails:** nothing needs Wi-Fi; the phone runs over USB. Keep a second phone's hotspot as a fallback for the laptop, and a **recorded backup video** of the 6-minute path.
- [ ] **Y2 — notifications or personal data on screen:** the clean profile, Do Not Disturb on, no other apps open.
- [ ] **Y3 — a judge taps "I'm not safe":** the demo expert is on call on the second device and claims it. Say plainly: the alert to a phone is a test sender today.
- [ ] **Y4 — the cold start fails:** the app was opened twice with signal (step 3).
- [ ] **Y5 — time overrun:** follow the running order in `DEMO_SCRIPT.md` (about 6 minutes), or the 3-minute version; rehearse it with a timer.
- [ ] **Y6 — "has a real man used it?":** no. No real man, professional or moderator has used it; the hallway test has not run. Point to `HONESTY_REPORT.md` §0.

## What to record after the rehearsal
Note in `BUILD_LEDGER.md` (or tell Claude Code): the phone model and Chrome version; whether each step worked; the time for the 6-minute path. Until then, this runbook is unproven on a phone.
