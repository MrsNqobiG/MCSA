OPERATOR: Accessibility addendum — UI, UX and backend · v3.5 · 23 Sept 2026
(v3.5: Block I added — compatibility with the phone's own accessibility settings, measured against the build and researched at primary sources.)
(v3.4: F1b dictation added to the voice layer; B3 corrected — the design already contains recorded voice notes, so transcripts are a requirement, not a future note.)
(v3.3: Block H added — experts and moderators; every block applies to all three roles; the audits now reach the native staff pages; today's scope becomes A1 + E1 + H1 + H2.)
(v3.2: Block G added — dyslexia and spelling, including the spelling-dependence of the distress pre-sort.)
(v3.1: Block F corrected against provider research — no on-device recognition exists for any target language; isiXhosa and Setswana have neither speech recognition nor synthetic voices; reading-level scores are valid in English only.)
(v3: measurement method corrected — handler counts re-done in Svelte 5 syntax; E1 gains a stacking caveat; E2 target is measured, not asserted; today's scope narrowed to A1 + E1; reporting must never be long-press-only; Block F added for the voice prosthesis and build-time audio, all post-submission.)

Operator message, precedence 1 under CLAUDE.md §1. Supersedes v1 and v2 in full. **Only A1, E1, H1 and H2 run today**, before the 23 Sept submission — A1 and H1 are measurements, E1 and H2 are safety-path defects, and none touches the 222 strings that A2–A6 need. Everything else runs after submission unless I say otherwise. Nothing here weakens a [LOCKED] item; §9's floor stands and this builds on it.

Accessibility here is three layers — what the markup exposes, how the interface behaves over time, and what the server permits — plus one named user. **The design target is a man paralysed from the neck down.** He drives the phone with his voice, with one switch (a sip-and-puff, a head switch, or his face through the camera on a recent Android), or through a caregiver. He cannot pick the phone up, cannot type quickly, and cannot use any gesture. If the app works for him it works for almost everyone.

## What was measured in the current build (22 Sept, by counting, not by eye)
- `Phone.svelte`: **148 `<button>` elements; 129 `onclick=` handlers, all 129 on `<button>`; zero on `<div>`/`<span>`; zero gesture handlers** — no touchstart, pointerdown, mousedown, drag, swipe, long-press or double-click anywhere (counted in Svelte 5 `onclick=` syntax; an earlier count used the Svelte 4 `on:click` form and reached the right conclusion by accident — this figure is the verified one). Every interaction is a single activation of a real control. This is the property that makes switch and voice operation possible at all, and it was free.
- The design's own text on the GBV room says "Report any message with a long press", and L16 records that the long-press currently does nothing (reporting is M6). When reporting is wired, **it must be a button**, not a long-press-only gesture — see E4.
- Same file: **0 headings**, **42 `<img>` all `alt=""`**, **41 inline `<svg>` with one `role` and one `aria-*` in the whole file**, **0 `lang` attributes**.
- `MockupApp.svelte`: the HELP badge is labelled (`aria-label="Help — talk to someone now"`) and has a 48 px target, but **it is rendered after the screen content in DOM order**, so it is last in the focus and scan order rather than first.
- `src/lib/generated/crisis-card.html` (7 rows, 5,617 B after L20 — the GBV row is in): 1 heading, `lang="en"`, 6 `tel:` links plus WhatsApp, 7 aria attributes, no scripts. Good.
- `scripts/audit/` holds every audit named in §6 **except `a11y`**. `@axe-core/playwright` is in devDependencies — confirm whether axe already runs in e2e before building anything.

## Block E — operable by one switch and by voice [E1 today, rest after submission]

**E1 — The help control is the first focusable element on every screen. [Structural, travels alone, runs today.]**
Move the HELP badge (and the no-JS help link) to the top of the DOM on every screen. **Its visual position must not change** — it is positioned by CSS in the status-bar zone, so its place in the markup is free to change without touching the design. One thing to check, not assume: an absolutely positioned element that was last in the DOM painted on top of everything by default; first in the DOM it may be painted *under* later content unless its stacking is explicit. Set its z-index deliberately and re-run L13's geometric collision check on all seven badge screens before calling this done. For a man scanning with one switch, position in the scan order *is* time-to-help: last in DOM means stepping through every post, every tab and every control on the screen before the numbers are reachable. First in DOM means one or two switch activations from anywhere. This is the single highest-value change in this document and it is nearly free.

**E2 — Change the metric: scan steps, not taps.**
The locked rule says the numbers are reachable in ≤3 taps. Taps are the wrong unit for this user. Extend `tests/e2e/crisis-path.spec.ts`: from every screen, with the keyboard alone, count the number of Tab presses needed to reach the help control and activate it. Report the count per screen, measured before E1 and after it. Expected after E1: one or two, depending on whether the no-JS link is focusable when scripting is on — **report what is measured, and do not tune to a number chosen in advance.** Keep the existing tap test — this adds a second, harder measure rather than replacing the locked one. The per-screen scan-step table belongs in the submission; no one else in this field publishes one.

**E3 — Voice-operable labels.**
Android Voice Access works by matching what a man says to a control's visible label. An icon-only button cannot be addressed by voice at all. So every control needs either visible text or an accessible name a person would plausibly say, and where both exist **the accessible name must contain the visible text**, or the voice command fails on the control it appears to name. This extends A2 and is the reason A2 is not only a screen-reader fix.

**E4 — Regression guard on gestures.**
The build currently has no gesture-only interaction, and that property is worth defending. Add a check to `scripts/audit/` that fails the build if a touch, pointer, drag, long-press or double-click handler appears anywhere in the app or the generated UI, unless an equivalent single-activation control exists alongside it. Cheap to write, and it protects something already true. **The first place this will bite is M6 reporting:** the design's text promises a long-press. Ship the report control as a visible button on every post — the design text may stay, the gesture may exist as an extra, but the button is the route.

**E5 — Nothing may expire on him.**
Covered in D1, restated here because it bites hardest for this user: a man scanning with one switch can take several minutes to complete what takes ten seconds with a thumb. Any countdown, idle timeout or lockout that can fire mid-task is a barrier for him specifically. The crisis capture never expires; the rate limiter never stands between him and the help path.

**E6 — A help route that needs no speech and no typing [CC-DECIDES → APPROVAL, then operator + clinician].**
He may be on a ventilator or a tracheostomy, or his speech may be affected. A `tel:` link assumes he can hold a conversation; typing an SMS assumes he can type. Propose a **single-activation text route**: an `sms:` link with a pre-composed body to a verified crisis line, so one switch press sends a complete message. Also test whether the GBV Command Centre's USSD code — published by the Department of Justice specifically for persons with disabilities — can be dialled from a link on a real Android handset, including the encoding of `*` and `#`.
Do not ship either without: the number verified under §12.4, the message wording signed off by a clinician, and confirmation that the receiving service accepts SMS from an unattended sender. A prewritten crisis message is a clinical artefact, not copy.

**E7 — The help path never requires an account.** Already true and already locked; listed here because for him, typing a handle or a recovery code is the difference between reachable and unreachable.

**E8 — Assume he is not alone.**
A man with this injury may have no private moments; a caregiver may hold the phone. That makes the confidentiality design matter more, not less. Keep content out of lock-screen notifications by default, keep a quick way to leave a screen, and never show crisis content in a preview.

## Block A — UI: labelling and structure [today]

**A1 — Measure first, fix nothing.** Determine whether axe already runs in e2e. Build `scripts/audit/a11y.mjs` only if genuinely absent, wired into `run-all.mjs`, running axe on every screen via the `?screen=` deep links with `button-name`, `image-alt`, `link-name`, `label`, `html-has-lang` and `color-contrast` enabled. Publish the violation count per screen before changing anything.

**A2 — Accessible names for icon-only controls**, from the design's own meaning — label, tooltip or adjacent copy — never invented. No clue means `⟦NEEDS-SOURCE: control name⟧` and a line in the report. Names come from the i18n table so they translate. Satisfy E3 at the same time.

**A3 — Headings (structural, travels alone).** One `<h1>` per screen carrying that screen's own title text, plus section headings where the design already shows section labels. Visual appearance must not change.

**A4 — Language attributes.** `lang` on the document from the active locale, and on any element whose text differs from the page language. As the five locales land, the card needs per-locale `lang` too, not a hard-coded `en`.

**A5 — Images.** Review the 42 `alt=""`. Decorative stays empty; meaningful gets text. An avatar beside a visible handle is decorative; an avatar that is the sole identification of a person is not.

**A6 — Re-run and record the delta**, per screen, in the ledger.

## Block C — UX: how the interface behaves [after submission]

**C1 — Focus and announcement on screen change.** Forty screens share one shell; a route change that leaves focus where it was is silent, and for a switch user it also means the scan restarts from the wrong place. On every navigation move focus to the new screen's `<h1>` and announce the screen name through a polite live region.

**C2 — States heard, not only seen.** Loading, empty, error and success announced — errors assertive, the rest polite. The crisis path first: a failed ticket submission says so audibly and still offers the numbers.

**C3 — Forms.** Visible persistent labels, never a placeholder as a label. Errors inline at the field and tied to the input. Recovery-code entry is the flow to get right: it is all typing, and typing is what this user has least of.

**C4 — No interaction requiring precision, speed or gesture.** Already true; C4 is the design rule that keeps it true as screens are wired.

**C5 — Interruptible onboarding.** A man who stops mid-join returns where he was. Serves cognitive disability, distraction, a borrowed phone, and anyone whose session is measured in minutes per screen.

## Block D — backend: what the server permits [after submission]

**D1 — Audit every time limit.** Session idle timeout, recovery-code window, sign-up step expiry, CSRF token lifetime, rate-limiter lockouts. Report each limit and who it punishes. Warn before expiry and allow extension wherever a limit must exist. Confirm by test that the crisis capture cannot expire and the limiter cannot block the help path.

**D2 — Field-keyed errors.** Validation endpoints return errors keyed to the failing field, not one blob, so the interface can attach each to its input. Contract change across the API; travels alone.

**D3 — Report which critical flows require JavaScript.** Sign-up, consent, check-in, posting. The crisis path already works without it. Report the list; the decision on progressive enhancement is mine.

**D4 — Preferences never reach the server.** An accessibility preference implies a disability, which is health-adjacent special personal information under POPIA s26. Device storage only: never a request body, a log line, a telemetry payload, an analytics column, or a segment. Extend `monitor-boundary.mjs` or add an equivalent audit that fails the build if any such key appears.

**D5 — Server-rendered errors carry the help route**, including 500s and the rate-limited response, as readable text.

## Block B — the settings surface [after C, D and E]

**Rules [LOCKED for this addendum]:** no setting ever sits between a man and the numbers; defaults are accessible on their own; preferences are device-local per D4; the surface is reachable before sign-in.

**B1 — Inventory [CC-DECIDES → APPROVAL]:** text size honouring the OS setting and tested to 200%; a higher-contrast variant within the one-brown scheme; reduced motion; a simplified view (fewer elements, plain language, one action per screen); read-aloud only via the browser's own speech support with no new dependency, and never on crisis content without clinical review. For each, say whether the §9 floor already satisfies it rather than building twice.

**B2 — One setting per loop**, device-local, Tier-2 smoke each, a11y audit re-run at each extreme — largest text, highest contrast — because 320 px is where those break.

**B3 — Groups not served, stated plainly:** the design already includes recorded audio — a room lists "Fatherhood voice notes · 12 min, recorded in this room, with consent" — and webinars are planned. A deaf man cannot use either without a transcript. **When voice notes or webinars ship, transcripts ship with them or the feature does not**: drafted by the same in-country recogniser as F1b, corrected and approved by a person before publication, never auto-published, with the recording's own consent covering the transcript. No sign-language content. No braille work beyond what a screen reader provides. No sign-language content. No braille work beyond what a screen reader provides.

## Block F — where AI makes the app *more* accessible [after submission; every item CC-DECIDES → APPROVAL]

The principle: AI does the accessibility labour a solo founder could never hand-produce — thousands of labels, five languages, hours of audio — and a human approves every output. **None of it is pointed at the men themselves; no model interprets what a man says or feels.**

**F1 — The voice prosthesis: eyes and fingers, nothing else.**
For the man who has neither hands nor sight, TalkBack does not work — it navigates by swipe. Voice is his only route. Specify, then build:
- **Recognition → text; deterministic grammar → action.** A fixed command set matched against the labels on screen: *read, next, previous, back, open <label>, repeat, where am I, help, stop.* No model decides intent. The grammar is a config file.
- **The non-command rule, copied from the WhatsApp bot:** speech that matches no command gets one fixed, neutral sentence and the help route — *always, regardless of content.* No lexicon, no classifier, no distress detection. Uniform behaviour is what makes this not a clinical decision.
- **It never speaks first, has no name, no personality, and never asks how he is.**
- **Anything public or irreversible is read back and confirmed** before it happens. Recognition errors would otherwise post under his handle.
- **It dials on command; it never decides to dial.**
- **Consent and the audio boundary [STOP POINT §12.2/§12.3 and operator]:** researched at source 22 Sept — **no on-device speech recognition exists for any of the five languages.** Chrome's on-device mode (`processLocally`) covers 17 languages, none South African; Android's on-device recognition API lists none either. The design must therefore assume every command's audio goes to a cloud recogniser. A voice recording is personal information, so hosting matters: the preferred path is **Azure AI Speech in the South Africa North region**, which keeps audio in-country. Before building, verify by a direct API call that `en-ZA`, `zu-ZA` and `af-ZA` actually work on the `southafricanorth` endpoint — the documentation confirms the region and the languages separately, not together. Then: a separate, specific consent; no audio stored; no transcript logged or persisted anywhere; an operator agreement under POPIA s21; and a build-failing audit that no transcript reaches any store or log.
- **Language coverage, stated honestly:** isiXhosa and Setswana have **no viable recogniser** today. Google's isiXhosa model is hosted only in Singapore, and a 2025 health-context benchmark measured it at 43.7% character error rate, which its authors called unacceptable. Ship SA English first, add isiZulu and Afrikaans each only after its measured command accuracy clears a threshold I approve, and say plainly in the product and the report that isiXhosa and Setswana are not supported for voice.
- **Activation:** a web app cannot be woken by voice. Report honestly how listening starts for a man who cannot touch the phone — OS voice control opening the app, then continuous listening from launch with consent — and test it on a real low-end Android before the feature is described anywhere.
- **Measure:** command-recognition accuracy per language on a cheap handset, with counts, and the fallback rate. If isiZulu and isiXhosa recognition fail, the report says so per language.

**F1b — Dictation: the same voice layer also writes [operator + lawyer decision before build].**
The man who cannot use his hands also needs to *write* — a post, a reply, a message, a staff member's logged "why". Dictation turns his speech into text in the field he is on. It is a different thing from commands, and it needs its own rules, because commands carry almost nothing personal while dictation carries the post itself — which may be a disclosure of distress or of violence.
- **Two modes, never blurred.** Command mode acts on the fixed grammar. Dictation mode is entered by a command ("write"), is announced when it starts and stops, and only ever writes into the focused field. Nothing said in dictation mode is ever treated as a command, and nothing said in command mode is ever written into a field.
- **The voice layer still interprets nothing.** Dictated text enters exactly the same path as typed text — the same composer, the same lexicon pre-sort, the same human queue. The voice layer never looks at what he said. A dictated disclosure is handled by the existing, human-gated path and by nothing new.
- **Read back and confirm before anything leaves the draft.** The transcript is read back in full; he can correct, re-dictate or discard; only an explicit confirmation posts it. A misrecognised disclosure published under his handle is the failure this rule exists to prevent.
- **What persists.** Audio is never stored. The draft transcript lives only on the device until he confirms. On confirmation it becomes his post, stored exactly as a typed post is — no more. Transcripts are never logged, never in telemetry, never in analytics. Extend F1's build-failing audit to cover the draft path.
- **Consent and hosting, and this is the decision:** no on-device recogniser exists for any of the five languages, so dictated speech — health-adjacent special personal information under POPIA s26 — leaves the phone for a cloud processor. Keep it in-country (Azure AI Speech, South Africa North, once the regional test in F1 passes), under an operator agreement per s21, with its own specific consent separate from command-mode consent, and include it in the personal information impact assessment. A lawyer confirms this before it is built.
- **Languages and accuracy, stated honestly.** SA English is the only language with a measured error rate from a health-context study: 7.6% word error rate for Azure. isiXhosa measured at 43.7% character error rate, which is unusable for dictation. Setswana has no recogniser. South African men switch languages mid-sentence; Lelapa AI's own documentation lists "code-switched isiZulu" in production — the only recogniser found that names code-switching — but its hosting is undisclosed, so ask before considering it. Measure dictation word error rate per language on a low-end handset and publish counts, and offer dictation only where it has been measured.
- **Never for codes or secrets.** Spoken letters are among the hardest things for a recogniser to get right, so no dictation into recovery-code, passphrase or MFA fields. That is one more reason for H5's code-free sign-in method.
- **It helps the pre-sort.** Dictated text comes out in standard spelling, so it is matched more reliably by the distress pre-sort than phonetically typed text (see G1). Note it in the report, and do not overclaim it.
- **Staff too.** Dictation into the claim view's logged "why" (H6) serves a motor-impaired or dyslexic expert under the Tier-1 time pressure. The same rules apply.

**F2 — Build-time audio for static content, five languages.**
Generate audio at build time for the crisis card, consent screens, privacy centre and onboarding copy — never for user content, never at runtime, never from a per-use API. Ship as small cached files. **Synthetic voices exist for only three of the five languages** (researched 22 Sept, see `claude/MCSA_TTS_Provider_Research_v1.md` in the project): Azure has neural isiZulu, Afrikaans and SA English voices, hosted in South Africa North. **No provider — commercial or open-source — has isiXhosa or Setswana text-to-speech.** For those two, the audio is recorded by native speakers. That is also the better choice for the crisis card in every language: a real voice, reviewed by a clinician for how it sounds. Its beneficiary is the man who cannot read well, which in South Africa is a far larger group than blind users. **Audio consent** is the piece that matters legally: a man who cannot read cannot give informed consent from a screen of text. Crisis-card audio needs a clinician's review of how it sounds. Report file sizes, offline behaviour, and which locales have a usable voice.

**F3 — Sticker alt text.** 226 first-party stickers, alt text drafted by a model, every one human-approved, precision measured as in Block X of the showcase addendum. Same precision routing experiment, second corpus.

**F4 — Accessible-name quality.** Machines check that a name exists; the useful check is whether it describes the control. Across 40 screens × 5 locales, sample the generated names, have a model judge "does this name say what the control does", and have a human adjudicate the sample. Report agreement with counts.

**F5 — Plain-language drafting** for the simplified view: model drafts, human approves. Crisis copy excluded pending clinical review. **Reading level can only be computed honestly in English.** There is no validated readability formula for isiXhosa or Setswana, isiZulu has only a word-frequency heuristic, and a 2017 study found the existing Afrikaans formulas inadequate for practical use. For those languages, report human review only — do not apply an English formula and publish the number.

**Provider rules for F3–F5 (build-time, no user data).** Any major model API will do; the content is the app's own stickers and copy, which is not personal information, so POPIA s72 does not restrict sending it abroad (a reading of the statute — confirm with the lawyer before relying on it). Use a paid tier only: Gemini's free tier trains on submitted data, the paid tiers of Anthropic, OpenAI, Google and Azure OpenAI do not by default. Use the providers' batch APIs, which are 50% cheaper and suit build-time work.

## Block H — experts and moderators [H1–H2 today; the rest before any real roster goes live]

**Every block in this addendum applies to all three roles — members, experts and moderators.** A counsellor may be blind; a moderator may use a switch. Staff accessibility has a second edge the member side does not: if an on-call expert cannot perceive or claim a Tier-1 ticket, a man waits. Measured 22 Sept on the two native staff pages:

- `src/routes/expert/+page.svelte` (the Tier-1 claim view): 2 headings, 2 buttons, **0 labels and 0 aria attributes**. The justification field that gates viewing a clinical record has only a placeholder — "Why do you need to view this? (logged)" — which is not a label: screen readers announce it unreliably and it vanishes once typing starts. **No live region**, so a new ticket appearing is silent.
- `src/routes/review/+page.svelte` (the distress queue): the "why" field is properly labelled. 1 heading. **No live region.**
- Neither page is a mock-up screen, so **A1's audit and E2's scan-step test, as written, never reach them** — they run through `?screen=` deep links, which only cover the converted design.

**H1 — Extend the audits to every native route [today, with A1].** A1 (axe) and E2 (scan steps) run on `/expert`, `/review`, `/signin`, `/recover`, `/directory` and `/help` as well as every `?screen=` screen. Report staff pages in their own table.

**H2 — Label the claim-view justification field [today — one element, on the Tier-1 path].** A visible, persistent `<label>` tied to the input, matching the pattern `/review` already uses. Nothing else on the page changes in this loop.

**H3 — A new Tier-1 ticket must be perceivable by more than one sense.** Announce arrivals through an assertive live region, keep the visual cue, and when push notifications exist, alert by sound and vibration as well. A deaf expert must not depend on a sound, nor a blind expert on a colour change. Test: a ticket arriving while a screen reader is running is announced without the expert moving focus.

**H4 — Claiming must be fast with assistive technology, and the timeout stays.** The 120-second fallback protects the man, so it does not lengthen for staff — it is also `⟦CLINICIAN-UNSIGNED⟧` and not yours to change. What changes is the path: when a ticket arrives, its claim button is reachable in the fewest possible scan steps. Measure scan steps and keyboard-only time from ticket arrival to claim, and report it. If an assistive-technology user cannot claim within the window, say so plainly in the report — that is a roster decision for me, not a number to hide.

**H5 — Authentication for staff (M3 multi-factor) and members.** WCAG 2.2 success criterion 3.3.8, Accessible Authentication (Minimum), Level AA: no step may require a cognitive function test such as recalling or transcribing a code unless an alternative or assisting mechanism exists — pasting and password managers must work in every credential field. So: never block paste or autofill on sign-in, recovery-code or MFA fields, and when M3 multi-factor is designed, propose at least one method that does not require transcribing a code from another device.

**H6 — The justification checkpoint [operator decision].** The logged "why" is an accountability control, so it stays. Typing it is a burden for a dyslexic or motor-impaired expert under time pressure. Do not block dictation or paste. Propose whether a short list of preset reasons plus optional free text keeps the accountability value, and bring it to me — do not change the control on your own.

**H7 — Dense staff views.** The expert dashboard (E4), moderator queue (D2) and `/review` list need structure a screen reader can navigate: a heading or list item per ticket, the ticket's state readable as text, and actions labelled with what they act on ("Claim ticket from 14:02", not "Claim").

**H8 — Reading distressing content aloud.** A blind moderator hears user posts through a screen reader or G4's on-device voices. The G4 rule applies unchanged: user content is never sent to a network voice. Recommend headphones in the moderator guidance, since others nearby would otherwise hear it.

**Validation:** before a real on-call roster goes live, at least one expert or moderator who uses assistive technology works a full shift's flow — claim, justify, view, resolve — and what fails is reported.

## Block G — dyslexia and spelling [G1 is safety-relevant; all after submission]

Measured 22 Sept. What already helps: no justified text and no italics in `Phone.svelte`; spell-check is not disabled on any input; recovery codes use upper case only, exclude 0/O/1/I/L, and are matched case-insensitively with separators optional. Block B (text size, simplified view), F2 (audio for static screens) and F5 (plain language) also serve dyslexic readers. What does not:

**G1 — The distress pre-sort is spelling-dependent [operator + clinician decision].**
`src/lib/lexicon.js` matches by exact lower-case substring. A man who writes "giv up" or "no poynt" matches nothing, and no human sees his post. That excludes dyslexic men, and equally anyone writing phonetically, in SMS spelling, or in kasi English — a large share of the people this app is for. Propose a deterministic, spelling-tolerant match — explicit variant lists per term, or a bounded edit distance — with no model. Then measure it on a test set of real misspellings: catches gained, false matches introduced (short terms like "alone" sit one letter from ordinary words). The pre-sort only raises a post to a human queue and never blocks, so a false match costs a moderator a glance while a miss costs a man unseen — which argues for recall. But this changes an unsigned clinical mechanism, so it goes to me and the clinician with the measured numbers; it is not decided in a loop.

**G2 — Text spacing, tested mechanically.** WCAG 2.2 success criterion 1.4.12 (Level AA): no loss of content or function when a user sets line height to 1.5× the font size, paragraph spacing to 2×, letter spacing to 0.12× and word spacing to 0.16×. The design uses line heights from 1.0 to 1.5, which is allowed — the requirement is that the layout survives the override. Inject that stylesheet on every screen at 320 px in Playwright and fail on clipped or overlapping text. Per screen, reported.

**G3 — Capitals.** `Phone.svelte` has 19 `text-transform: uppercase` rules. Short labels are fine; any run of capitals longer than a label is harder to read for dyslexic readers. Report each one's longest text; propose sentence case where it is more than a label, without changing the design's look elsewhere.

**G4 — Read a post aloud, without it leaving the phone.** For a dyslexic man, hearing text is the strongest single aid, and user posts are excluded from F2 because they must never go to a third party. The browser's own speech synthesis marks each voice with `localService`; use only voices where it is true, so a post is spoken on the device and nowhere else. English first; report which languages have a local voice on a low-end handset. No local voice, no button — never fall back to a network voice for user content.

**G5 — No dyslexia font.** The system font stack stays (locked in CLAUDE.md), and no "dyslexia-friendly" font is added: a 2017 study found OpenDyslexic reduced reading speed and accuracy, and a 2018 study found Dyslexie had no effect (both in children; reported by Edutopia; primary abstract not retrieved). Size, spacing and audio are what the evidence supports.

**G6 — Typing his own details.** Sign-in needs a handle and passphrase typed exactly. Confirm that a failed attempt never locks him out (D1), that the error message never implies fault, and consider removing the remaining lookalike pairs from the recovery-code alphabet (S/5, Z/2, B/8, G/6), adding a character if needed to keep the entropy.

## Block I — the phone's own accessibility settings [after submission; I2 first]

A man who has already set his phone up for his needs should not have to set anything up again in this app. Researched 23 Sept at primary sources (Chromium's announcements and feature tracker, Chrome for Developers, MDN, W3C, Google's Android accessibility help) and measured against the build the same day.

**I1 — What the build does today (measured, not assumed).**
- **Zoom is not blocked.** The viewport in `src/app.html` is `width=device-width, initial-scale=1` — no `user-scalable=no`, no `maximum-scale`. Pinch-zoom and magnification work.
- **"Remove animations" is honoured.** Android's setting reaches web pages as `prefers-reduced-motion: reduce` (Chrome 74+), and `src/app.css` already switches off every animation and transition when it is set. `Phone.svelte` declares no animations of its own.
- **Nothing hides a message on a timer.** The only timer found in `logic.js`, `MockupApp.svelte`, the runtime and the routes is a 12-second network timeout. Android's "Time to take action" setting does not reach web pages, so this matters: the app must never auto-dismiss something he needs to read.
- **Text size is the exposure.** `Phone.svelte` sets every font size in pixels — 396 declarations, none relative — and 20 of them are below 12 px, the smallest 9 px. Since Chrome 113 (per Chromium's announcement "Browser text zoom on Android will now work like it does on desktop"), Android's font-size setting drives page zoom that scales the whole layout, pixels included. Its full rollout to stable Chrome is not verified. Either way, 17 `overflow: hidden` rules and 7 fixed-height containers of 100 px or more are where enlarged text will clip first.
- **Dark theme is undeclared.** Nothing in the app sets `color-scheme`. If a user has Chrome's website-darkening switched on, Chrome recolours the app algorithmically — including the crisis card — and the contrast ratios computed in the design system no longer describe what he sees.

**I2 — Make the crisis card and help path predictable under forced darkening. [First after submission; touches the card generator — this item only.]**
Declare `color-scheme: only light` (the meta tag and the CSS property) on the crisis card, `/help` and the help screen, so no algorithm recolours the one screen whose legibility is a safety property. Card size, zero-script, JS-off and offline tests must pass unchanged. The rest of the app waits for I6.

**I3 — The phone's font size and display size.**
Test every screen at the CSS widths equivalent to 130%, 150% and 200% zoom on a 360-pixel-wide phone — about 277, 240 and 180 pixels. Fail on clipped or overlapping text, controls pushed off-screen, or anything that needs horizontal scrolling. The crisis card and the HELP badge are tested first; the 17 `overflow: hidden` rules and 7 fixed-height containers are the first suspects. Report per screen. Fixes that change the design's appearance at normal size go to me first.

**I4 — A minimum text size [CC-DECIDES → APPROVAL].** Report the 20 declarations below 12 px and what each one labels. Propose a floor — the design system chooses the value, not you — and bring it to me before changing the design.

**I5 — Settings Android does not pass to web pages — say so, don't claim them.**
- **Bold text:** Chromium's own tracker lists honouring it as "no active development".
- **High contrast text:** no evidence Android drives `prefers-contrast`; `forced-colors` is explicitly unsupported on Android.
- **Time to take action:** documented for native apps only.
For users who rely on these, the app's own controls (Block B's text size and contrast variant) are the only route. That is why those controls must be reachable before sign-in.

**I6 — Dark theme [operator decision; touches a LOCKED visual rule, §12.5].** CLAUDE.md locks white and one brown, and tells builders to ignore generic dark-mode rules. Some men need dark screens — light sensitivity, some low-vision conditions, migraine — and today Chrome may darken the app by algorithm with unverified contrast. Bring me two options, each with contrast computed exactly as the design system does:
- (a) `only light` everywhere: predictable, and excludes men who need dark;
- (b) a dark variant of the one-brown scheme that honours `prefers-color-scheme: dark`.
Do not build either without my approval. The card stays light (I2) until a dark card is verified.

**I7 — Assistive services.** TalkBack, Select to Speak, Switch Access and Voice Access all read the accessibility tree Chrome builds from the page, so Blocks A, C and E are what make them work. Two specifics:
- Voice Access needs the visible label to appear in the accessible name (WCAG 2.5.3 Label in Name) — E3.
- Select to Speak cannot read text drawn inside an image, and the 226 stickers are images of text — F3's alt text is what makes them readable.

**I8 — The real-device matrix [human task, alongside the TalkBack pass in §9].**
On a low-end Android handset, in both a Chrome tab and the installed app — parity between the two is expected, since they share one engine, but not verified — test each setting and record pass or fail with notes:
- font size and display size at maximum;
- Remove animations;
- dark theme with Chrome's website-darkening on;
- colour inversion and colour correction;
- magnification;
- TalkBack, Select to Speak, Switch Access (camera switches if the handset has them) and Voice Access;
- Live Caption on a room voice note (expected to work, since it captions device audio, but not verified for Chrome).
iOS Safari does not follow Dynamic Type for text set in pixels; iOS users have Safari's own page zoom. State that as a limitation — a low priority given the target handsets.

**I9 — Guard what already works.** An audit in `scripts/audit/` fails the build if:
- `user-scalable=no` or a `maximum-scale` appears in any viewport;
- the global reduced-motion rule is removed from `app.css`;
- a timer is added that hides a message on its own (WCAG 2.2.1, Timing Adjustable).

## The honest limit, for the report and for me
The app cannot control the phone's dialler, its speakerphone, or its assistive settings. Switch Access and Voice Access are Android's, not ours; what we owe is not to break them — no gestures, no time limits, first in scan order, speakable labels. Automated checks find a fraction of real accessibility failures and certify none. Passing axe on every screen means the machine-checkable rules pass; it does not mean this man can join, post, or reach help.

**Nothing here is validated until he tries it.** The micro-pilot must include at least one man who uses a switch or voice control, one who uses a screen reader, and one who needs large text. Until then the report says "conforms to the checks we can run, and was designed against a named access need", never "accessible".
