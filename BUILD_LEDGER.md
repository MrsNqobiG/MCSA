# BUILD LEDGER — MCSA

Loop protocol per CLAUDE.md §6. Every loop: SPEC → (RED where Tier-1) → BUILD → SELF-AUDIT → LEDGER + commit.
Honesty rule: audits catch what they mechanically check, nothing more.

---

## L1 · Repo bootstrap — 16 Sep 2026

**SPEC:** git repo at `Projects\MCSA`; baseline commit of operator-supplied CLAUDE.md v1 + docs (pre-correction, diffable); supplementary sources copied from Downloads. Done-check: `git log` shows baseline + docs commits.
**FILES:** `.gitignore`, `docs/ManCaveSA-Loop3-Existing-Solutions.md`, `docs/design-canvas/**`, `docs/MCSA data_map.png`, `docs/MCSA Data collection & purpose_map.png`, `docs/ManCaveSA-Master-Risk-Mitigation-Plan.docx`.
**AUDITS:** none exist yet (M0 builds `scripts/audit/`). Manual check: excluded 132 MB `mancave.pdf` and takeout duplicates as specified.
**STUBBED/OPEN:** nothing.
**COMMITS:** `a58a92b`, `941b7ff`.

## L2 · Mockup extraction toolchain — 16 Sep 2026

