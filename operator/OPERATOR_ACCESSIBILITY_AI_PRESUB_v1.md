OPERATOR: Accessibility AI, built before submission — voice commands, dictation, on-device read-aloud, AI alt text and label check · v1 · 23 Sept 2026

Operator message, precedence 1 under CLAUDE.md §1. **This addendum overrides the timing of `OPERATOR_ACCESSIBILITY_v1.md` v3.5 for F1, F1b, F3, F4 and G4 only:** they now run before the 25 Sept submission. It also replaces F1's recogniser choice for this build (below). Every other rule in F1, F1b, F3, F4 and G4 still applies word for word. Weakens no [LOCKED] item. No new dependency: the browser's own speech APIs only (§12.3 not triggered — if anything here would add a package, stop).

## Order and timebox [operator decision, 23 Sept]
1. This addendum, units V0–V8 in order (V1 may run alongside V0). **Timebox: 24 Sept 14:00 SAST.** Any unit not green by then ships switched off and is described in the submission as "specified, not built".
2. Then resilience LF1 → AD1 → AD4, with its existing stop on the evening of 24 Sept.
3. 25 Sept: submission assembly only. No code on the crisis spine that day.

## Recogniser decision [operator, 23 Sept — replaces F1's Azure path for this build]
- **On-device first.** Use the browser's `SpeechRecognition` with on-device processing (`processLocally`) wherever the phone supports it; audio then never leaves the phone. F1's research found no South African locale on-device, so test whether an English locale that is available on-device recognises the command set spoken in a South African accent. Measure it; do not assume it.
- **Cloud fallback, demo builds only.** Where on-device is unavailable, the browser's standard recognition sends audio to the browser vendor's speech service (Google, for Chrome), probably outside South Africa. Allowed **only** in demo builds, with a visible and announced notice saying where the audio goes. **Production refuses to start** with cloud recognition enabled — same pattern as the `AGE_POLICY` gate — until I record lawyer-confirmed consent wording and hosting. Azure South Africa North remains the named production path; say so in the report.
- The voice layer is **off by default**. The man switches it on himself (a setting reachable before sign-in). The browser's own microphone permission prompt is not treated as our consent.

## Rules for every unit [LOCKED for this addendum]
1. **No model interprets a man.** Recognition gives text; a fixed grammar in a config file gives actions. The voice code may not import the lexicon or any classifier — a static audit fails the build if it does.
2. **The non-command rule** (F1): speech that matches no command gets one fixed, neutral sentence and the route to help, regardless of content. Wording `⟦COPY-UNREVIEWED⟧`.
3. **Nothing said is kept.** No audio stored. Transcripts and drafts never reach storage, logs, console, telemetry, analytics or any network request other than the post the man himself confirms. Build-failing audit: a static check plus a runtime test that injects transcripts through a fake recogniser and watches `fetch`, `console`, `localStorage`, `sessionStorage` and IndexedDB.
4. **The crisis card is untouched:** 5,617 B, zero scripts, JS-off and offline tests unchanged.
5. **Every unit, before it freezes:** all existing Tier-1 and Playwright tests pass unchanged; runtime dependencies still 3; gzipped bundle delta reported in bytes; help still reachable in ≤3 taps on every screen with the voice layer on and off.
6. **All three roles** (accessibility v3.5, rule 0): the voice layer works on member screens and on `/expert`, `/review`, `/signin`, `/recover`, `/directory` and `/help`.
7. **Say only what was measured.** Tests use a fake recogniser that feeds fixed transcripts; they prove the grammar and the rules, not recognition. Recognition accuracy comes only from V8, on a real phone.

## V0 — Measure the phone first [human + build; V2–V5 do not start until the table exists]
Build a demo-only diagnostic page. It must load on my phone in a secure context, because the microphone and speech APIs require one — for example Chrome's USB port forwarding, so it loads as `localhost`; propose the method. It reports:
- whether `SpeechRecognition` exists;
- on-device availability per locale for `en-ZA`, `en-GB`, `en-US`, `zu-ZA`, `af-ZA`, `xh-ZA`, `tn-ZA`;
- whether cloud recognition starts for `en-ZA`, `zu-ZA`, `af-ZA`;
- every speech-synthesis voice with its `lang` and `localService` flag.
Record the phone model, Android version and Chrome version. The table goes in the ledger. If `SpeechRecognition` is absent on the phone, stop V2–V4 and tell me.

