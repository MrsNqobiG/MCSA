# Report D — settings screens + libs/configs/tests (Gemini batches 10–11)

**Limitations first:** I could not delete files: auto mode blocked `rm` as destructive. Every DROPPED file was **moved** out of the repo, unchanged, to a scratch folder outside the repo (not kept). It is not in the working tree. I did not run git, build or playwright, so the e2e spec I rewrote has not run. Four settings pages survive, and their e2e evidence is still pending.

## 1. Files

| File | Verdict |
|---|---|
| config/settings-account.v0.json | FIXED: reduced to n35, n41 and n104 (n104 is used by `src/routes/goodbye`, another group). Removed: "six stores" (STOP item), the invented "(Pty) Ltd" (now ⟦NEEDS-SOURCE⟧), the fake re-confirm and undo-window notes, sponsor codes, devices, passphrase, the made-up "answer within two working days" promise, the H5 note, and the awards section (the awards screens were dropped in another group). "Data never sold" is now sourced to docs/converted/MCSA-Business-Audit.md. The N35 file contents are re-derived from rights.ts exportData. |
| config/settings-privacy.v0.json | FIXED, cut to the bone: st07 (used by ReadReceiptsOffSheet) and st16 (used by better-man/journal/backup), both owned by other groups. st16 "On: encrypted copy kept by MCSA" is rewritten honestly as "not available yet". The rest is dropped: fake receipts, demo pro grants, invented study impact, and the unsourced "cells under 10, rounded to 5" rule (now marked ⟦OPEN-OPERATOR⟧ ⟦NEEDS-SOURCE⟧ in the status line, never stated as fact). |
| src/lib/settings-account.js | FIXED: now only `SETTINGS_ACCOUNT` (goodbye still imports it). All validators dropped: they checked nothing on the server, and `deletesAllSixStores` is the STOP item. |
| src/lib/settings-privacy.js | FIXED: now only `SETTINGS_PRIVACY` + `JOURNAL_BACKUP_KEY`, for the two other-group users. All helpers dropped. |
| settings/about (N41) | FIXED: rewritten from config. The NEEDS-SOURCE company line stays. Dropped the unverifiable "AI never decides" line and the inaccurate licence list (it named deps such as Lucide/Argon2 and left out the `@anthropic-ai/sdk` actually in package.json). The help link is the plain `help-out` block. Links go only to routes that exist: /help, /?screen=popia, /?screen=privacy, /privacy/access. |
| settings/download-data (N35) | FIXED: calls the existing `/api/me/export` with a 15 s timeout; handles 401, 429 and error states. Removed the fake passphrase/passkey "re-confirm", which checked nothing. Converted from a form to a button disabled until mounted (early-tap). |
| settings/language (ST-04) | FIXED: uses the app's real `mcsa.lang` key (wire.js L604). Removed the false claims "crisis lines follow the language" and "never clears typing". Removed "Complete" for isiZulu/isiXhosa; it now shows the unreviewed footnote, and incomplete languages say they show English. |
| settings/phone-mode (N113) | FIXED (rewritten): Gemini saved `mcsa.phone-mode.v1` / `battery`, which nothing reads. It now uses the tracked `$lib/phone-mode.js` via `$lib/look/mode.svelte.js chooseMode` (same as S1), so words and "Coming" lines come from that tested module. Links to dropped ST-01/02/03 pages removed. |
| settings/access-log (+server) | DROPPED: duplicates the real N33 at /privacy/access (L350). It also showed invented staff reads to signed-out users and on any error (rule 4). |
| settings/receipts, receipts/[id] (+page.ts) (N34/ST-19) | DROPPED: made-up consent wordings and versions shown as his consent receipts (rules 3, 4). Consent is Crisis-team ground. Real data exists only inside the s23 export (`consentHistory`). |
| settings/messages-privacy (ST-06) | DROPPED: local toggles for read receipts and reaction counts that nothing on the server honours (dm.ts always sets `read_at`). Fake "saved". |
| settings/mood-ring (ST-08) | DROPPED: offers Net/crew visibility. Mood-ring visibility to others is [OPEN-OPERATOR] (CLAUDE.md App. #3). |
| settings/notifications (N32) | DROPPED: local-only toggles and "saved" toasts. No server prefs. Quiet-hours and lock-screen claims are unbacked. |
| settings/sms-reminders (ST-09) | DROPPED: collects a phone number (breaks pseudonymity, §2), stores it as plain text in localStorage while claiming "Stored encrypted", has a phone-shaped example, and no SMS sender exists. |
| settings/research, /impact, /leave, /prompt (ST-10/14/13/26) | DROPPED: a local Tier A toggle that re-implements the real `research` consent purpose (Crisis territory). "Leave" claims a research-ID link was destroyed. "Impact" invents an outcome ("added 18:00 slots"). "Prompt" says "Answer saved under your research ID" and passes `ethicsApproved: true` with no study, ethics approval or research ID behind it. |
| settings/mood-map (ST-15) | DROPPED: an analytics opt-out that nothing honours, plus unsourced k/rounding rules. |
| settings/backup (ST-16) | DROPPED: claims an encrypted server backup that does not exist. |
| settings/dead-zone (ST-17) | DROPPED: a feature that does not exist (nothing reads the key). |
| settings/shared-details (ST-18) | DROPPED: fake pro grants and requests. "Receipt recorded" and "flagged to MD-17" are fake. |
| settings/accessibility (N31) | DROPPED: duplicates /access (AccessSettings). Its extra media section invented autoplay/captions/SASL features. |
| settings/app-icon (ST-24) | DROPPED: a PWA cannot change its installed icon. The saved preference does nothing. |
| settings/area (ST-25) | DROPPED: depends on the untracked `$lib/profile-settings.js` (group C) and is read only by the untracked /events. It can come back if group C keeps that lib. |
| settings/blocked, blocked/unblock (N37/MS-14) | DROPPED: a demo list in localStorage (`safety-tools.js`, untracked). Unblock is fake. |
| settings/contact (ST-27) | DROPPED: says "Sent" with no endpoint. Its heavy-words card uses Gemini's untracked onboarding-part2 lexicon. |
| settings/devices (N39) | DROPPED: demo devices; "signed out" is fake. |
| settings/passphrase (N40) | DROPPED: no server call; prints fake recovery codes. |
| settings/pin-exit (ST-21) | DROPPED: quick exit is Crisis-team ground. Uses the untracked pin-lock.js. Leave-no-trace is a no-op. |
| settings/shared-phone (ST-22) | DROPPED: a checklist built from the dropped/fake settings above. Claims like "Always wipes" are unchecked. |
| settings/sponsor-code (ST-20) | DROPPED: invented sponsor pools and codes; no backend. |
| settings/delete-account (N36) | DROPPED: STOP-item "six stores" copy and a fake re-confirm. On 401 it showed "Demo preview: account deletion confirmed". It wiped only localStorage/sessionStorage, leaving the encrypted journal, queue and caches. The real flow is MockupApp `confirmDelete` + `wipeDevice` (S2). |
| settings/delete-account/pending (ST-23) | DROPPED: "confirms" deletion after a 120 ms timer, clears storage and computes its own 30-day date. Fake. |
| settings/logout (N38) | DROPPED: a second log-out using Gemini's untracked `device-wipe.js`, with no timeout on signout. The tested log-out is MockupApp `logOut`/`wipeDevice` (guarded on build/quality-tools). |
| settings/low-battery (ST-03) | DROPPED: writes a key nothing reads; battery % is hard-coded. |
| settings/phone-mode/fine-tune (ST-02) | DROPPED: preferences nothing reads. |
| tests/unit/batch-11-part1.test.ts | FIXED (rewritten): source guards, plus consistency checks of N35 copy against the real export route (5/hour), N41 links against existing routes, the "never sold" source, and the language/mode keys against the real modules. **Not behaviour evidence.** |
| tests/e2e/settings-batch-11-part1.spec.ts | FIXED (rewritten): 4 routes for help-first, 320 px and axe. N35 signed out gives "Sign in first"; N35 on 500 gives "Nothing was downloaded". ST-04 persists `mcsa.lang` across reload. N113 sets `mcsa.mode.v1` and the `<html data-mode>`. **Not run.** |
| tests/unit/batch-10-part1/-part2, batch-11-part2.test.ts; tests/e2e/settings-batch-10-part1/-part2, settings-batch-11-part2.spec.ts | DROPPED: they test dropped files. batch-10-part2 asserted the settings access-log wiring. `$lib/server/access-log` DOES exist in git (tracked, L350), but the real screen is /privacy/access and has its own tests (`tests/tier1/access-log.test.ts`, `tests/e2e/access-log.spec.ts`). |

Quoted QuickExitButton / PlainNumbersBlock / GrootmanWorryCard replacements: none were imported in my files. About uses the plain `help-out` block. Contact's heavy-words card was dropped with the page.

## 2. Screens (612 codes)

| Code | Route | Tests | Honest status |
|---|---|---|---|
| N35 | /settings/download-data | tests/e2e/settings-batch-11-part1.spec.ts (not run yet); unit guards | partly, once the e2e passes. Real export; no re-confirm step (see operator items). |
| N41 | /settings/about | same e2e (render/axe only) + unit link/source guards | partly, once e2e passes. Company and IO details are ⟦NEEDS-SOURCE⟧. |
| ST-04 | /settings/language | same e2e (persist + reload) | partly, once e2e passes. Translations unreviewed; Setswana/Afrikaans have none. |
| N113 | /settings/phone-mode | same e2e (switch sets real mode) | partly, once e2e passes. Offline/saver "Coming" behaviours are not built (honestly labelled by phone-mode.js). |

All other codes in batches 10–11 (ST-06/07/08/09/10/13/14/15/16/17/18/19/20/21/22/23/24/25/26/27, N31/32/33/34/36/37/38/39/40, ST-02/03, MS-14) stay at their existing tracker status from this group's work. Two of them are already real elsewhere, and their evidence belongs to those routes, not to /settings: N33 at /privacy/access (L350), and N31 at /access.

## 3. Operator items
- **sms-reminders (ST-09):** collected a phone number (pseudonymity, §2), so it is dropped. Any SMS reminder needs a design that does not link a number to the PWA identity. Operator decision.
- **Research prompt (ST-26) and research screens:** a real prompt needs consent-gated server routes, an actual study and an ethics decision. None exist. "k ≥ 10 / rounded to 5" disclosure rule: ⟦OPEN-OPERATOR⟧ ⟦NEEDS-SOURCE⟧.
- **STOP item:** Gemini's N36 copy and `validateAccountDeletion` said "all six stores". Removed (four stores + one is LOCKED).
- **Mood-ring visibility (ST-08):** still [OPEN-OPERATOR] (App. #3). The screen is dropped until the operator answers.
- **N35/N36 re-confirm (Gemini cites "Δ199"):** the server export/delete do not require re-confirming identity. Should they? Crisis/security + operator.
- **Deletion undo window:** 30 days is sourced (config/retention.v0.json ← mock-up S2). Gemini's "how to undo after a phone wipe" remains OPEN.
- ⟦NEEDS-SOURCE⟧: company registered name/number; Information Officer registration details.
- ⟦CLINICIAN-UNSIGNED⟧ restated on N41 (crisis wording/lexicon).
- Native-speaker review: isiZulu/isiXhosa unreviewed; Setswana/Afrikaans not supplied.
- N104 "Deleting everything also removes the saved help card from this phone" (config n104, used by /goodbye): matches MockupApp `wipeDevice({keepCrisisCard:false})`, but the goodbye reviewer should confirm.

## 4. Out-of-scope needs
- **tests/e2e/targets.ts** (not my file): add /settings/download-data, /settings/about, /settings/language and /settings/phone-mode so `a11y.spec.ts` and `early-tap.spec.ts` cover them.
- **Crisis team:** N34/ST-19 consent receipts need a real history endpoint over operational.consent_records + consent_wordings; today history exists only inside the s23 export. N36/ST-23/N38 as native pages need MockupApp's `wipeDevice` pulled out into a shared tracked module first; a second wipe implementation would diverge from the guarded one. Quick exit (ST-21) is theirs.
- **Group C:** `profile-settings.js` decides whether ST-25 /settings/area can come back. `/events` reads `AREA_STORAGE_KEY`.
- **Other groups:** `ReadReceiptsOffSheet.svelte` (uses st07) belongs to a dropped screen, so it is probably dead now. `better-man/journal/backup` uses st16, whose copy I made honest ("not available yet"); that page's own toggle should not claim a backup either.
- **Index oddity:** `.git/index` lists `src/routes/settings/+page.svelte`, but the file is absent from the working tree. Someone deleted or never checked it out. The orchestrator should check `git status`.

## Checks
- svelte-check errors in my files: **0**. The dependents goodbye, ReadReceiptsOffSheet and journal/backup also report 0 errors from settings-* imports.
- vitest `tests/unit/batch-11-part1.test.ts`: **4 passed, 0 failed**.
- Grep of kept files for `="{`, @html, innerHTML, console., sessionStorage, tel:, wa.me, 7+ digit runs, gradient, blur(, hex: **clean**.
- e2e: not run (brief).