**SPEC:** deterministic script extracting the design mockup's screens, tokens, crisis lines, lexicon, language tables and seed data (CLAUDE.md §1: "extract programmatically … do not retype"). Done-check: asserted invariants pass; two runs byte-identical.
**FILES:** `tools/extract-mockup.mjs`, `docs/extracted/**` (40 screen files + 7 json).
**AUDITS (mechanical):**
- 40 `data-screen-label` blocks extracted — assert hard-fails on any other count. ✅
- 6 crisis lines; hrefs cross-checked against an independent same-file reading (`tel:0800567567`, `tel:0800456789`, `wa.me/27768822775`, `tel:0861322322`, `tel:10111`, `tel:10177`). ✅ Numbers are extracted, never typed. Human re-dial still outstanding (§12.4).
- 12 token colours (7 palette + 5 mood), 9 lexicon phrases, 3×5 language strings. ✅
- Determinism: ran twice, `diff -r` clean. ✅
**STUBBED/OPEN:** `EXPERTS`/`TRACKS`/state seed data evaluated in a vm sandbox with stubs `R`, `A`, `M` — render-derived values (e.g. filtered lists) are intentionally not extracted; the screen HTML remains the authority for those. The lexicon ships `⟦CLINICIAN-UNSIGNED⟧`.
**COMMITS:** (this loop's commit)

## L3 · docx → markdown conversion — 16 Sep 2026

**SPEC:** CLAUDE.md v1 wrongly says the .docx are plain markdown; they are real OOXML. Convert all 7 to greppable md in `docs/converted/` (dependency-free zip reader + document.xml pass). Done-check: all convert; heading structures match the audit-time inventory.
**FILES:** `tools/convert-docs.mjs`, `docs/converted/*.md` (7 files).
**AUDITS (mechanical + spot-check):**
- 7/7 converted, 0 failures. ✅
- Data-Lifecycle: 10 numbered data types + "Cross-cutting security" — matches inventory. ✅
- Journey-Logic: Parts A/B/C present. Master-Decision-Record: 90 headings (step triads). Revenue-Strategy: 0 headings — expected, the source uses no Word heading styles. ✅
**STUBBED/OPEN:** bold/italic/numbering-depth dropped by design; source .docx stays authoritative. Image-only research PDFs are NOT converted — they have no text layer; vision/human reading only.
**COMMITS:** `bc1e3d4`

## L4 · CLAUDE.md v2 — factual corrections — 16 Sep 2026

**SPEC:** correct v1's verifiably false claims without touching any [LOCKED] decision. Done-check: diff reviewed against this amendment list; `git diff` shows no [LOCKED] line altered in substance.
**AMENDMENTS (each verified this session):**
1. §1 note: docx are real OOXML (were claimed "plain markdown"); PDFs are image-only real PDFs (were claimed "ZIP archives"). → read via `docs/converted/`.
2. §1 mock-up paragraph: actual size 5.17 MB (was "~3 MB"); extraction toolchain + `docs/extracted/` named as the mandated mechanical bridge.
3. New §1a missing-documents register: Build Plan / Visual System / Screen Design System / sticker research absent; operator supplying; interim stand-ins tagged; arriving docs win. Precedence items 4 & 6 annotated.
4. §2 crisis numbers: point at `docs/extracted/crisis-lines.json`; the "verified 4 Sep vs SADAG" claim rests on a missing doc → all six numbers treated unverified until §12.4 human re-dial.
5. §2 visual tokens: interim authority `docs/extracted/tokens.json`; `token-diff` re-targets the design doc when it lands.
6. §3 Gate-0 item 2: 36 → **37 startScreen keys / 39 index rows / 40 markup blocks** (A21 markup-only); ground truth `screen-index.json`.
7. §3 item 6: AGE_POLICY = `18_PLUS` recorded (operator, 16 Sep); still config-gated.
8. Appendix: blind spot 1 updated; #14 (missing docs) and #15 (unread image-only PDFs) added.
**AUDITS:** mechanical grep of the diff — every [LOCKED] tag position unchanged; no new digits typed anywhere (crisis numbers referenced by file path only... exception: none).
**STUBBED/OPEN:** §1a stand-ins re-derive when the operator's docs arrive.
**COMMITS:** `97d2c1a`

## L5 · Gate 0 package — 16 Sep 2026

**SPEC:** the six §3 deliverables in `docs/gate0/`, every factual row cited to `docs/converted/*` or `docs/extracted/*`, silence marked ⟦NEEDS-SOURCE⟧. Done-check: package complete, limitations lead, STOP presented to operator.
**FILES:** `docs/gate0/00-README.md` … `06-age-policy.md`.
**AUDITS (manual — the mechanical audit scripts are themselves an M0 deliverable):**
- Reconciliation counts match `extraction-report.json` (37/39/40). ✅
- Matrix rows cite [DL t·N] sections that exist in `docs/converted/MCSA_Data-Lifecycle.md`; ⟦NEEDS-SOURCE⟧ count = 7, reported not hidden. ✅
- No helpline digit typed anywhere in gate0 files — numbers referenced by path only. ✅ (grep for digit runs: none matching phone patterns)
- Stack constraints written before the stack named (§3.1 ordering). ✅
**STUBBED/OPEN:** AGE_POLICY decided (18_PLUS); crisis numbers still unverified (§12.4); lexicon/thresholds ⟦CLINICIAN-UNSIGNED⟧; 7 matrix cells + rally/map/search/saved/grootman/channel rules awaiting sources; webinars (NODE A13) unmocked and out of prototype scope pending Build Plan.
**HARD STOP §12.1:** presented to operator. No application code until approval.
**COMMITS:** `992e3b6`

## L6 · Gate 0 passed; recovery design revised — 16 Sep 2026

**SPEC:** operator approved 01 (stack) and 05 (storage incl. keep-card deviation); rejected 04's unrecoverable-account cliff. Revise 04.
**FILES:** `docs/gate0/04-signin-recovery-design.md` (five one-time codes + optional off-by-default recovery email), `00-README.md` gate-passed note.
**COMMITS:** (gate commit)

## L7 · M0 scaffold — 16 Sep 2026

**SPEC:** SvelteKit + TS app per approved stack; five-store migrations with real DB roles; generated tokens module; audit scripts; CI; env gate (AGE_POLICY refuse-to-start). Done-check: audits green on the empty app.
**FILES:** `package.json` (deps pinned exact, 0 vulnerabilities), `svelte.config.js` (CSP: script-src 'self', frame-ancestors none), `vite.config.ts`, `src/app.html`, `src/app.css`, `src/hooks.server.ts` (security headers; lazy env gate; Tier-1 sweeper), `src/lib/server/{env,db,crypto,audit,log}.ts`, `tools/{gen-tokens,gen-crisis-card,migrate,provision-db,seed-demo}.mjs`, `db/migrations/0001–0005`, `scripts/audit/{secret-scan,token-diff,no-raw-html,log-scan,bundle-budget,store-isolation,run-all}.mjs`, `.github/workflows/ci.yml`, `.env.example`.
**AUDITS:** secret-scan ✅ · token-diff ✅ · no-raw-html ✅ · log-scan ✅ · bundle-budget ✅ (client JS 34.9 KB gz of 300 budget) · **store-isolation SKIP — no PostgreSQL on this machine; M0 DoD is NOT met until it runs green** (CI job provides a green path once pushed).
**STUBBED/OPEN:** manifest has no icons (installability incomplete); sessions/auth are M1-minimal (full sign-up/recovery UI = M2); per-store login users need `npm run provision:db` against a real DB.
**COMMITS:** (this loop's commit)

## L8 · M1 crisis spine — 16 Sep 2026 (PARTIAL — blocked by machine, not by code)

**SPEC:** offline card, help button everywhere, A7 triage capture with lexicon pre-sort, Tier-1 broadcast/claim/fallback, expert claim view, hash-chained audit writes; Tier-1 tests + crisis-path e2e.
**BUILT:**
- Crisis card: `tools/gen-crisis-card.mjs` → `static/help/index.html` — **4,911 bytes** (budget 51,200), ZERO `<script>`, numbers+copy generated from `docs/extracted/` (never typed), freshness rings, 3-language headline. Served at `/help`.
- Help button: layout-level plain `<a>` on every screen (incl. error pages), ≥48dp, SSR — works with JS disabled. `/crisis` (A7, verbatim copy) → `/help`. 2 taps from anywhere; 3rd tap dials.
- Service worker: precaches `/help` at install (install fails loudly if the card won't cache); cache-first card; explicit fetch timeouts; `navigator.onLine` never consulted.
- Triage: `src/lib/server/triage.ts` — lexicon pre-sort (config `⟦CLINICIAN-UNSIGNED⟧`), tier assignment from `config/triage.v0.json` (all values unsigned placeholders), ticket creation with app-side AES-256-GCM field encryption, Tier-1 broadcast events, atomic first-to-claim, timeout→fallback sweep (server-side interval, no client polling).
- Expert claim view `/expert` (E4 slice): server-side role check, metadata-only list, claim action, view action behind a REQUIRED justification ("why") that is audit-logged (NODE C1).
- API `/api/crisis/tickets`: zod-validated, NO rate limiter by design (fail-open), every failure answers with `helpUrl: '/help'`.
- Tests written: `tests/tier1/crisis-spine.test.ts` (spine end-to-end + tamper-detection incl. trigger-bypass tampering), `tests/e2e/crisis-path.spec.ts` (≤3 taps from every screen, ≤50 KB, JS-off, 320px, offline leg that refuses to pass vacuously in dev).
**NOT VERIFIED — machine constraint, reported honestly:** the host has 0.3 GB free RAM / commit charge 29.8 of 30.6 GB. `vite build` (Rolldown), `vitest`, and `playwright install` all die on memory allocation. The client bundle from the one build that got furthest passes bundle-budget; the full build, all tests, and the SW offline leg have NOT run. No PostgreSQL/Docker exists on the machine, so the DB-backed Tier-1 tests and store-isolation cannot run locally at all. **M1 is not closable until these run** — CI (`.github/workflows/ci.yml`) runs every one of them against a real Postgres 16 service.
**STUBBED:** demo roster via `tools/seed-demo.mjs` (Appendix #11); sign-in rate limit is per-process (real limiter = M2); reachability Axis B captured but not yet fed by anything.
**COMMITS:** (this loop's commit)

## L9 · Pre-push review, first verified build, offline proof — 21 Sep 2026
**GUARD (backfilled 23 Sep 2026, RT2):** `tests/e2e/crisis-path.spec.ts` — card ≤50 KB, zero scripts, JS-off, offline from the service-worker cache, on every CI run.

**SPEC:** review the never-executed M0/M1 code for first-run failures before CI; get one real build; prove the crisis path in a browser. Done-check: production build serves the path; card survives a dead server.
**FIXES (each a defect that would have failed on first run):**
1. Audit chain used `pgcrypto`'s `digest()` from schema `public` — but store roles have no access to `public` (deny-by-default) and run with an empty `search_path`, so every audit INSERT would have failed. Replaced with PostgreSQL's built-in `sha256()`; pgcrypto dropped entirely.
2. `/help` was a static directory index (`static/help/index.html`); SvelteKit's dev server refuses directory paths (verified in kit source), so the card would 404 in dev. Now served by `src/routes/help/+server.ts` from a build-time string (no DB/session/env); a pure-static copy stays at `/help-card.html`.
3. vitest `include` did not cover `tests/tier1/` — the Tier-1 suite would never have run. Fixed; `passWithNoTests: false`.
4. Links into the card now carry `data-sveltekit-reload` (the card is an endpoint, not a page).
5. Playwright uses `npm run preview` under CI so the service-worker/offline leg genuinely runs there.
**VERIFIED (real, this machine, production build via adapter-node):**
- `npm run build` ✅ (first full success; RAM headroom had recovered).
- Browser walk at 375px: landing → "I need help now" → A7 → card = **2 taps**; card has **0 `<script>`**, all 6 links (5 `tel:` + wa.me) verbatim, no horizontal overflow, no console errors.
- Service worker registered; `/help` present in Cache Storage.
- **Server process killed → `/home` fetch fails ("Failed to fetch") → `/help` still renders with all tel: links from the SW cache.** The no-server requirement is demonstrated, not asserted.
- Audits: secret-scan / token-diff / no-raw-html / log-scan / bundle-budget PASS.
**STILL NOT VERIFIED:** store-isolation + Tier-1 spine tests (no local PostgreSQL) and the Playwright suite (not yet run) — CI on GitHub is the path; M0/M1 DoD remain open until it is green.
**NOTED, NOT ACTIONED:** `operator/OPERATOR_GBV_v1.md` (GBV scope addendum, dated 17 Sep) found in the repo; committed as supplied. It was not referenced in the operator's chat message, so no loop from it has been started — awaiting the operator's go-ahead in session.
**COMMITS:** (this loop's commit)

## L10 · CI green — M0 and M1 CLOSED — 21 Sep 2026

**SPEC:** get the DB-backed Tier-1 proof that this machine cannot produce. Done-check: every CI step green on a real PostgreSQL 16, read from the published logs (not assumed).
**HOW RESULTS ARE READ:** no `gh` CLI, and the operator's GitHub session lives in Opera (the agent's browser pane is separate and the agent never enters credentials). So `ci.yml` publishes per-step logs + `SUMMARY.txt` to a `ci-results` branch using the run's own `GITHUB_TOKEN`; the agent reads them with `git fetch`. `contents: write` exists only for that step.
**RESULT — run 35550394297, commit `13f43d4`: install / migrate / provision / build / audits / tier1 / e2e = ALL success.**
- `store-isolation` **PASS against real Postgres**: 5 stores, every cross-schema read denied, audit UPDATE/DELETE denied, channel FK-free. → **M0 DoD met.**
- Tier-1 vitest **6/6**: lexicon pre-sort never blocks; field encryption round-trips with no plaintext at rest; help/not_safe → Tier 1 → broadcast + timeout; first-to-claim atomic (exactly one of two concurrent claims wins); unclaimed Tier-1 → fallback; audit chain verifies, UPDATE refused, and tampering via an owner-level trigger bypass is DETECTED by `verify_chain()`.
- Playwright **9/9** against the production build: card ≤50 KB / zero scripts / six links; renders with JS disabled; ≤3 taps from `/`, `/home`, `/crisis`, `/signin`, `/expert` (incl. the 403 error page); 320px no overflow; **offline leg RAN (not skipped) and passed.** → **M1 DoD met.**
**HONEST LIMITS OF WHAT GREEN MEANS:** the lexicon, tiers and the 120 s timeout are `⟦CLINICIAN-UNSIGNED⟧` placeholders — the *mechanism* is proven, not its clinical correctness. The six numbers are still unverified (§12.4). On-call roster is demo-seeded. Broadcast is a DB state + expert dashboard, not yet a push/queue worker (§10). MFA on the expert role is not built (M3). CSRF relies on SvelteKit's origin check. Not load-tested.

## L11 · A0 landing fidelity — 21 Sep 2026

**SPEC:** bring A0 to the mock-up (`docs/extracted/screens/A0-landing.html`, cross-checked visually against the operator-supplied `MCSA Semi-fiinal screens.pdf`, whose JPEGs were pulled from the PDF streams — no poppler on this machine).
**BUILT:** shield mark + wordmark (SVG paths verbatim from extraction); sizes from the extracted inline styles (30/17/54/48 px); three-language switcher rendered **server-side via `?lang=`** — works with JS disabled, zero client JS, nothing stored (NODE A1); strings from generated `src/lib/generated/lang.ts` (isiXhosa/isiZulu `⟦UNREVIEWED⟧`); pills are 30 px visual inside a 48 px touch target (§9 floor). The layout's help button follows the page language.
**CORRECTED:** the mock-up's landing "I need help now" is `goHelp` — straight to the numbers (1 tap). The earlier build detoured via A7. Fixed.
**VERIFIED (browser, production build, 375 px):** isiZulu headline/CTA render; `need → /help`; pill targets 48/48/48; no overflow; audits PASS.
**DEFERRED — needs operator/asset decision:** the avatar wall. The ten avatar PNGs are ~46–54 KB each (~500 KB) — more than 10× the whole app's JS, unacceptable as a first paint on prepaid data. Needs ~96 px WebP/AVIF renditions (~3–5 KB each); no image tooling is in the approved dependency list (§12.3) and none exists on this machine.
**COMMITS:** (this loop's commit)

## L12 · The UI becomes the mock-up itself (converter) — 21 Sep 2026
**FINDING (backfilled 23 Sep 2026 for the ratchet, RT2):** seven mock-up screens (role, consent, avatar, pro3, expert, health, mod) had no route to the numbers at all.
**GUARD:** `tests/e2e/crisis-path.spec.ts` — from every one of the 37 screens, the numbers within 3 taps, on every CI run.

**OPERATOR DIRECTION (precedence 1):** "the mock-up is exactly the ui i want" — then "or ignore the rule" (permission to override the [LOCKED] no-mock-up-runtime rule if needed). Not needed: the converter delivers the exact UI without the runtime, so the [LOCKED] item stands un-weakened.
**SPEC:** transpile the mock-up's markup + carry its logic verbatim; zero retyping; none of the design tool ships. Done-check: all 40 labelled screens render server-side, deep-linkable, zero broken assets; safety audits re-pointed at the design's own controls.
**BUILT:** `tools/convert-mockup.mjs` (hard-fails outside the `name`/`name.field` binding grammar; 66 if-blocks, 82 each-blocks, 124 click handlers, 713 bindings; asset UUIDs resolved through the bundle's own ext_resources table) → GENERATED `src/lib/mockup/{Phone.svelte,logic.js}`; `src/lib/mockup-runtime/dclogic.js` (20-line shim: props/state/setState); `wire.js` (the ONLY place real-backend behaviour is layered on); `MockupApp.svelte` host with a `<noscript>` help link; `?screen=`/`?overlay=`/`?dm=locked` deep links validated against the mock-up's INDEX. Hand-built A0/A7/home removed (L11's landing superseded — the generated one includes the avatar wall). Avatar art (6.5 MB) served from `/avatars`, cached on demand, never precached.
**MEASURED:** all 40 screens + logic = **74.1 KB gz** client JS (budget 300) vs the mock-up's 5.17 MB. Landing downloads ~24 avatar PNGs (~1 MB) on first visit — heavier than ideal on prepaid data; resized art still wanted.
**VERIFIED:** browser (production build): landing identical to the operator's PDF capture incl. avatar wall; A0→A1 navigation works; all 37 keys + both overlays + A21 render via SSR with 0 broken images. CI: install/migrate/provision/build/audits/tier1 green.
**DELIBERATELY NOT WIRED:** the help path (A7→A8) creates no ticket/record — Data-Lifecycle t6: the help button "needs no data collection at all".
**FINDING — CI e2e RED, and it is a DESIGN gap, not a conversion bug (37 pass / 7 fail):** walking only the design's own controls, these mock-up screens have NO route to the numbers within 3 taps (no Help tab, no help control, no Back): **`role` (A1), `consent` (A2b), `avatar` (A3)** — the man's onboarding — and **`pro3` (E3), `expert` (E4), `health` (D1), `mod` (D2)** — staff consoles. This conflicts with [LOCKED] §2 ("help button reachable in ≤3 taps from anywhere"), NODE A8 ("render 'I need help now' on every screen") and NODE A4 ("the crisis help path is available EVEN IF every consent is declined"). Conflict between the operator's "exact UI" and a [LOCKED] safety rule → **STOP, operator decides (§0.4 / §12.5)**. `main` is left honestly red until then.
**STUBBED:** every screen still runs the mock-up's demo state (FAKED-FOR-DEMO) — backend wiring proceeds flow by flow through `wire.js`.
**COMMITS:** `6e810a7`

## L13 · HELP badge on the seven route-less screens — CI green — 21 Sep 2026

**OPERATOR DECISION (resolves the L12 STOP):** "yes add the help badge to all seven".
**BUILT:** `wire.js` exposes `showHelpBadge` for `role, consent, avatar, pro3, expert, health, mod`; `MockupApp.svelte` renders the design's own tab-bar badge (20 px pill, tokens only) inside a 64×48 touch target, top-right in the empty status-bar zone, `data-action="goHelp"`. Generated mock-up files untouched. Hidden whenever an overlay is open or the screen has its own route.
**VERIFIED:** browser — consent: badge topmost at its centre, one tap → A8 with 5 tel links, badge gone on A8; geometric collision check on role/avatar/expert/mod = none. (Screenshots unavailable: app window was backgrounded.) **CI run on `311d0dc`: all 7 steps success; Playwright 44/44** — numbers within 3 taps from every one of the 37 mock-up screens + both native pages, card ≤50 KB / zero scripts / JS-off, app JS-off route, 320 px, offline leg ran.
**STATE OF THE UI:** the converted mock-up is the app. Every screen still runs the design's demo state (FAKED-FOR-DEMO) until wired through `wire.js`.
**COMMITS:** `311d0dc`

## L14 · M2 onboarding wired to the real backend — CI green — 21 Sep 2026

**SPEC:** A0→A1→A2→A2b→(handle)→(codes)→A3→home saves for real: account, the three A2 acknowledgements + four A2b switches as consent records, avatar recipe. Stores: operational (+ clinical for the gated check-in). Tier-1, tests FIRST (`tests/tier1/identity-consent.test.ts` written before `identity.ts`).
**BUILT:** migration 0006 (append-only `consent_records`, `consent_wordings`, `profiles`); `identity.ts` (argon2id; 5 one-time recovery codes, hashed, shown once, lookalike-free alphabet; AGE_POLICY 18+ attestation gate; recovery burns the code + revokes every session); `consent-wording.ts` — wording read from the mock-up's own A2/A2b screens at runtime and versioned by content hash (re-derived fact: `attest_18_plus` wording = logic.js popiaChecks[0] "I am 18 or older and I'm agreeing for myself."); `checkin.ts` — field-encrypted, gated LIVE on `special_info_feelings` (that is how withdrawal propagates); API signup/recover/consent/me/profile-avatar/checkin; origin check on every API write (CSRF); per-process rate limits on signup/recover (never on the crisis path). `wire.js` intercepts A2b→A3; the host renders the ONE step the mock-up lacks (handle + passphrase, then codes). Tapping HELP mid-way hides the panels — it never discards the codes.
**VERIFIED — CI run on `e9150c0`, all 7 steps success:** Tier-1 **13/13** (7 new: hashes-not-secrets, 7 consent records with verbatim wording, refuses without 18+/special consent, duplicate/weak/malformed rejected, session rotation + recovery revocation + burned code unusable, withdrawal = new row AND the health path refuses immediately, check-in encrypted and absent from the audit log, unknown mood/purpose rejected). Playwright **46/46** incl. the end-to-end join through the design's own controls (server then confirms `research:true, messages:false`, and withdrawal → check-in 403) and cross-origin write refused.
**STUBBED / OPEN:** host join + codes copy is new → ⟦COPY-UNREVIEWED⟧. Optional recovery e-mail (Gate 0.4 rev) NOT built. Expert/pro sign-up path (A2→E1) not wired (M3). S1/S2 privacy-centre toggles, s23/s24 endpoints, `consent-gate`/`popia-endpoints` audit scripts NOT built → **M2 is not closed.** Rate limiter is per-process (fine for one node; not horizontal). Check-in API exists but the mock-up's check-in overlay is not yet wired to it.
**FLAGGED, not resolved (mock-up copy vs constitution):** A2's "Your rights" text says "We keep data for 12 months after your last visit, then delete it" — CLAUDE.md §5 says retention durations are OPEN and must not be invented; and "Our hosting is in South Africa" is only true once deployed to an SA region (§12.2). The words are the operator's design, shown verbatim; nothing in the backend implements a 12-month deletion. Operator/lawyer decision.
**COMMITS:** `e9150c0`

## L15 · GBV addendum G0 — reconcile (read-only) → STOP for Q1–Q5 — 21 Sep 2026
**GUARD (backfilled 23 Sep 2026, RT2):** none possible — whether a crisis number is right can only be settled by a human dialling it (CLAUDE.md §12.4); the reconciliation is recorded in `docs/gbv/G0-reconcile.md` and the numbers stay marked unverified until then.

**SPEC:** `operator/OPERATOR_GBV_v1.md` loop G0; operator said go 21 Sep. No code.
**DONE:** `docs/gbv/G0-reconcile.md`. Mock-up re-decoded in full (template + all 5 non-image resources): 0 GBV matches — finding 1 confirmed. `/docs` table of every GBV / abuse / duty-to-warn line with what it governs. MDR line 355 cites a GBV number "VERIFIED, UX §6" — that spec is absent; conflict with CLAUDE.md §2 left for Q1.
**NEW FINDING:** two crisis-card numbers (SADAG Mental Health Line, LifeLine) appear in NO project document, and the docs name a different number for the same SADAG service. No number is asserted right or wrong — the §12.4 human re-dial is now a necessity, not a formality.
**NOT SEARCHED:** the seven image-only PDFs.
**STOP:** G1 waits for the operator's answers to Q1–Q5 (as the addendum requires).

## L16 · GBV addendum G1–G5 — CI green — 22 Sep 2026

**OPERATOR ANSWERS (22 Sep, recorded in `config/gbv.v0.json`):** Q1 yes · Q2 witness + own behaviour · Q3 human review + "legal-OPEN — escalate to operator" banner (the addendum's default; the operator labelled it "(a)" but quoted that option's text) · Q4 room name "Better Man Journey" · Q5 no. Sticker restriction and leaving the A2 retention/hosting wording as designed: read from the operator's closing "cool" as approved — flagged back to her for correction if wrong.
**Tier-1, tests FIRST:** `tests/tier1/gbv.test.ts` (9) written before `posts.ts`.
**G1 lexicon** `config/lexicon.v1.json`: `distress` (mock-up's 9 phrases, carried over by script) + `gbv_experiencing` / `gbv_witness` / `gbv_own_behaviour` — plain minimal English seeds, `⟦CLINICIAN-UNSIGNED⟧`; isiXhosa/isiZulu `⟦NEEDS-SOURCE⟧`, none written. One pre-sort function (`src/lib/lexicon.js`) shared by server, composer and seed script.
**G2 routing** `src/lib/server/posts.ts`: publish FIRST and unconditionally → only with the `crisis_features` consent, pre-sort → a GBV hit = ONE `clinical.review_items` row, `queue='distress'`, `automated_action='none'` (DB CHECK makes any other value impossible); own_behaviour sets `legal_open`. Nothing blocks, hides, or leaves the platform; no outbound call exists in the codebase. `/review`: distress queue only, offers NO enforcement action, opening it requires a logged "why", LEGAL-OPEN banner on own-behaviour items. Audit events carry no body, category or room (tested). A7 Tier-1 criteria are unchanged — no composer path reaches Tier 1 in `triage.v0.json`, so "follows the existing Tier-1 path" is currently vacuous; noted, not invented.
**G3 room:** added through the mock-up's own `ROOMS` list (converter now exports it) → appears in A10/A11/A18 + the composer picker with no new screen. `minors:false` in config + enforced in `/api/rooms/join`. Pinned-resources slot shows "Nothing pinned yet" — no resource/organisation invented. Stickers on that room's posts limited to I hear you / I'm with you / Respect / Stay standing / Thinking of you. Room description is a draft `⟦COPY-UNREVIEWED⟧`.
**G4 demo threads:** witness + own behaviour, 1 post + 3 replies each, synthetic, inside the hard limits, `⟦UNREVIEWED — needs GBV-sector + clinician review⟧`, reply style labelled operator JUDGMENT. `tools/seed-gbv-demo.mjs` seeds the witness opener as a demo post that trips the lexicon → distress queue (now exercised in CI).
**G5 card row:** number copied from MDR line 355 by regex, name/24h/free checked against the Loop3 research note — generator hard-fails if either source line disappears. Rendered verification-pending ("Not yet checked by phone", empty freshness ring) on the zero-JS card (5,610 B) and in-app A8. **Added to the §12.4 re-dial list — now 7 numbers.**
**Also:** DEMO DATA chip on every screen with seeded content (ground rule 3 — the converted mock-up had none). Routing-card sentences became converter copy seams; defaults captured from the mock-up (`copy-defaults.json`).
**VERIFIED:** CI `21c842d` all steps success — Tier-1 **22/22**, Playwright **51/51**. Browser (prod build): GBV wording → GBV card, no "Nobody was notified"; generic heavy words → the mock-up's card verbatim; ordinary talk → no card; room opens to its own thread, no Fatherhood fallback; screenshot taken.
**DECISIONS I MADE THAT THE OPERATOR SHOULD KNOW ABOUT:**
1. Pre-sorting is consent-gated (`crisis_features`). A man who declined it can post GBV wording and **no human-review item is created**. POPIA-cleaner; safety-weaker. Reversible in one line.
2. The generic distress phrases still create NO queue item, because the mock-up's card tells him "This stays on your phone. Nobody was notified." NODE A6 says distress should reach a human queue. **Mock-up copy vs Journey doc — operator must pick**: keep the promise (and the phrases stay on-device) or change the sentence (and I wire them to the queue).
3. The room's "Report any message with a long press" is the design's text; the long-press does nothing yet (reporting = M6). The addendum's "report control on every post" is therefore STUBBED.
**REAL / STUBBED / FAKED:** G1 REAL (unsigned words) · G2 REAL · G3 REAL room, STUBBED report control, FAKED-FOR-DEMO members · G4 FAKED-FOR-DEMO by design · G5 REAL (unverified number).
**NEW MARKERS:** `⟦CLINICIAN-UNSIGNED⟧` ×4 categories · `⟦NEEDS-SOURCE⟧` xh/zu terms ×4, pinned resources, MDR Step-8 exact line · `⟦COPY-UNREVIEWED⟧` room description, GBV card, reviewer banner · `⟦UNREVIEWED⟧` both demo threads. CLAUDE.md Appendix #16 added as the addendum requires.
**COMMITS:** `21c842d` + this loop's commit

## L17 · Check-in + privacy centre wired; s23/s24; "Nobody was notified" dropped — CI green — 22 Sep 2026
**FINDING (backfilled 23 Sep 2026 for the ratchet, RT2):** a security header (`Referrer-Policy: no-referrer`) made browsers send `Origin: null`, so every form sign-in — the expert sign-in included — was rejected by the CSRF check.
**GUARD:** `tests/e2e/onboarding.spec.ts` and `tests/e2e/recovery-feed.spec.ts` sign in through the real form on every CI run; `src/hooks.server.ts` pins `same-origin`.

**OPERATOR (22 Sep):** "drop the sentence and go ahead with the check-in" → then "wire the check-in and privacy centre". Resolves L16 decision 2.
**Tier-1, tests FIRST:** `tests/tier1/rights-checkin.test.ts` (6) written before `rights.ts`.
**DROPPED SENTENCE:** `config/copy-overrides.v0.json` sets `routeNote` to empty (original kept in `copy-defaults.json`); the converter's seam is now optional so the element disappears rather than leaving a gap. Consequence, as the operator chose: ordinary heavy words (`distress` category) now create a distress-queue item, as NODE A6 says. Re-derived: NODE A6 "ELSE IF content matches a DISTRESS pattern THEN surface to human queue AND offer help — NEVER block the post" (`docs/converted/MCSA-Journey-Logic.md` L101–103).
**A9 CHECK-IN:** `m.pickAndClose` saves the tap (field-encrypted, gated live on `special_info_feelings`); overlay closes exactly as designed whether or not the save succeeds; "Not today" saves nothing (NODE A10: no penalty, no nag); checked-in state restored on load (the server tells the app only WHETHER he checked in — the value is not read). `heavy` → content-free, never-Tier-1 ticket to the human queue via `triage.v0.json: checkinEscalates` `⟦CLINICIAN-UNSIGNED⟧`. The app does not navigate him to A7 after a heavy tap — the design doesn't, and whether it should is a clinician/operator call.
**S2 PRIVACY CENTRE:** every switch movement = a consent record (grant or withdrawal, s11(2)(b)); switches hydrate from the server. The design's "Download your data", "Delete your data" and S1 "Log out" are handler-less buttons in the mock-up → converter ACTION SEAMS attach named handlers (generated files still never hand-edited).
**s23 ACCESS** `/api/me/export`: one JSON file — account, profile, consent history WITH the wording, rooms, posts, check-ins + help requests decrypted for him, posts a reviewer was shown, and his access log (the design's S2 promise "every access … is logged and you can read that log"). Never hashes/sessions. The export is itself audit-logged with counts.
**s24 DELETION:** request → sessions revoked → 30-day grace → hourly eligibility-checked purge (NODE C3) → documented cascade (clinical by ref, then the account row → FK cascades) → verified by direct DB reads in Tier-1. Cancel inside the grace period by signing in. **"30 days" is the design's own S2 copy, implemented as written — `config/retention.v0.json` is `LEGAL-UNSIGNED`.** The one hold (open crisis ticket) is a placeholder so the mechanism exists; what should really hold is for the lawyer + clinician. Correction (s24's other half, e.g. changing a handle) is NOT built.
**DEVICE (Gate 0.5 as approved):** log-out clears local storage and keeps the crisis card cached (tested); deletion clears every cache and unregisters the service worker on that device.
**ALSO FIXED:**
1. **Real bug, found by the first test to use a form:** `Referrer-Policy: no-referrer` made browsers send `Origin: null` on form posts, so SvelteKit's CSRF check rejected EVERY sign-in ("Cross-site POST form submissions are forbidden") — the expert sign-in included. Now `same-origin` (still nothing to other sites).
2. `ticket.created` audit events no longer carry source/tier — a 'checkin' ticket in the audit log would let a reader infer a heavy mood ("events, never health content").
3. Sign-up limit 10 → 60 per hour per IP: carrier-grade NAT puts thousands of men behind one address. Malformed requests no longer count.
4. CI now publishes Playwright's page snapshot for any failing test (`e2e-context/` on `ci-results`).
**VERIFIED — CI `2246a73`, all 8 steps success: Tier-1 28/28, Playwright 56/56** incl. `consent-gate` (S2 grant + withdrawal persist; health endpoint 200 → 403 on withdrawal; 401 signed out) and `popia-endpoints` (download via the design's button → his data, no secrets; delete asks first, can be backed out of, signs him out; sign back in and cancel).
**M2 STATUS — NOT CLOSED:** there is no SCREEN for using a recovery code (API `/api/auth/recover` exists and is tested); optional recovery e-mail not built; expert sign-up path (A2→E1) not wired; s24 correction not built; `consent-gate`/`popia-endpoints` exist as test suites rather than standalone `scripts/audit/*` files.
**COMMITS:** `c9fd1f3`, `41a1b6a`, `2246a73`

## L18 · Recovery screen + real feed and rooms — CI green — 22 Sep 2026

**OPERATOR (22 Sep):** "go ahead with the recovery screen and the feed".
**Tier-1, tests FIRST:** `tests/tier1/recovery-feed.test.ts` (7) written before `feed.ts` / the recovery changes.
**RECOVERY** `/recover` (native — the mock-up has neither a sign-in nor a recovery screen; copy ⟦COPY-UNREVIEWED⟧): handle + any unused code + new passphrase → code burned, every session revoked, signed in with a fresh one, told how many codes remain, offered five new ones (old ones die; shown once). Plain forms, works with JS off. ONE failure message, so whether a handle exists is never revealed. Sloppy typing of a code (case, spaces) is accepted. `/signin` links to it. Fixed while here: `/api/auth/recover` would have returned the new session id in its JSON body — it now lives only in the httpOnly cookie.
**FEED (NODE A5)** `src/lib/server/feed.ts`: joined rooms first, then newest first — and nothing else; no engagement signal is collected, let alone used. Re-derived: "order deterministically: joined-rooms-first, then reverse-chronological … DENY engagement/dwell/behavioural signals as ranking inputs — forever" (`docs/converted/MCSA-Journey-Logic.md` L79–85). Never shown: enforcement-hidden, author-deleted, demo-seeded rows, and posts of a man who has asked to be deleted (gone from view at once, not after the grace period). Only the handle leaves the server — never an account id (tested).
**ROOMS:** a room shows its real posts after the design's own thread; the room's message box — drawn but handler-less in the mock-up — sends for real through a converter INPUT SEAM; signed out, it asks him to sign in instead of pretending to send. Bubble styles are borrowed by rendering the design's Fatherhood room once, so no colour or layout value is typed in `wire.js`.
**DECISIONS I MADE (operator should confirm):**
1. **The design has no join button**, so: opening a room = joining it; posting in a room = joining it.
2. **Sensitive-room wall:** "Better Man Journey" posts reach the HOME feed only of men who are in that room, and the room's real posts are readable only once he has opened it. Other rooms are open. (CLAUDE.md §2: support-room membership can imply health status.)
3. Other men get a stable STOCK avatar (layered avatar art does not exist — Appendix #7) and NO mood ring (mood visibility-to-others is OPEN — Appendix #3). His own posts show his own avatar/mood.
**VERIFIED — CI `1c0b35c`, all 8 steps success: Tier-1 35/35, Playwright 60/60.** New e2e: recovery end-to-end through the screen (wrong code → neutral message; real code → back in, 4 left; fresh set of 5; old passphrase dead, new one works); two separate browser contexts — what one man shares through the composer the other sees, with his handle, and it survives a reload; the Better Man Journey wall (not on an outsider's feed or in his `/api/feed`; readable after he opens the room, after the design's thread); signed-out send asks for sign-in. Local browser check of the production build: room box + recovery screen render, no console errors.
**STUBBED / NOT BUILT:** Respect / Solidarity / stickers on real posts are still the mock-up's LOCAL demo behaviour (nothing saved). Expert-content interleaving in the feed (NODE A5) not built — no expert content exists. Replies/threads on a post (the `parent_id` column exists) not wired. No UI to delete one's own post (it is covered by account deletion and the export only). Feed pagination exists in the API (`before`) but the screen loads the first 30. Rally, map, search, saved, notifications, DMs, experts, learn, moderator screens: still the design's demo state.
**M2 STATUS:** recovery screen done → remaining: optional recovery e-mail, expert sign-up path (A2→E1), s24 correction.
**COMMITS:** `1c0b35c`

## L19 · Reactions saved; explicit join/leave; submission pack — CI green — 22 Sep 2026

**OPERATOR (22 Sep):** "go ahead with reactions and the submission pack · 1. add leave and join buttons for rooms · 2. cool · 3. tryna get the svgs for the avatars done". So: L18 decision 1 (opening = joining) is REPLACED by explicit buttons; decision 2 (Better Man Journey wall) is CONFIRMED; decision 3 (stock avatars) stands until her SVG avatar art arrives.
**Tests FIRST:** `tests/tier1/reactions-membership.test.ts` (5).
**REACTIONS (NODE A9):** `operational.reactions` — the two named kinds only (DB CHECK rejects anything else), one per man per post, counted, take-back allowed, no downvote. Re-derived: "compute by fixed rule and count only (additive respect; no downvote; no public zero) … DENY variable-reward loops, ML-timed nudges, engagement optimisation" (`docs/converted/MCSA-Journey-Logic.md` L151–159). Never read by the feed's ORDER BY; never written to analytics. He cannot react to a post he cannot see (same wall as the feed). In his s23 export; removed with him. The design adds "+1 and his own face" itself when he has reacted, so the server count passed to it excludes him — no double count (e2e asserts "1", not "2", after a reload). "No public zero" is NOT honoured: the design renders "Solidarity 0" on its own seeded post and real posts follow the design.
**JOIN / LEAVE:** the design already draws "Leave this room" in A18 with no handler → action seam + label binding; it reads "Join this room" for a non-member (new copy, ⟦COPY-UNREVIEWED⟧). Host adds a JOIN pill on the room screen in the HELP-badge idiom (top-right status zone; the DEMO chip is top-left). Opening a room no longer joins it; posting in it still does. Leaving Better Man Journey puts its posts back behind the wall (tested). Signed out, JOIN asks him to sign in.
**SUBMISSION PACK (M7):** `docs/submission/HONESTY_REPORT.md` (§13: limitations first; per-milestone REAL/STUBBED/FAKED/NOT BUILT; evidence and what it cannot tell you; unconfirmed build decisions; every outstanding marker; the organisational POPIA list sourced to Data-Lifecycle; what deployment needs; weakest points named) and `DEMO_SCRIPT.md` (≈6 min, shows only what is REAL, with a "do not claim" list). Dependency audit: runtime deps 0 advisories; 3 × low via `cookie <0.7.0` inside SvelteKit — not exploitable here, the fix is a breaking downgrade → recorded, not applied.
**VERIFIED — CI `3c54099`, all 8 steps success: Tier-1 40/40, Playwright 63/63.**
**NOT DONE, stated in the report:** no deployment (§12.2 never lifted); M3 directory + experts not built (a never-cut item not reached); reporting not built; M5 all demo.
**COMMITS:** `3c54099` + this loop's commit

## L20 · Crisis-card label correction (operator CRISIS_LABEL v1, C1–C3) — 22 Sep 2026
**FINDING (backfilled 23 Sep 2026 for the ratchet, RT2):** the help card and the in-app help screen carried a wrong label ("SADAG Mental Health Line") on a crisis number.
**GUARD:** `scripts/audit/crisis-override.mjs` (an override may change a label, never a number — generation fails otherwise) and `tests/e2e/crisis-label.spec.ts` (both surfaces carry the corrected label).

**DEFECT (M1 correctness, safety):** the help card AND the in-app help screen labelled `0800 456 789` "SADAG Mental Health Line". The operator verified on 18 Sep against SADAG's own emergency-numbers page that this number is the **Cipla Mental Health Helpline**. Source of the error: the mock-up (the design source); the extraction reproduced it faithfully. The digits are not known to be wrong — the label was. A man told he is calling SADAG was calling someone else.
**WIDER THAN THE ADDENDUM SAID:** the addendum names the card. The same label was also on the in-app A8 screen (`src/lib/mockup/logic.js`, generated from the mock-up). Both are fixed from ONE override file.
**C1 (structural, alone):** `docs/extracted/overrides/crisis-lines.override.json` — corrections with match-by-href, field, value, source, verifiedOn, verifiedBy. `tools/gen-crisis-card.mjs` applies them after loading the extraction, prints each one, requires provenance, and **exits non-zero if an override touches `number` or `href`**. The mock-up and `docs/extracted/crisis-lines.json` are untouched (extraction assertions unchanged). New audit `scripts/audit/crisis-override.mjs` (first in `run-all`): feeds the generator a number-touching and an href-touching override → both refused, card unchanged; real file touches only name/what with provenance; corrected words present, old label absent.
**C2:** `name` → "Cipla Mental Health Helpline (via SADAG)"; `what` → "Talk. Mental health support." (the operator did not verify hours or cost). Same standard applied to the GBV row: "Violence at home. 24 hours. Free." → "Violence at home." — its hours/cost came from the research note, not from the operator's Department of Justice check of the number.
**IN-APP:** generator exports `labelOverrides`; `wire.js` applies it to the mock-up's own rows by href. Generated mock-up files not edited.
**AUDITS:** crisis-override PASS · card 5,617 B, 7 rows, zero `<script>` · secret-scan / token-diff / no-raw-html / log-scan / bundle-budget PASS. New e2e `tests/e2e/crisis-label.spec.ts` (card, in-app A8, static fallback copy).
**§12.4 RE-DIAL LIST — now reads:** all **seven** numbers still require a human re-dial. **10111 and 10177 have no primary-source verification on file at all.** `0800 456 789` (Cipla) and the GBV Command Centre line need **hours and cost confirmed by voice** when dialled. The GBV number was verified by the operator at the Department of Justice's page on 18 Sep (number only).
**STALE FACTS IN THE THREE 21-SEP ADDENDA, recorded rather than absorbed:** GBV Q1 was answered yes on 22 Sep, so the card has 7 rows / 5.6 KB, not 6 / 4,911 B; the card is `src/lib/generated/crisis-card.html` + `static/help-card.html`, not `static/help/index.html`; M0/M1 are closed and CI is green (L10), so the showcase precondition is met. Correction to my own plan: `operator/OPERATOR_SHOWCASE_v2.md` on disk already IS v2.3 — nothing needed saving.
**COMMITS:** (this loop's commit)

## L21 · Languages G1 (inventory) + G2 (five-locale mechanism, structural, alone) — 22 Sep 2026

**OPERATOR:** language addendum v1.3 — the switcher becomes English, isiZulu, isiXhosa, Setswana, Afrikaans (deliberately changes CLAUDE.md §9). Planning-session decision: crisis surfaces go to five languages now, on strings the OPERATOR supplies. **The build translated nothing.**
**G1** `tools/i18n-inventory.mjs` → `docs/i18n/G1-inventory.md` (reproducible). Measured 22 Sep: the design can switch exactly **5 strings** (`headline, tag, enter, need, help`; 2 are crisis strings); isiZulu 5 of 5 and isiXhosa 5 of 5 (all from the mock-up, all unreviewed); Setswana 0 of 5; Afrikaans 0 of 5. Everything else is English literal text for every language: **222** distinct strings across the mock-up's 40 screens + **59** in the native pages. Q3 answered by the design itself (pills are on the landing screen).
**G2** `config/i18n.v0.json` (five locales, operator's order); `tools/gen-i18n.mjs` → `src/lib/generated/i18n.{ts,data.json}` from exactly two sources — the mock-up's table and `config/i18n/supplied/<language>.json` (provenance required per string; validation fails loudly; README explains the format). Converter exports `LANG`; `wire.js` registers all five in the design's own table and rebuilds the pills in the design's own pill style (borrowed by rendering once, not typed). **No silent fallback:** a language missing any string shows English for it AND its pill reads "Setswana · EN" / "Afrikaans · EN".
**TWO LAYOUT SEAMS (converter):** pill rows may wrap (five pills cannot fit one line at 320 px); and **the landing may scroll** — found while checking: the landing is drawn for an 874 px phone and could not scroll, so on a 640 px-tall phone the language pills and the "no account needed" line were unreachable. That defect pre-dates this loop.
**VERIFIED (browser, production build, 320×640):** 5 pills in two rows, none clipped; isiZulu switches the copy; Setswana shows English and says so. New e2e `tests/e2e/languages.spec.ts` reads its expectations from the generated data, so it follows whatever is supplied.
**NOT DONE / FLAGGED:** the 281 English literals are not switchable — that needs a converter copy-seam per string and is out of G2's scope. S1's literal "Help page always shows all three" is now inaccurate design copy (it is five) — operator's words, left as-is, flagged.

## L22 · Languages G3 (card) + G4 (supplied-strings loader) + G5 (audit) — 22 Sep 2026

**G3:** the card's language line is built from the generated language data: every non-English language that HAS a `help` string, in the operator's order; a language without one is simply absent — never approximated. Runs after L20's label fix, as the addendum requires. Card 5,671 B, zero `<script>`.
**UNREVIEWED MARKER:** every crisis string (`need`, `help`) that is translated but not signed off by a native speaker is displayed with `*` — on the card AND in the app — and the card carries the footnote "Translations not yet checked by a native speaker." This newly applies to the existing isiZulu/isiXhosa strings, which had been shown unmarked since L9. The marker and footnote are new English copy ⟦COPY-UNREVIEWED⟧. Known weakness: in the app the asterisk is explained only on the card, not on the landing screen.
**G4:** loader + validation only; `config/i18n/supplied/` holds no strings yet. **Operator supplies** 10 strings for full switchable coverage (5 × Setswana, 5 × Afrikaans); the two crisis strings per language are the minimum useful set.
**G5** `scripts/audit/i18n-coverage.mjs` (in `run-all`): prints coverage as counts with denominators; fails on a translation without a source, on an unreviewed crisis string displayed without its marker (data + card), and on an incomplete language not flagged incomplete.
**AUDITS:** crisis-override · i18n-coverage · secret-scan · token-diff · no-raw-html · log-scan · bundle-budget PASS (client JS 86.8 KB gz of 300).
**COMMITS:** (this loop's commit)

## L23 · Block M1–M3 — metadata-only monitor, DB-enforced boundary, boundary audit — CI green — 22 Sep 2026
**FINDING (backfilled 23 Sep 2026 for the ratchet, RT2):** a monitor that could read clinical content would be a second copy of the most protected data; the boundary had to be enforced, not promised.
**GUARD:** `scripts/audit/monitor-boundary.mjs` (code cannot name a content column or the decrypt path) and `scripts/audit/store-isolation.mjs` (the monitor credential is denied content, identity and foreign writes, against the real roles).

**SPEC:** operator showcase addendum v2.3 Block M; M1 detector inventory approved with the plan. Touches a NEW `monitor` schema only; reads metadata of clinical/operational/audit/analytics through a sixth credential. Does not touch `triage.ts`, `/help`, `/crisis`, `/expert`, or the card generator.
**BUILT:** migration `0011_monitor.sql` (`mcsa_mon_role`, **column-level** grants — never `content_enc`, `mood_enc`, `body`, `raised_by`, audit `meta`; view `monitor.audit_events` exposes a HASH of the actor and of the justification; SECURITY DEFINER `monitor.audit_chain_broken_at()` returns only whether the chain is intact) · `config/monitor.v0.json` · `src/lib/server/monitor-core.js` (10 detectors: 5 net-health, 5 investigative) · `monitor.ts` · `metrics.ts` · `/api/telemetry/net` (content-free beacon) · service-worker beacons · `PG_URL_MONITOR` plumbing.
**NOT MACHINE LEARNING:** threshold rules + EWMA / Shewhart-style control charts. Said so in the report.
**M3 (never cut):** `scripts/audit/monitor-boundary.mjs` in `run-all` — fails if monitor code imports crypto/decrypt, names a content column, writes outside `monitor.*`, or emits a non-whitelisted alert key. `store-isolation` extended: monitor credential denied content, identity and foreign writes.
**DEVIATION, reported:** decryption volume is per actor-hash and overall, **not per role** as the addendum asked — the audit row carries no role, and adding it means editing `/expert`, which this block may not touch. `directory_decay` belongs to Block X's tool, not the server monitor.
**CORRECTION to my own plan:** the plan said `operator/OPERATOR_SHOWCASE_v2.md` on disk was older than v2.3. It is v2.3 (recorded L20).
**COMMIT:** 7291c7d.

## L24 · Block M4–M5 — fault injection + Tier-1 detector tests — CI green — 22 Sep 2026

**M4:** `tools/fault-inject.mjs`, seeded, synthetic clock, runs the server's own detector code on the monitor credential against a disposable `mcsa_fault` database (it refuses any database whose name lacks fault/disposable/test — it tampers with the audit log, permanent by design). CI publishes the report; copied verbatim to `docs/demo/monitoring-report.md` with run id.
**MEASURED (CI run 35669153174, commit 7291c7d, all traffic synthetic):** 6 of 6 injected faults detected (a count — n = 6 is far too few for a rate); net-health misses 0; false positives over 48 clean hourly windows: 0 for every detector except `claim_latency_drift` 1 of 48 (inside its stated budget of ≤ 1). Four investigative detectors have no injected scenario — their only evidence is their false-positive count. The beacon has never run on a real phone.
**M5:** `tests/tier1/monitor.test.ts` (control-chart maths; decryption burst → one alert carrying counts and no identifier; REGRESSION: a full detector run changes no ticket/event/roster row; credential refused content + writes). Audit-chain detector asserted inside `crisis-spine`'s single tamper test — two tampering files in parallel raced (found and fixed before push).
**CI:** Tier-1 44/44 · e2e 70/70 · audits all PASS incl. `store-isolation` against the real roles. Also fixed my own test bug from L22 (`languages.spec` looked for `help` on the landing screen; it lives on A8).
**RE-DERIVED FACT:** Tier-1 timeout 120 s — `config/triage.v0.json` `tier1TimeoutSeconds` (clinician-unsigned); the report's 150 s stalled-claim detection = 120 s + one 30 s tick.

## L25 · Block R — roster optimisation, simulation only, inert — 22 Sep 2026

**SPEC:** showcase v2.3 Block R; R1 model approved with the plan. Touches NO store. Done-check: deterministic run, report with bound + gap + binding constraints + where-worse, inertness test.
**BUILT:** `config/roster-sim.v0.json` (entirely synthetic, states its own provenance; outage windows are NOT a load-shedding schedule — none fabricated or fetched) · `tools/roster-sim.mjs` (no dependency, no DB, no network, no clock; seeded mulberry32; common random numbers across rosters) · `docs/demo/roster-optimisation.md` · `docs/demo/roster-proposed.json` (status "PROPOSED — not loaded") · `tests/tier1/roster-inert.test.ts`.
**SOLVER, labelled:** greedy marginal-gain + move local search = a HEURISTIC, no optimality guarantee. Lower bound from the relaxed problem (caps ignored) — stated as loose.
**MEASURED (synthetic; `node tools/roster-sim.mjs`, input sha256 in the report):** computed expected time-to-human 243.7 s naive → 221.0 s proposed; relaxed lower bound 130.6 s; gap 90.4 s. Simulated on 1,909 identical seeded arrivals: mean 263.9 s → 240.5 s; fell to backup 1,129 of 1,909 → 1,018 of 1,909.
**WHAT THE REPORT DOES NOT HIDE:** the worst case did not improve (420 s in both); the proposal leaves MORE slots bare than naive (47 vs 27 of 168) because it doubles up on busy hours; it is worse than naive in 61 of 168 slots; **it is worse for English-speaking men** (simulated mean 131.9 s → 148.4 s, n = 537); mandatory backup cannot be met (unfilled 50 of 168). Whether a quiet-hour man should wait longer so a busy-hour man waits less is an operator/clinician decision, listed — not an engineering one.
**DEVIATIONS from the plan, reported:** province cover is *reported, not enforced* (only 103 of 168 slots have two provinces available at all); "max concurrent load" is one session at a time, enforced in the simulation only — the objective ignores busy experts. The strict "only a same-language claim counts" assumption drives the high fallback counts and is unreviewed by a clinician.
**SELF-AUDIT:** run twice → byte-identical (sha256 compared); `roster-inert` 3 passed locally + 1 DB check that runs in CI; `grep` of `src/` for the output names → none.

## L26 · Block X0–X3 — deterministic extraction (gated), record schema, CSV verification loop — 22 Sep 2026

**SPEC:** showcase v2.3 Block X; X0 approved with the plan as DETERMINISTIC ONLY (no model, no service, no cost, no dependency). Touches: operational store (new table, empty). Done-check: the tool refuses to fetch without operator approval; the loop refuses an undialled number; unit tests on a synthetic page.
**STOP (§12.3 / addendum X0) — source list, still open:** `config/directory-sources.v0.json` holds 4 candidates, every URL copied from `docs/ManCaveSA-Loop3-Existing-Solutions.md` with its line cited (24, 37, 70, 51). `approved: false` → `tools/extract-directory.mjs` exits 3 and fetches nothing. Two candidates carry a caution (a third-party article; a department home page). **Crisis-tier organisations are deliberately absent** — never published from extraction, never confidence-routed.
**BUILT:** `db/migrations/0012_directory.sql` (all provenance columns; CHECKs: human-verified needs verified_by+at, a dialled number needs a verifier) · `src/lib/directory-schema.js` (zod; "confidence" documented as rule strength, not a probability) · `tools/extract-directory.mjs` (`parsePage` pure; tel:/wa.me links strong, bare SA-shaped numbers weaker, both = strongest; hours/cost/walk-in/languages/province by phrase rules; contradictory page → null; raw text beside every value; content-hash cache, git-ignored; changed hash reported as `directory_decay`; fetch failure → no record, never a guess; 15 s timeout, 2 MB cap) · `tools/directory-verify.mjs export|import` (CSV round-trip; machine columns immutable; `correct|corrected|wrong|dead` + initials + timestamp + optional seconds; a number can be `correct/corrected/dead` only with `dialled = y`; re-export keeps human work; import is the ONLY path to `published.json` and `src/lib/generated/directory.json`).
**TESTS:** `tests/unit/directory.test.ts` 7 — number shapes borrowed from `docs/extracted/crisis-lines.json` (none typed); script content ignored; nulls never guessed; nothing published before verification; undialled-correct refused; edited machine column refused; full verification publishes only dialled numbers.
**COMMIT:** b3a34d0.

## L27 · Block X4–X6 — routing (off, honestly), accuracy audit, `/directory` page — 22 Sep 2026

**X4:** `config/directory.v0.json` — `errorBudget` and `autoAcceptThreshold` both **null**; import refuses to auto-accept on an unrecorded decision. `docs/demo/extraction-routing.md` states: sample too small to choose a threshold, routing has saved nothing, nothing is claimed. **STOP (Q3, error budget) remains with the operator** — it only becomes decidable after the calibration dial.
**X5:** `scripts/audit/extraction-accuracy.mjs` (in `run-all`) → `docs/demo/extraction-accuracy.md`: per-field extracted/correct/wrong/missing; precision and coverage separately; **the "correct but dead anyway" column**; cost per verified record from recorded seconds only. Below n = 30 prints counts only and says so; at n = 0 says n = 0. FAILS on: a published number without a recorded human dial; auto-acceptance outside non-contact fields or without a budget; a published record never extracted.
**X6:** `src/routes/directory/` — public, no store access, serves the published file (cacheable 1 h; survives a DB outage); plain copy; province/language filters as GET; a callable `tel:`/`wa.me` link only on dialled records, "Number not yet dialled by us" otherwise; auto-accepted fields tagged "read by software, not yet checked by a person"; verified-on date; source link allowlisted http(s) + `rel="noopener noreferrer"`. Not linked from the mock-up screens (the design's directory screen stays demo — wiring it is a later loop). `tests/e2e/directory.spec.ts`: count of callable links == count of dialled numbers in the published file, pending-state count, 320 px no-overflow, axe clean, JS-off.
**MEASURED:** n = 0 everywhere. Records 0 of 4 sources (unapproved). Nothing fetched, nothing dialled.
**BROWSER CHECK (this machine, production build):** empty state renders; with two TEMPORARY synthetic records injected into the generated file (never committed): one dialled record shows one Call button, the undialled one shows the pending line, no overflow at 320 px. A stale-cache moment (my own `max-age=3600`) cost ten minutes — noted so the next session doesn't repeat it.
**AUDITS:** all PASS locally incl. `extraction-accuracy`; `store-isolation` SKIP locally (CI).
**CI (run 35671056067, commit c4bdd5a): all steps success — Tier-1 + unit green, e2e 72/72, audits incl. `store-isolation` with migration 0012.** First run (b3a34d0) failed one axe rule (`region`: the help link sat outside a landmark) — fixed by wrapping `HelpLink.svelte` in `<nav aria-label="Help now">`, which applies to every native page.
**HONESTY REPORT / DEMO SCRIPT:** §9 algorithms (with the verbatim boundary line), §10 language coverage, M3 row corrected to "mechanism real, empty"; demo segment 5b uses only measured figures.

## L28 · Block X — source list approved, first fetch — 22 Sep 2026

**OPERATOR (in session):** "approved. use all four sources. go ahead and fetch" → `config/directory-sources.v0.json` `approved: true`, recorded verbatim with the date.
**FETCH (`node tools/extract-directory.mjs`, this machine, 22 Sep):** 3 of 4 sources produced a record. `october-health` (https://www.octoberhealth.com/) **could not be fetched** — TLS handshake fails from this machine (`curl` exit 35, Node "fetch failed") → no record, nothing guessed, logged. Retry from another network is an operator task.
**WHAT CAME OUT (candidates, status `extracted`, nothing published):** 22 CSV rows for 3 records. `vimbo-health`: title only, every field null (the page carries no extractable text — likely rendered by script). `mens-foundation`: one voice number via `tel:` link + text (0.95); no other field. `ndoh`: 6 candidate numbers (a WhatsApp link + five bare numbers from a helpline list that mixes services — AIDS helpline, children's cancer, anti-corruption — under one "organisation"), provinces at 0.2 (a navigation menu listing eight), hours "24 hours" at 0.4 (from "24-Hour clinics", almost certainly not the department's hours). **This is the honest shape of deterministic extraction on real pages: high recall on numbers, near-zero on everything else, and no idea which number belongs to which service.** The raw snippet beside every row is what lets a human sort that in the CSV.
**FORMATTING FIX:** SA toll-free/sharecall prefixes (080x/086x) are now grouped 4-3-3 (`0800 012 322`, not `080 001 2322`) — grouping only, digits untouched; unit tests 7/7.
**NEXT (operator):** dial from `docs/extracted/directory/verify.csv`; then `import` + audit + build. Numbers reach `/directory` only through that path.

## L29 · screen-parity audit + contrast tokens (operator decision, §12.5 stop lifted) — 23 Sep 2026
**FINDING (backfilled 23 Sep 2026 for the ratchet, RT2):** axe found colour-contrast, landmark, name and focus defects on every screen; 16 contrast failures came from the palette itself.
**GUARD:** `tests/e2e/a11y.spec.ts` on all targets every CI run, with `config/a11y-known.v0.json` as the only allowed exceptions; `tests/unit/tokens.test.ts` recomputes the three overridden contrast ratios.

**SPEC:** the two §6 audits the honesty report listed as NOT BUILT, and the a11y sweep's first finding class. Touches no store.
**a11y SWEEP, FIRST RUN (CI run 35672…, commit 2e7fc1d — `tests/e2e/a11y.spec.ts`, axe at 320 px, 46 targets: 37 mock-up screens + checkin/sticker overlays + DM-locked + /help /signin /recover /expert /directory /error):** 46 of 46 fit 320 px with no horizontal overflow. Findings: `region` on every mock-up screen and every native page (no landmarks); `button-name` on 28 icon-only buttons (21× back chevron, search, notifications, 3 send buttons, mood swatches, one handler-free send on E5); `scrollable-region-focusable` on 8 screens; `landmark-one-main` on 5 native pages; `document-title` on the error page (reached via /expert and /review when signed out); **`color-contrast` on 16 nodes across 15 screens + the card — all from the design's own palette**: MUTED text on WASH 4.37:1 (the disabled-looking CTAs), LINE text on PAPER 4.06:1, ACCENT text on PAPER 3.08:1, white on ACCENT 3.73:1. `main` was red on this test alone until L30.
**screen-parity (`scripts/audit/screen-parity.mjs`, in `run-all`):** 40 of 40 reconciled screens have a route (39 via the converted INDEX + A21 as the `dm=locked` variant) and an e2e visit; 25 of 40 are named in the ledger — the other 15 are still the design's demo state. FAIL only on a missing route/visit. First attempt shipped broken (a node patch stripped regex backslashes; `pro1–3` ids also excluded by a `[a-zA-Z]` class) — caught locally before push, fixed with the Edit tool.
**CONTRAST — OPERATOR DECISION 23 Sep (in session, AskUserQuestion): "Let me darken the failing tokens."** This changes the [LOCKED] palette; the §12.5 stop is lifted in writing for these three tokens only. Values computed, not eyeballed — same hue and saturation, lightness lowered in 0.5 % steps until 4.5:1 on the lightest background used as small text:

| Token | From | To | Lightness | Governing pairs after |
|---|---|---|---|---|
| MUTED | `#6F5340` | `#6C513E` | 34.3 → 33.3 % | WASH 4.52 · PAPER 6.00 · white 7.28 |
| LINE | `#8A6A50` | `#80634A` | 42.7 → 39.7 % | PAPER 4.55 · white 5.52 |
| ACCENT | `#A67C52` | `#846241` | 48.6 → 38.6 % | PAPER 4.55 · white-on-it 5.52 |

TINT unchanged (never text). Mood colours: the design defines `low` = LINE and `okay` = TINT *by value*; a mood that IS an overridden token follows it (so the app's logic and the tokens module agree) — otherwise untouched; mood meaning stays OPEN (Appendix #3).
**MECHANISM:** `docs/extracted/overrides/tokens.override.json` (decision, why, method, per-token ratios before/after; `from` must equal the extracted value or generation fails — drift check) → `tools/palette.mjs` `loadPalette()` is the ONE loader for `gen-tokens`, `gen-crisis-card`, `convert-mockup` (**COLOUR SEAM**: 140 + 76 + 8 substitutions in markup, 1 + 2 + 1 in logic; a surviving superseded hex fails) and `token-diff` (allowed set = overridden palette; **new check**: no superseded hex in any generated file). The mock-up file is untouched. `tools/gen-crisis-card.mjs` touched here for the palette loader only — outside the showcase addendum's restriction, which scoped the showcase blocks.
**TESTS:** `tests/unit/tokens.test.ts` 4 — recomputed ratios ≥ 4.5; override `from` = extracted; every other token unchanged; moods follow; no superseded hex in `src/lib/mockup`. Unit 11/11.
**CLAUDE.md** §2 Visual bullet amended with the decision and pointer.
**COMMITS:** c9c8d46 (parity), fc2852e (tokens).

## L30 · a11y fixes — landmarks, names, scroll regions; one listed defect — CI 45 of 46 clean — 23 Sep 2026
**FINDING (backfilled 23 Sep 2026 for the ratchet, RT2):** 28 icon-only buttons had no accessible name; 33 scroll regions were unreachable by keyboard; no page had a main landmark.
**GUARD:** `tools/convert-mockup.mjs` ARIA seam (a text-less button with no label fails the build) and `tests/e2e/a11y.spec.ts`.

**SPEC:** everything the L29 sweep found except contrast (that was L29). Structural, alone. Touches the host shell, native pages, the card's structure, and the converter (two new seams) — never a generated file by hand.
**BUILT:** `MockupApp.svelte` phone wrapper → `<main>`; native pages (`signin`, `recover`, `expert`, `review`, error) wrapper → `<main>`; error page gets a `<title>`; `HelpLink.svelte` sits in `<nav aria-label="Help now">`; card `<body><main>…</main>` (5,686 B, zero JS). Converter **ARIA SEAM**: a `<button>` with no text gets `aria-label` from the design's own handler name (`back`→Back ×21, `goSearch`→Search, `goNotifs`→Notifications, `send*`→Send ×3, `m.pick`→`{m.label}` — the design's own mood word) or by screen + position for the handler-free ones (E5 session reply → Send); a text-less button with no mapping **fails the conversion and names itself**. 28 labelled. Labels are screen-reader-only English ⟦COPY-UNREVIEWED⟧ — the addendum's A2 (names from the i18n table) supersedes this after submission. Converter **SCROLL SEAM**: 33 `overflow:auto` regions get `tabindex="0"`.
**CI (run 35794305173, commit 7322761 — `tests/e2e/a11y.spec.ts`, axe at 320 px):** 46 of 46 fit 320 px; **45 of 46 clean**; 1 finding: `book` — `color-contrast` on 2 nodes, the demo booking's unavailable time slots (`logic.js:277`: hard-coded `#B7A08A` on PAPER, inert `pick:()=>null`, not marked disabled). Not a token, so outside the operator's darkening decision; A24 booking is not built. **Listed** in `config/a11y-known.v0.json` with that reason and the fix (mark unavailable slots disabled when A24 is wired). Audits + Tier-1 green on the same run.
**FIRST-RUN vs AFTER, per screen (counts of axe nodes):** first run (2e7fc1d) — every mock-up screen: `region` 1–16 nodes; `button-name` on 28 screens (1–5 each); `scrollable-region-focusable` on room/saved/notifs/lesson/session/health/sticker; `color-contrast` on popia, avatar, composer, rally, saved, roomSettings, book, lesson, settings, pro2, expert, session, health, mod, escalation, /help (16 nodes); native pages: `landmark-one-main` ×5, `document-title` ×2, `region` 1–17. After (7322761): `—` on 45 rows; `book color-contrast(2)`.
**HONESTY:** axe passing means the machine-checkable rules pass. Not tested: large font, TalkBack, a real phone. This entry is the "delta per screen" the accessibility addendum's A6 asks for, recorded before that addendum arrived.
**COMMIT:** 7322761 (+ 96c00b1 docs).

## L31 · Accessibility addendum v3.4 — A1 measured, H1 staff pages audited signed in, H2 label, E2 baseline BEFORE E1 — 23 Sep 2026
**FINDING (backfilled 23 Sep 2026 for the ratchet, RT2):** the Tier-1 claim view overflowed a 320 px screen when signed in, and its justification field had only a placeholder for a label; 27 of 40 screens had no help control reachable by keyboard.
**GUARD:** `tests/e2e/a11y.spec.ts` (staff pages audited signed in) and `tests/e2e/scan-steps.spec.ts` (help must be reachable by keyboard from every target).

**OPERATOR ADDENDUM v3.4** saved as received: `operator/OPERATOR_ACCESSIBILITY_v3.4.md`. Today's scope per the addendum: A1 + E1 + H1 + H2; operator answers in session: E1 on all 40 screens via a hidden-until-focused first link (visible badge moves first on its seven); E2 measured today, before and after E1, no target number.
**Corrections to the addendum's premises, recorded not absorbed:** axe already ran in e2e before it arrived (L29–L30: `tests/e2e/a11y.spec.ts`), so A1 built no second script — the L29 first-run table is A1's "before" count and L30 the delta. L13's "geometric collision check" was a manual browser look at four screens; no such test existed — E1 (L32) builds it. The `<noscript>` help link was already first in the DOM.
**H1:** the sweep and the scan-step test now sign up a synthetic `role: expert` (the pages check role only) and audit `/expert` (claim view), `/review` (asks why) and `/review?why=…` (queue) signed in, reported in their own table. **First result: `/expert` signed in overflowed 320 px** — never visible to the signed-out audit. Fixed: the labelled why-form takes its own line with `min-width: 0` (a text input's browser default width was the culprit). CI run 35795947483: staff pages 3 of 3 clean after the fix.
**H2:** `src/routes/expert/+page.svelte` — the claim-view justification field has a visible, persistent `<label for="why-{t.id}">` (unique per ticket), placeholder removed; the label text is the former placeholder, not new copy. Same pattern as `/review`.
**E2 BASELINE (CI run 35795947483, commit ba6405d — pre-E1 DOM; `tests/e2e/scan-steps.spec.ts`: Tab presses until a help control has focus, then Enter must show the numbers; cap 200):**
- Mock-up screens with a help control reachable on the screen itself: landing 3 · role 3 · popia 6 · consent 7 · avatar 28 · home **71** · crisis 1 · rooms 15 · profile 16 · dms 13 · settings 6 · pro3 3 · expert 7 · health 2 · mod 22 · checkin overlay 71.
- **No help control reachable without leaving the screen (27 of 40):** composer, room, rally, map, member, search, saved, roomSettings, dm, experts, expertProfile, book, bigbro, notifs, learn, lesson, privacy, pro1, pro2, session, escalation, sticker overlay, dm locked — plus `help` and `/help`, which the first run mis-scored: the numbers are already on screen there (0 steps; the rule is now in the spec). On those screens the ≤3-*tap* rule holds only through the design's Back button, which the scan-step measure does not follow: a switch user must tab to Back, activate, and start again.
- Native pages: /signin 1 · /recover 1 · /directory 1 · /expert (403) 1 · /review (403) 1. Staff pages signed in: /expert 1 · /review 1 · /review queue 1 (the `HelpLink` is their first element).
- The test asserts reachability; on the pre-E1 build it therefore FAILS by design — that failure is the baseline. It is expected to pass once E1 lands (L32).
**COMMITS:** ed91145, ba6405d.

## L32 · E1 — the help route is the first focusable element on every screen — 23 Sep 2026

**SPEC (addendum v3.4 E1, structural, alone):** first in the DOM on every screen, visual position unchanged, stacking explicit, the L13 collision check made real. Touches `src/lib/MockupApp.svelte` (host shell) and tests only — no generated file, no store.
**BUILT:** `<a class="help-first" href="/help">I need help now</a>` is the first child of `<main class="phone">` on all 40 screens — visually hidden until focused (1×1 px, `clip-path`, never `display:none`), then a full-width 48 px bar in the status-bar zone (INK on white text, tokens only). The visible HELP badge (seven screens) and the join pill move from last child to second — behaviour unchanged. **Stacking is now explicit** because DOM order no longer implies paint order: chip 1 < panels 2 < badge/pill 3 < focused link 4 (CSS comment records why). Operator answer, 23 Sep: this hidden-link approach for the 33 tab-bar screens, rather than showing the badge everywhere.
**COLLISION TEST (new, `tests/e2e/help-first.spec.ts` — what L13 described but never had):** on the seven badge screens at 320 and 402 px, the badge's box overlaps no other interactive control and `elementFromPoint` at its centre is the badge; also with the delete panel open on `privacy`. Plus: first Tab lands on `.help-first` on every target, it is invisible before focus and ≥44 px after, Enter reaches the numbers. Browser-verified locally on the dev server (consent: topmost, zero overlaps, 1×1 → 320×48; home; privacy + delete panel: badge z 3 above panel z 2) before pushing.
**SCAN STEPS AFTER (CI run 35796379573, commit 38a9962; same test as the L31 baseline):** **1 on all 40 mock-up screens** (help 0 — numbers already shown), **1 on every native page** (/help 0), **1 on all three staff pages signed in**. Before → after, the worst cases: home 71 → 1, avatar 28 → 1, mod 22 → 1, and the 27 screens with no reachable help control → 1. Reported as measured; no number was chosen in advance.
**LOCKED TAP RULE UNTOUCHED:** `crisis-path.spec.ts` keeps counting only controls a thumb can see — the hidden link is excluded from its candidates (`a[href="/help"]:not(.help-first)`). My first push of that exclusion broke the candidate array with a misplaced comment (12 tap tests threw `.for is not iterable` on the CI run above) — fixed in the same loop; the tap outcomes are unchanged from L13.
**HONESTY:** a keyboard/switch measure in headless Chromium. Android Switch Access and Voice Access are the OS's, not ours; nothing here is validated until a man who uses one tries it (addendum, "the honest limit").
**COMMITS:** 38a9962 (E1), c2f39a9 (fixes + docs). **FINAL CI (run 35796804930, commit c2f39a9): all steps success — Tier-1 + unit 59/59, e2e 77/77, audits incl. store-isolation.** `main` frozen here for the 23 Sep submission.

## L33 · M6 slice — the report control and the enforcement queue — CI green — 24 Sep 2026

**OPERATOR (23 Sep, in session):** the extra day goes to "M6 report control first, then resilience". Precedence-1 rules applied: accessibility addendum E4 (a visible button, never a long-press); the design text may stay.
**SPEC:** a man can report any post, room message, member profile or DM thread with a button; reports land in an ENFORCEMENT queue in the OPERATIONAL store; a moderator keeps or removes with a logged note; enforcement never touches a distress disclosure — by construction, not by promise. Touches: operational store (new table), converter (two seams), host shell, wire.js, one native page. `triage.ts`, the card, `/crisis`, `/help`, `/expert` untouched.
**BUILT:** `db/migrations/0013_reports.sql` (`operational.reports`; a decision must carry who/when/note — CHECK) · `src/lib/server/reports.ts` (imports the operational pool only; the only writer of `posts.hidden`) · `POST /api/reports` (session, 30/h, zod; the response says nothing about routing) · converter **INSERT SEAM**: a Report button after the Solidarity button on every feed post and under every room message, styled by borrowing the design's own A20 pill (48 px tall — ours, so §9's floor applies) · converter **scoped ACTION SEAM**: the design's handler-free Report buttons on A15 and A20 get handlers (`reportMember`, `reportDm`) · `wire.js`: real posts/messages report by id; the design's demo content explains itself ("This is demo content…", host copy ⟦COPY-UNREVIEWED⟧) · host panel: optional words (≤300), Send/Cancel, then the design's own sentence "Room moderators see reports, not rooms."; signed-out → sign-in · `/moderate` (moderator|admin, logged "why", Keep/Remove with a required note, labelled fields, `<main>`, HelpLink first) · `tools/seed-demo.mjs` honours `SEED_MOD_PASSPHRASE` (CI/demo only) so e2e signs in as `Mod_demo` through the real form.
**TESTS:** `tests/tier1/reports.test.ts` 4 — one operational row, ZERO clinical rows; audit entry carries ids only; a member cannot decide; a moderator's "removed" hides the post from feed and room; "kept" leaves it; demo targets flagged; unknown post → not_found · `tests/e2e/reports.spec.ts` 2 — a man reports a real post with a BUTTON and learns nothing about routing; Mod_demo removes it; `/review` never sees it; the feed no longer has it; every post/message carries a Report button and no gesture handler exists · a11y + scan-steps sweeps gain `/moderate` signed in.
**GUARD:** `scripts/audit/two-queues.mjs` (in `run-all`): enforcement code may not name the clinical side; the distress path may not hide a post or name reports; no gesture-only handler anywhere in `src/` (E4). Plus the Tier-1 test above.
**KNOWN LIMITS:** the design's own D1–D3 screens are still demo — the D2 mock queue is not wired to real reports; member/DM reports point at the design's demo people until profiles and DMs are wired; no appeal path; the design's own A15/A20 pills are 32–34 px (as drawn); one seeded moderator. Browser-verified on the dev server at 320 px (home: 4 Report buttons, 48 px, no gesture attributes, demo panel; room: 4; member/dm: sign-in prompt when signed out; panel fits, no overflow).
**CI (run 35799777473, commit ae31bc0):** all 9 steps success — Tier-1 + unit 63/63, e2e 79/79, audits incl. two-queues and store-isolation.

## L34 · Resilience addendum v1 — LF1 loud audit failures, LF2 inventory, RT1–RT3 ratchet, RS4, GD3 draft, LD1 decision — 24 Sep 2026

**ADDENDUM** saved as received: `operator/OPERATOR_RESILIENCE_v1.md`. Its order is LF → RT → LD → GD → RS → TM → HO → DV; today reached LF1, LF2, RT1–3, RS4, GD3 (draft), LD1 (decision only).
**LF1 (Tier-1, written first — `tests/tier1/audit-failopen.test.ts`):** with `INSERT` on `audit.log` revoked from the audit role, `raiseTicket(help, not_safe)` still creates and broadcasts a Tier-1 ticket; the loss is COUNTED (`src/lib/server/metrics.ts` `recordFailOpen`, numbers only — the snapshot contains no ticket id, no hint); the new net-health detector `audit_write_failures` (`src/lib/server/monitor-core.js`, threshold 1, `config/monitor.v0.json`) fires on the next tick through the metadata-only credential; a quiet window fires nothing. Both fail-open paths in `audit.ts` count. `monitor-boundary.mjs` whitelist gains the two count keys. `tools/fault-inject.mjs` gains the scenario with a SIMULATED counter (labelled so in its report; the Tier-1 test is the real path).
**GUARD:** `tests/tier1/audit-failopen.test.ts` + the `audit_write_failures` detector in `src/lib/server/monitor-core.js`.
**LF2 inventory (what is lost when each fail-open fires; does a detector notice):** `audit_write_failed` / `audit_store_unavailable` — an audit entry is lost; now counted + paged (LF1) · `sweep_failed` (`src/hooks.server.ts`) — timeouts do not fire that tick, so a stalled Tier-1 ticket does not fall back; counted; `tier1_unclaimed` already notices the stalled ticket itself · `deletion_sweep_failed` — an s24 purge is delayed; counted; no detector yet (investigative, next loop) · `monitor_tick_failed` — the monitor itself skipped a tick; counted, **but a dead monitor cannot report itself: GAP** — needs an external heartbeat (ops item; `/api/health` exposure next loop) · `ensure_rooms_failed` — rooms not (re)created at start; counted · service-worker `beacon()` and the telemetry insert — a content-free beacon is dropped; by design, no detector · page-load DB hiccup (`hooks.server.ts`) — the page renders anyway; by design · the ticket API's catches — the man gets `helpUrl` and a 4xx/5xx; the 5xx is counted by `ticket_api_errors`.
**RT1:** the rule is in CLAUDE.md §6. **RT2:** `scripts/audit/ratchet.mjs` in `run-all` — an entry with a bold DEFECT/FINDING label must carry a `GUARD:` line naming an existing file or "none possible — reason"; **backfilled** L9, L12, L15 (none possible: only a human dial settles a number), L17, L20, L23, L29, L30, L31. **RT3:** 34 entries; 9 record a defect/finding; 9 carry a guard (1 none-possible) — in the honesty report §9b as counts.
**RS4:** ECC `security-reviewer` — **not available** (not installed; the `security-guidance` plugin is unrelated). Nothing installed. No independent review has been performed; the session's self-review is not reported as one.
**GD3:** `docs/runbooks/game-day.md` — DRAFT for the operator (five rotating scenarios incl. the s22 tabletop). **LD1:** decision recorded (operator, 23 Sep): a zero-dependency in-repo load script (`worker_threads` + `fetch`); strongest argument against — coarser timing, shares the CI runner's 2 vCPUs with the server, so numbers are lower bounds labelled CI hardware; fallback autocannon with approval. Not built.
**CARRIED OVER (the addendum's order):** LF3, LD2–LD3, GD1–GD2, RS1–RS3, TM1, HO1, DV1.
**CI (run 35800705938, commit 1a3d0fd):** all 9 steps success — Tier-1 + unit 65/65 (incl. audit-failopen 2/2), e2e 79/79, ratchet 10 of 10 guarded, fault-inject detected the simulated audit-write scenario in 30 s. The first run (97e8b80) failed on my own assertion — it matched the counter key name "ticketEndpoint" against /ticket/; fixed to assert absence of the ticket id and hint.
