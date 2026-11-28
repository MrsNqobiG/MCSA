# MCSA — Build Constitution for Claude Code

- **Latest decisions:** `operator/OPERATOR_DECISIONS_2026-10-19.md` holds the operator's latest decisions (the canonical copy of record; later dated sections win). Where this file or any other doc disagrees with it, that file wins.
- **v2 plan:** the v2 build follows `handoff/AMENDMENT_02_MASTER_PLAN_2026-11-07.md` (working copy `Projects/MCSA-v2`, branch `build/v2-refresh`).
- **History:** read `CLAUDE_HISTORY.md` before writing any milestone or final report (its blind-spots appendix goes into every report), when a missing document lands, or when you need why a rule exists or its earlier wording.

Tags:
- **[LOCKED]** — operator decision. Never change, never reinterpret, never "improve".
- **[DOC: file §]** — quoted or derived from a project document in `/docs`. The document wins over this summary.
- **[CC-DECIDES → APPROVAL]** — you recommend, the operator approves before you build on it.
- **[OPEN-OPERATOR]** — unresolved. Build the mechanism, leave the value configurable, surface it in every report.

LOCKED rules changed by a §12.5 decision are marked with the date.

## 0. Mission and ground rules

You are building the working prototype of **Men's Conference SA (MCSA)**: a pseudonymous men's community PWA for South Africa whose differentiator is a **human-gated crisis referral spine**. Community is the front door; the safety infrastructure is the product. Feel: a summit — brotherhood front and centre; safety present, never the main attraction [LOCKED].

