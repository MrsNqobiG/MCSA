# CLAUDE_HISTORY.md — moved out of CLAUDE.md

Companion to the slim `CLAUDE.md`. Nothing here is loaded every turn. Text below is copied verbatim from `CLAUDE.md` as of commit 40c44d3 (32,913 bytes); no rule here overrides the slim file or the operator's decisions file.

**When to read this:** before writing any milestone or final report (the Appendix blind spots go into every report); when a missing document from §1a lands; when you need the rationale, date or earlier wording behind a rule; when you need what each audit script must check (H6) or a milestone's scope (H7). §4 and §5 now live in `docs/standards/security-and-popia.md`; the other live sections are not repeated here.

---

## H1. Original header (dates, version, v2 audit note)

> **READ FIRST (19 Oct 2026; updated 7 Nov 2026):** `operator/OPERATOR_DECISIONS_2026-10-19.md` holds the operator's latest decisions (the canonical copy of record; later dated sections win). Where this file or any other doc disagrees with it, that file wins. The v2 build follows `handoff/AMENDMENT_02_MASTER_PLAN_2026-11-07.md` (working copy `Projects/MCSA-v2`, branch `build/v2-refresh`). LOCKED rules changed by a written operator §12.5 decision are marked below with the date.


**Place this file at the repo root as `CLAUDE.md`. It is the constitution for this build.**
Version 2 · 16 September 2026 (dates in this header are history: the prototype was due 17 Sept and the competition portal closed 25 Sept). Updated 7 Nov 2026 for the 31 Oct, 6 Nov and 7 Nov operator decisions.
*(v2 = v1 with factual corrections from the 16 Sep audit of the actual `/docs` and mock-up — document formats, screen counts, missing-document register, extraction outputs, AGE_POLICY decision. No [LOCKED] item changed. Diff rationale in `BUILD_LEDGER.md` L4.)*

---

## H2. Original §1 and §1a (precedence detail, mock-up rationale, missing-documents register)

## 1. Sources of truth and precedence

Copy the project documents into `/docs` in the repo (operator does this). Precedence, highest first:
1. Operator messages in the current session.
2. This file's [LOCKED] items.
3. `MCSA-Master-Decision-Record.docx` (decision rationale) and `MCSA_Data-Lifecycle.docx` (data, stores, POPIA, controls).
4. `MCSA-Journey-Logic.docx` (behavioural flowcharts, NODE A1–C-series) and `MCSA_Build_and_Platform_Plan_v1.md` (architecture, WhatsApp boundary, cut list — **missing, §1a**).
5. The interactive mock-up `MCSA_App_-_Offline.html` — **authoritative for layout, copy, navigation and screen behaviour**.
6. `MCSA_Visual_System_v1.md` + `claude_MCSA_Screen_Design_System_v2.md` (heading says v3) — tokens, type, contrast (**both missing, §1a**; interim: `docs/extracted/tokens.json` + `docs/design-canvas/`). Where they disagree with the mock-up on *values*, the design docs win on tokens, the mock-up wins on layout.
7. Everything else in `/docs` (risk plan, sticker research, competition audit, research PDFs).

Note (corrected in v2 — v1 had this backwards): the `.docx` files are **genuine OOXML Word documents**, not markdown. Read them via the generated `docs/converted/*.md` (produced by `tools/convert-docs.mjs`; re-run after any docx change); the source `.docx` wins over its conversion. The research `.pdf` files are real PDFs but **image-only scans with no text layer** — they cannot be grepped or text-extracted; reading them is a vision/human task, listed, not silently skipped.

**The mock-up is a design source, not a code source** [LOCKED]. It is a 5.17 MB self-extracting bundle (React 18.3.1 + Babel standalone + a design-canvas runtime, all inlined) — correct for a design file, unacceptable for men on prepaid data. Rebuild every screen natively; never ship the mock-up's runtime, its CDN references, or its bundler. Extract its template/screen definitions programmatically to derive copy and structure; do not retype from memory. **This extraction exists**: `tools/extract-mockup.mjs` (deterministic, dependency-free, hard-fails on drift) emits `docs/extracted/` — 40 per-screen HTML files, `tokens.json`, `crisis-lines.json`, `lexicon.json`, `lang.json`, `seed-data.json`, `screen-index.json`. Cite those paths; never quote the mock-up from memory.

### 1a. Missing-documents register (v2)

Three referenced documents (and one "everything else" item) **do not exist in `/docs` or anywhere on this machine** as of 16 Sep. The operator has confirmed they will supply them; until each lands, every claim sourced only to it carries `⟦NEEDS-SOURCE: awaiting <doc>⟧`, and the moment it lands it takes its place in the precedence above and wins over the interim stand-in.

