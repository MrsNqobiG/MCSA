# Support tools: what each one does, where it stands, what proves it

*Session B, from L400 (10 Nov 2026). Post-demo build, workstream 2 item 5. The operator, 9 Nov: "i also want all our differently abled support tools fully operational". Updated every loop that touches a tool. Never says "accessible": each row says what was tested and how.*

**"Fully working" means** (post-demo prompt): it works end to end on every screen it applies to, survives a reload and going offline, has unit and e2e tests plus an axe run, and is in the TalkBack plan (`docs/accessibility/talkback-test-plan.md`). Anything code alone can't finish is built as far as code goes and listed with the person or payment it waits for.

## Rules every tool keeps

1. **Named by what it does**, never by a diagnosis or "differently abled" (canonical, 24 Oct; Δ040).
2. **On the phone only.** A setting can reveal a disability, which is special personal information (POPIA s26). Never in a request body, a log line, telemetry, analytics or a segment. `scripts/audit/prefs-local.mjs` fails the build if any server file names such a key.
3. **Works signed out**, before joining, and with no signal.
4. **No setting ever sits between a man and the numbers.** The help route stays first on every screen, whatever is switched on.
5. **Help and crisis screens stay plain** (CLAUDE.md §2): the phone's own fonts, high contrast, numbers first. A setting may make them bigger or calmer; it never adds anything to them.
6. **Log-out wipes them**, like everything else the app keeps on the phone (`MockupApp.svelte` clears device storage at log-out). Reason: on a shared or borrowed phone, a saved setting can tell the next person something about him. The "Make it easier to read or hear" chip on the first screen brings them back in two taps. *Open for the operator: keep this, or keep the settings through log-out. Recommended: keep the wipe.*

## The tools

| Tool | Decided in | Status | Proof |
|---|---|---|---|
| Accessibility settings (N31) and the "Make it easier to read or hear" chip (ON-08) | Screens inventory N31; Welcome spec | built at `/access` (L403). The in-app panel, the Settings row and the first-screen chip wait for `MockupApp.svelte` (session A has crisis units open) | `access-settings.spec.ts` 13/13; axe incl. `/access` |
| Easier reading: text size, spacing, line length, his choice of font | Canonical 24 Oct | built (L401–L403): six sizes to double, WCAG 1.4.12 spacing, shorter lines, the app's or the phone's font; native pages zoom | unit 35/35; e2e at 200% and 320 px on help, crisis and home |
| High contrast, both themes | N31 | built (L401), both themes, existing tokens only | e2e: muted text takes the text colour |
| Calm screen: no animation, sounds or haptics | Canonical 24 Oct; N31 | built (L401): animation and transitions off, buzz off | e2e with a moving control element |
| Focus mode (one thing at a time) | Canonical 24 Oct; N31 | engine built; no screen marks anything as an extra yet (needs the operator's list of what counts as an extra, then the converter) | unit only |
| Predictable layout, no surprise changes | Canonical 24 Oct | setting built (`steady`); nothing in the app auto-refreshes or auto-plays today; the next-lesson autoplay rule (Δ065) must read it when autoplay is built | unit only |
| No flashing for anyone (WCAG 2.3.1) | Canonical 24 Oct | built (L404): `scripts/audit/no-flash.mjs` in run-all, fails the build | unit 14/14; repo PASS (51 files) |
| Optional presets, on the phone only | Canonical 24 Oct | built (L401): four sets, named by what they do | unit |
| Read-aloud, voice and speed (the phone's own voice; help card first) | N31; canonical 29 Oct | built (L403): the phone's own voice, help lines first (a line the card marks unchecked is not read), voice, speed, stop; an honest "no voice" note | e2e with a stubbed voice; **not run on a real phone** |
| Captions on by default, and transcripts | N31 | the default (captions on) is built in the settings (L401). The app has **no audio or video today** (counted: 0 `<audio>`, 0 `<video>`), so nothing is captioned yet; every future clip must carry captions or a transcript or it doesn't ship (addendum B3). A player with a caption track is not built yet | unit (default on) |
| SASL clips on or off | N31; Experience Excellence M8 | the on/off switch is built (L403) and says no clips exist. The player and the empty slots are not built yet: the help-card slot is a crisis-card change (session A's file), the consent and joining slots need `MockupApp.svelte`. Clips wait for a Deaf-led partner (`sasl-brief.md`) | e2e on `/access` |
| Sessions (N30): audio-first on a weak signal, captions, ask for a SASL interpreter | Screens inventory N30 | later: UI and request flow. Interpreters are a people item. | — |
| Alerts that also vibrate and show | Resource Catalogue study | engine built (`signal`): words always, a buzz unless calm; the tools use it; the app's own sent/kept notices wait for `MockupApp.svelte` | unit; tools e2e (buzz never under calm) |
| Time limits: none on the crisis path, extendable elsewhere | `time-limits.md` | crisis path proven (`no-limit-on-help.spec.ts`); the 12 h absolute session is a security file (`auth.ts`): handed to the security session (workstream 6) | — |
| Known defects in `config/a11y-known.v0.json` | its entries | 4 entries left, all text-spacing (L405 fixed "book") | a11y e2e with no allowance for `book` |

## Waits for a person or a payment

| What | Waits for |
|---|---|
| TalkBack on a real phone | the operator, with `talkback-test-plan.md` |
| SASL clips | a Deaf-led partner, interpreters, budget (`sasl-brief.md`) |
| Read-aloud in isiXhosa and Setswana | no phone voice exists; recordings by native speakers (canonical, 29 Oct) |
| A paid voice service (Azure) | §12 stop: operator |
| USSD layer for phones without data | a paid provider: §12 stop (prepared, not built) |
| Spoken help-card wording | the clinician (same words as the card, still ⟦CLINICIAN-UNSIGNED⟧) |