## V1 — F3: draft sticker alt text [build-time file only; starts first so I can review in parallel]
- Recount the sticker set; F3 says 226.
- Claude Code drafts alt text for each sticker, describing what is shown and any text in it. English only: other-language alt text would be machine translation, which our language rule forbids.
- Write an approval sheet with columns id, image path, draft, and blank verdict (approve / edit / reject) and corrected text. I fill it.
- Nothing is wired into the app until V7.

## V2 — F1 command core [structural — travels alone]
- **Grammar** in config: read, next, previous, back, open ‹label›, repeat, where am I, help, stop, and "call ‹name›" on the help path only. "open ‹label›" matches against the accessible names on screen, deterministically.
- **Speech output** through the browser's speech synthesis, **`localService` voices only**. No local voice for the active language → the voice layer says so on the screen and does not speak through a network voice.
- **Invariants, each with a test:**
  - "stop" always stops listening;
  - "help" always opens the help path;
  - the layer never speaks first, has no name and never asks how he is;
  - listening state is visible and announced.
- **Activation:** a web page cannot be woken by voice. Implement continuous listening after he switches it on, with automatic restart after silence, and report exactly how a man who cannot touch the phone starts it (Android Voice Access opening the app). Do not describe it any other way.

## V3 — F1 on the help path and staff routes
- **On `/help` and the help screen**, "read" speaks the on-screen names and numbers **verbatim**, taken from the generated crisis data and never rephrased. "call ‹name›" activates that row's existing `tel:` link.
  - Android then shows its dialler; the app cannot press Call. State that limit plainly.
  - Flag the spoken help path `⟦CLINICIAN-UNREVIEWED⟧`.
- The same grammar runs on `/expert` and `/review`: open, read and claim a ticket by voice. Claim needs the same read-back-and-confirm as any irreversible action.

## V4 — F1b dictation [operator authorises the demo build; the lawyer still gates real users]
- Build exactly per F1b:
  - two modes, never blurred;
  - "write" enters dictation, which is announced;
  - full read-back, then correct, re-dictate or discard;
  - only an explicit confirmation posts.
- Dictated text enters the same composer and the same pre-sort as typed text. Never into recovery code, passphrase or MFA fields.
- Staff: dictation into the claim view's logged "why".
- Extend rule 3's audit to the draft path.

## V5 — G4 read-aloud of posts, on-device only
A "read aloud" control on posts and replies, speaking through `localService` voices only. No local voice for the post's language → no button. Never a network voice for user content.

## V6 — F4 label check [build-time, report only]
Claude Code judges, for every English accessible name on every screen including staff routes, "does this name say what the control does?" I adjudicate a sample of 50. Report agreement with counts. Other locales are not judged; say so. Fixes to labels come to me as a list, not applied in this unit.

## V7 — Wire the approved alt text
Only rows I approved or corrected. Rejected rows keep their current state and are listed. Precision = approved unchanged ÷ total, with edited and rejected counts reported as in the showcase addendum's Block X.

## V8 — Real-phone measurement [human task — I speak, the build records]
On my phone, with the voice layer on:
- **Commands:** each command 5 times, per locale that V0 showed working, recording on-device or cloud. Report counts correct, wrong and unmatched per command and per locale.
- **Dictation:** 10 fixed English sentences. Report word error rate with counts.
- isiXhosa and Setswana are reported as unsupported for voice, not tested into a number.

## Reporting
- Every unit writes an L-format ledger entry with a `GUARD:` line.
- The submission's accessibility section states exactly:
  - which locales worked, on-device or cloud, with V8's counts;
  - how listening starts;
  - that the dialler needs one press the app cannot make;
  - that the cloud fallback is demo-only;
  - that nothing has been tried by a disabled user yet.
- Never "accessible"; always "built against a named access need and measured as follows".

## Decisions this addendum does not make
- Consent wording and lawful basis for any cloud recognition used by real users (lawyer).
- Clinician review of the spoken help path.
- The micro-pilot with a man who uses voice control (v3.5, "Nothing here is validated until he tries it").
