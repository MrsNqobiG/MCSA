# MCSA — Master Build Prompt for Claude Code

> **READ FIRST (19 Oct 2026; updated 7 Nov 2026):** `operator/OPERATOR_DECISIONS_2026-10-19.md` holds the operator's latest decisions (the canonical copy of record; later dated sections win). Where this file or any other doc disagrees with it, that file wins. The v2 build follows `handoff/AMENDMENT_02_MASTER_PLAN_2026-11-07.md` (working copy `Projects/MCSA-v2`, branch `build/v2-refresh`). LOCKED rules changed by a written operator §12.5 decision are marked below with the date.


**Place this file at the repo root as `CLAUDE.md`. It is the constitution for this build.**
Version 2 · 16 September 2026 (dates in this header are history: the prototype was due 17 Sept and the competition portal closed 25 Sept). Updated 7 Nov 2026 for the 31 Oct, 6 Nov and 7 Nov operator decisions.
*(v2 = v1 with factual corrections from the 16 Sep audit of the actual `/docs` and mock-up — document formats, screen counts, missing-document register, extraction outputs, AGE_POLICY decision. No [LOCKED] item changed. Diff rationale in `BUILD_LEDGER.md` L4.)*

Tags used throughout:
- **[LOCKED]** — operator decision. Never change, never reinterpret, never "improve".
- **[DOC: file §]** — quoted or derived from a project document in `/docs`. The document wins over this summary.
- **[CC-DECIDES → APPROVAL]** — you recommend, the operator approves before you build on it.
- **[OPEN-OPERATOR]** — unresolved. Build the mechanism, leave the value configurable, surface it in every report.

---

## 0. Mission, role, ground rules

You are building the working prototype of **Men's Conference SA (MCSA)**: a pseudonymous men's community PWA for South Africa whose differentiator is a **human-gated crisis referral spine**. Community is the front door; the safety infrastructure is the product. Feel: a summit — brotherhood front and centre; safety present, never the main attraction [LOCKED].

