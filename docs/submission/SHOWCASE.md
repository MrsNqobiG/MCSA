# Showcase: everything built so far, and what proves it (10 Nov 2026)

*Generated from `config/showcase.v0.json`, the same list the demo-only `/showcase` page shows. Synthetic data only. **Limits first:** nothing here has been checked on a real phone or with TalkBack; the browser tests run in a phone-sized Chrome (Chromium); offline is unproven on iPhone/WebKit. The merged `build/showcase` had its own full regression on 11 Nov (L427, sbfinal5 on `24faf12`: audits 25/25, Tier-1 + unit 836, Chromium 347/347). `/showcase` ships in every build but answers 404 unless the server sets both `SHOWCASE=on` and `CLINICAL_RULES_MODE=demo`.*

**In total:** 23 work · 8 partly · 4 on the fire.

**Status words.** WORKS: a named test proves it end to end. PARTLY: some of it is real, some is demo or unsaved. ON THE FIRE: built as a design, or closed by a decision; nothing saved yet.

**Where the counts come from.** The merged branch's full run, `scripts/dev/sbfinal5-*.log` (L427: Chromium 347/347, which covers every spec named below). Before it, session B's run `sbfinal4` (Chromium 322/324; the two failures were the 4×-CPU timing tests, which failed the same way on session A's branch at the time: L419). Security specs (`access-log`, `admin-chain`, `admin-decrypt`, `lockdown`): the security session's full run ws6r5 on `build/post-demo-security` (Chromium 271/271). Session A's crisis specs: its run a8 on `build/v2-next` (Chromium 277/277).

## Help and crisis  (3 works · 0 partly · 0 on the fire)

| Feature | What it does | Status | Proof | Try it | Account |
|---|---|---|---|---|---|
| The help card | Every number, ready to tap. No account, no data, no JavaScript needed. | WORKS | crisis-path.spec.ts, gbv.spec.ts | `/help` | none |
| "I'm not safe right now" | Numbers first, then a request a human on call claims. | WORKS | crisis-ticket.spec.ts, help-not-safe.spec.ts | `/?screen=crisis` | Sipho_showcase (Crisis features on) |
| The heaviest face opens help | The darkest check-in face goes straight to the numbers. | WORKS | heavy-tap-help.spec.ts | `/?screen=home&overlay=checkin` | any member |

## Joining and consent  (2 works · 0 partly · 0 on the fire)

| Feature | What it does | Status | Proof | Try it | Account |
|---|---|---|---|---|---|
| Joining | A handle, a passphrase, the plain-language notice, and four switches he controls. | WORKS | onboarding.spec.ts | `/?screen=landing` | none (make a new one) |
| Privacy centre | Every consent switch, his data to download, and deleting his account. | WORKS | privacy-checkin.spec.ts, consent-session-race.spec.ts, switch-role.spec.ts | `/?screen=privacy` | any member |

## Home and Firesides  (1 works · 4 partly · 1 on the fire)

| Feature | What it does | Status | Proof | Try it | Account |
|---|---|---|---|---|---|
| Home feed | Posts from his rooms; Respect; Report on every post. | PARTLY | recovery-feed.spec.ts, reactions-membership.spec.ts | `/?screen=home` | Kagiso_showcase |
| Firesides (rooms) | Join, read and write in a room; leave from its settings. | PARTLY | reactions-membership.spec.ts | `/?screen=rooms` | any member |
| Better Man Journey | The room for what happens at home: believed first, its own threads, a report control. | PARTLY | gbv.spec.ts | `/?screen=rooms` | Lwazi_showcase |
| Private Firesides: LGBTQ+ men | Consent first; never shown to anyone outside; members talk inside. | WORKS | firesides.spec.ts, tier1/firesides.test.ts | `/firesides` | Sipho_showcase or Kagiso_showcase (members) |
| Private Firesides: blind and partially sighted, Deaf and hard of hearing, men who use wheelchairs | Built; closed until the screen-reader check on a real phone and the accessibility sign-off. | ON THE FIRE | tier1/firesides.test.ts (discovery gate) | `/firesides` | any member |
| Rally | A man asks for a rally on his post; a moderator decides. | PARTLY | rally.spec.ts | `/?screen=rally` | Sipho_showcase |

## Check-in, Better Man and calm tools  (3 works · 0 partly · 0 on the fire)

| Feature | What it does | Status | Proof | Try it | Account |
|---|---|---|---|---|---|
| Daily check-in | Five faces, each with a word; stored encrypted at one size. | WORKS | privacy-checkin.spec.ts | `/?screen=home&overlay=checkin` | any member |
| Calm tools | Box breathing and cyclic sighing, 1 to 5 minutes, Stop always there. | WORKS | tools.spec.ts | `/tools` | none |
| Learn | Lessons step by step; progress saved. | WORKS | notifications-learn.spec.ts | `/?screen=learn` | any member |

## Messages  (2 works · 0 partly · 0 on the fire)

| Feature | What it does | Status | Proof | Try it | Account |
|---|---|---|---|---|---|
| Direct messages | Earned after time in the rooms; block in one tap. | WORKS | dm.spec.ts | `/?screen=dms` | Sipho_showcase and Kagiso_showcase (a thread exists) |
| Notifications | Replies and Respect, never a private room's name. | WORKS | notifications-learn.spec.ts | `/?screen=notifs` | Sipho_showcase |

## Experts and booking  (2 works · 1 partly · 1 on the fire)

| Feature | What it does | Status | Proof | Try it | Account |
|---|---|---|---|---|---|
| Find an expert and book | Verified experts; a session request at a real time. | PARTLY | bookings.spec.ts | `/?screen=experts` | Lwazi_showcase (a booking exists) |
| The expert's queue | Tier 1 first, claim, read his words from a claimed ticket, page by page. | WORKS | crisis-ticket.spec.ts, expert-queue-paging.spec.ts, expert-view-claimed.spec.ts | `/expert` | Dr_Mokoena_demo (with the authenticator key) |
| Becoming a verified expert | Details, documents, a human check. | WORKS | expert-onboarding.spec.ts | `/?screen=pro1` | none (make a new one) |
| Session thread | The design for talking with an expert after booking. | ON THE FIRE | none (design only) | `/?screen=session` | any |

## Moderators  (2 works · 0 partly · 1 on the fire)

| Feature | What it does | Status | Proof | Try it | Account |
|---|---|---|---|---|---|
| Reports queue | Reported posts and members; keep or remove, with a reason. | WORKS | reports.spec.ts, staff-authz.spec.ts | `/moderate` | Mod_demo (with the authenticator key) |
| Distress review | Posts the word list raised for a human: asks why before it shows anything. | WORKS | staff-authz.spec.ts, tier1/crisis-spine.test.ts | `/review` | Dr_Mokoena_demo |
| In-app room health and escalation | The design's moderator screens inside the phone. | ON THE FIRE | none (design only) | `/?screen=health` | any |

## Admin and security  (3 works · 1 partly · 0 on the fire)

| Feature | What it does | Status | Proof | Try it | Account |
|---|---|---|---|---|---|
| Who has seen my record | Every staff read of his data: role, purpose, time; never another man's identity. | WORKS | access-log.spec.ts | `/privacy/access` | any member |
| Audit-chain check | Checks every row of the hash-chained log: intact or broken. | WORKS | admin-chain.spec.ts | `/admin/chain` | Admin_demo (with the authenticator key) |
| Decryption monitor | Counts only, never content; bulk reads held for a person. | WORKS | admin-decrypt.spec.ts | `/admin/decrypt` | Admin_demo |
| Security console (S1–S6) | Fixed rules act, AI only flags, on synthetic data; help is never touched. | PARTLY | lockdown.spec.ts | `/admin/security` | Admin_demo |

## Accessibility  (1 works · 2 partly · 0 on the fire)

| Feature | What it does | Status | Proof | Try it | Account |
|---|---|---|---|---|---|
| Accessibility settings | Text size to double, spacing, contrast, calm screen, quick sets: kept on this phone only. | WORKS | access-settings.spec.ts | `/access` | none |
| Read the help numbers aloud | The phone's own voice, one line at a time, with Stop. | PARTLY | access-settings.spec.ts (a stand-in voice; not yet on a real phone) | `/access` | none |
| Screen readers | Help first on every screen; switches announced as switches. | PARTLY | a11y.spec.ts, scan-steps.spec.ts, switch-role.spec.ts (TalkBack on a real phone: not yet) | `/?screen=consent` | none |

## No signal  (3 works · 0 partly · 0 on the fire)

| Feature | What it does | Status | Proof | Try it | Account |
|---|---|---|---|---|---|
| What works with no signal | A plain page listing only what tests proved. | WORKS | offline-what-works.spec.ts | `/works-offline.html` | none |
| The app opens with no signal | After one visit, every member screen opens from the phone. | WORKS | offline-cold-open.spec.ts (Chromium, Firefox, Android emulation; not iPhone) | `/?screen=home` | any |
| "I'm not safe" kept with no signal | Kept on the phone, locked, sent when signal returns; never says sent before it is. | WORKS | offline-queue.spec.ts, offline-session-hint.spec.ts | `/?screen=crisis` | Sipho_showcase |

## Avatars  (1 works · 0 partly · 1 on the fire)

| Feature | What it does | Status | Proof | Try it | Account |
|---|---|---|---|---|---|
| Describe your avatar | His words matched to 40 pre-made pictures (not generated). | WORKS | avatar-describe.spec.ts | `/?screen=avatar` | any member |
| Profile | The design's profile screen. | ON THE FIRE | none (demo data) | `/?screen=profile` | any |

## Not proven, in plain words

- Not on a real phone, not with a screen reader on a phone, not on an iPhone. The plans for those are in `docs/accessibility/`.
- No load test. No penetration test. No clinician, lawyer or interpreter has signed anything listed here; the sign-off lists are in `docs/quality/signoff/`.
- The help numbers have not been re-checked by phone (§12.4).