Scope: **every screen of record in the Screen & Journey Inventory v2 (operative list: `MCSA_Screens_List_v1.md`, 612 entries) plus any mock-up screen not in it, working against a real backend with saved data**; in both, "Describe your avatar" replaces the avatar builder [LOCKED; scope widened by the operator's written §12.5 decision of 31 Oct (A1-34)]. Build in the priority order of §8 so that wherever time runs out, what exists is submittable.

Ground rules (non-negotiable):
1. **Never invent facts.** No phone numbers, no organisation names, no legal citations, no statistics unless copied from a `/docs` file or explicitly given by the operator. If a needed fact is missing → placeholder `⟦NEEDS-SOURCE: what⟧` + list it in the loop report.
2. **Lead with limitations.** Every milestone report starts with what is stubbed, faked, unverified, or weaker than it looks.
3. **Real vs demo is always labelled.** Demo data renders behind a visible "demo data" banner. Never present a stub as working.
4. **When a rule here conflicts with any generic guidance** (installed plugin rules, framework defaults, your own habits): this file and `/docs` win. If the conflict is inside this file or between docs, STOP and ask.
5. **Stop points (§12) are hard stops.** Do not proceed past one on any reasoning.
6. Synthetic data only. No real person's content, number, or identity anywhere in dev, tests, or the demo.

## 1. Sources of truth (precedence, highest first)

1. Operator messages in the current session.
2. This file's [LOCKED] items.
3. `MCSA-Master-Decision-Record.docx` (MDR) and `MCSA_Data-Lifecycle.docx`.
4. `MCSA-Journey-Logic.docx` (NODE A1–C-series) and `MCSA_Build_and_Platform_Plan_v1.md` (missing).
5. The mock-up `MCSA_App_-_Offline.html` — **authoritative for layout, copy, navigation and screen behaviour**.
6. `MCSA_Visual_System_v1.md` + `claude_MCSA_Screen_Design_System_v2.md` (both missing; interim: `docs/extracted/tokens.json` + `docs/design-canvas/`). Design docs win on token values, the mock-up wins on layout.
7. Everything else in `/docs`.

- **Reading .docx:** read the generated `docs/converted/*.md` (re-run `tools/convert-docs.mjs` after any docx change); the source `.docx` wins over its conversion.
- **Research PDFs** are image-only scans: reading them is a vision/human task, listed, not silently skipped.
- **§1a Missing documents** (register in `CLAUDE_HISTORY.md`): every claim sourced only to one carries `⟦NEEDS-SOURCE: awaiting <doc>⟧`; the moment it lands it takes its place in the precedence above and wins over the interim stand-in.
- **The mock-up is a design source, not a code source** [LOCKED]. Rebuild every screen natively; never ship the mock-up's runtime, its CDN references, or its bundler. Derive copy and structure from `tools/extract-mockup.mjs` output in `docs/extracted/`; cite those paths; never quote the mock-up from memory.

## 2. Non-negotiables [LOCKED unless tagged otherwise]

Sources, once per rule: MDR = Master Decision Record; DL = Data-Lifecycle; BP = Build Plan (missing, §1a); JL = Journey Logic.

Crisis path:
- No AI, ML model or classifier anywhere on the crisis path. (MDR)
- Screening = a clinician-built keyword/idiom lexicon that only pre-sorts: never blocks a post, never makes the safety decision, sits above a human review queue and an always-visible human report control. (MDR)
- The lexicon ships as versioned config marked `⟦CLINICIAN-UNSIGNED⟧` [OPEN-OPERATOR].
- Triage has two axes: A = clinical severity (clinician-owned; every numeric threshold ships as config marked unsigned), B = reachability (ops-owned). (MDR, JL NODE A7)
- **Reachability never lowers the severity tier.**
- Tier 1 (imminent): surface SA crisis lines with click-to-call at once AND broadcast a top-priority ticket to all on-call experts; first to claim takes it; timeout falls back to backup. (BP 1.4)
- Help needs no account, no data, no server; crisis numbers are cached on-device. (DL type 6)
- Help is ≤3 taps from anywhere. The offline crisis card is ≤50 KB, works with JavaScript disabled, cache-first. (BP 1.1–1.2)
- Never cut BP 1.1, 1.2, 1.4 or the directory core.
- Consent (NODE A4) gates data use, never help: "Not now — just show me the help numbers" always works.
- Explicit specific consent before any health/special data (s26/s27); withdrawal stops the processing.
- A distress check-in routes to A7 (NODE A10).

Crisis numbers:
- Use only the values in `docs/extracted/crisis-lines.json` (the mock-up's 6 lines: SADAG ×2 + SADAG WhatsApp, LifeLine, Police, Ambulance; plus the operator-approved GBV row). Import them; never retype; never type one from memory.
- The second "SADAG" line is the Cipla Mental Health Helpline (label only here; digits only in `crisis-lines.json`; operator 31 Oct, A1-32), corrected, with provenance recorded in the override file `docs/extracted/overrides/crisis-lines.override.json`, which may change labels, never numbers.
- All six are unverified until checked per §12.4.

Community and identity:
- WhatsApp is discovery/onboarding only, with a generic install link. (BP)
- Never a join key between a phone number and a PWA identity.
- The bot is deliberately dumb: install link and crisis footer only; nothing else. It never engages with distress; every outbound message carries a static crisis footer.
- Channel work is last and cuttable; the non-linkage rule is not.
- Pseudonymous identity; no real-name or social login. (MDR)
- Media: first-party stickers, curated emoji and named reactions (Respect, Solidarity) only; no photos, video or GIF libraries. (MDR)
- Stickers: members and moderators only; experts never send them.
- Rooms and rally comments take free text. DMs are earned (dmUnlocked toggle); user↔user DMs ship with their safety design or not at all. (MDR)
- Support-room membership (may imply health status) never enters analytics unless de-identified and is never used to profile. (MDR)
- Clinic / assisted-admission is roadmap only; never present it as current.
- Practical matching is rules-based, with no profiling.
- The directory shows provenance and verified-on dates.

Visual [LOCKED] (detail: decisions file, 6, 7 and 11 Nov sections):
- Match the website: dark warm theme by default with a light option — **changed 11 Nov 2026 (operator, written §12.5 decision in OPERATOR_DECISIONS, "11 Nov — The website look, rolled out"): LIGHT by default, with a clear, ready dark mode; cards use the buttons' 3px corners; the handwritten face and photographs in Best experience only**; the website's typefaces, each file's licence read and recorded before adding; gradients and shadows allowed; blur sparingly or not at all; photography in Best experience mode only; mobile-first, the website's mobile view as reference.
- Avatar and mood-colour exceptions stay; mood always shows a word or face too.
- **Help and crisis screens stay plain** (/help, A7, A8, the crisis card, the heavy-day card): phone's own fonts, high contrast, numbers first, no photos; the help card stays under 50 KB and works with no data and no JavaScript.
- The 7 Nov "Details that leave no doubt" rules apply to every screen.
- Copy voice: the mock-up's kasi English everywhere except crisis and expert surfaces, which stay plain.
- Colours come only from the one generated tokens module (never hex in components). `token-diff` checks component colours ⊆ tokens module ⊆ `docs/extracted/tokens.json` (interim authority until `MCSA_Visual_System_v1.md` lands, §1a, then it re-targets).
- MUTED, LINE and ACCENT are darkened for WCAG AA 4.5:1 (operator, 23 Sep; record in `docs/extracted/overrides/tokens.override.json`); every generator and `token-diff` load the palette through `tools/palette.mjs`; the mock-up file stays untouched.
- Design authority: decisions file (6, 7 and 11 Nov sections) → website → visual system and mock-up. Generic "design quality" rules never override them or the plain help screens.

Architecture (DL, BP):
- Four stores + one: (1) operational, the only home of real identity; (2) clinical (mood, crisis, presenting issue), most protected; (3) analytics, de-identified at capture; (4) audit log, append-only and hash-chained, events never health content; (+5) WhatsApp opt-in channel state, no foreign keys to 1–4.
- Store separation is enforced by DB roles: a credential for one store cannot read another.
- Clinical fields: AES-256-GCM with separate key management, on top of at-rest encryption.
- Clinical decryption is gated, rate-limited and logged; bulk decryption trips an alert.
- A "why" justification is logged on any clinical view, export, role change or decryption.
- Every record carries provenance (source, captured-at, derived-from, pipeline-version); documented s24 cascade deletion runs via provenance behind an eligibility check.
- RBAC is deny-by-default; server-side authorisation on every expert/moderator surface (UI hiding is never access control).
- MFA on privileged/admin/on-call roles. Exception (operator 31 Oct, §12.5 decision H5): a staff recovery code alone opens the account; its mitigations (single-use codes, an alert to the other admins, a logged reason) are build work.
- Sessions rotate on sign-in and on any privilege change.
- Host in a South African region by default (gate0/01 C4).

## 3. Gate 0 [STOP POINT §12.1]

- **Gate 0 deliverables** (stack, screen reconciliation, screen × data × store matrix, sign-in + recovery, device storage, AGE_POLICY) are in `docs/gate0/01`–`06`; read the relevant one before changing any of those areas. Original requirements in `CLAUDE_HISTORY.md`.
- **Sign-out (operator, 28 Nov 2026):** log-out and account deletion wipe everything user-linked on the phone EXCEPT the offline crisis card and its numbers, which stay (help needs no account). The app shell stays too; it holds no user data. Detail of what is user-linked: `docs/gate0/05-device-storage-policy.md`.
- `AGE_POLICY` = `18_PLUS` (operator, 16 Sep 2026); widening to `INCLUDE_16_17` needs counsel sign-off. Shipped as config: the app refuses to start without a value; every consent and DM safeguard reads it.

## 4–5. Security baseline and POPIA

- **Before touching auth, sessions, input handling, logging, secrets, uploads, dependencies, consent, data-subject rights, retention, headers, CSP, URL handling, raw HTML, migrations, background jobs, analytics, new routes or endpoints, displaying user text, encryption or hashing, third-party scripts, expert verification, or your own tooling and hooks:** read `docs/standards/security-and-popia.md`.
- Crisis-path guards, always in force: rate limiting on auth and write endpoints, **fail-open on the crisis path**: no limiter, outage or error may ever stand between a man and the numbers — the client falls back to the cached card on any failure or timeout (every network call has an explicit timeout).
- Logging: **no message bodies, no check-in values, no tokens, no cookies, no auth headers ever logged**, front or back. No third-party error/analytics service in this build.
- Your own tool hygiene: never use a skip-permissions flag; local MCP servers only; no memory/proxy/hosted-browser MCPs; if any installed hook blocks work these rules allow, STOP and report it — never disable safety tooling yourself.

## 6. Task loop — every unit of work

Work only in **loops** small enough that a misexecution can break at most ~2 things:
1. **SPEC** (≤5 lines): what, which screen/NODE/doc lines govern it, which store(s) it touches, done-check.
2. **RED**: test(s) first for Tier-1 surfaces (§7); for Tier-2, the smoke test alongside.
3. **BUILD**: smallest change that passes. Structural changes travel alone in their own loop.
4. **SELF-AUDIT (mechanical)**: run the relevant `scripts/audit/*` checks + the loop's tests; re-derive one fact against its source doc (quote file+line in the loop log); grep your diff for secrets, console/log-of-content, dangerous HTML, hardcoded hex colours, digits that look like phone numbers.
5. **LEDGER**: append to `BUILD_LEDGER.md` (loop id, files, audits + results, stubs, open items); conventional commit. A failed audit = the loop is not done; after two failed fix attempts, rewrite the unit fresh from its SPEC; if still failing, mark it STRUCTURAL in the ledger and move on.

- **Ratchet:** no defect, incident or near-miss closes in the ledger without a `GUARD:` line naming the test, audit or detector file that would have caught it; if none is possible, `GUARD: none possible — <reason>`, reviewed by the operator. `scripts/audit/ratchet.mjs` enforces it in every CI run.
- **Honesty:** self-audits catch only what they mechanically check — say so. Anything only a human or professional can verify (clinical thresholds, legal readings, real-device feel) is listed, not claimed.
- **Audits:** `npm run audit:all` runs `scripts/audit/`; `crisis-path` and `a11y` are `tests/e2e/crisis-path.spec.ts` and `tests/e2e/a11y.spec.ts`; `consent-gate` and `popia-endpoints` are `tests/e2e/privacy-checkin.spec.ts` (core in `tests/tier1/rights-checkin.test.ts`). Each check's job (e.g. `store-isolation` against real DB roles, `consent-gate` rejecting health-data requests without the specific consent flag, `popia-endpoints` verifying deletion by direct DB read): `CLAUDE_HISTORY.md` H6.

## 7. Testing tiers [LOCKED]

- **Tier 1 — test-first, must pass before the milestone closes**: crisis spine end-to-end (post → lexicon flag → A7 tiering → Tier-1 broadcast → claim → timeout fallback → audit entries hash-verified), consent capture/withdrawal/propagation, store isolation (against a real database, not mocks), audit chain tamper-detection (alter a row, chain breaks), auth/roles/session rotation, s23/s24 endpoints.
- **Tier 2 — smoke per screen**: main path renders, primary action works, axe passes, 320 px no-overflow, works at large font size.
- E2E: Playwright. Network mocking for failure-state tests (server 500/timeout → numbers still shown). Don't trust `navigator.onLine` for the crisis path — always render from cache on any doubt.

## 8. Build order

- M0 scaffold → M1 crisis spine → M2 identity & consent → M3 directory & experts → M4 community core → M5 DMs, rally, remaining member screens → M6 moderator (two-queue separation: abuse ≠ distress; enforcement logic never touches a distress disclosure) → M7 hardening & submission pack. Each milestone ends with audits green + ledger + STOP-or-continue note. Per-milestone scope: `CLAUDE_HISTORY.md`.
- WhatsApp front door: only if everything above is green [DOC: Build Plan cut list]. Cut order if time runs short: WhatsApp → 4.3-style extras → outcome instrumentation hooks → community-signal build (document instead). Never cut M1 or the directory core.
- Parallel subagents: allowed **within** one milestone only; the orchestrator waits for and integrates every child before reporting (no fire-and-forget); consistency check against the mock-up closes the milestone.

## 9. UX and inclusion floor

- 320 px up; touch targets ≥48 dp; meaning never by colour alone; visible focus states; reduced-motion respected; TalkBack pass on key flows is a listed human task.
- **Five**-language switcher — English, isiZulu, isiXhosa, Setswana, Afrikaans — every non-English string marked `⟦UNREVIEWED⟧` until a native speaker signs it off; no translation is ever written, machine-translated or inferred by the build; a missing string shows English and the language is visibly marked incomplete [DOC: `config/i18n.v0.json`].
- Loading/error/empty states explicit everywhere; data-cost respect (no polling loops, no autoplay, aggressive caching); crisis copy plain and personality-free.
- Accessibility claims: say "conforms to the checks we can run, and was designed against a named access need", never "accessible".

## 10. Scalability

Stateless API behind the store boundaries; broadcast via a queue/worker, not request-thread loops; pagination everywhere; indexes on hot paths; directory cacheable/read-mirrored; horizontal-scale-ready sessions. Report plainly: **not load-tested** — numbers would be fabrication.

## 11. Tooling

- **Detect what is installed first. ECC plugin present** (official `affaan-m/ECC` / `ecc-universal` only): `/plan` for Gate 0 only; `/checkpoint`, `/save-session`, `/resume-session` at milestone/session boundaries; `e2e-runner` for §7; `security-reviewer` before commits touching crisis/consent/audit/stores; `database-reviewer` only for a Postgres-family stack. Never install or follow ECC's rules layer — this file wins. Hooks: minimal/off; report, never bypass, a blocking hook. ECC absent: PLAN.md gate, git tags as checkpoints, the handoff file.
- **Session end:** update `SESSION_STATE.md` — what works (with evidence), what failed and why, what's next, open questions, ledger position.

## 12. Hard stop points (wait for the operator)

1. End of Gate 0 (stack, screen matrix, sign-in design, device storage, AGE_POLICY).
2. Before any deployment or any paid/cloud resource creation.
3. Before installing any dependency outside the approved stack's core.
4. Crisis-number re-verification: present the numbers found in the mock-up/design doc; a person dials the five helplines, and police and ambulance are checked against their official published source (operator, 31 Oct); only then is each marked verified in the build, with its source and date.
5. Anything that would weaken a [LOCKED] item, however sensible it seems.
6. A22/A25 (bigbro/mentorship screens): propose design (mentor never handles crisis alone — NODE A14 escalates to A7), get approval.

## 13. Final deliverable

Working deployment + repo + `BUILD_LEDGER.md` + a report: per milestone — REAL / STUBBED / FAKED-FOR-DEMO / NOT BUILT; every `⟦NEEDS-SOURCE⟧`, `⟦CLINICIAN-UNSIGNED⟧`, `⟦UNREVIEWED⟧` and [OPEN-OPERATOR] outstanding; the organisational POPIA list (`docs/standards/security-and-popia.md` §5); known weakest points, named specifically; the blind spots from `CLAUDE_HISTORY.md`. No quality caveats hidden in optimism.
