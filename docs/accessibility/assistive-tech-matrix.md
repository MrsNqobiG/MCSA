# Assistive technologies: which ones the app is built for, and what proves it

*18 Dec 2026, K4. The operator, 16 Dec: "the app needs to display invariable perfect mastery by today's standards … specify how many
assistive technologies throughout the entire app." This file names them. It never says "accessible": each row says what is checked
by machine, what only a person on a real device can check, and what is not built. Companion files: `support-tools.md` (the app's
own settings) and `talkback-test-plan.md` (the human TalkBack run).*

**The count: 16 assistive technologies and access needs, in 5 groups.** Target: every one works on every screen, the help route
first. Today: 0 of 16 has been checked by a person on a real device; automation covers the markup each one depends on.

Legend — **Auto**: a check that runs in CI or `audit:all` and fails the build. **Person**: needs a human on a real device; the
build cannot claim it. **Gap**: not built yet.

## 1. Screen readers (what a man hears)

| # | Technology | Where men use it | Auto (what the build proves) | Person (what only a real run proves) | Status |
|---|---|---|---|---|---|
| 1 | **TalkBack** | Android: our main platform | axe on all 49 targets at 320 px (`tests/e2e/a11y.spec.ts`): names, roles, labels, landmarks, headings; help route first (`help-first.spec.ts`); scan steps to help measured (`scan-steps.spec.ts`) | What he actually hears, in what order; the crisis path by gesture only | Plan written (`talkback-test-plan.md`), **never run** |
| 2 | **VoiceOver, iPhone** | iPhone owners; the PWA in Safari | same axe run (markup is browser-neutral) | Safari reads some patterns differently (live regions, dialogs) | **Never run** |
| 3 | **NVDA** (Windows) | Staff and experts at a desk | same axe run on the staff pages, signed in | Staff queues and claim flow by keyboard + speech | **Never run** |
| 4 | **JAWS** (Windows) | Staff with work-issued readers | as NVDA | as NVDA | **Never run** |
| 5 | **Narrator** (Windows) | Anyone on a Windows laptop | as NVDA | as NVDA | **Never run** |
| 6 | **VoiceOver, Mac** | Desktop Safari users | as NVDA | as NVDA | **Never run** |

## 2. Moving and pressing without a touchscreen

| # | Technology | Auto | Person | Status |
|---|---|---|---|---|
| 7 | **Keyboard only** (and Bluetooth keyboards on phones) | Tab order and focus tested in 8 e2e files (help-first, scan-steps, access-settings, tools, journal, goals, access-log, offline-what-works); visible focus in the look | Every dialog, sheet and menu escapes with Esc and returns focus | Partly automated |
| 8 | **Switch Access** (Android) / **Switch Control** (iOS) | Same as keyboard: every control is a real focusable element; scan steps to help measured per screen (reported, never targeted) | One-switch scanning through the crisis path | **Never run** |
| 9 | **Voice Access** (Android) / **Voice Control** (iOS) | **none yet**: axe's `label-content-name-mismatch` (spoken name = visible words, WCAG 2.5.3) is experimental and off in our run | Saying "tap Get help now" works on every screen | **Never run**; switching that rule on is a one-line change |
| 10 | **Large touch targets** (tremor, big thumbs) | axe `target-size` (WCAG 2.2 SC 2.5.8, 24 px) on every target; our own floor is 48 dp | Real fingers on a 3-year-old phone | Automated at 24 px; **48 dp not checked by machine** |

## 3. Seeing the screen

| # | Technology | Auto | Person | Status |
|---|---|---|---|---|
| 11 | **Zoom and large text** (browser zoom, phone font size, our own text size to double) | e2e at 200% and 320 px on help, crisis and home (`access-settings.spec.ts`); WCAG 1.4.12 spacing; pinch-zoom never blocked (no `user-scalable=no`) | Phone font size at its largest on a real Android | Partly automated; 400% reflow not tested |
| 12 | **Screen magnifier** (TalkBack magnification, iOS Zoom, Windows Magnifier) | Reflow at 320 px (no sideways scroll) on every target | Panning a magnified help card | **Never run** |
| 13 | **High contrast** | Our own high-contrast setting, both themes (e2e); every colour pair recomputed for AA 4.5:1 (`token-diff`, axe `color-contrast`) | — | Built |
| 14 | **Windows High Contrast / forced colours** | **none** | Borders, focus rings and icons still show when Windows replaces our colours | **Gap**: the app has no `forced-colors` styles yet |

## 4. Hearing, calm and understanding

| # | Technology | Auto | Person | Status |
|---|---|---|---|---|
| 15 | **Read-aloud** (the phone's own voice; help lines first) | e2e with a stubbed voice | The phone's real voice reads the help card | Built; **not run on a real phone** |
| 16 | **Reduced motion / calm screen** (vestibular, attention, anxiety) | `prefers-reduced-motion` honoured in app.css, look.css and the kit; our calm setting turns off motion, sound and buzz (e2e); `no-flash` audit (WCAG 2.3.1) | — | Built |

Covered elsewhere, not counted above because no screen uses them yet: **captions and transcripts** (the app has no audio or video;
captions default on), **SASL clips** (switch built, clips wait for a Deaf-led partner: `sasl-brief.md`).

## What this leaves, ranked

1. **Run TalkBack on a real Android phone** (`talkback-test-plan.md`, about an hour). Highest value: it is the main platform and
   the crisis path is the product. Person only.
2. **Add forced-colours styles** (row 14): a small CSS unit, plus an e2e run with `forcedColors: 'active'` emulated, which
   Playwright supports. Can be built and proven by machine.
3. **Check 48 dp targets by machine** (row 10): one e2e pass measuring every control against our own 48 dp floor, beyond axe's
   24 px.
4. **Switch on axe's spoken-name rule** (row 9) and fix what it finds.
5. **400% reflow** (row 11): add 1280 px at 400% (= 320 px) to the zoom e2e.
6. **VoiceOver on an iPhone, Switch Access and Voice Access** (rows 2, 8, 9): person only, 20 minutes each, using the TalkBack
   plan's steps.
7. **Desktop readers for staff** (rows 3–6): NVDA is free and covers the pattern; JAWS needs a licence (§12.2), so record it as
   not tested.
8. *Possible automation, needs an operator §12.3 yes:* `@guidepup/virtual-screen-reader` reads the page as a screen reader would
   in a unit test, so the spoken order of the help card could be pinned in CI. It never replaces a real device run.

Honesty line for every report: *"The app is built for 16 assistive technologies and access needs. Machines check the markup on
every screen; no assistive technology has yet been checked by a person on a real device."*
