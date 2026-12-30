# Demo on an Android phone over USB, and the demo-day checklist (10 Nov 2026)

**For:** the operator, running the demo from this laptop with an Android phone attached by USB (Master Plan §2.6 U11; operator 8 Nov: no hosting).

**Status:** rewritten 8 Nov after a check of every step against the code (L144). The start command, the sign-ins over plain http and the spoken path are exercised by `tests/demo/spoken-path.spec.ts` on a phone-sized desktop browser (L145). **Not yet tried on the operator's phone:** the USB link, the phone's own Chrome, and your timing. That is what the rehearsal is for.

## The link: the simplest way to run it, on the laptop and the phone
No cable and no `adb`. From the project folder, with the laptop plugged in and its lid open:
```
node tools/demo-link.mjs --env .env.demo-cloud --port 3001 --gate 3011 --name current
```
Wait for `READY current: https://…`. Open that address on both the laptop and the phone. Links are listed in `scripts/dev/demo-links.log`, the password is in `scripts/dev/demo-link-password.log` and the accounts are in `scripts/dev/mcsa_demo_cloud-seed.log` (all git-ignored). Any username works; only the password is checked.

- **`/help` opens with no password** (operator, 9 Nov); everything else asks for it. Anyone with the address can read the numbers, which a person has not yet checked. A refused or locked-out person is pointed to `/help`.
- **It says `READY` only once the tunnel is connected,** and `LINK DOWN` if the tunnel or app stops later. With no internet it stops with a plain message.

- **The address changes every time this restarts,** so start it once and leave that window open. A clean reset: stop it, run `npm run build` only if the code changed (if that fails, do not reset), then `node tools/demo-db.mjs --reset --db mcsa_demo_cloud --env .env.demo-cloud`, then start it again.
- **It needs internet on the laptop and the phone.** A quick tunnel has no uptime promise, so the USB route below is the backup: keep it ready if the venue's connection is doubtful.
- **Do not stop the server during the demo over the link:** it drops the link and changes the address. Where the script says "stop the server" (sections 1, 1b step 3 and 1c), put the **phone in airplane mode** instead: with no USB cable, that really does cut it off. Say "this phone has no signal". Open the app twice with signal first. Turn signal back on for the next section.
- Everything else below (who is signed in where, the bookmark, the checklist) applies, with this address in place of `localhost:3000`.

## Why USB
Nothing is deployed, so the phone reaches the laptop through USB with `adb reverse`. The phone's Chrome then sees the app at `http://localhost:3000`, which Chrome treats as a secure origin. An iPhone would need a tunnel or hosting, which is a §12.2 stop.

**Use that exact address everywhere, on the laptop too.** `127.0.0.1:3000` will refuse every form.

**Airplane mode does not cut the phone off from the server,** because USB is not a radio. To show "no server", stop the server (Ctrl-C). The script says when.

## One-time setup (the day before)
These commands work in PowerShell or Git Bash, run from the project folder.

1. Phone: Settings → About phone → tap **Build number** 7 times; then Developer options → **USB debugging** on.
2. Laptop: install Android platform-tools (`adb`) from developer.android.com (the official site only). Check: `adb devices` lists the phone after you accept the prompt on it.
3. Clean phone profile (risk **Y2**): sign out of personal accounts in Chrome on that profile, and turn on **Do Not Disturb**.
4. Build the demo database and build the app:
   ```
   npm run build
   node tools/demo-db.mjs --reset
   ```
   It must end with `PASS demo-preflight`. It creates `.env.demo` (git-ignored) and its own database, `mcsa_demo`. The test helpers refuse that name and this tool refuses every name without "demo", so tests and the demo cannot reach each other.
5. **Your authenticator, once:** open `scripts/dev/mcsa_demo-seed.log` (git-ignored). Add the line **authenticator key for demo staff** to an authenticator app on a device that is not the demo phone. Every demo staff account uses this one key, and it survives later resets, so you only do this once. Keep the key off any screen a judge can see.