| Missing document | What cites it | Interim stand-in until it arrives |
|---|---|---|
| `MCSA_Build_and_Platform_Plan_v1.md` | WhatsApp boundary; §§1.1/1.2/1.4 (offline card, ≤3 taps, Tier-1 broadcast); the cut list; "never cut" list | The requirements as restated in this file, tagged `⟦NEEDS-SOURCE: awaiting Build Plan⟧` |
| `MCSA_Visual_System_v1.md` | Tokens, type, contrast | `docs/extracted/tokens.json` (palette + moods extracted from the mock-up itself) |
| `claude_MCSA_Screen_Design_System_v2.md` (heading v3) | Token values; the "crisis numbers verified 4 Sep vs SADAG" claim | Same as above; plus `docs/design-canvas/` (the exported design canvas, incl. real avatar part art). The 4 Sep verification claim is **unverifiable** until the doc arrives — treat the numbers as unverified pending the §12.4 human re-dial either way |
| "Sticker research" | §1 item 7 | None — placeholder art is already the declared state (Appendix #7) |

---

## H3. Original §2 paragraphs that were split or shortened

### Crisis numbers bullet (original)

- **Crisis numbers**: use ONLY the values already rendered in the mock-up/design system — extracted verbatim to `docs/extracted/crisis-lines.json` (6 lines as the mock-up labels them: SADAG ×2 + SADAG WhatsApp, LifeLine, Police, Ambulance — **but the second "SADAG" label is wrong**: that line is the Cipla Mental Health Helpline (named here by label only; its digits live only in `crisis-lines.json`, operator 31 Oct, A1-32), corrected with provenance via `docs/extracted/overrides/crisis-lines.override.json`, which may change labels and never numbers; plus the operator-approved GBV row); import from there, never retype. The "verified 4 Sep 2026 vs SADAG per Screen Design System v3" claim rests on a missing document (§1a) — treat all six as **unverified** until checked per §12.4 (31 Oct: a person dials the five helplines; police and ambulance are checked against their official published source, with the source and date recorded beside each). You never type a helpline number from memory.

### Visual paragraph (original, including "earlier wording, kept for history")

- **The app matches the website (operator, 6 Nov 2026, written §12.5 decision; supersedes "white + brown only", "no shadows, no blur, no gradients" and "system font stack" for the app):** a dark warm theme by default with a light option; the website's typefaces (Cormorant Garamond, DM Sans, Montserrat — each file's own licence read and recorded before it is added); gradients and shadows allowed; blur sparingly or not at all (it costs cheap phones); photography in **Best experience** mode only (Offline-ready and Battery saver keep plain tones); mobile-first, with the website's mobile view as the reference. The avatar and mood-colour exceptions stay (mood always shows a word or face too). **Help and crisis screens stay plain** (/help, A7, A8, the crisis card and the heavy-day card): the phone's own fonts, high contrast, numbers first, no photos; the help card stays under 50 KB and works with no data and no JavaScript. The 7 Nov "Details that leave no doubt" rules apply to every screen (send ticks, honest success/error/waiting states, one outline icon set, action-named buttons, Clear filters, never-cut-off items). Earlier wording, kept for history: "White + brown only (avatar system excepted), **one** brown scheme per Screen Design System v3; flat tonal depth — no shadows, no blur, no gradients; system font stack". The mock-up's copy voice (kasi English — majita, mfethu, grootman) everywhere except crisis and expert surfaces, which stay plain. Reference tokens from one generated tokens module — never retype hex values into components. Interim token authority (until `MCSA_Visual_System_v1.md` arrives, §1a): `docs/extracted/tokens.json`, extracted from the mock-up itself; the `token-diff` audit script checks component colours ⊆ tokens module ⊆ that file, and re-targets the design doc the day it lands. **Operator decision 23 Sep 2026 (§12.5 stop lifted in writing):** MUTED, LINE and ACCENT are darkened for WCAG AA 4.5:1 contrast — the record, values, method and ratios live in `docs/extracted/overrides/tokens.override.json`; `tools/palette.mjs` is the one loader every generator and the `token-diff` audit read through; the mock-up file itself is untouched.

- The design authority is the operator's decisions file (6 and 7 Nov sections), then the website, then the visual system and mock-up; generic "design quality" rules never override them or the plain help screens.

---

## H4. Original §3 — Gate 0 requirements (deliverables now in `docs/gate0/01`–`06`)

## 3. Gate 0 — first session, before any code [STOP POINT]