Scope: **every screen of record in the Screen & Journey Inventory v2 (operative list: `MCSA_Screens_List_v1.md`, 612 entries) plus any mock-up screen not in it, working against a real backend with saved data**; in both, "Describe your avatar" replaces the avatar builder [LOCKED; scope widened by the operator's written §12.5 decision of 31 Oct (A1-34)]. Build in the priority order of §8 so that wherever time runs out, what exists is submittable.

Ground rules (non-negotiable):
1. **Never invent facts.** No phone numbers, no organisation names, no legal citations, no statistics unless copied from a `/docs` file or explicitly given by the operator. If a needed fact is missing → placeholder `⟦NEEDS-SOURCE: what⟧` + list it in the loop report.
2. **Lead with limitations.** Every milestone report starts with what is stubbed, faked, unverified, or weaker than it looks.
3. **Real vs demo is always labelled.** Demo data renders behind a visible "demo data" banner. Never present a stub as working.
4. **When a rule here conflicts with any generic guidance** (installed plugin rules, framework defaults, your own habits): this file and `/docs` win. If the conflict is inside this file or between docs, STOP and ask.
5. **Stop points (§12) are hard stops.** Do not proceed past one on any reasoning.
6. Synthetic data only. No real person's content, number, or identity anywhere in dev, tests, or the demo.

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

## 2. Non-negotiables [LOCKED unless tagged otherwise]

Product and safety:
- **Human-gated crisis path.** No AI, no ML model, no classifier anywhere on the crisis path. Screening is a clinician-built keyword/idiom **lexicon that pre-sorts only** — it never blocks a post, never makes the safety decision, and sits above a human review queue plus an always-visible human report control [DOC: MDR "what we chose instead"]. The lexicon ships as a versioned config file marked `⟦CLINICIAN-UNSIGNED⟧` [OPEN-OPERATOR].
- **Two-axis triage** [DOC: MDR + Journey NODE A7]: Axis A = clinical severity (clinician-owned ladder; every numeric threshold is a clinician sign-off item — ship thresholds as config marked unsigned), Axis B = reachability (ops-owned). **Reachability never lowers the severity tier.** Tier 1 (imminent): immediately surface SA crisis lines with click-to-call AND broadcast a top-priority ticket to all on-call experts, first-to-claim, timeout fallback to backup [DOC: Build Plan 1.4].
- **The help path needs no account, no data, no server** [DOC: Data-Lifecycle type 6]: crisis numbers cached on-device; help button reachable in ≤3 taps from anywhere; the offline crisis card is **≤50 KB, works with JavaScript disabled, cache-first** [DOC: Build Plan 1.1–1.2]. Never cut: 1.1, 1.2, 1.4, directory core [DOC: Build Plan].
- **Crisis numbers**: use ONLY the values already rendered in the mock-up/design system — extracted verbatim to `docs/extracted/crisis-lines.json` (6 lines as the mock-up labels them: SADAG ×2 + SADAG WhatsApp, LifeLine, Police, Ambulance — **but the second "SADAG" label is wrong**: that line is the Cipla Mental Health Helpline (named here by label only; its digits live only in `crisis-lines.json`, operator 31 Oct, A1-32), corrected with provenance via `docs/extracted/overrides/crisis-lines.override.json`, which may change labels and never numbers; plus the operator-approved GBV row); import from there, never retype. The "verified 4 Sep 2026 vs SADAG per Screen Design System v3" claim rests on a missing document (§1a) — treat all six as **unverified** until checked per §12.4 (31 Oct: a person dials the five helplines; police and ambulance are checked against their official published source, with the source and date recorded beside each). You never type a helpline number from memory.
- Consent (NODE A4) gates data use, **never help**. "Not now — just show me the help numbers" must always work.
- WhatsApp channel: discovery/onboarding only; generic install link; **no join key ever** between a phone number and a PWA identity; the bot is deliberately dumb — static crisis footer on every outbound message, never engages with distress [DOC: Build Plan]. (Channel work is last and cuttable; the non-linkage rule is not.)
- Pseudonymous identity; no real-name or social login [DOC: MDR]. Media = first-party stickers + curated emoji + named reactions (Respect, Solidarity) only; no photos/video/GIF libraries. Stickers are for members and moderators only — experts never send stickers. Rooms and rally comments take free text; DMs are earned (dmUnlocked toggle); user↔user DMs ship with their safety design or not at all [DOC: MDR].
- Support-room membership can imply health status → never in analytics unless de-identified, never used to profile [DOC: MDR].
- Clinic / assisted-admission is roadmap only. Never present it as a current capability.

Visual [LOCKED]:
- **The app matches the website (operator, 6 Nov 2026, written §12.5 decision; supersedes "white + brown only", "no shadows, no blur, no gradients" and "system font stack" for the app):** a dark warm theme by default with a light option — **changed 11 Nov 2026 (operator, written §12.5 decision in OPERATOR_DECISIONS, "11 Nov — The website look, rolled out"): LIGHT by default, with a clear, ready dark mode; cards use the buttons' 3px corners; the handwritten face and photographs in Best experience only**; the website's typefaces (Cormorant Garamond, DM Sans, Montserrat — each file's own licence read and recorded before it is added); gradients and shadows allowed; blur sparingly or not at all (it costs cheap phones); photography in **Best experience** mode only (Offline-ready and Battery saver keep plain tones); mobile-first, with the website's mobile view as the reference. The avatar and mood-colour exceptions stay (mood always shows a word or face too). **Help and crisis screens stay plain** (/help, A7, A8, the crisis card and the heavy-day card): the phone's own fonts, high contrast, numbers first, no photos; the help card stays under 50 KB and works with no data and no JavaScript. The 7 Nov "Details that leave no doubt" rules apply to every screen (send ticks, honest success/error/waiting states, one outline icon set, action-named buttons, Clear filters, never-cut-off items). Earlier wording, kept for history: "White + brown only (avatar system excepted), **one** brown scheme per Screen Design System v3; flat tonal depth — no shadows, no blur, no gradients; system font stack". The mock-up's copy voice (kasi English — majita, mfethu, grootman) everywhere except crisis and expert surfaces, which stay plain. Reference tokens from one generated tokens module — never retype hex values into components. Interim token authority (until `MCSA_Visual_System_v1.md` arrives, §1a): `docs/extracted/tokens.json`, extracted from the mock-up itself; the `token-diff` audit script checks component colours ⊆ tokens module ⊆ that file, and re-targets the design doc the day it lands. **Operator decision 23 Sep 2026 (§12.5 stop lifted in writing):** MUTED, LINE and ACCENT are darkened for WCAG AA 4.5:1 contrast — the record, values, method and ratios live in `docs/extracted/overrides/tokens.override.json`; `tools/palette.mjs` is the one loader every generator and the `token-diff` audit read through; the mock-up file itself is untouched.
- The design authority is the operator's decisions file (6 and 7 Nov sections), then the website, then the visual system and mock-up; generic "design quality" rules never override them or the plain help screens.

Architecture [DOC: Data-Lifecycle + Build Plan]:
- **Four stores + one**: (1) identified operational (the only place real identity lives), (2) clinical (mood, crisis, presenting issue — most protected), (3) de-identified analytics (de-identify at capture), (4) append-only **hash-chained** audit log (events, never health content), (+5) channel state for WhatsApp opt-in only, no foreign keys to 1–4. Database-role separation enforced at the DB level; a credential for one store must be unable to read another.
- Clinical store: field-level AES-256-GCM with separate key management, on top of at-rest encryption; decryption gated, rate-limited and logged (bulk decryption trips an alert; exception, operator 27 Dec 2026, written §12.5 decision: `tools/rekey-fields.mjs` alone passes the staff reading limit, always logged first and with an alert each time; a security lockdown still stops it); justification checkpoint ("why") logged on any clinical view, export, role change or decryption.
- Provenance columns (source, captured-at, derived-from, pipeline-version) on every record; documented cascade deletion (s24) via provenance behind an eligibility check.
- Deny-by-default RBAC; MFA on privileged/admin/on-call roles (exception, operator 31 Oct, written §12.5 decision H5: a staff recovery code alone opens the account; mitigations — single-use codes, an alert to the other admins, a logged reason — are build work); sessions rotate on sign-in and on any privilege change; server-side authorisation on every expert/moderator surface — UI hiding is never access control.

## 3. Gate 0 — first session, before any code [STOP POINT]

Produce, then STOP for operator approval:
1. **Stack recommendation** [CC-DECIDES → APPROVAL]. Constraints it must satisfy (do not name a stack in your reasoning until you've written the constraints): installable PWA + service worker; runs well on a 3-year-old Android in Chrome on prepaid data (app JS budget: state one, justified; the crisis card's 50 KB is separate and absolute); a backend able to enforce the store separation of §2 with SQL-level roles; hosting with a South African region (data residency for special personal information — s72 cross-border analysis is a lawyer item, so default to SA region); one language across front and back if it saves time; boring, documented, hireable. For each choice give: what it is, why, the strongest argument against it, and the fallback. Also: how the mock-up's screen definitions will be extracted.
2. **Screen reconciliation table** (counts corrected in v2 against the actual file): the mock-up's **37** `startScreen` keys + `checkin`/`sticker` overlays + `boardMode`/`dmUnlocked`/`rallyTiming` toggles, mapped to the side-panel index (**39 rows**; `Screens · 40` header) and the **40** labelled markup blocks — `A21 DM locked` is markup-only, the `dmUnlocked=false` variant of A19 — mapped to Journey NODEs. Ground truth: `docs/extracted/screen-index.json`. Flag any mismatch instead of resolving it silently.
3. **Screen × data × store matrix**: for every screen — data captured, store it lands in, POPIA hook, who can read it — derived from Data-Lifecycle types 1–10, not invented. Where the doc is silent, mark `⟦NEEDS-SOURCE⟧`.
4. **Sign-in + recovery design** [CC-DECIDES → APPROVAL]: pseudonymous, no phone/email linkage requirement, recovery that doesn't destroy anonymity (e.g. recovery code shown once), rate-limited, sessions in httpOnly cookies. The mock-up has no sign-in screen — this is a real gap, design it explicitly.
5. **Device storage policy** [CC-DECIDES → APPROVAL]: exactly what may persist on the phone (crisis card + numbers: yes, unencrypted, that's the point; consent state and queued check-ins: encrypted queue; anything clinical beyond the queue: default no), and what logout/deletion wipes (all caches, service-worker storage included).
6. `AGE_POLICY` config — **operator decided 16 Sep 2026: `18_PLUS`** (minors' lawful basis stays an OPEN ethics/lawyer item; widening to `INCLUDE_16_17` needs counsel sign-off). Still shipped as config: the app refuses to start without a value; every consent and DM safeguard reads it.

## 4. Security baseline (front + back) — enforced by audit scripts, not intentions

- Secrets: env vars only, validated at startup, `.env` git-ignored, no secret ever in client code or in any `PUBLIC_`/client-exposed variable. Session tokens: httpOnly, Secure, SameSite cookies — never browser storage.
- Every input validated at the boundary with a schema; parameterised queries only; user text rendered as text always (any raw-HTML rendering path = build failure); URLs from user/directory data allowlisted to http/https/mailto/tel and external links get `rel="noopener noreferrer"`.
- CSRF protection on all state-changing routes; security headers (CSP without unsafe-inline scripts, HSTS, nosniff, frame-ancestors none, Referrer-Policy, Permissions-Policy denying camera/mic/geolocation); SRI on any third-party script (goal: zero third-party scripts).
- Rate limiting on auth and write endpoints, **fail-open on the crisis path**: no limiter, outage or error may ever stand between a man and the numbers — the client falls back to the cached card on any failure or timeout (every network call has an explicit timeout).
- Logging: structured, server-side; **no message bodies, no check-in values, no tokens, no cookies, no auth headers ever logged**, front or back. No third-party error/analytics service in this build. Errors surface in UI state.
- Uploads (expert credentials only): validate type/size/extension, store in the access-controlled credential area (Data-Lifecycle type 7), pending experts can reach no user content, verification is a logged human decision.
- Background jobs (broadcast, timeouts, syncs) treat their inputs as untrusted; destructive migrations need a rollback path.
- Dependencies: minimal, pinned, maintainer-checked before adding; one full `npm audit`-equivalent pass before submission. Never write your own crypto/auth — established libraries for password hashing (if passwords exist), field encryption, and the audit hash chain.
- Your own tool hygiene: never use a skip-permissions flag; local MCP servers only; no memory/proxy/hosted-browser MCPs; if any installed hook blocks work these rules allow, STOP and report it — never disable safety tooling yourself.

## 5. POPIA compliance in code (reasoned reading, not legal advice)

Implement, sourced from Data-Lifecycle:
- Consent screens exactly as mocked (A2/A2b): plain-language notice (s18), per-purpose opt-ins recorded as retrievable consent records with timestamp + wording version (s11; burden of proof is ours), **explicit specific consent before any health/special data** — check-ins, presenting issue, crisis features (s26/s27). Withdrawal (s11(2)(b)) recorded and propagates to stop the processing.
- Data-subject rights endpoints: access (s23), correction/deletion (s24) with provenance-based cascade + eligibility check; account deletion genuinely removes the identity link (s13 retention tie).
- De-identify at capture for analytics (s1/s6) — provable via provenance; posts deletable by author; crisis data never reused commercially (s15) and never leaves the clinical firewall.
- Retention durations for clinical/crisis/DM/recording data are **OPEN (clinician + lawyer)** — build retention as per-type config with a visible "retention policy pending sign-off" note in the privacy centre (S2). Do not invent durations.
- Surface in S2: Information Officer contact, right to complain to the Information Regulator, full notice link — copy from the mock-up's consent screen verbatim.
- Organisational items you cannot code (IO registration, s22 breach notification via eServices, PIA, operator agreements, pen-test): list them in the final report as required-before-launch, sourced to Data-Lifecycle.

## 6. Task-loop protocol — how every unit of work runs

Work only in **loops** small enough that a misexecution can break at most ~2 things. Every loop:
1. **SPEC** (≤5 lines): what, which screen/NODE/doc lines govern it, which store(s) it touches, done-check.
2. **RED**: write the test(s) first for Tier-1 surfaces (§7); for Tier-2, write the smoke test alongside.
3. **BUILD**: smallest change that passes. Structural changes travel alone in their own loop.
4. **SELF-AUDIT (mechanical, not "looks right")**: run the relevant `scripts/audit/*` checks + the loop's tests; re-derive one fact against its source doc (quote file+line in the loop log); grep your diff for forbidden patterns (secrets, console/log-of-content, dangerous HTML, hardcoded hex colours, digits that look like phone numbers).
5. **LEDGER**: append to `BUILD_LEDGER.md`: loop id, files, audits run + results, anything stubbed, open items. Commit (conventional message). A failed audit = the loop is not done; after two failed fix attempts, rewrite the unit fresh from its SPEC instead of patching a third time; if still failing, mark it STRUCTURAL in the ledger and move on.

**The ratchet (resilience addendum v1, RT1 — 23 Sep 2026):** no defect, incident or near-miss closes in the ledger without a named guard — a test, audit or detector that would have caught it, written as a `GUARD:` line naming the file. A defect with no possible automated guard is recorded as `GUARD: none possible — <reason>`, and that line is reviewed by the operator. `scripts/audit/ratchet.mjs` enforces it in every CI run.

Honesty rule for self-audits: they catch what they mechanically check — say so. "Precision to the smallest detail" is approached by making every checkable thing checked by script; it is never guaranteed. Anything only a human or professional can verify (clinical thresholds, legal readings, real-device feel) is listed, not claimed.

Build `scripts/audit/` early (M0) — each runnable standalone and in CI:
- `store-isolation` — with real DB roles: assert the clinical role cannot read operational and vice versa; analytics cannot read either; audit log is append-only (UPDATE/DELETE denied); FK-absence check on channel store.
- `crisis-path` — Playwright: from every screen, ≤3 taps to help; crisis card loads offline (network blocked) and with JS disabled; total card weight ≤50 KB; tel: links present.
- `secret-scan`, `log-scan` (no content-bearing logs), `no-raw-html`, `token-diff` (component colours ⊆ generated tokens ⊆ design doc), `bundle-budget`, `a11y` (axe on every screen; contrast recomputed, not eyeballed), `screen-parity` (every reconciled screen key has a route, a test, and a ledger entry), `consent-gate` (health-data endpoints reject requests lacking the specific consent flag), `popia-endpoints` (access/deletion round-trip on a synthetic user, deletion verified by direct DB read).

## 7. Testing tiers [LOCKED]

- **Tier 1 — test-first, must pass before the milestone closes**: crisis spine end-to-end (post → lexicon flag → A7 tiering → Tier-1 broadcast → claim → timeout fallback → audit entries hash-verified), consent capture/withdrawal/propagation, store isolation (against a real database, not mocks), audit chain tamper-detection (alter a row, chain breaks), auth/roles/session rotation, s23/s24 endpoints.
- **Tier 2 — smoke per screen**: main path renders, primary action works, axe passes, 320 px no-overflow, works at large font size.
- E2E: Playwright. Network mocking for failure-state tests (server 500/timeout → numbers still shown). Don't trust `navigator.onLine` for the crisis path — always render from cache on any doubt.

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

## 9. UX & inclusion floor

320 px up; touch targets ≥48 dp; meaning never by colour alone; visible focus states; reduced-motion respected; TalkBack pass on key flows is a listed human task; **five**-language switcher — English, isiZulu, isiXhosa, Setswana, Afrikaans (operator language addendum v1.3, 21 Sep; was "three as mocked") — with every non-English string marked `⟦UNREVIEWED⟧` until a native speaker signs it off; no translation is ever written, machine-translated or inferred by the build; a missing string shows English and the language is visibly marked incomplete [DOC: mock-up notes + `config/i18n.v0.json`]; loading/error/empty states explicit everywhere; data-cost respect (no polling loops, no autoplay, aggressive caching); crisis copy plain and personality-free.

## 10. Scalability (design for it, don't claim it)

Stateless API behind the store boundaries; broadcast via a queue/worker, not request-thread loops; pagination everywhere; indexes on hot paths; directory cacheable/read-mirrored; horizontal-scale-ready session design. State plainly in the report: **not load-tested** — architecture supports scale; numbers would be fabrication.

## 11. Tooling (conditional)

First, detect what's installed. If the ECC plugin is present (official surfaces only: `affaan-m/ECC` repo / `ecc-universal` npm): use `/plan` for Gate 0 only; `/checkpoint` + `/save-session`/`/resume-session` at milestone/session boundaries; `e2e-runner` for §7; `security-reviewer` before commits touching crisis/consent/audit/stores; `database-reviewer` only if the approved stack is Postgres-family. **Do not install or follow ECC's rules layer** (its mandatory-80%-TDD, clone-a-skeleton, always-parallel and design-quality rules conflict with [LOCKED] items — this file wins). Hooks: minimal/off profile; report, never bypass, a blocking hook. If ECC is absent: plain equivalents (a PLAN.md gate, git tags as checkpoints, the session-handoff file).
Session handoff file (`SESSION_STATE.md`, updated every session end): what works (with evidence), what failed and why, what's next, open questions for the operator, ledger position.

## 12. Hard stop points (wait for the operator)

1. End of Gate 0 (stack, screen matrix, sign-in design, device storage, AGE_POLICY).
2. Before any deployment or any paid/cloud resource creation.
3. Before installing any dependency outside the approved stack's core.
4. Crisis-number re-verification: present the numbers found in the mock-up/design doc; a person dials the five helplines, and police and ambulance are checked against their official published source (operator, 31 Oct); only then is each marked verified in the build, with its source and date.
5. Anything that would weaken a [LOCKED] item, however sensible it seems.
6. A22/A25 (bigbro/mentorship screens): propose design (mentor never handles crisis alone — NODE A14 escalates to A7), get approval.

## 13. Final deliverable & honesty report

Working deployment + repo + `BUILD_LEDGER.md` + a report: per milestone — REAL / STUBBED / FAKED-FOR-DEMO / NOT BUILT; every `⟦NEEDS-SOURCE⟧`, `⟦CLINICIAN-UNSIGNED⟧`, `⟦UNREVIEWED⟧` and [OPEN-OPERATOR] outstanding; the organisational POPIA list (§5); known weakest points, named specifically. No quality caveats hidden in optimism.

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
