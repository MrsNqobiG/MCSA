OPERATOR: Voice, option A — phone check and voice commands only, by 14:00 today · v1 · 25 Sept 2026

Operator message, precedence 1 under CLAUDE.md §1. **Amends `OPERATOR_ACCESSIBILITY_AI_PRESUB_v1.md`: its 24 Sept 14:00 timebox has passed with none of it started, and I am granting one narrow extension.** Every rule in that addendum's "Rules for every unit" still applies word for word. Weakens no [LOCKED] item. No new dependency.

## Scope — only these, in this order
1. **V0 — the phone check**, exactly as written in the addendum, on my phone. If `SpeechRecognition` is absent, stop and tell me; V2 does not start.
2. **V2 — the command core**, exactly as written, **plus the fallback below.**
3. **V8, commands only:** each command 5 times on my phone, in the locales V0 showed working, with counts. No dictation measure.

**Everything else in the addendum waits until after submission:** V1, V3, V4, V5, V6 and V7. That includes the help-path "read" and "call" commands, staff routes by voice, dictation, read-aloud, alt text and the label check. The submission describes them as "designed and researched, not built".

## Added to V2 — phones without speech recognition
Huawei phones launched after 16 May 2019 ship without Google services, so without Chrome, and other browsers may not have `SpeechRecognition` at all.
- When the API is missing, the voice switch is not shown. The settings screen says, in one plain sentence, that voice control needs a browser that supports it. The wording is `⟦COPY-UNREVIEWED⟧`.
- Nothing else on the page changes.
- A test with `SpeechRecognition` removed proves:
  - no voice control appears;
  - nothing throws;
  - help is still reachable in ≤3 taps.

## Hard limits
- **Cut-off: 14:00 SAST today, 25 Sept.** Not green on CI by then means: the voice code is not merged, `main` stays at its last green checkpoint, and the voice layer is "specified, not built".
- **Branch `build/25sep` only.** Merge to `main` only at a green run, and never after 20:00 SAST (the existing rule).
- **Off by default** in every build. The cloud fallback is demo builds only, and production refuses to start with it enabled (addendum, recogniser decision).
- **The crisis card and help path are untouched.** Card 5,617 B, zero scripts; JS-off and offline tests unchanged; every Tier-1 and e2e test passes unchanged.
- If anything would touch `triage.ts`, the lexicon, the card generator or consent wording: stop.

## Reporting
- One L-format ledger entry with a `GUARD:` line, and update `SESSION_STATE.md`.
- The submission's accessibility section states exactly what V0 and V8 measured:
  - phone model, Android version and Chrome version;
  - which locales worked, and whether on-device or cloud;
  - counts correct, wrong and unmatched per command;
  - how listening starts;
  - that nothing has been tried by a disabled user yet.
- If the cut-off passes, the section states that plainly instead.