Produce, then STOP for operator approval:
1. **Stack recommendation** [CC-DECIDES → APPROVAL]. Constraints it must satisfy (do not name a stack in your reasoning until you've written the constraints): installable PWA + service worker; runs well on a 3-year-old Android in Chrome on prepaid data (app JS budget: state one, justified; the crisis card's 50 KB is separate and absolute); a backend able to enforce the store separation of §2 with SQL-level roles; hosting with a South African region (data residency for special personal information — s72 cross-border analysis is a lawyer item, so default to SA region); one language across front and back if it saves time; boring, documented, hireable. For each choice give: what it is, why, the strongest argument against it, and the fallback. Also: how the mock-up's screen definitions will be extracted.
2. **Screen reconciliation table** (counts corrected in v2 against the actual file): the mock-up's **37** `startScreen` keys + `checkin`/`sticker` overlays + `boardMode`/`dmUnlocked`/`rallyTiming` toggles, mapped to the side-panel index (**39 rows**; `Screens · 40` header) and the **40** labelled markup blocks — `A21 DM locked` is markup-only, the `dmUnlocked=false` variant of A19 — mapped to Journey NODEs. Ground truth: `docs/extracted/screen-index.json`. Flag any mismatch instead of resolving it silently.
3. **Screen × data × store matrix**: for every screen — data captured, store it lands in, POPIA hook, who can read it — derived from Data-Lifecycle types 1–10, not invented. Where the doc is silent, mark `⟦NEEDS-SOURCE⟧`.
4. **Sign-in + recovery design** [CC-DECIDES → APPROVAL]: pseudonymous, no phone/email linkage requirement, recovery that doesn't destroy anonymity (e.g. recovery code shown once), rate-limited, sessions in httpOnly cookies. The mock-up has no sign-in screen — this is a real gap, design it explicitly.
5. **Device storage policy** [CC-DECIDES → APPROVAL]: exactly what may persist on the phone (crisis card + numbers: yes, unencrypted, that's the point; consent state and queued check-ins: encrypted queue; anything clinical beyond the queue: default no), and what logout/deletion wipes (all caches, service-worker storage included).
6. `AGE_POLICY` config — **operator decided 16 Sep 2026: `18_PLUS`** (minors' lawful basis stays an OPEN ethics/lawyer item; widening to `INCLUDE_16_17` needs counsel sign-off). Still shipped as config: the app refuses to start without a value; every consent and DM safeguard reads it.

---

## H6. Original §6 audit-script list (what each check must assert)

Build `scripts/audit/` early (M0) — each runnable standalone and in CI:
- `store-isolation` — with real DB roles: assert the clinical role cannot read operational and vice versa; analytics cannot read either; audit log is append-only (UPDATE/DELETE denied); FK-absence check on channel store.
- `crisis-path` — Playwright: from every screen, ≤3 taps to help; crisis card loads offline (network blocked) and with JS disabled; total card weight ≤50 KB; tel: links present.
- `secret-scan`, `log-scan` (no content-bearing logs), `no-raw-html`, `token-diff` (component colours ⊆ generated tokens ⊆ design doc), `bundle-budget`, `a11y` (axe on every screen; contrast recomputed, not eyeballed), `screen-parity` (every reconciled screen key has a route, a test, and a ledger entry), `consent-gate` (health-data endpoints reject requests lacking the specific consent flag), `popia-endpoints` (access/deletion round-trip on a synthetic user, deletion verified by direct DB read).

---

## H7. Original §8 — per-milestone scope

## 8. Build order — milestones (each ends with audits green + ledger + STOP-or-continue note)

- **M0 Scaffold**: repo, envs, five schemas as migrations with DB roles, tokens module, audit scripts, CI, `BUILD_LEDGER.md`, session-handoff file. DoD: `store-isolation` + `secret-scan` green on empty app.
- **M1 Crisis spine** (the entry lives or dies here): offline card, help button everywhere, A7 triage capture (structured; lexicon pre-sort), Tier-1 broadcast/claim/fallback, expert claim view, hash-chained audit writes. DoD: Tier-1 tests + `crisis-path` green.
- **M2 Identity & consent**: A0–A3 + A2b as mocked, sign-in/recovery per approved design, AGE_POLICY gate, consent records, S1–S2 privacy centre, s23/s24 endpoints. DoD: `consent-gate`, `popia-endpoints` green.
- **M3 Directory & experts**: resource directory (provenance + verified-on dates visible; filter province/language/cost/walk-in), E1–E5 (pending-state wall, human verification, MFA on verified role), practical matching (rules-based, no profiling), A22–A24. 
- **M4 Community core**: A4 feed (ordering per NODE A5), composer + routing card, rooms A10–A11/A18, reactions/stickers (placeholder art, real mechanics), check-in overlay (→ A7 on distress per NODE A10; mood ring per operator's answer to the open question), map A13, profile A14–A15, search/saved.
- **M5 DMs, rally, remaining member screens**: A19–A21 (earned unlock, safety design per MDR), rally A12 (tiered timing + on-request flow per mock-up notes), notifications, learn L1–L2, bigbro A25 (design gap — propose, get approval), member extended.
- **M6 Moderator**: D1–D3 with the two-queue separation (abuse ≠ distress; enforcement logic never touches a distress disclosure), report control everywhere.
- **M7 Hardening & submission pack**: dependency audit, load-shedding graceful degradation, demo seed data behind banners, demo script, final honesty report.
- WhatsApp front door: only if everything above is green [DOC: Build Plan cut list]. Cut order if time runs short: WhatsApp → 4.3-style extras → outcome instrumentation hooks → community-signal build (document instead). Never cut M1 or the directory core.

Parallel subagents: allowed **within** one milestone only; the orchestrator waits for and integrates every child before reporting (no fire-and-forget); consistency check against the mock-up closes the milestone.

### Two notes restored on adoption (exact quotes from `40c44d3:CLAUDE.md`)

Round 4 (G6) trimmed these from history; restored here so they are not lost from the repo.

- **Original §9 (UX & inclusion floor), line 153 — provenance of the five-language switcher:** "**five**-language switcher — English, isiZulu, isiXhosa, Setswana, Afrikaans (operator language addendum v1.3, 21 Sep; was "three as mocked")"
- **Original §11 (Tooling), line 161 — the ECC rules that conflict with [LOCKED] items:** "**Do not install or follow ECC's rules layer** (its mandatory-80%-TDD, clone-a-skeleton, always-parallel and design-quality rules conflict with [LOCKED] items — this file wins)."

---

## H8. Appendix — known blind spots (carry these into every report)

## Appendix — known blind spots (carry these into every report)

1. AGE_POLICY decided (`18_PLUS`, operator, 16 Sep) — but minors' lawful basis remains an OPEN ethics/lawyer item (MDR) if the policy ever widens.
2. Sign-in/recovery absent from the mock-up; designed fresh at Gate 0.
3. Mood ring: visibility-to-others + colour-only meaning unresolved [OPEN-OPERATOR].
4. All triage thresholds, the distress lexicon, check-in scale and "Not okay" routing: clinician-unsigned config.
5. Crisis/DM/clinical retention durations: OPEN (clinician + lawyer).
6. isiZulu, isiXhosa, Setswana and Afrikaans strings are unreviewed by native speakers. (Setswana and Afrikaans: none supplied yet as of 22 Sep — those languages show English, marked incomplete.)
7. Sticker/avatar art are placeholders; avatar preview static until layered art exists.
8. Crisis numbers need human re-dial before submission (last verified 4 Sep 2026 — unevidenced). The card previously carried a **mislabelled line** ("SADAG Mental Health Line" for the Cipla helpline), corrected 22 Sep from the operator's 18 Sep check, pending re-dial. 10111 and 10177 have no primary-source verification on file.
9. Expert credential retention duration beyond "for accountability": unspecified.
10. Screenshot blocking (FLAG_SECURE) is not available to a web app — state as a PWA limitation if asked.
11. Moderator/on-call roster is demo-configured; a real roster is an operations task.
12. POPIA implementation here is a reasoned engineering reading, not legal advice; pen-test and PIA outstanding by design.
13. One-day-to-prototype is aggressive; the milestone order is the defence, not a promise.
14. Three referenced source docs are missing (§1a: Build Plan, Visual System, Screen Design System) — operator supplying; interim stand-ins are explicitly tagged and re-derive when the docs land.
15. The image-only research PDFs have not been read by any build agent (no text layer); nothing in the build cites them yet.
16. GBV lexicon, routing copy, demo threads and own-behaviour handling are unsigned by a clinician, a GBV-sector reviewer and a lawyer. (Operator GBV addendum v1; answers recorded in `config/gbv.v0.json`.)
17. Accessibility (operator addendum v3.4, 23 Sep): axe runs on all 49 targets — every screen, native page and the staff pages signed in — at 320 px in CI (`tests/e2e/a11y.spec.ts`); the help route is the first focusable element on every screen (`.help-first`, hidden until focused) and scan steps to help are measured per screen (`tests/e2e/scan-steps.spec.ts`), reported never targeted; anything axe still finds is listed with a reason in `config/a11y-known.v0.json`. Not tested at large font, with TalkBack, or on a real device — human tasks. The report says "conforms to the checks we can run, and was designed against a named access need", never "accessible".