## On the day, in this order
1. **A clean database and the server.** Stop the server first if one is running (Ctrl-C in its window). Only if the code changed since the last build (a pull, an edit), or if `demo-start` says that the build is too old, build first with `npm run build`. **If the build fails, stop: do not reset,** and find out why. Then:
   ```
   node tools/demo-db.mjs --reset
   node tools/demo-start.mjs
   ```
   Wait for `READY at http://localhost:3000`. It will not start unless the preflight passes. Leave this window open. **A reset changes the passphrases:** read them again from `scripts/dev/mcsa_demo-seed.log`. `ManA_demo` and `ManB_demo` are created when the server first starts, and their lines are added to that file.

   **After this point, run no test or helper on this laptop.** They cannot touch `mcsa_demo`, but they take the memory and the CPU.
2. **Connect the phone,** in a second window: `adb reverse tcp:3000 tcp:3000`. If the cable is pulled, run it again.
3. **Who is signed in where.** One browser profile holds one session:

   | Where | Who | Used in |
   |---|---|---|
   | Phone, normal Chrome | **ManA_demo**, signed in at `/signin` | 1b, 1c |
   | Phone, Incognito | nobody yet: the new man who joins | 1, 2, 3 |
   | Laptop, profile 1 | **Dr_Mokoena_demo**, on `/expert` | 1b |
   | Laptop, profile 2 | **Mod_demo**, on `/moderate` | 5c |
   | Laptop, profile 3 | **ManB_demo**, on Home | 5c |

   Staff sign-ins ask for an authenticator code. A code already used is refused, so a sign-in may wait up to about 30 seconds for the next one. Sessions last 12 hours: sign in on the day, not the night before.
4. **The expert is already on call.** The screen says **On call** and its button says "Go off call". **Do not tap it.** The backup expert is Dr_Ndlovu_demo.
5. **Bookmark the crisis screen on the phone:** `http://localhost:3000/?screen=crisis`. Section 1b opens it, because the HELP tab on Home goes straight to the numbers and has no "I'm not safe" button.
6. **Open the app twice with signal, in both phone windows (risk Y4):** load Home, wait about 5 seconds, close the tab, open it again. That installs the service worker and caches the app. Skip this and the cold open fails. Do the same for `/help` in Incognito.
7. **/help** at `http://localhost:3000/help`: the numbers, with no script and no account.

## Between the rehearsal and the show
Stop the server, then run step 1 of "On the day" again (no build unless the code changed), then steps 3 to 6. A rehearsal leaves tickets, reports and posts behind, and removes man A's post. Do it within 12 hours of the show.

## Demo-day checklist (risks Y1–Y6, from `MCSA_Weaknesses_Threats_v1.md` §14)
- [ ] **Y1 — venue Wi-Fi fails:** nothing needs Wi-Fi; the phone runs over USB and the server listens on this laptop only. Keep a **recorded backup video** of the 6-minute path.
- [ ] **Y2 — notifications or personal data on screen:** the clean profile, Do Not Disturb on, no other apps open.
- [ ] **Y3 — a judge taps HELP:** it shows the numbers, and nobody is told. Say so: only the "I'm not safe" button sends a request to the on-call team, and it is reached from the composer's or a message's "Talk to someone". Say plainly: **no phone is alerted today; the alert waits as pending until a real provider is approved.**
- [ ] **Y4 — the cold start fails:** the app was opened twice with signal (step 6).
- [ ] **Y5 — time overrun:** follow the running order in `DEMO_SCRIPT.md` (about 6 minutes), or the 3-minute version; rehearse it with a timer.
- [ ] **Y6 — "has a real man used it?":** no. No real man, professional or moderator has used it; the hallway test has not run. Point to `HONESTY_REPORT.md` §0.

## What to record after the rehearsal
Tell Claude Code, or note in `BUILD_LEDGER.md`: the phone model and Chrome version; whether each step worked; the time for the 6-minute path. Until then, this runbook is unproven on a phone.
