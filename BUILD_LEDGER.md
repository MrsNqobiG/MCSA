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

## L33 · M6 slice — the report control and the enforcement queue — CI green — 23 Sep 2026

**OPERATOR (23 Sep, in session):** the extra day goes to "M6 report control first, then resilience". Precedence-1 rules applied: accessibility addendum E4 (a visible button, never a long-press); the design text may stay.
**SPEC:** a man can report any post, room message, member profile or DM thread with a button; reports land in an ENFORCEMENT queue in the OPERATIONAL store; a moderator keeps or removes with a logged note; enforcement never touches a distress disclosure — by construction, not by promise. Touches: operational store (new table), converter (two seams), host shell, wire.js, one native page. `triage.ts`, the card, `/crisis`, `/help`, `/expert` untouched.
**BUILT:** `db/migrations/0013_reports.sql` (`operational.reports`; a decision must carry who/when/note — CHECK) · `src/lib/server/reports.ts` (imports the operational pool only; the only writer of `posts.hidden`) · `POST /api/reports` (session, 30/h, zod; the response says nothing about routing) · converter **INSERT SEAM**: a Report button after the Solidarity button on every feed post and under every room message, styled by borrowing the design's own A20 pill (48 px tall — ours, so §9's floor applies) · converter **scoped ACTION SEAM**: the design's handler-free Report buttons on A15 and A20 get handlers (`reportMember`, `reportDm`) · `wire.js`: real posts/messages report by id; the design's demo content explains itself ("This is demo content…", host copy ⟦COPY-UNREVIEWED⟧) · host panel: optional words (≤300), Send/Cancel, then the design's own sentence "Room moderators see reports, not rooms."; signed-out → sign-in · `/moderate` (moderator|admin, logged "why", Keep/Remove with a required note, labelled fields, `<main>`, HelpLink first) · `tools/seed-demo.mjs` honours `SEED_MOD_PASSPHRASE` (CI/demo only) so e2e signs in as `Mod_demo` through the real form.
**TESTS:** `tests/tier1/reports.test.ts` 4 — one operational row, ZERO clinical rows; audit entry carries ids only; a member cannot decide; a moderator's "removed" hides the post from feed and room; "kept" leaves it; demo targets flagged; unknown post → not_found · `tests/e2e/reports.spec.ts` 2 — a man reports a real post with a BUTTON and learns nothing about routing; Mod_demo removes it; `/review` never sees it; the feed no longer has it; every post/message carries a Report button and no gesture handler exists · a11y + scan-steps sweeps gain `/moderate` signed in.
**GUARD:** `scripts/audit/two-queues.mjs` (in `run-all`): enforcement code may not name the clinical side; the distress path may not hide a post or name reports; no gesture-only handler anywhere in `src/` (E4). Plus the Tier-1 test above.
**KNOWN LIMITS:** the design's own D1–D3 screens are still demo — the D2 mock queue is not wired to real reports; member/DM reports point at the design's demo people until profiles and DMs are wired; no appeal path; the design's own A15/A20 pills are 32–34 px (as drawn); one seeded moderator. Browser-verified on the dev server at 320 px (home: 4 Report buttons, 48 px, no gesture attributes, demo panel; room: 4; member/dm: sign-in prompt when signed out; panel fits, no overflow).
**CI (run 35799777473, commit ae31bc0):** all 9 steps success — Tier-1 + unit 63/63, e2e 79/79, audits incl. two-queues and store-isolation.

## L34 · Resilience addendum v1 — LF1 loud audit failures, LF2 inventory, RT1–RT3 ratchet, RS4, GD3 draft, LD1 decision — 23 Sep 2026

**ADDENDUM** saved as received: `operator/OPERATOR_RESILIENCE_v1.md`. Its order is LF → RT → LD → GD → RS → TM → HO → DV; today reached LF1, LF2, RT1–3, RS4, GD3 (draft), LD1 (decision only).
**LF1 (Tier-1, written first — `tests/tier1/audit-failopen.test.ts`):** with `INSERT` on `audit.log` revoked from the audit role, `raiseTicket(help, not_safe)` still creates and broadcasts a Tier-1 ticket; the loss is COUNTED (`src/lib/server/metrics.ts` `recordFailOpen`, numbers only — the snapshot contains no ticket id, no hint); the new net-health detector `audit_write_failures` (`src/lib/server/monitor-core.js`, threshold 1, `config/monitor.v0.json`) fires on the next tick through the metadata-only credential; a quiet window fires nothing. Both fail-open paths in `audit.ts` count. `monitor-boundary.mjs` whitelist gains the two count keys. `tools/fault-inject.mjs` gains the scenario with a SIMULATED counter (labelled so in its report; the Tier-1 test is the real path).
**GUARD:** `tests/tier1/audit-failopen.test.ts` + the `audit_write_failures` detector in `src/lib/server/monitor-core.js`.
**LF2 inventory (what is lost when each fail-open fires; does a detector notice):** `audit_write_failed` / `audit_store_unavailable` — an audit entry is lost; now counted + paged (LF1) · `sweep_failed` (`src/hooks.server.ts`) — timeouts do not fire that tick, so a stalled Tier-1 ticket does not fall back; counted; `tier1_unclaimed` already notices the stalled ticket itself · `deletion_sweep_failed` — an s24 purge is delayed; counted; no detector yet (investigative, next loop) · `monitor_tick_failed` — the monitor itself skipped a tick; counted, **but a dead monitor cannot report itself: GAP** — needs an external heartbeat (ops item; `/api/health` exposure next loop) · `ensure_rooms_failed` — rooms not (re)created at start; counted · service-worker `beacon()` and the telemetry insert — a content-free beacon is dropped; by design, no detector · page-load DB hiccup (`hooks.server.ts`) — the page renders anyway; by design · the ticket API's catches — the man gets `helpUrl` and a 4xx/5xx; the 5xx is counted by `ticket_api_errors`.
**RT1:** the rule is in CLAUDE.md §6. **RT2:** `scripts/audit/ratchet.mjs` in `run-all` — an entry with a bold DEFECT/FINDING label must carry a `GUARD:` line naming an existing file or "none possible — reason"; **backfilled** L9, L12, L15 (none possible: only a human dial settles a number), L17, L20, L23, L29, L30, L31. **RT3:** 34 entries; 9 record a defect/finding; 9 carry a guard (1 none-possible) — in the honesty report §9b as counts.
**RS4:** ECC `security-reviewer` — **not available** (not installed; the `security-guidance` plugin is unrelated). Nothing installed. No independent review has been performed; the session's self-review is not reported as one.
**GD3:** `docs/runbooks/game-day.md` — DRAFT for the operator (five rotating scenarios incl. the s22 tabletop). **LD1:** decision recorded (operator, 23 Sep): a zero-dependency in-repo load script (`worker_threads` + `fetch`); strongest argument against — coarser timing, shares the CI runner's 2 vCPUs with the server, so numbers are lower bounds labelled CI hardware; fallback autocannon with approval. Not built.
**CARRIED OVER (the addendum's order):** LF3, LD2–LD3, GD1–GD2, RS1–RS3, TM1, HO1, DV1.
**CI (run 35800705938, commit 1a3d0fd):** all 9 steps success — Tier-1 + unit 65/65 (incl. audit-failopen 2/2), e2e 79/79, ratchet 10 of 10 guarded, fault-inject detected the simulated audit-write scenario in 30 s. The first run (97e8b80) failed on my own assertion — it matched the counter key name "ticketEndpoint" against /ticket/; fixed to assert absence of the ticket id and hint.

## L35 · Resilience addendum v1.1 — AD1 durable audit-write buffer, AD4 absolute ceilings + the slow boil — CI green — 23 Sep 2026

**OPERATOR (v1.1, received 24 Sep):** pre-submission subset LF1 → AD1 → AD4, "never cut LF1 or AD1"; green in CI by the evening of 24 Sep or it does not ship. LF1 was L34. Block AD's boundary [LOCKED]: adapt only where reversible, bounded, logged and more conservative; never a threshold, phrase list, tier or timeout; never a decision about a person; never less help.
**AD1 (Tier-1, written first — `tests/tier1/audit-queue.test.ts`):** a failed audit insert now goes to a durable append-only JSONL queue on the server disk (`src/lib/server/audit-queue.ts`; path `AUDIT_QUEUE_PATH`, default `data/audit-queue.jsonl`, git-ignored; atomic rewrite on drain) instead of being dropped; `hooks.server.ts` replays it in order every 30 s once the store answers; the event's original time travels as `meta.originalAt` with `replayed: true` (the chain orders by insertion). The man's path never waits: enqueue is one synchronous append. Tests: store fails then recovers → every event present afterwards, in order, with its original time, the Tier-1 ticket's own trail included, `audit.verify_chain()` intact, lost = 0; the queue file holds only actor / event type / meta (ids, reasons) / time; a queue older than `maxAgeSeconds` (300, config) or any LOST event fires the new net-health detector `audit_queue_stalled` with counts only. **Measured under the injected failure (CI run 35802425609):** 7 events buffered across the three injected failures (a Tier-1 ticket's own trail + direct events), 7 replayed in order, 0 lost. `fault-inject` gains a simulated-gauge scenario (labelled simulated).
**GUARD:** `tests/tier1/audit-queue.test.ts` + the `audit_queue_stalled` detector in `src/lib/server/monitor-core.js`.
**AD4:** every adaptive detector gets a human-set absolute ceiling learning cannot move — `decrypt_volume` `hardCeiling` 30 / `hardCeilingPerActor` 20 per hour, `claim_latency_drift` `hardCeilingSeconds` 90, `ticket_api_errors` `hardCeilingRate` 0.25 (`config/monitor.v0.json`; initial values set by the build on 24 Sep, changeable only by a human — recorded in the config's note; alerts say `hardCeilingHit`). **The slow boil** (`tools/fault-inject.mjs`, Phase C): identical synthetic data over 36 hourly windows — one actor's decryptions 2 → 40/h, mean claim latency 30 → 180 s, error rate 2 % → 50 % — run with the ceilings and again without:

| Detector | With its ceiling | Without (chart only) |
|---|---|---|
| `decrypt_volume` | window 18 of 36 (20 decryptions/h by one actor) — by the ceiling | **not caught in 36 windows** |
| `claim_latency_drift` | window 15 of 36 (mean claim 90 s) — by the ceiling | **not caught in 36 windows** |
| `ticket_api_errors` | window 18 of 36 (error rate 25%) — by the ceiling | **not caught in 36 windows** |

A with-ceiling miss fails the CI step. Baselines are reset between the two runs; the second run's alerts are not counted as false positives.
**GUARD:** the slow-boil scenario in `tools/fault-inject.mjs` (exit 1 if any adaptive detector misses the boil with its ceiling) and `scripts/audit/monitor-boundary.mjs` (the ceiling keys are whitelisted, nothing else).
**ALSO:** Tier-1 files now run one at a time (`vite.config.ts` `fileParallelism: false`) — two suites revoke the audit role's INSERT for a moment and a parallel suite's audit write could land in that window. `metrics.ts` gains `audit_drain_failed`.
**CI (run 35802425609, commit 5df4560):** all 9 steps success — Tier-1 + unit 68/68 (audit-queue 3/3, audit-failopen 2/2), e2e 79/79, fault-inject: net-health 8 of 8 injected faults detected, slow boil caught by all three ceilings and by no chart. The first run (319234e) failed only my stall test — it asserted a 0-second-old queue was "older than 0 s"; the detector was right.

## L36 · Extra-day tranche 1 (branch `build/25sep`) — deploy prep, RS1/RS2 red team + G1 proposal, LF3 chain cost + proposal, LD load report, GD1 game days — 23 Sep 2026

**OPERATOR (23 Sep, in session, overriding the freeze):** "override the hard lines on the deadlines and see if we can't finish this entire build in time." Scoped honestly (≈100 h of inventory vs ≈35–45 h landable before the portal closes 25 Sep 23:59 SAST) and decided: safety + evidence blocks first, then screens; **deployment approved** (§12.2 lifted for one Fly.io app + one Postgres in `jnb`; the operator creates the account resources, the build touches no secret); **RS2 fixtures may be drafted by a model (me) under RS2's rules**; work on a branch with green-checkpoint merges to `main`, last merge by 25 Sep 20:00 SAST.
**DATES CORRECTED:** L33–L35 and the 22 Sep freeze note were written in the small hours of 23 Sep and had been dated 24 Sep; fixed (commits 2cb3203, 6cd4af4).
**DEPLOY PREP (no deployment has happened):** `Dockerfile` (node 22, non-root, audit queue on a mounted volume), `.dockerignore`, `fly.toml` (region `jnb`, volume `mcsa_data`, `/api/health` check, release command = migrate + provision, machines never auto-stop), `docs/DEPLOY.md` (operator runbook incl. `ORIGIN`, the field-encryption key warning, rollback), `tools/deploy-env.mjs` (prints a `fly secrets set` line with fresh secrets and six per-store passwords; never writes a file), `tools/smoke.mjs` (the man's path first: card ≤50 KB, zero scripts, tel links; health; security headers). **CI now builds the Docker image on every run** so the Dockerfile cannot drift, and runs on `build/**` branches.
**RS1/RS2:** `tools/redteam-presort.mjs` (no model at run time) over `tests/fixtures/presort/handwritten.v1.json` (40, hand-written) and `synthetic.v1.json` (70, drafted by me under RS2's rules; code-switched lines ⟦UNREVIEWED⟧). **Measured (synthetic, clinician-UNREVIEWED; `docs/demo/redteam-presort.md`):** positives caught **44 of 91**; by style — plain 36 of 39, kasi 5 of 6, code-switched 3 of 4, **misspelt 0 of 9, SMS 0 of 16, indirect 0 of 17**; by category — distress 19 of 45, gbv_experiencing 9 of 15, gbv_witness 6 of 14, gbv_own_behaviour 10 of 17; **negatives falsely matched 15 of 19** (everyday uses of the same words). Every miss and false match is listed verbatim. Not clinical evidence until a clinician reviews the fixtures.
**G1 PROPOSAL (STOP — operator + clinician):** `docs/proposals/presort-spelling-tolerance.md` — normalisation table, clinician-written variant lists, bounded edit distance for terms ≥ 6 letters; indirect phrasing needs new terms (clinician content); measured layer by layer before any switch. Nothing built.
**GUARD:** `scripts/audit/two-queues.mjs` now also fails if anything under `src/` or a seed script reads `tests/fixtures/` (RS2: never seeded, never shown); `tools/redteam-presort.mjs` refuses fixtures not declared synthetic.
**LF3:** `tools/chain-cost.mjs` inserts synthetic rows through the audit role (chain trigger + advisory lock as in production) and times `verify_chain()` via the monitor wrapper at 10k and 100k rows (1M behind `CHAIN_COST_ROWS`) on the disposable CI database, before the tamper scenario. **Measured (CI hardware, run 35804699347, commit 5bed8ca; median of 3):** 10 000 rows → 22 ms (2.2 µs/row), 100 000 rows → 210 ms (2.1 µs/row); inserts under the chain lock ≈ 41 800–46 300 rows/s. 1M rows not measured (slow on CI). The walk is linear and runs every 30 s tick, from row one, forever. Proposal (STOP — CC-DECIDES → APPROVAL, Tier-1 surface): `docs/proposals/chain-incremental-verify.md` — checkpoint in the monitor schema, `verify_chain_from`, deep walk kept as a scheduled check, and the test that keeps it honest (a tamper behind the checkpoint is seen only by the deep walk). Nothing built. CI publishes `chain-cost.md`.
**LD1–LD3:** `tools/load.mjs` — zero-dependency (Node `worker_threads` + `fetch`, closed-loop virtual users) against the production build on the disposable database, seeded synthetic users; scenarios sign-up rush (argon2, the known ceiling), browse, Tier-1 burst, audit-heavy burst (the chain's advisory lock), crisis day. Report `docs/demo/load-report.md`. **Measured (CI hardware — a 2-vCPU shared runner hosting server, generator and Postgres at once; never a capacity claim):** On CI hardware, run 35816810151, commit c1a32c2 — sign-up rush (argon2, 8 concurrent): 40 sign-ups in 20 s, p50 3 309 ms, p95 4 144 ms, 0 errors (the known ceiling, by design); browse (20 users): 12 629 requests in 31 s, p50 46 ms, p95 71 ms, 0 errors; Tier-1 burst (20 users): 10 923 tickets in 31 s, p50 52 ms, p95 74 ms, 0 errors; audit-heavy burst: 14 538 requests, p50 44 ms, p95 71 ms, 0 errors, 6 670 refused 429 by the per-account write limit (by design); crisis day (40 users): 21 716 requests in 33 s, p50 19 ms, p95 178 ms, 0 errors; strain (60 users): 11 048 requests, p50 128 ms, p95 304 ms, 0 errors, man's path 4 384 of 4 384 answered 200.
**GD1/GD2:** `tools/gameday.mjs` — five infrastructure faults against the production build with Playwright, on every CI build: server killed mid-session; database unreachable; audit store unreachable; roster emptied; load-shedding (server + roster down). Pass condition = the man's path (card + numbers reachable; no Tier-1 ticket lost without a fallback). Report `docs/demo/gameday-report.md`. **Measured:** All five drills held on run 35816810151, commit c1a32c2: server killed mid-session (card from the service-worker cache); database unreachable (help 200, ticket API answered in 73 ms with the help pointer); audit store unreachable (ticket created, 2 audit events buffered on disk, AD1); roster emptied (fallback fired within 80 s of the timeout passing); load-shedding with server and roster down (card from cache during the outage, stalled ticket fell back after restart). The first green run came after four tool defects and two app defects were fixed (L46–L51).
**DEFECT (tool, first run 35804699347):** the load and game-day tools' POSTs carried no `Origin` header, so the app's CSRF check refused every write with 403 — the check was right, the tools were wrong (a load figure of "35 957 requests, 35 957 errors" would have been a fabrication had it been reported as load). Three of five game days "failed" for the same reason; the two that passed (server killed; database unreachable) exercised the card, not a write. Also: a function crossed the worker boundary (`DataCloneError`), and alert counts were polluted by the fault-injection run's synthetic future-dated rows. Fixed in 0f73aca (origin header; a `{rnd}` token instead of a closure; alerts counted by id after the run's start; browse must return 200 to count).
**GUARD:** the game-day step itself exits 1 on any man's-path failure, on every CI build (GD2); `tools/load.mjs` counts a request only when it succeeds, so a wrong-origin tool cannot report a success again.
**CI:** green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5)

## L37 · Extra-day tranche 2 — AD5/AD6 incidents & evidence, RS3/D4/TM1/HO1/DV1, accessibility A2–A4 + C1/H3/H4/H5/H7/D1/D5/G2, A7 ticket decision, LF2 heartbeat, proposals H6/E6/AD3 (STOPs) — 23 Sep 2026

**AD5/AD6 (4122017):** migration `0014_incidents.sql` — `monitor.incidents` (one open incident per net-health detector; closed only by a person) and `monitor.evidence_packs` (opened by `audit_chain_broken` / `decrypt_volume` with the first broken row id or the burst's counts and the **s22 clock** — opened-at, deadline in `config/monitor.v0.json`), both with CHECKs that admit counts and ids only. `/api/health` exposes the counts. `docs/runbooks/breach.md` (DRAFT — who decides, what the pack holds, the Information Regulator step). **GUARD:** `tests/tier1/incidents.test.ts` (one incident, no duplicate on the next tick, counts only, no ticket touched; a chain break opens a pack with the row id and a running clock) + `scripts/audit/monitor-boundary.mjs` (the pack's keys whitelisted).
**RS3 (969b605):** `tests/e2e/adversarial-api.spec.ts` — hostile strings (over-long, control characters, script, SQL, path, unicode) and wrong types at 13 endpoints; every response is a 4xx with no stack, no SQL, no echo of the payload; CSRF (foreign origin → 403) and a replayed sign-in token. **D4:** `scripts/audit/prefs-local.mjs` (in `run-all`) — no accessibility-preference key in server code, routes, migrations, telemetry or seeds. **TM1:** `docs/security/threat-model.md` (DRAFT — assets, actors, the five stores, the crisis path's fail-open rule, what the audits prove and what they cannot). **HO1:** `docs/HANDOVER.md` + `scripts/audit/handover-drift.mjs` (every documented command must resolve). **DV1:** `tools/extract-directory.mjs` appends `decay-history.json`; `tools/directory-verify.mjs queue` writes `reverify-queue.md` in decay order. **secret-scan:** loopback URLs and `${…}` templates are not secrets (they were false positives on `deploy-env.mjs` and the game day's dead-DB URL).
**A2–A4 (9d3e478):** every icon-only control's accessible name now comes from the i18n table (`config/i18n/a11y.v0.json`, five locales, ⟦UNREVIEWED⟧ outside English) through a converter binding — translatable and voice-speakable (closes honesty-report weak point 9); one `role=heading` per screen via a converter seam (no visual change); `<html lang>` follows the locale and the card marks each alternate-language help string with its own `lang`. **GUARD:** `scripts/audit/i18n-coverage.mjs` reports accessible-name coverage per language and fails on a missing English name; `tests/e2e/a11y.spec.ts`.
**C1/H3/H7/H5/D5/G2/D1/H4 (26c4556, 02cbe6f):** C1 — the new screen's heading is announced (polite live region) and the shell receives focus on every navigation; H3/H7 — the claim view is a list with a heading per ticket, named actions ("Claim ticket from …") and an assertive status line for a new ticket (closes weak point 8); H5 — the recovery field is `autocomplete="one-time-code"`; D5 — every rate-limited (429) response carries the help route; G2 — `tests/e2e/text-spacing.spec.ts` (WCAG 1.4.12 spacing applied, no clipping, no overflow on every target); D1 — `docs/accessibility/time-limits.md` (the only time limit is the 120 s Tier-1 fallback, which protects the man, not the interface) + `tests/e2e/no-limit-on-help.spec.ts`; H4 — `scan-steps` now also counts Tabs from the claim view to Claim. **GUARD:** the four new specs above run on every CI build.
**A7 DECISION (operator, 23 Sep — "Yes — consented, signed-in only; numbers first, ticket alongside"; 02cbe6f):** "I'm not safe right now" on A7 shows the numbers first (`goHelp`, unchanged) and, for a signed-in man **with Crisis-features consent**, raises a Tier-1 ticket alongside (`hint: not_safe`, `raisedBy` = his account). Signed-out, or without that consent: numbers only, no request, no record — the help path stays data-free. **GUARD:** `tests/e2e/crisis-ticket.spec.ts` (three cases: signed-out → no POST; consented → one ticket with his id; signed-in without consent → no ticket) + `tests/tier1/crisis-spine.test.ts` (broadcast + fallback unchanged).
**LF2 (dbd8d7b):** the monitor's heartbeat is readable from **outside** — `/api/health` carries `lastTickAgeSeconds` (the age of the last completed tick; an external check alerts when it grows — that check is an ops item, not built) — and the counted-only background fail-opens (timeout sweep, s24 deletion purge, audit-queue drain, room bootstrap) now have an investigative detector `background_failures` (counts only). **GUARD:** `tests/unit/background-failures.test.ts` + `tests/e2e/health.spec.ts`.
**PROPOSALS (STOPs, nothing built):** H6 `docs/proposals/justification-presets.md` (preset reasons for the logged "why" — operator + clinician); E6 `docs/proposals/help-without-speech.md` (`sms:` with a clinician's message / USSD — operator + clinician + §12.4 dial; no number typed); AD3 `docs/proposals/containment-scope.md` (pause a staff account's decryption on an investigative alert, never its claim path — operator + clinician); H8 `docs/runbooks/moderator.md` (DRAFT guidance).
**OPERATOR FILES:** the operator updated `operator/OPERATOR_ACCESSIBILITY_v1.md` in place to v3.4 (F1b dictation; B3 transcripts are a requirement) and the showcase M4 wording; committed as received in dbd8d7b.
**CI:** green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5)

## L38 · AD2 — priority load-shedding: fixed order, measured trigger, the man's path never shed — 23 Sep 2026

**SPEC:** Resilience addendum v1.1 AD2 — "shed in a fixed, stated order: avatar images and decorative assets first, then feed and reactions, then everything else. The crisis ticket API and the help path are never shed, under any load. The shedding order is config; the trigger is measured load. It must be proven by the LD load test before it is described anywhere." Touches: `src/hooks.server.ts` (the gate), `src/lib/server/load-shed.js` (pure decision + lag sampler), `metrics.ts`, `monitor-core.js`, `/api/health`, `tools/load.mjs`. No store.
**BUILT:** `config/load-shed.v0.json` — three tiers in the fixed order with a lag threshold each (`decorative` > 150 ms → `/avatars/`; `feed_reactions` > 400 ms → feed, room posts, reactions; `everything_else` > 1000 ms → the rest), `retryAfterSeconds` 5; values set by the build, never measured on production hardware. **Trigger = measured load:** Node's event-loop delay histogram (`perf_hooks.monitorEventLoopDelay`), mean over the last 1-second sample. A shed request gets a 503 with `Retry-After`: JSON with the help route on `/api/*`, a plain no-script page with one link — the help numbers — elsewhere; the service worker never caches it. **Never shed, by code and not by config:** `/help`, `/help-card.html`, `/api/crisis/*`, `/api/health`, `/api/telemetry/net` (the help-failure beacon), `/service-worker.js`, `/manifest.webmanifest` — `NEVER_SHED` in `load-shed.js`; `loadShedConfig()` refuses to start the app with a config whose tier prefix could reach one of them, and refuses a tier order other than the fixed one or thresholds that do not ascend. Monitor: `load_shedding` (investigative, review — art/feed counts + the lag) and `app_shed` (net-health, page — the app itself was shed: men could not open it; the card still answered). `/api/health` carries the measured lag and cumulative shed counts per tier (numbers only).
**PROVEN BY TEST (any lag):** `tests/unit/load-shed.test.ts` — the man's path returns "not shed" at 0, 200, 1000, 60 000 and `MAX_SAFE_INTEGER` ms by GET and POST; the order as lag rises; monotone (a higher tier shed ⇒ every lower tier shed) over 0–3000 ms in 50 ms steps; a config naming `/help`, `/api/crisis/` or the bare `/api` is refused. `tests/unit/load-shed-detectors.test.ts`; `tests/e2e/health.spec.ts`.
**MEASURED UNDER LOAD (LD, CI hardware):** `tools/load.mjs` gains a strain scenario — 60 virtual users on the server-rendered app page, the art and the feed, with `/help` and Tier-1 ticket POSTs mixed in; a 503 on a sheddable step counts as *shed*, a 503 on the man's path counts as an *error*. Strain on run 35816810151, commit c1a32c2: 60 users, 11 048 requests, max event-loop lag stayed under every threshold — **shedding did NOT fire** (0 requests shed); the man's path answered 200 on 4 384 of 4 384 requests. AD2 is therefore proven by its unit test (order and exemptions at any lag), not under load; its thresholds remain unvalidated values set by the build.
**GUARD:** the unit test above (the exemptions and the order cannot regress without a red test) + the strain scenario's man's-path count on every CI build.
**HONESTY:** the honesty report's earlier one-line description of AD2 ("bounded adaptation of when a detector looks") was wrong — AD2 is load-shedding; corrected in the same commit. Whether the thresholds are right is unknown: they have never been crossed on real hardware.

## L39 · M3.0 — DEFECT: a pending expert could reach the Tier-1 claim view and the distress queue — 23 Sep 2026

**SPEC:** CLAUDE.md §2 ("server-side authorisation on every expert/moderator surface — UI hiding is never access control") and §4 ("pending experts can reach no user content"). Found while mapping M3 (read from the code, not from a report): `POST /api/auth/signup` with `role: 'expert'` creates an account with `expert_status = 'pending'`, but `/expert` (`+page.server.ts` load, `claim`, `view`) and `/review` admitted on `role` alone; nothing read `expert_status` except the s23 export. An unverified stranger with the expert role could list Tier-1 tickets, claim one, and (after claiming) decrypt it with a typed reason; and open the distress queue. Not exploitable by a member (the member role was refused), but the expert role was self-assigned at sign-up.
**DEFECT (security, staff surfaces):** fixed in 969df50. The session now carries `expertStatus`; `src/lib/server/authz.ts` (`isStaff` / `requireStaff` / `isPendingExpert`) treats an expert as staff only when a person has verified them; `/expert`, `/review`, `/moderate` authorise through it; a pending expert on `/expert` is sent to the design's E3 wall and its actions answer 403; sign-in routes a pending expert to the wall.
**GUARD:** `tests/tier1/staff-authz.test.ts` (a fresh expert's session says pending; every staff surface refuses; verified → admitted; a member never) + `tests/e2e/staff-authz.spec.ts` (through the real server: wall, 403 on claim/view, 403 on the review and moderate queues) + `scripts/audit/staff-authz.mjs` in `run-all` (every route under the staff prefixes imports `src/lib/server/authz.ts`; any `session.role ===`-style check fails the build; a new staff path must be listed).
**CI:** green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5)

## L40 · M3.1–M3.3 — experts: E1 → E2 → E3 real, human verification on `/verify`, SC5 copy decision — 23 Sep 2026

**OPERATOR (23 Sep, planning round):** SC5 = **change the copy** (E2 no longer promises deletion; credentials are kept for accountability, retention pending sign-off; no deletion behaviour built); MFA = `otplib` (§12.3 lifted for one pinned dependency — M3.4, next loop); order = M3 experts then M5.
**BUILT:** migration `0015_experts.sql` — `operational.expert_profiles` (profession, years band, languages, **registration number encrypted** with the field-encryption module, `submitted_at`), `operational.expert_credentials` (kind ∈ the three documents the design names; mime ∈ pdf/jpeg/png; ≤ 5 MB; sha256; `storage_path` relative to `CREDENTIAL_DIR`, never under `static/`; one current document per kind; **no deletion column** — SC5), `operational.verification_decisions` (a person's decision with a required note), `expert_status` gains `declined`. `src/lib/server/experts.ts`: `saveProfile`, `addCredential` (leading-bytes sniff must agree with the extension; the original name is stored but never logged or served), `submitForReview` (all three documents), `myStatus`, `pendingExperts` (registration decrypted **for the verifier**, who phones the council), `credentialFile`, `decideVerification` (moderator | admin; note required; **rotates every session of the account** — privilege change, §2; a verified expert gets an inactive `on_call` row; audit `expert.verified|declined`), `listVerifiedExperts` (handle, profession, languages, badge — **never a name or registration**). API: `POST /api/expert/profile`, `POST /api/expert/credentials` (multipart), `GET|POST /api/expert/status`, `GET /api/experts` (members' A22 list), `GET /api/verify/credentials/[id]` (staff only; audited `credential.viewed`; `no-store`; sandboxed CSP; never the original file name). Page `/verify` (moderator | admin; logged "why" to open; Verify / Decline with a note; plain copy; help link first; ≥ 48 px targets).
**DESIGN WIRED (converter seams + `wire.js` + host, generated files untouched):** the professional path (role → notice → E1) creates the account **as an expert at E1 → E2** with the A2 acknowledgements (the A2b switches a professional never sees stay off); E1's fields save the profile; E2's three rows open a real file picker (`<input type=file>`, PDF/JPG/PNG, never a camera or a gesture) and show what is really attached; "Submit for review" needs all three; E3's status line follows the real status (pending timeline as designed; new `⟦COPY-UNREVIEWED⟧` lines for unsubmitted / verified / declined — the design has no such states); "Preview the expert view" opens the real claim view only for a verified expert. **SC5 copy change** through the copy seam: E2 says "Reviewed by hand, then kept for accountability — how long is pending sign-off." (`config/copy-overrides.v0.json`, with the decision's provenance; `⟦COPY-UNREVIEWED⟧`). The s23 export includes his own expert file (his registration, decrypted for him; document metadata, never a document).
**E3's PROMISE ENFORCED:** "Your name and registration stay off the profile" — `tests/tier1/experts.test.ts` checks the encrypted column holds no plaintext and that the members' list, the feed and even his own status carry no registration; the e2e checks `/api/experts` after verification.
**NOT BUILT / STILL DEMO:** MFA (M3.4, next); the SC1 notice step between E1 and E2 (proposal owed, SC0 lawyer first); A22–A24 on the members' side read the design's demo experts until M3.6; E4's rally queue, sessions and stats; E5.
**GUARD:** `tests/tier1/experts.test.ts` (encryption at rest; bytes-not-name validation; ≤ 5 MB; replace-not-duplicate; audit carries kind + size, never the name; submit needs three; verification: forbidden for a member, note required, sessions rotated, on-call row, documents kept, audit event) + `tests/e2e/expert-onboarding.spec.ts` (E1 → sign-up → E2 files through the picker → E3 wall → `/expert` walls him → Mod_demo verifies on `/verify`, opens a document → he signs in again → claim view; `/api/experts` carries no registration) + `scripts/audit/staff-authz.mjs` (the new verify and expert routes are under its prefixes).
**CI:** green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5)

## L41 · M3.4 MFA on privileged roles (`otplib`, §12.3 lifted) + M3.5 staff-trust documents (SC1 proposal, SC0 lawful-basis list, ST7 assignment report) — 23 Sep 2026

**OPERATOR (23 Sep):** §12.3 lifted for one pinned dependency — `otplib@13.5.0` (TOTP/HOTP, RFC 6238/4226; maintainer geraldyeo; published 21 Aug 2026; default crypto via audited `@noble/hashes` + `@scure/base`; no network). `npm audit --omit=dev`: 0 vulnerabilities after install.
**BUILT (M3.4):** migration `0016_mfa.sql` (`mfa_enrolled_at`, `mfa_last_step`; the secret column existed since 0003). `src/lib/server/mfa.ts` — `beginEnrolment` (secret + otpauth URI), `confirmEnrolment` (first code proves the app holds the key; secret stored **field-encrypted**; **every session rotated**), `completeSignIn` (code after passphrase; `afterTimeStep` = the last accepted step and an atomic step advance, so a **replayed code is refused** and two racing requests cannot both pass), `sealPending`/`openPending` (encrypted ten-minute httpOnly tokens for the two half-states — no session exists between passphrase and code). `auth.ts`: `authenticate()` (passphrase step; says whether MFA is enrolled) and `signIn()` now **refuses a passphrase-only session for an enrolled account**; the session carries `mfaEnrolled`. `authz.ts`: `needsMfaEnrolment()`; `requireStaff` sends unenrolled verified experts, moderators and admins to `/mfa/enrol` from every staff surface. Pages `/mfa` (the code; `autocomplete="one-time-code"`, numeric, plain copy) and `/mfa/enrol` (the key shown as **text to copy** — no QR library, and H5's rule stands: codes are never dictated; the otpauth link behind a disclosure). `/signin/next` is the one place that decides where a signed-in account lands (pending expert → wall; verified expert → claim view; moderator → reports). Rate limits: 6 codes per 5 min per account at sign-in, 8 per 10 min at enrolment. Audit: `auth.mfa_enrolled`, `auth.mfa_ok`, `auth.mfa_failed` (with a phase word; never a code or secret). **Demo/CI:** `tools/seed-demo.mjs` enrols the three seeded staff accounts with a synthetic base32 test secret from `SEED_MFA_SECRET` (CI only; the e2e suite computes codes from it); without it they are asked to enrol at first sign-in.
**LIMITS, stated:** recovery with a recovery code still opens a session for an enrolled account (the code is a possession factor; H5 asked that recovery stay as it is — listed for the operator); a member is never asked for a second factor; there is no "remember this device"; the pre-auth token is bound to nothing but time (10 min) — a stolen cookie in that window still needs the code.
**GUARD:** `tests/tier1/mfa.test.ts` (unenrolled staff redirected, member never asked; wrong first code refused, secret stored encrypted, sessions rotated, audit names only; passphrase-only sign-in refused after enrolment; wrong and **replayed** codes refused; the sealed token expires) + `tests/e2e/expert-onboarding.spec.ts` (after verification: enrol through the real page, then a second sign-in stops at `/mfa` with no session until the code) + `scripts/audit/staff-authz.mjs` (the `/mfa` and `/signin/next` routes consult authz).
**M3.5 DOCUMENTS (nothing built):** `docs/proposals/staff-notice-consent.md` (SC1 — E1½ notice-and-acknowledgement before any credential leaves the phone; a three-screen moderator onboarding; the notice's detector list generated from the monitor config; optional consents on a separate screen; STOP → approval, then the lawyer reads the copy); `docs/legal/staff-lawful-basis.md` (SC0 — eleven staff processing purposes with a proposed basis each, sourced to Data-Lifecycle types 1/3/7; STOP → lawyer; SC2–SC4 not built until confirmed); `docs/proposals/expert-assignment.md` (ST7 — **verified: the crisis path is first-to-claim broadcast by design and does not do fewest-active-first; the MDR's fewest-active-first ordering for the non-urgent expert side is not implemented**; proposal for A22 ordering + a concurrent-load cap that never removes an expert from the Tier-1 broadcast; STOP).
**OPERATOR FILES:** the operator updated `operator/OPERATOR_ACCESSIBILITY_v1.md` to v3.5 (Block I — the phone's own accessibility settings; after submission, I2 first); committed as received. Not built in this tranche.
**CI:** green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5)

## L42 · M3.6 A22–A24 real (verified experts, sessions) + M3.7 E4 on-call switch — 23 Sep 2026

**SPEC:** CLAUDE.md §8 M3 "practical matching (rules-based, no profiling), A22–A24"; E3's promise; Data-Lifecycle type 7 row 3 (matching rules-based, ordered by availability/load — the load half is the ST7 proposal, not built). Stores: operational only.
**BUILT:** migration `0017_bookings.sql` — `operational.bookings` (two account ids, the design's own slot text: mode Call/Video/Text, weekday, time; status requested → confirmed/declined/cancelled; provenance; **no presenting issue, no session content**). `src/lib/server/bookings.ts`: `requestBooking` (a **verified** expert only; never yourself; at most three open requests), `myBookings`, `expertBookings` (the member's handle — his pseudonym — and the slot), `decideBooking` (only the expert named on it, once), `cancelBooking`, `setOnCall` / `onCallState` (verified expert, own row, audited `oncall.on|off`). API: `GET|POST /api/bookings` (member), `GET|POST /api/expert/bookings`, `GET|POST /api/expert/oncall` (staff, through `authz.ts`). `/expert` (native) gains the on-call switch as a plain form and a "Session requests" list with Confirm / Decline.
**DESIGN WIRED:** A22 lists the **real verified experts** (handle, profession, languages, the outlined badge; the design's demo people only when there are none — behind the demo banner); A23 shows a real expert with `⟦COPY-UNREVIEWED⟧` bio/how lines (the design's are demo biographies) and **never a registration**; A24's confirm button — which had no handler in the design — gets one through a new converter BOOK seam (`confirmBooking`): a real expert → `POST /api/bookings` and a one-line host confirmation; a demo expert → the "demo content" notice. E4's on-call toggle reads and writes the server's `on_call.active`.
**NOT BUILT:** ordering by fewest active conversations and the concurrent-load cap (ST7 proposal, STOP); a real calendar (the slots are the design's weekday/time text); A23's "Message" button (DMs, M5); E4's rally queue, sessions and stats (demo); reminders.
**GUARD:** `tests/tier1/bookings.test.ts` (verified-only; wrong expert and member cannot decide; decided once; three-open cap; on-call verified-only + audited; audit carries ids only) + `tests/e2e/bookings.spec.ts` (member → A22 → A23 (no registration) → A24 → request; expert confirms on `/expert`, goes on call; member sees confirmed) + `scripts/audit/staff-authz.mjs` (the expert booking/on-call routes).
**CI:** green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5)

## L43 · M5.1 notifications (A26) + M5.2 learn progress (L1–L2) real — 23 Sep 2026

**SPEC:** CLAUDE.md §8 M5 "notifications, learn L1–L2"; §9 data-cost respect (no polling, no push); the design's own A26 sentences and its "Batched once a day" line. Stores: operational only. Data-Lifecycle is silent on both (⟦NEEDS-SOURCE⟧ already listed).
**BUILT:** migration `0018_notifications_learn.sql` — `operational.notifications` (kind Rooms/Mentions/System, a ≤ 200-char line the **server composes from ids and counts** in the shape of the design's own demo sentences, a by-value ref, read_at) and `operational.lesson_progress` (a count per track, his own). `src/lib/server/notifications.ts`: `notify` (fire-and-forget; a failure is a counted log line, never a blocked action), `notifyReaction` (**one Rooms line per post that updates its count** — never one per tap), `listNotifications`, `markAllRead`; the sentence shapes in one place. Hooks: a reaction → the author (count + room name); a reply → the parent's author (replier's handle + room; never the text; never for a self-reply); a booking request → the expert; a booking decision → the member; a verification decision → the expert (System). `src/lib/server/learn.ts`: progress never decreases, clamped. API: `GET|POST /api/notifications`, `GET|POST /api/learn/progress`. **No push, no e-mail, no polling** — the list loads once with the app.
**DESIGN WIRED:** A26 shows his real lines (the design's demo list until he is signed in), with the design's filter pills, unread dot and "Mark all read" (→ server); L1/L2 keep the design's tracks and progress logic — a completed step is saved and restored at next load.
**NOT BUILT:** a daily batch ping (the design's line is a promise about pings; there are none); avatars on real notification rows (the design's demo rows show the other man's face — a real row shows the neutral system mark until profiles carry real avatars); mentions inside text.
**GUARD:** `tests/tier1/notifications-learn.test.ts` (one Rooms line per post with the real count; reply → author; never the body; the reactor gets nothing; self-reply tells nobody; mark-read is his own; learn progress never decreases, clamped) + `tests/e2e/notifications-learn.spec.ts` (a Respect appears on A26 as the design's sentence with the count and no post text; Mark all read clears on the server; a Learn step survives a reload).
**CI:** green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5)

## L44 · M5.3 the majita rally (A12) real — ask, a moderator's decision, words with tiered review — 23 Sep 2026

**SPEC:** CLAUDE.md §8 M5 "rally A12 (tiered timing + on-request flow per mock-up notes)"; the design's composer switch "Ask for a rally on this", the card's "Ask for a rally" for a brother, D2's "Open words / Keep it to stickers", A12's "Words" with the "In review" badge. Stores: operational only — the rally is community, not crisis; a post's heavy words still reach the human distress queue through the composer's existing path, independently.
**BUILT:** migration `0019_rally.sql` — `operational.rally_requests` (who asked, per post), `posts.rally_opened_at / rally_declined_at / rally_decided_by` (a **moderator's** decision, recorded on the post), `posts.reviewed_at / reviewed_by` (a peer's word seen by a moderator — reveal only, never hide). `config/rally.v0.json` (`timing: tiered` — the design's default; `⟦OPERATOR-UNSIGNED⟧`; the design's three timings are all implemented in `rallyView`). `src/lib/server/rally.ts`: `requestRally` (a toggle on a post he can see; at most three asks a day), `openRallyRequests`, `decideRally` (moderator | admin; once), `rallyView` (only an opened rally; words = the post's replies; **tiered**: a verified expert's or moderator's word shows at once with the config's badge, a peer's word is `pending` until reviewed), `wordsInReview`, `reviewWord` (**"Show" is the only action** — hiding is the enforcement queue's job by a report). `createPost` records the author's own ask; the feed carries `rallyOpenedAt / rallyAsked / myRallyRequest`. API `GET|POST /api/rally/[postId]`; words are ordinary replies through `POST /api/posts` (same path, same consent-gated pre-sort, same report button). `/moderate` gains two sections — rally requests and words in review — beside the reports.
**DESIGN WIRED:** the composer's switch sends `rally: true`; a real card shows the design's "You asked for a rally · a moderator is looking" / "N majita asked …" lines and its "Ask for a rally" toggle for a brother; an opened rally shows the design's rally card ("Words open here ›") and opens A12 with the real post, the real solidarity cluster (stock faces), the origin line and the words with badge / "In review" exactly as designed; the word box sends for real.
**NOT BUILT:** the design's `pre` and `live` timings are implemented server-side but not selected (config); rally comments do not notify the author (the reply notification already does); no rally on a room's demo threads.
**GUARD:** `tests/tier1/rally.test.ts` (ask is a toggle and once per man; not open → no view; member cannot decide; decided once; declined never opens; peer word pending → revealed once; expert word at once with badge; the module never names the clinical store) + `tests/e2e/rally.spec.ts` (composer → `/moderate` open → rally card → A12 → a peer word "In review" → shown) + `scripts/audit/two-queues.mjs` (the moderator page still cannot name the clinical store).
**CI:** green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5)

## L45 · M5.4 DMs (A19–A21) real, WITH the Master Decision Record's safety design — 23 Sep 2026

**SPEC:** CLAUDE.md §2 "DMs are earned (dmUnlocked toggle); user↔user DMs ship with their safety design or not at all [DOC: MDR]"; MDR Option B (`docs/converted/MCSA-Master-Decision-Record.md:421–441`): one-tap reporting in every thread, constraints on DMs to/from under-18 accounts, rate limits, easy block, the crisis floor reachable from inside a DM; expert-first; whether an expert may initiate is OPEN (`:590`). The design: A21 "Inbox opens once you've been in the rooms a bit … You'll only ever message majita you've already talked with in a room"; A20's distress nudge and Report. Stores: operational only.
**BUILT:** migration `0020_dm.sql` — `dm_threads` (one per pair), `dm_messages`, `dm_blocks`. `config/dm.v0.json` (`⟦OPERATOR-UNSIGNED⟧`: unlock = 2 posts in ≥ 1 room, account age ≥ 0 days — set so a man can be tested in one sitting, one edit to raise; 5 new threads/day; 40 messages/hour; 2 000 chars). `src/lib/server/dm.ts` — **every rule of the safety design in one function** (`mayOpen`): `AGE_POLICY` must be `18_PLUS` and both accounts must hold the 18+ attestation record; not blocked either way; a member may open a thread with a **verified expert** (expert-first); **an expert or moderator never initiates** — only answers a thread the member opened (the MDR's OPEN decision, left closed); member ↔ member only after the **earned unlock** and only with a man he **talked with in a room** (both posted in the same room; the thread says "Met in <room>"); rate limits on new threads and messages; `setBlock` is immediate and cuts both directions (the thread leaves both inboxes); only a participant reads a thread. **Bodies never reach the audit log** (thread-opened carries a thread id and the other party's *role*; blocks carry an id; messages write no audit row at all — the log records events, not conversation volume per pair), never analytics, never the crisis layer. API: `GET|POST /api/dm`, `GET|POST /api/dm/[id]`.
**DESIGN WIRED:** A21's lock and five progress marks come from the server (colours borrowed from the design's own marks); A19 lists his real threads with the design's All / Unread / Grootman filters (Grootman = threads with a verified expert until the mentor programme exists); A20 shows a real thread with "Met in …", the design's Report button, a **Block / Unblock** pill inserted beside it (converter INSERT seam, the design's own pill style; `⟦COPY-UNREVIEWED⟧`), the design's on-phone distress nudge unchanged, the crisis card one Tab away as everywhere; A15's Message button opens a real thread with a real man; A23's handler-free Message button (converter ACTION seam) opens a thread with a real expert. A refusal shows the reason in the host's one-line panel (locked / not met / staff never initiates / blocked).
**NOT BUILT:** expert-initiated contact (OPEN, MDR); the mentor programme's Grootman threads (A25, §12.6); message deletion; typing/read receipts; push. The design's demo threads still show to a signed-out visitor behind the demo banner.
**GUARD:** `tests/tier1/dm.test.ts` (expert-first; expert never initiates; pending expert unreachable; participant-only reads; locked → earned; not-met refused; met in a room; block cuts both ways and empties both inboxes; unblock; audit carries no handle or word; the module never names the clinical store or analytics; the age rule is present) + `tests/e2e/dm.spec.ts` (A21 lock → two posts → unlocked → thread with a brother from the same room → Report and Block on A20 → the brother blocks → nothing gets through) + `scripts/audit/log-scan.mjs` (no body logged).
**CI:** green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5)

## L46 · CI hung for hours: a stopped server never exited, and the tools waited on it — 23 Sep 2026

**DEFECT (found by the operator's screenshot of the Actions page, 23 Sep ~04:45 SAST):** runs #51–#62 on `build/25sep` sat "In progress" for up to ~80 minutes (a normal run takes 8–10), so no results were published and every run burned Actions minutes toward GitHub's 6-hour default job limit. Cause, read from the code: `src/hooks.server.ts` started four background timers (timeout sweep, audit-queue drain, s24 purge, monitor tick) that were never `unref()`'d, so the production server did not exit on SIGTERM after its HTTP listener closed. `tools/load.mjs` and `tools/gameday.mjs` stopped it with SIGTERM and then waited for their own event loop to drain, which the live child held open forever. Run #50 finished only because both tools crashed or called `process.exit(1)` before the Origin fix in 0f73aca; once they succeeded, they hung. The same timer bug would have blocked a clean shutdown on every Fly deploy.
**FIXED:** the four timers are `unref()`'d, so the HTTP server alone keeps the process alive; both tools stop the server with SIGKILL, wait for its `exit`, and end with an explicit `process.exit(0)`; the workflow gets `timeout-minutes: 45` for the job (12 for load, 15 for game day) and a `concurrency` group that cancels an older in-progress run when a newer push lands on the same branch.
**GUARD:** `.github/workflows/ci.yml` (job and step timeouts: a hang now fails in minutes, and the publish step still runs, so its logs reach `ci-results`) + `tools/gameday.mjs` and `tools/load.mjs` (explicit exits). `GUARD: none possible` for proving the SIGTERM exit on real hosting — it will be checked by the first Fly deploy's release.
**OPERATOR ACTION:** cancel runs #51–#62 by hand. They started before the concurrency group existed, so the new push cannot cancel them.
**CI:** green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5)

## L47 · Crisis spine: a backlog of expired Tier-1 tickets delayed every later fallback record — 23 Sep 2026

**FINDING (game day, CI run 35812133689):** "roster emptied" and "load-shedding" failed. A ticket forced past its timeout had no `fallback` event within 80 s. The cause, read from `src/lib/server/triage.ts`: `sweepTimeouts()` flipped every expired ticket's status in one UPDATE, then wrote each ticket's `timeout` and `fallback` events and an audit entry **one ticket at a time**. The load test just before left thousands of expired tickets in the same database, so a fresh ticket's fallback record waited behind the whole backlog. The status itself flipped at once, so the backup roster saw the ticket on the claim view. The `fallback_fired` detector reads the event, so after a burst it would have seen fallbacks late.
**FIXED (travels alone, crisis spine):** one statement flips every status and writes both events for every swept ticket, in order. Audit entries follow, one per ticket, fail-open and buffered by AD1 as before. No threshold, timeout or tier changed.
**GUARD:** `tests/tier1/sweep-backlog.test.ts` (400 expired tickets plus a fresh one: one sweep, every ticket gets timeout then fallback, a second sweep writes nothing twice) + `tools/gameday.mjs` (the roster-emptied and load-shedding drills run after the load test on every CI build).
**CI:** green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5)

## L48 · First full e2e run of 23 Sep's work: 86 passed, 6 failed. Four defects fixed, two lists updated — 23 Sep 2026

**CI run 35812133689 (commit 28250e7):** every step through Tier-1 green (**99/99**); load green; e2e **86 passed, 6 failed, 1 skipped**; game day failed on two drills (L47).
**DEFECT (rally, DMs):** A12 never appeared, and A20 showed "Met in …" forever. `wire.js` asked the host to load the rally or thread from inside `renderVals()`, which runs inside the host's Svelte `$derived`, and a state write there is refused. **Fixed:** the load is deferred with `queueMicrotask` and requested once per rally or thread.
**DEFECT (expert onboarding):** an expert who signs up at E1 never saw his recovery codes, because the codes panel showed only on the member consent screen. **Fixed:** it shows on E1 too.
**DEFECT (hostile input):** two hostile POSTs got ECONNRESET instead of a 4xx. The signed-out routes answered 401 without reading the body, and Node reset the connection under the client. **Fixed:** `src/hooks.server.ts` drains any unread request body before the answer goes out.
**DEFECT (accessibility, text spacing):** under the WCAG 1.4.12 override at 320 px, the language-pill row (the build's own layout seam) carried `flex-shrink:0`, so Setswana and Afrikaans slid off the in-app help screen. The DM header overflowed once Block sat beside Report. **Fixed:** the pill row may shrink and wrap (checked in the dev preview under the override: nothing clipped, every pill on screen; at normal spacing the numbers are unchanged and the pills sit in two rows). The A20 header wraps. **Listed, not changed** (addendum I3, the operator decides design changes): search, dms, notifs, expert — the design's one-line previews and header rows, in `config/a11y-known.v0.json` with reasons.
**TEST FIXES (not app defects):** the bookings test failed because two staff sign-ins inside one 30 s window reused a TOTP code, and the server refused the replay, by design. The helper now waits for the next code. Load counts a 429 from the per-account write limit as "limited, by design", not as an error.
**GUARD:** `tests/e2e/rally.spec.ts` + `tests/e2e/dm.spec.ts` (the screens load), `tests/e2e/expert-onboarding.spec.ts` (the codes checkbox on E1), `tests/e2e/adversarial-api.spec.ts` (every hostile request gets a 4xx, no reset), `tests/e2e/text-spacing.spec.ts` + `config/a11y-known.v0.json`.
**CI:** green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5)

## L49 · A locked inbox hid a message sent to him, and with it Report and Block — 23 Sep 2026

**CI run 35813509509 (commit 1220b05):** Tier-1 **100/100** (incl. `sweep-backlog`), e2e **91 passed, 1 failed**, load green; game day still fails the two fallback drills.
**DEFECT (DM safety):** the earned unlock was applied to *seeing* the inbox, not only to *opening* a thread. A man who had posted once was messaged by a brother from the same room, and his inbox still showed the A21 wall. He could not read the message, and so could not Report or Block it. The MDR requires reporting in every thread, so this was a hole in the safety design. **Fixed:** the unlock gates opening a new thread; any man who has a thread sees his inbox, reads it, can reply, Report and Block.
**GUARD:** `tests/e2e/dm.spec.ts` (the brother, still locked, sees the message and blocks from the thread).
**GAME DAY (open):** the roster-emptied and load-shedding drills still see no fallback within 80 s, after L47's fix and with Tier-1 proving the sweep correct on a 401-ticket backlog. The drill now reports on failure what it saw: ticket status, event kinds, the unswept backlog, and the server's sweep and error log lines, which are structured and content-free. The next run says where the gap is.
**CI:** green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5)

## L50 · Game day watched the wrong ticket; a thread he already had was re-opened under the open rules — 23 Sep 2026

**CI run 35814600330 (commit eca90cb):** Tier-1 green, load green, e2e **90 passed, 2 failed**, game day failed the same two drills. L49's diagnostics showed why.
**DEFECT (tool):** the fallback drills took "the newest ticket by created_at" as their own. Fault injection writes synthetic tickets dated in the future to the same disposable database, some already claimed, so the drill watched a synthetic claimed ticket (`status=claimed events=broadcast,claimed`). Its own ticket was never checked. The server's log in the same diagnostics shows the sweep running every 30 s and falling back thousands of tickets (`tier1_timeouts_swept` 1 922, 3 682, 3 990). **Fixed:** each drill watches the id the ticket API returned.
**DEFECT (DM):** from his inbox, a man opened a thread he already had through the open-a-new-thread rules. A man still locked, who had been messaged, was refused, and the refusal notice covered Block. **Fixed:** a known thread is loaded by its id; only a new thread goes through `mayOpen`.
**TEST:** the Playwright per-test timeout is raised from 30 to 120 s. A staff sign-in may wait up to 31 s for the next TOTP step, because the server refuses a replayed code, and that wait ended the reports test.
**GUARD:** `tools/gameday.mjs` (the drill's own ticket id) + `tests/e2e/dm.spec.ts` (the locked recipient opens the thread and blocks).
**CI:** green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5)

## L51 · The code-step limit counted honest sign-ins; game day's roster drill checked a field the API never sends — 23 Sep 2026

**CI run 35815810621 (commit 8dbdf75):** Tier-1 green, load green, e2e **91 passed, 1 failed**; game day **4 of 5**. The load-shedding drill passed for the first time: the card served from cache during the outage and the stalled ticket fell back after the restart.
**DEFECT (auth):** `/mfa` allowed 6 attempts per account per 5 minutes and counted every attempt, successes included. A moderator who signed in honestly more than six times in five minutes was locked out with a correct code, which is what ended the reports test. **Fixed:** only a failed or replayed code counts. `src/lib/server/http.ts` gains `overLimit()`, which reads a bucket without counting. Six wrong codes in five minutes still lock the code step, so brute force is still stopped.
**DEFECT (tool):** the roster-emptied drill required `broadcast` in the ticket API's response, which returns `ok`, `ticketId`, `tier` and `helpUrl` only. The fallback itself fired ("fired within 80 s of the timeout passing"), but the drill reported FAIL. **Fixed:** the drill checks `tier === 1`.
**GUARD:** `tests/unit/mfa-limit.test.ts` (reading never counts; six failures lock; other accounts untouched) + `tests/e2e/reports.spec.ts` (the moderator signs in after the suite's earlier staff sign-ins) + `tools/gameday.mjs`.
**CI:** green in CI run 35816810151, commit c1a32c2 (every step success: Tier-1 + unit 101/101 in 26 files; e2e 92 passed, 1 skipped — the RS3 replay leg, see L52; load; game day 5 of 5)

## L52 · Green checkpoint merged to `main`; the replay leg of RS3 had never run — 23 Sep 2026

**CHECKPOINT:** CI run 35816810151 on commit c1a32c2 — **every step success**. Tier-1 + unit **101/101** in 26 files. e2e **92 passed, 1 skipped**. RS3 sent **338 hostile requests across 13 endpoints with 0 problems**. Load green, game day **5 of 5**. `main` fast-forwarded from 6cd4af4 to c1a32c2 (28 commits: deploy prep through L51), tagged `checkpoint-2026-09-23`. That is the operator's rule of 23 Sep: merge only at a green CI checkpoint, last merge by 25 Sep 20:00 SAST.
**DEFECT (test):** the skipped test is RS3's "a signed-out session cannot be replayed". Its sign-up (and its sign-out) sent no `Origin`, so the app's CSRF check refused them. The test then skipped with "NO DATABASE — this leg DID NOT RUN" on every run: a skip that looked like an environment gap and hid an unrun security check. The cross-site half of the same test ran and passed. **Fixed:** both writes carry the app's own origin. The test skips only when `/api/health` says there is no accounts store; otherwise sign-up and sign-out must return 200 and the replay must return 401.
**GUARD:** `tests/e2e/adversarial-api.spec.ts` (the replay leg asserts instead of skipping).
**CI:** green in CI run 35817808073, commit 463c8ff — every step success; e2e **93 passed, 0 skipped** (the replay leg now runs and passes: a signed-out session cookie is refused 401). Merged to `main` (fast-forward from c1a32c2).

## L53 · ST5 claim leases: a dropped claim can no longer strand a man — 25 Sep 2026 (branch `build/st5`, not pushed)

**OPERATOR (25 Sep):** "ignore the date gating stuff for everything… just build to perfection, errorlessly." The staff-trust addendum's date gate is lifted, so ST5 is built now. Its other gates stand: the lease length is a clinician's value, and new screens need approval.
**DEFECT (crisis spine, measured by the operator on 23 Sep and confirmed in the code):** `claimTicket()` set `status='claimed'` and `sweepTimeouts()` touched only `broadcast`. An expert who claimed a Tier-1 ticket and then lost connection held it forever, and no fallback fired.
**FIXED (travels alone):**
- `config/triage.v0.json`: `claimLeaseSeconds: 600`, a build placeholder marked CLINICIAN-UNSIGNED, set by a clinician together with `tier1TimeoutSeconds`.
- Migration `0021_claim_lease.sql`: `crisis_tickets.lease_until` plus a partial index; `ticket_events` gains the kinds `progress` and `lease_lapsed`. The rollback is noted.
- `src/lib/server/triage.ts`:
  - A Tier-1 claim sets a lease.
  - `recordProgress()` ("first contact made" or "still with him") renews the lease in one statement, and only while the claim is still his.
  - `sweepTimeouts()` returns every lapsed claim in one statement (`FOR UPDATE SKIP LOCKED`, so a progress write and the sweep can never both win). The returned state is `fallback`, the claim cleared and `timeout_at = now()`, with events `lease_lapsed` (naming the expert) then `fallback`, and audits `ticket.lease_lapsed` + `ticket.returned`.
  - So the backup roster is alerted, `tier1_unclaimed` and `fallback_fired` see the ticket exactly as an unclaimed one, and any expert may claim it again.
  - Claims made before leases existed are covered through `claimed_at`.
  - `returnedFor()` tells the expert his own returns in the addendum's words: "Returned to the queue so he isn't left waiting." Never "failed" or "missed".
- `/expert` (the existing page, so no new screen): "Your claimed tickets", each with "Renew by …" and the buttons First contact made / Still with him, named per ticket for screen readers. The returned notice uses the same line.
**NOT YET RUN:** the Tier-1 tests need a database. CI minutes for the month are spent (3 935 used; the operator's screenshot, 25 Sep). The operator is installing PostgreSQL 16 locally so the whole Tier-1 suite can run on this machine before anything is pushed.
**GUARD:** `tests/tier1/claim-lease.test.ts` (lease on claim; silence → returned, events, audits, re-claimable, expert told; progress renews; non-holder refused; a 20-round progress-vs-sweep race; both detectors fire) + every existing Tier-1 suite unchanged.

## L54 · ST3 signed clinical rules and the production gate (backend) — 25 Sep 2026 (branch `build/st5`, not pushed)

**SPEC:** staff-trust addendum ST3. Every clinical config file gains signature metadata (signedBy, the clinician's registration, signedAt, a hash of the exact content), and any change invalidates the signature. Production refuses to start while any file is unsigned or tampered, the same pattern as AGE_POLICY. Development and demo builds still start and say so. Tests: unsigned fails, tampered fails, valid succeeds.
**BUILT:**
- `src/lib/clinical-signature.js` (plain JS, shared by the server and the tool, so both compute the same hash): the three clinical files are `config/lexicon.v1.json`, `config/triage.v0.json` and `config/gbv.v0.json`. The hash is sha256 of key-sorted canonical JSON without the signature block or status line. The state is `unsigned` / `tampered` (content changed, or an incomplete signature) / `signed`. `checkClinicalRules(mode, sets)` throws REFUSING TO START in `enforce`.
- `src/lib/server/env.ts` runs it at startup beside AGE_POLICY. The new `CLINICAL_RULES_MODE` (`enforce` | `demo`) defaults to enforce in production and demo in development and tests; an unknown value is refused. `clinicalRules()` exposes the state, metadata only, for the staff banner and the proposed "Clinical rules" page.
- `tools/sign-clinical.mjs`: the operator records a clinician's attestation on one file after the clinician has read it; `--check` prints every file's state. The build never signs anything.
- `ci.yml`, `.env.example`, `fly.toml` and `docs/DEPLOY.md` set demo mode, with comments: the prototype runs on CLINICIAN-UNSIGNED rules and is a demo.
**HONEST LIMITS:** a signature here is a recorded attestation, not cryptographic signing (a later decision). The "Clinical rules" page and the staff banner are new screens: proposed, not built (addendum rule 5).
**VERIFIED LOCALLY:** unit 30/30, including `tests/unit/clinical-rules.test.ts` (5) and `tests/unit/clinical-gate-env.test.ts` (3, through the real `env()`: enforce refuses, demo starts and reports unsigned, an unknown mode is refused). All audits pass (store-isolation needs a database). The dev server starts in demo mode: `/help`, `/`, `/signin` and `/api/health` return 200; `/expert` returns 403 when signed out. `node tools/sign-clinical.mjs --check` reports all three files unsigned.

## L55 · First local database run: ST5 green; three Tier-1 tests depended on test order or on a fresh database — 29 Sep 2026

**CONTEXT:** the September CI minutes are spent (3 935 used), so on 29 Sep the operator installed PostgreSQL 16.15 on this machine (the version CI runs) and created the test owner with the synthetic CI credentials. A local runner (scratchpad) recreates the database, then migrates, provisions, seeds, runs every audit (store-isolation included) and runs the whole vitest suite.
**RESULT:** 21 migrations applied (0021 included); all 16 audits PASS, **store-isolation included** (first time outside CI). The first run was **114/114 in 29 files**, including all 5 ST5 claim-lease tests (lease on claim; silence → returned; progress renews; the 20-round race; both detectors), the crisis spine and the L47 backlog test.
**DEFECT (test isolation, found by rerunning):**
1. The crisis-spine tamper test left the audit chain **broken on purpose**. Any suite that later verified the chain (`audit-queue`) failed whenever vitest ran crisis-spine first; vitest orders files by the previous run's results, and CI's order just happened to hide it.
2. The incidents suite's evidence-pack test **depended on that leftover break** and silently returned when the chain was intact: a Tier-1 assertion that could pass without ever running. That is the second hidden skip found (RS3's replay leg in L52 was the first).
3. The monitor's decryption-burst test wrote into a fixed "synthetic past" hour of the append-only audit log, so a rerun found the previous run's rows and the "quiet history" was not quiet.
**FIXED:** the tamper test remembers the row, tampers it, asserts the break and the monitor's alert, then restores it and asserts the chain verifies again. The evidence-pack test makes and restores its own break and has no skip path. The burst test uses a random day in 2001–2009 per run.
**VERIFIED:** 114/114 twice on fresh databases, and **three times in a row on the same reused database**. The runs that failed before now pass.
**GUARD:** `tests/tier1/crisis-spine.test.ts` (restores and re-verifies), `tests/tier1/incidents.test.ts` (own break, no skip), `tests/tier1/monitor.test.ts` (per-run window), and the rerun-on-a-used-database step in the local runner.

## L56 · The whole browser suite passes locally on the production build: 93/93 — 29 Sep 2026 (branch `build/st5`)

**OPERATOR (29 Sep):** "yes, download chromium and run the browser tests." Playwright's Chromium headless shell v1243 (114.6 MiB, from Playwright's own download server) was installed into the local Playwright cache.
**FIRST TRY (dev server): 2 of 6 passed.** The failures were timing, not code: the dev server compiles each module on first request, so the test's click on "I'm not safe right now" or "I'm a professional" landed before the page was interactive. The page snapshots show the screen unchanged after the click.
**PRODUCTION BUILD:** `npm run build` succeeded here for the first time, with a 3 GB heap. On it, the way CI runs: the four changed-area specs passed **6/6** (staff walls, crisis ticket, expert onboarding with MFA, bookings through the claim view), then the **full suite passed 93/93 with 0 skipped**, in 3.9 minutes, on a fresh local database.
**STATE OF `build/st5`:** Tier-1 + unit 114/114, all 16 audits including store-isolation, e2e 93/93 — all on this machine. It has **not** run in GitHub CI, because the September minutes are spent. It merges to `main` on the operator's word.

## L57 · Benchmark register v1.1 filed; gap report against the code — 30 Sep 2026 (branch `build/st5`, docs only)

**OPERATOR (30 Sep):** the state-of-the-art benchmark register v1.1 is the yardstick for later audit units and build instructions. Hold the merge of `build/st5` until GitHub CI can run on 1 Oct, and merge only at a fully green run. Meanwhile, file the register and write a gap report, with no app code changes.
**FILED:**
- `operator/BENCHMARKS_v1.1.md`: the register, verbatim, with a receipt header.
- `docs/benchmarks/gap-report.md`: for each register section, what the build has (a `file:line`, or "none found" with the search), the gap, the owner, and any [LOCKED] conflict. Every cited line was opened before commit.
**[LOCKED] CONFLICTS FLAGGED, NOT RESOLVED (§12.5):**
- Liquid Glass and blur vs flat tonal depth;
- a token-format change vs the interim token authority;
- AI scribes vs the no-model rule.

**OPEN GAPS (found by reading, not by a failing check; each closes only in its own fix loop with a `GUARD:` line under RT1):**
- **G1:** the Gate 0 encrypted offline queue for consent and check-ins was never built. Failed writes are dropped (`src/lib/MockupApp.svelte:132-133`).
- **G2:** axe's `target-size` rule is disabled by default in axe-core 4.13 and the sweep runs the defaults, so SC 2.5.8 is never checked.
- **G3:** the manifest's `icons` array is empty, so the app is not installable.
- **G4:** `src/service-worker.ts:76` types the Police number instead of importing it.

**NOT CHANGED:** no app code, no config, and no test. Recorded in the honesty report §8 item 12.
**AUDITS:** `node scripts/audit/run-all.mjs`: 15 PASS, including ratchet and secret-scan. store-isolation was SKIPPED (no database variables in this shell); it is unaffected by a docs-only change and ran green on 29 Sep (L55).

## L58 · F-001: the Tier-1 crisis-spine test now tests the pre-sort posts actually use; the dead second matcher is removed — 30 Sep 2026 (branch `build/st5`)

**SOURCE:** operator audit plan v3, finding F-001 (`operator/AUDIT_PLAN_v3.md`). It was re-checked in code before any change.
**DEFECT:** `tests/tier1/crisis-spine.test.ts` checked pre-sorting through `triage.presort`, a second, older matcher in `src/lib/server/triage.ts` that only read the English distress list. No post, tool or route ever called it. Every real path uses `presortWith` in `src/lib/lexicon.js`: posts via `posts.ts`, the composer card via `wire.js`, and the red-team tool. So the Tier-1 suite protected dead code, and a break in the real pre-sort would not have failed the crisis-spine test. The GBV suite already drove `posts.presort` for the GBV categories, but nothing drove the **distress** category through it.
**TEST FIRST (RED):** the pre-sort test was rewritten, and three tests were added in the same file:
- the real `posts.presort` flags distress text and ignores ordinary talk;
- **end to end**: a man with crisis-features consent posts distress text → the post is published, exactly one open `distress` review item exists, and help is offered;
- the same post without that consent → published, with no review item. This pins today's consent gate at `posts.ts:118`; whether that gate is intended is an open clinician and lawyer question, noted in the moderator spec;
- a static guard: `triage` exports no `presort`, and no file in `src` other than `lexicon.js` matches against the lexicon's categories.

RED run: 8 passed, and the guard failed as expected.
**BUILD:** removed `presort` and its lexicon import from `src/lib/server/triage.ts`. Its header comment now points to `lexicon.js`. GREEN: 9/9.
**MUTATION CHECK (the plan's U31 idea, by hand):**
1. `presortWith` made to return nothing → **2 tests failed**: the pre-sort test and the end-to-end test. The file was restored with `git checkout` and compared byte for byte.
2. A throwaway `src/lib/zz-mutant.ts` reading `c.categories.distress.en` → **the guard failed**. The file was then deleted.
**FULL LOCAL RUN** (fresh PostgreSQL 16.15, synthetic CI credentials): Tier-1 + unit **117/117** in 29 files (was 114), and all **16 audits PASS**, including store-isolation.
**TYPE CHECK:** `svelte-check` reports 0 errors in `triage.ts`. The repo declares no `@types/node` or `@types/pg`, so every test and tool file carries the same environment-level errors before and after this change. That gap is recorded here and not fixed in this loop.
**NOT BUILT (proposal, STOP):** F-008. A distress review has no outcome today. The proposal is `docs/proposals/distress-review-outcomes.md`.
GUARD: `tests/tier1/crisis-spine.test.ts`

## L59 · G4: the service worker's last-resort text is built from the crisis list, not typed — 30 Sep 2026 (branch `build/st5`)

**SOURCE:** gap report G4 (`docs/benchmarks/gap-report.md`).
**DEFECT:** `src/service-worker.ts` returned a 503 plain-text line with the Police number typed in, when there was no cached card and no network. This breaks CLAUDE.md §2: crisis numbers are imported, never retyped. A correction to `crisis-lines.json` or its overrides would never have reached this line.
**TEST FIRST:** `tests/unit/sw-fallback.test.ts`. RED: the module didn't exist. It asserts:
- the text lists every `tel:` line from `src/lib/generated/crisis-lines.ts`, by its current label and number;
- it lists no web or WhatsApp link, since those need data;
- a guard: `src/service-worker.ts` contains no phone-like digit run.

The guard was run against the old source: it hits `10111`.
**BUILD:** `src/lib/offline-fallback.ts` (pure) builds the text from the generated list. That is the same list as the card, with the label overrides and the operator-approved GBV row, which carries the card's own words "Not yet checked by phone." The worker imports it. The response is now `text/plain; charset=utf-8`.
**What a man sees:** before, one number. Now, seven phone lines. It is plain text, so the numbers are not tappable, same as before. Copy is `⟦COPY-UNREVIEWED⟧`.
**CHECKS:**
- unit 33/33;
- the production build succeeds, and the built `service-worker.js` contains the imported lines;
- audits pass (store-isolation ran green in L58's full run and is untouched here).

GUARD: `tests/unit/sw-fallback.test.ts`

## L60 · G2: the accessibility sweep now checks tap-target size (WCAG 2.2 SC 2.5.8); one target fixed — 30 Sep 2026 (branch `build/st5`)

**SOURCE:** gap report G2.
**DEFECT:** axe-core 4.13 ships its `target-size` rule disabled. `tests/e2e/a11y.spec.ts` ran axe with its defaults, so SC 2.5.8 (24×24 CSS px, or enough spacing) never ran on any of the 53 targets. The honesty report's "axe on every screen" was true, but it did not cover this criterion.
**TEST:** the sweep enables `target-size` on top of every default rule.
**FIRST RUN** (production build, local Postgres) — **FINDING (a11y):** 51 targets clean, 2 not: `home` and the `checkin overlay`, which sits over the home feed. Both were the same node: the post header's author-name button (`p.openMember`). It is bare 15 px text with padding 0, so a short name is under 24 px tall.
**FIX:** a TARGET SEAM in `tools/convert-mockup.mjs` gives that button `min-height:24px;min-width:24px`. Its text, colour and position are unchanged. The seam fails the conversion if the button is ever not found. Regenerated: one line changed in `Phone.svelte`.
**RE-RUN:**
- `a11y.spec.ts` passes: all 53 targets clean, no new `a11y-known` entries;
- `text-spacing.spec.ts` passes.

**STILL NOT CHECKED BY MACHINE:** the CLAUDE.md §9 floor of 48 dp is stricter than SC 2.5.8's 24 px. Inputs and send buttons (44 px) and toggles (48×28) in the generated screens meet 2.5.8 but not 48 dp. That is a design change for the operator, not a defect under the WCAG check.
GUARD: `tests/e2e/a11y.spec.ts`

## L61 · G1: the encrypted offline queue the Gate 0 storage policy promised — consent changes and check-ins are kept, never dropped — 30 Sep 2026 (branch `build/st5`)

**SOURCE:** gap report G1. The promise is `docs/gate0/05-device-storage-policy.md:11-12,28`, approved at Gate 0.
**DEFECT:** the approved policy said consent changes and check-ins are queued, encrypted, on the phone and "sync when connectivity returns". In the code they were sent once, and a failure was dropped silently (`src/lib/MockupApp.svelte`, `.catch(() => {})`). So a switch could show "on" while the server held no record.
**BUILD:**
- `src/lib/offline-queue.js`:
  - an IndexedDB queue;
  - each item is AES-GCM encrypted with a fresh IV, using a non-extractable WebCrypto key stored beside it;
  - only `/api/consent` and `/api/checkin` can be queued (`QUEUEABLE`). The crisis path is never queued.
- **Flush:** runs on app open when signed in, and on the browser's own `online` event. There is no polling and no reliance on Background Sync.
  - Items are sent oldest first, and each is deleted once the server has answered it, whether accepted or definitively refused.
  - A network failure, a 5xx or a 401 stops the flush and keeps the remaining items in order.
  - Unreadable items are dropped, never resent.
- `MockupApp.svelte`:
  - consent and check-in writes go through `saveOrQueue` (12 s timeout, the same as every call). No signal, a timeout or a 5xx queues the write and shows a panel: "Saved on this phone, not sent yet — no connection…". If the browser refuses storage, the panel says "Not sent" instead.
  - On open, the flush runs **before** the switches are restored, so the switches show the server's state after his offline changes arrived, not before.
  - Log-out and account deletion also delete the queue database and its key.
- **Server:**
  - `/api/checkin` accepts an optional `queuedSeconds`, validated as an integer between 0 and 1 year. The bound is an input-sanity limit, not a clinical value.
  - A queued check-in is stored with `source = 'offline_queue'` and `derived_from = 'queued on device Ns'`, using the provenance columns that already existed.
  - An escalating mood is routed **exactly** like a live one, and its ticket's `created` event carries `queuedSeconds`, in the clinical store only, never the audit log. A human therefore never mistakes an hours-old check-in for a live one.
  - Consent is checked on arrival: withdrawn since → refused, nothing stored, no ticket.

**OPEN (clinician):** should a check-in that waited offline for hours still reach the human queue, or be marked or held differently? The build routes it as today and shows its age; it does not decide.
**OPEN (copy):** the two panel lines are `⟦COPY-UNREVIEWED⟧`.
**LIMITS, stated plainly:**
- The encryption keeps the values unreadable in the browser's files, backups and the storage view. It does **not** protect against someone using the unlocked phone: any script on this origin can use the key.
- Consent and check-in times are the server's arrival time. The phone's clock is not trusted; only how long the item waited is recorded, and only for check-ins.

**TESTS:**
- Server — `tests/tier1/offline-queue.test.ts`, 5 tests. They were written after the server change, not before, so each was proved by mutation: making the server ignore `queuedSeconds` fails 2 of them.
- Phone — `tests/e2e/offline-queue.spec.ts`, 3 tests:
  - consent offline → the panel shows, the queue holds ciphertext only (no purpose words readable), the server does not have it yet, and the next open with signal delivers it;
  - check-in offline → not sent while offline; the browser's `online` event delivers it with no reload;
  - log-out wipes the queue database.

  Mutation check: the app telling him "saved" without queueing fails all 3.

GUARD: `tests/e2e/offline-queue.spec.ts`
GUARD: `tests/tier1/offline-queue.test.ts`

## L62 · A dropped database connection crashed the whole server: every pool now handles it — 30 Sep 2026 (branch `build/st5`)

**FOUND:** in a local e2e log on 30 Sep. Two local runs had overlapped on one database; that was my process error, recorded below. One run's reset ended the other server's idle connections, and PostgreSQL said "terminating connection due to administrator command". The next log lines were `Unhandled 'error' event` and then the Node process exited.
**DEFECT:** `src/lib/server/db.ts` created one `pg.Pool` per store and never listened for its `error` event. node-postgres emits that event when the server ends an **idle** pooled connection, which is exactly what a database restart, failover or `pg_terminate_backend` does. Unheard, Node treats it as fatal.

The effect in production: any Postgres restart while the app was idle would take down every page except the cached help card, **and the Tier-1 sweep and broadcast**. It never showed up in CI because no CI step restarts the database under a running server. Game day's "database unreachable" drill starts the server pointed at a dead address (`tools/gameday.mjs:64`), so it never has an open connection to lose.
**TEST FIRST:** `tests/tier1/db-pool-drop.test.ts`. The owner terminates the operational pool's idle backend, the way a restart would. RED reproduced the crash: "error: terminating connection due to administrator command". The test checks that:
- every configured store pool has an `error` listener;
- the drop is counted;
- the next query succeeds on a new connection;
- the monitor's `background_failures` detector carries the count.
**BUILD:**
- `db.ts`: each pool logs `db_connection_dropped` with the store name and error code only (never a query, parameter or row), and counts it as a new fail-open counter in `metrics.ts`. The pool already discards the dead client and reconnects on the next query.
- `background_failures` in `monitor-core.js` and `config/monitor.v0.json` includes the count, so a person reviews it. This is investigative and decides nothing.
- The existing unit test's expected summary gains the new field.
**PROCESS DEFECT (mine):** I started a second local run while one was still running in the background. Both reset the same local database, and one run lost a test to the other's reset. Nothing reached the repo. The runs are now strictly one after another: one background command, and nothing touches the database until it reports. The local runner scripts are scratchpad tools, not part of the repo.
GUARD: `tests/tier1/db-pool-drop.test.ts`
**AUDIT CAUGHT ONE STEP:** the first clean run failed `monitor-boundary`. The new alert key `dbConnectionsDropped` wasn't on the whitelist of keys the monitor may put in an alert. That whitelist is what keeps anything identifying out. The key is a count, so it was added (`scripts/audit/monitor-boundary.mjs`). The guard worked as designed.
**CLEAN LOCAL RUN for L59–L62** (fresh PostgreSQL 16.15, production build, runs strictly one after another):
- e2e **96/96**: the 93 before, plus the 3 offline-queue tests;
- Tier-1 + unit **127/127** in 32 files;
- all **16 audits PASS**, including store-isolation;
- 0 `db_connection_dropped` and 0 unhandled errors in the server log.

Not yet run in GitHub CI; that happens on 1 Oct.

## L63 · The page CSP now has a default-src and names every resource type — 30 Sep 2026 (branch `build/st5`)

**SOURCE:** gap report §7.
**FINDING:** `svelte.config.js` set `script-src 'self'`, `object-src`, `base-uri` and `frame-ancestors`, but no `default-src`. Every other resource type was unrestricted: images, connections, fonts, workers, manifest and form targets.
**TEST FIRST:** `tests/e2e/csp.spec.ts` visits all 46 non-staff targets. It asserts:
- the header carries `default-src 'self'` and `script-src 'self'`, and never `'unsafe-inline'` for scripts;
- no screen fires a `securitypolicyviolation` event.

RED: the header had no default.
**BUILD:** `default-src 'self'`, plus `'self'` for img, font, connect, worker, manifest and form-action. `style-src 'self' 'unsafe-inline'`, because the design is about 600 inline `style` attributes from the converted mock-up. CLAUDE.md §4 forbids unsafe-inline for **scripts**; scripts keep `'self'` and SvelteKit's nonce. No third-party host is allowed anywhere.
**MUTATION:** `style-src 'self'` without unsafe-inline makes the spec fail on the first screen (`style-src-attr inline`). So the listener really catches violations.
**NOT COVERED:** the staff pages signed in (the a11y sweep visits those), and `/help` and `/api/verify/credentials/[id]`, which set their own headers.
GUARD: `tests/e2e/csp.spec.ts`

## L64 · CI supply chain: actions pinned to commits, read-only by default, runtime dependency audit — 30 Sep 2026 (branch `build/st5`)

**SOURCE:** gap report §6/§7; benchmark register (OpenSSF Scorecard pinned-dependencies and token-permissions; OWASP Top 10:2025 A03); audit plan U15 (how trustworthy the CI evidence is).
**FINDING:**
- `actions/checkout@v4` and `actions/setup-node@v4` were movable tags;
- `permissions: contents: write` was set for the whole workflow;
- no dependency audit ran in CI (the Dockerfile skips it with `--no-audit`).
**TEST FIRST:** `scripts/audit/ci-pins.mjs`, added to `run-all`. It fails on:
- any `uses:` not pinned to a 40-character SHA;
- write at workflow level;
- a missing `npm audit --omit=dev` step.

RED: 4 failures.
**BUILD:**
- Both actions pinned to the commits their `v4` tags pointed at on 30 Sep (`git ls-remote`: both `v4` = `v4.4.0`), so what runs does not change.
- The workflow default is `contents: read`; `contents: write` sits on the one job, for its results-publishing step.
- New `depaudit` step: `npm audit --omit=dev --audit-level=moderate`, logged and in SUMMARY and the gate. Runtime dependencies: 0 advisories today. The known low (`cookie` via SvelteKit) is dev-side.
**VERIFIED HOW:** the audit passes, and the edited regions were read with whitespace shown. **No YAML parser is installed here**, so syntax is proven only when CI runs on 1 Oct.
GUARD: `scripts/audit/ci-pins.mjs`

## L65 · Backup/restore: a drill that proves a restore is whole, and a runbook — 30 Sep 2026 (branch `build/st5`)

**SOURCE:** gap report §9 (no backup, point-in-time recovery or restore test anywhere). Data-Lifecycle: "a backup that has never been restored is a hope, not a control".
**BUILD:** `tools/restore-drill.mjs`: `pg_dump -Fc`, then `pg_restore` into a separate `<db>_restore_drill`. It proves:
- every table in the 6 schemas has an equal row count and md5 content fingerprint;
- `audit.verify_chain()` returns NULL;
- the clinical credential is still refused the operational store;
- the audit log's 3 protective triggers are present and enabled, and a real UPDATE is refused when the log has rows.

It then drops the copy and the dump. It only reads the source.

`docs/runbooks/backup-restore.md` covers:
- the drill;
- **the field-encryption key is not in any backup**: back it up separately, and note rotation is not built;
- a host table the operator fills from the host's own documentation (all `⟦NEEDS-SOURCE⟧`, since nothing is claimed about the provider);
- deletion vs old backups, a lawyer item.
**FIRST RUN FOUND TWO FLAWS IN MY OWN TOOL:**
1. The report's "every table" line matched the word "missing" inside a different failure.
2. On a freshly reset database the audit log was empty, so the UPDATE check proved nothing. An UPDATE of zero rows fires no row trigger.

Both fixed: separate table-failure tracking, and a trigger check plus a real UPDATE only when rows exist.
**RESULT** on a full database (right after a Tier-1 run): 34 tables and 4,130 rows compared, 1,386 of them audit rows. Every check is **PASS**. Dump 283 KB in 1.5 s, restore 0.6 s (this laptop). Report: `docs/demo/restore-drill.md`.
**NOT PROVEN:** that the production host backs up, keeps backups, or restores at real size. See the runbook.

## L66 · A consent breach introduced by G1, caught before any push: a man with Crisis features OFF could raise a ticket in the start-up window — 30 Sep 2026 (branch `build/st5`)

**FOUND:** investigating an e2e failure in the L63–L65 run. The failing test was L67's race, below. Reading the start-up code for it showed this one.
**DEFECT (mine, L61 / commit 4c7c3f2, never pushed):** G1 put `await flushQueue()` between `signedIn = true` and restoring his real switches from the server. The design's default switches have Crisis features **on** (`src/lib/mockup/logic.js:60`). So for as long as the phone's storage took, the app believed he was signed in **and** consenting. A man who had switched Crisis features **off**, pressing "I'm not safe right now" in that window, raised a Tier-1 ticket about himself. That is processing without his consent.

`main` (before G1) set both together and had no such window.
**TEST FIRST:** `tests/e2e/crisis-ticket.spec.ts`, "consent OFF + slow phone storage". IndexedDB is made to answer after 3 s; a consent-OFF man presses in that window; there must be no request. On the committed code it **fails**: received 200, a ticket was raised.
**FIX:** `src/lib/MockupApp.svelte` restores his switches immediately after the session check. The queue flushes afterwards, and if it delivered anything, the switches are fetched again. The test passes.
GUARD: `tests/e2e/crisis-ticket.spec.ts`

## L67 · "I'm not safe" pressed before the sign-in check answered sent no ticket: the ticket decision now waits for it, the numbers never do — 30 Sep 2026 (branch `build/st5`)

**FOUND:** the e2e run after L63–L65: "signed in with Crisis features on: numbers at once AND a Tier-1 ticket" received no request (null).
**My first diagnosis was wrong.** I blamed G1's flush ordering, and the test I wrote to prove it passed on the old code. The design's default switches are already on, so switch timing could not have stopped this ticket. The real cause: `signedIn` is false until `/api/me` answers.
**DEFECT (pre-existing, before G1):** the A7 handler (`src/lib/mockup-runtime/wire.js`) read `signedIn` at the moment of the press. A man who opened the app and pressed within the first moment got the numbers, correctly, and silently no ticket. Whether the test saw it depended on timing.
**TEST FIRST:** "pressed before the sign-in check answers". `/api/me` is held back 1.5 s so the press always lands in the window. The numbers must be visible at once and the ticket must still go. On the committed code it **fails**: received null.
**FIX:**
- The host gains `whenSessionKnown(fn)`: it runs `fn` once the start-up `/api/me` has answered, at once if already answered, and also when the check fails (no signal → treated as signed out, numbers only).
- A7 calls `goHelp()` first, then decides the ticket inside `whenSessionKnown`, reading his switches **as they are then** (`logic.state`, not the stale render snapshot).
- The numbers never wait. The ticket may wait up to the check's 12 s timeout.
**RESULT:** crisis-ticket.spec 5 tests × 3 repeats = 15/15 on the fix; on the committed code, both new tests fail.
GUARD: `tests/e2e/crisis-ticket.spec.ts`
**CLEAN LOCAL RUN for L63–L67** (fresh PostgreSQL 16.15, production build, runs strictly one after another):
- e2e **99/99**: the 96 before, plus the CSP spec and 2 new crisis-ticket tests;
- Tier-1 + unit **127/127**;
- all **17 audits PASS**, including the new `ci-pins` and store-isolation.

Not yet run in GitHub CI.

## L68 · Test effectiveness (audit plan U31): 20 deliberate faults in safety-critical code, 20 caught — 30 Sep 2026 (branch `build/st5`)

**BUILD:** `tools/mutation-check.mjs`, hand-rolled; no mutation-testing dependency (§12.3). It injects ONE plausible bug at a time into the crisis path, authorisation, consent, deletion and encryption:
- `triage.ts`: T1–T7;
- `authz.ts`: A1–A3;
- `identity.ts`, `checkin.ts`, `posts.ts`, `lexicon.js`: C1–C5;
- `rights.ts`: R1–R3;
- `crypto.ts`, `checkin.ts`: E1–E2.

For each, it runs 10 Tier-1 files against the local database and restores the file.

Safety: it refuses to run on uncommitted target files, restores on exit or interrupt, and requires a green baseline.
**RESULT:** baseline green; **20 of 20 killed**; `git status` clean afterwards. Report: `docs/demo/mutation-report.md`.
**LIMITS:** it proves these 20 faults are caught, not that the tests are complete. Browser-level guards are not mutated here: CSRF, headers, and the A7 consent read (pinned by `tests/e2e/crisis-ticket.spec.ts`). Nor are database-level guards: the audit chain and store isolation, which have their own tests and audits.

## L69 · U4 database half: the live role × privilege matrix, now a standing audit — 30 Sep 2026 (branch `build/st5`)

**SOURCE:** audit plan v3 U4. Permissions are read "from the live Postgres catalogue … including the monitor's column-level grants".
**BUILD:** `scripts/audit/db-grants.mjs`, registered in `run-all` as the 18th audit. It needs `PG_URL_OWNER`; without it, it reports SKIP, never PASS.
- It reads only, from the catalogue: effective privileges (inherited included) for all six store login roles, on every table and view in the six schemas, plus column grants.
- It flags cross-store access, any write-type privilege on `audit.log`, TRUNCATE/REFERENCES/TRIGGER, PUBLIC grants, SECURITY DEFINER functions and who may run them, and dangerous role attributes.
- Every flag must match an **expected** entry that carries its reason, or the audit fails.
- It writes `docs/audit/U4-db-grants.md`.
**RESULT:** 39 role×relation rows, 5 flags, all judged intended:
- the monitor's column-only reads on `clinical.crisis_tickets`, `clinical.ticket_events`, `operational.on_call` and `analytics.events` (each cited to `0011_monitor.sql` and its detector);
- `monitor.audit_chain_broken_at()` as a security-definer function, executable only by the monitor role.

`mcsa_au` holds only SELECT and INSERT on `audit.log`. No app role has superuser, createrole, createdb or bypassrls. Nothing is granted to PUBLIC.
**FIRST RUN:** 1 flag was not on my first expected list: the monitor's `SELECT(at,event,props)` on `analytics.events`. Read against the migration, it is intended (`0011_monitor.sql:42`, used at `monitor-core.js:106`), and it was added with that reason. The audit made me look rather than assume.
**MUTATION:** `GRANT SELECT ON clinical.checkins TO mcsa_op_role` → FAIL ("cross-store: mcsa_op … on clinical.checkins"). Revoked → PASS.
**LIMIT:** this is the database half. The application half (which route requires which role) remains `scripts/audit/staff-authz.mjs` and `tests/tier1/staff-authz.test.ts`, plus the A1–A3 mutants in L68.
GUARD: `scripts/audit/db-grants.mjs`

## L69b · db-grants' expected list was too loose; now exact — 30 Sep 2026 (branch `build/st5`)

**FOUND BY:** the automatic security review of commit 3b70bdd. It reported three "allowlist-semantic-escape" findings in `scripts/audit/db-grants.mjs`.
**DEFECT (mine):** L69's expected list used patterns that were broader than what they excused:
- `SELECT\(.*\)` on the ticket tables would have accepted the monitor reading `content_enc`, `raised_by` or `claimed_by`;
- `(SELECT|SELECT\(.*\)) on … audit\.log` would have accepted a full-table read of the audit log, including actors and meta;
- `security definer: (audit|monitor)\.` would have accepted any new definer function, even one executable by PUBLIC.

A guard with a hole that shape is worse than none, because it reports green.
**FIX:** every expected entry is now the **exact** flag text, compared for equality, never a pattern. The entries name the exact columns, the one function and its one permitted caller (the monitor login, read from the environment). The audit-log alternative was removed, because no such grant exists.
**PROOF** (local database, each grant reverted after):
- `GRANT SELECT (content_enc) ON clinical.crisis_tickets TO mcsa_mon_role` → **FAIL** (the old patterns passed it);
- `GRANT EXECUTE ON FUNCTION monitor.audit_chain_broken_at() TO PUBLIC` → **FAIL** (the old patterns passed it);
- restored → PASS: 5 flags, 0 unexpected.
GUARD: `scripts/audit/db-grants.mjs`

## L70 · CI found what this laptop could not: the post reaction row squeezed its emoji buttons below 24 px — 1 Oct 2026 (branch `build/st5`)

**FOUND BY:** GitHub CI run 36798815196, the first run of `build/st5` (41ec11f). Every step was green except e2e: 98 passed, 1 failed. **DEFECT:** `tests/e2e/a11y.spec.ts` found `target-size` (SC 2.5.8) failures on 3 nodes on `home` and the `checkin overlay`: `div:nth-child(3) > div:nth-child(4) > button[style-hover="background:#F0E8DE"]:nth-child(5)`. Those are the 30×30 emoji buttons in a post's reaction row.
**NOT REPRODUCIBLE HERE.** Four attempts all stayed green on Windows Chromium:
1. CI's exact seeds;
2. wider text (WCAG letter and word spacing);
3. 300 px and 280 px viewports;
4. the full suite with 2 workers, as CI's default parallelism runs it.

**FINDING (process):** my local runner seeded less than CI (no `seed-gbv-demo.mjs`). It now matches. That was not the cause here, but it was a real gap between local and CI.
**CAUSE (reasoned, not observed):** a 30×30 button can only measure under 24 px if the browser shrinks it. In this row (`display:flex`, no wrap, buttons that may shrink, then "Sticker" and a nowrap "request a rally" button), flex shrinking on overflow is the one way that happens. CI's Linux font metrics and feed contents make the row overflow there; they never did here.
**FIX:** a TARGET seam in `tools/convert-mockup.mjs`, failing the conversion unless exactly one emoji row is found. The row may wrap (`flex-wrap:wrap;row-gap:6px`) and each emoji button is `flex-shrink:0`, so it keeps its 30×30 box at any width, font or content. Regenerated: exactly 2 lines changed in `Phone.svelte`.
**LOCAL:** e2e 99/99, Tier-1 + unit 127/127, all 18 audits PASS. **Only CI can show the fix works on Linux.** The next run is the proof, and its result is recorded below when it lands.
GUARD: `tests/e2e/a11y.spec.ts`
**CI RESULT (1 Oct):** run 36801515541 on `cf0768a`: **every step success**. e2e 99/99, with `home` and the `checkin overlay` clean, so the fix works on Linux. Tier-1, all 18 audits, load and game day all passed.
**MERGED:** `main` fast-forwarded `e26f6ed → cf0768a` (the exact tested SHA) and pushed; tag `checkpoint-2026-10-01`. As the operator decided on 30 Sep: one push, merge only at a fully green run. It took two runs: the first found L70.

## L71 · Slow- and bad-network tests (operator brief, 1 Oct): numbers first on 3G, through a dropped link; the first network report — 1 Oct 2026 (branch `build/st5`)

**SOURCE:** the operator's brief "slow- and bad-network tests (low-data reality)", 1 Oct. Scope: one config file, one test file and one report; no production code, no new dependency.
**FACTS RE-CHECKED against HEAD (the brief was written against 0b0dd837).** Accurate, with **two mismatches, reported**:
1. `Network.emulateNetworkConditions` is **deprecated** in the installed protocol (Playwright 1.63, `protocol.d.ts:12677`). The test uses its named replacements, `Network.emulateNetworkConditionsByRule` and `Network.overrideNetworkState`, with the old call as a recorded fallback. The report shows the new pair ran.
2. The F-009 line numbers moved: `wire.js:458`, now inside `whenSessionKnown` since L67; `MockupApp.svelte:203`; the 12 s abort at `:62`. The behaviour is unchanged: the ticket is still fire-and-forget.

Also recorded: CDP `packetLoss` is WebRTC-only, so web-traffic loss can't be emulated in-browser (see `tools/netem.md`).
**BUILT:**
- `config/network-profiles.v0.json`, verbatim from the brief: `lighthouse-3g` sourced; `harsh` all `null` → NEEDS-SOURCE.
- `tests/e2e/slow-network.spec.ts`, Chromium, serial, one CDP session per page so no other test is throttled. It reads numbers from `docs/extracted/crisis-lines.json` and never reuses `EXPECTED_TELS`. A profile with any null skips with "harsh profile NOT RUN — needs sourced values".
- A CI line copying `test-results/network-report.json` into the published results, guarded.
- `tools/netem.md`: documentation only, with the places it is unreliable (IPv6 filters, WSL2 kernel modules, loopback ≠ a mobile link, check the `dropped` counter).

**SERVICE-WORKER ANSWER (measured, not assumed): NOT throttled.** Under a 3,000 ms probe, a request the page makes directly took **3,010 ms**; a navigation the worker serves network-first took **33 ms**. So the worker's own fetches (navigations it serves, its precache) run at full speed in these tests. Those timings are **optimistic** against a real slow link, as the report's caveats and the spec header say.
**HARD CHECKS** (lighthouse-3g), all pass:
- a cold `/help` shows all 6 lines as their links;
- "I'm not safe right now" shows the numbers **7–15 ms** after the tap;
- with the link dropped mid-request, the numbers stay, and no on-screen text claims help was sent. This is checked against English phrases only; the 4 other languages are **unchecked**.

**FIRST REPORT** (this laptop, lighthouse-3g; no budgets, the operator sets them):

| Page | Visible | Bytes to visible | Fully loaded and quiet | Bytes to fully loaded |
|---|---|---|---|---|
| `/help` cold | 311 ms | 2,019 B | 708 ms | 2,019 B |
| `/` first visit | 375 ms | 6,689 B | **5,469 ms** | **896,563 B** |
| `/?screen=home` signed in (shell from the worker) | 172 ms | 0 B | 1,057 ms | 2,535 B |

- After "I'm not safe": the numbers took 7 ms, and the **Tier-1 ticket arrived within 12 s: yes**.
- **Worth the operator's eye:** a first visit fetches about **0.9 MB** over the page's own requests, and takes 5.5 s on 3G before the app is usable. The service worker's precache comes on top and is not counted. The help card is 2 KB.

**FLAKE GUARD:** the new spec × 5 = **25/25 passed** (20 harsh skips).
**F-009 (open, for the operator; not fixed here):** the "I'm not safe" ticket is fire-and-forget with no retry or queue, so on a bad link it can be lost silently. The numbers still show, and nothing promises contact. Here, on 3G with no loss, it arrived. Under real loss it is untested, since it needs netem. Its fix touches the crisis path, so it needs its own brief, written test first.
GUARD: `tests/e2e/slow-network.spec.ts`
**LOCAL RUN:** e2e **104 passed, 4 skipped** (the 99 existing, plus 5 new; the 4 skips are the unsourced `harsh` profile). Tier-1 + unit 127/127. All 18 audits PASS, including `ci-pins` after the workflow edit.
**CI RESULT (1 Oct):** run 36803667284 on `45d4804`: **every step success**. e2e 104 passed, 4 skipped (harsh). **Merged:** `main` fast-forwarded `cf0768a → 45d4804`.
**CI's network report (Linux runner), lighthouse-3g:** it agrees with the laptop.
- The service worker is **not throttled**: 3,003 ms direct against 20 ms worker-served.
- `/help` cold: visible 215 ms, 2,019 B.
- `/` first visit: visible 400 ms; settled **5,437 ms / 897,251 B**.
- Home signed in: settled 1,054 ms, 4,445 B.
- Numbers 4 ms after "I'm not safe"; the ticket arrived within 12 s.

## L72 · Operator decisions, 1 Oct: late offline check-ins still escalate; AI allowed off the crisis path behind a legal gate; dependencies approved — 1 Oct 2026 (branch `build/st5`)

**OPERATOR (1 Oct), quoted:**
- "offline check-in that waited for hours should still ecalate";
- "approve dependency addition";
- "add AI without compromising irreproachable ethics and legality and accuracy standards".
**RECORDED:** `operator/OPERATOR_AI_v1.md`. It holds the operator's words, the choices made on 1 Oct (the moderator assistant first, Claude behind a legal gate, staff-only passkeys) and the rules that stay binding: CLAUDE.md §2's crisis-path lock, Decision Record line 507, AI never on the distress queue, POPIA s71, legality before data, measured accuracy, labelled output.
**LATE CHECK-INS:** the code already routes a late one as usual, with its age (L61), so there is no code change. The open item closes as an operator decision; the honesty report recommends a clinician's confirmation.
**DEPENDENCIES** (approved with the 1 Oct plan, each pinned and audited when added):
- `@simplewebauthn/server` and `@simplewebauthn/browser`, for staff passkeys;
- `@anthropic-ai/sdk`, for the moderator assistant.

The SBOM needs no dependency: npm's own `npm sbom`.
**NOT YET CHANGED:** the honesty report's "no model reads user content" and the demo script's "there is no AI" are still true today. They change in the same commit that adds the AI, so the records never claim ahead of the code.

## L73 · SBOM on every CI build — 1 Oct 2026 (branch `build/st5`)

**SOURCE:** gap report §6 and the benchmark register (SBOM on every build).
**BUILD:** a new CI step `sbom`, `npm sbom --sbom-format cyclonedx --omit dev`. It needs no extra tool. It is published as `sbom.cdx.json` with the run's results and is in SUMMARY and the gate. `scripts/audit/ci-pins.mjs` now also fails if the step disappears.
**CHECKED LOCALLY:** CycloneDX **1.5** (what npm emits; the register names 1.7 as the newest), 36 runtime components.
**LIMIT:** it lists what ships. It does not sign or attest anything; SLSA provenance is not built.

## L74 · Passkeys for staff, beside the 6-digit code — 1 Oct 2026 (branch `build/st5`)

**OPERATOR (1 Oct):** dependencies approved; passkeys for staff only. Members wait for the shared-phone review (U26): a passkey synced to a Google or Apple account could link a member to that account.
**DEPENDENCIES:** `@simplewebauthn/server` 14.0.3 and `@simplewebauthn/browser` 14.0.0, pinned exactly. `npm audit --omit=dev`: 0. Key-person risk: one maintainer.
**BUILD:**
- Migration `0022_webauthn.sql` (operational store, rollback noted): credentials (public key only, counter, transports) and single-use challenges that expire after 5 minutes.
- `src/lib/server/passkeys.ts`. Every cryptographic check is the library's. The module adds:
  - a challenge consumed with `DELETE … RETURNING`;
  - a credential that answers only for its own account;
  - an atomic, forward-only counter;
  - **user verification required**;
  - sessions rotated on enrol;
  - an audit log with event names only.
- Four endpoints: enrolment under `src/routes/api/passkeys/register/` (staff, now covered by `staff-authz`, 15 files) and sign-in under `src/routes/api/passkeys/signin/` (before a session exists, like `/signin`). Sign-in reuses the pending-sign-in token and the code's failure budget (L51).
- A passkey **or** a code now satisfies the second factor everywhere: the `auth.ts` session and sign-in queries, and `mfa.ts hasMfa`. `hasTotp` is new.
- `/mfa` offers a passkey first and keeps the code, which also works without JavaScript. `/mfa/enrol` offers a passkey or an authenticator app. Copy is `⟦COPY-UNREVIEWED⟧`.
- `src/lib/passkey-client.ts`: every request has a 12 s timeout.

**TESTS:**
- `tests/tier1/passkeys.test.ts`, 7 tests:
  - single-use and expiring challenges;
  - a passkey answers only for its owner;
  - no passkey means no options;
  - a passkey alone is a second factor (hasMfa, the session, no passphrase-only sign-in);
  - registration options exclude existing passkeys and require user verification;
  - the audit log holds no challenge or credential id.
- `tests/e2e/passkeys.spec.ts`, 3 tests with Chromium's **virtual authenticator**, so every ceremony is real:
  - add a passkey, then sign in with it, with the code still offered, and **an old signed answer replayed against a new challenge is refused**;
  - a passkey alone, with no code form offered;
  - a member is refused (403).
- The a11y sweep now includes `/mfa/enrol` signed in: clean.

**FOUND BY THE TESTS, before commit — DEFECT (mine):** my edit to `auth.ts` put a comment after the SQL string and swallowed the comma. `query(sql, [handle])` became `query(sql[handle])`, so passphrase sign-in would have broken for everyone. The Tier-1 test "a passkey alone counts…" failed with "Client was passed a null or undefined query". Fixed.
**MUTATION:** challenges not consumed (SELECT instead of DELETE) → the single-use test fails. Restored.
**LOCAL RUN:** e2e **107 passed, 4 skipped** (harsh). All 18 audits PASS. Tier-1 + unit **134/134** on a re-run; the first run had one timeout, see L74b.
GUARD: `tests/tier1/passkeys.test.ts`
GUARD: `tests/e2e/passkeys.spec.ts`

## L74b · A Tier-1 timeout on slow hardware is not a code finding: the database suites get a 20 s limit — 1 Oct 2026

**FINDING:** in L74's full local run, `tests/tier1/notifications-learn.test.ts` ("a reaction leaves ONE Rooms line…") hit Vitest's **5 s default at 5,032 ms**. Re-run alone 3 times and the full suite once, it passed well under the limit every time. Files already run one at a time, so this was a slow moment on this laptop, not contention between suites. The suites sign accounts up with argon2id, which is deliberately slow.
**FIX:** `testTimeout: 20_000` in `vite.config.ts`, with the reason. A genuinely hung test still fails; a slow machine no longer raises a false alarm that could block a merge.
GUARD: `vite.config.ts`

## L75 · The first AI: a moderator assistant on reported posts, behind a legal gate, never near the crisis path — 1 Oct 2026 (branch `build/st5`)

**OPERATOR (1 Oct):** "add AI without compromising irreproachable ethics and legality and accuracy standards". First feature: the moderator assistant (spec M10). Claude, behind a legal gate. Recorded in `operator/OPERATOR_AI_v1.md`.
**WHAT IT IS:** on `/moderate`, a reported **post** gets an "Ask for an AI suggestion" button. A moderator presses it, and **only then** is anything sent. The answer is labelled "AI suggestion — check it. You decide." It gives a category, "it would remove / keep / not suggest either way", a one-line reason and an optional draft note. The moderator's decision form is unchanged: the AI decides nothing (POPIA s71). Afterwards `followed` records whether the decision matched.
**THE GATE:** `AI_MODE` is `off` (the default everywhere: `.env.example`, `fly.toml`), `synthetic` or `live`.
- `synthetic` sends **only** posts flagged `is_demo`. It is used in CI and locally, with the deterministic **test provider**, which is NOT a model, needs no key, costs nothing and makes no network call.
- `live` **refuses to start** unless `config/ai-governance.v0.json` carries a complete, intact lawyer's attestation (the same canonical-hash format as the clinical rules) **and** all five legal references: the s72 basis, the s21 operator agreement, the PIA, the privacy-notice update and the provider's data retention.
- `live` also refuses the test provider.
- The privacy-centre line is required by the gate, rather than written by the build now, because no member's content can be processed until then.

**WHAT IS SENT:** the reported post's text only. Not the handle, any id, the room (support rooms imply health), the reporter, or the reporter's own words. Narrower than the plan, which had the report reason: that is the reporter's free text.
**NEVER** (each enforced):
1. Posts the keyword pre-sort flags for distress or GBV are never sent, in any mode. The same `lexicon.js` the posts use runs first. The lexicon misses some distress (F-007), so the prompt also says a post about personal struggle is never a reason to remove.
2. Member and DM reports are never sent.
3. `scripts/audit/ai-boundary.mjs`, the 19th audit:
   - any AI client imported outside `src/lib/server/ai/` fails the build;
   - any importer of that folder other than `/moderate` fails it;
   - the folder may not touch triage, check-ins, crypto, rights, identity, DMs, mentor code or any clinical table or pool;
   - it must keep the pre-sort.
4. Fail-open: no key, an error, a refusal, a timeout (20 s) or an over-long answer all give "No AI suggestion. Decide as usual."
5. No content in logs or the audit log: `moderate.ai_suggested` carries ids and a status only, and errors log their class only.
6. Suggestions live in `operational.ai_suggestions` (migration 0023, rollback noted). They hold no post text, handle or reporter. A CHECK keeps skipped and unavailable rows empty. Retention is a LEGAL-UNSIGNED row in `config/retention.v0.json`.

**THE CALL:** `src/lib/server/ai/prompt.js`, one module shared by the app and the evaluation, so the prompt cannot drift. It uses `client.beta.messages.parse` with a Zod output format, `claude-opus-5-5`, `effort: low`, `max_tokens` 4000, the **server-side refusal fallback** (`fallbacks: "default"`, beta `server-side-fallback-2026-07-01`, enabled by default per the Claude API reference), and checks `stop_reason` before reading. The post is wrapped as untrusted data, and the system prompt forbids following instructions inside it.
**DEPENDENCY:** `@anthropic-ai/sdk` 0.131.0, pinned (approved 1 Oct). `npm audit --omit=dev`: 0.
**TESTS:**
- `tests/unit/ai-gate.test.ts`, 6 tests, written alongside the gate, not before:
  - the shipped file is unsigned and live refuses;
  - off and synthetic start;
  - a full sign-off starts;
  - an edit after signing voids it;
  - a missing legal reference refuses;
  - live with the test provider refuses.
- `tests/tier1/ai-moderation.test.ts`, 9 tests, real database, with a SPY provider that records exactly what would be sent:
  - off sends nothing;
  - synthetic never sends a real post;
  - distress and GBV posts are never sent;
  - member and DM reports are never sent;
  - **exactly the post text is sent**;
  - nothing is decided or hidden by the AI;
  - `followed` is recorded;
  - fail-open;
  - an ids-only audit.
- `tests/e2e/ai-assist.spec.ts`: a moderator asks on a synthetic post and sees the labelled answer with his decision still his; a real post shows "only looks at demo content"; he decides as usual.

**MUTATIONS:**
- remove the distress screen-out → 2 Tier-1 tests fail;
- `ai-boundary` with the help route importing the SDK → FAIL;
- `ai-boundary` with the AI folder calling `getPool('clinical')` → FAIL.

All restored.
**FOUND BY THE E2E BEFORE COMMIT:** the suggest form posted to `?/suggest` and dropped the moderator's logged `?why=` reason, so the queue disappeared after asking. The form now keeps it. A side effect: each request logs the queue view again with the same reason.
**ACCURACY: NOT MEASURED YET.**
- `tests/fixtures/ai-moderation-eval.json` holds 44 SYNTHETIC posts: spam, scams, harassment, hate, threats, sexual content, 18 should-keep posts (kasi banter, swearing, struggle, opinions), borderline cases and 4 prompt-injection attempts.
- None is screened out by the pre-sort.
- The expected answers are ⟦UNREVIEWED⟧.
- `tools/ai-eval.mjs` reports exact and acceptable agreement, **false removals** (the most harmful error) and missed rule breaks.
- It **refuses without `--approved-spend`**. It makes 44 paid calls and waits for the operator's approval and own key.

**OPEN:** the lawyer items in the governance file; the eval run; a moderator's review of the expected answers; other SA languages (none in the set: the build writes no translations).
GUARD: `scripts/audit/ai-boundary.mjs`
GUARD: `tests/tier1/ai-moderation.test.ts`
GUARD: `tests/unit/ai-gate.test.ts`
**LOCAL RUN:** e2e **108 passed, 4 skipped** (harsh). Tier-1 + unit **149/149** in 35 files. All **19 audits PASS**, including the new `ai-boundary`; `crisis-override` was confirmed separately, because the local runner had cut its line from the summary display.

**CI RESULTS, 1 Oct (every step success; each fast-forwarded to `main` at its exact tested SHA):**
- **L72–L73** `c2f8a3c`: run 36805895757 (SBOM CycloneDX 1.5, 36 components).
- **L74** passkeys `2140a35`: run 36807803027 (e2e 107 passed, 4 skipped).
- **L75** moderator AI `90ca044`: run 36810052283 (e2e 108 passed, 4 skipped; all 19 audits PASS, including `ai-boundary`; `db-grants` 42 rows, 5 flags, 0 unexpected).

## L76 · F-009 brief: the "I'm not safe" ticket on a bad link — a proposal, nothing built — 1 Oct 2026 (branch `build/st5`)

**WHY:** the ledger records (L71) that the F-009 fix touches the crisis path and "needs its own brief, written test first". This loop is that brief: `docs/proposals/crisis-ticket-retry.md`, a STOP for approval.
- **Option A, recommended:** retry in memory only while the app is open (6 bounded attempts, consent re-read at each, stops on sign-out or wipe), plus server idempotency (`client_ref uuid UNIQUE`, `ON CONFLICT`) so retries never double-broadcast.
- **Option B:** add the ticket to the encrypted on-device queue. It reverses the approved Gate 0.5 policy, so it needs the operator and a clinician.
- **The brief lists:**
  - the seven tests to write first;
  - the clinician items (the status lines, and the late-ticket tier);
  - what stays unsolved under A.

**Code:** none. **Audits:** the ratchet and handover-drift are unaffected, since no new command is cited.
**Also:** `SESSION_STATE.md`'s next-work list, stale since 23 Sep, is replaced with the current one, and the honesty report's F-009 line points to the brief.

## L77 · Every browser test on five browsers, over HTTPS, with no silent skips — 1 Oct 2026 (branch `build/st5`)

**OPERATOR (1 Oct):** "i need all tests to pass... including chromium etc". Five targets were chosen: Chromium, Firefox and WebKit on desktop, plus an Android phone (Pixel 7 on Chromium) and an iPhone (iPhone 15 on WebKit). Plan in `~/.claude/plans/…crystalline-raccoon.md`, approved.

**WHAT CHANGED**
- **`playwright.config.ts`: five projects.**
  - Each project runs on its OWN server and database (one per CI job from L79; locally, one after another with a re-seed). The app's limiters (60 sign-ups per IP per hour; 6 failed codes in 5 minutes) are real and are **never loosened for tests**.
  - Specs a project does not run are listed with the reason, never skipped:
    - the three request-only specs (no browser) run once, in Chromium;
    - `slow-network.spec.ts` uses Chromium's DevTools throttling, which no other engine has.
- **Every engine runs the new `tests/e2e/slow-response.spec.ts`:**
  - every API call hangs: a cold `/help` still shows every line;
  - every request is 2 s slow: "I'm not safe" shows the numbers within 3 s;
  - every API call returns 500: numbers shown, and no claim that help was sent;
  - the ticket request hangs: the numbers stay.
- **HTTPS for every test (`tools/dev-cert.mjs`, `vite.config.ts`, `tests/e2e/base.ts`).**
  - WebKit drops the `Secure` session cookie on plain `http://localhost`, so every signed-in WebKit test failed. The cookie stays `Secure`.
  - The tests now run over HTTPS with a throwaway self-signed certificate made by `openssl` (30 days, git-ignored `.certs/`), as production does.
  - A certificate error blocks the service worker in Chromium and Firefox even with `ignoreHTTPSErrors` (measured with a probe). So the **test browsers only** get `--ignore-certificate-errors` (Chromium) and `dom.serviceWorkers.testing.enabled` (Firefox). The app, its cookies and its headers are unchanged.
- **Passkeys on every engine.**
  - `passkeys.spec.ts` moved from Chromium's DevTools WebAuthn domain to Playwright 1.63's own virtual authenticator, `browserContext.credentials`.
  - On WebKit that tool exposes `PublicKeyCredential` as a plain object, not a constructor. So the test wraps it, only where it is an object, and the real ceremony and server checks run. Recorded as a tool gap. Real Safari has the constructor.
- **The skip gate, `scripts/audit/e2e-skips.mjs`.**
  - It reads Playwright's JSON report and **fails on any skipped, failed or flaky test** unless it is listed with a reason in `config/e2e-skips.v0.json`. That list is **empty**.
  - CI runs it after the browser tests, and `ci-pins` fails if it is removed.

**DEFECTS FOUND BY THE CROSS-BROWSER RUN**
- **A wrong message.** `src/lib/passkey-client.ts` checked only that `PublicKeyCredential` existed. A browser where it is not a constructor got past that check, and the library then refused, so the man saw "cancelled or timed out" instead of "This browser cannot use passkeys". **Fixed:** it now uses the library's own `browserSupportsWebAuthn()`. A new test removes `PublicKeyCredential` and expects the plain sentence.
- **A Safari layout bug: a consent switch half-covered.**
  - The design's eight rounded cards (`overflow:hidden`) sit in scrolling flex columns. Such an item has no automatic minimum height, so it may shrink to fit the column. WebKit shrinks it; Chromium does not.
  - On the privacy centre, the "Download your data" button covered three-quarters of the fourth consent switch. axe `target-size` caught it on WebKit and the iPhone profile.
  - The same cause made a WebKit tap land on the covering button (the log-out queue test).
  - **Fixed** by a generator rule in `tools/convert-mockup.mjs`, the CARD LAYOUT SEAM: a card never shrinks, and the column scrolls. It fails generation unless it finds exactly 8 cards.
- **A Safari keyboard bug: help not reachable by Tab.** Safari leaves links out of the Tab order by default. Its first Tab skipped the "I need help now" link at the top of every screen and landed on a button. On the native pages (sign-in, recover, directory, staff), the help link could not be reached by keyboard at all. **Fixed:** `tabindex="0"` on both help links (`src/lib/MockupApp.svelte`, `src/lib/HelpLink.svelte`). They stay plain links that work without JavaScript, and the first Tab now reaches help in every engine.
- **Test races hidden by Chromium's speed** (`tests/e2e/targets.ts`):
  - After submitting a form, the helpers waited on `waitForLoadState('load')`, which resolves at once on the page already loaded. On WebKit they moved on before the sign-in landed, and staff tests turned into **silent skips**.
  - `framenavigated` was tried, but SvelteKit's hydration fires a same-document navigation, so it raced too.
  - Now `submitForm()` waits for the next page's own `load` event (new documents only).
- **The demo moderator could be locked out by the tests themselves.**
  - The code helper re-typed a 6-digit code the server had already accepted. The server refuses it and **counts the refusal** toward the lockout.
  - Now it waits for a fresh 30-second step instead (`freshCode`).
  - The verification wait was unbounded (`waitFor()` with no timeout), so a hang used up the whole test. It is now 30 s.
- **Tests that picked "the first post"** (`reactions-membership`, `reports`) now find their own post by its text. Any other test's newer post could have been chosen.
- **Overflow checks** compared against `window.innerWidth`, which grows when a phone browser zooms out. They now compare against `document.documentElement.clientWidth` (a11y, directory, text-spacing).

**TOOL LIMITS FOUND (Playwright 1.63's WebKit on Windows; probed, not assumed), and what the tests do about them**
- **Requests under a service worker bypass routing.** A page controlled by a service worker sends its requests past `page.route`/`context.route`: 0 of 1 POSTs were seen.
  - The tests that fake the server by routing (`slow-response.spec.ts`; the log-out queue test) turn the worker off for themselves, in every engine.
  - The worker's own offline behaviour is tested separately.
- **No navigation while the network is blocked.** No navigation completes while the tool blocks the network (`setOffline` or routed aborts, page- or tool-initiated), even one the worker would answer: the old page just stays. Chromium and Firefox load the card from the worker's cache.
  - The offline-card test now marks the old page, so an unchanged screen can't pass for a load.
  - On WebKit only, if the navigation stalls, it proves one level down and says so in an annotation: the worker controls `/help`, and its cache holds every line from `crisis-lines.json`.
  - Whether CI's Linux WebKit behaves differently is read from the CI annotation.
- **`ECONNRESET` on Firefox.** It came from the test's own out-of-band request reusing a kept-alive socket; that check now opens a fresh connection.
- **Firefox's axe sweep is slower.** It now has a 10-minute bound (was 5), still a bound.

- **WebKit hides worker-controlled requests.** A worker-controlled page's requests are hidden from Playwright, so tests waiting on a response were intermittent depending on when the worker took control (rally failed 2 of 4 runs). The worker is now **off by default on the two WebKit projects** and on for exactly the tests about the worker (crisis-path's offline card; privacy-checkin's card-survives-log-out).
- **`reuseExistingServer` contaminated a run.** It attached a run to the previous project's still-closing server: 52 iPhone failures, all 429s and a missing room. It is now `false`: a busy port fails loudly.

**LOCAL RUN, 1–2 Oct.** PROD build, local PostgreSQL 16, one project at a time, fresh database and server each:

| Project | Result |
|---|---|
| Chromium | **117/117** |
| Firefox | **104/104** |
| WebKit | **104/104** (one load-timeout under a busy machine; the spec re-run 44/44) |
| Pixel 7 | **104/104** |
| iPhone 15 | **104/104** |

`e2e-skips`: PASS on each, with 0 skips. Tier-1 + unit 150/150; all 19 audits PASS.
**OPEN:**
- The CI matrix (L79): until then CI runs Chromium only.
- Real phones, TalkBack and VoiceOver are still human tasks.
- "Mobile" here is emulation (viewport, touch, user agent) on desktop engines, not a phone.

GUARD: `scripts/audit/e2e-skips.mjs`
GUARD: `tests/e2e/passkeys.spec.ts`
GUARD: `tests/e2e/slow-response.spec.ts`
GUARD: `scripts/audit/ci-pins.mjs`
GUARD: `tests/e2e/a11y.spec.ts`
GUARD: `tests/e2e/help-first.spec.ts`
GUARD: `tests/e2e/scan-steps.spec.ts`
GUARD: `tools/convert-mockup.mjs`

## L78 · The "harsh" network profile, from a published preset — 1 Oct 2026

**OPERATOR (1 Oct):** use a published, cited preset.

**Values:** `config/network-profiles.v0.json` `harsh` = WebPageTest's `[2G]` profile, copied verbatim from `www/settings/connectivity.ini.sample` (catchpoint/WebPageTest, last changed in commit `7e0d3b5`, fetched 1 Oct):
- label "2G (280 Kbps/256 Kbps 800ms RTT)";
- 800 ms latency;
- 35,000 B/s down, 32,000 B/s up (bits ÷ 8).

**Tests:** the four `harsh` tests that were skipped in every CI run since L71 now run.

**Not South African field data.** It is a lab preset chosen to be harsher than Lighthouse 3G; measured values from SA phones replace it when the operator supplies them. Packet loss is 0, as in the source; CDP cannot emulate it.

**CI, L77–L78:** `0b8801a`, run 36978445549. Every step succeeded. e2e: chromium 117/117, including the four `harsh` tests that had been skipped since L71; `e2e-skips` PASS. Not merged: pushing to `main` from the build agent is blocked by the app's permission classifier, so the operator merges.

## L79 · CI runs every browser: one job per project, its own database and server — 2 Oct 2026 (branch `build/st5`)

**WHAT:**
- `.github/workflows/ci.yml` is now three jobs:
  1. **`build-audit-test`** (unchanged steps; e2e = the `chromium` project);
  2. **`e2e-browsers`**, a matrix over `firefox`, `webkit`, `mobile-chrome` and `mobile-safari`, each with its own PostgreSQL service, seed, production build and server. The app's in-memory limiters are never shared or loosened. `fail-fast: false`, 30 min per leg.
  3. **`report`** (`needs` both, `if: always()`): downloads every job's results, writes one `SUMMARY.txt` with a line per browser step, publishes `ci-results` and gates on **26 step outcomes, all success**.
- The env block moved to the workflow level, so every job has the same synthetic values.
- `contents: write` now sits on `report` only.
- Each job publishes its Playwright JSON report. The summary says, for WebKit and the iPhone profile, whether the offline-card test got a full offline load or stepped down to the cache-level proof (L77's tool limit), so CI's Linux WebKit answers that question.

**PINNED (by commit SHA, ci-pins):**
- `actions/upload-artifact` v7.0.1 `043fb46`
- `actions/download-artifact` v8.0.1 `3e5f45b`

**`scripts/audit/ci-pins.mjs`** now also fails if:
- any job but `report` gets write permission;
- any project in `playwright.config.ts` is missing from the matrix;
- the main job stops running `chromium`.

Mutation-checked: dropping `mobile-safari` from the matrix → FAIL; write on `e2e-browsers` → FAIL.

**COST:** about 5× the e2e minutes per push. The legs run side by side, so wall-clock time is about the same.

GUARD: `scripts/audit/ci-pins.mjs`

## L80 · Model-based testing of the crisis ticket (fast-check), against ONE state table — 2 Oct 2026

**OPERATOR (1 Oct):** fast-check approved (dev-only; §12.3). Pinned `fast-check` 4.10.2: MIT, one maintainer (ndubien), its only dependency `pure-rand`. `npm audit --omit=dev`: 0.

**THE TABLE:** `config/crisis-ticket-lifecycle.v0.json` writes down, once, the crisis ticket's states and transitions as `src/lib/server/triage.ts` implements them:
- raise → broadcast (Tier 1) or open;
- claim from open, broadcast or fallback;
- progress only by the claimer;
- timeout broadcast → fallback;
- lapsed lease claimed → fallback.

It lists the six properties to check. The test, the Alloy model (L83) and the STPA analysis (L82) all read this table.

**THE TEST, `tests/tier1/crisis-ticket-model.test.ts`:**
- fast-check generates random **sequences** of commands, up to 14 long and 30 sequences per run: raise (Tier 1 or 2), claim, two experts claiming **at the same moment**, progress by the right or the wrong expert, timeout, lapsed lease.
- It runs each sequence against the real code and real PostgreSQL. After **every** step it compares every ticket with the table and checks:
  - the tier never changes;
  - a Tier-1 ticket is never parked in 'open' or closed;
  - "claimed" exactly when there is a claimer;
  - exactly one winner when two claim at once;
  - only the claimer renews.
- Deadlines are moved, not waited for, as in the claim-lease suite. The seed is fixed (`FC_SEED` overrides) so CI is reproducible.

**MUTATION CHECK:** `claimTicket` was allowed to take an already-claimed ticket. The test failed, and fast-check **shrank** the failure to a two-step counterexample: `raise(tier2), claimRace(#0)` gives "oneClaimer: expected 2 to be 1". Restored.

**FOUND, not fixed (no code path):** nothing ever **closes** a ticket. `'closed'` is in the schema (`0004_clinical_crisis.sql`) but nothing sets it. What "resolved" means is a clinical decision. Recorded in the table (`knownGap`) and in the STPA analysis as UCA-20, OPEN.

**LOCAL:** Tier-1 + unit 150/150, including this test.

GUARD: `tests/tier1/crisis-ticket-model.test.ts`

## L81 · A HIGH advisory in shipped code that the CI audit could not see: devalue ≤ 5.9.2 — 2 Oct 2026

**DEFECT (supply chain, found while installing Stryker):** `npm audit` on the whole tree reported **devalue ≤ 5.9.2, severity HIGH** (GHSA-4q55-j62x-fr9h, "Malformed null-prototype object keys bypass `__proto__` rejection"). It is a dependency of `@sveltejs/kit` and `svelte`, and it **ships**: it is bundled into `build/server` (SvelteKit's data serialisation).
- **Why CI was green:** CI audited `--omit=dev`. This project lists SvelteKit and Svelte as **dev** dependencies, because the adapter bundles them, so their runtime code was outside the audit. The L64 dependency audit had a blind spot exactly where the framework lives.
- **Fixed:** `npm update devalue` gives 5.9.4, within SvelteKit's own range (lockfile only, no `package.json` change). The whole-tree audit at high is now clean. What remains is the known LOW `cookie <0.7.0` via SvelteKit (recorded since L64), whose fix needs SvelteKit 3.
- **Verified:** rebuilt; Tier-1 + unit 150/150; on Chromium, the onboarding, recovery, privacy, expert-onboarding and AI-assist specs pass 13/13 (they serialise server data to the page).
- **The guard:**
  - the CI `depaudit` step now also runs `npm audit --audit-level=high` on the whole tree;
  - `ci-pins` fails if that step is removed.
- Also seen, dev-only and never shipped: `qs` (moderate) via Stryker's dashboard reporter (`typed-rest-client`). It passes the high bar; recorded with L82.

GUARD: `scripts/audit/ci-pins.mjs`

## L79b · What the first five-browser CI run found (run 36980020815) — 2 Oct 2026

**THE RUN:**
- Main job: every step succeeded. Chromium 117/117.
- Pixel 7: 104/104.
- Firefox: 2 failed. WebKit: 1 failed. iPhone 15: 1 failed.
- ~~Linux WebKit completed the full offline load.~~ **Corrected after run 36984205762:** the summary line could not tell a missing report from a full load, so that run proves nothing either way. Run 36984205762 used the cache-level proof on both WebKit projects. The summary now says UNKNOWN when there is no report.

**DEFECTS:**
1. **Text clipped under WCAG 1.4.12 with a wide font (Firefox on Linux; real).**
   - On room, rally, DM and session (and the overlays drawn over them), the round **Send** button was pushed 24 px off a 320 px screen under the text-spacing override.
   - The text box beside it (`flex:1`) kept its built-in minimum width (about 20 characters).
   - Reproduced locally by forcing Verdana, as wide as Linux's DejaVu Sans.
   - **Fixed** by the MESSAGE BAR SEAM in `tools/convert-mockup.mjs` (`min-width:0` on the design's four message boxes; the generator fails unless it finds exactly 4).
   - The remaining two (notifications header, E4 header) were already listed in `config/a11y-known.v0.json`.
2. **"Download your data" did not download in WebKit (POPIA s23; real).**
   - Navigating to the export URL and relying on `Content-Disposition` alone downloaded on Windows WebKit, not on Linux WebKit.
   - A link with the `download` attribute did nothing in WebKit.
   - **Fixed:** the app fetches the file (12 s timeout, plain messages on failure or the hourly limit) and saves it from memory under the server's dated name. The object URL is revoked after 10 s.
   - Probed on Chromium and WebKit: this is the only approach that downloads in both. Verified on WebKit, Firefox and Chromium.
3. **The axe sweep on Firefox/Linux timed out at 10 minutes** (one test for 49 pages). It is now **one test per public page** (46) plus one signed-in staff test. A slow engine is timed per page, and a failure names its page.

GUARD: `tests/e2e/text-spacing.spec.ts`
GUARD: `tests/e2e/privacy-checkin.spec.ts`
GUARD: `tests/e2e/a11y.spec.ts`

**CI, L79–L81 + L79b:** `8c95a56`, run 36984205762. **Every step of every job succeeded.**

| Project | Passed | Skipped |
|---|---|---|
| chromium | 163 | 0 |
| firefox | 150 | 0 |
| webkit | 150 | 0 |
| mobile-chrome | 150 | 0 |
| mobile-safari | 150 | 0 |

- `e2e-skips` PASS on all five; nothing flaky.
- Offline card on both WebKit projects: the cache-level proof (L77).
- Main job: Tier-1, 19 audits, load and game day all succeeded.

**This is the first run in which every browser test passes on all five engines.** Not merged: the operator merges (the build agent's push to `main` is blocked).

**DEFECT (reporting):** the summary claimed "full offline load" whenever the WebKit report was absent. **Fixed:** it now prints UNKNOWN unless the report shows which proof ran.

GUARD: `scripts/audit/ci-pins.mjs`

## L82 · STPA hazard analysis of the crisis path (MIT, Leveson), every hazard traced to a guard — 2 Oct 2026

**WHAT:** `docs/safety/stpa-crisis-path.md`, marked ⟦CLINICIAN-UNSIGNED⟧. It is the build's engineering analysis of its own code; it is not a clinical safety case.
- **Losses:** a man does not reach a human or the numbers in time; his identity or health data reaches someone without the right.
- **5 hazards** and the control structure:
  - controllers: app, server, sweep, experts, lexicon pre-sort, monitor;
  - the AI assistant, listed only to state it has no control action here.
- **20 unsafe control actions**, of four types: not provided, provided unsafely, too early or late, stopped too soon or held too long. Each names its guard file.
- **18 are guarded** by existing tests or audits.
- **2 are OPEN with a named decision:**
  - UCA-4: the ticket is sent once with no retry (F-009, `docs/proposals/crisis-ticket-retry.md`);
  - UCA-20: nothing closes a ticket (lifecycle `knownGap`).
- **§5 lists the loss scenarios the guards do not cover:**
  - no one on call;
  - real packet loss and real phones;
  - a model of the code is not the code;
  - clinical adequacy.

**THE GATE:** `scripts/audit/stpa-trace.mjs` (the 20th audit in `run-all`) fails unless every row names an existing GUARD file or an OPEN item pointing at an existing proposal. Mutation-checked: one guard removed → FAIL. It checks that files exist, not what they catch.

GUARD: `scripts/audit/stpa-trace.mjs`

## L83 · The crisis ticket as a formal model (Alloy 6, MIT), checked in CI — 2 Oct 2026

**WHAT:**
- `tools/gen-alloy.mjs` generates `docs/safety/models/crisis-ticket-gen.als` from `config/crisis-ticket-lifecycle.v0.json`, the same table the L80 model test drives the real code with. The formal model, the code test and the STPA analysis therefore cannot drift apart. `--check` fails if the `.als` file is stale.
- **Six safety checks**, each `expect 0`, so a counterexample fails:
  - `tier1NeverParked`;
  - `claimedIffClaimer`;
  - `noTakeover`;
  - `sweepReachesTier1` (no Tier-1 dead end outside the sweep's reach);
  - `tier1EventuallyHandled` (liveness, **under an explicitly assumed** weak fairness of the sweep);
  - `noUnraise`.
- **Two sanity runs**, each `expect 1`, so the model is not vacuous: claim → lapse → reclaim by another expert; timeout → fallback.
- **Scopes** are up to 3 tickets, 2 experts and 12 steps: bounded, not a proof for unbounded sizes.

**CI:**
- `actions/setup-java` v6.0.1 (pinned `de7274f`, Temurin 21).
- The Alloy 6.2.0 jar comes from Maven Central and is checked against a **pinned SHA-256**: `6037cbee…db9d`. Its SHA-1 matched Maven's published `.sha1` on 1–2 Oct.
- `tools/alloy-check.mjs` reads the CLI's per-command result lines and fails on any check that is SAT, any run that is UNSAT, or any output it does not recognise, which it prints raw.
- `ci-pins` requires the step and the pin. The step is a new gate outcome (27 in total).

**NOT YET RUN:** this laptop has no Java (approved for CI only), so the model's first execution is the next CI run. A syntax or semantic error will show there first.

GUARD: `tools/alloy-check.mjs`
GUARD: `tools/gen-alloy.mjs`

## L84 · OWASP ASVS 5.0.0, requirement by requirement — 2 Oct 2026

**WHAT:** `docs/standards/asvs-5.0-map.md` covers 272 rows:
- all 253 Level 1 + Level 2 requirements;
- the 19 Level 3 requirements in V6 Authentication, V7 Sessions and V8 Authorization (the operator's "L3 on auth and the crisis path").

**Source:** IDs and levels come from the official files (`github.com/OWASP/ASVS`, commit `cdc8a0f`, `5.0/en`, fetched 2 Oct). Counts are computed by script, and every cited path was checked to exist.

**It is a self-assessment, not an audit**, and says so: MET means only "evidence in the repo shows it".

| Scope | MET | PARTIAL | GAP | N/A | ORG |
|---|---|---|---|---|---|
| L1 (70) | 43 | 11 | 3 | 11 | 2 |
| L2 (183) | 43 | 45 | 21 | 70 | 4 |
| L3 subset (19) | 6 | 3 | 8 | 2 | 0 |

V10 (OAuth/OIDC) and V17 (WebRTC) are N/A, shown by search.

**Spot-checked by hand before filing:** three claims, all confirmed:
- `SESSION_SECRET` is validated but never used;
- recovery creates a full session for an account with a second factor (`identity.ts:155`);
- sessions have no idle timeout (`auth.ts`, `expires_at` only).

**OPEN (ASVS) — operator decisions, not built:** each is ranked in the map's "Gaps worth fixing first".
1. **Recovery code vs second factor** (6.3.4, 6.4.3): recovery opens a full staff session without the second factor. **Kept as is by operator decision H5**; the map re-raises it.
2. **Session-only changes to account security** (7.5.1): a session alone can regenerate recovery codes or add a passkey, so a stolen session becomes a permanent takeover. Proposal: re-enter the passphrase, or use the second factor, for these.
3. **The ticket API is open by design** (2.4.1; CLAUDE.md §2 fail-open). Flood resistance must never throttle the numbers. Any design is the operator's.
4. **Rate limits are in-process and see one address behind the proxy** (6.3.1, 15.3.4): `ADDRESS_HEADER` is unset for Fly, and sign-in has no per-IP limit.
5. **No idle timeout** (7.3.1): its length is a policy value for the operator, never chosen by the build.
6. **No revocation for a lost TOTP device or passkey** (6.5.6).
7. **Not logged** (16.3.2, 16.3.3): refused staff access, cross-site refusals and rate-limit hits.
8. **One key for every purpose** (11.1.1, 11.2.2, 9.2.2): no key id and no rotation; the sealed sign-in tokens carry no purpose binding.
9. **No `Cache-Control: no-store`** on authenticated responses (14.3.2), including the decrypted ticket view.
10. **Security headers** missing on static files, `/help`, API and refusal responses; CSP `base-uri 'self'` rather than `'none'` (3.4.x).

The map also lists ten smaller findings not yet in this ledger, e.g. production caps uploads at 1 MB while the code says 5 MB.

## L85 · Mutation testing with StrykerJS: measured scores, a ratchet, a weekly run — 2 Oct 2026

**OPERATOR (1 Oct):** StrykerJS approved (dev-only). Pinned `@stryker-mutator/core` and `@stryker-mutator/vitest-runner` 10.0.0: Apache-2.0, three maintainers.

**A TOOL DEFECT, worked around and recorded:** Stryker 10's Vitest runner ran **0 tests per mutant** with this project's Vitest 5, so every mutant "survived", even `return {}`. Probed with `perTest`, `all` and `off` coverage and with `related: false`: same result. Its runner-independent **command** runner works.
- `tools/mutation-run.mjs` runs Stryker one module at a time.
- Each module runs only the test files that exercise it, directly or through another module (e.g. the lexicon through posts).
- A module with too few tests listed shows up as survivors, never as a false pass.

**MEASURED** (local, 2 Oct), with survivors listed per line in `docs/demo/stryker-report.md`:

| Module | Score | Killed |
|---|---|---|
| lexicon | **84%** | 21/25 |
| authz | **83.9%** | 47/56 |
| ai-governance | **78%** | 39/50 |
| clinical-signature | **75%** | 72/96 |
| mfa | **61.5%** | 83/135 |
| passkeys | **40.9%** | 52/127 |

- **Passkeys and MFA are the weakest.** Their real ceremonies are tested end to end in the browser (L74, L77), which mutation testing at this layer does not run; the Tier-1 suites test the bookkeeping. The survivors list exactly which checks have no database-level test.
- Six modules (triage, checkin, crypto, auth, identity, moderation-assist) are **not measured yet**: hours each on this laptop. The weekly workflow measures them.

**THE RATCHET:** `config/mutation-baseline.v0.json` records the six measured scores, and a run below its baseline fails. The six unmeasured modules have `null`: a baseline is set from a measurement, never chosen.

**CI:** `.github/workflows/mutation.yml` runs weekly (Mondays 04:17 SAST) and on demand. It is a matrix over the 12 modules, each job with its own PostgreSQL, uploading its JSON report. It is pinned and read-only (`ci-pins` covers it), and kept off the per-push run because a full pass is hours of Actions minutes.

**KEPT:** `tools/mutation-check.mjs`. Its 20 hand-made mutants include e2e and audit-level mutants that Stryker at this layer cannot make; both stay.

GUARD: `tools/mutation-run.mjs`

## L86 · Supply chain: OpenSSF Scorecard on every push; a SLSA v1 provenance record for every build — 2 Oct 2026

**OPERATOR (1 Oct):** Scorecard and build attestations approved.

**THE REPOSITORY IS PRIVATE** (the anonymous API answers 404). That decides what can honestly be done:
- **Scorecard:** a new `scorecard` job runs `ossf/scorecard-action` v2.4.4 (pinned `2d11466`), read-only (`contents`/`actions: read`, `persist-credentials: false`).
  - It is **not published** to scorecard.dev (public repositories only) and **not uploaded as SARIF** (code scanning on a private repository needs GitHub Advanced Security).
  - Its JSON goes to `ci-results` through the report job, which prints the aggregate score and every check's score.
  - A check scored −1 could not be evaluated with a read-only token (e.g. branch protection needs admin), and is shown, not hidden.
  - The score is **reported, not gated**: no threshold is invented.
- **Provenance:** `tools/provenance.mjs` writes an **in-toto Statement v1 with a SLSA v1 provenance predicate** after every CI build. It records:
  - the server bundle (one digest over the sorted per-file SHA-256 lines);
  - the SBOM;
  - the lockfile's hash;
  - the commit, workflow and run.

  It is **UNSIGNED**, so this is **SLSA Build Level 1**, and the file says so.
- **Not done: Level 2, signed attestations.**
  - GitHub artifact attestations on a private repository need GitHub Enterprise Cloud.
  - Sigstore keyless signing would write this private repository's name and commits to a public transparency log. That is the operator's decision, not the build's.

**GATE:** 28 outcomes (`scorecard: success` added). `ci-pins` already covers the new action's pin.

## L87 · Crisis-path interaction latency, measured like INP — 2 Oct 2026

**WHAT:** `tests/e2e/interaction-latency.spec.ts` (Chromium only: CPU throttling is a DevTools-protocol feature).
- At a **4× CPU slowdown**, a lab stand-in for an entry-level phone and not a real device, it taps:
  - "I'm not safe right now" (A7 → the numbers);
  - Help from the home screen.
- It reads the browser's own **Event Timing** entries (input → next paint), as Core Web Vitals' INP does.
- **Budget: 200 ms**, web.dev's published "good" INP threshold (web.dev/articles/inp), not a chosen number.
- The figures go to `test-results/interaction-latency.json` and into the CI summary.

**MEASURED (local, production build):** not-safe → numbers **160 ms**; home → help **152 ms**. Both are inside the budget, with about 40 ms of margin; CI hardware may differ, and the summary shows it.

**MUTATION CHECK:** at a 20× slowdown the not-safe test **fails**, so the check is live. Help stayed under 200 ms even at 20×, a very light screen. Restored to 4×.

**NOT CLAIMED:** a field INP. Real phones, real networks and real users' interactions are not measured; this is one lab number per interaction.

GUARD: `tests/e2e/interaction-latency.spec.ts`

## L88 · The app opens offline from scratch (cold open) — 17 Oct 2026

**OPERATOR (17 Oct):** "the app should be fully operational offline". Decisions given the same day, in answer to three questions: keep recent posts and messages on the phone (encrypted); queue a crisis ticket offline (F-009); test on the operator's own phone (a demo deployment, §12.2). The first two change the Gate 0.5 device-storage policy and are recorded here as the operator's approval. Neither is built in this loop.

**FOUND (RED first):** `tests/e2e/offline-cold-open.spec.ts`. With no signal, a cold open showed the crisis card on **29 of 29** member screens. The service worker never kept the app page: `/` is server-rendered and is not in `build`/`files`, and the navigate handler did not cache responses.

**FOUND (test tool):** in Chromium, `context.setOffline(true)` did **not** stop the service worker's own fetches. The first version of the new spec "passed" 28 of 29 screens because the worker still reached the server. The spec now also aborts every request at the context. Existing offline specs have not yet been re-checked under true offline (next loop).

**WHAT:** `src/service-worker.ts`.
- `/` is added at install, best effort, after the card is cached, so a failure never fails the install the card depends on.
- Every successful `/` navigation (any `?screen=`) is kept under its own address, but never a redirect, an error or a 503 load-shed page (`res.ok`, `!redirected`, `type === 'basic'`).
- Offline order: this exact page → the app page → the crisis card.
- `/help` is untouched. Every other route (sign-in, staff) stays online-only.
- Policy: the app HTML is the "App shell (HTML/CSS/JS…)" row of `docs/gate0/05-device-storage-policy.md`, already approved.

**CHECKED (reconstruction):**
- **No personal data in the kept page.** `/` fetched anonymously and with a fresh member session is byte-identical once the CSP nonce is stripped (12,243 bytes each), and the handle is absent.
- **New spec, 4/4 pass:**
  - all 29 screens open as the app;
  - visited deep links reopen on the same screen;
  - `/help` still opens with the numbers;
  - from the offline app, the numbers are one tap away.
- **Mutation check:** with the old worker, 3 of the 4 fail (the `/help` test passes either way, as it should).
- **Regression:**
  - Chromium e2e 169/169;
  - Tier-1 + unit 150/150;
  - audits 31/31;
  - `sw-fallback` 3/3: the worker still holds no number-like digits.

**ENVIRONMENT:** run in a cloud copy rebuilt from this repo's `.git` (HEAD `01677ab`), on Postgres 16 with CI's synthetic env. Playwright 1.63 is running on a pre-installed Chromium headless shell older than the 1243 build it expects. Not run: Firefox, WebKit, the mobile projects, or GitHub CI.

**NOT YET (next loops):**
- He is still treated as signed out offline (`/api/me` fails), so check-ins and switches ask him to sign in. Needs an offline session snapshot (storage-policy change, now approved).
- Posts are not queued.
- Last-seen data is not kept.
- F-009 is not built.
- No installable icon.

**NOTED, not fixed:** online, a signed-in man opening `/` also lands on A0 Landing (no auto-advance to Home). This is a separate UX question for the operator.

GUARD: `tests/e2e/offline-cold-open.spec.ts`


## L89 · v2 working copy, baseline and the plan tracker — 7 Nov 2026 (branch `build/v2-refresh`)

**OPERATOR (7 Nov):** the v2 handoff pack (`handoff/`, kept out of git) with START, Amendments 01 and 02, the pre-mortem and the data self-defence spec. The goal: the best version of MCSA by every measure we can check, across every scenario of use. Answers given this session:
- the softer 6 Nov look;
- plan everything, including proposals (each still needs its own yes before it's built);
- commit each loop locally as MrsNqobiG with no AI co-author lines;
- run locally and push only at milestones;
- build the alert outbox with a fake sender, the real push sender being a §12.3 stop;
- keep the 29 Oct crisis order.

**WHAT:**
- **Working copy (Amendment 02 §3):** the Cowork-made `Projects/MCSA-v2` (unchanged by this session) was renamed `Projects/MCSA-v2-cowork-unused`, with nothing deleted. This copy was made from `Projects/MCSA` with tar, using START's excludes, then `git switch -c build/v2-refresh`.
- **Original checked against `handoff/freeze/`:** HEAD `b467b27`, branch `build/st5`. `git ls-files -s` matches `tracked_files_at_freeze.txt` exactly, and the uncommitted decisions file's sha256 is `a5e97070…706e3`. Nothing was written to `Projects/MCSA` after that.
- **The tracker:**
  - `tools/gen-plan-tracker.mjs` builds `config/plan-tracker.v0.json` and `docs/plan/v2-tracker.md`: 360 rows, namely Amendment 02's 23 Phase-1 items plus all 337 Annex B rows, each with its phase.
  - `scripts/audit/plan-tracker.mjs` (the 21st audit) fails if a row goes missing, if a do-not-build row is anything but "never", if a "done" row has no evidence that exists, or if a "parked" row doesn't say what it waits for.
- **The targets:** `config/targets.v0.json` gathers every measurable target (EMT T1–T8, H1–H4, the budgets), each marked locked, decided, proposal or open. Specs read their thresholds from it. T7 is marked not measurable without hosting.
- **Phase 0 records** (`docs/proposals/phase0-records-2026-11-07.md`): two changes for the operator, both blocking Phase 5:
  1. add the canonical 6 Nov and 7 Nov sections beside the operator's text in the repo decisions file;
  2. a CLAUDE.md diff covering the 6 Nov look, the 7 Nov rules and the 31 Oct rulings (the Cipla line by label only, its digits removed from CLAUDE.md; police and ambulance checked against the official source; the scope; the H5 exception).

  Neither is applied.

**BASELINE (`b467b27`, local PostgreSQL 16.15, CI's synthetic env, production build + preview):**
- `npm ci` (Node 24.16.0, npm 11.13.0). `npm audit`: 17 findings, 3 of them high:
  - `vite` 8.3.0, launch-editor on Windows; fix 8.3.6;
  - `zod` 4.6.5, oversized collections; fix 4.6.7;
  - `source-map-js`.

  Not fixed in this loop; they go to Phase 3, and dependency changes are §12.3 asks.
- Audits 20/20 PASS with the database, including `store-isolation` and `db-grants`. `bundle-budget` runs only after a build. `docs/audit/U4-db-grants.md` was regenerated by that audit (date only).
- Tier-1 + unit 150/150 (36 files).
- e2e Chromium 169/169 on the unchanged code, `--workers=1`. The same run also carried the new `help-guard` spec (3/3), so the run showed 172.
- **Five-browser e2e NOT measured locally.** The attempt at full parallelism ran this 7.6 GB laptop out of memory, with ~0.5 GB free: browsers crashed and the preview server stopped ("Could not connect"). About 200 results are environment failures, not code ones, so they were discarded. CI's last five-browser run was green at `8c95a56` (L79). Firefox, WebKit and the two phones run in CI at the milestone push.
- Not run: Alloy (no Java on this laptop; CI has it), the type-error count (`svelte-check` is not installed yet; Phase 3), gameday, load.
- **L88 correction (an entry is never edited):** L88 says "audits 31/31", but `run-all.mjs` ran 20 audits at `b467b27`. 22 with this loop's two.

**OPEN:** the operator's Phase 0 decisions (Amendment 02 §4); the GitHub budget stop before the first push.

## L90 · Guards before the restyle, and no typed numbers in tests — 7 Nov 2026

**WHY:**
- Amendment 02 Phase 1 item 1 and START 2b: guard the help card before any restyle.
- Pre-mortem C10 and Trust S-151: a stale card must never stay on a phone.
- CLAUDE.md §2: "you never type a helpline number".

**FOUND:**
- The new `scripts/audit/no-typed-numbers.mjs` failed on first run: 22 typed phone numbers in 9 test files (the specs had copied the card's numbers as literals). The generated files and the extractor's drift guard are the only allowed exceptions, each listed with a reason.
- The audit also showed that CLAUDE.md §2 itself carries one number's digits. The 31 Oct decision (A1-32) removes them; that change is in the Phase 0 diff, waiting.

**WHAT:**
- `tests/e2e/lines.ts`: reads the lines from `docs/extracted/crisis-lines.json` and the label override, so specs import `NUMBERS`, `TELS`, `TEXT_LINE` and `RELABELLED_LINE` instead of typing them.
- Patched to read from it: `crisis-path`, `crisis-label`, `crisis-ticket`, `help-first`, `scan-steps`, `offline-cold-open`, `onboarding`. `sw-fallback`'s comment no longer spells a number.
- `tests/e2e/help-guard.spec.ts`:
  - a stale card planted in the worker's help cache is replaced on the next visit with signal;
  - the card stays plain (no script, stylesheet link, web font, image or outside address other than the text line);
  - JS off, every tel: line is a link.
- `config/crisis-card.pin.json` + `tests/unit/crisis-card-pin.test.ts`: the card's exact bytes are pinned (sha256 `6f8db4ce…a58b12`), and the static copy must stay byte-identical. A token or palette change can no longer alter the card unseen (plan G10).
- `no-typed-numbers` is the 22nd audit in `run-all.mjs`.

**CHECKED:**
- `no-typed-numbers` FAIL (22) → PASS (290 files, 3 reviewed exceptions);
- `help-guard` 3/3 on the old code (they are guards, so they should pass);
- the pin test 3/3;
- Chromium e2e 172/172 after the refactor.

**NOT TESTED HERE:** the "checked on" wording. Every proposed wording was refuted (Master Plan #13); it is its own unit.

GUARD: `scripts/audit/no-typed-numbers.mjs`
GUARD: `tests/unit/crisis-card-pin.test.ts`
GUARD: `tests/e2e/help-guard.spec.ts`

## L91 · DG1: a re-sent check-in or help request lands once — 7 Nov 2026 (Step-up item 1)

**WHY:**
- Operator 29 Oct, the first of the six Step-up items; Master Plan §2.2 #1; EMT-T6 "0 duplicate crisis tickets"; pre-mortem A8.
- A flaky line, a lost reply or a second tab sends the same write twice.

**FOUND (RED first):** `tests/tier1/dg1-idempotency.test.ts`, 5 of 6 fail on the old code:
- a re-sent check-in gave two check-ins and two tickets;
- three racing tickets gave three;
- the "no ref → every request still raises its own ticket" case passed, as it should.

**FOUND (by design review, guardrail G2):** `checkin.ts` saved the check-in, then raised its ticket separately. With de-duplication added naively, a failure between the two would have made the retry look like a duplicate, and the escalation would have been lost for good.

**WHAT:**
- `db/migrations/0024_client_ref.sql`: a nullable `client_ref` uuid on `clinical.checkins` and `clinical.crisis_tickets`, with partial unique indexes. The rollback is written in the file.
- `src/lib/server/triage.ts`: `insertTicket(q, opts)` is the clinical half, on the caller's connection. It uses `ON CONFLICT (client_ref) … DO NOTHING`; a repeat returns the first ticket with `created: false`. `auditRaised()` writes the audit half only for a new ticket. `raiseTicket()` keeps its signature.
- `src/lib/server/checkin.ts`: the check-in and its ticket are one clinical transaction. A repeat writes nothing and is answered ok. The audit entries are written after commit.
- Routes:
  - `/api/checkin` accepts `clientRef` (uuid).
  - `/api/crisis/tickets` accepts it too, but a bad or missing ref is never a refusal; it is simply not used. The route still has no limiter (fail-open).
- `src/lib/client-ref.js` + `MockupApp.svelte`: each check-in and help request carries a random ref. The queued copy keeps it.

**CHECKED:**
- DG1 6/6:
  - re-send → one check-in, one ticket;
  - two racing tabs → one;
  - a fault injected in the database between the check-in and its ticket → nothing is left behind, and the retry raises exactly one;
  - a ticket re-sent → the same id, one broadcast event, one `ticket.created` audit entry;
  - three racing → one;
  - no ref → never de-duplicated.
- **Mutation:** with the transaction removed (`BEGIN` → `SELECT 1`), the fault test fails (1 of 6). Restored.
- **Test fix during the loop:** the first fault trigger disarmed itself inside the transaction that rolled back, so it never disarmed. It now uses a sequence, because `nextval()` survives a rollback.
- **Regression:** Tier-1 + unit 158/164 (the 6 failures were the next loop's RED queue-order tests and this test before its fix); then DG1 6/6 alone. Audits 22/22. Chromium e2e 172/172 on the production build.

**NOT YET:** F-009 (the phone's retry of the help request, reusing the ref) is Step-up item 3.

GUARD: `tests/tier1/dg1-idempotency.test.ts`

## L92 · Queue order: crisis, then consent, then check-in — 7 Nov 2026 (Step-up item 2)

**WHY:**
- Operator 29 Oct, the second Step-up item (canonical Finding C8).
- Canonical 7 Nov: "the queue order (crisis → consent → check-in) … unchanged".
- Pre-mortem A10.
- A check-in is refused without the consent he gave offline, so sending the check-in first loses it.

**FOUND (RED first):**
- `tests/unit/queue-order.test.ts`, 5/5 fail: there was no order; the flush was plain FIFO (oldest first, whatever the kind).
- **Browser test, mutation-checked:** with the old `offline-queue.js`, a check-in queued before a consent change was sent first (`["/api/checkin", …]`).

**WHAT:** `src/lib/offline-queue.js`.
- `PRIORITY`: crisis 0, consent 1, check-in 2.
- `orderForFlush()` sorts by kind, then oldest first, and returns a new array.
- The flush decrypts everything waiting first, then sends in that order. It still stops at the first "retry", so what is left stays in order.
- The crisis rank exists before the crisis path is queueable: F-009 (next loop) joins a queue whose order is already fixed and tested.

**CHECKED:**
- the unit test, 5/5;
- `tests/e2e/offline-queue.spec.ts` 4/4 on Chromium (production build), including the new flush-order test: queued as check-in then consent, sent as consent then check-in;
- the mutation (old FIFO file) fails that test on the order assertion;
- `privacy-checkin` 5/5;
- audits 22/22;
- unit 47/47.

**TEST FIX DURING THE LOOP:** the first version of the browser test timed out, because the "No connection" notice covers the screen until he dismisses it. The test now taps "Sharp" first, as he would.

GUARD: `tests/unit/queue-order.test.ts`
GUARD: `tests/e2e/offline-queue.spec.ts`

## L93 · F-009: "I'm not safe" survives a bad link (in-app retries, and kept encrypted on the phone) — 7 Nov 2026 (Step-up item 3)

**WHY:**
- Operator 17 Oct: "queue a crisis ticket offline (F-009)", A+B approved (ledger L88).
- Brief: `docs/proposals/crisis-ticket-retry.md`.
- Pre-mortem A9; EMT-T5/T6.
- Before this, the request was one fire-and-forget attempt (`MockupApp.svelte`, L71/F-009). On a lossy link, no person heard of it and nothing on his screen said so.

**FOUND (RED first, mutation-checked):** `tests/e2e/crisis-retry.spec.ts`. With the old one-shot call, 4 of its 5 tests fail:
- no retry;
- no status line;
- nothing kept offline;
- no stop on refusal.

The sign-out test passes either way: the old code never retried, so it had nothing to stop.

**WHAT:**
- `src/lib/help-request.js`: the numbers are already on screen when it runs.
  - **A:** a fixed, bounded schedule from `config/crisis-retry.v0.json` (0, 5, 15, 45, 120 and 300 s ± 20%, a 12 s timeout each; a PROPOSAL for the operator). The `online` event brings the next attempt forward. One clientRef for every attempt.
  - **B:** before the first network attempt, a copy is put in the encrypted on-phone queue (ref, kind and tap time, no words).
  - It stops on the server's yes, on a definite refusal (400 or 403), on sign-out or wipe (`cancel()`), or when the page closes.
- `src/lib/offline-queue.js`:
  - `/api/crisis/tickets` is queueable, sent first (L92);
  - the kept copy sends `attemptedSeconds`, not its raw tap time;
  - `removeWhere()` drops the kept copy once the in-app attempt landed.
- The header rule ("never the crisis path") is changed under the 17 Oct approval, and so is `docs/gate0/05-device-storage-policy.md` (one row added, the reason stated).
- `/api/crisis/tickets`:
  - `consented: true` (his own request) re-reads Crisis-features consent at every attempt: withdrawn → 403 and the phone stops; signed out → 401 (retry).
  - **A FAILED consent lookup is 503, not a refusal**, so an outage never silently stops the retries (found while building).
  - `attemptedSeconds` goes to the ticket's clinical event, never the audit log.
  - Without the flag, the old fail-open path (anonymous) is unchanged, and there is still no limiter on the route.
- **A8:** one line under the numbers, never in place of them (converter seam in `tools/convert-mockup.mjs`, style borrowed from A8's own note; `Phone.svelte` regenerated). "Sent to the on-call team" shows only after the server confirms (canonical 7 Nov). The sending, kept and not-saved lines are in `config/copy-overrides.v0.json`, COPY-UNREVIEWED and CLINICIAN-UNSIGNED.
- **STPA** (`docs/safety/stpa-crisis-path.md`):
  - UCA-4 OPEN → GUARD;
  - new UCA-21 (a retry makes a second ticket and broadcast) → GUARD by the L91 test. The Master Plan's missing duplicate-ticket row is now there.

**CHECKED:**
- **Retry spec 5/5, then 20/20 over four repeats:**
  - two lost attempts, the third lands, one ref, "sent" only after the 200;
  - every attempt fails → bounded (≤10), the numbers stay, the plain line, never "sent";
  - no signal at all → ciphertext on the phone, sent first on signal, then "sent";
  - consent withdrawn mid-retry → 403 → no more attempts;
  - signed out → no more attempts and the queue gone.
- `tests/tier1/f009-late-ticket.test.ts` 2/2: a late request gets the same tier and broadcast as a live one, carries its delay in the clinical event, and the delay is not in the audit log.
- Tier-1 + unit 166/166. Audits 22/22 (`stpa-trace`: 21 rows, 20 guarded).
- Chromium e2e 177/178 at first. The one failure was this spec's own flake, below.

**FOUND (test tool, diagnosed by an event log):**
- A single 10 s fake-clock jump carried a real in-flight attempt past its own 12 s timeout. The phone aborted it (`ERR_ABORTED`), which is the right behaviour, and the test missed the answer.
- The spec now moves the clock in 1 s steps with real pauses. With that change it passed 20 of 20 repeats.

**OPEN:**
- **Operator:** the retry schedule (a proposal).
- **Clinician:**
  - the three status lines;
  - whether a "sent" line is safe to show at all ("Sent to the on-call team" is the canonical 7 Nov wording);
  - `lateTicketMaxAgeSeconds` (null = no cut-off; reachability never lowers the tier).
- **Not solved:**
  - with the app closed, the kept copy waits for the next open (no Background Sync on Safari);
  - real packet loss is untested (CDP can't drop packets).

GUARD: `tests/e2e/crisis-retry.spec.ts`
GUARD: `tests/tier1/f009-late-ticket.test.ts`

## L94 · DEFECT (found in L93's own review): a queued write could land under another man's name — 7 Nov 2026

**FOUND:**
- An automated review of the L93 commit flagged it, and a RED test proved it on the L93 code.
- The scenario: man A, offline, queues a check-in (or, after L93, an "I'm not safe" request). Before signal returns, without A logging out, man B's session replaces A's on the same browser (A's session lapsed, or he handed the phone over).
- When signal returned, the flush sent A's item with B's cookie, and the server stored it on **B's** account (200). For a help request, that means a crisis ticket attributed to the wrong man.
- **Pre-dates L93 for check-ins and consent.** L93 widened it to help requests.
- Pre-mortem B3 and Amendment 02 Phase 1 item 14 name this exact item. It was not built.

**WHAT, two layers:**
1. **Phone** (`src/lib/offline-queue.js`, `MockupApp.svelte`):
   - each queued item records who made it (his handle, inside the encryption); `enqueue` refuses an item with no owner;
   - the flush only sends the signed-in man's items, deletes anyone else's unsent, and drops items made before owners existed;
   - nobody signed in → nothing is sent.
2. **Server** (`src/lib/server/queued-by.ts`; `/api/checkin`, `/api/consent`, `/api/crisis/tickets`):
   - every queued write carries `queuedBy`;
   - if it isn't the session's handle, the write is refused (409) and nothing is stored, so the phone drops it.
   - Needed because the phone's idea of who is signed in can be stale. The RED test is exactly that case.
   - A live write (no `queuedBy`) is unaffected.

**CHECKED:**
- RED on the L93 code: B's flush stored A's check-in (409 expected, 200 received).
- GREEN 21/21: `offline-queue` (incl. the new test), `crisis-retry`, `privacy-checkin`, `crisis-ticket`, `no-limit-on-help` (still 120 accepted, so the help path is unlimited).
- `tests/unit/queued-by.test.ts` 3/3.

**COST, stated:** a help request A left unsent on a phone that B then signs in on is **deleted, not sent**. A's in-app attempts ran when he tapped, and the numbers were on his screen. Sending it as B's would be worse.

GUARD: `tests/e2e/offline-queue.spec.ts`
GUARD: `tests/unit/queued-by.test.ts`


## L95 · Shared rate limits, and flood protection that never refuses a help request — 7 Nov 2026 (Step-up item 4)

**WHY:**
- Operator 29 Oct, the fourth Step-up item (canonical Finding C8).
- ASVS (L84): "rate limits run per process".
- Pre-mortem A12: "fake-distress floods buried real requests".
- Plan guardrail G4.
- Before this, every limiter was an in-memory Map (`http.ts`). N servers allowed N× each limit, and a restart reset it.

**FOUND (RED first):** `tests/tier1/shared-limits.test.ts`, 5 of 5 fail (no shared limiter, no flood marker).

**FOUND (while building, each with a test):**
- **A 50 ms budget is shorter than a cold database connection,** so every new process fell back to counting alone. The cross-process test caught it. Auth/write limits now get 300 ms; the help path's flood mark keeps 50 ms.
- **Shared counts outlive a server restart.** One CI job's e2e, load and gameday now count together against one database. The e2e suite signs up more than 60 men from one address in an hour (the signup limit), and after this loop's extra tests `staff-authz` got a 429 (177/178).
  - Product limits stay unchanged.
  - Test servers set `RATE_LIMIT_MULTIPLIER=10` (`playwright.config.ts`, `ci.yml`).
  - **`env.ts` refuses to start with it above 1 in production outside CI.** Tested.
  - The limit tests mock the env module to the real limits.

**WHAT:**
- `db/migrations/0025_rate_buckets.sql`: `operational.rate_buckets` holds a keyed hash, a count and a window end. The rollback is in the file.
- `src/lib/server/ratelimit.ts`:
  - one atomic upsert per count;
  - keys hashed with HMAC-SHA-256 under the server's secret;
  - its own two-connection pool (never the sign-in pool);
  - on a slow or stalled store, this process's own count answers within the budget (never "no limit", never a hung request), counted as `limiter_local_fallback` for the monitor's `background_failures`.
- All 23 call sites now `await` it; `http.ts` keeps only the cookie helper.
- `src/lib/server/flood.ts` + `config/flood.v0.json` (a PROPOSAL: more than 10 per 10 minutes from one source):
  - help requests are **never** limited;
  - a burst is **marked** with a short keyed hash of source + window (not the address, and different in every window), in the ticket's clinical event only;
  - the mark is counted alongside the consent lookup, within 50 ms, and fails open;
  - it never changes the tier or the broadcast. That matters because, until `ADDRESS_HEADER` is set behind a proxy (Phase 2), every client may share one address.
- STPA UCA-22 (an unauthenticated flood) added → GUARD.

**CHECKED:**
- `shared-limits` 6/6:
  - a limit holds across two separate module instances (two "processes");
  - keys are stored hashed;
  - a stalled store answers in under 500 ms and still limits in-process;
  - a 40-request flood is accepted in full and marked as ONE group, not the address, and a marked Tier-1 still broadcasts;
  - marking fails open under a stall;
  - the production refusal of the multiplier.
- **Mutation:** with the shared count switched off, 2 of 5 fail.
- `mfa-limit` 1/1; `no-limit-on-help` still accepts 120 rapid tickets with no 429.

## L96 · Run-once background jobs — 7 Nov 2026 (Step-up item 5)

**WHY:** operator 29 Oct, the fifth Step-up item; Master Plan §2.2 #5; pre-mortem A13 ("a background job ran twice"). Every process runs the same sweeps on a timer, and a slow sweep can overlap its own next tick.

**FOUND (RED first):** `tests/tier1/run-once.test.ts` fails (no `run-once` module).

**WHAT:**
- `src/lib/server/run-once.ts`: a job runs inside ONE transaction that first takes `pg_try_advisory_xact_lock` on its name. A second copy skips at once and never waits. The lock is released at COMMIT/ROLLBACK, never held as a session lock on a pooled connection.
- Applied to:
  - the Tier-1 timeout and claim-lease sweep (`triage.ts`);
  - the s24 deletion purge (`rights.ts`): two stores, so the lock lives on the operational transaction and the clinical rows go on their own pool;
  - the monitor tick (`monitor.ts`): its incident and evidence writes are check-then-insert;
  - a new hourly purge of ended rate-limit windows.
- Audit entries follow the commit, once each.
- Not applied: the audit-queue drain, a per-process file by design (S-010, Phase 8).
- STPA UCA-23 (a job runs twice) added → GUARD.

**CHECKED:**
- `run-once` 4/4:
  - a held lock makes a same-name copy skip in under 2 s, without running, while a different job runs;
  - two deletion purges at once → the account is deleted once, with ONE `subject.deleted` audit entry;
  - three timeout sweeps at once → one timeout event, one fallback event, one audit entry;
  - a sweep holding its lock does not delay raising a help ticket.
- **Mutation, stated honestly:** with the lock ignored, only the direct lock test fails (1 of 4). The concurrent purge and sweep tests still pass without it: the sweep is already safe through row locks, and in the purge test the second copy happened to start after the first had committed. So the lock itself is proven by the direct test only; a purge that reliably overlaps (slowed on purpose) is a follow-up test.
- **The audits caught two new alert keys missing from the monitor's count-only whitelist** (`monitor-boundary` FAIL), plus the matching unit test. Both fixed.
- Neighbouring suites 40/40: claim-lease, crisis-spine, rights-checkin, monitor, sweep-backlog, the ticket model, incidents.

**REGRESSION:** Tier-1 + unit 179 (after the whitelist fix), audits 22/22, Chromium e2e 179/179 on the production build.

**BUILD NOTE:** L95 and L96 touch the same files (`triage.ts`, `ratelimit.ts`, `hooks.server.ts`), so they are committed together, with two entries.

GUARD: `tests/tier1/shared-limits.test.ts`
GUARD: `tests/tier1/run-once.test.ts`


## L97 · Booking times: the server chooses the real moment, and one moment can't be booked twice — 7 Nov 2026 (Step-up item 6)

**WHY:**
- Operator 29 Oct, the last of the six Step-up items (canonical Finding C8).
- Pre-mortem B11: "booking times were wrong (time zones, double booking)" → "server time is the authority; a double-booking guard; tests".
- Before this, a booking was free text ("Thu 18", "10:00"): no real moment and no clash check.

**FOUND (RED first):** `tests/tier1/booking-times.test.ts`, 6 of 7 fail. The one that passed ("a declined booking frees its moment") is true even without a guard.

**WHAT:**
- `db/migrations/0026_booking_times.sql`: `starts_at timestamptz`, plus partial unique indexes so one expert, and one member, have one active booking per moment. Older rows have NULL and take part in no clash check. The rollback is in the file.
- `src/lib/server/bookings.ts` `nextSlot()`:
  - the screen's weekday and time become the next such moment in South African time (UTC+2, no daylight saving; `config/bookings.v0.json`), at least `leadMinutes` ahead (60, a PROPOSAL). The design's sample date number ("18") is ignored;
  - the phone's clock is never asked;
  - unreadable input → `bad_slot`, never a guess.
- `requestBooking` stores `starts_at` and maps the unique violation to `slot_taken`, even for two requests that arrive at once. `myBookings` and `expertBookings` return `startsAt`.

**CHECKED:**
- `booking-times` 7/7:
  - the moment computed for fixed "now" values: the same day ahead, already past (next week), inside the lead time (next week), unreadable;
  - stored as computed;
  - expert clash, including two at once;
  - member clash;
  - declined or cancelled frees the moment;
  - `bad_slot`.
- Full regression: Tier-1 + unit 189/189, audits all PASS, Chromium e2e 179/179 on the production build.
- `bookings` 3/3. **Changed test:** "at most three open requests" used one moment three times, which is now (correctly) a clash; it uses three different times.

**NOT IN THIS LOOP:**
- The design still shows its sample dates (Mon 15 – Fri 19); showing the real date is a screen change (Phase 5/6).
- Expert availability (which slots a pro offers, P23), session length and overlap (discrete slots only).
- F2-24 and F2-25 (the booking screen's "First pro available" and the two optional questions): Phase 6 screens.

GUARD: `tests/tier1/booking-times.test.ts`


## L98 · DEFECT (from the L95 security review): the limiter could be starved or loosened under attack — 7 Nov 2026

**FOUND:** an automated review of the L95 commit raised three points. All three were real, and each now has a RED test:
1. **Starvation:** help-path flood counting (help requests are never limited) shared the auth limiter's two connections. A flood of help requests could use them up and push every auth limit into per-process mode.
2. **Pile-up:** with the shared store stalled, each timed-out count left its query queued in the pool.
3. **Loosening:** security-critical limits (sign-in codes, recovery) fell back to their full per-process count, so N servers allowed N×.

**FOUND (test tool):**
- The limiter tests mocked SvelteKit's env module with a snapshot taken once, so the "stalled store" tests had been talking to the real database and passed without a stall. The mock now reads live values, and the stall tests assert that no connection was ever made.
- The queue test made its 40 counts one at a time and passed even with the cap removed (a mutation survived). It now fires them as one burst.

**WHAT** (`src/lib/server/ratelimit.ts`, `flood.ts`):
- two lanes, each with its own pool: auth/write and help-flood;
- once `MAX_WAITING` (4) queries wait for a pool's connections, further counts answer locally at once (node-postgres can't cancel a queued query, so none is added);
- while a process counts alone, keys starting `mfa:`, `mfa-enrol:`, `recover:`, `passkey-enrol:` or `signup:` are limited at half, so losing the shared store makes them stricter;
- the help path is still never limited.

**CHECKED:**
- `shared-limits` 9/9: separate pools; a 40-count burst against a stalled store queues at most 4 and finishes within one budget; the critical-key halving under a stall (an ordinary key keeps its full count); and the L95 tests.
- `mfa-limit` 1/1.
- **Mutations:** halving removed → its test fails; queue cap removed → the burst test fails.

GUARD: `tests/tier1/shared-limits.test.ts`

## L99 · DEFECT (from the L98 security review): an ordinary-traffic flood could still loosen sign-in and recovery limits — 7 Nov 2026

**FOUND:**
- An automated review of the L98 commit flagged it: critical keys (`mfa:`, `recover:`, …) shared the auth lane with unauthenticated limited endpoints (sign-up, beacons).
- A flood on those filled the lane, and critical limits fell back to per-process counting. Halving per process is still looser than one shared count once three or more servers run.

**WHAT:** `src/lib/server/ratelimit.ts`.
- **Own lane:** critical keys use their own pool, which ordinary traffic can't fill.
- **Fail closed when saturated:** if that critical lane is itself saturated (an attacker-induced backlog), critical limits refuse the attempt; he tries again shortly. On a plain timeout or outage they count at half, as in L98.
- `overLimit` follows the same rules. An ordinary key on a busy lane uses its local count; the first draft wrongly answered "not limited" there, and that was fixed before commit.

**CHECKED:**
- `shared-limits` 11/11: the critical pool is distinct from the auth pool, and a saturated critical lane refuses both `limited` and `overLimit`.
- Mutation: fail-closed removed → its test fails.
- Tier-1 + unit 191/191; Chromium e2e 179/179 on the production build.

**NOTED (pre-existing test flake, not caused here):** `tests/tier1/mfa.test.ts` "replayed codes are refused" fails about 1 run in 3 locally. If a 30 s TOTP step ends between enrolment and generating the "same" code, that code belongs to a new step and is accepted. Its own loop will fix the test's timing; the product's replay rule is unchanged.

GUARD: `tests/tier1/shared-limits.test.ts`

## L100 · DEFECT (from the L99 security review): L99's fail-closed let an outsider lock staff out of signing in — 7 Nov 2026

**FOUND:** an automated review of the L99 commit (rated HIGH). L99 put every critical key on one lane and refused all of them when that lane was saturated.
- `recover:` and `signup:` are open to anyone, so a flood on them saturated the lane, and every `mfa:` check was then refused.
- On-call experts couldn't complete sign-in: a denial of service on the people the crisis path depends on. My L99 fix was wrong.

**WHAT:** `src/lib/server/ratelimit.ts`.
- Four lanes, each with its own pool:
  - ordinary limits;
  - the help-path flood mark (L98);
  - `unauth` (recover, sign-up: open to anyone);
  - `account` (`mfa:`, `mfa-enrol:`, `passkey-enrol:`: reachable only after a correct passphrase, so outsiders can't fill it).
- No blanket refusal anywhere. A busy or stalled lane falls back to this process's own count, at half for critical keys (L98).

**CHECKED:** `shared-limits` 12/12:
- three separate pools for ordinary, unauth and account keys;
- with a 30-request recovery flood against a stalled store, an honest expert's first code is not refused by `limited` or `overLimit`;
- every earlier limiter test still passes.

Also: `mfa-limit` 1/1; `recovery-feed`, `passkeys`, `identity-consent` pass.

**RESIDUAL (stated, from the same review):** while a lane is busy or the store is stalled, a failed-code count reaches only this process's memory, not the shared store. Bounded by:
- the half limit per process;
- the account lane being reachable only with a valid passphrase.

Stricter options (a pending-failure marker, or waiting on the shared write for account keys) are listed for Phase 2's staff-account work, not built.

GUARD: `tests/tier1/shared-limits.test.ts`

## L101 · The Tier-1 alert outbox: a person is alerted for every "I'm not safe" — 7 Nov 2026 (Amendment 02 Phase 1 item 4)

**WHY:**
- Pre-mortem A5, ranked #1: "'I'm not safe' made a ticket, but no person was alerted".
- Master Plan §2.2 #7: "today a Tier-1 'broadcast' is only a dashboard state".
- Canonical 31 Oct (C-69): push first, SMS if still unclaimed, then escalation to the clinical lead and the operator; no automated voice call.
- Operator 7 Nov: build the outbox with a fake sender; the real sender is a §12.3 stop.

**FOUND (RED first):** `tests/tier1/alert-outbox.test.ts`, written before the module (it could not import).

**WHAT:**
- `db/migrations/0027_alert_outbox.sql`:
  - `clinical.alert_outbox`: ticket, recipient (pseudonymous uuid, no FK), step (`push`/`sms`/`escalate`/`backup`), state;
  - the unique key (ticket, recipient, step) **is** the "exactly one alert per expert per step" guarantee;
  - no content anywhere: the text is a fixed neutral line, never stored;
  - the monitor may read status and age only (a reviewed, expected cross-store grant in `db-grants`).
- `src/lib/server/alert-outbox.ts`, `outboxTick()`, run once across servers (L96):
  - **plan:** for each Tier-1 ticket waiting for a person: push to every active primary on call at once; SMS after `smsAfterSeconds`; escalate after `escalateAfterSeconds`; backup roster on fallback;
  - **cancel:** waiting alerts for a claimed ticket;
  - **deliver:** each once, row-locked.
- `config/alerting.v0.json`: 60 s and 120 s, PROPOSALS from EMT-H1 ("escalated by 2 min"). The escalation role is a placeholder (admins) until the clinical lead and operator are named (OPEN). The alert text is fixed and content-free (COPY-UNREVIEWED).
- **Sender:** `ALERT_SENDER=fake` (CI, e2e, local runner) or `none`, the production default. With `none`, alerts wait as pending and **the monitor pages**: the new `alerts_undelivered` detector (net-health, 30 s grace). That is the honest state until Web Push/SMS senders are approved.
- **Triggers:**
  - every 10 s from the server's housekeeping;
  - at once (never awaited) when a Tier-1 request is raised, so his phone's answer never waits on an alert.
- STPA UCA-24 (no person alerted / alerted twice / alerted after a claim) added → GUARD.

**CHECKED:** `alert-outbox` 9/9:
- every active primary once, by push; not the inactive member or the backup;
- three ticks at once → one per expert, delivered once;
- a pure delivery race (alerts already waiting, three deliveries at once) → never doubled;
- not Tier 1 → nothing;
- unclaimed → SMS once, escalation without duplicates;
- claimed → nothing more;
- fallback → backup once;
- the text names no man, ticket or reason;
- sender `none` → pending and counted, the detector fires with a count only, and once a sender exists they are delivered.

**Mutations:**
- planning claimed tickets → the claim test fails;
- removing the run-once lock and the delivery row lock → the delivery race fails. That needed the fake sender to model network latency (`ALERT_FAKE_DELAY_MS`); without it the race could not occur and the mutation survived twice, which is how the test gap was found.

**Regression:** Tier-1 + unit 200/200 (45 files); audits all PASS; Chromium e2e 179/179.

**NOT BUILT, stated:**
- **Real Web Push and SMS senders** (§12.3).
- **Delivery semantics:** at-least-once across a crash between sending and the commit.
- **Escalation recipients:** these wait on named people.
- **Measured timings:** alert-to-claim time (EMT-H1) needs a real rota.

GUARD: `tests/tier1/alert-outbox.test.ts`

## L102 · DEFECT (from the L100 security review): sign-in codes shared a lane with enrolment; the limiter could be used to flood itself — 7 Nov 2026

**FOUND:** an automated review of the L100 commit. Three valid points, each with a RED test (3 of 14 failing first):
1. `mfa:` (sign-in codes) shared the "account" lane with enrolment keys. Any signed-in session, including a self-made member account, can reach the enrolment routes, so outsiders could fill the lane sign-in codes depend on.
2. A key already over its limit still sent a query to the store on every attempt, which made the limiter a free tool for flooding the store.
3. One principal could have many queries in flight for the same key and fill a lane alone.

**WHAT:** `src/lib/server/ratelimit.ts`.
- Five lanes:
  - ordinary;
  - help-flood;
  - **sign-in codes**;
  - enrolment;
  - unauthenticated critical (recover, sign-up).
- A key already over its limit on this process is refused **without** a query.
- One query per key in flight; a second concurrent call uses the local count.

**CHECKED:**
- `shared-limits` 14/14, `mfa-limit` 1/1.
- **Mutations:**
  - single-flight removed → its test fails;
  - short-circuit removed → its test fails. The first version of that test ran against a stalled store, where single-flight hid the short-circuit; it now runs against the real store, so only the short-circuit can stop the queries.
- **Regression:** Tier-1 + unit 203/203; audits all PASS; Chromium e2e 179/179.

GUARD: `tests/tier1/shared-limits.test.ts`

## L103 · DEFECT (from the L101 security review): a help-request flood could flood the experts' phones, and the roster trusted the on-call table alone — 7 Nov 2026

**FOUND:** an automated review of the L101 commit; each point with a RED test (7 of 13 failing first).
1. **Unchecked roster:** the roster read `operational.on_call` alone. An on-call row for a pending expert, a member, or an account being deleted would have been alerted. The claim path checks "verified expert"; the outbox did not.
2. **Amplification:** help requests are accepted from anyone and never refused, so N anonymous requests meant N alerts per expert per step. Delivery was oldest-first with a limit of 500, so an old backlog could starve a new request.
3. **No debounce:** every request started a fresh tick.

**WHAT:** `src/lib/server/alert-outbox.ts`.
- The roster joins accounts: verified expert, not being deleted.
- Delivery is **coalesced**: at most one message per person per channel per tick, covering every alert waiting for them ("12 people are waiting for a person"). The new `alertTextMany` in `config/alerting.v0.json` is COPY-UNREVIEWED. Newest first within a bounded batch.
- `requestTick()` starts at most one immediate tick per 2 s; the help route uses it.

**CHECKED:**
- `alert-outbox` 13/13: the roster excludes the pending, member and deleting accounts; 12 requests make one message per expert covering all 12; after a 30-alert backlog, the new request is in every expert's message that tick; 50 tick requests start at most one; plus the L101 tests (adapted to coalesced deliveries).
- **Mutations:** the roster check removed → its test fails; coalescing removed → the flood test fails.
- Tier-1 + unit 207/207.
- Chromium e2e 178/179 in the regression. The one failure was `interaction-latency` (the "I'm not safe" tap at 248 ms against 200). **Cause: I ran database tests at the same time** on this 8 GB laptop. The project memory already says never to run two suites at once. Re-run alone: 72 ms and 56 ms, 6/6 over three repeats. The product is unchanged.

**RESIDUAL, stated:** network sends still run inside the locked delivery transaction. With a real sender's latency, ticks get longer; other servers skip, never double. Moving sends out of the transaction (claim, commit, send, mark) is for when a real sender exists (§12.3).

GUARD: `tests/tier1/alert-outbox.test.ts`


## L104 · DEFECT (from the L102 security review, then an independent review of my first fix): concurrent attempts went uncounted; my first fix refused honest sign-ins — 7 Nov 2026

**FOUND (1, automated review of L102):**
- With "one query per key in flight" (L102), a concurrent attempt was counted only in this process's memory.
- Concurrent attempts spread over several servers never reached the shared count. RED: 10 concurrent attempts left the bucket below 10.

**FOUND (2, independent review of my first L104 draft, never committed):**
- The draft also refused any concurrent attempt on a critical key. A query stays "in flight" until it settles, up to about 2 s, even after its 300 ms budget has answered the caller.
- **On a slow store, an on-call expert's next sign-in step was refused after zero failures** ("Too many codes tried"). The passkey options → verify pair hits it without any human timing coincidence.
- This was the L99 fail-closed mistake again, per key.
- The same review found the per-process map never removed expired entries, so fresh keys from unauthenticated traffic grew memory without bound.

**WHAT:** `src/lib/server/ratelimit.ts`.
- **Join, don't refuse:** an attempt made while its key's query is in flight **joins** that query's answer (no second query). It is added to the shared bucket as one delta when the query settles, so every counted attempt reaches the bucket. The decision uses the joined answer plus the attempts queued behind it; with no answer in time, this process's own count at half (L98). Concurrency alone never refuses.
- **Sweep:** the per-process map sweeps expired windows every 1,000 new entries and hourly (`sweepLocal`). Above 100,000 entries the oldest ordinary entries go first; never a refusal because of the cap.

**CHECKED:**
- `shared-limits` 18/18 + `mfa-limit` 1/1:
  - 10 concurrent attempts → bucket 10;
  - 8 concurrent on a sign-in-code key under its limit → none refused, bucket 8, queries joined;
  - **the reviewer's scenario:** with a stalled store, `overLimit` → `overLimit` → one failure → `overLimit` are all allowed;
  - 5,000 fresh 1 ms keys sweep to under 50;
  - the L98 test is back to its exact meaning (refused at the 4th attempt: half of 6).
- **RED:** the same file on my first draft fails 4.
- **Mutation:** deferred delta dropped → the two counting tests fail.
- **Regression:** Tier-1 + unit 211/211; audits all PASS; Chromium e2e 179/179 on the production build (run alone).

**NOT FIXED HERE (confirmed by the same review, its own loop next):** sign-in codes are checked before verification but counted after, so a fast burst of guesses gets more than 6 tries per window. The fix is to reserve before verifying and refund on success.

GUARD: `tests/tier1/shared-limits.test.ts`

## L105 · DEFECT (from the independent review): sign-in codes were checked before verification but counted after — a burst got more than six guesses — 7 Nov 2026

**FOUND:**
- An independent review (two agents: one finder, one refuter, both confirming) found that `/mfa` and `/api/passkeys/signin/verify` read the failure count (`overLimit`) before checking the code, and counted the failure (`limited`) only after the check.
- Requests spaced just past the read's latency each saw a stale count. A burst of guesses all passed the check before the sixth failure was visible, so each 5-minute window allowed N guesses instead of 6.
- **RED:** 20 concurrent wrong codes. With the old check-then-count logic (applied as a mutation of the new function), more than 6 reached verification; with the store stalled, more than 3.

**WHAT:**
- `src/lib/server/ratelimit.ts` `guardedAttempt()`:
  - the try is **reserved** first, counted atomically and shared when the store answers;
  - over the limit → refused without running the check;
  - a success refunds its reservation, so an honest sign-in still never uses the budget;
  - a refused attempt and an error are refunded too, so only checked failures count.
- A refund reaches the shared store only if the reservation did, and never takes a count below zero. If a refund can't reach the store, an honest man loses one try in that window, never the reverse.
- Both routes use it. The read-only `overLimit` stays on the passkey options step, which checks nothing.

**CHECKED:**
- `shared-limits` 21/21: a 20-code burst lets at most 6 through to verification; with the store stalled, at most 3 (half, counting alone); ten honest successes and then six wrong codes are all checked, and the seventh is refused.
- `mfa`, `passkeys`, `mfa-limit` pass.
- **Mutation:** the old check-then-count logic → both burst tests fail.
- Tier-1 + unit 214/214; audits all PASS.
- Chromium e2e 178/179. The one failure was `interaction-latency` ("I'm not safe" tap to numbers): 240 ms against 200 at 4× CPU slowdown. L105 changes no client code. Re-run alone: 10/10 over five repeats, worst 64 ms.

**NOTED (not hidden):** this is the second time that test has gone over budget late in a full 179-test run on this 8 GB laptop (L103: 248 ms with other tests running; L105: 240 ms with nothing else running). It passes alone every time. The budget is not loosened. CI's dedicated runner and a real phone are the measurements that count; investigating why a long run slows it is its own item.

GUARD: `tests/tier1/shared-limits.test.ts`


## L106 · DEFECT (from the L104 security review, then a review of my first fix): the limiter's memory cap could be beaten, it evicted open counters, and my first fix let a recovery flood lock out sign-in — 7 Nov 2026

**FOUND:** an automated review of the L104 commit raised two points. Both are valid:
1. **The cap could be beaten:** the cap exempted critical keys, but `recover:<handle>` keys can be made up freely (any handle), so memory still grew without bound.
2. **Eviction reset counters:** to meet the cap, the sweep evicted ordinary counters whose window was still open. An attacker flooding fresh keys could reset someone's count during a store outage.

**FOUND (3, a review of my first L106 draft, never committed):**
- The draft had one cap for all keys and refused a new critical key at the cap when the store didn't answer.
- So anyone filling the map with invented recovery handles, during a store outage, would have got **new sign-in-code keys refused**: on-call experts locked out. The L99 lesson again.

**WHAT:** `src/lib/server/ratelimit.ts`.
- **One capped map per key class** (sign-in codes, enrolment, recovery and sign-up, ordinary, help-flood). A recovery flood fills only the recovery map, and the sign-in-code map can only be filled by holders of a valid passphrase.
- **No eviction:** sweeping removes only expired windows.
- **A hard cap for every kind of key, per class.** At a class's cap a NEW key is not tracked locally and the shared store decides it. If the store doesn't answer, a new critical key (sign-in, recovery, enrolment, sign-up) is refused, the safe outcome; a new ordinary key goes through.
- Existing counters are never touched. A read (`overLimit`) creates nothing and refuses nothing.

**CHECKED:** `shared-limits` 26/26 + `mfa-limit` 1/1:
- **the reviewer's scenario:** 500 invented recovery handles and 500 sign-up addresses with no store → a fresh sign-in-code attempt is not refused. RED on my first draft;
- 1,000 fresh keys don't evict an open counter (its sixth attempt is still refused);
- 1,000 invented recovery handles stay within the cap;
- at a class's cap with no store, a new key of that class is refused if critical (recovery) and let through if ordinary;
- at the cap with the store, a new critical key is decided by the shared count (allowed three times, refused the fourth).

**Mutations:**
- eviction restored → 1 fails;
- cap removed → 2 fail;
- untracked critical keys allowed → 1 fails.

**Regression:** Tier-1 + unit 219/219; audits all PASS; Chromium e2e 179/179 on the production build (run alone).

**RESIDUAL, stated:** within the recovery and sign-up class, an outsider who fills that class during a store outage gets new recovery and sign-up attempts refused until windows expire. That is a denial of recovery and sign-up only, while the store is down. It never touches sign-in, staff, or the help path, which has no limit. Refusing is the safe outcome for those two.

GUARD: `tests/tier1/shared-limits.test.ts`


## L107 · DEFECT (from the L105 security review): refunds could undo increments that never landed, or land in the wrong window — 7 Nov 2026

**FOUND:** an automated review of the L105 commit raised two valid points:
1. **Unlanded refunds:** a refund reached the shared store even when its reservation's increment had timed out or failed. That undercounts, which is fail-open.
2. **Wrong window:** a refund applied to whatever window was current, so a slow success that finished after its window ended lowered the **next** window's count.

**FOUND (while building, by reading it before running):** the window identity first travelled as a JavaScript `Date`. PostgreSQL keeps `reset_at` to the microsecond and a `Date` drops it, so "refund into the same window" would never have matched and every honest sign-in would have silently kept its reservation. A mutation run confirms it: with the `Date`, the two refund tests fail.

**WHAT:** `src/lib/server/ratelimit.ts`.
- **Refund only what landed:** each reservation carries a promise of the window its increment landed in, as exact text from `RETURNING reset_at::text`, for its own UPSERT or for the delta it joined. A refund waits for it: nothing landed → no refund in the shared store.
- **Same window only:** the refund applies only to that window (`reset_at = $2::timestamptz`, never below zero).
- **Same rule locally:** the local count is decremented only if its window is still the one the attempt was counted in.
- The key hash is computed only when a refund is actually sent. The first draft computed it eagerly and threw with no store configured, which the L106 tests caught.

**CHECKED:**
- `shared-limits` 29/29, `mfa-limit`, `mfa`:
  - a success that ends after its window → the next window keeps its count;
  - a reservation that never reached a stalled store → no refund sent;
  - a confirmed reservation → refunded once.
- **Mutations:** the window as a `Date` → 2 fail; refund without the landed check → 2 fail; refund into the current window → 1 fails.

**REGRESSION (shared by L107 and L108, run alone):** Tier-1 + unit 223/223; audits all PASS; Chromium e2e 178/179. The one failure is `interaction-latency` again, this time the home → help tap (240 ms against 200). This is the third full run in a row with one latency test over budget. The cause is traced in L109 (the test harness, not these loops); neither loop changes client code.

GUARD: `tests/tier1/shared-limits.test.ts`


## L108 · DEFECT (from the independent review of the outbox): a ticket returned by a lapsed claim alerted nobody — 7 Nov 2026

**FOUND:** the independent review rated this HIGH, confirmed by its refuter.
- When an expert claims a Tier-1 ticket and records no contact, the claim lease lapses and the sweep returns the ticket (status fallback, ST5). It is waiting for a person again.
- But the outbox's unique key (ticket, recipient, step) was already used up by the first round's alerts. So the returned ticket alerted **nobody**, not the primaries and not the backup, and the SMS/escalation clock was measured from the original raise.
- **RED:** with the new schema but the old code, the test fails: no round-1 push, no backup.

**WHAT:**
- `db/migrations/0028_alert_rounds.sql`: `crisis_tickets.alert_round`, `round_started_at`; `alert_outbox.round`; the unique key is now (ticket, round, recipient, step). The rollback is in the file.
- `triage.ts`: the lease-return sweep starts the next round.
- `alert-outbox.ts`: plans against the ticket's current round. Its SMS/escalation clock **and** the look-back window start when the round began, so a ticket returned after 24 h is no longer outside the window (the review's low finding #8).

**CHECKED:**
- `alert-outbox` 14/14, including the new test: a lapsed claim on a 26-hour-old ticket → round 1 pushes to every primary and the backup, sends no SMS straight away (the clock starts at the return), and sends SMS after the window.
- Neighbours 34/34: claim-lease, crisis-spine, the ticket model, run-once, sweep-backlog.
- **Mutation:** the round clock measured from the raise → the new test fails.

GUARD: `tests/tier1/alert-outbox.test.ts`

## L109 · FINDING: why the tap-latency test fails late in long local runs (no code change) — 7 Nov 2026

**THE SYMPTOM:** in three full local Chromium runs in a row (L103, L105, L107/L108), one of the two `interaction-latency` taps measured 240–248 ms against its 200 ms budget, at 4× CPU slowdown, late in the run (test #126–127 of 179). Run alone, it passed every time (56–80 ms).

**WHAT WAS MEASURED:**
1. **A probe from the separate latency session** (Event Timing breakdown + Long Animation Frames). The over-budget samples were almost all presentation delay (~130 of 136 ms); the tap's own event processing was ~1 ms.
2. **My first explanation, "the test taps before start-up has finished", was tested and DISPROVED.** A version that waits for a quiet main thread before tapping measured 248–448 ms. A probe comparing a 500 ms wait, an idle wait and a 3 s wait found 264–688 ms in all three.
3. **Where the time goes:** the help-screen click handler's frame (`DIV.onclick`) runs 215–549 ms at 4× slowdown, of which 101–358 ms is forced synchronous style and layout. The likely trigger is `shell.focus()` in the screen-change effect (`src/lib/MockupApp.svelte`, the accessibility focus move, C1/E1). It forces the new screen's style and layout synchronously. That cost would mostly be paid before the next paint anyway, so removing it would move it rather than remove it. Unproven.
4. **The machine:** at measurement time this laptop had **839 MB free of 7.8 GB**, with 1.4 GB in Windows memory compression. The same tap measured 56–80 ms earlier in the day.

**CONCLUSION:**
- On this laptop, the test's result is dominated by memory pressure acting on CPU-bound style and layout, and it gets worse late in long runs. Local results from it are not a valid measurement of the product.
- **The budget is not loosened and the test is not changed.** My harness change was reverted, because the evidence disproved its premise.
- CI's dedicated runner and a real phone are the measurements that count.

**OPEN (its own loop, when measurement is stable):** whether to batch or defer the focus move after a screen change, without breaking "the first Tab lands on help" (`tests/e2e/help-first.spec.ts`) or the screen announcement. It must be measured on CI or a real low-end phone, not on this laptop.

GUARD: `tests/e2e/interaction-latency.spec.ts` (it is what detects this; unchanged)

## L110 · DEFECT (from the independent review of the outbox): under a flood, a tick's message could leave waiting alerts out — 7–8 Nov 2026

**FOUND:**
- The independent review and the L103 commit review both flagged it.
- Delivery read at most 5,000 waiting alerts (newest first) and coalesced them in memory, so in a large enough flood the oldest waiting alerts were in nobody's message that tick.
- **RED:** 5,200 waiting alerts; after one tick, some were still pending.

**WHAT:** `src/lib/server/alert-outbox.ts`.
- Every waiting alert is grouped per person and channel **in SQL**: count of distinct tickets, highest id covered. There's no batch cap.
- Each person's one message covers all of their alerts up to that id, and they are marked sent together.
- Delivery also re-checks that the ticket is still waiting for a person. That guards a claim landing between the tick's cancel step and its delivery step. **Not covered by a test:** in a single tick the cancel step runs first, so the case cannot be observed; it is defence in depth.

**CHECKED:**
- `alert-outbox` 15/15 (the new test: 5,200 waiting → none left after one tick, each one in a message), `monitor` 4/4.
- Tier-1 + unit 224/224; audits all PASS.
- Chromium e2e 177/179. The two failures:
  - `crisis-ticket` "Crisis features OFF": `net::ERR_NETWORK_IO_SUSPENDED` on page load. **The laptop entered and left Modern Standby during the run** (Windows Kernel-Power event, 01:02). The crisis-ticket, crisis-retry and no-limit-on-help specs then re-ran 22/22 over two repeats.
  - `interaction-latency`, 248 ms: the L109 finding (memory pressure on this laptop).

GUARD: `tests/tier1/alert-outbox.test.ts`

## L111 · DEFECT (from the L106 security review, then two pre-commit reviews of my fix): the limiter's cap refused or freed keys it couldn't hold — 8 Nov 2026

**FOUND (1, automated review of the L106 commit):**
- **Recovery denial:** a full recovery-and-sign-up map refused NEW keys while the store was down. That was a denial of recovery for everyone, which L106 had listed as an accepted residual.
- **Bypass at the cap:** at the cap a new ordinary key counted as 1, so it was never limited.
- **CPU cost:** a full map swept itself on every miss, an O(n) scan an outsider could trigger.

**FOUND (2, an independent pre-commit review of my first draft, 3 lenses, each finding refuted or confirmed by a separate agent; 6 confirmed, 2 refuted):**
- **Inflated counts overrode a healthy store:** the new overflow sketch's collision-inflated counts **overrode a healthy shared store**. An outsider who filled the recovery class could get honest **first** recovery attempts refused for an hour, and genuine help requests marked as a flood, with the store up.
- **A moving key lost its count:** a key that moved from the sketch into the map lost its count.
- **Failed flushes dropped attempts.**

**FOUND (3, a second pre-commit review of the rework, 2 reviewers + verifiers):** the three fixes hold. But the re-queue I added was unbounded (an outsider could grow memory during an outage), gave later joiners no real "landed" promise, and a non-joining attempt ignored queued attempts. It also found four pre-existing defects outside this module (L112 onward).

**WHAT:** `src/lib/server/ratelimit.ts`.
- **Overflow sketch:** keys a full class map can't hold are COUNTED in a bounded per-class sketch (two rows; keyed hash with a per-process secret, so collisions can't be aimed; a collision only makes a limit stricter).
- **The sketch is a fallback figure only:** `localCount` returns `{own, fallback}`. A live store answer decides together with this process's exact own attempts. The sketch, and the prior count a key carries into the map, decide only when the store gives no answer. The help path's flood mark never uses the sketch: an untracked source counts 1, failing toward "unmarked".
- **Own maps:** beacons, recovery and sign-up each have their own map.
- **Rate-limited sweeps:** a full map sweeps at most once a second.
- **Bounded re-queue:** failed delta flushes are re-queued with a real promise, capped (`pendingCap`; beyond it the count is dropped, which is losable by design), and expire with their window. A non-joining attempt counts the attempts still queued for its key.

**CHECKED:**
- `shared-limits` 34/34 + `mfa-limit`, `mfa` (39 in all):
  - new keys at a full map are counted, never refused for being new and never unlimited;
  - class maps are separate;
  - sweeps ≤ 1/s;
  - with the store UP and the recovery class and sketch inflated, an honest first recovery is decided by the store (3 allowed, the 4th refused);
  - with the store UP and the flood class and sketch inflated, a genuine help request is not marked;
  - counting alone, a key moving into the map keeps its count;
  - with a store refusing connections, 50 invented keys with joiners keep at most the cap re-queued.
- **RED:** the pre-rework draft fails the 3 review tests; the first rework fails the bound test.
- **Mutations:** overflow uncounted; sweep on every miss; fallback overriding a live answer; the flood class using the sketch; prior dropped. Each fails its test.
- Tier-1 + unit 230/230; audits all PASS; Chromium e2e 179/179 on the production build (run alone).

**PROCESS NOTE:** this module needed six post-commit review rounds (L98–L107). Running the independent review **before** committing (twice here) caught 9 confirmed defects before they reached a commit. From now on, security-sensitive modules get a pre-commit review.

GUARD: `tests/tier1/shared-limits.test.ts`

## L112 · DEFECT (from the independent review): anyone who knew a staff handle could lock that expert out of signing in — 8 Nov 2026

**FOUND:**
- An independent review rated this HIGH, confirmed by its refuter. `/signin` kept its own per-process limiter: a `Map` keyed only by handle, never swept.
- Five wrong passphrases from **anyone** locked that handle for up to 15 minutes, including an on-call expert's during a crisis.
- The same review found that JavaScript's `toLowerCase()` and PostgreSQL's `lower()` fold some Unicode handles differently, so look-alike handles opened fresh limiter buckets for one account.

**OPERATOR DECISION (8 Nov 2026, asked in session; recorded verbatim in `operator/OPERATOR_ANSWERS_2026-11-08.md`):** "Delay staff, lock members".

**WHAT:**
- `src/lib/server/handle.ts` (new): `canonicalHandle()`. A handle outside `[A-Za-z0-9_]{3,24}` cannot exist and is refused before any limiter key or hash. Used by sign-in and both recovery routes.
- `src/lib/server/auth.ts` `passphraseStep()`:
  - **members, and unknown handles** (so existence never shows): five failures in 15 minutes lock the handle, on the shared limiter (its own key class), reserved before the check (`guardedAttempt`, so a burst can't get past five), refunded on success;
  - **staff** (an account with a second factor): never locked out at this step. Recent failures add a delay (250 ms doubling, capped at 4 s), and the second factor (L105) stays the hard limit;
  - accepted by the operator: the response pattern can show which handles are staff.
- `src/routes/signin/+page.server.ts`: the old map is removed and the route uses `passphraseStep`.
- `src/lib/server/ratelimit.ts`: `signin:` is a critical key with its own class; `peek()` reads a count without adding to it.

**CHECKED:**
- `signin-step` 6/6:
  - a member is locked after 5 (even the right passphrase is refused);
  - a 20-wrong burst lets at most 5 through to the check;
  - honest sign-ins use no budget;
  - staff with 12 wrong passphrases can still sign in, the second factor still required, the delay capped;
  - an unknown handle behaves like a member;
  - impossible handles (`İadmin`, `ﬀoo`, a space, length) make no limiter query and no hash.
- **Mutations:** staff locked like members; check-then-count; no format check. Each fails its test.
- **FOUND while running it:** the burst test exposed a pre-existing audit-chain defect (L113). The L112 regression had 3 Tier-1 failures from it, all fixed by L113.
- **Regression (shared with L113, run alone):** Tier-1 + unit 238/238; audits all PASS; Chromium e2e 179/179.

GUARD: `tests/tier1/signin-step.test.ts`

## L113 · DEFECT (found by L112's burst test): concurrent audit writes FORKED the hash chain, and an intact log read as tampered — 8 Nov 2026

**FOUND:**
- L112's test makes 20 failed sign-ins at once, each writing an audit event. The next Tier-1 run reported the audit chain broken at row 24 with no tampering, and three chain tests inherited it.
- **The cause, in the trigger itself** (`0002_audit_chain.sql`): the row's id is assigned **before** the trigger takes its lock, and the trigger then linked each new row to the row with the **highest id**, not the last one chained.
- Under concurrency that does not just reorder the chain, it **forks** it. Measured on a database built the old way: 200 concurrent rows, only 192 distinct predecessors.
- So `verify_chain()`, and the monitor's `audit_chain_broken` detector that pages and opens an evidence pack, would report tampering under any real burst of activity.
- **RED, made reliable:** a single 40-row burst caught it about half the time, so the test became 5 rounds × 50 concurrent writes on 20 connections. It fails 3 of 3 runs on the old schema (false breaks at rows 54, 59, 60).

**WHAT:** `db/migrations/0029_audit_chain_seq.sql`.
- **`chain_seq`:** assigned **inside** the lock (last + 1, unique). The trigger links to the row with the highest `chain_seq`, and `verify_chain()` walks `chain_seq` (a row with no position is reported).
- **Existing rows:** back-filled by following the actual hash links. A forked history can't be made linear without re-hashing, which an audit log must never do, so rows on another branch stay unnumbered and are honestly reported. No production database exists, and every local and CI database is rebuilt with this migration first.
- The rollback is in the file. The monitor's wrapper is `SECURITY DEFINER`, so it needs no grant change.

**CHECKED:**
- `audit-chain-concurrency` 2/2, green 3 of 3: the chain verifies after every concurrent round, and a real tamper after concurrent writes is still detected at exactly the tampered row, and clears when restored.
- A database built the old way, forked, then migrated: verification still reports the fork (row 3), as it must.
- Chain-related suites: crisis-spine, audit-queue, incidents, audit-failopen.
- **Regression (shared with L112, run alone):** Tier-1 + unit 238/238; audits all PASS; Chromium e2e 179/179.

GUARD: `tests/tier1/audit-chain-concurrency.test.ts`

## L114 · Phase 0 records: the operator's 6 and 7 Nov sections and the CLAUDE.md update, applied with his yes — 8 Nov 2026

**OPERATOR (8 Nov 2026, in session; questions and answers recorded in `operator/OPERATOR_ANSWERS_2026-11-08.md`):** decision 1 "Append both and commit"; 1b "Add the clarification"; decision 2 "Apply all of it". The same record holds his other answers given that day:
- build against the proposals;
- the screen questions per the documents' recommendation;
- withdraw a wrong crisis row at once;
- TypeScript 7 now plus the three strictness rules;
- semantic red for click-to-call now (CLINICIAN-UNSIGNED);
- patches plus svelte-check;
- no push, no hosting;
- demo date 10 Nov;
- the standing instruction to continue to the end of Phase 8, taking recommended options.

**WHAT:**
- **`operator/OPERATOR_DECISIONS_2026-10-19.md`:**
  - checked first to be the frozen file (sha256 `a5e97070…706e3`);
  - the canonical 6 Nov and 7 Nov sections (canonical lines 933–993, sha256 checked `87d58f11…bab58b6`) appended word for word under one separator line;
  - line 407 replaced by the canonical line, which carries the 7 Nov clarification;
  - **committed for the first time since 20 Oct.**
- **`CLAUDE.md`:** the approved diff in `docs/proposals/phase0-records-2026-11-07.md`, all 7 changes:
  - READ FIRST;
  - header dates;
  - scope;
  - the crisis-numbers line, Cipla by label only, its digits gone from CLAUDE.md;
  - the visual rule: the app matches the website; help and crisis screens stay plain;
  - design authority;
  - the H5 MFA note;
  - §12.4 dial helplines, check police and ambulance against their official source.
- **Applied change by change:** `git apply` refused the proposal's hand-written hunk counts, so each approved old→new pair was applied exactly. The crisis line was matched by its unique opening, because the proposal omits its digits.

**CHECKED:** `no-typed-numbers` PASS (316 files; CLAUDE.md now has no digits); `handover-drift`, `secret-scan`, `token-diff`, `plan-tracker` PASS. No code changes.

**UNBLOCKED:** Phase 5 (the front-end refresh), once the Phase 1 guard tests are done (they are: L90).

GUARD: `scripts/audit/no-typed-numbers.mjs`

## L115 · DEFECT (from the L112 security review): a burst of staff passphrase guesses skipped the delay — 8 Nov 2026

**FOUND:**
- An automated review of the L112 commit: the staff delay was computed from a read taken **before** the attempt.
- Twenty simultaneous wrong guesses all read "no recent failures" and none was delayed, so the delay only slowed guesses made one at a time.
- **RED:** on the L112 code, 0 of 20 simultaneous guesses waited.

**WHAT:** `src/lib/server/auth.ts`.
- Each staff attempt **reserves its place in the shared count first** (`guardedAttempt` with a limit that can't be reached, so it is never refused), then waits for that place (250 ms doubling, capped at 4 s).
- A success gives its place back. Still never a lockout for staff (operator 8 Nov).

**CHECKED:** `signin-step` 7/7. The new test: 20 simultaneous wrong staff passphrases → every one after the first waited, at least 14 for the full cap, none refused, and the right passphrase then still gets through.

**Regression:** Tier-1 + unit 239/239; audits all PASS; Chromium e2e: all 179 existing tests pass. The new L116 rehearsal spec (written meanwhile) was picked up in this run and failed on its own first step; it is L116's to fix.

**RESIDUAL (stated):** without per-source limits, which need the proxy client-address setting (Phase 2), staff passphrase guessing continues at the throughput the capped delay allows. The second factor (6 tries per 5 minutes, shared, reserved before the check, L105) is what protects a staff account.

GUARD: `tests/tier1/signin-step.test.ts`

## L116 · Phase 4: one demo path per role, defined and rehearsed end to end — 8 Nov 2026 (demo 10 Nov)

**WHY:** Amendment 02 Phase 4 and Master Plan §2.7: "one perfect path per role … plus the help path and failure handling". The paths were "not yet defined anywhere, so define them first". Operator, 8 Nov: demo on 10 Nov.

**WHAT:**
- `docs/submission/DEMO_PATHS.md`: the help path; member (join through the design's screens, share, check in, "I'm not safe" → numbers, then "Sent to the on-call team"); another member (Report button); expert (verified by a person, second factor, on call, claims the Tier-1 ticket, records first contact); moderator (second factor, removes the reported post; the distress queue is untouched); failure (a cold open with no signal). Limits are stated first.
- `tests/e2e/demo-rehearsal.spec.ts`: rehearses exactly those steps as one story across separate browser contexts, on synthetic accounts. Each step is timed into `test-results/demo-rehearsal.json` (a machine's pace). Every rehearsal screen is checked against the script's "do not claim" words.

**CHECKED:** the rehearsal 3/3, with the help step's `/help` under 50 KB and script-free asserted. **First run failed** on its first step: it clicked the hidden keyboard skip link instead of the landing screen's visible button. Fixed to use the design's own button.

**Regression (shared by L116–L119, run alone):** Tier-1 + unit 241/241; audits all PASS; Chromium e2e 182/183. The one failure: `a11y` "staff pages, signed in" hit its 10-minute timeout inside `signInAsSyntheticExpert` (the moderator-verification step), and the run took 20.6 min instead of about 11. No sleep event was logged (only power-source changes). Re-run alone: 1/1 in 12 s. The whole a11y spec alone: 47/47 in 1 min. In the full run this spec runs first, so no earlier test caused it. **Unexplained and unreproduced**; if it recurs, it gets its own investigation.

GUARD: `tests/e2e/demo-rehearsal.spec.ts`

## L117 · A signed-in man opens the app on Home, not the landing page — 8 Nov 2026

**WHY:** noted in L88 ("online, a signed-in man opening `/` also lands on A0 Landing"); Phase 4 demo readiness.

**WHAT:** `src/lib/MockupApp.svelte`.
- Once the session check says he's signed in, a plain `/` (no `?screen=`) moves from Landing to Home.
- **Done on the client, deliberately:** rendering Home on the server would make the cached app page differ by session, breaking L88's guarantee that it holds nothing about who is signed in.
- A deep link is always honoured.

**CHECKED:** the new e2e: signed out → Landing; signed in → Home; `?screen=rooms` → Rooms. `onboarding` 3/3; `offline-cold-open` 4/4 (the cached page is unchanged).

**Regression:** see L116 (shared).

GUARD: `tests/e2e/onboarding.spec.ts`

## L118 · The app can be installed with an icon: a neutral one — 8 Nov 2026 (Phase 4, U9)

**FOUND (RED first):** `tests/unit/icons.test.ts` failed: the manifest had `"icons": []`.

**WHAT:**
- `tools/gen-icons.mjs` draws the icons pixel by pixel and encodes the PNGs with Node's own zlib, so no dependency is added. Output is deterministic. Colours come from `tools/palette.mjs` (INK ground, TINT ring), never typed.
- **Neutral, per the operator's 24 Oct choice:** an abstract ring, nothing that says "men's mental health" on a home screen.
- `static/icons/`: 192 px, 512 px, a maskable 512 px with the motif inside the 80% safe zone, and an SVG. `static/manifest.webmanifest` names all four.

**CHECKED:** `icons` 2/2: the manifest names the sizes; each file is a real PNG of the size it claims and is byte-identical to a fresh generator run. Looked at by eye. Not checked: whether an installed app can change its icon later (Master Plan §2.6 notes this as unknown).

**Regression:** see L116 (shared).

GUARD: `tests/unit/icons.test.ts`

## L119 · Demo script v2 and claim reconciliation — 8 Nov 2026 (Phase 4, U12)

**WHAT:** `docs/submission/DEMO_SCRIPT.md` v2.
- **New segments:**
  - 1b, a signed-in man's "I'm not safe": the numbers first, then "Sent to the on-call team", and the expert claims and records first contact. It says plainly that the alert to a phone is a test sender for now;
  - 1c, no signal at all.
- **"Do not claim"** gains two lines: no phone is alerted yet; rehearsal timings are a machine's.
- **A claims table:** every figure said aloud, with where it was measured on 8 Nov:
  - the card: 5,732 bytes, 0 scripts, 7 rows;
  - "6 of 6 injected faults";
  - "29 of 29 screens offline";
  - the roster's "about 23 seconds": 22.7 s computed, 23.4 s simulated mean, synthetic only. That figure was not in its report verbatim, so it was checked before it went in.

**CHECKED:** each cited figure was re-read from its source file.

GUARD: `tests/e2e/demo-rehearsal.spec.ts` (rehearses the script's paths and checks its "do not claim" words on screen)

## L120 · The three high-severity dependency findings patched (operator-approved, §12.3) — 8 Nov 2026

**OPERATOR (8 Nov 2026, `operator/OPERATOR_ANSWERS_2026-11-08.md`):** "Patches + svelte-check" — the security patch upgrades found by the 7 Nov audit.

**WHAT:**
- `vite` 8.3.0 → **8.3.6** and `zod` 4.6.5 → **4.6.7**, both exact pins in `package.json`.
- `source-map-js` 1.2.1 → **1.2.2** (transitive, via `npm update`).
- **Moved with them, within the ranges those packages declare:** `rolldown` and its platform builds 1.2.8 → 1.2.16 and `@oxc-project/types` (required by vite 8.3.6); `postcss` 8.5.28 → 8.5.32 and `nanoid` 3.3.19 → 3.3.20 (the chain that carries source-map-js).
- Maintainers checked: vite (yyx990803, vitebot), zod (colinhacks), source-map-js (7rulnik).

**CHECKED:**
- `npm audit`: 17 findings (3 high) → **14 (0 high)**.
- Left on purpose: the low and moderate findings that need a major `@sveltejs/kit`/adapter upgrade or vitest 5.1.0, plus a Stryker chain with no fix. None was approved, so each remains listed.
- Tier-1 + unit 241/241; audits all PASS; Chromium e2e 183/183 on the new bundler's build. `bundle-budget`: 110.0 KB gz client JS (budget 300). The L116 a11y timeout did not recur.

GUARD: `.github/workflows/ci.yml` (its dependency-audit step; `scripts/audit/ci-pins.mjs` checks the step is present)

## L121 · Type checking turned on and ratcheted; the three strictness rules enforced — and why TypeScript 7 is parked — 8 Nov 2026

**OPERATOR (8 Nov 2026):**
- decision 10, "Upgrade now + the 3 rules" (no `any`, every state handled, zod at every edge);
- §12.3, svelte-check approved.

**DEVIATION FROM THE OPERATOR'S ANSWER, with reason (taken under his standing instruction to choose the recommended option when a question arises):**
- TypeScript 7.0.2 no longer exports the classic JavaScript API; its package exposes only `./unstable/*` entry points.
- `svelte-check` 4.7.8 declares `typescript: ^5 || ^6`, and SvelteKit 2.70.3 declares `typescript: ^5.3.3 || ^6`.
- Upgrading now would break type checking of every `.svelte` file and the framework's own TypeScript integration. **TypeScript 7 is parked** until SvelteKit and svelte-check support it. The three rules are enforced now, on TypeScript 6.

**WHAT:**
- `svelte-check` 4.7.8 (dev, exact pin).
- `scripts/audit/type-ratchet.mjs`, the 24th audit in `run-all`, with `config/type-baseline.json`. Three counts, each allowed only to go **down**:
  1. svelte-check errors per area;
  2. explicit `any` in `src`;
  3. request handlers reading a body with no zod schema.

  `--write` locks in a lower count.

**BASELINE (honest, 8 Nov):**
- **svelte-check: 831 errors**:
  - src 281, tests 483, tools 64, other 3;
  - 39 warnings.
- 448 of the 831 are one cause: Node's type definitions are not installed (`process`, `Buffer`, `__dirname` unknown). Fixing that needs `@types/node`, a dependency **not** approved, so §12.3 stops it. It is listed for the operator.
- About 250 are implicit `any`s, mostly in tests and tools.
- Explicit `any` in src: 18.
- **11 handlers read a body with no zod schema:**
  - the staff and sign-in form actions: `/expert`, `/mfa`, `/mfa/enrol`, `/moderate`, `/recover`, `/review`, `/signin`, `/verify`;
  - `/api/expert/credentials` (multipart);
  - the two passkey verify routes.

  Each will be moved onto a schema in later loops; the count may only fall.
- Rule 2 ("every state handled") has no honest static count; svelte-check's exhaustiveness errors are inside count 1.

**CHECKED:**
- **Mutation:** one new `as any` in src → the audit fails (18 → 19).
- Tier-1 + unit 241/241; all 24 audits PASS; `npm audit` still 0 high.
- No app code changed, so the browser suite was not re-run (L120's run, 183/183, covers the built app).

GUARD: `scripts/audit/type-ratchet.mjs`

## L122 · Honest copy: eight false or invented lines taken off the screens — 8 Nov 2026

**WHY:** worklist items from the 8 Nov inventory. The design (mock-up) carries lines that no record supports. The demo is on 10 Nov, and a judge reads the screen, not the ledger.

**WHAT (each line came from the design; the override wins, the design's words stay the default, all marked COPY-UNREVIEWED in `config/copy-overrides.v0.json`):**
- "Men's Conference SA NPC" (notice footer and "Who we are"): no company record exists, so none is invented → "company registration in progress".
- "Full notice, all three languages" → removed; the app has five languages and the notice is English only.
- "Nothing you agree to here can be used against you" → removed (nobody has checked the promise).
- "Moderator · supervised weekly" → "Moderator" (no cadence is decided).
- "Add a photo (optional)" in the composer → the control is dropped (a DROP seam in `tools/convert-mockup.mjs`). The LOCKED media rule allows no photos.
- The 5- and 6-day streak bar → no marks, "No streaks here." (17 Oct no-streaks decision).
- "Sharp. See you tomorrow." after any mood → "Checked in. See you tomorrow."
- The demo notification "Your crisis numbers were re-checked. All current." → filtered out: no person has checked them (§12.4).
- New seams in `tools/convert-mockup.mjs`: `popiaLead`, `popiaFooter`, `moderatorTag`. They are filled in `src/lib/mockup-runtime/wire.js`.
- `src/lib/server/consent-wording.ts`: the `notice_read` wording now includes the notice's lead and footer as shown. The wording version is a content hash, so the change gives a new version and old consents keep the wording they were given.

**STILL ON SCREEN (not invented around; listed in `HONESTY_REPORT.md` §0):** "Numbers checked 4 September 2026"; "Gone in 30 days"; "12 months after your last visit"; "hosting is in South Africa"; open member→expert DMs (`dm.ts`).

**CHECKED:**
- RED first: `tests/e2e/honest-copy.spec.ts` (8 tests) and `tests/unit/consent-notice.test.ts` (2 tests) failed before the change and pass after.
- `demo-rehearsal` `FALSE_LINES` now includes each removed line.
- Full regression run alone: Tier-1 and unit 243/243; browser (Chromium, production build) 191/191.
- **The type ratchet caught this loop:** the new `wire.js` lines added 4 svelte-check errors (281 → 285). The fix is JSDoc types only, which brings it back to 281. All 24 audits pass.
- One test changed its expectation: `privacy-checkin` asserted the old "Sharp" title.

GUARD: `tests/e2e/honest-copy.spec.ts`, `tests/unit/consent-notice.test.ts`, `FALSE_LINES` in `tests/e2e/demo-rehearsal.spec.ts`; `scripts/audit/type-ratchet.mjs` caught the type regression.

## L123 · Demo script v2.1, honesty report §0 (8 Nov) and the USB demo runbook — 8 Nov 2026

**WHY:** the script's sections added up to 11 min 15 s under a "6-minute" title, and step 1b.3 said something the app does not do after a cold open with no signal. The 22 Sep honesty report had five lines that are no longer true, and it did not say that CI evidence after 2 Oct is unsupported. There was no written way to run the demo on a phone without hosting (operator 8 Nov: no hosting).

**WHAT:**
- `docs/submission/DEMO_SCRIPT.md` v2.1:
  - a running order of 5 min 45 s, an "if asked" list and a 3-minute version;
  - 1b.3 limited to "signal drops while he is in the app", with the cold-open caveat;
  - "Do not claim" gains per-record keys and the rule of three.
- `docs/submission/HONESTY_REPORT.md` gains a new §0 (8 Nov) at the top; §1–10 are kept as written. §0 covers:
  - the stale lines: per-process limits, no queue worker, "the machine cannot run the DB", the Fly.io lift;
  - CI after 2 Oct;
  - a table of every false line, fixed or still on screen.
- `docs/runbooks/demo-usb-rehearsal.md` (new):
  - `adb reverse` over USB (localhost counts as a secure origin, so the service worker and secure cookies work);
  - a fresh seeded DB;
  - open the app twice with signal;
  - the airplane-mode cold open;
  - the Y1–Y6 demo-day checklist.
  - **Not yet tried on the operator's phone**; the runbook says so.
- `FALSE_LINES` in `tests/e2e/demo-rehearsal.spec.ts` gains `/built to .*per-record|per-record key/i`. The file also carries the L122 lines; they are committed together because they are one array.

**CHECKED:**
- Browser specs on the production build: demo-rehearsal, honest-copy, privacy-checkin and onboarding. 17 passed, 1 failed, 1 did not run.
- The failure: "one story across the roles" hit its 2-minute timeout at the moderator's verify step, right after the server logged `app_shed` (load shedding). 825 MB of memory was free.
- **Re-run alone: 3/3 in 22.9 s.** The full L122 run had also passed it. Recorded as a flake under memory pressure (the same cause as L109), not a code fault. That the app sheds the staff verify step under memory pressure is correct behaviour; the 2-minute test then waits it out.

GUARD: `FALSE_LINES` (`tests/e2e/demo-rehearsal.spec.ts`) for the per-record claim. The script's timings, the runbook and the report are documents: **GUARD: none possible — whether a spoken script matches the app is checked by rehearsal, not code**; the operator reviews it.

## L124 · CI's report step repaired, and every workflow `run:` block now parse-checked — 8 Nov 2026

**DEFECT (since `e3942a1`, 2 Oct):** a JavaScript `String.replace` used a replacement *string* containing `$'`. In a replacement string, `$'` means "the text after the match", so the edit spliced a later line into a quoted grep pattern in the report step of `.github/workflows/ci.yml`. The result: an unclosed quote, and a shell that cannot parse the step. Every CI run since then would fail that gate. Each "CI green" claim after 2 Oct is therefore unsupported; `HONESTY_REPORT.md` §0 says so.

**WHAT:**
- `.github/workflows/ci.yml`: the step-count line is restored as one line: `[ "$(grep -c ': *success$' SUMMARY.txt)" -ge 27 ] || …`. The fix was written with a function replacement, never a replacement string.
- `scripts/audit/ci-pins.mjs` gains a sixth check. It:
  - takes every `run:` block, block scalar or inline;
  - replaces each `${{ … }}` with a placeholder;
  - runs it through `bash -n`;
  - fails with `file:line` and bash's first error line.

  If there is no bash, the audit **fails**, saying the check could not run; it never passes silently.
- `HONESTY_REPORT.md` §0: the cause is corrected, the repair is recorded, and it states that **no CI run has happened since** (nothing is pushed: operator 8 Nov).

**CHECKED:**
- `ci-pins` PASS on the fixed file.
- **Mutation:** the 2 Oct file was restored (`git show HEAD:.github/workflows/ci.yml`), and the audit FAILS with `ci.yml:318: this run: block is not valid shell — … unexpected EOF while looking for matching '`. After restoring the fix it PASSes again.
- All 24 audits pass.

**LIMIT:** `bash -n` checks syntax only. A step that parses but greps the wrong thing still passes; only a real CI run on a push proves the workflow.

GUARD: `scripts/audit/ci-pins.mjs` (the `bash -n` check on every `run:` block, mutation-tested against the broken 2 Oct file).

## L125 · Demo preflight: refuse a database where test experts would show on A22; Node and pg type definitions installed (approved) — 8 Nov 2026

**WHY:** worklist #5 (E-119). The e2e suite creates and verifies experts through the real screens. On a database that has been tested against, those experts are listed on A22 beside the seeded ones, and one of them can sit on the on-call roster. Example: `a11y_expert_…`, found on this machine's database.

**WHAT:**
- `tools/demo-preflight.mjs` (new, read-only) checks every account that is not deletion-requested.
  - **It fails** on any verified expert, or any on-call account, not created by `seed-demo`, and when there is no seeded on-call expert.
  - **It warns** about other non-seed accounts.
  - The decision is the pure function `assessDemoDb`.
- `docs/runbooks/demo-usb-rehearsal.md` step 1 runs it after seeding: it must print PASS.
- **`@types/node` 24.19.2 and `@types/pg` 8.23.1** (dev, exact pins, each released more than two weeks ago).
  - Approved in writing: `@types/node` in the 31 Oct confirmation of the 29 Sep approval, `@types/pg` in the 31 Oct approvals round 2 (decisions file lines 921 and 905).
  - L121 listed `@types/node` as unapproved; that was wrong. The decisions file records the approval.
  - One transitive package was added: `undici-types` 7.24.6 (MIT; Node's own HTTP client types).

**CHECKED:**
- RED first: `tests/unit/demo-preflight.test.ts` (5 tests) failed with no module, then passed.
- On this machine's tested-against database, the preflight **FAILS**, naming the a11y test expert (verified and on call). After `reset_db` (migrate, provision, seed) it **PASSES** (5 accounts).
- **Type ratchet: svelte-check errors 831 → 289** (src 281 → 226, tests 483 → 24, tools 64 → 37, other 3 → 1). The baseline is locked lower with `--write`.
  - The ratchet first caught this loop's new tool adding 6 errors (all `process` and `pg` with no types); the packages removed them.
  - **21 `@ts-expect-error` directives are now unused.** They are worklist #63 (`.d.ts` declarations); one was removed here.
- `npm audit`: 0 high, 0 critical (14 low or moderate, unchanged).
- Tier-1 + unit: 248/248.
- Audits: **23 of 23 PASS** with the database environment loaded (0 SKIP). The type packages change no runtime code, so the browser suite was not re-run.

**CORRECTION (L121, L122, L124):** those entries said "24 audits". `run-all` has **23**; I miscounted in L121 and repeated it. Also, in L122 and L124 I quoted the audit result from a run whose output filter hid SKIP lines. Their PASS results stand: `tier1.sh`, which those loops' regression ran, loads the database environment and prints the whole summary including SKIP. But a filter that hides SKIP is not evidence. From this loop on, `regress.sh` (scratchpad) prints PASS, FAIL and SKIP counts separately, and a SKIP is never green.

GUARD: `tests/unit/demo-preflight.test.ts` and the runbook step (`tools/demo-preflight.mjs` must PASS); `scripts/audit/type-ratchet.mjs` (the lower baseline).

## L126 · A face that was never saved shows plain placeholder art offline, never a broken image — 8 Nov 2026

**WHY:** worklist #6 (P4-X4; Showcase Readiness V5). On a first visit followed by no signal, Landing showed **24 broken-image avatars**. This is demo segment 1c (the airplane-mode cold open). The operator's Q11 answer: "simple placeholder art (coloured circles / initials) when a picture isn't saved. No extra data." (`MCSA_Showcase_Readiness_v1.md` line 261).

**WHAT:**
- `src/service-worker.ts`, avatar branch: when a face is neither cached nor fetchable (offline, or not ok), the worker answers with a plain circle.
  - The circle is an SVG of about 200 bytes made in the worker: palette `WASH` fill and a `TINT` ring, imported from the tokens module (no typed hex).
  - It needs no file and no data, and satisfies CSP `img-src 'self'`.
  - It is sent `no-store` and **never cached**, so the real face still arrives once there is signal.
- Initials were not used: every avatar `<img>` has `alt=""` and no handle, so the worker has no name to draw. Circles are the other half of the Q11 answer.

**CHECKED:**
- RED first: a new test in `tests/e2e/offline-cold-open.spec.ts` installs the worker, forgets every saved face, goes truly offline (requests aborted, not only `setOffline`), and opens Landing cold. Result: **24 broken images** (matching V5). After the fix: 0.
- The same test asserts that no face was saved while offline. **Mutation:** making the worker cache the placeholder fails it (24 saved).
- Full regression, run alone:
  - audits 23 of 23 PASS (0 SKIP);
  - Tier-1 + unit 248 passed;
  - Chromium browser suite on the production build 192 passed. That includes all 5 offline cold-open tests and the crisis-path and help-card specs (the worker also serves the help card; that branch is unchanged).
- The 3 Tier-1 failures and 1 browser failure in that run are L127's tests, written RED during the run. L127 records them.
- **Process fix:** the scratchpad `tier1.sh` exits 0 even when a test fails (its last command is a grep). Earlier loops quoted the pass counts, not the exit code, so their claims stand. `regress.sh` now treats any `FAIL` line as not green.

**LIMIT:** tested in Chromium only. WebKit completes no offline navigation under the test tool (known since 1 Oct), and a real phone is the operator's rehearsal.

GUARD: `tests/e2e/offline-cold-open.spec.ts` ("a face that was never saved shows plain placeholder art"), mutation-tested.

## L127 · The expert's Claim tap: a repeat is his, the button waits with words and never sticks, and every answer is honest — 8 Nov 2026

**WHY:** worklist #7 (E-133, F15). On the expert demo path, a double tap on Claim for a Tier-1 ticket showed "Another expert claimed this ticket first", and that was false: it was his. It is the claim path, so this loop ran alone and test-first.

**WHAT:**
- `src/lib/server/triage.ts` gains `claimResult(ticketId, expertId)`, which returns one of four answers:
  - **won**: his tap claimed it;
  - **yours**: he already holds it;
  - **taken**: another expert holds it now;
  - **gone**: nobody holds it, because it is back in the queue after a lapsed lease, closed, or there is no such ticket.

  It runs `claimTicket`'s single conditional UPDATE, so only the winner writes the 'claimed' event and the audit entry. A malformed id is "gone", not a 500 as before. `claimTicket` itself is unchanged; the existing Tier-1 tests use it.
- `src/routes/expert/+page.server.ts`: the claim action uses `claimResult`. Authorisation is unchanged (`requireStaff(['expert'])` first).
- `src/routes/expert/+page.svelte`:
  - On submit, the Claim button is disabled and reads "Claiming…", with `aria-busy` and the label announced.
  - It is **never left stuck** on a live ticket: it comes back after 15 s (a lost or aborted POST) and when the page is restored from the back/forward cache. A re-tap is safe, because the server answers "yours".
  - JS off: a plain form POST, as before.
  - The answers shown (plain expert copy):
    - "Claimed. The ticket is yours: record first contact to keep it."
    - "You already claimed this ticket. It is yours: record first contact to keep it."
    - "Another expert claimed this ticket first."
    - "That ticket is not waiting for a claim any more: it was closed, or it is back in the queue below."

**INDEPENDENT REVIEW (pre-commit, fresh agent, given the code):** no critical issue. It confirmed the server logic: no path tells an expert a ticket is his when it is not. Its findings, all fixed here:
- **(medium)** the button could stay stuck disabled after an aborted POST or a back/forward-cache restore → the 15 s and `pageshow` resets, plus `aria-busy`;
- **(low-medium)** the "already yours" line did not say to record first contact, while a lapsed-but-unswept lease is still his → it does now;
- **(low)** a ticket back in the queue was reported as "another expert claimed it" → the new "gone";
- **test gaps** → the counts after the other expert's attempt, a Tier-1 assertion, and the lapsed-lease, sweep and re-claim case.

Not fixed (nit): with several tickets, the error line is not placed beside the ticket it concerns. Each message now says which case it is.

**CHECKED:**
- RED first: `tests/tier1/claim-repeat.test.ts` and `tests/e2e/claim-repeat.spec.ts` failed before the code existed (in the L126 run: 3 and 1 failures). Now: Tier-1 claim tests 19/19 (claim-repeat, claim-lease, crisis-spine, crisis-ticket-model). Browser: claim-repeat and staff-authz 2/2.
- The browser test proves:
  - "Claiming…" with `aria-busy`, and a second submit is blocked;
  - the 15 s reset (Playwright clock);
  - the `pageshow` reset;
  - the real claim, then a resubmitted form saying "already … yours", and never "Another expert".
- **Mutations, each caught:**
  - the 'yours' branch answering 'taken' (Tier-1: 2 failed);
  - 'gone' answering 'taken' (1 failed);
  - the button never disabled (browser fails at toBeDisabled);
  - the 15 s reset removed (browser fails at toBeEnabled).
- Full regression alone: audits 23 of 23 PASS (0 SKIP); Tier-1 + unit 252/252; Chromium browser suite on the production build 193/193.

**LIMIT:** the browser check of the waiting state blocks the submission in the page, so it proves the client handler, not a real slow network. The server behaviour is proven by the Tier-1 tests against the real database.

GUARD: `tests/tier1/claim-repeat.test.ts`, `tests/e2e/claim-repeat.spec.ts` (mutation-tested).

## L128 · Tracker brought up to date and checked; the deck outline and technical summary drafted and claim-checked in three rounds; a guard so the script never quotes a removed line — 8 Nov 2026

**WHY:** worklist #12 (tracker hygiene) and #13 (G-010, Claude's part: deck outline and technical summary). The tracker had stale rows. The submission needs a deck outline and a technical summary whose every claim is true.

**WHAT:**
- `tools/gen-plan-tracker.mjs`:
  - 16 Phase 4 rows (`A2-P4-*`) for Amendment 02 §5 Phase 4 items with no Annex B id;
  - `A2-P1-04` split into the outbox, `-04b` NEVER_SHED and `-04c` the database-stall game day.
  - `config/plan-tracker.v0.json` statuses updated for L71–L127; `docs/plan/v2-tracker.md` regenerated.
- **The statuses were then checked:** 14 rows, one skeptic agent each, read-only, told to refute. 8 held. 6 were only partly met and are now in progress, each with what remains:
  - A2-P1-04;
  - E-119: two other Showcase V3 faults remain (the same face for every expert; a badge spilling out of its card);
  - E-162;
  - A2-P4-PATHS: the expert, moderator and reporter paths are 1–4 screens; some steps run through the API;
  - S-538, which was then completed: see below;
  - A2-P1-12 and A2-P1-14 held as in progress.
- **Found by that check and fixed here:**
  - `DEMO_SCRIPT.md` §3 told the presenter to say "Sharp. See you tomorrow.", a line L122 removed from the app. The header said "Sections 2–6 are unchanged and still true" (false after L122) and "every path is rehearsed end to end" (it is not: sections 4, 5 and 5d are not). Both corrected.
  - **GUARD:** the removed lines now live in one list, `tests/e2e/false-lines.ts`. It is shared by `tests/e2e/demo-rehearsal.spec.ts` (screens) and the new `tests/unit/presenter-docs.test.ts`, which fails if the script, demo paths, deck outline, technical summary or runbook quotes any of them. `docs/submission/HONESTY_REPORT.md` is excluded, because it quotes them as removed. The test was RED on the script, then green.
  - S-538: the target "no man is left without help because a machine missed him" now stands in `HONESTY_REPORT.md` §0 and the technical summary, with the measured red-team counts: 44 of 91 expected positives caught, none of the 9 misspelt, 16 SMS-style or 17 indirect lines (`docs/demo/redteam-presort.md`).
- `docs/submission/DECK_OUTLINE.md` and `docs/submission/TECHNICAL_SUMMARY.md` are new DRAFTS, for the operator to approve. Each was claim-checked against the repo in three rounds by separate Claude Code agents (not a human or external review):
  - round 1, 8 agents: dozens of overstatements;
  - round 2, 3 agents;
  - round 3, 4 agents: 2 material points and minor wording, all fixed.

  The loop was stopped at round 3 because it had nearly converged (2 material findings, then fixes). A fourth round was not run.

**SUBSTANTIVE FINDINGS FROM THE CLAIM CHECK (not only wording), recorded as new worklist items N1–N5 and in HONESTY_REPORT §0:**
- **N1 (crisis, Tier-1 test that cannot fail):** the alert-outbox escalation test asserts `esc.length >= 0`. Next loop.
- **N2 (crisis, decided but never built):** on 24 Oct the operator decided that "I'm not safe" without Crisis-features consent should ask in the moment ("Send this to an on-call counsellor?"), with the clinician and lawyer to confirm (decisions file line 279). The code shows the numbers only and tells no one.
- **N3:** the offline cold-open test checks only that *some* app screen opens. An address he never opened with signal starts on Landing, and both "one tap from Home offline" tests actually start on Landing.
- **N4:** the ≤3-tap test covers the 37 design screens plus `/signin` and `/expert` only.
- **N5:** the privacy notice's "Read, correct, download or delete your data" is partly untrue (correcting his data is not built).
- Also corrected in the documents, from the check:
  - "one tap from any screen" (it is at most three; one from Landing and Home);
  - an alert goes only for a signed-in man with Crisis features on;
  - "designed to carry separate keys" (wrong: the stored format records no key id);
  - the roster figures (243.7 → 221.0 s objective; 47 vs 27 bare hours; worse for English speakers);
  - "6 of 6" dated 21 Sep, not re-run;
  - the 20-of-20 mutation run dated 30 Sep, not re-run since the November crisis changes.

**CHECKED:** `plan-tracker` PASS (378 rows: done 15, in progress 9). Unit tests 65/65. Type ratchet PASS (svelte-check errors 289 → 288, baseline locked lower). The rehearsal's switch to the shared list is a pure refactor (same patterns, the `Sharp.` dot now escaped); its browser run is in L129's regression.

GUARD: `tests/unit/presenter-docs.test.ts` (with `tests/e2e/false-lines.ts`); `scripts/audit/plan-tracker.mjs`.

## L129 · The alert-outbox escalation test can now fail — 8 Nov 2026

**DEFECT (found by the L128 claim check; worklist N1):** in `tests/tier1/alert-outbox.test.ts`, the "still unclaimed: SMS, then escalation" test asserted `expect(esc.length).toBeGreaterThanOrEqual(0)`. That is always true. No account held the escalation role, so the escalation step had nobody to reach, and an outbox that never escalated would have passed. It did check that nobody was escalated twice. This is a Tier-1 crisis test, in place since L101.

**WHAT:**
- The test creates one synthetic account in the escalation role (from config: `escalationRole`, still a placeholder, because the named clinical lead and operator are OPEN) and deletes it afterwards.
- It now asserts:
  - no escalation before its window;
  - the escalation-role account is alerted **exactly once**;
  - nobody is escalated twice;
  - no on-call expert, backup or inactive expert is in the escalation step.
- `src/lib/server/alert-outbox.ts` exports `escalationRole()` (read-only, for the test). No behaviour change.

**CHECKED:**
- Outbox Tier-1 tests: 15/15. Escalation works; it is now proven.
- **Mutations:**
  - escalation reaching nobody: the new test fails ("alerted exactly once: got 0"); the old assertion would have passed;
  - escalation firing at once: 6 tests fail, including "no escalation before its window".
- Full regression: see L130 (run together).

GUARD: `tests/tier1/alert-outbox.test.ts` (escalation asserted exactly once, mutation-tested).


## L130 · Firefox: every offline cold open "failed" because of how the test went offline; now one proven-offline helper for every engine, and Home's help route is really tested — 8 Nov 2026

**FOUND (worklist #8, P4-1f, the per-browser sweep):** each project's full suite was run alone with one worker on one production build:
- Mobile Chrome (Pixel 7, the Android demo browser): **178/178**.
- Firefox: **172 passed, 6 failed**: every offline cold-open test, including "/help still answers first" with no signal.
- WebKit: 177 passed, 1 skipped. Mobile Safari: 177 passed, 1 skipped. The skip is the rehearsal's offline leg (no service worker). The other offline legs **return early on WebKit** (the known test-tool limit since 1 Oct), so **the offline path is unproven on Safari's engine**.

The offline cold-open tests were written on 17 Oct (L88), after CI stopped counting. So until today the Firefox offline path had never been run.

**DIAGNOSIS (a probe in Firefox and Chromium, each way of going offline separately, then deleted):**
- In Firefox, `setOffline` alone and aborting every request alone **each** block page and worker requests, and the cached help card loads.
- The two **together** make Firefox refuse the navigation itself (`NS_ERROR_OFFLINE`) before the service worker can answer.
- So the 6 failures were the test's way of going offline, **not the app**. The app serves the card offline in Firefox.

The probe also showed two things the tests had hidden:
- **Chromium opens an address he never opened with signal (`/?screen=home`) on Landing.** Firefox opens Home (its own HTTP cache answers). So both "one tap from Home, offline" tests had only ever run from Landing in Chromium (worklist N3, now confirmed).
- On Home the help route is the tab bar's Help tab (`tb.go`). The offline tests looked only for Landing's controls, so on Firefox's Home the tap hung. **"One tap from Home offline" had never been tested on Home in any engine.**

**WHAT:**
- `tests/e2e/offline.ts` (new): `goTrulyOffline(context, page, browserName)`.
  - Chromium and WebKit: `setOffline` plus aborting every request (L88).
  - Firefox: aborting only.
  - Then it **proves** it is offline: a request for an address no cache holds must fail, or the test throws. This is worklist #23 (E-164) for these legs: an offline guard can no longer pass with the network reachable.
- It is used by `offline-cold-open.spec.ts` (all 5 tests), the offline leg of `demo-rehearsal.spec.ts`, and the offline leg of `crisis-path.spec.ts` (which used `setOffline` only).
- The offline help tap now also finds Home's Help tab.
- The L126 face test asserted "no face saved while offline". In Firefox the browser's own HTTP cache can answer the worker with a real face, which may then be saved; that is correct. It now asserts the real property: **no saved face is the placeholder.**

**CHECKED:**
- Offline specs (offline-cold-open, crisis-path, demo-rehearsal): **Firefox 52/52, Chromium 52/52, Mobile Chrome 52/52.**
- **Mutations:**
  - a helper that does not go offline: the proof throws ("not offline: an uncached request still reached the server (HTTP 200)");
  - the worker caching the placeholder: "placeholders saved in place of faces: 24".
- Full regression (L129 and L130 together): Tier-1 + unit **258/258**; Chromium browser suite on the production build **193/193**; audits 22 of 23 at first: **`ratchet` FAILED**, because the in-text GUARD bullet of my own L128 entry named two files without their paths (`demo-rehearsal.spec.ts`, `HONESTY_REPORT.md`). It was fixed by giving the full paths, a path-only change to L128 with the same meaning, made so the audit can resolve them. Then 23 of 23 PASS.

**STILL OPEN:**
- **WebKit offline is unproven** (the test tool completes no offline navigation there).
- N3: an unvisited address opens on Landing in Chromium; the app should honour `?screen=` from the address.
- `slow-network.spec.ts` (the other half of E-164) is unchanged.

GUARD: `tests/e2e/offline.ts` (the offline proof, mutation-tested); the Help-tab locator in `offline-cold-open.spec.ts` and `demo-rehearsal.spec.ts`; the placeholder assertion.

## L131 · Offline, every address opens on its own screen (before, an address not opened with signal started on Landing) — 8 Nov 2026

**WHY:** worklist N3 (found by the L128 claim check, confirmed by the L130 probe). With no signal the service worker answers any address with the one cached app page. The server built that page for its own address, usually plain `/`, so the app opened on Landing. In Chromium, `/?screen=home` opened Landing. The cold-open test checked only that *some* app screen appeared, so it could not tell. The documents had claimed "all 29 member screens open".

**WHAT:**
- `src/lib/MockupApp.svelte`, on mount: if the address asks for a screen other than the one the page was built for, the app goes there. The validation is the same as the server's: a screen in the design's own index, never an overlay.
  - With signal nothing changes, because the server's start screen already matches.
  - The cached page stays byte-identical for everyone (L88), because this runs on the client.
- `tests/e2e/offline-cold-open.spec.ts`: each of the 29 addresses must open on **its own** screen. The label must start with the design's code for that id (A4 for home, from `INDEX`).
- The demo script's claims table, the technical summary and HONESTY_REPORT §0 are updated.

**CHECKED:**
- RED first: 29 failures in Chromium, each "opened: A0 Landing" except landing itself.
- GREEN: offline-cold-open 5/5 in Chromium. Cold-open, rehearsal and onboarding 11/11 in both Firefox and Mobile Chrome.
- Full regression, run alone: audits 23 of 23 PASS (0 SKIP); Tier-1 + unit 258/258; Chromium browser suite 193/193.
- Type ratchet PASS: an unneeded `@ts-expect-error` was removed; `logic.js` has types through JSDoc.

**LIMIT:** unproven on WebKit (the test tool completes no offline navigation there).

GUARD: `tests/e2e/offline-cold-open.spec.ts` (the requested screen asserted per address; it was RED before the fix).

## L132 · A wrong crisis row can be withdrawn at once, only on a recorded failed check by a person, and the card can never be empty — 8 Nov 2026

**WHY:** worklist #22 (S-153, S-151; Trust & Maintenance v1 §6 and §7 item 7). Until now there was no procedure for a wrong crisis number. The override route deliberately cannot change a number. The operator answered on 8 Nov (Phase 0, decision 9): *"Withdraw at once, tell me. Only on a recorded failed check by a person, never automatically; the other lines always stay; the card can never be empty."*

**WHAT:**
- `tools/gen-crisis-card.mjs`: an override entry with `"withdraw": true` removes exactly its row. Each entry needs `failedCheckBy`, `failedCheckOn` (a real date, not in the future), `source` and `reason`.
  - The generator refuses, and writes nothing, if:
    - the row does not exist;
    - the same row is withdrawn twice;
    - the card would be empty;
    - no phone (`tel:`) row would remain (the service worker's offline text lists only phone rows).
  - It prints `WITHDRAWN … Tell the operator today`.
  - The 50 KB and no-script checks now run **before** any file is written. Before, a failed check left the oversized card written.
  - `CRISIS_OUT_DIR` lets tests generate into a temporary directory.
  - The generated module exports `withdrawnLines`.
- `src/lib/crisis-merge.js` (new, pure): `mergeCrisisLines` holds the in-app A8 rows (label corrections, the approved GBV row, minus withdrawn rows; never empty). `dropWithdrawnNumbers` removes the design's "Saved" item that shows a number as text. `wire.js` uses both.
- `scripts/audit/crisis-override.mjs`:
  - withdrawals are kept apart from label corrections (the first version would have failed on the first real withdrawal);
  - a withdrawal must carry the four record fields and no `field`/`value`;
  - it runs a real withdrawal into a temporary directory and checks that exactly that row is gone, and that the real card is byte-unchanged afterwards;
  - a child process never inherits `CRISIS_OUT_DIR`.
- `tests/e2e/lines.ts` leaves withdrawn rows out of what the browser tests expect. `crisis-label.spec.ts` skips when the relabelled row is the one withdrawn, instead of breaking every crisis spec at load.
- `docs/runbooks/crisis-number-change.md` (new): withdraw (record the check → entry → `npm run gen` → review and re-pin the card → audits and tests → tell the operator), then correct the number at its source from a dialled value. It states the limits: a phone that stays offline keeps its old card, and nothing withdraws a line automatically.
- HONESTY_REPORT §0 gains a row for the procedure and that limit.

**INDEPENDENT REVIEW (pre-commit, a fresh agent given the code, two rounds):**
- **Round 1:** one **high** finding: the audit's label loop read `value` from every entry, so the first real withdrawal would have failed the audit that guards it. **Medium** findings:
  - the e2e line helpers expected every row;
  - the unit test was coupled to the real file's state;
  - the design's Saved item carries a number as text;
  - a withdrawal could leave only the WhatsApp row, so the offline text would have no numbers.

  **Low** findings: weak date check; size check after write; inherited `CRISIS_OUT_DIR`. All fixed.
- **Round 2:** all round-1 findings confirmed fixed. Two new **medium** findings, both fixed:
  - withdrawing the relabelled (Cipla) row would have thrown in `lines.ts` at load and taken down every crisis spec;
  - the "no withdrawal" unit test compared against the pinned card, so it would fail permanently after a real withdrawal. It now compares the real file, run as it is, with the pinned card.

**NEAR-MISS (mine, during the fix):** the first `childEnv` in the audit deleted `CRISIS_OUT_DIR` *after* merging the intended one. Its test withdrawal was therefore written to the **real** card and the static copy, and the audit crashed before regenerating them. Found at once from `git status`; the real card was regenerated and confirmed against its pin (5,732 bytes, unchanged). Nothing was committed in that state. **GUARD:** the audit now fails if its withdrawal run writes no card into the temporary directory, or if the real card changed. Mutation: restoring the buggy order fails the audit with "the withdrawal check wrote no card into its temporary directory (CRISIS_OUT_DIR not honoured)".

**CHECKED:**
- RED first: `tests/unit/crisis-withdraw.test.ts` (5 tests) and `tests/unit/crisis-merge.test.ts` (4 tests) failed before the code existed.
- Now: unit tests 74/74. `crisis-override` PASS. `no-typed-numbers` PASS (the tests read every number from the extracted file). Crisis card pin unchanged (5,732 bytes, 7 rows, 0 scripts).
- **Mutations, each caught:**
  - no empty-card check;
  - no twice check;
  - the in-app merge ignoring withdrawals;
  - the audit's env order (above).
- With a simulated withdrawal of the relabelled row in the real override file (then restored), all 193 browser tests still load.
- Full regression, run alone: audits 23 of 23 PASS (0 SKIP); Tier-1 + unit 267/267; Chromium browser suite on the production build 193/193. (Two earlier runs were stopped as stale when review fixes changed their tests; they briefly overlapped on the same database, so neither counts.)

**LIMITS:**
- No browser test runs with a withdrawal active: the in-app removal is proven by the pure-function tests, the card's by the generator tests and the audit.
- A phone that never comes back online keeps its old card.
- The number itself is still corrected only at the design's source, which is an operator question (a better source of record).

GUARD: `tests/unit/crisis-withdraw.test.ts`, `tests/unit/crisis-merge.test.ts`, `scripts/audit/crisis-override.mjs` (withdrawal run plus real-card check, mutation-tested).

## L133 · "I'm not safe" with the Crisis-features switch off: he is asked in the moment, and a Yes sends that one request as his — 8 Nov 2026

**WHY:** worklist N2, an operator decision the code never got. On 24 Oct the operator decided (decisions file line 279): *"'I'm not safe' without crisis-features consent: ask in the moment ('Send this to an on-call counsellor?' Yes/No). The verified numbers are always shown. Clinician and lawyer to confirm."* Until now he got the numbers and no person was told. The L128 claim check found the gap.

**WHAT:**
- **Phone** (`wire.js`, `MockupApp.svelte`, `help-request.js`, an A8 seam in `tools/convert-mockup.mjs`):
  - The numbers show first, as always.
  - Then, for a signed-in man with the switch off, the question appears under them: "Send this to the on-call team? They will see that it came from you." Two buttons: "Yes, send it" (A7's own button style, 56 px) and "No, just the numbers" (48 px). The question has `role="alert"`, and it shows only on A8, only while he is signed in and the switch is off.
  - Yes sends the request through the existing retry and keep-on-phone path, with `askedNow: true`. No sends nothing.
  - Signed out, he is never asked, because nobody could reach him.
  - If the phone wrongly thinks the switch is on, the server refuses with 403 `consent_required`. The phone then takes the server's word (switch off) and asks, instead of falling silent.
- **Server:**
  - `src/lib/server/crisis-consent.ts` (`ticketIdentity`): identity is attached only with the standing switch, read live, or a recorded Yes.
  - `src/lib/server/identity.ts` (`recordOnceConsent`): a Yes is a **single-use consent** (`crisis_request_once`), recorded with the exact words shown (question plus button) **before** the ticket becomes his.
    - It needs the request's own ref; without one, nothing is recorded and the ticket is anonymous, never a refusal.
    - One row per request: migration `0030_consent_once_unique.sql`, a partial unique index, with `ON CONFLICT DO NOTHING`.
    - Stamped with when he said Yes, not when a kept copy arrived.
    - The audit event is written only when a row is written.
    - His standing switch never changes. `/api/consent` cannot set this purpose. `currentConsents` (so `/api/me`) leaves it out. The s23 export labels it "asked in the moment, for one help request; not a setting".
- **Copy** (`config/copy-overrides.v0.json`, COPY-UNREVIEWED, CLINICIAN-UNSIGNED, lawyer-unconfirmed). **DEVIATION FROM THE OPERATOR'S WORDS, with reason:** "an on-call counsellor" became "the on-call team". The reasons:
  - it matches the canonical 7 Nov status line "Sent to the on-call team";
  - the roster is verified experts of several professions, not counsellors;
  - the 7 Nov "honest states" rule applies.

  It promises no reply, because the care thread is not built.

**INDEPENDENT REVIEW (pre-commit, a fresh agent given the code, two rounds):**
- **Round 1:** no critical or high finding. It confirmed that identity is attached only with standing consent or a recorded Yes, and that the numbers never wait.
  - Medium: duplicate consent rows on retries; "single-use" leaking into the current-consents view and the export; a kept copy stamping the Yes at delivery time; unbounded writes from a flag.
  - Low: the question not announced; stale question state; a stale switch on the phone giving silence; test gaps.
  - All fixed.
- **Round 2:** all confirmed fixed, except a race (two concurrent sends of one request could write two rows). Fixed with the unique index and a concurrent test. A ref-less Yes riding a 60-second window was replaced by "a Yes needs its request's ref".

**CHECKED:**
- RED first: `tests/tier1/crisis-ask-now.test.ts` was written before `crisis-consent.ts` existed. It now has 10 tests, including retries, the race (6 at once give 1 row), the stamp time, the consents view and the export. `tests/e2e/crisis-ask-now.spec.ts` has 5 tests: Yes, No, switch on, stale switch (403 then the question with `role="alert"`), signed out.
- **Mutations, each caught:**
  - no record (Tier-1 fails);
  - recording `crisis_features` instead, which would flip his switch (fails);
  - the phone not sending `askedNow` (browser test fails);
  - sending without asking (3 browser tests fail);
  - no de-duplication (2 fail);
  - the once-only row in the consents view (1 fails);
  - the unique index dropped (the race and retry tests fail);
  - no question on a 403 (browser test fails).
- Existing tests unchanged: identity-consent, rights, crisis-spine, crisis-ticket, crisis-retry, privacy-checkin and offline-queue all pass.
- Full regression, run alone: audits 23 of 23 PASS (0 SKIP); Tier-1 + unit 277/277; Chromium browser suite on the production build 198/198. Three earlier runs were stopped as stale because review fixes changed their code; none counts.

**LIMITS (for the operator and the lawyer):**
- Whether a Yes in the moment is valid s26/s27 consent for special personal information: **the lawyer and the clinician**. This is the operator's own condition.
- A Yes kept on the phone and delivered later is honoured as given. If the question's words changed in between, the record holds the server's current words. Lawyer question.
- A client sending a fresh request ref each time writes one row per request. Each request is also a ticket, and the route is unlimited by design (help never refused).
- A kept copy of a request the phone thought was consented, refused later by the server, ends silently: the numbers were already shown, but he is not asked then.
- TalkBack hearing the question is a human test.

GUARD: `tests/tier1/crisis-ask-now.test.ts`, `tests/e2e/crisis-ask-now.spec.ts` (mutation-tested); migration `0030_consent_once_unique.sql`.

## L134 · The privacy notice stops promising what is not true: hosting, a 12-month deletion, correcting his data — 8 Nov 2026

**WHY:** worklist N5 and Amendment 02 A2-P1-12 (honest copy). Trust & Maintenance §6: *"A promise is found false: change the words or the system the same day; never leave it standing."* The A2 notice (also shown in full from the privacy centre) said:
- "Our hosting is in South Africa". Nothing is hosted (operator 8 Nov: no hosting).
- "We keep data for 12 months after your last visit, then delete it". Nothing deletes at 12 months; retention durations are OPEN for the lawyer, and CLAUDE.md §5 says never invent one.
- "Read, correct, download or delete your data". Correcting (s24) is not built.

L122 had left these lines standing because a replacement must invent nothing.

**WHAT:**
- Two copy overrides (`whoSeesIt`, `yourRights`, COPY-UNREVIEWED), applied by section title in `wire.js` alongside L122's "Who we are". They say only what is true today:
  - "This app is not hosted yet: today it runs on a test computer. Before it goes live, this notice will say where your data is kept."
  - "Read, download or delete your data at any time from Settings (correcting it is not built yet). … How long we keep your data is not decided yet: a lawyer sets it, and this notice will say."
- The design's own words stay the default.
- The three lines are added to `REMOVED_LINES` (`tests/e2e/false-lines.ts`), so neither a screen nor a presenter document can carry them again.
- HONESTY_REPORT §0, the technical summary and the deck outline are updated.
- **The guard caught me once here:** my own history sentence in the technical summary quoted the removed phrase. It was reworded.

**CHECKED:**
- RED first: `honest-copy.spec.ts` failed on the popia screen ("still shows /hosting is in South Africa/"). Then green.
- honest-copy, privacy-checkin, onboarding and demo-rehearsal: 19/19.
- presenter-docs 6/6.
- Type ratchet PASS.
- Full regression: see L135 (run together).

**NOT CHANGED, and why:**
- "Gone in 30 days" (S2) matches the backend's 30-day grace in config; the undo window is a lawyer item.
- "Numbers checked 4 September 2026" stays until a person dials them (§12.4). Every proposed replacement wording was refuted (Master Plan #13).

GUARD: `tests/e2e/honest-copy.spec.ts`, `tests/e2e/false-lines.ts` with `tests/unit/presenter-docs.test.ts`.


## L135 · The ≤3-tap crisis test covers every native page, not only sign-in and the expert view — 8 Nov 2026

**WHY:** worklist N4, from the L128 claim check. `crisis-path.spec.ts` walked the 37 design screens but only `/signin` and `/expert` of the native pages, while documents said "every screen".

**WHAT:** `NATIVE_PAGES` now lists `/signin`, `/expert`, `/directory`, `/recover`, `/review`, `/moderate`, `/verify`, `/mfa` and `/mfa/enrol`, all signed out. A staff page then shows its refusal or redirects, and that page must carry the help route too. Signed-in staff pages remain covered for keyboard reachability by `scan-steps.spec.ts`.

**CHECKED:**
- 9/9 native pages reach the numbers.
- **Mutation:** removing `<HelpLink />` from `/directory` fails its test.
- Full regression (L134 and L135 together), run alone: audits 23 of 23 PASS (0 SKIP); Tier-1 + unit 277/277; Chromium browser suite on the production build 205/205

GUARD: `tests/e2e/crisis-path.spec.ts` (every native page, mutation-tested).

## L136 · Property tests on the LOCKED triage rules: help never queued behind anything, the pre-sort never blocks or decides, "I'm not safe" always Tier 1 — 8 Nov 2026

**WHY:** worklist #24 (P4-3b). These are test-only guards, written before later loops change triage, the queue or the pre-sort. Example-based tests check the cases someone thought of; these generate hundreds.

**WHAT (fast-check, already a pinned dev dependency):**
- `tests/unit/triage-properties.test.ts`, pure functions:
  - **The offline queue order** (`orderForFlush`), for any mix of items: nothing is lost or added; every help request goes before anything else; kinds keep the fixed order (crisis → consent → check-in → the rest) and the oldest goes first within a kind; the input is never changed.
  - **The pre-sort** (`presortWith`), for any text and any word list: it returns only `categories` (each from the list) and `legalOpen`, with nothing that could block or decide; it never throws; it is deterministic; `legalOpen` only comes from a matched category carrying it; a term is always found whatever surrounds it and whatever its case.
- `tests/tier1/triage-properties.test.ts`, real database:
  - **"I'm not safe" is Tier 1 and broadcast** whatever the delivery facts say: how late it is (`attemptedSeconds`, `queuedSeconds` up to a year), a flood label, with or without a client ref. CLAUDE.md §2 says reachability never lowers the tier. Axis B has no code yet, so this guards the delivery facts that do exist.
  - **Whatever he writes, the post is published:** random text, and text built around real lexicon terms, for a member with Crisis features on (so the pre-sort runs). Publish first; the pre-sort only adds a review item.

**CHECKED:**
- 9/9 property tests.
- **Mutations, each caught:**
  - crisis ranked after consent in the queue;
  - the pre-sort returning a `block` field;
  - a request over an hour late lowered to Tier 2;
  - a post with a pre-sort hit hidden.
- Type ratchet PASS. Audits 23 of 23 PASS (0 SKIP). Tier-1 + unit **286/286** (0 skipped).
- No app code changed, so the browser suite was not re-run (L135's run, 205/205, covers the app).

**NOTE (an interrupted session, not a code fault):** the first run of these checks showed 9 failures in `alert-outbox` and `booking-times`, all `57P01` (connections terminated by the server) and `Connection terminated unexpectedly`. A run from before the session was interrupted had been resetting the same database. By the time I looked, no test process was left. Run again alone: 286/286. No result from the overlapped run is quoted.

GUARD: `tests/unit/triage-properties.test.ts`, `tests/tier1/triage-properties.test.ts` (mutation-tested).

## L137 · The expert's claim view and the man's own session check are never shed under load — 8 Nov 2026

**WHY:** worklist #25 (A2-P1-04b, Amendment 02 Phase 1). The load shedder (AD2) never sheds the man's help path, but two things on the crisis path were not exempt:
- **`/expert`**: under strain an expert could be refused the very queue they need, to claim a Tier-1 request.
- **`GET /api/me`**: the phone's "is he signed in?" check, which decides whether his "I'm not safe" raises a ticket at all (L67).

**WHAT (`src/lib/server/load-shed.js`):**
- `NEVER_SHED_PAGES = ['/expert']`: the page and everything under it, every method (claiming is a POST to `/expert`). It matches exactly the path or the path plus `/`, never a look-alike such as `/expertise` or `/api/experts`.
- `NEVER_SHED_GET = ['/api/me']`: exact and GET only. `/api/me/export` and any write still shed.
- The config validator also refuses any tier that names either path.

**CHECKED:**
- RED first: the new tests failed ("GET /expert at 60000 ms: expected 'everything_else' to be null"). Now 7/7, including the old never-shed cases.
- **Mutations, each caught:**
  - `/api/me` exempt for every method and its sub-paths;
  - `/expert` matched loosely (so `/expertise` would be exempt).
- Full regression, run alone:
  - Tier-1 + unit 288/288; Chromium browser suite 205/205.
  - Audits: at first 22 of 23, because **the type ratchet caught one new implicit `any`** (the new `method` parameter). Typed with JSDoc, comment only: svelte-check errors in src 225 → 224, baseline locked lower. Then 23 of 23 PASS.

**LIMIT:** shedding thresholds remain build-set values, never measured on production hardware (AD2 note in `config/load-shed.v0.json`).

GUARD: `tests/unit/load-shed.test.ts` (both exemptions and their limits, mutation-tested).

## L138 · Game day "the database stalls": help and the ticket API still answer, and health no longer waits on a stalled store — 8 Nov 2026

**WHY:** worklist #26 (A2-P1-04c). The game day tested a database that refuses connections, but not one that **accepts and never answers**. A stall is the failure that makes servers hang rather than fail.

**WHAT:**
- `tools/gameday.mjs` scenario 6, run twice:
  - a `node:net` socket that accepts and never answers;
  - one that resets every connection at once.

  It needs no new package. The pass condition is the man's path: `/help` 200 with the numbers, the ticket API answering with the help pointer (never a hang), the app page 200, and health 200 within 2.5 s.
- **FOUND by the drill:** under a stall, `GET /api/health` waited on the monitor store for the pool's full timeout (4–8 s). Its own comment said it fails open; it did, but slowly. The drill's readiness check (2 s) therefore never saw the server come up. `src/routes/api/health/+server.ts` now gives the monitor read **1 s**, then answers with those figures null. Health reports the stores; it does not wait on them.
- **Found and fixed in the tool itself:**
  - the stalled sockets reset when the app server is killed, and with no error handler that crashed the drill;
  - a scenario with a stalled store now waits for readiness on `/help` instead.
- **Running it locally:** the game day refuses a database whose name lacks `fault`, `disposable` or `test`, so it ran on `mcsa_gameday_test`. A production server refuses to start with the test-only `RATE_LIMIT_MULTIPLIER` (L95); the first attempt failed exactly that way, so the variable is unset for the drill. The guard worked.

**MEASURED (this machine, one run, synthetic):**
- **Database stalls:** help 200 with numbers in 3 ms; ticket API 500 with the help pointer in 4,139 ms (the pool's 4 s connect timeout); app page 200; health 200 in 1,011 ms.
- **Database resets every connection:** help in 2 ms; ticket API 500 with the help pointer in 13 ms; app page 200; health in 13 ms.
- RED: before the health fix, the stall scenario could not start (health above 2 s); after it, it passes.
- All 9 game-day scenarios held (`docs/demo/gameday-report.md` regenerated).

**LIMIT:** with a stalled clinical store, a help request cannot be **kept** server-side (it answers 500 with the help pointer after about 4 s). The phone keeps it (L93) and the numbers are already on screen.

GUARD: `tools/gameday.mjs` scenario 6 (health under 2.5 s and the help pointer asserted); `src/routes/api/health/+server.ts` (the 1 s budget).

## L139 · Game day "claimed, then silent" and "connections dropped mid-claim" — 8 Nov 2026

**WHY:** worklist #27 (A2-18). It exercises the existing claim lease and alert rounds (ST5, L108) on a running production build, before the care-thread work reuses them.

**WHAT (`tools/gameday.mjs`):**
- **Scenario 7, claimed then silent:** a Tier-1 ticket raised through the API, claimed (written as `claimTicket` does) by a seeded demo expert, with the lease already lapsed. The running server's sweep must return it within 80 s: a `lease_lapsed` event, status `fallback`, claim cleared, alert round + 1.
- **Scenario 8, connections dropped mid-claim:** a live claim, then every app connection to the database is terminated (`pg_terminate_backend`, sparing the drill's own). **This machine cannot restart PostgreSQL itself** (a Windows service), so this simulates what the app sees in a restart: every pooled connection dies. Then:
  - a new help request must land;
  - `/help` must answer with the numbers;
  - the claim must survive;
  - once its lease lapses, the sweep must still return it.

**MEASURED:**
- Scenario 7: returned to the queue with a new alert round.
- Scenario 8: 5 app connections terminated; the next request 200 in 92 ms; help with numbers; the claim survived; the sweep returned it after its lease lapsed.

**LIMIT:** a real restart (the postmaster stopping, then recovering) was not run. The drill covers the app's side of it: dead pooled connections.

GUARD: `tools/gameday.mjs` scenarios 7 and 8.

**Regression for L138 and L139, run alone:** audits 23 of 23 PASS (0 SKIP); Tier-1 + unit 288/288; Chromium browser suite 202 passed, 3 failed. All three failures were the laptop going into standby during the run (`ERR_NETWORK_IO_SUSPENDED`; the run took 20.8 minutes instead of about 11), not the code: `a11y`, `ai-assist` and `offline-queue` re-run alone, 53/53. Keep-awake is now held for long runs.

## L140 · Ready to continue in a cloud session: the helpers and the plan documents are in the repo; ACCOUNTS.md stays out — 8 Nov 2026

**OPERATOR (8 Nov, in chat):** "Run Claude sessions … i meant cloud sessions"; "All of handoff except ACCOUNTS.md"; "Skip CI on this push". Recorded in `operator/OPERATOR_ANSWERS_2026-11-08.md`. This narrows the morning's "no push" answer for this purpose; hosting stays "no".

**CHECKED BEFORE ANYTHING LEFT THE MACHINE:**
- **The repo is private:** an anonymous request to the API and the web page both get 404. (`gh` could not see the repo; `git ls-remote` works.)
- **`handoff/` scanned** (211 files, 48 MB): no key or token patterns, no key files. The one pattern hit is the synthetic `ci.yml` value, already public. It **does** hold draft legal papers (shareholders agreement, founders IP assignment) with names and email addresses, so the repo must stay private. PDFs and Word files are binary and were not content-scanned.
- `handoff/ACCOUNTS.md` is git-ignored, and `git ls-files` shows it is not tracked.

**WHAT:**
- `handoff/` is tracked at the same path (`tools/gen-plan-tracker.mjs` reads it), and removed from `.git/info/exclude`.
- `scripts/dev/` (`env.sh`, `e2e.sh`, `tier1.sh`, `regress.sh`, `README.md`): the helpers that lived only in a session scratchpad. They hold only CI's synthetic credentials. The README records setup and what has bitten, including that `tier1.sh` exits 0 on a failed test (read its counts).
- `SESSION_STATE.md` gains a current start-here section at the top; the older text below it is unchanged.

**CHECKED:** audits 23 of 23 PASS with the pack in the index (no audit is tripped by it). `scripts/dev/e2e.sh` proven by the L138 re-run (53/53).

**LIMITS:**
- No CI has run on this branch: this push carries `[skip ci]` until the operator confirms the GitHub spending stop.
- The 10 Nov demo runs from the operator's laptop over USB. The laptop must `git pull` this branch before rehearsing.
- `Projects/mcsaworld` (Phase 5's website source) is not in the cloud.

GUARD: `.gitignore` (`handoff/ACCOUNTS.md`), with `scripts/audit/secret-scan.mjs` on every run.

> **L141–L148 share one status: QUALITY GATE PENDING.** The operator asked for a gate (`.claude/workflows/quality-gate.js`) on every unit. It was stopped twice and has never completed, first at the operator's pause, then because the 5-hour usage limit stood at 82% used and the operator said to focus on the demo. These units are committed locally so nothing is lost. They are not pushed and not closed until the gate has run and its findings are fixed.

## L141 · FINDING: the test helpers could destroy the demo database — 8 Nov 2026

**FOUND:** `scripts/dev/env.sh` defaulted to `mcsa`, the name `.env.example` also uses, and `reset_db` drops what it is given, so any demo on that name would be wiped by the next test run. On 8 Nov `mcsa` failed the preflight with a leftover test expert on the on-call roster.
**FIXED:** the helpers refuse any name without `test` (on load and again inside `reset_db`); the default is `mcsa_test`; `regress.sh` resets first, because the audits need the database to exist.
**NEAR-MISS:** my first RED test called the real `reset_db` with the guard absent. It would have dropped `mcsa`. The tool's safety check refused to run it. The test now cannot reach a database with the guard missing.
**MUTATIONS:** 3 of 3 killed.
GUARD: `tests/unit/dev-db-guard.test.ts`

## L142 · ST-NOW: the brief's premises checked; the line stays out because it is false — 8 Nov 2026

**FOUND:** the brief said ST5 was lost with a cloud container and never run on real Postgres. `origin/build/st5` has no commits outside `build/v2-refresh`; ST5 is `91c2af5` (L53), merged 1 Oct. Its 5 tests ran on PostgreSQL 16 in L55 and again today. Adding the addendum's "does not yet expire" sentence would have put a false limitation in the pack, and `HONESTY_REPORT.md` §5 still carried it.
**FIXED:** §0 now says the gap is closed and names what is still limited.
GUARD: `tests/tier1/claim-lease.test.ts`

## L143 · Worklist #29: nothing that could reach a lock screen says he asked for help or names a sensitive room — 8 Nov 2026

**FOUND (known, confirmed against the real database):** Respect and reply lines named the room, including Better Man Journey.
**BUILT:** `roomForLine`, `LOCK_SCREEN_LINE`, `config/notifications.v0.json`, `docs/security/lock-screen-matrix.md`; the rally line moved into `lines`. The WP-6 test passed before any change: a ticket by every source, a distress item and a heavy check-in leave no row.
**DECISION (operator standing instruction, 8 Nov):** Mental Health and Faith are never named either, beyond the brief; their names state special personal information. One config line reverses it.
**OPEN for the operator and the clinical lead:** the Tier-1 alert's wording against S-051 (in the matrix). Unchanged.
**MUTATIONS:** 9 of 9 killed.
GUARD: `tests/unit/notification-lines.test.ts`, `tests/tier1/notification-privacy.test.ts`

## L144 · FINDING: the demo could not have started as written; its own database and one-command set-up — 8 Nov 2026

**FOUND (demo-readiness check, each finding re-checked by a skeptic; 44 findings, 1 refuted):** the tools never loaded `.env`; `.env` had no database URLs; with no `ORIGIN`, every form and POST got a 403; no command made a fresh database; staff had no second factor; PowerShell 5.1 rejects `&&`.
**BUILT:** `tools/demo-db.mjs`, `tools/demo-start.mjs`: Node, so the same in any shell; `.env.demo` is generated and git-ignored; own audit queue file; refuses any name without `demo`; a shell that sourced the test helpers cannot redirect it.
**DEFECT caught by the rehearsal:** my first authenticator key was 20 characters and could not be decoded, so no staff member could have signed in. Now 32.
**MUTATIONS:** 9 of 9 killed.
GUARD: `tests/unit/demo-db.test.ts`

## L145 · The spoken demo path, on the real start command, with the real server stopped — 8 Nov 2026

**WHY:** the main suite runs vite preview over HTTPS on 4173. Nothing proved `node build/index.js` over plain http, or the order the presenter speaks.
**BUILT:** `tests/demo/spoken-path.spec.ts`, `playwright.demo.config.ts`, `scripts/dev/demo-rehearse.sh`, on its own database.
**MEASURED:** 8 of 8 sections, 4 full passes, phone-sized Chromium on this laptop. Kept help request after the server returns: about 6 seconds.
**LIMIT:** not on a real phone, not over USB, not at a presenter's pace. Set-up failed once with no explanation before the diagnostics went in, and has not failed in the runs since: cause not found.
GUARD: `tests/demo/spoken-path.spec.ts`

## L146 · FINDING: lines the presenter would have said were false; documents corrected — 8 Nov 2026

**FOUND:** HELP on Home has no "I'm not safe" button; airplane mode does not cut a USB-connected phone off from the server; "goes through a test sender" (no sender runs on the demo server); "on every build"; "one-tap" withdrawal of a consent that has no switch; seeded experts called "verified by a person"; ten false or unconfirmed on-screen lines missing from `HONESTY_REPORT.md` §0.
**FIXED:** runbook rewritten; script, paths, deck, technical summary and §0 corrected. No app copy changed.
**OPEN (no row yet):** HELP has no route to the on-call team, a parked crisis-path question for the operator; a refused mood tap still shows "Checked in"; no health-consent switch; consent wording ("your streak"; Crisis features under-describes).
GUARD: `tests/demo/spoken-path.spec.ts`, `tests/unit/presenter-docs.test.ts`

## L147 · DEFECT (crisis path): "Check for new tickets" did nothing with JavaScript on — 8 Nov 2026

**FOUND by the rehearsal.** SvelteKit handled the GET form inside the page, and the address had not changed, so the list never reloaded. It is the on-call expert's only way to see a waiting man. Every earlier test reloaded by hand. Other GET forms always change the address, so they do not share it.
**FIXED:** `data-sveltekit-reload` on that form. RED seen on the unfixed build; green, two taps in a row.
GUARD: `tests/e2e/expert-refresh.spec.ts`

## L148 · One password-protected link for the demo, on the laptop and the phone — 8 Nov 2026

**OPERATOR (8 Nov):** "making sure we have a link that we can use on both"; "i mean on the laptop and both"; "set up a data base". `mcsa.space` is at Hostinger with a live site and email, so it is untouched. This narrows the 8 Nov "no hosting" answer for the demo: free resources, synthetic data.
**BUILT:** `tools/demo-link.mjs`: quick tunnel → password gate → unchanged `build/index.js` on 127.0.0.1, on `mcsa_demo_cloud`. No app code changed. `mcsa_demo` remains the USB backup.
**WHY A GATE:** the numbers are not checked by a person and a help request reaches only demo accounts, so an open link could mislead a real man.
**LIMIT:** laptop must stay on; the address changes on restart; a quick tunnel has no uptime promise; `/help` needs the password while gated; traffic crosses Cloudflare (s72: for the lawyer before any real data).
**MUTATIONS:** 5 of 5 killed.
**DEFECT (the operator's first run, 8 Nov):** "could not prepare ManA_demo (HTTP 500)", then a Windows assertion on exit. With `ADDRESS_HEADER` set, the app refuses a direct local request that lacks that header. The tool's own preparation step made such a request. Fixed: those requests carry the header, and on failure the tool stops its children and exits cleanly. RED seen; proven against the real app with no tunnel (both men made, a second run changes nothing). Requests through the gate always carry the header from Cloudflare.
**CHECKED THROUGH THE LIVE LINK (8 Nov, from a phone-sized desktop browser, no ticket or post written):** 21 of 22. Refused without the password, with a wrong one, and on the API. `/help` byte-identical to the built card, no script, every line present. Stores up; the API not cached (`cf-cache-status` DYNAMIC). Man A signs in through the real form. The service worker installs. With no signal: the app opens cold, the numbers are one tap away, `/help` loads. No script errors. Not tried: a ticket and claim through the link, a real phone.
**FINDING (the one failure, not caused by the link):** `/help` sends no Content-Security-Policy, directly or through the link, though CLAUDE.md §4 asks for one; other pages send it. It has no script, so the exposure is small. Left unchanged before the demo; needs a worklist row after it, keeping the card's size and no-JS rules. No guard yet.
GUARD: `tests/unit/demo-link.test.ts` (the gate); none yet for the help page's header, because the fix is deliberately after the demo.

**CORRECTION (8 Nov):** this entry first said "audits 23 of 23 PASS". That was false, and written without reading the audit log: it was **22 of 23**, with `type-ratchet` failing (svelte-check errors in tests 24 → 44, tools 37 → 64, all from these demo tools). Found on the next regression. Fixed by typing the tools, not by raising the baseline; `type-ratchet` now passes. **Lesson: read the audit line before writing a count;** `scripts/dev/regress.sh` prints it, and this entry was written from the tail of its output, which left it out.

**Regression for L141–L147 (run with the demo databases being built part-way through, so not strictly alone):** audits 22 of 23 PASS (see the correction), 0 SKIP; Tier-1 + unit 339/339; Chromium 205 of 206. The one failure is `interaction-latency`, the known load-sensitive test (L109). **Not a clean green.** Re-run with nothing else running: 10/10 over five repeats, last run 144 and 64 ms. The budget was not changed. L148's tool and test landed after this run and are covered by their own unit test and mutations; `ratchet`, `secret-scan`, `no-typed-numbers` and `plan-tracker` were re-run and pass. The next full regression must run alone.

## L149 · The website's look on member screens, through the generator — 8 Nov 2026 (branch `build/ui-refresh`)

**OPERATOR (6 Nov; 8 Nov "i want the upgrade UI"; "Separate branch, start now"):** dark by default, a light option, help and crisis screens plain.
**BUILT:** a theme seam in `tools/convert-mockup.mjs`: every palette colour in the generated screens becomes a variable (636 places, no generated file edited by hand). `tools/gen-tokens.mjs` writes the values from `docs/extracted/overrides/theme.website.json`, whose dark values come from the website's own `globals.css`. `/?screen=crisis` and `/?screen=help` keep the light palette and the phone's own fonts.
**CHECKED:** contrast computed for 13 pairs in both themes; screenshots read for Home, avatar and crisis. Chromium 207/207, Tier-1 + unit 403/403.
**NOT DONE (Phase 5 is 29 rows):** the website's fonts (each file's licence must be read first); staff pages; a control to choose the light theme; button and card shapes; photography; the 7 Nov details pass; 320 and 360 px checks beyond the suite's; a real phone. Dark values have been checked only by computed contrast and three screenshots, not on every screen.
**MUTATIONS:** 2 of 2 killed.
GUARD: `tests/unit/theme-seam.test.ts`

## L150 · "Describe your avatar" replaces the builder, with pre-made pictures — 8 Nov 2026 (branch `build/ui-refresh`)

**OPERATOR (19 Oct line 22; 31 Oct A1-34; 8 Nov "Pre-made images for now"):** he describes, and gets the closest of ten first-party pictures, labelled as pre-made.
**BUILT:** `src/lib/avatar-describe.js`, `config/avatar-presets.v0.json`, a host panel in `src/lib/MockupApp.svelte`. His words are matched on the phone and never sent or stored; only a small number is saved, through the existing validated route, with no server change. The builder is hidden from eyes and screen readers.
**LIMITS:** word matching only, not AI. Tags are written by the build, COPY-UNREVIEWED. **All ten pictures show a similar kind of man, which does not reflect "every culture and background" (operator ask: a wider set).** A real generator needs a provider (§12.3) and the lawyer's s72 check. The builder's old saved values are ignored.
**MUTATIONS:** 3 of 3 killed.
GUARD: `tests/unit/avatar-describe.test.ts`, `tests/e2e/avatar-describe.spec.ts`

## L151 · Worklist #35: proposal for help that survives Safari clearing the app — 8 Nov 2026

**WHAT:** `docs/proposals/no-app-fallback.md`, document only, as the plan requires. Sources opened: WebKit (24 Mar 2020) and MDN. Recommends a generated contact file only after §12.4, because a saved contact cannot be corrected or withdrawn. Questions for the operator, clinician and GBV-sector reviewer are in the file. **OPEN:** whether the 2020 WebKit wording still holds; iPhone offline remains unproven (L130).

## L152 · Approved skill files: three copied, the rest held after the required check; per-change review starts now — 8 Nov 2026

**OPERATOR (8 Nov):** "copy the approved skill files now, with no hooks and the band off, as the tools prompt says, and to use the per-change review from the next loop rather than waiting for item 147."
**METHOD (tools prompt §2):** sources cloned to a scratch folder outside the repo and nothing run from them. The verifier step, never run before, was run by a fresh agent on each SKILL.md. Its limit: it read the SKILL.md files only, not the files they name.
**COPIED to `.claude/skills/`, each with its upstream LICENSE and a SOURCE.md:**
- `test-driven-development`, obra/superpowers `22f0b463e7` (MIT), with `writing-good-tests.md`, which was checked by search only. Adapted as the prompt requires, for Tier-1 surfaces.
- `ponytail-review` and `ponytail-audit`, DietrichGebert/ponytail `96608e078b`, the commit the prompt checked (MIT). Adapted: limits first, on request only. No hooks, band, plugin manifest or scripts.
**HELD, because the verifier found an added duty, network call, or script, and the prompt says "don't copy; tell me":**
- `ponytail`: an always-on persona and a mandatory closing line.
- `differential-review` (`e4dd0bb5b1`): a mandatory report file and spawning another agent.
- `sharp-edges` (`e4dd0bb5b1`): names an autonomous agent.
- `agentic-actions-auditor` (`e4dd0bb5b1`): `gh api` network calls.
- `security-audit` (`c1c8a8c147`): writes outside the repo, multi-agent waves, validator scripts.
- `elephant-goldfish-model` (`e9e1f06aa4`): a heavy framework and parallel spawning; the verifier says do not copy.
**PER-CHANGE REVIEW:** `ponytail-review` on every diff from the next loop. `differential-review` and `sharp-edges` on crisis, consent, audit and store diffs wait on the operator's answer.
**LIMIT:** nothing has been run with these copies yet. Claude Code may need a restart to list new skills.
FINDING: the verifier step had never run, though these skills were approved on 31 Oct; it found added duties in six of nine.
GUARD: none possible — whether a third-party skill's text adds a duty needs a reader; `.claude/skills/*/SOURCE.md` records what was read and from which commit.

## L153 · `differential-review` and `sharp-edges` copied with the flagged parts removed — 8 Nov 2026

**OPERATOR (8 Nov):** "Yes, copy adapted."
**COPIED:** Trail of Bits, trailofbits/skills `e4dd0bb5b1`, CC-BY-SA-4.0, credited, with the licence beside each. **Removed:** the mandatory report file, Write access, the agent delegation and the agent section, the other-skill integrations, and `gh` use. Not copied: plugin manifests, `agents/`, assets, commands.
**PER-CHANGE REVIEW NOW:** `ponytail-review` on every diff; these two as well on crisis, consent, audit and store diffs, by one fresh agent. Still held: `ponytail`, `agentic-actions-auditor`, `security-audit`, `elephant-goldfish-model` (L152).
**LIMIT:** these named files (`adversarial.md`, `patterns.md`, the references) were searched for scripts, network calls and agents, not read in full. None of the copies has been used yet. A search cannot judge meaning.
**MUTATIONS:** 3 of 3 killed (a planted script, a planted agent call, Write access).
GUARD: `tests/unit/skill-copies.test.ts`

## L154 · FINDING: three token tools: ccusage measured, rtk's hook removed because it hid failing tests, Serena installed but not connected — 8 Nov 2026

**OPERATOR (8 Nov):** approved ccusage 20.0.48, rtk-oss 0.49.0 and Serena as laptop tools, under §12.3, never in the app. Backups first; settings at `~/.claude/settings.json` and `.claude/settings.local.json`; nothing piped from the internet.
**ccusage 20.0.48 (MIT):** run by `npx`, not installed. Source: npm `ccusage`, integrity `sha512-8SKmBGOwebYahMHINWaSxhEI1cy/nmYd1mus4/CMOwaLh3hJlyUdZsiS6raBn3NmAVRGEmyBIOEfNZo75kwiCg==`. Changed nothing but the npx cache. Baseline: `docs/plan/token-baseline-2026-11-08.md`. Remove: nothing to do.
**rtk 0.49.0 (Apache-2.0 per LICENSE and Cargo.toml at the tag; the release has no separate "oss" file name):** `https://github.com/rtk-ai/rtk/releases/tag/v0.49.0`, `rtk-x86_64-pc-windows-msvc.zip`, sha256 `cb971046598f0e8bd51f6c27780fcdd2c39a4c459a811bd95b0d77ba8c0d7c9f`, matching its published checksums. Changed: `~/.local/bin/rtk.exe`; that folder added to the user PATH; user variable `RTK_TELEMETRY_DISABLED=1`. Telemetry reads "never asked, enabled: no, blocked". Installed with `rtk init -g --hook-only --auto-patch`, so no RTK.md. Remove: delete the exe and its data under `~/.local/share/rtk`, and those two user settings.
**DEFECT FOUND, HOOK REMOVED, as the operator's rule requires:** `rtk git status` was fine, but with a test failing on purpose, `rtk vitest run` kept **0 of 5** failure lines (test names and error text) and only the exit code; the raw run and `rtk npx vitest` kept all 5. The hook rewrites `npx vitest run` to that exact command, so failures would have vanished from what the agent reads. `settings.json` restored, byte-identical to the backup. The hook was never active in a session.
**Serena 2.1.0 (`serena-agent`; application GPL-3.0-or-later, SolidLSP MIT):** `uv tool install -p 3.13 serena-agent`, using the uv 0.11.28 already on this laptop. Docs read at `oraios/serena` main. `serena init` created `~/.serena`. `web_dashboard_open_on_launch` set to false, so no browser opens during a demo; the dashboard listens on 127.0.0.1. Found no telemetry in the package by search (the only hit is in `agno.py`, an optional integration); `token_count_estimator` is the local CHAR_COUNT. **Not connected to Claude Code:** first use on a project downloads language servers through npm (typescript, typescript-language-server, and Svelte's), which the approval does not list, and its docs' reminder hooks are not approved. Remove: `uv tool uninstall serena-agent`, delete `~/.serena`.
GUARD: none possible — a laptop's settings are outside the repo. The check to repeat before any rtk hook returns is in this entry: a test failing on purpose must show every failure line through the rewritten command.

## L155 · Serena connected to Claude Code, at the operator's yes — 8 Nov 2026

**OPERATOR (8 Nov):** "Yes, connect Serena", which includes its language-server downloads through npm.
**DONE:** `claude mcp add serena -- serena start-mcp-server --context claude-code --project "C:\Users\nqobi\Projects\MCSA-v2"`. Local scope: one entry in `~/.claude.json`, nothing in the repo, no `.mcp.json`, no hooks. `.serena/` is in `.git/info/exclude`. `claude mcp get serena` reports Connected. Remove: `claude mcp remove "serena" -s local`.
**LIMIT:** it loads only in a new session and has not yet edited anything. Without its reminder hooks (not approved), its docs warn the tools may be used less. The crisis rule is unchanged: an editing aid only, crisis loops test-first and alone, generated files never hand-edited.

## L157 · The operator's Ultracode policy recorded; path list drafted for approval — 9 Nov 2026

MODE: C (setup: records and a draft config, no code)
AGENTS: 0
SESSION: 2ca40eb8
REVIEW-FOUND: n/a
RED: n/a (docs-only)
**DONE:** the policy appended word for word to `operator/OPERATOR_ANSWERS_2026-11-08.md`; the BEFORE block in `docs/plan/token-baseline-2026-11-08.md`; the state line; `config/ultracode-classes.v0.json` as a **draft, waiting for the operator's yes**. Until then, any file that cannot be placed with confidence is class A.
**NOTE:** the light-gate run still open was started before this policy. #55 (uncommitted, `scripts/audit/**`) is the first policy loop, class A.

## L158 · DEFECT: the "light" gate started 26 agents and used 3.5M tokens; now capped — 9 Nov 2026

MODE: A (machinery behind the checks)
AGENTS: 0
SESSION: 2ca40eb8
REVIEW-FOUND: n/a (the gate itself; not reviewed by a further agent run, to save usage)
RED: n/a (a workflow script; no test harness runs it. Parsed, and it gets its real test on its next run.)
**FOUND:** the 8 Nov edit gave every non-minor finding its own skeptic. Light run over L141–L148: 3 reviewers + 23 skeptics, past the operator's limit of under 10, and it took the usage limit down with it; 4 skeptics failed on the limit. Pre-policy.
**FIXED:** one skeptic per reviewer. Light: 6 agents. Review loop: 8. Full: 19, which is over the limit, so it must be asked for first.
GUARD: none possible — a workflow's agent count shows only when it runs; `.claude/workflows/quality-gate.js` states the sizes, and the policy's AGENTS line records the real count every loop.
FIXES: L152 (PRE-POLICY): the light gate had no limit on skeptics.

## L160 · #43 MCS2 encryption format (WP-3, DSD D1): new API only, no row written — 9 Nov 2026

MODE: A (the MCS2 format; `git diff --name-only` checked against the path list: no upgrade needed)
AGENTS: 6 (the capped light gate: 1,068,780 tokens, its first real run). One more by the Agent tool for the per-change review (168,066 tokens), not counted by the policy's rule.
SESSION: cdcc3e7f
REVIEW-FOUND: 9 fixed before commit (id 1 could mean two keys; a ring without `CLINICAL_FIELD_KEY` started while every writer needs it; the same key under two ids; `monitor-boundary` missed `$lib` and parent-path imports; secret-scan could not see a ring; the v1 reader took a cut-down tag from the MFA cookie; a non-Buffer gave a raw TypeError; backup and deploy notes named one key; test gaps on the key-id byte, rotation and the length boundary). Open ones below.
**LIMITS:** nothing calls `seal` or `open`: every live field is still v1, and whoever can write to the database can swap v1 values between rows until WP-5. `FIELD_KEYS` has never run outside tests. Light gate: no fidelity, clinical, legal, security, experience or architecture review, and no critic; the per-change review covered `differential-review` and `sharp-edges`. The regression ran over Units B and D, still uncommitted in this tree.
**FORMAT, shown to the operator 9 Nov; their acceptance is not yet recorded:** `"MCS2"(4) || keyId(1) || iv(12) || tag(16) || ct`. AES-256-GCM. Key = HKDF-SHA256(ring key, salt `mcsa-field-v2`, info = purpose). Associated data = `mcsa:v2:<purpose>:<rowRef>`. Five closed purposes.
**CHOSEN, operator standing instruction 8 Nov (recommended option):** (1) the associated data follows the brief exactly, and the table is bound through the purpose, one purpose per column: DSD D1's prose and worklist #43 ask for the table by name; (2) `decryptField` gets `authTagLength: 16`, the one change to the v1 code, though the brief says unchanged: it changes no stored value and closes the cookie hole.
**TESTS:** `tests/tier1/mcs2-format.test.ts` 42/42, no database. RED seen first. Known-answer vector built from node primitives. **MUTATIONS:** 24 of 24 killed by a scratch script. One earlier survivor showed a redundant check, which was removed. `monitor-boundary`: 4 of 5 planted imports missed before, 5 of 5 caught after.
**REGRESSION `mcs2`, alone:** 23 of 23 audits, 0 skips; Tier-1 + unit 416/416; Chromium 209/209; REGRESSION GREEN (`scripts/dev/mcs2-*.log`).
**OPEN, each with its closer:**
- A wrong setting makes `env()` throw on every request, `/help` route included (`hooks.server.ts:78`), and the STPA table has no row for it: worklist N6, the next crisis loop after #30.
- `auth.mfa_pending`: the account id is inside the sealed token, so it cannot be the rowRef as the brief words it, and the purpose covers two token kinds: settled in #84 (WP-4d). Nothing uses it yet; the token is not stored, so the format is unaffected.
- A new purpose must be kept out of the v1 fallback: #44 does this when it adds the first one. Unreachable today: all five purposes have v1 rows.
- The ring rule "must hold `CLINICAL_FIELD_KEY`" relaxes in the WP-4 loop that removes the last `encryptField`.
- `v1Blob` in the test is a hand copy of the seed tool's layout, compared by eye today: #84 (WP-4e) moves the seed tool to a shared helper.
- `tools/mutation-run.mjs` now lists this test, but its crypto baseline is null, so it measures nothing yet, and `env.ts` is not one of its modules.
- D3 per-man keys would use a new marker and a re-seal; D3 stays behind the lawyer's retention ruling.
**CORRECTION to L158:** its `FIXES: L152` line is wrong. The uncapped gate came from an unledgered commit, `17fcb73`, not L152.
GUARD: `tests/tier1/mcs2-format.test.ts`

## L156 · #55 honest audit counts: one summary line, strict mode, the build before the audits — 9 Nov 2026

MODE: A (`scripts/audit/**`, the machinery behind the checks; `git diff --name-only` checked against the path list: no change of class)
AGENTS: 2 (the operator's 9 Nov class A rule, "2 agents, no skeptics": one for crisis safety and correctness with `ponytail-review`, `differential-review` and `sharp-edges`, 154,162 tokens; one for the tests, 129,347 tokens). The builder checked each finding against the code. One review covered L156, L159 and L161 together, as the operator chose ("Review with the help card").
SESSION: 884e6a1e
REVIEW-FOUND: reviewer 1 found nothing wrong in the summary maths or the new order. It noted that CI is now strict (`ci.yml` sets `CI`), so any audit SKIP fails CI; that is intended. Reviewer 2 (minor, not fixed): `audit-summary.test.ts` greps the source for the strict switch instead of running it.
RED: seen by the session that built it (8–9 Nov): 10 of 10 tests, 7 mutations killed (continuation prompt, 9 Nov).
**DONE:** `scripts/audit/summary.mjs` counts PASS/FAIL/SKIP from the list that ran, prints "N of M audits PASS", and never passes an empty list. `run-all.mjs --strict` (and CI) treats a SKIP as a failure. `regress.sh` builds before the audits, so `bundle-budget` measures this code and not a leftover build. It also gates on `e2e-skips` and exits non-zero when not green.
**FOUND THIS SESSION, fixed here:** regression `r1` (19:40) crashed for lack of memory (about 720 MB free; Chromium "Target crashed", workers exit 0xC0000142). Its Tier-1 + unit step printed **no test count at all**, and `regress.sh` still said "tier1 result 0". A missing "Tests N passed" line is now NOT GREEN.
**REGRESSION `r2` (20:15), stopped at 21:10, NOT GREEN:** 23 of 23 audits; Tier-1 + unit 438/438; Chromium stopped at test 119 with 8 failed. All 8 were this session's own test edit for L159. The new `routeMe` helper was `async` and returned the promise, so `await routeMe()` waited for the page's request before the page was opened. Each test timed out at 2 minutes. Fixed by returning `{ mounted }`. Then targeted: 24 of 24 across the three specs. The run was also very slow (about 660 MB free).
**REGRESSION `r3`, alone, over L156 + L159 + L161 + L162 uncommitted together:** 23 of 23 audits PASS, 0 skips; Tier-1 + unit 448/448; Chromium 221 of 222, 1 failed: `interaction-latency.spec.ts` "help from the home screen within 200 ms" (2.2s, under load). Re-run alone (`scripts/dev/r3-latency.log`): 2 of 2 passed (1.6s). Both recorded; the budget is unchanged. So `regress.sh` printed NOT GREEN, and the only failure is the load-sensitive latency test, which passes alone. Logs: `scripts/dev/r3-*.log`. Covered the four units together, uncommitted, so it is not a per-commit regression. Not in this run: `tests/unit/server-answer.test.ts`, `tests/e2e/kept-help-proxy.spec.ts`, `tests/e2e/sw-proxy-errors.spec.ts` and `src/lib/server-answer.js` (step 4 and 5 work, added during the run, committed later).
GUARD: `tests/unit/audit-summary.test.ts`; the tier-1 count line: `scripts/dev/regress.sh` (seen in `r1`, whose log had no count).

## L159 · DEFECT (crisis path): a mood tapped before the session check answered was silently never sent — 9 Nov 2026

MODE: A (crisis and check-in path, `wire.js`, `MockupApp.svelte`)
AGENTS: 2 (the shared L156/L159/L161 review; see L156)
SESSION: 884e6a1e (built by an earlier 9 Nov session; reviewed, finished and committed here)
REVIEW-FOUND: 9 acted on.
- Tests: the 300 ms "hydrated" guesses were replaced by waiting for the page's own session check to reach the route. The signed-out test now proves the tap landed. The "no second ticket" test counts the sends. The "Not sent" checks name the exact line. A new test covers the session check that never answers.
- Code: the save is wrapped so it can never stop the tap closing. `sessionFailed` resets whenever the session is known again (sign-in, deletion, a real answer).
- Open below: 3.
RED: `scripts/dev/race-red.log`, on the unfixed build: both mood tests failed; the signed-out test passed.
**FOUND:** through the regression's intermittent failure in `demo-rehearsal.spec.ts`. A tap on a mood before `/api/me` answered counted him as signed out. The check-in was never sent, and on the heaviest mood no ticket was raised. It failed 2 of 3 runs alone, so it was not load.
**FIXED:** `host.whenSessionKnown`, the same mechanism as "I'm not safe". If the check failed (no answer, or an error body), a signed-in man is told "Not sent — no connection, so we could not check it is you" ⟦COPY-UNREVIEWED⟧ instead of nothing. An early tap stays "Checked in" once the check answers.
**OPEN, each with its closer:**
- The pending tap lives only in memory for up to 12 s. If Android kills the tab first (he tapped a number), it is lost with no notice: worklist row, a `keepalive` send and a phone-side "pending" mark. Next crisis loop after N6.
- `saveOrQueue` drops a 401/403 silently, and the card still says "Checked in". `|| logic.state.checkedIn` now keeps that claim even after a later `/api/me` says no: the existing row "a refused mood tap still shows Checked in" (found 8–9 Nov).
- `audit-summary` and the 1500 ms "at once" budget may flake under load; never loosened, recorded if seen.
**REGRESSION:** see L156 (`r2`, the four units together).
GUARD: `tests/e2e/checkin-session-race.spec.ts`
CORRECTION: L158's wrong `FIXES: L152` line was already corrected in L160.

## L161 · #30 the heaviest face opens the help card at once, numbers first, whatever the network does — 9 Nov 2026

MODE: A (crisis path)
AGENTS: 2 (the shared L156/L159/L161 review; see L156)
SESSION: 884e6a1e (built by an earlier 9 Nov session; reviewed, finished and committed here)
REVIEW-FOUND: reviewer 1 found no blocker. It confirmed the numbers wait on nothing: `goHelp` runs in the tap, and the notice is never drawn over `help`. Fixed: the "No connection" notice could cover A7's "I'm not safe" for one tap, so it now waits off `crisis` too. Reviewer 2: Back added in `honest-copy.spec.ts` makes that check stronger, not weaker (no assertion removed or loosened). The held-session test now waits for the page's own request, not 300 ms.
RED: not recorded by the session that built it, and not re-run here. Stated plainly: no log shows these tests failing on the code before #30.
**OPERATOR:** 9 Nov, "Review with the help card"; and at 19:35, "Include #30 in the demo".
**DONE:** Amendment 02 Phase 1 item 5. On the faces `config/triage.v0.json` lists (`checkinEscalates`, ⟦CLINICIAN-UNSIGNED⟧, "heavy" today), the tap opens `/help`'s numbers at once, with no scrolling, signed in or not, online or not. The check-in and its ticket still go (L159). Back returns to the screen he was on. Every other face stays where it was.
**OPEN:** his Net and "Breathe with me" are not built (row note). Which face escalates is the clinician's decision.
**REGRESSION:** see L156 (`r2`).
GUARD: `tests/e2e/heavy-tap-help.spec.ts`

## L162 · Unit A: `/help` opens on the demo link without the password; READY only once the tunnel connects — 9 Nov 2026

MODE: A (class A's wording rule: `tools/demo-link.mjs` decides whether the help card reaches a man)
AGENTS: 2 (the operator's class A rule: safety and correctness with the three review skills, 107,589 tokens; the tests, 114,886 tokens). The builder checked each finding against the code.
SESSION: 884e6a1e (built by an earlier 9 Nov session in the main folder; copied byte-identical into v2-next here, then finished)
REVIEW-FOUND: 13 acted on, 1 not.
- Fixed:
  - A locked-out address with no saved password was never asked for it again. On shared mobile-carrier addresses, one stranger's 20 wrong tries locked invited guests out for 10 minutes. It is now asked; only a wrong password is told "too many tries".
  - LINK DOWN did not print when the internet dropped but cloudflared kept running. It now says LINK DOWN, then LINK BACK when it reconnects.
  - A tunnel dying printed a second, wrong "the app stopped".
  - A missing cloudflared, or a busy gate port, crashed the tool with a stack trace (and could orphan cloudflared). Both now give a plain error.
  - The request to the app had no timeout. It now has 30 s, and a man who leaves cancels it.
  - A line split across two output chunks was missed. Output is now buffered.
  - The tunnel half had no test. The wait and the watch are now functions, tested with a fake cloudflared and no network.
  - New tests:
    - PUT, PATCH, DELETE, OPTIONS, TRACE and lower-case `get` on /help still ask;
    - "Unregistered tunnel connection" is not "connected";
    - visits with no password do not count toward the lockout;
    - HEAD over real HTTP;
    - a chunk holding the service address before the banner.
- Not fixed: probing the address before READY (quick-tunnel names can take seconds to resolve). The runbook's "open it twice" covers it.
RED: by the session that built it: 37 of 37, 6 mutations killed. Here, after the fixes: 47 of 47, and **6 of 6 new mutations killed** (READY on the address alone; the lockout in front of the prompt; LINK DOWN while stopping; LINK DOWN repeated; any method but POST open; no spawn-error handler).
**OPERATOR:** 9 Nov, "Yes, open /help".
**DONE:**
- A GET or HEAD on exactly `/help` opens without the password; everything else asks for it. The right password beats a lockout. Refusal pages link to `/help`.
- READY prints only after cloudflared has named the address AND registered a connection. Its service address is refused. LINK DOWN prints if the tunnel or the app stops, or if the connection is lost.
**UNPROVEN:** a real tunnel (no network in tests). The browser's own `/favicon.ico` request gets a 401 with a password challenge; browsers do not normally prompt for a favicon, but this is not checked on a real phone.
**REGRESSION:** see L156 (`r3`).
GUARD: `tests/unit/demo-link.test.ts`

## L163 · DEFECT (crisis path): a proxy's answer deleted the help request kept on his phone — 9 Nov 2026

MODE: A (crisis path: `MockupApp.svelte` queue flush, `help-request.js`)
AGENTS: 2 (the operator's class A rule: safety and correctness with the three review skills, 116,400 tokens; tests, 120,392 tokens). The builder checked each finding against the code.
SESSION: 884e6a1e
REVIEW-FOUND: 6 acted on, 3 recorded.
- Major, fixed: our own CSRF guard answers a mismatched address with a 403 `cross_origin` (`hooks.server.ts:95`). The first version of the fix still called that a definite refusal. If the link's address and the server's ORIGIN ever disagreed, every kept help request would have been deleted. Now only the app's three definite refusals settle an item: a 400 with ok:false; a 403 `consent_required`; a 409 `queued_by_someone_else`.
- The e2e did not prove the queue's own send got the proxy page. It now waits for a request carrying `queuedBy`.
- `help-request.js` had no unit test for this. Added, using its `fetchImpl` seam.
- Added: an HTML 403 on the queue path, and the 2xx/3xx boundaries.
**OPERATOR:** 9 Nov, "Fix both, then demo on link".
RED, seen before each fix:
- `classifyAnswer` written with the old rule: 10 of 21 failed (`scripts/dev/s4-red.log`). After the review: the `cross_origin` and other non-definite 403/409 cases, 5 of 27 failed.
- On the unfixed build: `kept-help-proxy.spec.ts` 4 of 4 failed, the kept copy gone after a proxy's 429, 404 or 413, and the in-app attempts stopped by an HTML 403 (`scripts/dev/s456-red-e2e.log`).
- `help-request-answers.test.ts` on the unfixed `help-request.js`: 3 of 11 failed (HTML 400, HTML 403, CSRF 403; `scripts/dev/s4-hr-red.log`).
**FOUND:** light gate L141–148 blocker, `MockupApp.svelte:111`. A 429, 404 or 413 page from the demo link's gate or Cloudflare counted as answered, so the help request kept on his phone was deleted and never reached the on-call team. The in-app attempts (`help-request.js:44`) did the same with any HTML 400 or 403.
**FIXED:** `src/lib/server-answer.js` decides once for both places: sent, refused (the three above) or retry. Everything else keeps the copy for the next open with signal, including a proxy page, a rate limit, a 5xx, a signed-out 401 and the CSRF 403.
**TESTS:** `tests/unit/server-answer.test.ts` 27/27; `tests/unit/help-request-answers.test.ts` 11/11; `tests/e2e/kept-help-proxy.spec.ts` 5/5. Targeted, with crisis-retry, ask-now, offline-queue and crisis-ticket: green before the review fixes, 24 of 24.
**OPEN:**
- A kept item that keeps getting "retry" blocks the items behind it, because the flush stops at the first retry (`offline-queue.js:142`, crisis then consent then check-in). This is bounded: one send per app open or `online` event, never a loop, and `clientRef` keeps one ticket. Before, it was deleted. Accepted as the safer side for the help request. A per-item age cap for consent and check-in items only (never help requests) is a later row.
- The e2e tests skip without a database, as every database e2e does here. `regress.sh` gates on `e2e-skips`.
- No test covers a check-in kept through a proxy 429. It goes through the same `sendQueued`.
**REGRESSION `r4`, alone, over this loop only (steps 5 and 6 tests held out):** REGRESSION GREEN. 23 of 23 audits, 0 skips; Tier-1 + unit 486/486; Chromium 227/227, none flaky, none skipped (`scripts/dev/r4-*.log`).
GUARD: `tests/unit/server-answer.test.ts`, `tests/unit/help-request-answers.test.ts`, `tests/e2e/kept-help-proxy.spec.ts`

## L164 · DEFECT (crisis path): the service worker passed a proxy's error page to the man, and staff pages could become the help card — 9 Nov 2026

MODE: A (`src/service-worker.ts`: the help path and the offline card)
AGENTS: 2 (the operator's class A rule: safety and correctness with the three review skills, 112,962 tokens; tests, 119,328 tokens). The builder checked each finding against the code.
SESSION: 884e6a1e
REVIEW-FOUND: 8 acted on, 2 recorded.
- Code, fixed:
  - A busy or crashed staff page said "No connection". It now says "Server not answering", and "No connection" is kept for a real dropped connection.
  - "Nothing you did here is lost" was a claim the worker cannot know. It now says anything sent just before may not have arrived.
- Tests, fixed:
  - the changed `/help` line had no test;
  - WebKit could pass with the route never firing: every test now counts its route's hits, and WebKit is skipped by name;
  - the staff pattern was tested on `/expert` only: now all five pages, `/mfa/enrol`, and `/expertise` and `/directory` as not staff;
  - the slow-page test checked only what was absent: it now checks our own 403 page arrived;
  - 500, 503 and 408 added.
**OPERATOR:** 9 Nov, "Fix both, then demo on link"; for the expert queue, "Fix (1) only".
RED:
- On the unfixed build, `sw-proxy-errors.spec.ts` (first version): 7 of 8 failed. The proxy's 502/530/429 page reached him; the expert's page became the help card; "our own 404" passed both ways, as it should (`scripts/dev/s456-red-e2e.log`).
- Mutations after the review, 3 of 3 killed (`scripts/dev/s5-mut*-e2e.log`): the `/help` guard reverted; "server not answering" dropped; the staff pattern widened to match `/expertise`.
**FOUND:** light gate L141–148 blockers.
- `service-worker.ts:133-141`: an error page from the demo link's gate or Cloudflare (502, 530, 429) reached the man as is.
- `src/routes/expert/+page.svelte:90` (since L147): the expert's "Check for new tickets" went through the worker's 6 s timeout, whose fallback could replace his queue with the help card.
**FIXED:**
- A navigation answered with 5xx, 429 or 408 is treated as no signal: the kept page, then the kept app, then the help card. Our own 4xx pages (a wrong address, sign in, 403) still show.
- `/help` with no kept card serves the plain-text numbers unless the network's answer is ok.
- Staff pages (`/expert`, `/moderate`, `/review`, `/verify`, `/mfa`) wait 30 s, never become the help card, and say "No connection" or "Server not answering" with "Try again" and "Help numbers" ⟦COPY-UNREVIEWED⟧.
**TESTS:** `tests/e2e/sw-proxy-errors.spec.ts` 19/19. Targeted with crisis-path, offline-cold-open, help-guard and expert-refresh: 78 of 79. The one failure, `expert-refresh`, is the known "queue cut at 50" defect: earlier specs in that run left 50 or more open tickets, and the expert view shows only 50. It passed alone on a fresh database, 1 of 1 (`scripts/dev/s5-expert-alone.log`). The operator chose to leave that fix until after 10 Nov.
**OPEN:**
- A 4xx from a proxy (the gate's own 401, or a Cloudflare 403 challenge) is still shown as is, on purpose: the password prompt must reach him, and `/help` itself bypasses the gate (L162).
- A form POST through a proxy 502 still reaches staff raw: the worker never handles POSTs, as before.
- Sign-in and recovery are not staff pages, so an expert signing in with no signal gets the help card: a decision for the operator.
- The tests prove a wait longer than 8 s, not exactly 30 s.
**REGRESSION `r5`, alone (step 6's test held out):** NOT GREEN as run.
- 23 of 23 audits; Chromium 246/246, none flaky, none skipped.
- Tier-1 + unit 484 of 486, 2 failed:
  - `sw-fallback.test.ts` "no phone-number-like digits in the worker", tripped by this loop's `30000`. Changed to `30_000`; the guard is unchanged.
  - `tier1/mfa.test.ts` "wrong and replayed codes are refused", intermittent. It passed 5 of 5 alone.
- Then Tier-1 + unit re-run in full (`scripts/dev/r5b-tier1.log`): 23 of 23 audits, 486/486.
- **FOUND, OPEN (test defect, not a replay hole):** `mfa.test.ts:86-94` enrols with the current step's code, then generates "the same" code again. If the 30 s step rolls over between the two lines (likelier on a loaded laptop), the second code is genuinely new and is rightly accepted. The test must pin the time (otplib's epoch), never loosen the assertion. Its own class A loop.
- Also here: `regress.sh` printed "no test count" over a failing count line. It now matches `Tests … passed|failed`; a failure still turns it red.
GUARD: `tests/e2e/sw-proxy-errors.spec.ts`

## L165 · DEFECT (consent): a switch moved before the session check answered was never sent, then undid itself — 9 Nov 2026

MODE: A (consent, POPIA s11: `wire.js`, `MockupApp.svelte`)
AGENTS: 2 (the operator's class A rule: safety and correctness with the three review skills, 119,532 tokens; tests, 117,529 tokens). The builder checked each finding against the code.
SESSION: 884e6a1e
REVIEW-FOUND: 5 acted on, 4 recorded.
- **Major, fixed:** a move kept on the phone with no signal was sent AFTER his newer move of the same switch, because the queue flushes after the session check. The server ended on the old choice, and the switch undid itself on screen. My first version made this order certain. Now his newest move first removes any older kept move of that switch, and the flush waits for that local removal only, never for the network, so a kept help request is not held back.
- Fixed: a false "Not sent" on A2b before sign-up when the app opened with no signal. Those switches travel with the sign-up itself.
- Tests, fixed:
  - "two moves" passed with nothing sent: it now needs exactly one record;
  - a three-move case was added (on, off, on);
  - the switch is now checked on AND off, so a moved design cannot pass vacuously.
**OPERATOR:** 9 Nov, "Before the demo".
RED:
- On the unfixed build: 2 of 4 failed. "Saved and stays" timed out with no consent request ever sent; "the check fails" showed no notice (`scripts/dev/s456-red-e2e.log`).
- The review's two new cases, on a build with their fixes reverted: 2 of 7 failed (`scripts/dev/s6-red2-e2e.log`).
**FOUND:** continuation prompt, 9 Nov: the same race as L159, at the consent switch (`wire.js:401`). A switch moved before `/api/me` answered counted him as signed out, so his choice was never sent. When the check answered, his saved switches were put back over it.
**FIXED:**
- `host.whenSessionKnown`, as for the check-in (L159).
- Only his last move per switch is sent, and it is put back on screen after his saved switches load.
- With a failed check he is told "Not sent — no connection, so we could not check it is you" ⟦COPY-UNREVIEWED⟧.
- His newest move removes an older kept one.
**TESTS:** `tests/e2e/consent-session-race.spec.ts` 7/7. Targeted with privacy-checkin, onboarding, ask-now, check-in race, offline-queue, crisis-retry and kept-help-proxy: 43 of 43.
**OPEN:**
- Crisis-features switch moved and "I'm not safe" tapped, both before the check answers: if the ticket reaches the server before the consent record, the server asks him in the moment (L133). The switch then reads off on screen, while the server holds on, until the next `/api/me`. The numbers never wait (`goHelp` runs first). Fix later: the A7 waiter waits for the pending consent send, or `askNow` re-reads the server.
- `saveOrQueue` treats a 4xx from `/api/consent` (an expired session, a CSRF 403) as settled, so the move is lost while the screen shows it. This predates this loop. Its fix is `classifyAnswer` (L163) for live sends too.
- `applyMe(again)` after a flush can briefly put an old value on screen if it answers before his newest send lands.
- The switches have no `role="switch"` or `aria-pressed` state (accessibility gap); the tests read the knob's position.
**REGRESSION `r6`, alone:** REGRESSION GREEN. 23 of 23 audits, 0 skips; Tier-1 + unit 486/486; Chromium 253/253, none flaky, none skipped (`scripts/dev/r6-*.log`). This is also the full regression before the merge into build/v2-refresh (operator rule, 9 Nov): v2-next at this commit is what merges.
GUARD: `tests/e2e/consent-session-race.spec.ts`

## L166 · Demo: "No signal" (1c) and "Security" (1d), proven over the link and on the demo database; no app code changed — 10 Nov 2026

MODE: A (help, crisis and consent wording in `docs/submission/DEMO_SCRIPT.md`; class A by the wording rule). Files: the demo script, `scripts/dev/db-proof.mjs` (read-only), `tests/demo/link-proof.spec.ts` and `tests/demo/playwright.link.config.ts`. No app code (the operator, 9 Nov: "Change no app code tonight").
AGENTS: 2 (the operator's class A rule: the claims against the logs, 128,184 tokens; the scripts, 117,102 tokens). The builder checked each finding against the code and the logs.
SESSION: 884e6a1e
REVIEW-FOUND: 2 blockers, 6 majors and 9 minors, all acted on.
- **Blocker, a real app defect, OPEN:** a check-in is stored unpadded (v1 field format, `src/lib/server/crypto.ts`), so its size gives the mood away: 31, 32, 33 or 34 bytes for low, okay or good, heavy, strong. My first draft printed "32 bytes" next to "he tapped okay". Now `db-proof.mjs` never prints the size, "Do not claim" says why, and the fix (fixed-length padding in the field format) is a class A loop after the demo. It needs a worklist row; the tracker belongs to session 2 today.
- Blocker: the check-in proof could pass with nothing kept. It now runs as a man not yet checked in, closes the page while offline, and sees the kept copy (`queuedBy`) answered 200.
- Majors:
  - "I'm not safe" proof: kept copy only, the same way as the check-in.
  - 3b asserted nothing: it now asserts no status line.
  - What the spec writes is now stated in its header.
  - "every wrong try is slowed", "open from the home screen", "tap HELP" and "it asks for a password" were stronger than the tests. Each test was strengthened (HELP tapped; `WWW-Authenticate: Basic` asserted) or the words were cut down to match.
- Minors:
  - `db-proof.mjs`: the mood list is now read from the app; it uses `demo-db`'s name rule, then `current_database()`; sessions are read-only; it never prints a connection string.
  - The link config: no empty password; trace, screenshots and video off.
  - Wording: "the database's own permissions"; "CI runs them without --strict"; "the server records it"; the 12 min 45 s total.
**FOUND, this session's own test faults, fixed:**
- Playwright's `request` context silently inherited the config's password: it saw 200 where curl, with no password, saw 401. Now plain `fetch`, and curl as a cross-check.
- A cleanup ran after its context had closed.
- Cutting the network right after the setup reload, before the page's session check answered, is the "no signal at start-up" case. That is now a line in 1c's setup.
**PROVEN (claims table, 10 Nov rows):**
- Over the link, in emulation: `link-proof.spec.ts` 6 of 6, one run (`scripts/dev/link-proof-final.log`).
- On `mcsa_demo_cloud`: `db-proof.mjs` (`security-checkin-proof.log`, `security-monitor-proof.log`).
- On a test database: `signin-step.test.ts` 7 of 7 and `monitor.test.ts` 4 of 4 (`security-signin-proof.log`).
- `r7-audits.log` 23 of 23.
**NOT PROVEN:** a real phone, airplane mode itself, a browser restart (a new tab only), the password prompt on the phone. All are on the operator's rehearsal list in the script.
**WRITES:** to `mcsa_demo_cloud`: help requests and sign-ins for ManA_demo, and check-ins for ManA_demo and ManB_demo. The operator resets before the show (runbook).
**REGRESSION `r8`, alone, before the merge into build/v2-refresh:** REGRESSION GREEN. 23 of 23 audits, 0 skips (type-ratchet and secret-scan included, with the new files); Tier-1 + unit 486/486; Chromium 253/253, none flaky, none skipped (`scripts/dev/r8-*.log`).
GUARD: `tests/demo/link-proof.spec.ts` (run against a live link: not in `scripts/dev/regress.sh`, by design); `scripts/dev/db-proof.mjs`

## L167 · CORRECTION to L166: DEMO_SCRIPT.md's 1c and 1d are session 2's to write; session 1's edit is taken back — 10 Nov 2026

MODE: C (records only: the demo script restored to `7f1c7bd`; no code)
AGENTS: 0
SESSION: 884e6a1e
**WHY:** at about 00:09 on 10 Nov the operator told session 2 (recorded on `build/ui-refresh`, `0b7d418`): the demo runs on the **new-look** link; session 2 proves the offline and security claims over it and writes those sections; "session 1 does not edit `DEMO_SCRIPT.md` for them". Session 1 had not seen that answer (it was on the other branch) and wrote and merged its own 1c/1d (L166). Those words are withdrawn here, so session 2's merge does not conflict and the demo script has one author for these sections.
**KEPT:** L166's evidence stays valid for the build it ran on (`build/v2-refresh` at `7f1c7bd`, the current link): `tests/demo/link-proof.spec.ts` 6 of 6, and `scripts/dev/db-proof.mjs` with its logs. Neither is the new-look build the demo will run on.
**HANDED TO SESSION 2 (by message):** the review findings that apply to any such proof: the unpadded check-in size; Playwright's `request` context inheriting the config's password; "kept" proven only by closing the page offline and seeing a `queuedBy` send; a network cut too soon after a reload being the no-signal-at-start-up case; the check-in precondition (not yet checked in today).
GUARD: none possible — a cross-session decision recorded on another branch; the status files (`mcsa-s1-status.txt`, session 2's notes) are where the next session must look, and this entry says so.

## L180 · Screen inventory: what each of the 40 screens really does — 9 Nov 2026 (branch `build/ui-refresh`, session 2)

MODE: C (one docs file, read from the code)
AGENTS: 0
SESSION: 2026-11-09 session 2 (start ~17:30 SAST)
REVIEW-FOUND: n/a
RED: n/a (docs-only)
**OPERATOR (9 Nov, via the session 2 prompt):** "focus on getting the front end working as much as possible first … full screens, full operation."
**DONE:** `docs/plan/screen-inventory-2026-11-09.md`. Controls listed per screen by a script over `Phone.svelte`'s `data-screen-label` blocks (139 distinct handlers + 3 host buttons = 142), each traced through `wire.js` and `MockupApp.svelte` to its route and table.
**COUNTS:** new look (colours) 38 of 40, plain by design 2 (A7, A8), website fonts 0. WORKS 18, PARTLY 11, DEMO ONLY 11. Controls: server 32, local 105, saves nothing 5.
**FINDINGS (not fixed; each needs `wire.js` or `logic.js` work, class A or B):** A14 "Your rooms" shows design rooms, not his; A15 Report sends the demo person's display name as its ref; A12 Solidarity on a real rally is never saved; A16's search box has no handler; S1's language is not kept.
**LIMIT:** read from code only; nothing clicked through since the merge `5afba9d`.
GUARD: none possible — an inventory is a reading of the code at `5afba9d`; the five findings each get a test in the loop that fixes them.

## L181 · The operator's 9 Nov regression rule, recorded word for word — 9 Nov 2026 (branch `build/ui-refresh`, session 2)

MODE: C (records only; `operator/**` is listed as class A for specs, and this entry only appends the operator's own words)
AGENTS: 0
SESSION: 2026-11-09 session 2
REVIEW-FOUND: n/a
RED: n/a (docs-only). CHECK RUN: none (class C: no regression, per the rule itself).
**DONE:** appended to `operator/OPERATOR_ANSWERS_2026-11-08.md`, commit `d97f910`: class A, full regression every loop; class B, type-check + unit tests for changed files + e2e for screens touched, full regression every 4th B loop; class C, none; always a full regression before a merge into `build/v2-refresh`, a demo build, an AWS deploy or a push.
**HOW SESSION 2 APPLIES IT:** the fonts (L182) and avatar (L183) loops touch `tests/unit/**`, `static/` and new `config/` files, which the approved path list puts in class A (tests/unit) or leaves unlisted (= class A). So both stay class A, with a full regression each, until the operator's open question on splitting `tests/unit/**` is answered.
GUARD: none possible — a recorded instruction; `scripts/audit/ratchet.mjs` still requires every later entry to name its check.

## L182 · The website's typefaces in the app; help, crisis and the heavy-day card stay plain — 9 Nov 2026 (branch `build/ui-refresh`, session 2)

MODE: A (`tests/unit/**`; `static/fonts/` and `config/fonts.v0.json` are unlisted, so class A; the generators are class B)
AGENTS: 2 (Agent tool, the operator's class A review size: one for safety and correctness with ponytail-review, differential-review and sharp-edges; one for the tests), shared with L183, findings reported per unit
SESSION: 2026-11-09 session 2
REVIEW-FOUND: 9 (fonts): the composer's heavy-day card and the DM "If tonight is heavy" card took DM Sans (crisis wording: now `data-plain`, system fonts); "Recent searches" (heading + uppercase) took the title serif; the selector test was a substring check (a descendant `:not` or an extra selector would pass); the crisis font reset was unchecked; extra or external `@font-face` unchecked; no `@import`/`<link>` check on the help card; font-weight unchecked. Not fixed: the "VERIFIED" badge typed in capitals stays DM Sans (minor); the precache now carries 79,068 B of fonts and 13,515 B of licence text each release (`src/service-worker.ts` is locked to session 1 tonight; the help card is cached first, so help is not at risk).
**OPERATOR (6 Nov; 9 Nov "Yes, download (Recommended)"):** the website's typefaces, each licence read before its file is added.
**BUILT:** `static/fonts/` — DM Sans (variable, 36,932 B) and Cormorant Garamond 500 (23,312 B) from Fontsource 5.3.0 on jsDelivr; Montserrat 700 (18,824 B) from the website repo, byte-identical to Fontsource 5.3.0. Each with its OFL 1.1 licence, read in full: no Reserved Font Name. `config/fonts.v0.json` records source, sha256, copyright line. `tools/gen-tokens.mjs` writes the faces and three rules (body, level-1 titles, uppercase labels), each title/label selector excluding help and crisis; `tools/convert-mockup.mjs` gains a PLAIN SEAM marking the two distress cards; `.phone [data-plain]` keeps system fonts.
**RED:** 38 of 41 new unit tests failed against the pre-change files (both loops' tests together). **GREEN:** 106/106 (new + theme-seam, tokens, avatar-describe).
**MUTATIONS:** 3 of 3 killed (help exclusion dropped; plain-card rule broken; crisis font reset dropped — the first try of this one did not apply and was redone).
**CHECKS RUN (regression `s2a`, one run over L182 + L183 together, not one per loop):** audits 21 of 23 at first (`ratchet`: the L180 GUARD line's wording; `type-ratchet`: counts up from the new untyped tools and test directives) → both fixed → `tier1.sh` re-run: **audits 23 of 23 PASS, 0 SKIP; Tier-1 + unit 466/466**. Chromium **205 of 207**: the two `interaction-latency` tests (304 ms and 264 ms against 200 ms, with about 600 MB RAM free); re-run alone on the same build: **3 of 3 runs pass**. Budget not loosened. The browser suite was not re-run after the type-only edits (no change to the built output).
**BROWSER:** `tests/e2e/fonts.spec.ts` alone, 3/3: fonts load from `/fonts/` with 200, Home body DM Sans, titles Cormorant Garamond, A7, A8 and the heavy-day card compute to system-ui. Screenshot of Home read.
**FOUND, not fixed (7 Nov details pass):** on Home the post's Report button is cut off at the right edge ("Repo…"), before this change too.
GUARD: `tests/unit/fonts.test.ts`, `tests/e2e/fonts.spec.ts`

## L183 · Forty avatar pictures: the ten, and each in three more skin tones — 9 Nov 2026 (branch `build/ui-refresh`, session 2)

MODE: A (`tests/unit/**`; `tools/gen-avatar-tones.mjs` and `tools/png-lite.mjs` are unlisted, so class A; the presets and matcher are class B)
AGENTS: 2, shared with L182 (see there), findings per unit
SESSION: 2026-11-09 session 2
REVIEW-FOUND: 8 (avatars): "light brown skin" found medium pictures first (fixed: "brown" added to tone 2); clothing words counted as skin ("light jacket" picked a light-skinned picture; fixed: light/brown/tan/medium/dark/darker/deep count only within two words of skin/skinned/complexion/tone/toned); the originals' alt named no skin tone, so screen readers heard the darkest as the unnamed default (fixed: ", dark brown skin"); the PNG reader did not refuse a non-PNG or an unknown colour type (fixed); the tests imported the constants they check, sampled the background at the generator's own reference pixel, and did not pin the originals (all fixed: literal words, every background-coloured pixel compared, sha256 of a1–a10). Accepted and written in the config's limit: the recolour also lightens a gold badge and blond tips. Not done: per-row PNG filtering (files are 40–52 KB each).
**OPERATOR (8 Nov "all ten show a similar kind of man"; 9 Nov "Compose from parts", then after the sample sheet "All 40 (Recommended)"):** the parts turned out to be whole 96 px portraits, not layers, so the recolour is the part that could be done.
**BUILT:** `tools/gen-avatar-tones.mjs` (deterministic: a second run gave byte-identical files, 31 of 31) and `tools/png-lite.mjs` (PNG on `node:zlib`, no dependency) write `static/avatars/tones/a<n>-t<k>.png` (30 files, 1.4 MB, never pre-cached: `/avatars/` is excluded by the service worker) and presets 11–40 in `config/avatar-presets.v0.json`. `src/lib/avatar-describe.js` matches skin words only beside a skin word. The save route already accepts 0–40; `src/lib/MockupApp.svelte` is unchanged.
**LIMIT:** same faces and features; only skin tone changes. Still not every background: real variety needs commissioned art.
**RED / GREEN / CHECKS:** as L182 (one shared run). Unit 41/41 in `tests/unit/avatar-tones.test.ts`; `tests/unit/avatar-describe.test.ts` unchanged and passing; `tests/e2e/avatar-describe.spec.ts` passed inside regression `s2a`.
**MUTATIONS:** 3 of 3 killed (the originals' skin words carried over; clothing words counted as skin; the fair tone made darker).
GUARD: `tests/unit/avatar-tones.test.ts`

## L184 · Never cut off: a post's Report, Respect and Solidarity stay on screen at 48 px; the VERIFIED badge takes the label font — 9 Nov 2026 (branch `build/ui-refresh`, session 2)

MODE: B (`tools/convert-mockup.mjs`, generated `src/lib/mockup/**`, `tests/e2e/never-cut-off.spec.ts`; no words about help, crisis or consent change)
AGENTS: 1 (Agent tool, ponytail-review)
SESSION: 2026-11-09 session 2
REVIEW-FOUND: 4: the row anchor was not checked to match exactly once; the badge count was not pinned; Respect and Solidarity were 46 px, under the §9 48 dp floor (in the design before tonight); the spec checked Report only. All fixed.
**OPERATOR (7 Nov "Details that leave no doubt": never cut off; 9 Nov "fix and continue"):** found in L182's screenshot: on Home a post's Report was pushed past the right edge.
**BUILT:** two seams in `tools/convert-mockup.mjs`: the post action row wraps (as the A20 header already does), and Respect and Solidarity reach 48 px; a LABEL SEAM gives the design's three capital-typed VERIFIED badges `text-transform:uppercase`, so the label font applies (nothing visible changes but the font).
**RED:** `tests/e2e/never-cut-off.spec.ts` on the previous build: 3 of 3 failed. **GREEN:** 6 of 6 (never-cut-off + fonts), on a fresh build. The first green run failed 1: the spec expected the font name in quotes, which Chrome only adds for names with a space (test fixed, code unchanged).
**CHECKS RUN (class B, the 9 Nov rule):** type-ratchet PASS (286; src 224); unit `fonts` + `theme-seam` 54/54; e2e for the touched screens (Home, E4) 6/6. No full regression (B loop 1 of 4 since the rule).
GUARD: `tests/e2e/never-cut-off.spec.ts`

## L185 · The offline features, tested over the demo link: spec and config (local dry run only so far) — 9 Nov 2026 (branch `build/ui-refresh`, session 2)

MODE: A (`tests/demo/**`, a test-runner config; no app code: the operator said "Change no app code for this tonight")
AGENTS: 1 (Agent tool, tests reviewer; there is no app code for the safety reviewer)
SESSION: 2026-11-09 session 2
REVIEW-FOUND: 8: the network cut was not proven for the worker's own fetches (now: any response not from the worker fails the test); cold open did not open `/` (the home-screen address) nor check the Help tap; "sent" counted aborted attempts (now only answered responses); "kept on the phone" was never read (now the encrypted queue is read); the check-in was not shown unsent while cut (now asked of the server); slow-tunnel timeouts; stale results merged; serial mode stopped the rest after one failure.
**OPERATOR (9 Nov, recorded word for word):** prove over the link, with the phone's network cut, which of cold open, help card, "I'm not safe" kept and sent later, check-in kept and sent later work.
**BUILT:** `tests/demo/offline-link.spec.ts` and `playwright.link.config.ts`. It refuses any address but a trycloudflare.com link (a local dry run needs `LINK_DRYRUN=1`), reads the gate's password from the git-ignored log, and writes `test-results/offline-link.json`.
**CHECKS RUN (local dry run on this branch's build, never over the link yet):** cold open PASS, help card PASS, check-in kept and sent PASS, **"I'm not safe" FAIL: the screen said "Saved on this phone, not sent yet" but the encrypted queue held nothing.** Likely the defect session 1 fixed as its step 4 (L163 on `build/v2-next`: a proxy-style error counted as an answer, deleting the kept copy), which this branch does not have yet. To confirm after the merge, never assumed.
**LIMIT:** a phone-sized Chromium with a software network cut; Playwright answers the password prompt each time. Not a real phone, not airplane mode, not Safari, not the installed app, not a browser killed while offline.
GUARD: `tests/demo/offline-link.spec.ts`

## L186 · The security moment: read-only database and log proofs, and a link spec — 9 Nov 2026 (branch `build/ui-refresh`, session 2)

MODE: A (`scripts/dev/**`, `tests/demo/**`; no app code: the operator said "Change no app code tonight")
AGENTS: 1 (Agent tool, ponytail-review + sharp-edges)
SESSION: 2026-11-09 session 2
REVIEW-FOUND: 8: printing the ciphertext's length beside the tapped word would reveal the mood (28 bytes + the word's length; now no length, and the bytes shown are after the IV and tag); the staff-delay test could lock the demo moderator out for 15 minutes if he had no second factor (now a database check first, and the test is skipped unless that check passed); the audit claim did not require all 23; the newest check-in might not be his (now by his handle, last 10 minutes); 42501 did not prove which login was used (now `pg_has_role`, plus a positive control on ticket status); the demo-database guard was a substring (now `^mcsa_demo(_x)?$` on localhost, all logins the same database); "tree at" named today's head, not the run's commit (relabelled).
**OPERATOR (9 Nov, recorded word for word):** five security claims, each proven on the demo database or the latest logs, only what passes in the script.
**BUILT:** `scripts/dev/security-proof.mjs` (read-only; writes `test-results/security-proof.json`) and `tests/demo/security-link.spec.ts` (run over the link by `playwright.link.config.ts`).
**CHECKS RUN:** on `mcsa_demo_ui`: (2) PASS: the login is `mcsa_mon` (member of `mcsa_mon_role`), refused a post and a check-in with 42501, allowed ticket status; (3pre) PASS: Mod_demo has a second factor; (4) PASS: 23 of 23 in `scripts/dev/s2b-tier1-console.log` (the audits re-run after L182/L183's two fixes); (1) not yet: no check-in on that database. Local dry run of the spec: staff delays 136, 382, 596, 1120, 2162, 4099 ms, never locked; member limited (at the local server's scaled limit); (5) skipped (no gate locally).
**NEVER SAY (the review):** secure, encrypted end to end, nobody can read it (the server holds the key), pen-tested, load-tested, brute-force proof, all audits pass (unless a fresh 23 of 23). The lockout is not harmless: anyone who knows a member's handle can lock him out for 15 minutes.
GUARD: `tests/demo/security-link.spec.ts`

## L187 · The offline and security proofs run over the new-look link: results — 10 Nov 2026 (branch `build/ui-refresh`, session 2)

MODE: A (`tests/demo/**`, `playwright.demo.config.ts`; no app code)
AGENTS: 0 (the specs' reviews are L185 and L186; session 1's 2-agent reviews of its own proofs were read and applied)
SESSION: 2026-11-10 session 2
REVIEW-FOUND: n/a this loop. Applied from session 1's findings: a request context inherits the config's password (the "stranger" check now uses Node's own fetch and asserts the Basic challenge); cut the network only after `/api/me` has answered (otherwise it is the no-signal-at-start-up case, where nothing is kept).
**FIXES:** L185 (A): "I'm not safe" was cut before his session check answered, so the test proved the start-up case, not the in-app one. L186 (A): the stranger check sent the password.
**RUN OVER THE LINK** (`https://realtors-sealed-yrs-bar.trycloudflare.com`, new look, `mcsa_demo_ui`, merged build `b7c7c6f`, started by the operator 10 Nov ~00:40): first full run 5 of 7 (the two faults above); after the fixes, the final run (01:05) **6 of 7**: cold open PASS, help card PASS, "I'm not safe" kept and sent PASS, check-in kept and sent PASS, stranger refused PASS, member locked PASS (400 ×5, then 429, the right passphrase 429); staff delay FAIL on the timing assertion only: a second run inside 15 minutes started at the 4 s cap (6 × ~4.3 s, all 400, never locked), as designed; the first run (01:01) passed (550 … 4,502 ms). A diagnostic copy of test 3 (deleted after) showed one encrypted queue item while cut and two 200 answers on return (the in-app retry and the queue, one ticket by the shared reference).
**DATABASE PROOFS** (`scripts/dev/security-proof.mjs`, 01:05): 7 of 7 PASS: (1) the synthetic member's check-in is AES-256-GCM bytes; (2) `mcsa_mon` refused a post and a check-in (42501), allowed ticket status; (3pre) Mod_demo has a second factor; (4) 23 of 23 in `scripts/dev/s2p-audits.log`.
**AFTER:** `mcsa_demo_ui` reset (PASS demo-preflight); the link's `/api/health` answered ok afterwards.
**ALSO:** `playwright.demo.config.ts` now runs only `spoken-path.spec.ts`; the link specs in the same folder (three, with session 1's) need a live link and would have failed the rehearsal. `--list`: 8 tests in 1 file, as before.
GUARD: `tests/demo/offline-link.spec.ts`, `tests/demo/security-link.spec.ts`

## L188 · Demo script: 1c "No signal" (airplane mode, over the link) and 1d "Security", from what passed — 10 Nov 2026 (branch `build/ui-refresh`, session 2)

MODE: A (wording that names and promises help and crisis support, `docs/submission/DEMO_SCRIPT.md`)
AGENTS: 1 (Agent tool: every sentence against the evidence)
SESSION: 2026-11-10 session 2
REVIEW-FOUND: 8, all fixed: "within seconds" and "sent first" were never measured over the link (now "keep talking … it may take up to two minutes"; the claims row says "sent when the signal returns"); the on-screen line was quoted short; 1b's "tested over the link" did not say how; 1d step 5 overreached ("each next one waits longer" was not monotonic in the run, 1,048 then 834 ms; "staff can't be locked out" holds only with a second factor; "the second factor is the real lock" was not proven); the audit time prints in UTC; no fallback if (1) prints FAIL; four stale times; the check-in note referred to a skipped step. Added: 1c raises a second ticket from man A.
**OPERATOR (9–10 Nov, recorded word for word):** 1c a 60-second "No signal" moment with airplane mode, only what passed; a 60-second "Security" section, only what passed; each claim in the claims table; never "secure", "pen-tested", "load-tested"; the demo runs on the new look and session 2 writes these sections.
**DONE:** 1c and 1d written; running order 7 min 15 s; the 3-minute version; 1b step 3; nine claims rows, each with where and when it was measured (L187); five "Do not claim" bullets. The spoken-path spec does not cover the new 1c, and nobody has run 1c on a real phone in airplane mode.
RED: n/a (docs-only). CHECK RUN: the evidence is L187's run over the link.
GUARD: `tests/demo/offline-link.spec.ts`, `tests/demo/security-link.spec.ts` (each claim row names the test that backs it)

## L400 · Accessibility: TalkBack plan, SASL brief, support-tools tracker — 10 Nov 2026 (session B, branch `claude/post-demo-b-16af3e` from `build/ui-refresh`)

MODE: C (docs only: `docs/accessibility/**`)
AGENTS: 0
SESSION: 2026-11-10 session B (started from session local_1a997169)
REVIEW-FOUND: n/a
**OPERATOR (9 Nov, the post-demo prompt):** workstream 2 items 1, 3 and 5: a TalkBack plan for his own phone; a SASL brief (record or fake no sign language); every support tool "fully operational".
**DONE:** `docs/accessibility/talkback-test-plan.md` (crisis path first, twice: with signal and in airplane mode; joining and consent; every member screen; headings; staff pages; a results table). `docs/accessibility/sasl-brief.md` (slots on the help card, consent and joining; partner, interpreters, a Deaf reviewer, the clinician; file spec; the legal status of SASL left as ⟦NEEDS-SOURCE⟧, not cited from memory). `docs/accessibility/support-tools.md` (the 15 tools, the six rules, who each waits for).
**COUNTED:** the converted screens hold 0 `<audio>` and 0 `<video>`, so "captions for every existing audio and video" has nothing to caption today; the player and the default ship, and every future clip must carry captions or a transcript.
**OPEN FOR THE OPERATOR:** log-out wipes the accessibility settings with everything else on the phone (`wipeDevice`). Recommended: keep the wipe (a saved setting can tell the next person on a shared phone about a disability); the first-screen chip restores them in two taps.
RED: n/a (docs-only).
GUARD: n/a (docs-only; each tool's own loop names its guard)

## L401 · Accessibility settings engine, applied on every page (N31; device only) — 10 Nov 2026 (session B)

MODE: A (new unlisted files `src/lib/access-prefs.js`, `src/app.css`; `tests/unit/**`; plus `src/routes/+layout.svelte`, B)
AGENTS: 2 (Agent tool, the 9 Nov class A review size: one for safety and correctness, one for the tests)
SESSION: 2026-11-10 session B
REVIEW-FOUND: 17, fixed: the phone-font setting turned recovery codes and MFA keys out of monospace (l/I/1, O/0 confusable; now excluded); spacing and font rules reached the help and crisis screens and the help link (now excluded; contrast still reaches them on purpose, only raising it); focus mode had no guard for help/crisis (added); the e2e help-card check could pass before the layout ran (now proves the layout ran first); the leak check was both too broad and too narrow (now sentinels, context-wide incl. the service worker); the offline check did not prove a new document from the cache (now the house markers); onMount races (now polling `toHaveCSS`); contrast and calm checks had no control (added); the hostile-JSON case only tested a parse failure (added valid hostile JSON); seven missing unit cases (presets' exact values, prototype ids, every size, null documents, partial switch-off, odd values, empty card). OPEN from the review: native pages keep fixed px text (L403); settings apply after hydration, so first paint is at 100% (an early inline script needs a CSP hash: later); Chrome's voices can be empty until `voiceschanged` (the read-aloud UI loop waits for it).
**OPERATOR (9 Nov):** "i also want all our differently abled support tools fully operational"; settings named by what they do, on the phone only, working signed out.
**BUILT:** `src/lib/access-prefs.js`: text size to 200%, spacing (WCAG 1.4.12 values), line length, his font (app or phone; no "dyslexia font"), high contrast (existing tokens only), calm screen, focus mode, steady (no surprise changes), captions on by default, SASL slot on, alerts that always show and also vibrate (never under calm), read-aloud with the phone's own voice (user content only with `localService` voices; help lines read from the generated card, digit by digit, never typed); four presets named by what they do ("Easier reading", "Fewer distractions", "Biggest text, strongest contrast", "Calm and steady"; the canonical's "ADHD-friendly" is renamed to what it does, per the 24 Oct naming rule — the operator may rename). `+layout.svelte` applies them on every page and across tabs. `src/app.css` holds the rules.
**CHECKS RUN:** RED seen (module missing). `tests/unit/access-prefs.test.ts` 32/32. Audits: prefs-local, token-diff, no-raw-html, no-typed-numbers, log-scan, secret-scan PASS; type-ratchet PASS (src 224, any 18, unchanged). **E2E NOT YET RUN:** `tests/e2e/access-settings.spec.ts` (8 tests) waits for the heavy lock (held by session A); its result goes in a later entry, never assumed.
GUARD: `tests/unit/access-prefs.test.ts`, `tests/e2e/access-settings.spec.ts`, `scripts/audit/prefs-local.mjs`

## L402 · Text-size seam: the app's screens scale with his text size (N31 easier reading; WCAG 1.4.4) — 10 Nov 2026 (session B)

MODE: B (generator `tools/convert-mockup.mjs`, generated `src/lib/mockup/Phone.svelte`; no wording changed) + `tests/unit/**` (A)
AGENTS: 1 (Agent tool, review of the seam)
SESSION: 2026-11-10 session B
REVIEW-FOUND: 5: height→min-height collapsed the heat-bar chart (its bars are % of the box: now kept); a box with height and a smaller min-height lost its floor (now one floor, the largest); spaced "font-size: N" / "height: N" forms would slip past silently (now the converter fails on them); thin bars and dividers (≤12 px) keep their height; the Report pill carried two heights (the test caught it: now merged). One duplicate min-height left on purpose: session 1's A7 "ask now" button (its own 56 px).
**BUILT:** every inline font size (403, incl. the two the design's logic computes) is `calc(Npx * var(--access-text, 1))`, the design size when unset; 70 one-line boxes (pills, buttons, rows) grow instead of clipping; 2 bars and chart boxes keep their height. Generated, never hand-edited.
**CHECKS RUN:** RED: `tests/unit/text-size-seam.test.ts` against the pre-seam file: 4 of 6 fail; after: 6/6. Theme, fonts, icons unit tests 56/56 with it. Audits: screen-parity, extraction-accuracy, token-diff PASS. **E2E NOT YET RUN** (heavy lock): `tests/e2e/access-settings.spec.ts` (200% at 320 px on help, crisis and home), `never-cut-off.spec.ts`, `a11y.spec.ts`.
GUARD: `tests/unit/text-size-seam.test.ts`

## L403 · The settings screen (N31) at /access, native pages zoom, read-aloud of the help lines — 10 Nov 2026 (session B)

MODE: A (new route `src/routes/access/**` and `src/lib/AccessSettings.svelte`, unlisted; wording that names help: "Read the help numbers aloud"; `tests/e2e/targets.ts`)
AGENTS: 2 (Agent tool: one crisis-safety reader, one UI/tests reader)
SESSION: 2026-11-10 session B
REVIEW-FOUND: 15, fixed: the spoken help lines added a word the card doesn't have ("Number:"; removed: name, what, digits only); the voice read the GBV line, which the card marks "not yet checked by phone", as surely as the checked lines (now not read aloud; the voice never sounds surer than the card); one long utterance can be cut short on Android Chrome and could not be stopped (now one utterance per line and a "Stop reading" button); Done could send him back to another site (now only to a page of ours, else the app); the Buzz switch showed "on" while disabled under Calm, with no reason (now off, with "Off while Calm screen is on"); a repeated message was not re-announced (cleared first); redundant `aria-checked` on native checkboxes (removed; the native state is read); "Recordings … are planned" promised something unsourced (removed; the note links to the help card); a premature claim about reading posts (removed); the spacing rule's comment said the help link was excluded but it wasn't (now `.help-link` too); the component said it works with no signal: true inside the app, not for /access (comment corrected); the 320 px check passed with no call links (now requires one on help and crisis); the read-aloud test now checks one utterance per checked line and that the pending line is not spoken. OPEN (Low): each switch's name includes its description (TalkBack reads both); kept for now, as the description says what it does.
**BUILT:** `src/lib/AccessSettings.svelte`: quick sets, focus mode, easier reading (six sizes to double, spacing, shorter lines, the app's or the phone's font), high contrast, read-aloud (help lines from the generated card, voice, speed, try, stop; the honest "no voice" note), calm screen, no surprise changes, buzz as well as show, captions, SASL clips switch (says none are recorded), "Put everything back". `/access` page with the help link first. Native pages (sign-in, recovery, directory, staff) zoom to his text size like the browser's own zoom; the app shell scales itself (L402); `/help` untouched.
**CHECKS RUN (before the review fixes):** under the heavy lock: `access-settings.spec.ts` 13/13 (first run 12/13: the calm-screen control showed Home has nothing that moves, so the test proved nothing; the control is now an added moving element); never-cut-off, a11y (axe, now incl. `/access`), help-first, fonts, crisis-path, text-spacing, scan-steps: 110/110 (Chromium, `scripts/dev/sb403-e2e3.log`). After the fixes: unit 35/35, type-ratchet unchanged, no-typed-numbers PASS. **The e2e re-run after the review fixes is queued for the lock**, never assumed.
**FOR THE CLINICIAN:** the spoken form of the help lines (name, what, the number digit by digit; pending lines not read) goes on the sign-off list with the card's words.
GUARD: `tests/e2e/access-settings.spec.ts`, `tests/unit/access-prefs.test.ts`, `/access` in `tests/e2e/targets.ts` (axe and scan steps)

## L404 · No flashing for anyone: a build-failing audit (WCAG 2.3.1; canonical 24 Oct, Δ040) — 10 Nov 2026 (session B)

MODE: A (`scripts/audit/**`, `tests/unit/**`)
AGENTS: 2 (Agent tool: one on the audit's logic, one on its tests)
SESSION: 2026-11-10 session B
REVIEW-FOUND: 17, fixed: on Windows the server/api skip never matched (backslash paths; now normalised), so server timers could have blocked the build; a comma inside a setInterval callback gave a false 5 ms; callbacks over 200 characters and named delays were missed (now bracket matching and a same-file constant lookup; an unreadable delay fails); comma lists of animations were missed after the first; var()/calc() speeds passed silently (now fail: speed unknown); longhands in different rules were missed; Svelte `style:animation=` missed; el.animate and SVG/SMIL not checked; uppercase units missed; `none` only checked first; comments were scanned; a wrong root could print PASS with 0 files (now fails on 0 files; fileURLToPath); tests asserted counts not messages, missed the 333/334 boundary, 1s vs 1000ms, fractional counts. NOT CHECKED (stated in the audit): video frames (no video today), requestAnimationFrame and setTimeout loops, animated WebP/AVIF.
**BUILT:** `scripts/audit/no-flash.mjs`, conservative: any repeating visual change under 334 ms fails, and so does one whose speed it cannot read. Added to `run-all.mjs` (24 audits now: any "23 of 23" claim in old logs stays true for those runs; new runs print their own count).
**CHECKS RUN:** RED seen (module missing). `tests/unit/no-flash.test.ts` 14/14. The repo today: PASS, 47 client files (the app has no animation at all). type-ratchet unchanged.
**FIXES:** L403 (A): `speakLines` passed a loosely typed synth (one svelte-check error; type-ratchet caught it before commit of L404).
GUARD: `scripts/audit/no-flash.mjs`, `tests/unit/no-flash.test.ts`

## L405 · A24's unavailable booking times: disabled, named, not colour alone (config/a11y-known "book" removed) — 10 Nov 2026 (session B)

MODE: A (`config/a11y-known.v0.json`, `tests/unit/**`; the converter seam itself is B)
AGENTS: 2 (Agent tool; one review read L405 and L406 together, as the operator allowed on 9 Nov for units B and D; separate commits)
SESSION: 2026-11-10 session B
REVIEW-FOUND: 0 defects in the seam: the real booking path (`wire.js` reads `bookTime`, never `bookTimes`) is untouched; the seam fails loudly if the design changes; the accessible name contains the visible time (WCAG 2.5.3). Test weakness noted: string checks on generated source (behaviour covered by the axe run).
**BUILT:** converter UNAVAILABLE-TIME SEAM: the two times the design marks off are `disabled`, named "<time>, not available", struck through, in the muted token instead of a fixed #B7A08A (about 2:1). The known-defect entry is removed (4 entries left, all text-spacing).
**CHECKS RUN:** RED by HEAD evidence (0 disabled times, the "book" entry present, the old colour present). `tests/unit/book-unavailable.test.ts` 4/4. Under the lock (`scripts/dev/sb406-e2e.log`): a11y (axe on every target incl. `book`, now with no allowance), bookings, text-spacing, scan steps: green.
GUARD: `tests/unit/book-unavailable.test.ts`, `tests/e2e/a11y.spec.ts`

## L406 · Better Man → Tools: the calm shell, box breathing and cyclic sighing (Coping Toolkit spec §1–§3; worklist CT-SHELL, CT-T1-T2) — 10 Nov 2026 (session B)

MODE: A (new unlisted `src/lib/breathing.js`, `src/routes/tools/**`, `config/tools.v0.json`; wording that links to help; `tests/e2e/targets.ts`)
AGENTS: 2 (shared with L405, see there)
SESSION: 2026-11-10 session B
REVIEW-FOUND: 12, fixed: moving from one tool to another mid-session carried the running session over (now reset per tool); shell words were written on the page, outside config (now in `config/tools.v0.json`, ⟦CLINICIAN-UNSIGNED⟧ ⟦COPY-UNREVIEWED⟧); the "not kept" line showed internal jargon to him (now plain words; the reason stays in config); Stop could scroll out of view at large text (now sticky); with JavaScript off the length buttons did nothing and said nothing (now the steps in words); tests: the end-of-session timing was off by 4 s, "status" picked by position, no cyclic-sighing timing, no buzz test, no tool-switch test, the 404's help link unchecked, two tautologies in the unit test. Also found by running: my new 320 px check wrongly required `tel:` links on A7, which by design routes to the numbers through its own buttons (now: that route must show uncut).
**BUILT:** `/tools` (grouped by need in plain words, evidence level shown) and `/tools/[id]`: help link first; how it works; "If you feel dizzy, stop and breathe normally."; 1, 3 or 5 minutes in whole rounds; words and a count for each step, announced politely; Stop always visible; a slow square that eases over whole seconds and stands still under calm screen or reduced motion; an optional buzz at each change (never under calm screen); afterwards "Did that help?" which is **not kept** (what the phone may store waits for the operator: worklist #51, DSP-07); the help card one tap away; evidence and sources from the spec. Timings from the spec (box 4-4-4-4); cyclic sighing's seconds (2 + 1 + 6) are a draft for the clinician. No AI, nothing sent.
**CHECKS RUN:** RED seen (module missing). Unit `breathing.test.ts` 9/9. Under the lock: `tools.spec.ts` 8/8 (`scripts/dev/sb406-e2e3.log`), a11y incl. `/tools` and `/tools/box` green. no-flash PASS (51 files), type-ratchet unchanged.
**NOT YET:** offline (the service worker caches only the app page; `/tools` with no signal gives the help card) — waits until `src/service-worker.ts` is free; linking Tools from the app's Better Man/Settings needs `MockupApp.svelte`; "Breathe with me (2 min)" under the numbers on the heaviest-face card is crisis wording (session A's area / clinician).
**FOR THE CLINICIAN:** every timing and line in `config/tools.v0.json`.
GUARD: `tests/unit/breathing.test.ts`, `tests/e2e/tools.spec.ts`

## L408 · Docs: support-tools tracker brought up to date; real-phone offline plan (iPhone G-158, silent switch E-171) — 10 Nov 2026 (session B)

MODE: C (docs only: `docs/accessibility/**`)
AGENTS: 0
SESSION: 2026-11-10 session B
REVIEW-FOUND: n/a
**DONE:** `docs/accessibility/support-tools.md`: each tool's status and proof after L401–L406, and what still waits (the in-app panel, Settings row and first-screen chip, live regions, the SASL player and slots wait for `MockupApp.svelte` and the crisis card while session A has crisis units open). `docs/accessibility/real-phone-offline-plan.md`: step-by-step for the operator's iPhone (cold open in airplane mode, home-screen icon, "I'm not safe" kept and sent) and the silent switch / Calm screen / buzz checks on Android and iPhone; a results table. Nothing is marked proven on a real phone.
RED: n/a (docs-only).
GUARD: n/a (docs-only)

## L407 · Private Fireside tier: four Firesides, consent first, never named to another man (post-demo workstream 4) — 10 Nov 2026 (session B)

MODE: A (migration `db/migrations/0031_fireside_private_tier.sql`; consent `src/lib/server/consent-wording.ts`; new unlisted `src/lib/server/firesides.ts`, `src/routes/api/firesides/**`, `src/routes/firesides/**`, `config/firesides.v0.json`; `src/lib/server/dm.ts` (B); tests)
AGENTS: 2 (Agent tool: one safety and correctness reader, one tests reader)
SESSION: 2026-11-10 session B
REVIEW-FOUND: 16, fixed: an s24 account deletion could abort (the consent link's ON DELETE SET NULL would fire the membership trigger; found by me while asking the reviewers, confirmed by both: the link is now ON DELETE CASCADE and the trigger refuses every clear, swap or move into a private room); two leaves at once could both miss the withdrawal, and a crash could lose it (leave and join now one transaction each, serialised per man with an advisory lock); a private room could be made open or merely sensitive by a direct UPDATE (a trigger now refuses any change away from private); joining twice wrote a second consent (now one membership, one consent); the DM unlock counted a private membership (now excluded: a private Fireside never counts towards anything); "Nobody outside it can see" overclaimed (moderators and the audit reader can: now "no other member"); tests: the wording check was trivially true (now equals the shown words exactly), the audit check filtered by actor (now `meta` is `{}` and no audit row anywhere names a Fireside), the feed check had no control (the member sees his own post), no trigger-update cases, no double join, no leave-when-not-in, no other-man export check, the e2e counted keys loosely (now exact keys), held state could leak between tests (reset before and after each). RECORDED, NOT FIXED: the audit log shows *that* he joined a private Fireside (never which), visible to privileged audit readers (on the lawyer's list); `adult` is fail-closed if AGE_POLICY ever widens; there is no screen yet for staff to set a room's moderator (`held_by`), so nothing opens outside the test database.
**OPERATOR (10 Nov ~01:20, recorded):** "Three (Recommended)" disability Firesides; LGBTQ+ "Yes, 18+ (Recommended)".
**BUILT:** migration 0031 (claimed in `mcsa-sB-status.txt`): `rooms.tier` (open / sensitive / private; private ⇒ sensitive, so every existing sensitive-room rule applies: never on another man's home feed, never named in a notification line), `rooms.adults_only`, `rooms.held_by`, `room_members.consent_record_id` + a trigger that refuses a private membership without his own granted `fireside_private` consent; rollback described in the file. `firesides.ts`: discover (held, 18+ only for adults, disability Firesides only once `accessibilityReady`; never a count), join (consent first, one transaction), leave (deletes the membership; the last one records the withdrawal), audit events that never say which. Consent wording from config, generic on purpose (never names the Fireside). `/api/firesides` (GET, join with `consented: true`, leave); the old `/api/rooms/join|leave` cannot touch a Fireside. `/firesides`: help link first; the consent question before joining; the empty state says each opens once a moderator from that community holds it; the tab title never names a Fireside. Working names in config; `nameApproved: false`.
**CHECKS RUN:** RED seen (without 0031: "column tier does not exist"). Tier-1 `firesides.test.ts` 18/18 and neighbours (reactions-membership, identity-consent, gbv, notification-privacy, rights-checkin, dm, consent-notice): 54/54 (`mcsa_sb_fs_test`). store-isolation, db-grants PASS with 0031. Under the lock: e2e firesides 3/3, dm, access-settings: 19/19 (`scripts/dev/sb407-e2e2.log`). type-ratchet unchanged.
**NOT YET (needs session A's files):** posting and reading inside a Fireside (`posts.ts` `roomConfig` knows only the old rooms: recorded as a GAP test that must flip when wired), the Fireside in the app's room list (`wire.js`), offline (`service-worker.ts`). Disability Firesides stay closed (`accessibilityReady: false`) until workstream 2 is done and the TalkBack plan has run.
**PEOPLE:** the final names (recommended: ask Blind SA, DeafSA, the QuadPara Association); a moderator from each community; the lawyer (`docs/quality/signoff/lawyer-firesides-and-access.md`); the clinician for the house rules (`clinician-session-b.md`).
GUARD: `tests/tier1/firesides.test.ts`, `tests/e2e/firesides.spec.ts`, the trigger in migration 0031

## L409 · "What works with no signal": a plain page of proven claims, precached (post-demo workstream 5 item 5) — 10 Nov 2026 (session B)

MODE: A (wording that names help and promises what works offline: `static/works-offline.html`; `tests/e2e/offline*`)
AGENTS: 2 (shared with L407's review)
SESSION: 2026-11-10 session B
REVIEW-FOUND: 3, fixed: "each one was checked by an automated test" pointed at nothing on the page (now: the tests are named in the build record; the claims come from the DEMO_SCRIPT claims table and L401's offline test); WebKit returned green with no assertions (now a named skip: NOT PROVEN on WebKit); "no scripts" did not prove it works without JavaScript (now a JavaScript-off context). Nothing linked to the page (now from `/access`).
**BUILT:** `static/works-offline.html`: no JavaScript, help link first; lists only what tests proved (the help card; the app opens; "I'm not safe" kept and sent later only if the app had loaded with signal; a check-in kept and sent; his reading and seeing settings still apply) and says what needs signal, and that nothing has been checked on an iPhone or a real phone in airplane mode. Precached by the existing service worker as a static file (no change to `service-worker.ts`).
**CHECKS RUN:** under the lock: `offline-what-works.spec.ts` 2/2 (opens from the cache with the network cut, help link first, no scripts; reads the same with JavaScript off).
GUARD: `tests/e2e/offline-what-works.spec.ts`

## L410 · Never cut off: ellipsis text wraps, A26 rows wrap; the known-defect list is empty — 10 Nov 2026 (session B)

MODE: A (`config/a11y-known.v0.json`, `tests/unit/**`; the converter seam is B)
AGENTS: 2 (Agent tool; one review read L410 and L411 together; separate commits)
SESSION: 2026-11-10 session B
REVIEW-FOUND: 0 defects in the seam (each site is a flex child with `min-width:0`, so wrapping works; the seam fails on drift). Noted, Low: the DM and moderator filter pill rows still don't wrap at very large text (not flagged by the text-spacing test); a long unbroken word may break mid-word (intended).
**OPERATOR (7 Nov, "Details that leave no doubt"):** never-cut-off items. **(9 Nov, post-demo prompt):** "Fix each one and remove its entry. Never add an entry to make a test pass."
**PROBE (RED):** with every allowance removed, under the lock: search 5, dms 2, notifs 1 clipped elements; `expert` no longer clipped (L402's growing boxes fixed it, so its entry was stale) (`scripts/dev/sb410-probe.log`).
**BUILT:** converter NEVER-CUT-OFF SEAM: the design's 4 `nowrap + ellipsis` cuts now wrap (`overflow-wrap:anywhere`), A26's header and filter rows may wrap. `config/a11y-known.v0.json` → `known: []`.
**CHECKS RUN:** unit `text-size-seam.test.ts` 9/9; under the lock (`scripts/dev/sb411-e2e.log`): text-spacing with no allowances, never-cut-off, a11y (axe, every target), help-first, scan steps, onboarding, notifications: green (77/77 with L411's specs).
GUARD: `tests/e2e/text-spacing.spec.ts` (now with no allowances), `tests/unit/text-size-seam.test.ts`

## L411 · The way in: "Make it easier to read or hear" chip on the first screen, "Accessibility and read-aloud" row in Settings — 10 Nov 2026 (session B)

MODE: B (converter seam; the links name no help) + tests
AGENTS: 2 (shared with L410)
SESSION: 2026-11-10 session B
REVIEW-FOUND: 3 test weaknesses, fixed: the heading check accepted either title (now exactly "Accessibility and read-aloud" and the URL); the order check took the first `goHelp` anywhere (now the landing screen's, and `.help-first` is asserted first of all). Recorded: the chip and the row are English only (the other four languages show English here; no translation is written by the build); a cold open of `/access` with no signal gives the help card (the in-app move works offline, as the route's code is precached).
**BUILT:** converter ACCESS LINK SEAM: on A0 the chip sits after the help button and the languages (never between a man and the numbers), 44 px; in S1 an "Accessibility and read-aloud" row by Language, 48 px. Both plain links to `/access`, no `MockupApp.svelte` change.
**CHECKS RUN:** under the lock: `access-settings.spec.ts` 15/15 after the test fixes (`scripts/dev/sb411-e2e2.log`); help-first, scan steps, a11y green (`sb411-e2e.log`). **Also in this commit:** L410's converter seam and the regenerated `Phone.svelte` (the two seams share those files; L410's commit holds its config and tests).
GUARD: `tests/e2e/access-settings.spec.ts` ("L411: the way in from the app")

## L412 · Ledger correction found by the final regression: L166's GUARD named `regress.sh` without its folder — 10 Nov 2026 (session B)

MODE: C (`BUILD_LEDGER.md`)
AGENTS: 0
SESSION: 2026-11-10 session B
REVIEW-FOUND: n/a
**FIXES:** L166 (A): its GUARD line backticked `regress.sh`, which the ratchet resolves from the repo root and could not find; now `scripts/dev/regress.sh`. Inherited from `build/ui-refresh` and `build/v2-next` (session A's own regression will hit the same; told in the shared notes).
**FINAL REGRESSION, first run (`sbfinal`, 05:07–05:35):** audits 23/24 (ratchet: this line), Tier-1 + unit 677/677, Chromium 290/291: `dm.spec.ts` failed on `read ECONNRESET` (the test server dropped a request; not an assertion). Alone, `--repeat-each=3`: 3/3 (`scripts/dev/sbfinal-dm.log`). The full regression is re-run after this commit.
RED: n/a (docs-only). The ratchet now PASS (49 of 49 guards exist).
GUARD: `scripts/audit/ratchet.mjs`

## L413 · Session B final regression: GREEN — 10 Nov 2026 (session B)

MODE: C (record)
AGENTS: 0
SESSION: 2026-11-10 session B
**RUN:** `export DB=mcsa_sb_final_test; sh scripts/dev/regress.sh sbfinal2`, alone under the heavy lock, 05:34, on `c4ff1eb` (L400–L412). Counts read from `scripts/dev/sbfinal2-*.log`: audits **24 of 24 PASS** (incl. the new no-flash); Tier-1 + unit **677/677** (77 files); Chromium **291/291**, none flaky, none skipped (e2e-skips PASS). **REGRESSION GREEN.**
**BEFORE IT:** `sbfinal` (05:07) was NOT GREEN: ratchet (L412's inherited L166 path) and `dm.spec.ts` on `read ECONNRESET` (3/3 alone); both explained in L412.
**LIMITS:** Chromium only (Firefox and WebKit not run in this regression); nothing on a real phone; not with TalkBack; no load test.
RED: n/a (record).
GUARD: n/a (record)
## L301 · The expert's queue: every open ticket counted and reachable, page by page, Tier 1 first — 10 Nov 2026

MODE: A (the expert's crisis queue: `src/routes/expert/+page.server.ts`, `+page.svelte`)
AGENTS: 2 (the operator's class A rule: safety and correctness with the three review skills, 120,056 tokens; tests, 124,013 tokens). The builder checked each finding against the code.
SESSION: 884e6a1e (session A, workstream 1; L300 is the WS6 session's copy of the operator answers, `3906e55`)
REVIEW-FOUND: 2 majors, 4 minors on the code; 1 blocker and 7 others on the test. Acted on: 12. Recorded: 3.
- **Major:** the queue is live, so moving to the next page can skip a ticket claimed off an earlier page. My comment said it never could. Now the comment is honest, the page says "The queue moves as tickets are claimed: check page 1 again", and page 1 is one tap away. Keyset paging would remove the skip entirely: recorded as a later row.
- **Major:** on page 2 or later, the line said "N Tier 1" with none of them on screen. Now "Tier 1 tickets are on page 1: go to page 1" shows there.
- Minors, fixed:
  - the count and the rows now come from one read-only REPEATABLE READ snapshot, so they never disagree;
  - "Next N" counts what is actually left;
  - "tickets 1 to 50" replaces the dash; "Page X of Y" added.
- **Test blocker:** CI's database is named `mcsa`, so the cleanup guard ("name contains test") would refuse there, leave 55 tickets open and break `expert-refresh`. The guard now also accepts exactly `mcsa` when `GITHUB_ACTIONS=true` (the service container is fresh for each run). Locally, `env.sh` still refuses any name without "test". Nothing else is accepted.
- Test, others fixed:
  - the Tier 1 count is now asserted (+55, from `sourceDefaults.help_not_safe`);
  - the order: no row ahead of a higher priority, and the raised tickets oldest first;
  - "Previous" is clicked; `?page=999` must equal the last page;
  - the "Showing" line is checked;
  - the file runs serial;
  - the cleanup covers the raise loop and fails loudly without a database address.
- Recorded, not done:
  - a test for equal `created_at` ties;
  - unassessed (NULL tier) tickets are not counted on the line (a clinician item);
  - the assertive status line is not re-announced on paging (as before).
**FOUND:** light gate L141–148 blocker (`+page.server.ts:22-28`, LIMIT 50, no paging). The operator chose to fix it after the demo.
RED: on the unfixed build, the line said "50" with 55 open (`scripts/dev/a300-red-e2e.log`). "Out of range" passed both ways; the clamp is now proven inside test 1 instead.
**TESTS:** `tests/e2e/expert-queue-paging.spec.ts` 2/2. Targeted with expert-refresh, claim-repeat, expert-onboarding and sw-proxy-errors: 24 of 24 (`scripts/dev/a301-green3-e2e.log`). An earlier run had `a11y.spec.ts` green on every screen.
**REGRESSION:** none yet. The operator, 10 Nov: one thorough full regression after all the post-demo building.
GUARD: `tests/e2e/expert-queue-paging.spec.ts`

## L302 · The same session-check race at the post, a lesson step and the avatar: each waits, and he is told if it cannot be sent — 10 Nov 2026

MODE: A (`wire.js`, `MockupApp.svelte`, by operator decision)
AGENTS: 2 (the operator's class A rule: safety and correctness, 130,719 tokens; tests, 118,610 tokens). The builder checked each finding against the code.
SESSION: 884e6a1e (session A, workstream 1)
REVIEW-FOUND: no blocker. 11 acted on, 2 recorded.
- Code, fixed:
  - the avatar path now tells him when it cannot send;
  - the "Not sent" panel shows at most once per page, so it never covers every lesson tap;
  - a sign-up that already succeeded on this page is never undone by a late start-up answer (it used to set `signedIn` back to false and lose his handle);
  - `savePost`'s type now has `rally`.
- Tests, fixed:
  - the room pick no longer swallows a failure, and the composer must close (the signed-out test could pass with nothing done);
  - room, words, rally and status 200 are asserted, exactly once;
  - the lesson step must be `done: 1`;
  - the lesson's failed-check and signed-out cases;
  - an avatar test through `/?screen=avatar`.
- Recorded:
  - after a failed check, `/api/me` is not asked again on this page until he reopens the app, and the composer has cleared his words. He is told "Not sent", but "try again when you have signal" needs a reopen. Fix later: re-run the check on `online`, and keep the text.
  - `/api/posts` has no repeat key (not new).
**FOUND:** continuation prompt and post-demo prompt, workstream 1 item 3: `wire.js` lesson progress (~254), the post (~501), the avatar (~519). The room message and membership buttons ask him to sign in instead of dropping anything, and his text stays: left as they are.
RED:
- On the unfixed build, 3 of 4 failed: the post and the lesson step were never sent, and there was no notice (`scripts/dev/a302-red-e2e.log`). The signed-out case passed both ways, as it should.
- The avatar test: killed by putting back the old line (`scripts/dev/a302-mut-e2e.log`).
**TESTS:** `tests/e2e/session-race-more.spec.ts` 6/6. Targeted with rally, notifications-learn, onboarding, the check-in and consent races, privacy-checkin and demo-rehearsal: 34 of 34 (`scripts/dev/a302-green2-e2e.log`).
**REGRESSION:** none yet: one thorough full regression after all the post-demo building (operator, 10 Nov).
GUARD: `tests/e2e/session-race-more.spec.ts`

## L303 · DEFECT (privacy): a check-in's stored size gave its mood away; every mood is now stored at one size — 10 Nov 2026

MODE: A (clinical field encryption: `src/lib/server/mood-cipher.ts`, `checkin.ts`, `rights.ts`)
AGENTS: 2 (the operator's class A rule: crypto and correctness with the three review skills, 124,827 tokens; tests, 107,910 tokens). The builder checked each finding against the code.
SESSION: 884e6a1e (session A, workstream 1)
REVIEW-FOUND: no blocker. 3 acted on, 6 recorded.
- Acted on:
  - no test pinned the real insert path: `rights-checkin.test.ts` now stores "okay" and "strong" through `storeCheckin` and asserts both are stored at the same size. That size is not hard-coded, so the test also guards a later move to MCS2. The same test checks the export returns the bare word. Putting `encryptField(moodId)` back in `checkin.ts` turns it red (seen).
  - the padding-loss risk is guarded by that same test.
  - the old-row reader is checked.
- Recorded:
  1. **Rows stored before this change still leak by size.** No backfill was done. Today only synthetic demo and test databases hold such rows, and they are reset. Re-seal them (`openMood` then `sealMood`) with the WP-5 re-seal, before the legacy format is switched off.
  2. MCS2 (L160) must call `sealMood`/`openMood` for `clinical.checkin.mood`, never a bare `seal`. The DB test above fails if it does not.
  3. **Other side channels for "heavy" (not this fix):** a check-in on an escalating face also writes a `crisis_tickets` row (source `checkin`, its tier), and the audit log pairs `checkin.recorded` with `ticket.created` in time. Whoever can read those knows it was an escalating mood. That is by design (the human queue must see it), but it is a privacy fact for the DPIA and the lawyer.
  4. `tools/mutation-check.mjs` mutation C4's search text no longer matches `checkin.ts`, so it never applies (old).
  5. `MOOD_IDS` is copied in the test, not imported.
  6. There is no test for a value of exactly 16 bytes.
**FOUND:** by the 10 Nov demo review (L166). `encryptField` output is 28 bytes plus the word, so 31, 32, 33 or 34 bytes pointed to low, okay or good, heavy, or strong.
**FIXED:** `sealMood` pads the mood with NUL bytes to 16 bytes before `encryptField`, and refuses anything longer. `openMood` strips trailing NULs, so old unpadded rows read back unchanged. Used by the only writer (`checkin.ts`) and the only decrypting reader (`rights.ts`, the s23 export). The field format itself is unchanged.
RED: `mood-padding.test.ts` with the helper as plain `encryptField`: 2 of 6 failed, sizes differ and an oversized mood was not refused (`scripts/dev/a303-red.log`).
**TESTS:** `tests/tier1/mood-padding.test.ts` 6/6. `rights-checkin.test.ts` (with the new L303 test), `identity-consent.test.ts` and `dg1-idempotency.test.ts`: 19/19 before the new test; the new test 1/1.
**REGRESSION:** none yet: one thorough full regression after all the post-demo building (operator, 10 Nov).
GUARD: `tests/tier1/mood-padding.test.ts`; the L303 test in `tests/tier1/rights-checkin.test.ts`

## L304 · The help card says what each organisation does, with no hours or cost; the in-app help screen drops "Free. 24 hours." — 10 Nov 2026

MODE: A (the crisis help card and the in-app help screen: `docs/extracted/overrides/crisis-lines.override.json`, `tools/gen-crisis-card.mjs`, `tools/convert-mockup.mjs`, `config/copy-overrides.v0.json`, `config/crisis-card.pin.json`, the generated card, module and `Phone.svelte`)
AGENTS: 2 (the operator's class A rule: card safety with the three review skills, 128,205 tokens; tests, 128,063 tokens). The builder checked each finding against the code.
SESSION: 884e6a1e (session A, workstream 1)
REVIEW-FOUND: no blocker. 1 major and 10 others acted on, 4 recorded.
- **Major, fixed:** the in-app help screen (A8) still said "Free. 24 hours." under its heading, above every number. It is now a copy seam in the generator, overridden to empty, so the line is dropped (`config/copy-overrides.v0.json` `helpSubline`), and `honest-copy.spec.ts` guards it.
- Generator hardening:
  - override words may carry no markup and no number; this is now proven by the `crisis-override` audit for every overridden row, GBV included. That audit caught my own first guard, whose regex had lost its backslashes.
  - two overrides for one row and field now fail;
  - the stale comments are fixed.
- Tests:
  - A8's words are checked through the same `mergeCrisisLines` that `wire.js` uses (it was reading the wrong export). Stripping a `what` from `labelOverrides` turns it red (seen).
  - the hours and cost check is widened and applied to every `what` override;
  - one pending, dated entry per row;
  - each card row's number is checked against the module.
- **Recorded, for the clinician and the operator** (the operator approved these words as drafted; not changed without them):
  - GBV "Social workers answer" is stronger than its source ("employs social workers");
  - LifeLine "Talk to a trained professional" can read as a promise of who answers;
  - "NGO" is jargon.
  All three are in `docs/quality/signoff/clinician-crisis-path.md`.
- Also recorded: a demo Saved item still says "talk, 24 hours, free" (design demo data in `logic.js`, behind the DEMO DATA label).
**OPERATOR:** 9–10 Nov, "Approve, no hours". The two drafts that said "any time" (SADAG Suicide Crisis Line, LifeLine) lost those words under that rule. The card's old "Talk. 24 hours. Free." (an unconfirmed claim from the mock-up) is gone. The Cipla line's 18 Sep `what` override (verifiedBy operator) was replaced by the approved line, marked pending; its "no hours" reason carries over.
RED: `tests/unit/crisis-card-what.test.ts` on the old card: 7 of 9 failed (`scripts/dev/a304-red.log`).
**CHANGED:** five `what` lines, through the override file only. Each carries its source URL, the date read (9 Nov) and `verifiedBy: "pending"`. The generator now applies overrides to the GBV row too (its words used to be written into the tool). The card diff is only those five spans; no number or link changed. 5,954 bytes, zero JS. The pin was updated with this reason; the static copy is identical. Other languages: the card's lines are English only (only the heading is translated), so none falls out of step.
**TESTS:**
- `crisis-card-what.test.ts` 10/10. With the pin, crisis-merge and the others: unit 17/17, 24/24.
- Browser: honest-copy, crisis-label, crisis-path, gbv, axe on every screen, help-first: 118 of 118 (`scripts/dev/a304-green2-e2e.log`).
- The `crisis-override` audit: OK.
**REGRESSION:** none yet: one thorough full regression after all the post-demo building (operator, 10 Nov).
GUARD: `tests/unit/crisis-card-what.test.ts`; the `help` row in `tests/e2e/honest-copy.spec.ts`; `scripts/audit/crisis-override.mjs`

## L305 · "I'm not safe right now" under the numbers on HELP — 10 Nov 2026

MODE: A (crisis path: `tools/convert-mockup.mjs` seam, `wire.js`, the generated `Phone.svelte`)
AGENTS: 2 (the operator's class A rule: crisis safety, 113,867 tokens; tests, 108,298 tokens). The builder checked each finding against the code.
SESSION: 884e6a1e (session A, workstream 1)
REVIEW-FOUND: no blocker. 5 acted on, 2 recorded.
- Fixed:
  - after "not sent" (retries spent) the button stayed hidden for the rest of the visit, so he could not ask again from HELP, while A7 still could. It now hides only while a request is sending or kept on the phone.
  - tapping it on HELP pushed a second "help" into the history, so Back took two taps. It no longer navigates when he is already on help.
  - tests now prove: the button hides while sending (one tap, one request) and while the in-the-moment question is asked; one Back leaves help.
- Recorded:
  - a definite refusal, other than consent, clears the line silently (the same on A7);
  - the label is English only, as A7's is.
**OPERATOR:** 10 Nov, "I'm not safe" under HELP on Home (recorded by session 2, `a5b47b0`).
RED: on the old build, 3 of 3 failed: the button did not exist (`scripts/dev/a305-red-e2e.log`). My own test then clicked a hidden copy of the HELP control (two runs lost, 2 minutes per test); it now uses Home's own HELP tab, as `crisis-path.spec.ts` does.
**DONE:** under the numbers, which stay first and unchanged, a signed-in man gets A7's own button, in A7's words and style (read from A7 by the generator, not retyped). It does exactly what A7's does: the same ticket and the same consent rules, with "Sent to the on-call team" only after the server confirms. Signed out, it is not shown (it could tell nobody).
**TESTS:** `tests/e2e/help-not-safe.spec.ts` 4/4 (`scripts/dev/a305-green3-e2e.log`). On the same build: crisis-ask-now, crisis-ticket and crisis-retry, 15 of 15. The earlier run (axe on every screen, help-first, heavy-tap-help, kept-help-proxy) passed 78.
**REGRESSION:** none yet: one thorough full regression after all the post-demo building (operator, 10 Nov).
GUARD: `tests/e2e/help-not-safe.spec.ts`

## L306 · DEFECT (crisis path): an expert could never read a man's words from the page; now he reads them from his claimed tickets — 10 Nov 2026

MODE: A (the expert's view of clinical content: `src/routes/expert/+page.svelte`, `+page.server.ts`)
AGENTS: 2 (the operator's class A rule: safety, 102,973 tokens; tests, 99,976 tokens). The builder checked each finding against the code.
SESSION: 884e6a1e (session A, workstream 1)
REVIEW-FOUND: no blocker. 5 acted on, 3 recorded.
- **High, tests:** nothing proved a VERIFIED expert is refused another ticket's words (the only refusal test used a pending expert, stopped earlier). Now asserted: not his ticket → 403, with no words in the answer.
- Also asserted: an empty reason → 400; a malformed ticket id → 400 (it was a 500; the action now checks the id first); exactly one `clinical.decrypt` audit entry per reading, with no words in it.
- **Code:** the expert page is now `cache-control: no-store`, so Back on a shared device cannot bring a man's words back from the browser's cache.
- Recorded:
  - the words box does not say which ticket it belongs to when he holds several;
  - the reason's 200-character limit is enforced only in the browser;
  - if a "close" path is added later and keeps `claimed_by`, the claimer could still read the words: the view action does not check the status.
**FOUND:** by the WS6 session (10 Nov), reported to session A. The View form sat only on UNCLAIMED tickets, where the view action always refuses ("claim the ticket first"), and his claimed tickets had no View form. So no expert could read a help request's words from the page; WS6's own test had to post the action directly.
RED: on the old build, `expert-view-claimed.spec.ts` failed: the unclaimed row still offered View (`scripts/dev/a306-red-e2e.log`).
**FIXED:** the form (reason, then "Read his words", an action-named button per the 7 Nov rules) is now on HIS claimed tickets and gone from unclaimed ones. The server rule is unchanged: only the expert who holds the claim, with a logged reason. A lapsed claim clears `claimed_by` (`triage.ts`), so he is refused once it lapses.
**TESTS:** `tests/e2e/expert-view-claimed.spec.ts` 2/2. With staff-authz and claim-repeat: 4 of 4 (`scripts/dev/a306-green2-e2e.log`). Before the review additions, with the paging, onboarding and refresh specs: 7 of 7.
**MERGE NOTE:** WS6 (`build/post-demo-security`, L350/L352) adds `recordStaffRead` in this load and `beforeDecrypt` in this view action: expect a small conflict there.
**REGRESSION:** none yet: one thorough full regression after all the post-demo building (operator, 10 Nov).
GUARD: `tests/e2e/expert-view-claimed.spec.ts`

## L307 · The post-demo full regression (operator: "one thorough regression after building everything"), and the two audit faults it found — 10 Nov 2026

MODE: C (records, an audit's test value, the type baseline; no app code)
AGENTS: 0
SESSION: 884e6a1e (session A, workstream 1)
**REGRESSION `a7`, alone, over L301–L306 at `3324b9b`: NOT GREEN as run.**
- Audits: 21 of 23. Both failures were mine, and both are fixed here:
  - `ratchet`: L166's GUARD line named `regress.sh` in code quotes, which the audit reads as a missing file. It now names the full path.
  - `no-typed-numbers`: L304's refusal test in `crisis-override.mjs` used a phone-shaped fake number. It now uses a five-digit run, which the generator must still refuse (the audit fails if it is accepted).
  - Re-run of all audits (`scripts/dev/a7b-audits.log`): **23 of 23 PASS**.
- Tier-1 + unit: 503/503.
- Chromium: 266 of 268, 2 failed, both `interaction-latency.spec.ts` ("I'm not safe" tap to numbers, and help from Home, at 4× CPU slowdown, budget 200 ms).
- Re-runs alone (the standing rule; the budget is unchanged): help from Home passed. **"I'm not safe" failed at 528 ms, then 256 ms, then passed** (`scripts/dev/a7-latency*.log`).
**OPEN, the first job for the next session:** is "I'm not safe" really slower since L302 or L305, or is this the known load sensitivity? r8 (9 Nov, `db902a9`) passed it. Method: run the same test alternately on `d873a13` and on the current head, at least five times each, and compare the medians. If the head is slower, bisect L302 (the session waits) and L305 (the HELP button render and `crisisNotSafe`). Never loosen the budget.
**Also:** `type-ratchet` was lower than the baseline (svelte-check errors in src 224 → 220) and is locked in with `--write` (`config/type-baseline.json`).
GUARD: `scripts/audit/ratchet.mjs` and `scripts/audit/no-typed-numbers.mjs` (both caught these faults); `tests/e2e/interaction-latency.spec.ts` (the open item)

## L414 · The settings and the calm tools open with no signal (service worker keeps a few data-free pages) — 10 Nov 2026 (session B)

MODE: A (`src/service-worker.ts`; `tests/e2e/offline*`, `tests/unit/**`)
AGENTS: 2 (Agent tool: one safety reader, one tests reader; shared with L415, separate commits)
SESSION: 2026-11-10 session B (after merging `build/v2-next` 422769a into this branch, `dedf373`)
REVIEW-FOUND: 7, fixed: a kept `/firesides` page would tell the next person on a shared phone that he opened the private Firesides, even empty (now never kept; a test proves it gives the help card offline); the precache ran one page at a time (now in parallel, after the card, failures kept for the next open); `?query` variants of a kept page would each be stored (now one entry per path); tests: `/access` offline could pass from the app shell's router (now the exact cache entry is proven before going offline, and no visit to it happens first), `/tools` precache could come from the `/tools/box` visit (separated), the worker's use of both lists was unchecked, near-miss addresses (`/tools/`, `/tools/Box`, `/firesides/`) unchecked.
**BUILT:** `PRECACHED_PAGES` (`/access`, `/tools`) added at install, best effort, after the help card is safe; `KEPT_PAGE` (`/access`, `/tools`, `/tools/<id>`) kept on a good answer, like the app page. Never staff, sign-in, recovery, MFA, verify, API, `/directory` or `/firesides`. `/help` untouched.
**CHECKS RUN:** RED seen (`scripts/dev/sb414-red.log`: `/access` with no signal did not open; the staff-page check passed). After: unit `sw-kept-pages.test.ts` 6/6, `sw-fallback` green; under the lock, `offline-pages.spec.ts` 4/4, offline-cold-open, sw-proxy-errors: green (`scripts/dev/sb416-e2e.log`).
**NOTE:** my first RED run held the lock 07:14–08:33 because its build took 77 minutes beside a type check I ran at the same time; session B no longer runs anything else while its build holds the lock.
GUARD: `tests/e2e/offline-pages.spec.ts`, `tests/unit/sw-kept-pages.test.ts`, `tests/unit/recovered-batch-2.test.ts`

## L415 · Firesides: members talk inside (posting and reading wired in posts.ts), never on the home feed — 10 Nov 2026 (session B)

MODE: A (`src/lib/server/posts.ts`, crisis list; `src/lib/server/firesides.ts`; `src/lib/server/feed.ts` (B); `src/routes/api/rooms/join/+server.ts` (B); `src/routes/firesides/**`; tests)
AGENTS: 2 (shared with L414)
SESSION: 2026-11-10 session B
REVIEW-FOUND: 9, fixed: a member's own Fireside post appeared on his home feed with the Fireside's name (now never on the home feed: a shared screen); `/api/rooms/join` answered ok while joining nothing (now 404); the app's room list (`/api/me`) included private Fireside ids (now excluded; his Firesides are only on `/firesides`); four room upserts on every Fireside post (now once per process); the audit used `fireside.joined/left`, which told an audit reader he was in *a* private Fireside (now the same `room.joined/left` as every room); tests: the report check took the first Report button, which was another test's post (now the exact post), duplicate text across reruns (now unique), contexts leaked on failure (try/finally), a non-member read passed on an error body (now 200 with no posts), a reply notification and a non-member reaction were untested (added). RECORDED: a report on a Fireside post reaches every moderator's queue, not only the one who holds that Fireside (Δ077 question for the operator).
**BUILT:** `roomConfig` knows the four Firesides (sensitive); `joinRoom`/`leaveRoom` refuse them (consent path only); `createPost` lets only members post and never auto-joins; `feedFor` and `myRooms` leave private rooms out. `/firesides`: "Open the conversation" for members: the posts (as text), "Write to the Fireside", Send ("Sent to the Fireside." only when the server says so; "Not sent … your words are still in the box"), and "Report this post" as a button on every other man's post.
**CHECKS RUN:** Tier-1 `firesides.test.ts` 20/20 and neighbours (reactions-membership, recovery-feed, gbv, notification-privacy, rally, reports, dm): 63/63 incl. units (`mcsa_sb_fs_test`). Under the lock: `firesides.spec.ts` 4/4 (`scripts/dev/sb416-e2e3.log`; the first run failed 2: an obsolete home-feed control and the wrong Report button, both test faults, fixed), reactions-membership, a11y green.
**FIXES:** L407 (A): a member saw his own Fireside post on the home feed, named.
GUARD: `tests/tier1/firesides.test.ts`, `tests/e2e/firesides.spec.ts`
## L308 · The open latency question from L307: tonight's code did not make "I'm not safe" slower; the tap is over budget on every build on this machine today — 10 Nov 2026

MODE: C (measurement only; no app code, the budget unchanged)
AGENTS: 0
SESSION: session A (second, continuing workstream 1)
**QUESTION (L307):** did L302 (`whenSessionKnown` waits) or L305 (HELP's button, `crisisNotSafe`'s screen check) make "I'm not safe, tap to numbers" slower? At WS6's request (via session 1), WS6's branch was added as a third build.
**METHOD:** three production builds, each in its own temporary worktree: `d873a13` (last night, passed r8), `422769a` (head, L301–L307), `dd41f22` (`build/post-demo-security`). Both tests of `tests/e2e/interaction-latency.spec.ts`, Chromium, 4× CPU, the same database settings (`DB=mcsa_r1_test`, `scripts/dev/env.sh`, reset before every run), interleaved old → head → WS6, six rounds, one sitting, the heavy lock held and nothing else running.
- A first attempt was thrown away: stopping it killed only its `tail`, so two loops ran at once and fought over the port and the CPU (`scripts/dev/a308-ab-INVALID-overlap.log`, not used).
- A failed test restarts the Playwright worker, which empties the spec's `rows`, so its JSON keeps only the last worker's row. Each value is taken from the JSON when the test passed and from the log's "Received" when it failed (`scripts/dev/a308-ab-table.log`, from `a308-ab.log` and the 18 `a308-ab-<build>-<round>.log`).
**RESULT ("I'm not safe", ms; budget 200):**
- `d873a13`: 496, 280, 128, 264, 208, 264 → median **264**, over budget 5 of 6.
- `422769a`: 232, 192, 104, 208, 384, 312 → median **220**, over budget 4 of 6.
- `dd41f22`: 176, 200, 128, 304, 232, 992 → median **216**, over budget 3 of 6.
- Home → help: medians 140, 116, 164; over budget 0, 1 and 1 of 6.
**VERDICT:** the head is not slower than last night's build (its median is lower), so neither L302 nor L305 is the cause, and there is nothing to bisect. The tap is over budget on all three builds on this machine today, last night's included: r8's pass was a good moment, not proof. The spread within one build (104–384 ms) is wider than the gap between builds. The budget is not loosened.
**OPEN:** "I'm not safe" at 4× CPU is about 1.3× the 200 ms budget at the median, on every build. Two next steps, neither done: (1) a profile of the tap (what renders between A7 and the numbers) to find real work to remove; (2) a run on a real entry-level Android phone, which this lab figure only stands in for (CLAUDE.md §7: real-device feel is a human task). Also: the spec's `rows` should be written per test, not in `afterAll`, so a failing run still reports every value.
**CLEANUP:** the three temporary worktrees are removed (their `node_modules` junctions unlinked first; the shared `node_modules` checked intact).
GUARD: `tests/e2e/interaction-latency.spec.ts` (unchanged, still red on this machine for "I'm not safe": an open item, not a pass)

## L309 · The offline session hint: with no signal at start-up, a man signed in on this phone is still known, and his "I'm not safe" is kept and sent when signal returns — 10 Nov 2026

MODE: A (crisis path: `src/lib/offline-queue.js`, `src/lib/MockupApp.svelte`, `src/lib/mockup-runtime/wire.js`)
AGENTS: 2 (the operator's class A rule: crisis safety, with ponytail-review, differential-review and sharp-edges, 140,281 tokens; tests, 153,647 tokens). The builder checked each finding against the code.
SESSION: session A (second, continuing workstream 1)
**OPERATOR:** 10 Nov, "Yes, build it (Recommended)" (`operator/OPERATOR_ANSWERS_2026-11-08.md`): "a signed-in man who opens the app with no signal and taps 'I'm not safe' has the request kept and sent later. Numbers still first; the hint holds no identity and is wiped at log-out; the server still checks session and consent."
**BEFORE:** with no signal, `/api/me` failed, the app counted him as signed out, and "I'm not safe" kept nothing: only the numbers showed.
**BUILT:**
- The hint is an HMAC-SHA-256 tag of his case-folded handle, under a non-extractable key, in the queue's own IndexedDB (`keys` store). It holds no secret and no handle: the session stays in the httpOnly cookie. It is written when the session check says he is signed in (and after sign-up), deleted when the check really says nobody is, and goes with the queue at log-out, deletion and wipe. Reading or clearing it never creates the database.
- No signal at start-up and a hint: the numbers show first as always; then, because his Crisis-features switch is unknown offline, he is asked the in-the-moment question (L133). A Yes keeps the request, encrypted, under the tag (only the help request may be kept this way); HELP's own "I'm not safe" shows too.
- When signal returns (the browser's `online` event, no polling) the session is checked again. Signed in: the queue flushes, and a request kept under the tag is sent as his (`queuedBy`) only if the tag of the signed-in man's handle matches; anyone else's sign-in deletes it (L94). The server's checks are unchanged (session cookie, `queuedBy`, consent).
- Signed out by then: the retries stop, the kept copy is removed, and he is told "Not sent: you're signed out on this phone. Please use a number above now." (`ticketSignedOut`, new, ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧, added to `docs/quality/signoff/clinician-crisis-path.md` §3.2).
- A sign-up on this page now records his handle at once, so a request can be kept as his straight away.
- Device-storage policy: a row for the hint (`docs/gate0/05-device-storage-policy.md`).
REVIEW-FOUND: no blocker. 11 acted on, 3 recorded.
- Code, fixed: (1, high) after a hinted request, a "signed out" answer left "Saved… it goes when there's signal" on screen while it could never go: now stopped, removed, and said plainly; (2) HELP could show neither the question nor the button if signal returned mid-question with his switch on: the button now hides only while the question is shown; (3) two first-time key writes could race, and the loser's tag or ciphertext was then deleted as garbage: the first key stored wins (`add`, then read back), for the queue key too; (4) a hint still being written is awaited before a log-out wipe; (5) a fault inside the signed-in setup no longer counts as a failed check; `openExisting` never touches a database the browser does not list.
- Tests, fixed: the first test passed through the in-app retry, not the hint: a cold-reopen test now proves the kept copy itself is sent as his (`queuedBy`), after a sign-in typed in capitals; the asks are asserted before every Yes, so the old code fails for the right reason; the "server decides" test checks the kept copy and the new line; the L94 test runs on a fresh page with no route that could hide a landing; log-out asserts the database is gone; `keptCount` no longer creates the database; absence checks wait past the 1.5 s hint bound; the numbers are asserted within a second of the tap; new cases: the No answer, HELP while hinted, an error body from `/api/me`.
- Recorded: Firefox may log an IndexedDB AbortError from `openExisting`'s aborted upgrade; if the browser already counts itself online (a server outage, a captive portal), no `online` event comes and the kept copy waits for the next open (the in-app attempts still go); the spec cannot run on WebKit, where Playwright sees no request of a worker-controlled page (`playwright.config.ts` `WORKER_REQUESTS_SEEN`, never a skip), and Firefox's return of signal is a synthetic `online` event (its offline mode fires none).
**DEFECT FOUND BY THE TEST (after the review):** the first GREEN run still failed 7 of 9: `rememberSignedIn` opened its IndexedDB transaction before awaiting the tag (the call's arguments are evaluated after its target), so the transaction had closed and the write failed silently. The tag is now computed first (a probe showed the keys present and no hint: `scripts/dev/a309-probe.log`).
RED: on the unchanged head (`422769a`, its own temporary worktree, removed), 7 of 9 failed, each because nobody was known offline ("ask-now" never shown); the 2 guards for unchanged behaviour passed (`scripts/dev/a309-red-e2e.log`).
**TESTS:** `tests/e2e/offline-session-hint.spec.ts` 9/9 (`scripts/dev/a309-green2-e2e.log`). With the 12 specs on the same paths (crisis-retry, kept-help-proxy, help-not-safe, crisis-ask-now, crisis-ticket, offline-queue, offline-cold-open, crisis-path, session-race-more, consent- and checkin-session-race, privacy-checkin): 120 of 120 on the fixed build (`scripts/dev/a309-green3-e2e.log`). Before the transaction fix the same 12 passed 113 of 113 (`a309-green-e2e.log`), when no hint was ever stored.
**NOT TESTED:** Firefox and the two WebKit projects (the regression runs Chromium only); a real phone.
**REGRESSION:** one thorough full regression after both jobs (operator, 10 Nov), below in the status file and the next entry.
GUARD: `tests/e2e/offline-session-hint.spec.ts`

## L310 · The one full regression over L308–L309 (operator: "one thorough regression after building everything"), and the two type errors it found — 10 Nov 2026

MODE: C (JSDoc types only; no behaviour change)
AGENTS: 0
SESSION: session A (second, continuing workstream 1)
**REGRESSION `a8`, alone, at `07e6e69`: NOT GREEN as run** (`scripts/dev/a8-summary.log`).
- Audits: 22 of 23. `type-ratchet`: svelte-check errors in src 220 → 222, both mine (L309): `onMe`'s `me` lost the type `.then()` had given it, and `rememberSignedIn(handle)` had no JSDoc. Both typed here; src back to 220 (the baseline, not lowered).
- Tier-1 + unit: 503/503.
- Chromium: **277 of 277**, both `interaction-latency` tests included, and `e2e-skips` PASS (none flaky, none skipped).
**After the fix:** a fresh build, then all audits: **23 of 23 PASS** (`scripts/dev/a8b-audits.log`); `offline-session-hint.spec.ts` 9/9 on that build (`a8b-hint-e2e.log`). The e2e and unit counts above stand: the fix adds two type annotations and changes nothing that runs.
**On latency:** "I'm not safe" passed inside this run, as it did at r8; L308's A/B showed it is over budget at the median on this machine on every build. One pass is not a fix: L308's open item stands.
GUARD: `scripts/audit/type-ratchet.mjs` (caught both)

## L416 · Consent and room switches announced as switches; A2 tick boxes as checkboxes (WCAG 4.1.2) — 10 Nov 2026 (session B)

MODE: A (consent controls; converter seam (B) + generated `Phone.svelte`; `tests/e2e/**`)
AGENTS: 2 (Agent tool: one on the seam against `wire.js`/`logic.js`, one on the tests); a second pair re-read the tests with L417
SESSION: 2026-11-10 session B
REVIEW-FOUND: 6, fixed: the test was circular (it compared `aria-checked` with the knob that sets it; now against the design's own starting values and, signed in, against the server's consents, with sign-up values that differ from the defaults so a match proves the page read the server); the drawn glyph letter was part of each switch's name (now hidden); A2's tick boxes had no role (now checkboxes, from their drawn fill); `getByRole('switch')` unscoped (now by data-action). RECORDED, Low: the state is optimistic, like the picture: a queued or failed consent save leaves the switch flipped and says so only in the "kept on this phone" line (session 1's area); A18's room switches are local only (W6 not built).
**BUILT:** converter SWITCH-ROLE SEAM: `role="switch"` and `aria-checked` on the A2b and S2 consent switches and the A18 room switches; `role="checkbox"` and `aria-checked` on A2's three tick boxes; the consent glyph `aria-hidden`. Fails on drift (exact counts).
**CHECKS RUN:** RED by HEAD evidence (no `role="switch"` in `Phone.svelte`). Under the lock (`scripts/dev/sb417-e2e.log`): `switch-role.spec.ts` 4/4, `consent-session-race.spec.ts`, onboarding, a11y (axe, every target): 83/83 in the run.
GUARD: `tests/e2e/switch-role.spec.ts`

## L417 · Security review of L415: a Fireside never named in a DM header; a reply must answer a visible post in the same room — 10 Nov 2026 (session B)

MODE: A (`src/lib/server/posts.ts`, crisis list; `src/lib/server/dm.ts` (B); tests)
AGENTS: 2 (Agent tool: one safety reader, one tests reader)
SESSION: 2026-11-10 session B
**FOUND BY:** the automatic security review of the L415 commit: (HIGH) the DM header ("Met in …") named the room two men both posted in, so a private Fireside could be named; (MEDIUM) a reply's parent was not checked, so a non-member could attach a reply to a Fireside post from an open room (and its author would be notified).
REVIEW-FOUND: 0 defects in the fixes; test gaps filled: the open-room preference untested (added), the GBV room's "a room" untested (added), the non-member reply from inside the Fireside's own room id untested (added), "nobody told" unasserted (now exactly one notification: the real reply). Noted: an expert or moderator who is not a member can no longer reply in a sensitive room (the same rule rally already used); `messages()` computes the header twice (minor).
**BUILT:** `mayOpen` prefers a shared open room; a private room reads "a Fireside" (Δ082), a sensitive room "a room"; old threads get the new header (it is recomputed). `createPost`: a reply must answer a top-level, visible, not hidden or deleted post in the same room, or nothing is written and nobody is told.
**CHECKS RUN:** Tier-1 55/55 (`firesides` 23, notification-privacy, notifications-learn, rally, dm, reactions-membership, gbv, recovery-feed; `mcsa_sb_fs_test`). Under the lock: firesides, dm, rally e2e green (83/83 with L416's specs, incl. session A's `offline-session-hint.spec.ts` on this branch's worker).
**FIXES:** L415 (A): the two defects above. Per the operator's policy §9, `src/lib/server/` is already class A for these files.
GUARD: `tests/tier1/firesides.test.ts` ("L417:" tests)

## L418 · Merge interaction: session A's avatar race test clicked the old A3 builder, which the new look hides — 10 Nov 2026 (session B)

MODE: A (`tests/e2e/session-race-more.spec.ts`: a test of class A code; no assertion loosened, removed or skipped)
AGENTS: 0 (a selector adaptation in a test, the assertions unchanged; reviewed by reading the diff against L150 and L302)
SESSION: 2026-11-10 session B
**FOUND BY:** regression `sbfinal3` on `2ca3711`: audits 24/24, Tier-1 + unit 705/705, Chromium 323/324: `session-race-more.spec.ts` "an avatar chosen before the session check answers is saved" timed out clicking `[data-action="o.pick"]`, which is hidden on this lineage (`build/ui-refresh` L150, "Describe your avatar"; session A's L302 test was written on `build/v2-next`, where the builder still shows).
**FIXED:** the test chooses through whichever picker the screen shows (the builder, or describe → "Find my avatar" → "That's me", which saves on leaving exactly as the builder path did). Unchanged: the session check held, one POST `/api/profile/avatar` after it answers, status 200, a recipe.
**CHECKS RUN:** under the lock, `session-race-more.spec.ts` + `avatar-describe.spec.ts`, each twice: 14/14 (`scripts/dev/sb418-e2e.log`). Session A told (its test).
GUARD: `tests/e2e/session-race-more.spec.ts`

## L419 · Session B regressions after L414–L418, and the timing-test comparison — 10 Nov 2026 (session B)

MODE: C (record)
AGENTS: 0
SESSION: 2026-11-10 session B
**`sbfinal3` (on `2ca3711`, 10:5x):** audits 24/24, Tier-1 + unit 705/705, Chromium 323/324: the avatar race test (fixed in L418). The two interaction-latency tests PASSED in this run.
**`sbfinal4` (on `f0048ea`, 11:16):** audits **24/24**, Tier-1 + unit **705/705**, Chromium **322/324**: the two `interaction-latency.spec.ts` tests (A7 "I'm not safe" → numbers 720 ms, Home → help 728 ms, budget 200 ms at 4× CPU slowdown). **NOT GREEN.** The code differs from `sbfinal3` only by L418's test change.
**COMPARISON (same machine, same hour, under the lock):** this branch alone, the spec ×3: 6/6 failed (232–1,136 ms), and again (216–904 ms, 1 passed). `build/v2-next` `64e421d` (session A's branch, none of session B's changes), in a temporary worktree, ×3: **6/6 failed (296–1,008 ms)**. Free memory was 736–1,080 MB of 7.6 GB, with other sessions and apps open. So the failures follow the machine's state, not session B's code; session A recorded the same test at 528/256/pass-alone (L307) and green in its a8 run. Not tuned, not skipped, not loosened. Temporary worktree removed (junction first).
**OPEN:** a GREEN full regression needs a quieter machine (close other apps and sessions), or the operator's call on how the latency budget is measured on this laptop.
RED: n/a (record).
GUARD: `tests/e2e/interaction-latency.spec.ts` (unchanged)

## L420 · L418's adapted avatar test still exercises the race: proven by mutation — 10 Nov 2026 (session B)

MODE: C (record; no code changed: the mutation was reverted, `git diff` empty, rebuilt)
AGENTS: 0
SESSION: 2026-11-10 session B
**ASKED BY:** session A (L302's author): does the describe → "That's me" path go through `whenSessionKnown` → `saveAvatar`, or does it save by another route?
**ANSWER, by reading:** "That's me" calls `chooseAvatar` → `v.goHome()`, the same avatar→home step as the builder's Home button; `wire.js:558` holds the save until the session check answers (L302). One POST `/api/profile/avatar`, status 200, as before.
**MUTATION CHECK (under the lock):** L302's guard removed (`saveAvatar` called directly): the adapted test FAILS (no save arrives within 15 s: `scripts/dev/sb418-mut.log`). Restored: `wire.js` identical to HEAD; the build redone.
GUARD: `tests/e2e/session-race-more.spec.ts`

## L421 · The website's full palette, both modes (WEBSITE_LOOK_PROMPT step 1) — 10 Nov 2026 (session B)

MODE: B (generators: `docs/extracted/overrides/theme.website.json`, `tools/gen-tokens.mjs`, generated `tokens.css`) + A (`scripts/audit/token-diff.mjs`, `tests/unit/**`, `operator/**`)
AGENTS: 0 (the operator, 10 Nov: "build first and build only, do a thorough regression pass at the end": reviews run in the final pass)
SESSION: 2026-11-10 session B
**OPERATOR (10 Nov, recorded word for word):** "i told you to use the manus ui and make it look like the website"; "why does it look like this and not have all the changes I asked for (both functionally and asthetically) only some and how to we get a light mode"; "build first and build only, do a thorough regression pass at the end"; and, for the next workstream, "all the stuff you said would be there isnt?" / "i want to showcase everything we've built bro".
**BUILT:** `theme.website.json` v2: all thirteen website tokens (DESIGN.md §2), Dark and Light columns, emitted as `--w-*` in both modes; the app's nine roles mapped onto them in both modes, replacing v1's old light palette; `color-scheme: light` on the light rule. Two recorded light-mode departures for AA (both website tokens): secondary text takes `sand` (the website's `muted` is 4.33:1 on its `ink-3`), accent text takes `copper` (its `ember-text` is 4.35:1 on `ink-3`). Help and crisis screens keep their plain high-contrast palette after the light rule. `token-diff` now accepts the thirteen website tokens from the same recorded file (still a closed list).
**CHECKS RUN:** RED: `tests/unit/website-palette.test.ts` against the old generated CSS: 7 failed. After: website-palette 35/35 (the values matched against `mcsaworld/src/app/globals.css` itself), theme-seam, tokens, fonts: 93/93; all unit 459/459; token-diff PASS. No browser run (the operator's pace).
**FOR THE OPERATOR:** the two AA departures above.
GUARD: `tests/unit/website-palette.test.ts`, `scripts/audit/token-diff.mjs`
## L350 · "Who has seen my record" (N33; C14 "the access log lists every reader") — 10 Nov 2026

MODE: A (staff routes `src/routes/review`, `moderate`, `verify`, `expert`; consent and privacy wording). Workstream 6, item 1 of the post-demo prompt; session A (WS6) on `build/post-demo-security`. Operator's 10 Nov pace: unit tests and touched e2e now, one full regression at the end.
AGENTS: 2 (the operator's class A rule: safety and privacy; tests). No skeptics. The builder checked each finding against the code.
REVIEW-FOUND: 1 major and 4 minors (safety), 4 high and 8 medium (tests), all acted on.
- Major, fixed: staff reads that were not recorded. Now also recorded: rally posts and rally words, the reporter's own report on /moderate, and a member's session request shown to the expert.
- Fixed: an upper-case ticket or credential id is now matched (ids lower-cased on write and compared lower-cased on read).
- Fixed: one reader reloading a page is one line (same reader, same kind, within 10 minutes); the chain still keeps every entry.
- Fixed, wording: no line says a post was held for a distress check or that he was reported (shared or watched phones). One neutral line per kind ⟦COPY-UNREVIEWED⟧, for the clinician and operator.
- Tests, fixed: a self-read case (the reader exclusion is now mutation-checked: removing it fails a test); another man's ticket and credential; old entries with no role; the limit, order, folding and a 201-man queue; post and member reports; the source check strips comments; the e2e runs with JavaScript off, checks the page data (`__data.json`), and cleans up in `finally`.
**RED:** `tests/tier1/access-log.test.ts` failed first (no module), then 3 of 7 failed until the reads were recorded. The e2e caught one real leak during the loop: the internal kind name (`distress_review`) was in the page data. Now only the time, role words and purpose words leave the server.
**BUILT:**
- `src/lib/server/staff-read.ts`: the write half. One `record.read` audit entry per screen, naming the men whose data was shown; kept apart so `/moderate` imports nothing clinical.
- `src/lib/server/access-log.ts`: his list, from the hash-chained audit log: role, purpose, time. Never the reader's id or handle, the typed reason, another man, or the row id.
- `/privacy/access`: server-rendered, works with no JavaScript, help first, `no-store`.
**TESTS:**
- Tier-1 `access-log.test.ts` 12/12.
- With reports, rally, bookings and staff-authz: 23/23.
- Targeted Chromium (access-log, reports, staff-authz, expert-refresh, claim-repeat, a11y with the new target): 54 of 55, then the one failure fixed. access-log + sw-proxy-errors: 21/21.
- Audits: screen-parity, staff-authz, two-queues, log-scan, no-raw-html, secret-scan, monitor-boundary, ai-boundary, plan-tracker: PASS.
**OPEN:**
- S2 (the privacy centre in the mock-up) has no link to `/privacy/access` yet. The link belongs to the generator and `wire.js` (session B's lane). The page says "Back to your privacy settings".
- Reads before 10 Nov of posts and profiles on staff queues were never recorded per man; the page says so.
- The AI moderation helper's read of a reported post is covered by the moderator's own report read, not listed separately.
- The audit write has no timeout of its own (it falls back to the queue on error, not on a hang).
- N33's "offline (cached)" state is not built: the page is `no-store` by C13's rule.
GUARD: `tests/tier1/access-log.test.ts`; `tests/e2e/access-log.spec.ts`

## L351 · Audit-chain check for admins (N73) — 10 Nov 2026

MODE: A (`src/service-worker.ts`, `scripts/audit/staff-authz.mjs`, audit-chain code). Workstream 6, item 2. Committed together with L352 (one commit, two entries): the two units share the test helpers (`signInAsSyntheticAdmin`, `ADMIN_TARGETS`), so neither commit would pass its own tests alone.
AGENTS: 2 (the operator's class A rule: safety and correctness; tests). No skeptics. The builder checked each finding against the code.
REVIEW-FOUND: 2 important and 3 minor (safety), 2 high and 6 medium or low (tests), all acted on.
- Fixed:
  - "Entries checked" was the broken row's own `chain_seq`, which is wrong when the chain has a gap. It now counts the entries walked, in the walk's own order. Covered by a new gap test.
  - The walk and its count now run in one repeatable-read snapshot with a statement timeout, so entries written meanwhile are never counted as checked.
  - Each admin who presses is logged, even when two presses share one walk (`shared: true`).
  - A walk that finished under 30 s ago is reused, so the button cannot load the database.
  - The page now says "Last recorded check".
- Tests, fixed:
  - The single-flight test was vacuous. It now proves one walk, one entry per admin, the cooldown and a fresh walk after it.
  - The tamper tests refuse a chain that is already broken, restore the guard trigger in `afterAll`, and never swallow a failed restore.
  - The non-admin POST of `?/check` is tested signed out and as a fully signed-in moderator, with the CSRF origin set, and no check is logged.
  - The admin helper proves it reached `/admin/chain`.
  - The a11y sweep asserts it audited the page itself, not a redirect.
**RED:** `tests/tier1/chain-check.test.ts` failed first (no module). The gap test then failed for the builder's own fault: a check logged itself while `chain_seq` was moved, which broke the test database's chain for real. The gap case now walks without logging, and the database was rebuilt.
**BUILT:** `src/lib/server/chain-check.ts`; `/admin/chain` (admin only, server-side; a POST button, never a GET); `admin` added to the service worker's staff pages (offline: "No connection", never the help card) and to `staff-authz`'s staff prefixes.
**ALSO (L350 follow-ups after the automated security review):**
- One wording for every post or profile check ("read something of yours, while checking posts and profiles"). Different words per queue still told whoever holds his phone which queue his post was on.
- A member report now matches only an account created before the report, never a later account that took the same handle. Storing the target's account id at filing time is the full fix: open.
**TESTS:** Tier-1 `chain-check.test.ts` 5/5. e2e in the shared run below.
**OPEN:**
- `lastCheck()` scans the log backwards with no index on `event_type`.
- The broken state is proven in Tier-1 (the result) but not rendered in a browser.
- "Intact" never means "complete": entries lost while the audit store was down are counted by the monitor, not found by the walk.
GUARD: `tests/tier1/chain-check.test.ts`; `tests/e2e/admin-chain.spec.ts`

## L352 · Decryption monitor and hold (AD-18; DSD D6, first step) — 10 Nov 2026

MODE: A (migration 0035, `src/routes/expert/**`, `src/lib/server/monitor-core.js`, `metrics.ts`). Workstream 6, item 3. Migration claimed as "WS6: migration 0035" in `mcsa-sA-status.txt`.
AGENTS: 2 (the operator's class A rule: safety and correctness; tests). No skeptics. The builder checked each finding against the code.
REVIEW-FOUND: 1 high, 1 medium and 5 low (safety), 2 high, 5 medium and 5 low (tests), acted on except where marked open.
- **High, fixed: the hold could be bypassed by parallel reads.** The count was read from the audit log, but the read was logged by the caller after the guard answered, so N reads fired at once all passed. Now the guard writes the `clinical.decrypt` entry itself, with the ticket and the typed reason, BEFORE it says yes, one decision at a time per account. Proven: 5 parallel reads at the limit minus 2 give exactly 2 yes and 1 hold. Limit: across several app instances, each instance can grant one read at the edge.
- Fixed:
  - Reads whose audit entry is queued in an outage still count: a per-process floor.
  - A blind guard is now a counted fail-open (`decrypt_guard_unavailable`), added to the background-failures detector.
  - Once a hold is known, the answer is "held" whatever the audit write does.
  - Refused reads are logged at most once a minute.
- Fixed, database: no DELETE on `staff_holds`, and UPDATE only on the release columns; tested. The staff reference is now keyed (HMAC with the session secret, `src/lib/server/security/ref.ts`), so the audit log alone cannot link it.
- Tests, fixed:
  - The e2e asserts the page's words, not just a 200: shown when allowed, not shown and not logged when held.
  - It finds the expert's own hold by his reference, not the oldest one.
  - Claiming still works while held (e2e).
  - Tier-1 adds: the window edge, the restart after a release (a second hold), a second release refused, the fail-open path (a query that fails), and concurrency.
  - The source check is strict, and the importer list is checked across all of `src`.
  - The a11y sweep audits the release form with a hold present.
**RED:** `tests/tier1/decrypt-guard.test.ts` failed first (no module), then on the source check (the expert view had no guard).
**BUILT:**
- `db/migrations/0035_staff_holds.sql`.
- `src/lib/server/decrypt-guard.ts` (the rate is the monitor's existing per-actor ceiling, `decrypt_volume.hardCeilingPerActor` per `windowSeconds`, until the auditor sets one).
- `/admin/decrypt`: counts and staff references only, the design's own lines, and "Rate threshold still to be set by the auditor".
- A different admin releases a hold with a typed reason (app and database).
- The hold stops reading only: claiming, first contact and the man's numbers are untouched.
**TESTS:** Tier-1 `decrypt-guard.test.ts` 10/10. With access-log, chain-check and monitor: 26/26. Unit: 265/266 before the background-failures expectation gained the new count, then the full unit folder passed. Shared targeted Chromium run for L350–L352: 37 of 38, then the one failure fixed and re-run (counts below).
**FOUND, handed to session 1:** the expert page shows the View form only on unclaimed tickets, while the view needs a claim, so from the page an expert can never read a help request's words. The e2e posts `?/view` as the form would.
**PROCESS, this session's own fault:** at 03:03 one run started after session 1 had taken the heavy lock (the lock helper printed "busy" but did not stop). It built in this folder and failed while loading tests, before any server or port was used. The helper (scratchpad `run-locked.sh`) now refuses to run, and refuses a busy port 4173. At about 03:00 a locked run found port 4173 held by session B's preview, so Playwright ran this session's specs against session B's server. That run was void, and session B was told.
**OPEN:**
- The verify queue still decrypts registration numbers without the guard.
- The hold does not page the admins (an audit entry and a warning log only).
- The real rate is the auditor's.
- The keyed reference reuses the session secret (DSD D4 not built).
GUARD: `tests/tier1/decrypt-guard.test.ts`; `tests/e2e/admin-decrypt.spec.ts`; `tests/unit/background-failures.test.ts`

## L353–L358 · Security showcase S1–S6 (Amendment 01 §4b; the operator, 10 Nov: "Approve all, incl. S2") — 10 Nov 2026

MODE: A (migration 0036, `decrypt-guard.ts`, `src/routes/expert/**`, `scripts/audit/**`, security code). Workstream 6, item 4. Migration claimed as "WS6: migration 0036" in `mcsa-sA-status.txt`. No new dependency: every method is hand-written (no §12.3 question arose). Synthetic data only.
UNITS: L353 S1 anomaly watcher (`security/anomaly.js`); L354 S4 incident explainer (`explain.js`); L355 S3 attacker grouping (`group.js`); L356 S2 unusual-session detector (`iforest.js`, "learned model, synthetic"); L357 S6 evidence export and verifier (`evidence.ts`, `tools/verify-evidence.mjs`, `docs/legal/s22-breach-notice-template.md` ⟦LAWYER-UNSIGNED⟧); L358 S5 lockdown (`lockdown.ts`, migration 0036) and the console (`/admin/security`, `console.ts`, `scripts/audit/security-boundary.mjs`). Committed together: they share one console, one config and one boundary audit.
AGENTS: 4 (the operator's class A rule, two per group: S1–S4 safety and tests; S5–S6 safety and tests). No skeptics. The builder checked each finding against the code.
REVIEW-FOUND:
- **Critical, fixed: a lockdown blocked the words of a claimed crisis ticket.** DSD D6 asks for a logged break-glass, and "never build" bans a lockdown that blocks a claimed crisis ticket. Now, during a lockdown, an expert may read a ticket HE HAS CLAIMED once, logged as `clinical.decrypt` with `breakGlass` and the lockdown id, plus `lockdown.break_glass`. A second read of it, or any other read, is refused. The per-account hold still applies. Tier-1 and e2e.
- High, fixed:
  - An unlock was undone at once: the overall count ignored when the last lockdown ended. Now only reads after the last unlock count. Tier-1.
  - Members were watched: a man's own sign-ins and his own data download were in the series. The console now keeps STAFF accounts only, and "export" no longer includes his own download. Tier-1.
  - S2 flagged every night hour: the synthetic training had no night shifts. Night-shift staff are now in the synthetic days, and an ordinary night sign-in is tested as not unusual.
  - S2's line showed its score as a count. It now names no number.
- Medium or low, fixed:
  - The database now refuses to end a lockdown with fewer than two different voters (a trigger). An ended lockdown stays ended.
  - The audit log is indexed on `at`; the console has a row limit and a 30 s cache.
  - Evidence is taken as one unbroken stretch of the chain (no false gaps).
  - An empty evidence file never "verifies".
  - The verifier says plainly that it proves internal consistency, not origin.
  - References are validated before they reach a timeline line.
  - Response lines carry no made-up counts.
  - The boundary audit now follows relative and dynamic imports, bans `SELECT *`, allows only the audit and operational stores, and checks that nothing that acts can reach the learned model through the import graph.
- **Found by the widened tests, fixed:** a burst split across a five-minute bucket edge slipped under the ceiling. Eight exports, four in each bucket, were flagged only after 28 minutes. The ceiling now also checks the last two buckets together.
**RED:** each module's test failed first (no module), and the lockdown and evidence tests on the missing route and verifier. The widened S1 test then failed on the bucket edge.
**RESULTS (synthetic traffic only; config `config/security-watch.v0.json` marked PROPOSAL):**
- **S1:**
  - 0 false alarms on 10 tuning days, and 0 on 50 held-out days.
  - Each attack ran 120 times: 20 seeds × 3 starts (one on a bucket edge) × a new account and one with history.
  - Slowest first flag: bulk reads 3 min, credential stuffing 0 min, export burst 3 min, tripwire 0 min, slow ramp 48 min (allowed 60).
- **S2:**
  - 0 false alarms on 10 days, and 0 on 30 held-out days.
  - It flags the bursts S1 flags.
  - It adds the low-volume night session S1 misses on 10 of 10 seeds.
- **S3:**
  - 0.0% pairwise error on the hand-built 3-source case, and a 0.0% mean over 20 seeds with drawn habits.
  - The reported hard case: two different sources with the same habit are merged, at 100% pairwise error. A group is a pattern, never proof of one source, and the console says so.
- **S4:** every kind × method (the learned model too) has a template; free text never reaches a line.
- **S5:**
  - The rule starts at the configured overall ceiling (`decrypt_volume.hardCeiling`), proven at the boundary (one under, at).
  - Two different admins unlock, in the app and the database.
  - Break-glass works as described above.
- **S6:** an export verifies in JS against the database's own hashes. A changed time, event, actor or meta, a removed entry, a reordered file and a forged hash pair all fail. A whole invented self-consistent file verifies: a pinned known limit.
**TESTS:**
- Unit: `security-{anomaly,iforest,group,explain}` 31/31, and the unit folder 267/267.
- Tier-1: `lockdown` 15 plus 1 to-do (care threads, not built), `evidence` 7, `security-console` 1, `decrypt-guard` 10.
- Full Tier-1 + unit before the e2e run: 562 of 563, the one failure this builder's own test fault (a mutation that changed nothing in a shared database), fixed: 7/7.
- e2e in the shared run below.
**OPEN:**
- Care threads during a lockdown are not built (A2-P1-11): `it.todo`, not claimed.
- The ceilings and the S2 threshold are proposals for the security reviewer and the auditor.
- The rule can still be pushed on purpose by someone with staff access. The mitigations are break-glass, the per-account hold, and a two-admin unlock that sticks.
- A lockdown fails open if the operational store is down (counted as `decrypt_guard_unavailable`).
- `at::text` depends on the database session's time zone; the chain was hashed and is verified under the same default. Do not change the pools' TimeZone without re-reading this.
- No real tripwires exist (DSD D5).
- Request counts per route are not watched.
- The verify queue's registration decrypts are not guarded.
GUARD: `tests/unit/security-anomaly.test.ts`; `tests/unit/security-iforest.test.ts`; `tests/unit/security-group.test.ts`; `tests/unit/security-explain.test.ts`; `tests/tier1/lockdown.test.ts`; `tests/tier1/evidence.test.ts`; `tests/tier1/security-console.test.ts`; `tests/e2e/lockdown.spec.ts`; `scripts/audit/security-boundary.mjs`

**SHARED E2E (L351–L359, Chromium, one worker, each run alone under the heavy lock, logs in the WS6 scratchpad):**
- 04:13, 43 specs: 37 passed, 6 failed. All six were one cause: "Failed to fetch" from test helpers that drive the API from /help, under L359's new `default-src 'none'` (see L359).
- 04:28: 41 passed, 2 failed.
  - Lockdown: the console's 30 s cache showed the timeline from before the unlock. A real defect: the lock and unlock actions now clear it.
  - Access-log: /review answered as "Server not answering" after 56 s under machine load. It passed in the two earlier runs and in the re-run.
- The a11y sweep of the admin and staff pages: 4 of 4.
- 06:01 re-run of lockdown, access-log, admin-chain, admin-decrypt and help-csp: 13 of 13.
- The full regression runs once, at the end of the slice.
- **The 03:00 port clash, still unexplained:** at about 03:00 this session's check found no lock file and ran, and port 4173 was held by session B's test server. Session B reports its lock was in place from 02:53 to 03:06. The likely cause is that the early lock writes (plain `echo >`, by more than one session) could overwrite each other. Since then this session takes the lock only by atomic create (`set -C`), refuses a busy port, and removes only its own lock.

## L359 · /help sends the same security headers (workstream 6 item 5; continuation row "/help sends no Content-Security-Policy") — 10 Nov 2026

MODE: A (`src/routes/help/**`, `src/hooks.server.ts`, `src/service-worker.ts`).
AGENTS: 2 (the operator's class A rule: correctness and safety; tests). No skeptics.
REVIEW-FOUND: 0 defects that stop the card or a tel: link. 4 gaps (safety) and 3 high plus 2 medium (tests), acted on:
- Tests, fixed:
  - The hook's and the worker's headers were untested. Now e2e covers the cross-origin 403 and the worker's own staff answer offline.
  - The offline leg could pass on the browser's HTTP cache. It now requires the worker to control the page and checks the policy on the Cache Storage copy.
  - Violations are caught by the browser's `securitypolicyviolation` event.
  - Every rule written in the card's style block must apply (`cssRules` against the written rules).
- Open: the busy page's headers have no test (it needs the load-shedder driven), and there is no negative control proving a changed style block is refused.
- The hash now ignores line endings, as browsers do.
- `img-src 'none'` (the card loads no image).
- The hook's early answers (busy page, cross-origin refusal) now get every security header, through one `secure()` helper, plus a strict CSP.
- The worker's own static answers (the plain-text numbers, "No connection", "Server not answering") get a strict CSP and nosniff.
- The unit test now checks `style-src` is exactly the card's own blocks.
**RED:** `tests/unit/help-csp.test.ts` failed first (no CSP).
**BUILT:** `/help` sends `default-src 'none'; script-src 'none'; style-src 'sha256-…'` (its one style block), plus `img-src`, `form-action`, `frame-ancestors`, `base-uri` and `object-src`, all `'none'`. The card's bytes are unchanged: still under 50 KB, no JavaScript.
**TESTS:** unit 1/1, and `crisis-card-pin` unchanged. e2e `help-csp.spec.ts`: online, JS off, and offline from the worker's copy, with no violation and the styles applied. Results in the shared run.
**FOUND in the first browser run:** with `default-src 'none'`, twenty existing specs that use /help as a blank same-origin page to drive the API failed ("Failed to fetch"). The card itself runs no script (`script-src 'none'`), so `connect-src 'self'` lets nothing a man meets connect anywhere. It was added with that reason beside it, and the unit test pins it to our own origin. No test was loosened.
**ALSO in this commit:** the service worker treats `/admin/*` as staff pages (L351: offline they show "No connection", never the help card), and `sw-proxy-errors.spec.ts` lists them; these lines share the file with the worker's new headers.
**OPEN:** `static/help-card.html` (a separate static copy) has no CSP header of its own; whatever serves it must add one.
GUARD: `tests/unit/help-csp.test.ts`; `tests/e2e/help-csp.spec.ts`

## L360 · DEFECT (security console, types, audits): what the WS6 slice's full regression found, fixed — 10 Nov 2026

MODE: A (`scripts/audit/monitor-boundary.mjs`, security code, admin routes, `tests/e2e/**`).
AGENTS: 0 new (fixes to findings of the slice's own regression; each is mechanical and is re-proven by the next full run).
**FOUND by regression `ws6r1` (06:02, NOT GREEN):** audits 22 of 24; Tier-1 + unit 563/563 (+1 to-do); Chromium 269/271.
- `monitor-boundary`: the new count key `decryptGuardBlind` was not on the monitor's whitelist of alert keys. Added; it is a count like its neighbours.
- `type-ratchet`: svelte-check errors in src went 224 → 318, in tests 24 → 41, in tools 37 → 38; explicit `any` 18 → 19; handlers without a zod schema 11 → 14. Fixed:
  - The four plain-JS watcher modules (`anomaly`, `iforest`, `group`, `explain`) are now TypeScript with real types, sharing `security/types.ts`.
  - The `@ts-expect-error` directives on their imports are gone.
  - The three admin form handlers now parse with zod.
  - The tests' casts are typed.
  - The verifier handles a missing script name.
  - The one "explicit any" was a comment ("tripwire: any hit"), reworded.
- Chromium:
  - The lockdown spec's timeline missed "Lockdown ended". The console's overview cache served a timeline from before the end, although the same page read "Not locked down" fresh. Clearing the cache on lock and unlock was not enough under the full suite (`ws6r2` failed the same way; the exact path was not pinned down). The cache is removed: the query is bounded (an index on `audit.log(at)`, a row limit), and a security console must never lag.
  - `text-spacing`: its user-override stylesheet was refused by /help's new CSP. Browsers apply a user's stylesheet whatever the page's policy, so the spec now bypasses the page CSP (`bypassCSP`), as a user agent does. The check itself is unchanged.
**`ws6r2` (06:29, NOT GREEN):** audits 23 of 24 (`type-ratchet`: src 224 → 226, two typing errors in `console.ts`, fixed); Tier-1 + unit 563/563; Chromium 270/271 (the lockdown timeline again, which led to the cache's removal).
**THEN:** `type-ratchet` alone under the lock: PASS (src 224, explicit any 18, unvalidated handlers 11: the baseline).
**`ws6r3` (06:51):** audits 24 of 24; Tier-1 + unit 563/563 (+1 to-do); Chromium 270/271, the lockdown spec now passing. The one failure is `interaction-latency` ("I'm not safe": numbers within 200 ms at 4× CPU slowdown). It is not this slice's: session 1's regression on build/v2-next failed the same test without these changes and is A/B-testing it, and it passed in `ws6r1` and `ws6r2`. A shared flake under load, recorded; the next full run is on this commit.
GUARD: `scripts/audit/type-ratchet.mjs`; `scripts/audit/monitor-boundary.mjs`; `tests/e2e/lockdown.spec.ts` (its timeline assertion now prints the page's text on failure)

## L361 · The WS6 slice's one full regression: GREEN — 10 Nov 2026

MODE: C (records only; no code changed since `dd41f22`).
**`ws6r4` (08:33, NOT GREEN) at `dd41f22`:** audits 24/24; Tier-1 + unit 562/563 (`signin-step`'s staff-burst test timed out at 20 s with about 750 MB of RAM free; alone afterwards 7/7, twice); Chromium 270/271 (`interaction-latency`, "I'm not safe" 232 ms against 200). Alone at 09:09, both latency tests failed 6 of 6 (264–384 ms).
**The latency question, answered by WS1's A/B (its L308; v2-next `scripts/dev/a308-ab-table.log`):** three builds, interleaved, 6 runs each, one sitting, nothing else running. "I'm not safe" medians: `d873a13` 264, v2-next head 220, this branch 216 ms; over budget 5/6, 4/6, 3/6. The oldest build is the slowest, and the spread within a build is wider than the gap between builds. Read: this machine's load today, not either branch's code. Budget unchanged, no bisect.
**`ws6r5` (10:23–10:43, alone under the heavy lock, `mcsa_sa6_test`) at `dd41f22`: REGRESSION GREEN.**
- Audits: 24 of 24, `security-boundary` included.
- Tier-1 + unit: 563/563, plus 1 to-do (care threads during a lockdown, not built).
- Chromium: 271/271, none flaky, none skipped (`e2e-skips` PASS).
- Logs: `scripts/dev/ws6r5-*.log`.
GUARD: none possible — a record of a run, not a defect; the regression itself is the guard (`scripts/dev/regress.sh`).

## L362 · DEFECT (decryption): the verify queue decrypted every expert's registration number at once, outside the guard — 10 Nov 2026

MODE: A (`decrypt-guard.ts`, `experts.ts`, `src/routes/verify/**`, Tier-1 tests). The operator chose "Guard verify decrypts" (WS6's open item from L352).
AGENTS: 2 (the operator's class A rule: safety and correctness; tests). No skeptics. The builder checked each finding against the code.
**FOUND (L352 open item):** opening `/verify` ran `pendingExperts()`, which decrypted EVERY waiting expert's registration number (up to 50) at once. Nothing counted those reads, nothing could hold them, and the expert never saw them. AD-18: "Bulk decryption is never silent."
**FIXED:**
- The queue decrypts nothing: it says only whether a number was given.
- The verifier presses "Show registration number for <handle>" and sees ONE number. `revealRegistration` sends each reveal through the decryption guard:
  - logged as `registration.decrypt` with the expert, the queue's reason and the role, BEFORE the answer;
  - counted in the same per-account rate as help-request reads (a hold stops it);
  - refused during a lockdown, with no break-glass (it is not the care path);
  - counted on the decryption monitor as a field read;
  - listed in the expert's own "Who has seen my record" ("read your registration number, to verify you").
- Only moderators and admins can reveal, only for an expert still in review, and never without a reason.
REVIEW-FOUND: 1 important, 2 minor and 1 nit (safety); 4 important and 3 missing cases (tests); all acted on.
- **Important, fixed (safety):** registration reads counted toward the OVERALL lockdown rule. Two verifiers clearing a full queue could lock every expert out of crisis reads. The overall rule now counts help-request reads only; registration reads stay in the per-account hold and on the monitor. Tier-1 proves ten registration reads past the ceiling start no lockdown.
- Fixed (safety):
  - A reveal re-rendering the page no longer logs a new queue view, nor 50 more "read your professional details" lines.
  - The queue's reason is capped at 200 characters.
  - A missing reason is a 400, not a 403.
  - Stale comments updated.
- Tests, fixed:
  - The lockdown case now calls the guard directly with a registration read dressed as a claimed ticket.
  - A verified expert cannot be revealed.
  - Two reveals are two logged reads.
  - The monitor test sums both kinds.
  - The e2e has a second waiting expert, so "only one number" is real, and it checks the page data's status and content.
- **Open (safety, minor):** the reason is the one the verifier typed to open the queue; it is not cross-checked against the `verify.queue_viewed` entry.
**RED:** `tests/tier1/verify-reveal.test.ts` failed 7 of 7 first (no `revealRegistration`, the list still carried the number). `tests/tier1/experts.test.ts` then failed on its old assertion (the list carried the number). It now asserts the same value through the reveal. The full-suite run then showed the shared test database trips S5's overall rule there, so that file sets the rule aside as the other guard tests do. `expert-onboarding.spec.ts` expected the number on load and now presses the reveal first: the same check, on the guarded path.
**TESTS:**
- Tier-1, five files (verify-reveal, experts, decrypt-guard, lockdown, access-log): 45 passed, plus 1 to-do.
- Chromium (verify-reveal, expert-onboarding, admin-decrypt, access-log, staff-authz, lockdown, a11y staff and admin pages): 14/14.
- Audits: security-boundary, staff-authz, two-queues, log-scan, no-raw-html, secret-scan PASS. type-ratchet PASS, and LOWER than its baseline: handlers without a zod schema 11 → 10 (`src/routes/verify/+page.server.ts` now parses with zod), locked in with `--write`.
GUARD: `tests/tier1/verify-reveal.test.ts`; `tests/e2e/verify-reveal.spec.ts`

## L363 · DEFECT (audit): a GET with "?/reveal" in the address opened the verify queue unlogged — 10 Nov 2026

MODE: A (`src/routes/verify/**`, `tests/e2e/verify-reveal.spec.ts`).
AGENTS: 0 new. Found by the automated security review of L362 (twice: on the working tree, then on the commit). The fix is the one it named.
**FOUND:** L362 skipped the `verify.queue_viewed` entry and the staff-read lines whenever the address held `/reveal`, to avoid logging the page re-rendered after a reveal twice. A verifier could open `/verify?/reveal&why=x` with a plain GET and see the whole queue (handles, documents) with nothing logged.
**FIXED:** the decision comes from the request itself. SvelteKit runs `load` inside the reveal POST's own request, so only a POST skips the second entry. A GET, whatever its address, is a logged opening of the queue.
**RED:** regression `ws6r6` (21:59–22:22, at `51d08b7`, the old code) ran the new assertion and failed on it: "a GET with ?/reveal in the address is logged as a queue view", expected 16, received 15. The rest of that run: audits 24/24; Tier-1 + unit 573/573 (+1 to-do); Chromium 271 of 272, the one failure being this test.
GUARD: `tests/e2e/verify-reveal.spec.ts`

## L364 · DEFECT (audit): after L363, a failed reveal or any other POST still opened the verify queue unlogged — 11 Nov 2026

MODE: A (`src/routes/verify/**`, `src/app.d.ts`, `tests/e2e/verify-reveal.spec.ts`).
AGENTS: 0 new. Found by the automated security review of L363's commit. The fix is the one it named.
**FOUND:** L363 skipped the queue-view entry on any POST, so as not to log the page re-rendered after a reveal twice. But a FAILED reveal, the decide action, or a POST to an action that does not exist also re-renders the whole queue (handles, documents), and none of them was logged as a view.
**FIXED:** only a reveal that SUCCEEDED, in this same request, skips the view entry. The action sets `locals.verifyRevealed` server-side, and that read is logged as its own `registration.decrypt`. Neither the address nor the method can switch the log off.
**RED:** on the `601867c` build (L363's code), the extended spec failed: "a failed reveal is logged as a queue view", expected 4, received 3 (11 Nov 00:43). The first attempt at 00:10 never reached the assertion: the server was shedding load (`app_shed`) with 309 MB of RAM free.
**TESTS:** `verify-reveal.spec.ts` now checks four cases:
- a GET with `?/reveal` in the address is a logged view;
- a failed reveal is a logged view;
- a successful reveal is not a second view;
- only one number is ever revealed.
GREEN is the full regression run next on this commit.
**PROCESS, this session's own fault:** regression `ws6r7` was killed at 22:24 on 10 Nov when the session ended (mid Tier-1; audits 24/24 had passed). Its lock stayed in `mcsa-heavy.lock` until 00:08 on 11 Nov and blocked the other sessions overnight. Removed at once on resume; session B was told. The guard below covers the code only; the lock helper has no way to notice its own death.
GUARD: `tests/e2e/verify-reveal.spec.ts`

## L422 · One showcase build of everything: `build/showcase`, synthetic data, a demo-only `/showcase` hub, served on 4182 — 10 Nov 2026 (session B)

MODE: B (`src/routes/showcase/**`, `config/showcase.v0.json`, `tools/seed-showcase.mjs`, docs) + A (`src/lib/server/showcase.ts`, a demo-only switch; `tests/unit/**`)
AGENTS: 0 (the operator's pace, 10 Nov: build first, one thorough pass at the end)
SESSION: 2026-11-10 session B
**OPERATOR (10 Nov, recorded word for word):** "all the stuff you said would be there isnt?"; "i want to showcase everything we've built bro".
**BUILT:** `build/showcase` from session B's tip with `build/post-demo-security` merged (`000cfac`; `build/v2-next` already in); three conflicts resolved keeping both sides (the audit list: `no-flash` and `security-boundary`; e2e targets; the ledger). `/showcase`: one card per feature in eleven groups, each with what it does, Try it, the demo account and a status (23 work · 8 partly · 4 on the fire), the help link first; on only when `SHOWCASE=on` AND `CLINICAL_RULES_MODE=demo`, otherwise a plain 404. `tools/seed-showcase.mjs`: through the app's own API on the running demo server: Admin_demo, three members, posts in four rooms incl. the LGBTQ+ Fireside, a reply, Respect, a rally request, a DM thread, a booking, a Tier-1 ticket; the four Firesides held by Mod_demo. Inventory updated (10 Nov section). `docs/submission/SHOWCASE.md` generated from the same config.
**DEFECTS FOUND WHILE BUILDING, fixed:** SvelteKit refused the build (an extra export from `+page.server.ts`: the switch moved to `src/lib/server/showcase.ts`); the seed held the Firesides before they existed (now after first use, and it fails unless all four are held).
**CHECKS RUN:** after the merge: unit 491/491; audits run singly: token-diff, no-raw-html, log-scan, secret-scan, no-flash, no-typed-numbers, prefs-local, staff-authz, security-boundary, monitor-boundary, ratchet: PASS. `tests/unit/showcase.test.ts` 5/5 (off without both switches; every WORKS card names a test file that exists; no passphrase or number on any card). Production build of `6f4b562`: PASS. Served: `/api/health` ok, `/showcase` 200, `/help` 200. Database read directly: roles admin 1, expert 2 (both on call), moderator 1, member 5; posts father 5, money 1, bmj 2, fs-lgbtq 2; 4 private Firesides held, 2 Fireside members; 1 rally request; 1 DM thread, 2 messages; 1 booking; 1 Tier-1 ticket (broadcast); 40 audit rows.
**NOT RUN:** the browser specs on the merged `build/showcase` and its full regression: in the final pass, as the operator asked.
**STATUS FILE:** `C:\Users\nqobi\Projects\mcsa-showcase-status.txt`.
GUARD: `tests/unit/showcase.test.ts`

## L423 · Dark/light switch: dark by default, light remembered on the phone, applied before first paint (WEBSITE_LOOK step 2) — 10 Nov 2026 (session B)

MODE: B (`src/lib/theme.js`, `src/lib/AccessSettings.svelte`, the converter's APPEARANCE SEAM) + A (`src/app.html`, `static/theme-boot.js`: the document head; tests)
AGENTS: 0 (the operator's pace: build first, one thorough pass at the end)
SESSION: 2026-11-10 session B
**BUILT:** `static/theme-boot.js` in `<head>` (same origin, so the CSP keeps `script-src 'self'`; JavaScript off → dark); `src/lib/theme.js`; an Appearance choice (Dark / Light) on `/access`; S1's "Appearance · Light only for now · Light" row (no longer true) now links to it with "Dark or light: your choice". Log-out clears it with everything on the phone. The help and crisis screens keep their plain palette in both modes.
**CHECKS RUN:** `tests/unit/theme-switch.test.ts` 6/6. Written, run in the final pass: `tests/e2e/theme-switch.spec.ts` (switch, reload, before first paint, Settings row, help plain in light, offline, JavaScript off).
GUARD: `tests/unit/theme-switch.test.ts`, `tests/e2e/theme-switch.spec.ts`

## L424 · Typography: Caveat Brush not added (no screen has a second line); the decision and two candidates for the operator (WEBSITE_LOOK step 3) — 10 Nov 2026 (session B)

MODE: C (docs)
AGENTS: 0
SESSION: 2026-11-10 session B
**DONE:** licence read (SIL OFL 1.1, Google 2015, no Reserved Font Name); counted 0 two-line headlines in the screens, so the 67 KB font is not added (it would exceed the 80 KB font budget). Candidates using existing words only: A0 and A2b (`docs/design/caveat-brush-2026-11-10.md`). Cormorant Garamond 500 (titles), DM Sans (body), Montserrat (labels) are in use since L182; buttons take Montserrat with L425.
RED: n/a (docs-only).
GUARD: n/a (docs-only)

## L425 · The website's components, spacing and StatusTag in the Manus screens (WEBSITE_LOOK steps 4–6) — 10 Nov 2026 (session B)

MODE: A (`src/lib/MockupApp.svelte`, class A; `tests/unit/**`) + B (the converter's WEBSITE COMPONENTS AND SPACING SEAM, `tools/gen-tokens.mjs`, generated files)
AGENTS: 0 (the operator's pace: build first, one thorough pass at the end)
SESSION: 2026-11-10 session B
**BUILT (Manus structure, flow and copy kept; visual properties from DESIGN.md §4–§7):** 72 pill corners on buttons → 3px (icon circles and fixed boxes keep theirs); 11 primary (ink-filled) buttons → the website's CTA: ember fill, on-ember text, 12px uppercase tracked Montserrat label, at least 52px, 22px sides; 1 outlined ghost → an ink-3 fill whose edge is its fill; 34 word-carrying buttons raised to the 48px floor; 202 gaps → the golden-ratio em scale (`--rel-3xs` … `--rel-xl`, in the generated tokens with the house ease); the website's StatusTag ("On the fire · Still cooking. Not live yet.") on the 11 screens the inventory marks DEMO ONLY, in place of the DEMO DATA chip. The help (A8) and crisis (A7) screens and the `[data-plain]` heavy-day card are excluded from every rule. NOT DONE, by the prompt's own rules: photographs and film grain (the operator is asked first; until he says yes, no photos); shadows (the app has no floating UI that needs one); eyebrows above headings (they need words the screens do not have).
**DEFECT FOUND BY ITS OWN TEST, fixed:** the 48px touch-target step ran after the primary-button step and lowered 52px back to 48px.
**FIXES:** L402, L410 (B): their unit tests pinned `gap:3px` and `gap:10px`; the pinned strings now read the scale values; what they protect (the chart's fixed height, A26 wrapping) is unchanged.
**CHECKS RUN:** RED: the new test against the pre-seam screens fails (no ember button, raw pixel gaps). After: `tests/unit/website-components.test.ts` 7/7; all unit 509/509; audits run singly (token-diff, no-raw-html, log-scan, secret-scan, no-flash, no-typed-numbers, prefs-local, screen-parity, extraction-accuracy, i18n-coverage, ratchet): PASS. Browser runs, screenshots and the full regression: in the final pass.
GUARD: `tests/unit/website-components.test.ts`

## L426 · Final-pass review of L421–L425 (2 agents), and its fixes — 11 Nov 2026 (session B)

MODE: A (`src/lib/MockupApp.svelte`, `scripts/audit/token-diff.mjs`, `tests/**`) + B (`tools/gen-tokens.mjs`, `theme.website.json`, showcase page, seed tool)
AGENTS: 2 (Agent tool: a safety and correctness reader over L421–L425; a tests reader)
SESSION: 2026-11-10/11 session B
REVIEW-FOUND: 14, fixed: L421 had silently moved the help and crisis screens onto the website's light palette (they reuse the light values): the operator's prompt says they keep their own palette in both modes; now a dedicated `plain` palette (their values before v2) that the switch never reaches, checked for help AND crisis; the StatusTag and the showcase tag used the website's light ember-text, 4.35:1 on ink-3 (now the AA accent); the StatusTag could wrap into screen titles at 320px and ignored text size (now the short tag "On the fire", its sentence kept for screen readers and as the tooltip, text that scales); the seed tool checked only the database name (now the address must be this laptop and the database on localhost); tests: the e2e's iframe could never work (the app refuses framing; now it checks the attribute during loading), radio clicks before hydration (now retried until the theme lands), the plain-palette check covered only `help` and only text/surface, JS-off proved only "no attribute" (now the dark colour too), the plain regions could be empty and pass. NOT CHANGED, with reason: "the boot script loads on /help": it does not (`/help` is the static card, not `app.html`); the blocking boot script on a first visit: a few hundred bytes from this origin, precached after the first visit; long primary labels in 12px uppercase ("Sharp. Let's set you up", "Preview the expert view", translated `{v.t.enter}`): the website's button style, listed for the operator.
**CHECKS RUN:** unit 510/510; audits token-diff, no-raw-html, no-flash, no-typed-numbers, secret-scan, log-scan, ratchet PASS; type-ratchet PASS (src 220, any 18).
GUARD: `tests/unit/website-palette.test.ts` (plain palette, both screens), `tests/e2e/theme-switch.spec.ts`

## L427 · The thorough final regression on `build/showcase`: GREEN — 11 Nov 2026 (session B)

MODE: C (record)
AGENTS: 0
SESSION: 2026-11-10/11 session B
**OPERATOR:** "continue building everything and do a thorough regression loop at the end".
**RUN:** `export DB=mcsa_sb_final_test; sh scripts/dev/regress.sh sbfinal5`, alone under the heavy lock, on `24faf12` (session B L400–L426 + session A L300–L310 + the security session L350–L361, merged). Counts read from `scripts/dev/sbfinal5-*.log`: audits **25 of 25 PASS**; Tier-1 + unit **836 passed, 1 to-do** (95 files); Chromium **347/347**, none flaky, none silently skipped (e2e-skips PASS). **REGRESSION GREEN.**
**LIMITS:** Chromium only (Firefox and WebKit not in this run); nothing on a real phone; not with TalkBack; no load test. The two interaction-latency tests passed in this run (they failed under low memory in L419).
RED: n/a (record).
GUARD: n/a (record)

## L600 · W1 A16 Search: the box filters on the phone — 10 Nov 2026 (session C)

MODE: A (`src/lib/mockup-runtime/**`, `src/lib/MockupApp.svelte`)
AGENTS: 0 so far (the 2-agent review runs once at the end: operator, 10 Nov, "build first and build only, do a thorough regression pass at the end")
SESSION: 2026-11-10 session C
**BUILT:** `src/lib/mockup-runtime/search.js`: results from what the phone already holds (the design's rooms, verified experts, Learn tracks, real posts already loaded, the men who wrote them). No route; nothing new leaves the server. The design's promise "Search never reaches private rooms or messages" is kept: Better Man Journey and private Fireside posts are never searched, a man is listed only from open-room posts, a private Fireside is never named. Nothing found says so in words. The box has no handler in the design: the host listens by event delegation on the phone (no generator change) and puts his words back on returning; the box gets an accessible name. Signed out: the design's demo rows filter the same way.
**NOT BUILT:** "Recent searches" stays the design's fixed chips (nothing is saved; a generator seam to drop or wire them is requested in `docs/plan/SESSION_C_NOTES_2026-11-10.md`).
**CHECKS RUN:** RED `tests/unit/search.test.ts` (module missing), then 10/10. `tests/e2e/screens-search.spec.ts` written, NOT RUN yet (end regression).
GUARD: `tests/unit/search.test.ts`, `tests/e2e/screens-search.spec.ts`

## L601 · W2 A14 Profile: his rooms and his counts — 10 Nov 2026 (session C)

MODE: A (`wire.js`, `MockupApp.svelte`, `src/routes/api/me/**`)
AGENTS: 0 (review deferred to the end, operator 10 Nov)
SESSION: 2026-11-10 session C
**BUILT:** "Your rooms" lists the rooms he joined (`x_myRooms`), not `ROOMS.slice(0,3)`; a private Fireside is never listed on his profile; in no room, one row says "No rooms yet. Find one" and opens the rooms list. The three counts are his: `/api/me` now returns `stats` (posts he wrote, not deleted or demo; Respect he gave; counts only), rooms = his open rooms.
**CHECKS RUN:** RED in `tests/unit/wire-screens.test.ts` (a new harness: the design's Component through `wire()` with a recording fake host), then green. E2E: end regression.
GUARD: `tests/unit/wire-screens.test.ts` ("W2")

## L602 · W3 A15 Member: a real man's card, and Report sends his handle — 10 Nov 2026 (session C)

MODE: A (`wire.js`)
AGENTS: 0 (review deferred to the end)
SESSION: 2026-11-10 session C
**BUILT:** a real member (`memberId` `u:<handle>`, from a real post or a search result) shows his handle, his open-room posts the phone already holds and their rooms; the design's invented bio and "Soweto · here since March" are blank for him. Message opens a real thread (server decides). Report sends his handle; on a demo person it shows the demo notice and files nothing (before: the demo person's display name was filed, and could match a real handle).
**FIXES:** L33-era report wiring (PRE-POLICY): the demo display name as the report ref.
**CHECKS RUN:** RED then green (`wire-screens.test.ts` "W3"). E2E: end regression.
GUARD: `tests/unit/wire-screens.test.ts` ("W3")

## L603 · W4 A12 Rally: Solidarity on a real rally is saved — 10 Nov 2026 (session C)

MODE: A (`wire.js`, `MockupApp.svelte`)
AGENTS: 0 (review deferred to the end)
SESSION: 2026-11-10 session C
**BUILT:** Solidarity on a real rally goes through `/api/posts/:id/react`, as on the feed. Found while building: a real rally whose post is not in the phone's feed (a deep link, an older post) showed the design's FALLBACK post (another post's words) on the card; it now shows the server's post (handle, room, words, count), and its Solidarity saves and re-reads the count from the server. A re-read of the same rally keeps the card (no flash).
**LIMIT:** for a rally outside his feed, whether HE already gave Solidarity is not known on the phone until he taps (the server's list carries 8 handles); the count is the server's.
**CHECKS RUN:** tests written after the code; RED proven by reverting the code (2 of 10 fail), then 10/10. E2E: end regression.
GUARD: `tests/unit/wire-screens.test.ts` ("W4")

## L604 · W5 S1 Settings: the language is kept on this phone — 10 Nov 2026 (session C)

MODE: A (`wire.js`)
AGENTS: 0 (review deferred to the end)
SESSION: 2026-11-10 session C
**BUILT:** a picked language is stored on this phone (`localStorage` `mcsa.lang`, try/catch, never sent) and read back on the next open; only one of the five known locales is accepted. Log-out already clears storage (`wipeDevice`), so English returns.
**CHECKS RUN:** RED (1 of 11), then 21/21 with search. E2E: end regression.
GUARD: `tests/unit/wire-screens.test.ts` ("W5")

## L606 · Review fixes for L600–L604, and the type ratchet — 10 Nov 2026 (session C)

MODE: A
AGENTS: 2 (Agent tool: one safety/correctness reader, one tests reader; read-only)
SESSION: 2026-11-10 session C
**FOUND BY:** the 2-agent review, and the interrupted regression `sc1` (audits 23/24: type-ratchet, src errors 220 → 244, explicit any 18 → 19; Tier-1 did not finish: the session ended).
**REVIEW-FOUND:** (HIGH) search named the sensitive Better Man Journey room; (MED) A14 listed it on his profile and counted it; (LOW) the room count could differ from the rows shown; `/api/me` counted posts in hidden rooms; a failed count query took down `/api/me` (he would read as signed out); a post with no room opened Fatherhood. Tests: no `fs-*` room in the fixture, display name equal to handle (a mutant reporting the name survived), the cap asserted loosely, the storage stub not restored on failure, no signed-out profile test.
**FIXED:** all of the above. Search and profile use `SEARCH_HIDDEN_ROOMS` (bmj and `fs-*`); the count is the rows shown; `/api/me` counts exclude hidden rooms, and a failed count returns `stats: null` (the profile shows "—", never a false 0 or the design's 24/128); posts with no room are not listed. Types: the rest parameter typed, `any[]` replaced by a `Result` typedef, a typed view of PEOPLE, `logic.go`'s parameters typed, the search-box effect's cast.
**FIXES:** L600, L601, L602 (A): the defects above.
**CHECKS RUN:** `search.test.ts` + `wire-screens.test.ts` 25/25. Type ratchet and the browser specs: in the end regression.
GUARD: `tests/unit/search.test.ts` ("never named as rooms", "open room AND the sensitive room"), `tests/unit/wire-screens.test.ts` ("dash", "display name")

## L607 · W6 A18 Room settings: his switches per room, saved and doing what they say — 10 Nov 2026 (session C)

MODE: A (migration 0040, `src/lib/server/posts.ts`, `notifications.ts`, `rights.ts`, `wire.js`, `MockupApp.svelte`)
AGENTS: 0 (review at the end, operator 10 Nov)
SESSION: 2026-11-10 session C
**BUILT:** migration `0040_room_prefs.sql` (`operational.room_prefs`, provenance columns, FK cascade, rollback noted); `src/lib/server/room-prefs.ts`; `GET/POST /api/rooms/prefs` (zod); `GET /api/members/:handle`. "Notify me" off: a reaction on his post or a reply to it in that room makes no notification (other rooms unchanged). "Show this room on my profile" off: other men's view of him (A15, now from the server) leaves it out; a sensitive room or a private Fireside is never shown whatever the switch says. "Show my check-in colour here": saved, OFF by default (operator 10 Nov "Hidden by default"); when he turns it on he is told plainly that nobody's colour is shown to other men yet. "Let members message me": saves nothing and says why (DMs follow their own safety design). A man who blocked the viewer is not found. Export (s23) carries `roomSettings`. A switch that fails to save goes back and he is told.
**LIMIT:** no man's colour is shown to other men anywhere (that needs the clinical store read across, a separate class A design); the switch only records his choice.
**CHECKS RUN:** RED (module missing), then Tier-1 `room-prefs` 7/7 with reactions-membership, notifications-learn, notification-privacy, rights-checkin (25/25 together); unit 19/19 (+6 for A18/A15); svelte-check: no errors in the new files. `tests/e2e/screens-room-settings.spec.ts` written; runs in the end regression.
GUARD: `tests/tier1/room-prefs.test.ts`, `tests/unit/wire-screens.test.ts` ("W6"), `tests/e2e/screens-room-settings.spec.ts`

## L608 · W7 A6 Stickers: saved on posts; members and moderators only — 10 Nov 2026 (session C)

MODE: A (migration 0041, `rights.ts`, `wire.js`, `MockupApp.svelte`)
AGENTS: 0 (review at the end)
SESSION: 2026-11-10 session C
**BUILT:** migration `0041_post_stickers.sql` (one per man per post: a new one replaces his last; FK cascade; provenance; rollback noted); `src/lib/server/stickers.ts`; `POST /api/posts/:id/sticker` (zod), `GET /api/stickers`. The server refuses experts and admins (MDR: experts never send stickers), refuses a category the Better Man Journey room does not allow, and refuses a post he may not see. The phone sends the tab's category and the sticker's number on a real post, closes the sheet as designed, and shows his own "Recently used"; a demo post sends nothing; an expert is told why. Export (s23) carries `stickers` (post id, never the post's words). The server's categories are pinned to the design's (`tests/unit/stickers-cats.test.ts`).
**NOT BUILT:** stickers shown ON the post card: the design draws no place for them. Requested from session B as a generator seam (`docs/plan/SESSION_C_NOTES_2026-11-10.md`); `stickersOn()` is ready for the feed when it lands. Art stays placeholder (Appendix #7).
**CHECKS RUN:** RED (module missing; 4 phone tests failing), then Tier-1 `stickers` 6/6 with gbv and rights-checkin (22/22); unit 37/37. `tests/e2e/screens-stickers.spec.ts` written; runs in the end regression.
GUARD: `tests/tier1/stickers.test.ts`, `tests/unit/stickers-cats.test.ts`, `tests/unit/wire-screens.test.ts` ("W7"), `tests/e2e/screens-stickers.spec.ts`

## L609 · A5 Composer: the visibility pick decides who sees the post — 10 Nov 2026 (session C)

MODE: A (migration 0042, `posts.ts`, `feed.ts`, `wire.js`)
AGENTS: 0 (review at the end)
SESSION: 2026-11-10 session C
**BUILT:** migration `0042_post_visibility.sql` (`posts.visibility` room/public/trusted, default public, so every earlier post and every writer that sends none keeps today's behaviour). Rules in `feed.ts`, in the design's own words: Room ("Only the room you pick") reaches Home only for the room's members, and the room itself for whoever opens it; Public ("Every room's feed") as before; Trusted ("majita you've messaged") only men he has a thread with and neither has blocked, on Home and in the room. His own posts always. The composer sends his pick (the design's default, Room). Replies are public within their thread, as before.
**NOT BUILT (asked):** the composer's feeling pick ("Struggling / Okay / Sharp") is health information (the design's own consent text says so). Recommended: save it as a check-in (consent-gated, field-encrypted, clinical store); "Struggling" would then follow the heavy-face rule, which changes crisis behaviour, so it waits for the operator's yes. Until then the pick stays on the phone and is never sent. "Trusted" names the grootman, who is not built (A25, §12.6): only threads count today.
**CHECKS RUN:** RED (Tier-1 4/5 failing; unit 4 failing), then Tier-1 `post-visibility` 5/5 with reactions-membership, firesides, gbv, rally, recovery-feed, dm (54/54); unit 41/41. E2E: end regression.
GUARD: `tests/tier1/post-visibility.test.ts`, `tests/unit/wire-screens.test.ts` ("A5")

## L610 · Security review of L609: "Trusted" means men HE has messaged — 10 Nov 2026 (session C)

MODE: A (`src/lib/server/feed.ts`)
AGENTS: 0 (the finding came from the automatic security review of the L609 commit)
SESSION: 2026-11-10 session C
**FOUND BY:** automatic security review of `efdd525` (HIGH): a "Trusted" post was shown to anyone with a DM thread with the author, so a man who opened a thread with him (where the author never wrote) could read his Trusted posts.
**FIXED:** trusted requires a message the AUTHOR sent in a thread with the viewer (the design's words: "majita you've messaged"), and neither has blocked the other.
**FIXES:** L609 (A): the defect above.
**CHECKS RUN:** the new assertions fail on the L609 code (1 of 5, proven by reverting the fix) and pass with it (5/5).
GUARD: `tests/tier1/post-visibility.test.ts` ("only men he has messaged")

## L611 · A22–A24: booking a real expert from his real calendar — 10 Nov 2026 (session C)

MODE: A (`wire.js`, `MockupApp.svelte`; `bookings.ts` server)
AGENTS: 0 (review at the end)
SESSION: 2026-11-10 session C
**BUILT:** `availability()` in `src/lib/server/bookings.ts` and `GET /api/experts/:handle/availability` (signed in; verified experts only, else "no_such_expert", never a demo calendar). A24 for a real expert shows the next five REAL days in South African time (the design's "Mon 15 … Fri 19" were sample dates) and marks a time off when the expert already holds an active session then, or when it is inside the lead time (`nextSlot` would otherwise roll it to next week). Off times use the design's own off style, cannot be picked, and Confirm refuses them; Confirm sends the day the screen showed, which books exactly the moment shown (Tier-1 proves it). After a booking the calendar is read again; a time taken meanwhile says so ("That time was just taken"). A demo expert keeps the design's sample days, and Confirm books nothing (unchanged).
**LIMIT:** experts cannot yet set their own hours (Pro spec P23): every time that is not booked or too soon is offered.
**CHECKS RUN:** RED (Tier-1 5/5 failing with the server code reverted; unit 2 failing), then Tier-1 `booking-availability` 5/5 with booking-times and bookings (15/15); unit 35/35 incl. L405's `book-unavailable`. E2E: end regression.
GUARD: `tests/tier1/booking-availability.test.ts`, `tests/unit/wire-screens.test.ts` ("A24")

## L612 · E4, E5, D1–D3: the in-phone staff views point at the real staff pages — 10 Nov 2026 (session C)

MODE: A (`wire.js`, `MockupApp.svelte`)
AGENTS: 0 (review at the end)
SESSION: 2026-11-10 session C
**BUILT:** a signed-in expert: E4's queue items open `/expert` (the real claim view); E4 "Session" opens the real DM thread of his next confirmed booking (A20: send, block, report are real), or says plainly that the member has not written yet (staff never message first, MDR) or that nothing is booked. A signed-in moderator or admin: D1's counts, D2's queue and its rally approve/decline open `/moderate` (where the decision is made and recorded); D3's escalation opens `/review`. The pages check the role on the server (UI is never access control). Anyone else keeps the design's labelled demo.
**NOT BUILT:** E5's own screen stays the design's sample (its name, time, private note and input are fixed design text: a generator seam, requested from session B). The private session note has no store: it would be clinical-adjacent and needs a design decision.
**CHECKS RUN:** RED (2 failing), then unit 34/34. E2E: end regression.
GUARD: `tests/unit/wire-screens.test.ts` ("Staff views")

## L613 · Firesides: Start a Fireside (N7), rules and pins (MJ-04), the weekly Fireside (N11), silent join and leave — 10 Nov 2026 (session C)

MODE: A (migration 0043, `posts.ts`, `feed.ts`, `room-prefs.ts`, `src/routes/moderate/**`, `wire.js`, `MockupApp.svelte`)
AGENTS: 0 (review at the end)
SESSION: 2026-11-10 session C
**SOURCE:** Screens List v1 N7, MJ-04, N11, A10; operator decisions Δ077 (staff assign a room moderator), Δ138 (life-and-interest names; moderators approve them), H7/H14 (leaving is silent).
**BUILT:** migration `0043_fireside_community.sql` (`fireside_requests`, `room_rules`, `room_pins`, `fireside_rituals`, `rooms.community`; provenance; rollback noted). `src/lib/server/fireside-community.ts`. N7: a member asks (name, purpose, language; the server checks only a name's shape, three open at most); `/moderate` lists requests; a moderator or admin approves (naming the moderator who will hold it, who must have the moderator role) or declines with a note he reads; approval opens a real open room (`c-…`) held by that moderator; he is notified of the decision. The phone: a START ONE pill on the rooms list opens the request form and his requests' status; approved rooms join the design's room list (search, A10, A11, A18, composer). MJ-04: house rules until the room's moderator writes his own; pins (a post of the room or a titled resource, http/https only) by the room's moderator, an admin or a verified expert; `/moderate` "Rooms you hold" edits rules, pins and the weekly Fireside; A10's Resources tab shows them. N11: a weekday, a time (South African time) and three questions; upcoming / live (its hour) / ended; "waits for its moderator" when nobody holds the room. Join and leave notify nobody (Tier-1 proves it). `knownRoom()` finds a community room opened by another process (re-read at most every 5 s).
**NOT BUILT (wait for the operator):** challenges (MJ-25–MJ-29: who may start one is undecided), crews and huddles. The ritual's live thread, "Did that help?" (N11) and the first-join "Got it" (MJ-04) are not built: A10's Resources tab carries the banner and rules.
**FIXES:** L604 (A): the language helpers sat between `wire()`'s JSDoc and the function, so the host lost its types (type ratchet src 220 → 231); moved above the JSDoc (src back to 220).
**CHECKS RUN:** Tier-1 `firesides-community` 7/7 (written first; not run before the module existed) with firesides, reactions-membership, room-prefs, post-visibility, gbv (56/56); with reports and staff-authz and all unit tests: 510/510. Audits run alone: staff-authz, two-queues, no-raw-html, log-scan, secret-scan, no-typed-numbers, token-diff, type-ratchet: PASS. `tests/e2e/screens-firesides.spec.ts` written; runs in the end regression.
GUARD: `tests/tier1/firesides-community.test.ts`, `tests/unit/wire-screens.test.ts` ("Firesides on the phone"), `tests/e2e/screens-firesides.spec.ts`

## L614 · A18: "Let members message me" keeps the design's state — 10 Nov 2026 (session C)

MODE: A (`wire.js`)
AGENTS: 0
SESSION: 2026-11-10 session C
**FOUND BY:** reading session B's `tests/e2e/switch-role.spec.ts` ("A18: the room switches start as the design sets them": true, false, true, true) against L607 before the regression: L607 drew the DM switch OFF. Its line is true as drawn ("Only men you've talked with, always"), so it keeps the design's state; tapping it still saves nothing and says why.
**FIXES:** L607 (A): the defect above.
**CHECKS RUN:** unit 39/39 (two new: signed out true/false/true/true; signed in with his switches loaded, the DM switch stays as drawn).
GUARD: `tests/unit/wire-screens.test.ts` ("A18 as the design draws it"), `tests/e2e/switch-role.spec.ts`

## L615 · The booking spec follows L611's real calendar — 10 Nov 2026 (session C)

MODE: A (`tests/e2e/bookings.spec.ts`, a test of class A code)
AGENTS: 0
SESSION: 2026-11-10 session C
**FOUND BY:** reading the specs L611 touches before the regression: `bookings.spec.ts` expected the design's sample day "Thu 18", which L611 replaced with the expert's real next five days.
**CHANGED (not loosened):** the spec reads the fourth day as the screen shows it, checks its shape (a weekday and a date) and asserts the booking carries exactly that day. The same strictness: the day he saw is the day booked. Everything else unchanged.
**FIXES:** L611 (A): the spec it left stale.
GUARD: `tests/e2e/bookings.spec.ts`

## L616 · Security review of L613: no Trusted post as a pin; experts pin only in open rooms — 10 Nov 2026 (session C)

MODE: A (`src/lib/server/fireside-community.ts`)
AGENTS: 0 (the findings came from the automatic security review of the L613 commit)
SESSION: 2026-11-10 session C
**FOUND BY:** automatic security review of `c41fe8e`: (MEDIUM) a pinned post showed its words to everyone who reads the room, so a Trusted post (L609) could reach men it was not for; (MEDIUM) a verified expert could pin into any room, a sensitive room or a private Fireside included.
**FIXED:** a Trusted post (or a reply) cannot be pinned, and a pin whose post later became Trusted shows nothing; a verified expert pins only in an open-tier room (the room's moderator and admins are unchanged).
**FIXES:** L613 (A): the defects above.
**CHECKS RUN:** the new test fails on the L613 code (1 of 8, proven by reverting the fix) and passes with it (8/8).
GUARD: `tests/tier1/firesides-community.test.ts` ("security review of L613")

## L618 · The class A review of L600–L616: one rule for Trusted posts, and eight fixes — 11 Nov 2026 (session C)

MODE: A
AGENTS: 2 (Agent tool, read-only: one safety and correctness reader, one tests reader)
SESSION: 2026-11-10/11 session C
**REVIEW-FOUND (safety):** (HIGH) migration 0043's CHECK required `decided_by` while the column is ON DELETE SET NULL, so deleting a staff account that had decided a Fireside request failed (s24); (MED) the export (s23) left out his Fireside requests; (MED) a handle such as "constructor" or "__proto__" crashed another man's view of that profile, and A24 for such an expert (lookups by handle read the prototype); (MED) "Mental Health" and "Faith" showed on a man's profile by default, though `config/notifications.v0.json` already never names them; (LOW) room settings could be written for a sensitive room or a Fireside he is not in (and a missing room row was a 500), and stayed after he left; (LOW) an expert-pin rule written for tier only; (LOW) pins unbounded; (LOW) stickers ignored the Trusted rule.
**REVIEW-FOUND (tests):** a Trusted post was guarded on the feed and the room only (reactions, stickers, replies and the rally read it by id); the block was tested one way; the silence tests (notify off, silent join/leave) had no positive control; `held_by` on shared rooms was reset only on the happy path; staff-only decisions tested for members only; `communityRooms` never asserted to exclude Firesides; the sensitive room's `about` untested.
**FIXED:** `src/lib/server/post-access.ts` `trustedSees()`, the ONE Trusted rule, now used by the feed, the room, reactions, stickers, replies and the rally. 0043's CHECK keeps "when and why" (who decided is kept until that staff account is deleted); not yet applied anywhere but test databases, so edited in place. Export carries `firesideRequests`. Own-property lookups in `wire.js`. `neverOnProfile` and `profileRooms` leave out `roomsNeverNamed`. Settings for a sensitive room or a Fireside only for members (else "bad_room", never a 500), removed when he leaves a room or a Fireside. Experts pin only in an open, non-sensitive room. Pins capped at 20. Tests: positive controls with `expect.poll`, `finally` resets, the block both ways, every path by id, expert decisions refused, `communityRooms` and `about` checked.
**NOT CHANGED, flagged:** `operational.reports` (migration 0013) has the same CHECK + SET NULL pattern: deleting a moderator who decided a report should fail the same way. Older code, not session C's; listed for the operator.
**FIXES:** L609, L613, L601, L607, L608 (A): the defects above.
**CHECKS RUN:** RED proven by reverting the code with the new tests in place: 15 failing (Tier-1 and unit); restored: Tier-1 suites for visibility, room settings, Firesides (both), stickers, reactions, rally, rights, GBV, DMs 81/81; with all unit tests 512/512; type-ratchet PASS (src 220, any 18); staff-authz, two-queues, no-raw-html, log-scan PASS.
GUARD: `tests/tier1/post-visibility.test.ts` ("L618"), `tests/tier1/room-prefs.test.ts`, `tests/tier1/firesides-community.test.ts` ("safety review of L616", "pins are capped"), `tests/unit/wire-screens.test.ts` ("handles that are object keys")

## L619 · Regression sc2's three failures: the composer's default audience is the Majita wall; START ONE waits for the session check — 11 Nov 2026 (session C)

MODE: A (`wire.js`, `MockupApp.svelte`)
AGENTS: 0
SESSION: 2026-11-11 session C
**FOUND BY:** full regression `sc2` at `6ffa4b1` (11 Nov 00:43–01:09, alone under the lock): audits **24/24**, Tier-1 + unit **804/804**, Chromium **330/333**. Failed: `rally.spec.ts` and `recovery-feed.spec.ts` (a post shared through the composer did not reach another man's Home) and `screens-firesides.spec.ts` (the request form never opened).
**CAUSE 1:** L609 took the design's "Room. Default." for the composer, but the operator decided on 25 Oct (`operator/OPERATOR_DECISIONS_2026-10-19.md`, "Default audience (A5/MJ-17)"): "posts go to the Majita wall ... He can change it in place". L609 missed that decision. **FIXED:** the composer starts on Public (the wall) and returns to it after each Share; Room and Trusted stay his choice.
**CAUSE 2:** START ONE tapped before the start-up session check answered read him as signed out ("Sign in first"). **FIXED:** it waits for the check, as the other controls do (L302 pattern).
**FIXES:** L609 (A), L613 (A): the defects above.
**CHECKS RUN:** RED (unit: the default test failing), then unit 49/49; under the lock on a fresh production build: rally, recovery-feed, screens-firesides, screens-search, screens-room-settings, screens-stickers, bookings, switch-role, reactions-membership: **22/22** (`scripts/dev/sc619-e2e.log`). A full regression follows.
GUARD: `tests/unit/wire-screens.test.ts` ("the default is the Majita wall"), `tests/e2e/recovery-feed.spec.ts`, `tests/e2e/rally.spec.ts`, `tests/e2e/screens-firesides.spec.ts`

## L365 · DEFECT (security review of the WS6 branch): guard blind to holds in an outage, unlogged queue views, a cut evidence file called complete, forgeable "already over" rows; two ASVS header gaps — 11 Nov 2026

MODE: A (`decrypt-guard.ts`, `experts.ts`, verify page, new `verify-log.ts`, `tools/verify-evidence.mjs`, `hooks.server.ts`, migration 0037). The operator asked to use the resources in `MCSA_All_Repo_and_YouTube_Links.md` that help this workstream, safely and at no cost. Two were used, both read-only and free:
- the Trail of Bits differential-review method: one fresh agent read `3906e55..7a7b0c9` and changed nothing;
- OWASP ASVS 5.0.0 (V3, V8, V11, V14 and V16 read): mapped in `docs/security/ws6-asvs-map.md`.
The three scanners on the list (gitleaks, osv-scanner, semgrep) are not installed; installing them is a download, so it waits for the operator.
AGENTS: 2 (safety and correctness; tests). No skeptics. The builder checked each finding against the code.

**FOUND (differential review, 11 Nov):**
- **F1, medium.** One `try` wrapped every query in the decryption guard. When the audit store failed, the guard said yes to everything: a held account, a second break-glass read of the same ticket during a lockdown, any registration number.
- **F3, low-medium.** After a successful reveal, `/verify` re-rendered the whole queue and logged nothing for it. A reveal posted with no GET first showed every waiting expert, and their "Who has seen my record" stayed empty.
- **F5, low.** `tools/verify-evidence.mjs` ignored `count` and `truncated`, and said "no entry removed" for a file cut at either end.
- **F7, low.** The app's role could INSERT a lockdown that had already ended, or a hold that was already released, skipping the two-admin trigger.

**FOUND (ASVS map):**
- V3.4.6: the JSON API sent no `frame-ancestors`, only the obsolete X-Frame-Options.
- V14.3.2: staff pages, including a revealed registration number, had no `no-store`.

**FIXED:**
- **Guard.** The hold and the lockdown are read from the operational store first, and a known hold refuses whatever the audit store does.
  - Audit store down:
    - a registration number is refused as `unavailable` (503 on /verify);
    - a help request's words still go ahead (CLAUDE.md §2), counted as a fail-open, but this process's own count still holds the account past the rate;
    - this process's own total across accounts still starts the all-staff lockdown;
    - break-glass stays once per ticket per lockdown, from an in-process record.
  - Operational store down: registration is refused; help requests stop at this process's rate; a hold this process has already seen is still honoured.
- **Verify queue.** Every render writes `record.read` for every expert shown. `verify.queue_viewed` is skipped after a successful reveal only when the same verifier opened the queue in the last ten minutes with the same reason.
- **Evidence checker.** It refuses a stated count that does not match the entries, says PARTIAL for a capped export, and prints the first and last chain position and hash. The "removed" claim is gone.
- **Migration 0037.** Triggers make every new lockdown and hold start open.
- **Headers (`hooks.server.ts`).** An answer with no CSP of its own gets `frame-ancestors 'none'`. `/verify`, `/admin`, `/expert`, `/moderate`, `/review` and `/privacy`, and their page data, get `Cache-Control: private, no-store`. /help keeps its own policy and cache.

**REVIEW-FOUND:**
- Safety: 1 important, 4 minor, 2 nits.
  - **Important, fixed:** the operational-down path still had no rate.
  - Fixed: the blind all-staff rule; the reason now has to match in verify-log; the break-glass record is trimmed to the current lockdown.
- Tests: 6 important, 4 minor, 2 nits.
  - Fixed:
    - operational-down cases;
    - "audit back" now resets the process first;
    - registration during a lockdown;
    - break-glass across two lockdowns;
    - a source check that every deciding audit read goes through the test switch;
    - exact `/starts open/` errors and each column on its own;
    - signed-out no-store on every path, with /help and a lookalike as negatives;
    - API 404 and refusals carry frame-ancestors;
    - another verifier, or another reason;
    - the `afterReveal` source pin;
    - a text count;
    - the pinned limit that a cut with the count edited still verifies.
- **Open:**
  - Safety minor 3: in an audit outage each care read still pays one failed query of up to about 8 s inside the per-account queue. No "blind for 10 s" cache yet.
  - Safety nit 6: an operational failure on the `lastEnd` query is counted under the audit label.
  - The in-process records (count, break-glass, known holds) are lost on a restart during an outage.
  - Whether an unlock vote's or a release's admin id is a real admin stays the app's check. Someone who can write SQL as the app role can still forge two votes from made-up ids. This is stated in 0037's header.
  - A file alone cannot show entries cut from its ends.
  - Separate from this unit:
    - The review's F2 (30 help-request reads an hour across all staff starts the lockdown; with fewer than two admins it can never end) is the auditor's ceiling, still OPEN, and needs an operator decision.
    - F4 (a held expert keeps his claims, which nobody else can read) needs a design decision.
    - F6 (the chain hash depends on each session's TimeZone/DateStyle; rows already chained cannot be re-hashed) needs a design decision.
**RED:**
- Run against the code before the fix: 14 failed of 15 (guard-blind, verify-view-log, lockdown-rows, verify-evidence-cut).
- The guard's RED was only "no test switch". Behavioural RED came from three mutations of the fixed guard, each turning its own test red:
  - drop the break-glass record: 1 failed;
  - drop the registration refusal while blind: 1 failed;
  - ignore the operational hold: 2 failed.
**TESTS:**
- Tier-1 and unit, 13 files (guard-blind, verify-view-log, lockdown-rows, verify-evidence-cut, evidence, decrypt-guard, lockdown, verify-reveal, experts, access-log, help-csp, security-console, background-failures): 84 passed, 1 to-do.
- Audits PASS: security-boundary, staff-authz, log-scan, no-raw-html, secret-scan, type-ratchet (back at its baseline), store-isolation, monitor-boundary, two-queues.
- The new e2e cases in `help-csp.spec.ts` run in the next full regression. They are not run yet.
GUARD: `tests/tier1/guard-blind.test.ts`; `tests/tier1/verify-view-log.test.ts`; `tests/tier1/lockdown-rows.test.ts`; `tests/unit/verify-evidence-cut.test.ts`; `tests/e2e/help-csp.spec.ts`

## L620 · A14 header and A18 "Held by": real values for session B's seams (L428) — 11 Nov 2026 (session C)

MODE: A (`wire.js`, `MockupApp.svelte`, `src/routes/api/me/**`)
AGENTS: 0 (session B's two reviewers read the seam contract on their side)
SESSION: 2026-11-11 session C
**FOUND BY:** the operator's walkthrough of the preview (11 Nov): A14 showed the design's "RiseTogether · @rise_bro · here since May 2026 · Gauteng" and A18 "Held by James · Moderator" to a signed-in man. Both are fixed design text: session C asked session B for copy seams, built as L428 (`b8d0741`, `build/showcase`: `profileName`, `profileMeta`, `roomHolderName`, `roomHolderAvatar`).
**BUILT:** signed in, A14's name is his handle and its line "@handle · here since <Month YYYY>" (`/api/me` now returns `joinedAt`; no province: none is collected). A18 shows the room's real holder and his stock picture, or "No moderator yet", no picture (session B's review: '' drops it; never null) and "House rules apply until a moderator holds this room." Signed out the design's words stay (DEMO DATA).
**CHECKS RUN:** RED (4 unit tests failing), then unit 53/53.
GUARD: `tests/unit/wire-screens.test.ts` ("L620")

## L621 · /moderate keeps its logged reason after a decision and confirms it; the request status reads in the page's font — 11 Nov 2026 (session C)

MODE: A (`src/routes/moderate/**`, `MockupApp.svelte`)
AGENTS: 0
SESSION: 2026-11-11 session C
**FOUND BY:** the operator's walkthrough: after approving a Fireside request the page asked "why are you opening this queue?" again and showed nothing (every form but ?/suggest lost the reason, the older ones included); the rules box was cramped; the request status list borrowed the recovery codes' monospace.
**FIXED:** all eight decision forms post to `?why=<the logged reason>&/<action>`, so the queue comes back with a confirmation line (new: Fireside approved/declined, rules, pin, unpin, weekly Fireside); the rules box and day picker span the card in the page's font; the status list has its own plain style.
**CHECKS RUN:** type-ratchet PASS (src 220); unit 489/489. `screens-firesides.spec.ts` gains the moderator leg (approve → confirmation, no "why" prompt, the room open); with reports, rally, switch-role and avatar specs: in the next run.
GUARD: `tests/e2e/screens-firesides.spec.ts` ("L621"), `tests/e2e/reports.spec.ts`
## L428 · Identity seams on A14 and A18 for session C (converter) — 11 Nov 2026 (session B)

MODE: A (generator; 2-agent review)
AGENTS: 2 (correctness reviewer; rules and privacy reviewer)
SESSION: 2026-11-11 session B
**ASKED BY:** session C (requests 6-8, operator walkthrough 11 Nov): A14 and A18 show the design's sample identity ("RiseTogether", "@rise_bro · here since May 2026 · Gauteng", holder "James" and his picture) to a signed-in man. Session C does not edit generators; its wire.js (build/screens L620) supplies the values.
**BUILT:** `tools/convert-mockup.mjs`: copy seams may be scoped to one screen (`screen`, matched exactly once inside it); three `fallback` seams `profileName`, `profileMeta` (A14) and `roomHolderName` (A18, scoped: the bigbro mentor "James" stays); an attribute seam `roomHolderAvatar` on A18's holder picture (`''` drops it). A fallback renders the design's value while wire.js supplies none (undefined or null), so the demo and this branch render byte-for-byte as before; `''` empties or drops.
**REVIEW-FOUND: 3**, fixed: the fallback regex had no leading boundary (now `(?<![\w.$])`); a string replacement would expand `$` patterns in a value (now a function); the null rule was undocumented (now stated beside the seam). For session C (not this branch's code): its wire.js must set `roomHolderAvatar` (`stockAvatar(holder)` or `''`), or James's face stays beside "No moderator yet"; and coerce "none" to `''`, never null. NOT CHANGED, with reason: the picture path is not scheme-checked (it comes from wire.js, never user input; an img src does not run script).
**LIMITS:** on this branch wire.js supplies none of the four, so a signed-in man still sees the sample identity until build/screens L620 is merged (A14 carries the "On the fire" tag, A18 the DEMO DATA chip). The test reads the generated file; a reviewer server-rendered A14/A18 with values and confirmed the rendering and escaping.
**CHECKS RUN:** unit 516/516 (49 files) + identity-seams 6/6; Phone.svelte compiles (34 warnings, same as before); audits 23 of 25 PASS, 2 SKIP (store-isolation, db-grants: no database in this worktree; not green, did not run).
RED: identity-seams failed before the seams (literal `>RiseTogether<`, two `>James<`).
GUARD: `tests/unit/identity-seams.test.ts`

## L429 · The resource list put to use (free, local), review fixes, and the look-check sheet — 11 Nov 2026 (session B)

MODE: B (tools, tests, docs; one generator refactor with identical output)
AGENTS: 1 (Trail of Bits differential-review + ponytail-review over L421–L428, plus the Feaster UX audit rules)
SESSION: 2026-11-11 session B
**OPERATOR:** "safely and securely and without incurring cost make use of all and only the repos and resources in this file that will help with the tasks you have been asked to do" (`Downloads/MCSA_All_Repo_and_YouTube_Links.md`).
**USED (free, nothing installed):** the adopted review skills already in this session (trailofbits `differential-review`, ponytail `ponytail-review`, superpowers); the UX audits in the repo (Feaster: buttons, icons, never cut off; Antonio: the DM header says "Met in a Fireside" without naming it, already true at `src/lib/server/dm.ts:80`); Playwright (adopted) for the sheet; the project's dependency audit: production 0 known vulnerabilities, dev tooling 14 (6 low, 8 moderate, 0 high; the one bundled into the app is a low `cookie` advisory inside SvelteKit: upgrades are the security session's). **NOT USED:** gitleaks, osv-scanner, semgrep, chaos-maker, toxiproxy, impeccable, ui-skills: none is on this laptop, and each needs a download (§12.3 stop, the operator's yes first); the videos themselves (the audits cover them); every Consider / Study only / Don't use entry.
**REVIEW-FOUND: 4**, fixed: (1) the showcase seed never proved the server at `--origin` writes to the demo database it checks: a dev server on that port would have taken three signups and posts. It now stops after the first signup unless that account is in the demo database, and parses the database host instead of pattern-matching it; (2) the converter's plain-region positions (A7, A8, the heavy-day card) went stale after the button pass lengthened the text: recomputed before the gap pass (output byte-identical today); (3) no guard that a 12px uppercase primary label can never be cut off: added; (4) SHOWCASE.md still said the branch had no full regression, and the hub's switch is now described as it is (it ships in every build; 404 unless two server flags are set). NOT CHANGED, with reason: A14/A18 sample identity for a signed-in man (wire.js, session C's L620, not this branch); the text "›" chevron in S1 (the design's existing pattern); "Sharp. Let's set you up" (the mock-up's words; for the operator); Admin_demo reusing Mod_demo's encrypted TOTP (demo only; field encryption without row-bound data predates this range: for the security session).
**LOOK CHECK (step 7):** `docs/design/look-check-2026-11-10/`, six captures at 390 px (Home A4, a Fireside A10, Profile A14; dark and light) from the showcase build e76ef06. The website side is missing: `https://mcsa.space` served a parked Hostinger domain page, so those captures were deleted and the script no longer has a default site.
**CHECKS RUN:** website-components, identity-seams, showcase, seed-showcase-guard 21/21; audits 23 of 25 PASS, 2 SKIP (store-isolation, db-grants: no database in this worktree; not green, did not run). Converter output unchanged (no diff in src/lib/mockup).
RED: seed-showcase-guard failed on the L422 seed (no same-database check, `@localhost:5432` pattern); the no-cut-off test is a new guard on passing code.
GUARD: `tests/unit/seed-showcase-guard.test.ts`, `tests/unit/website-components.test.ts` (never cut off)
## L700 · Website design pass, 5 screens for approval (11 Nov 2026; docs only, no app code)
**Files:** `docs/design/website-pass-2026-11-11/` (index.html, README.md, img/, ref/).
**What:** a plain-HTML proof of Majita + check-in sheet, Rooms, Better Man, You, Settings with the phone-mode switch; each in Best experience and a plain mode; light default, dark ready; a visual-first status-message panel using the app's own strings.
**Operator, 11 Nov (chat):** light default with a ready dark mode; look only from the Manus zip; copy, order and notifications from the existing app; use impeccable, ui-skills, ui-ux-pro-max (cloned to the session scratchpad, read only, nothing installed).
**Checks:** contrast computed per pair, both themes; axe 0 violations light + dark at 320 px; no page overflow or clipped text at 320 px and 1600 px.
**Defects found and fixed in the loop:** avatar stretched over the photo card (selector too broad); "Relationships" clipped at 288 px; title under icon buttons at 288 px; skip link 42 px tall.
GUARD: none possible — design proof only, no app code; the same checks become e2e (axe + 320 px + overflow) when the look rolls into the app.
**Open:** operator yes/changes; Tailwind (§12.3); Caveat Brush as a fourth face; four build-vs-record differences listed on the page.
## L622 · Merge build/showcase (session B, to b8d0741) into build/screens; Fireside requests join "who has seen my record" — 11 Nov 2026 (session C)

MODE: A (merge; `src/routes/moderate/**`, `staff-read.ts`, `access-log.ts`, `fireside-community.ts`)
AGENTS: 0
SESSION: 2026-11-11 session C
**WHY:** session B built session C's A14/A18 identity seams (L428) on `build/showcase`; the merge also brings the website look (L421–L427) and the security branch's L350 staff-read records already merged there.
**CONFLICTS:** `BUILD_LEDGER.md`, `operator/OPERATOR_ANSWERS_2026-11-08.md`: both sides kept (append-only records). `docs/audit/U4-db-grants.md`: generated, theirs (the audit regenerates it). `src/routes/moderate/+page.server.ts`: theirs (L350 staff reads) plus session C's Fireside requests and held rooms. `Phone.svelte` merged cleanly and `npm run convert:mockup` reproduces it exactly.
**ADDED:** a man whose Fireside request is on /moderate sees that read in "who has seen my record" (N33), in plain words ("read your Fireside request, to decide on it"; COPY-UNREVIEWED); the requester's id is used for the record only and stripped before the page.
**CHECKS RUN:** type-ratchet PASS (src 220); unit 582/582; Tier-1 firesides-community, staff-authz, reports, rally, access-log, room-prefs, post-visibility 46/46. A full regression follows.
GUARD: `tests/tier1/access-log.test.ts`, `tests/unit/wire-screens.test.ts` ("L620"); the `Record<Kind, string>` type makes a kind without words a type error

## L623 · A6: an honest success state when a sticker is sent — 11 Nov 2026 (session C)

MODE: B→A (`MockupApp.svelte` is class A)
AGENTS: 0
SESSION: 2026-11-11 session C
**SOURCE:** the operator's resources file (11 Nov, "make use of all and only the repos and resources ... that will help"): the Feaster UX audit's point 4, decided 7 Nov ("Every action gets an honest success state"). A sticker was sent silently.
**BUILT:** "Sticker sent." after the server accepts it (not claimed to be on the post: stickers are not drawn on the post card until session B's seam lands). Failure lines were already there.
**CHECKS RUN:** `screens-stickers.spec.ts` asserts the line; runs in regression sc4.
GUARD: `tests/e2e/screens-stickers.spec.ts`

## L624 · Security review of build/screens (trailofbits differential-review + OWASP ASVS V8): four fixes, and a timing bug — 11 Nov 2026 (session C)

MODE: A (`fireside-community.ts`, `room-prefs.ts`, `notifications.ts`, `posts.ts`, `src/routes/api/**`, `src/routes/moderate/**`, `MockupApp.svelte`)
AGENTS: 1 (Agent tool, read-only; ran the installed trailofbits `differential-review` skill, from the operator's resources file of 11 Nov)
SESSION: 2026-11-11 session C
**REVIEW-FOUND:** (MED) a room opened from a request (e.g. "After the Loss") was named on profiles by default and in notification lines; (LOW-MED) the requester's purpose, a note to staff, became the public description and `/api/rooms/community` needed no sign-in; (LOW) a pinned post's words outlived the author's deletion request; (LOW) the sticker, room-settings and pin write routes had no rate limit (CLAUDE.md §4). (INFO, kept: an expert's taken times are visible to signed-in men, never who booked them.)
**FOUND WHILE FIXING:** right after an approval, posting into the new room could fail for up to 5 s in the same process (`knownRoom` re-reads at most every 5 s and the approval did not tell its own process).
**FIXED:** community rooms are off a profile until he turns "Show this room on my profile" on, and never named in a notification line; the moderator writes the room's public line when approving (required; his purpose stays private; a new field on /moderate); `/api/rooms/community` needs a session (the phone loads it after the session check); a pinned post goes quiet once its author asks for deletion; `limited()` on the three routes (60/10 min, 120/10 min, 30/hour); an approved room is known to its process at once.
**FIXES:** L613, L607, L608 (A): the defects above.
**CHECKS RUN:** RED (3 new Tier-1 failing), then Tier-1 firesides-community, room-prefs, notification-privacy, notifications-learn, firesides, reactions-membership 56/56; unit all green; type-ratchet PASS. `screens-firesides.spec.ts` gains the description field and the signed-out 401.
GUARD: `tests/tier1/firesides-community.test.ts` ("security review"), `tests/e2e/screens-firesides.spec.ts`

## L625 · Sticker counts on each feed post (`p.stickers`), for the redesign session's A4 card — 11 Nov 2026 (session C)

MODE: A (`wire.js`, `src/routes/api/feed/**`)
AGENTS: 0
SESSION: 2026-11-11 session C
**WHY:** agreed with the redesign session (it owns the converter now): it draws stickers on the A4 post card once the view-model carries them.
**BUILT:** `/api/feed` adds `stickers: { label, n }[]` to each post (counts per category from `stickersOn()`, never who sent them; a failure gives none, never a broken feed); `applyFeed` carries it as `p.stickers` on real posts (empty when none); demo posts never have it.
**CHECKS RUN:** RED (unit failing), then `wire-screens` 54/54; type-ratchet PASS; `screens-stickers.spec.ts` asserts the feed's count; runs in sc4.
GUARD: `tests/unit/wire-screens.test.ts` ("L625"), `tests/e2e/screens-stickers.spec.ts`
## L366 · DEFECT (security review F6): the audit chain's hash depended on each database session's time zone — 11 Nov 2026

MODE: A (migration 0038, `security/evidence.ts`). Operator 11 Nov: "for all these, recommend and assume my agreement".
**FOUND:** the chain hashes `at::text`, and Postgres renders a timestamptz in the SESSION's TimeZone. So a writer or checker with another setting (psql, a tool with PGTZ) hashed or re-hashed different text, and an intact chain could read as BROKEN, in `verify_chain` and in an evidence export. Rows already chained cannot be re-hashed.
**FIXED:**
- `audit.compute_chain`, `audit.verify_chain` and a new `audit.chain_at_text` carry their own TimeZone and `DateStyle=ISO`. The zone is the migration session's, i.e. the default the app's sessions hashed under all along, so old rows still verify.
- The export renders times through `chain_at_text`.
- Review fix: the migration checks the chain before and after pinning, and rolls back if the pin would break rows already chained. This is the case where the migration runs under a different zone than the chain was written in.
**REVIEW (2 agents, L366–L369 together):** fixed the before/after check; the time-zone writes now come from UTC and Pacific/Kiritimati; the export's text is the same from every zone; all three pins are identical.
**Open (minor):** a later `CREATE OR REPLACE` of these functions drops the pin silently. Only `tests/tier1/chain-timezone.test.ts` (catalogue check, every regression) would catch it; it is not yet in an audit script.
**RED:** 3 of 3 failed against the code before the fix (behavioural). **TESTS:** chain-timezone, chain-check, evidence, verify-evidence-cut: pass.
GUARD: `tests/tier1/chain-timezone.test.ts`
## L701 · The website look rolled out: light default, phone modes, Best-only photos and handwriting, 20 rebuilt screens — 11 Nov 2026 (website-look session)
**MODE: A** (theme boot script, service worker, crisis-adjacent DM card and tokens are class A; screens are B). Branch claude/website-look; merged build/showcase (L428–L429) and build/screens (L600–L625) before the final regression.
**Operator decisions (11 Nov, in chat; recorded in OPERATOR_DECISIONS "11 Nov — The website look, rolled out" and CLAUDE.md line 72):** light by default with a ready dark mode; design pass approved ("Yes, roll it out"); look only (words, order, notifications, logic as built); cards take the buttons' 3px corners; Caveat Brush in Best experience only (fonts 100 KB in Best, 80 KB kept for the other modes); phone-mode words "true today + Coming"; per-screen text-size rule replaces the 300 floor; installs go-ahead (Caveat Brush file; fontTools in a scratch venv; impeccable installer and Tailwind NOT installed).
**What:** R1 theme flip (theme.js, theme-boot.js, gen-tokens, AccessSettings default/order). R3 phone modes (src/lib/phone-mode.js with BUILT flags; Settings radio group with trade-off and "Coming" lines; status line; Battery saver stills motion). R4 photographs (tools/gen-look-images.mjs with the website's own sharp; 11 slots, 90 KB AVIF; never in server HTML; content-versioned URLs). R5 service worker never precaches /look/; cache-first on demand with an 8 s timeout. R6–R8 converter SCREEN SEAM (A7/A8 refused; fails if a rebuilt screen loses any handler, link or text box) and 20 rebuilt screens in src/lib/screens on a shared kit (src/lib/look). Session C's fields read first (profileName, profileMeta, roomHolderName, roomHolderAvatar with the '' contract, p.stickers). Session B's request: [data-plain] outside the phone takes the plain palette.
**Defects found (quality-gate review BLOCK, regression wl1, own look-check) and fixed:**
- Phone-mode words promised unbuilt saving, sync, freshness and sound.
  GUARD: `tests/unit/phone-mode.test.ts`
- Tab bar (z-index) covered host panels' buttons and the sticker sheet; check-in veil covered the focused help link.
  GUARD: `tests/e2e/look-modes.spec.ts`
- Reset rule `.lk button` overrode the primary button's on-ember text (axe contrast on A25, L2).
  GUARD: `tests/unit/look-kit.test.ts`
- VERIFIED badge and "Words open here" cognac on tan at 4.35:1 in light.
  GUARD: `tests/e2e/look-modes.spec.ts`
- Room's hidden heading moved to a class the text-spacing e2e did not recognise.
  GUARD: `tests/e2e/text-spacing.spec.ts`
- Seam could drop a control silently.
  GUARD: `tools/convert-mockup.mjs`
- Worker test passed on the avatar branch; photo fetch had no timeout; photos could never refresh.
  GUARD: `tests/unit/sw-look-photos.test.ts`
- Help/crisis block inherited the dark colour scheme.
  GUARD: `tests/unit/look-kit.test.ts`
- Reaction buttons squeezed so counts were hidden; "Relationships" clipped at 288 px; title under icon buttons.
  GUARD: `tests/e2e/look-modes.spec.ts`
- A18 avatar `||` would show the design face beside "No moderator yet" (session C).
  GUARD: `tests/unit/look-kit.test.ts`
- Ledger entry D-WP1 not an L-number, so the ratchet folded it into L427.
  GUARD: `scripts/audit/ratchet.mjs`
- Lock left held 09:36–14:05 after a session restart; two unit runs overlapped another session's lock.
  GUARD: none possible — the heavy lock lives outside the repo; process fix: the lock is now taken only inside a wrapper that removes it on exit (scratch scripts wl-vitest.sh / wl-regress-queued.sh); reported to sessions A, B, C and the evidence pack.
**Not built / not claimed:** Offline-ready's wider saving and Battery saver's sync-on-open (shown as "Coming"); 19 screens still generated (A0–A3, A5, A6, A12, A13, S2, E1–E5, D1–D3, map); native and staff pages not restyled; the full gallery; real-phone, TalkBack and large-font checks.
## L311 · Why "I'm not safe" was over its 200 ms budget, and the fix: HELP's text is laid out once while the phone is idle — 11 Nov 2026

MODE: A (crisis path: `src/lib/MockupApp.svelte`; the latency spec)
AGENTS: 2 (the operator's class A rule: crisis safety with ponytail-review, differential-review and sharp-edges, 124,601 tokens; tests, 116,236 tokens). The builder checked each finding against the code.
SESSION: session A (second, continuing workstream 1)
**FOUND (L308's open item):** a profile of the tap at 4× CPU, signed out, on an unminified build (`scripts/dev/a311-profile.log`, `a311-trace.log`):
- Event Timing split: input delay 7–31 ms, the tap's own code **3–7 ms**, then 140–419 ms until the next paint.
- A Chrome trace of that wait: layout, and inside it `ShapeTextIncludingFirstLine` (text shaping) 107–246 ms. No font loads, no image decodes, no unusual characters: HELP simply has more text than A7 (824 characters against 144) at sizes and weights the page has not used yet, so nothing is cached.
- The first suspect, the C1 screen-change `shell.focus()` (198 ms in one profile), was only where that layout happened: moving the focus after the paint made nothing faster (`a311-ab1.log`). Left unchanged.
- With HELP opened once before, the same tap fell from a 396 to a 116 ms median (`a311-warm.log`).
**BUILT:** `warmHelpText()`: once per page, when the phone is idle (`requestIdleCallback`, no deadline; Safari, which lacks it, after 2 s) and he is not on HELP, HELP's own text (`v.lines` after the label and withdrawal overrides, the heading, the language chips, the ask-now copy), in HELP's own sizes and weights, is laid out off-screen and removed in the same task: `aria-hidden`, `inert`, `visibility:hidden`, height 0, plain divs only. It is never painted, focusable or read out, and no number is typed. The numbers never wait for it; if it never runs, HELP is as before. A marker (`data-help-warm="done"` on `<html>`) is for the tests only.
**MEASURED (same sitting, interleaved, 10 runs each, `a311-ab3.log`):** cold 172 ms median (3/10 over 200); HELP opened first 84 (0/10); **this warm-up 100 (0/10)**. It warms the layout, not the drawing; the layout was the bulk.
REVIEW-FOUND: no blocker. 8 acted on, 3 recorded.
- Code: the `inert` attribute itself (the property alone proves nothing where inert is unsupported); the 3 s deadline dropped, so a phone that is never idle is never made to do it.
- Tests: the warm-up must be proven to LAY OUT the text (every row measured while attached, width above 0) in HELP's own font; its numbers must EQUAL HELP's rows (both ways, so a stale or withdrawn number fails), not merely be contained; the HELP and once-per-page cases now hold the idle callback and run it themselves (no timing); a new latency test, same 200 ms budget, taps after the warm-up. **The original cold latency test is unchanged.**
- Mutation check: the box set to `display:none` fails the spec ("laid out, not display:none", `a311-mut-e2e.log`).
- Recorded: (1) a tap that lands while the warm-up runs waits for it once, up to its length (at 4× CPU, the same 100–250 ms). A tap to the numbers then reuses its work, so it is never slower than before L311; other taps can be, once per page. (2) A tap in the first moment, before the phone has been idle, still pays the cold cost: the cold test reports it. (3) The warm-up copies HELP's styles in a second place: if HELP's sizes change, the font check catches a font change but not a size change.
RED: on the unchanged build, the spec's first test failed ("the warm-up ran", `a311-red-e2e.log`); the HELP test passed both ways, as it should.
**TESTS:** `tests/e2e/help-warm.spec.ts` 3/3 and `interaction-latency.spec.ts` 3/3 (`a311-green2-e2e.log`); with help-not-safe, crisis-path, crisis-retry, offline-session-hint, offline-cold-open, a11y and scan-steps: 127 passed, 1 timeout (`a311-green3-e2e.log`). The one failure — offline-session-hint "the kept copy is sent as his" — hit the 120 s test timeout on its FIRST `/api/me` wait, under the whole batch plus two other sessions loading the machine; nothing the warm-up touches. Run alone it is 9/9, that test in 8.5 s (`a311-reflake-e2e.log`): a load flake, not a regression.
**NOT TESTED:** Firefox and the WebKit projects (WebKit takes the 2 s path); a real phone, where text shaping costs differently. The figures are a lab stand-in (CLAUDE.md §7).
**REGRESSION:** none yet for L311: one thorough full regression after the building (operator, 10 Nov).
GUARD: `tests/e2e/help-warm.spec.ts`; `tests/e2e/interaction-latency.spec.ts` (the after-warm-up test)

## L312 · #44 the care thread, loop 1 (server): his own consented "I'm not safe" opens a thread; the live claiming expert reads and answers it, sealed — 20 Nov 2026

MODE: A (crisis path, clinical store: migration 0044, `src/lib/server/care.ts`, `crypto.ts`, `triage.ts`, `rights.ts`)
AGENTS: quality-gate (light: 3 lenses, a skeptic per finding; 6 agents). Gate result: BLOCK; every finding fixed below, then re-verified.
SESSION: session A (continuing workstream 1)
**SOURCE:** worklist #44 / A1-13 / AMENDMENT_02 item 11; F-008 brief ("staff never initiate"). Advisor-reviewed before build. Operator's pick in this chat (20 Nov).
**SHAPE:**
- A thread opens ONLY for his own consented Tier-1 "I'm not safe": source 'help', hint 'not_safe' (now kept on the ticket's 'created' event meta), raised_by him. Not for "someone else is in danger" (also Tier 1), not for an anonymous ticket, not for a malformed id. Staff never initiate.
- The expert is the ticket's LIVE `claimed_by`, read every time: a lapsed lease is refused, a backup who claims is allowed (ST5 reused). His reply renews his lease as 'still_with_him' progress, so the man is never handed on mid-conversation ⟦CLINICIAN-UNSIGNED: whether a reply counts as contact⟧.
- Bodies sealed app-side with a new v2-only purpose `care.message.content` (rowRef = the message id, made before the insert). open() never tries the unbound v1 reader for it (crypto.ts's own rule for a new purpose).
- A post and a read each write exactly one audit event (ids, role, count; a read also its reason, the §2 checkpoint); never a body. Over 2000 characters is refused, never cut. An optional clientRef makes a repeat one message.
**BUILT:** `0044_care_thread.sql` (`clinical.care_messages`, FK `ON DELETE CASCADE` from the ticket, provenance columns, unique client_ref; 0044 clears every sibling branch); `care.ts`; one purpose in `crypto.ts` + the v2-only set; one key (`hint`) in `triage.ts`'s created meta; `rights.ts` s23 export = the whole thread of each ticket he raised, by role ('you' / 'the on-call expert'), never the expert's identity ⟦LAWYER: s23 scope of a counsellor's replies⟧; retention `care: null` (OPEN); clinician file §3.5; STPA UCA-25/UCA-26.
**GATE FINDINGS → FIXED:** (blocker) the pinned purpose-list test not updated → updated deliberately, plus a test that a v1 value never opens under the new purpose; (blocker) the new purpose still fell back to v1 → v2-only set; silent truncation → refused 'too_long'; export held only his lines while promising "everything" → whole thread by role; no s23/s24 test for the thread → both added (s24 by direct DB read, the expert's reply included); no reason-required test → added, with the reason in the audit; post unaudited → `clinical.care_posted`; any Tier-1 opened a thread → own not_safe only; reply did not renew the lease → renews; no UUID guard → added; no repeat key → clientRef; missing tests (he reads his own thread, empty refused) → added.
**ALSO FIXED HERE (L311 defect, found by `type-ratchet`):** L311's `warmHelpText` added one svelte-check error (`shell.appendChild` on a `$state(null)` typed never); cast added, src back to 220. L311's commit had not run the type audit. GUARD: `scripts/audit/type-ratchet.mjs`.
RED: with `participantRole` forced to null, the spec failed 4 of 8 (`scripts/dev/a312-red-mut.log`).
**TESTS / AUDITS (after the gate fixes, under the lock, 22:35):** care-thread + mcs2-format + rights-checkin 62/62 (`a312-green2.log`); two more mutations caught — the own-not_safe gate dropped, and the v1 carve-out emptied — 2 failed (`a312-mut2.log`); full Tier-1 + unit **516/516** (`a312-tier1b.log`); audits PASS: store-isolation, db-grants (U4 regenerated: `clinical.care_messages` for the clinical role only), log-scan, secret-scan, no-raw-html, no-typed-numbers, ai-boundary, staff-authz, type-ratchet (src 220), stpa-trace (26 UCAs), ratchet. No e2e: server-only loop. The first GREEN (21:57) overlapped session L's lock (my wait loop fell through); every result above is from runs under the lock.
**NOT IN THIS LOOP:** the ask-first invite nudge (behind `inviteEnabled`, F-008), routes and UI, read receipts, 'Seen by a counsellor'. **MERGE NOTES:** `crypto.ts` (WS6 L367 edits it), `triage.ts` (one meta key), the s23 export (session B also adds to it: additive), migration 0044 (session B renumbers its own).
**REGRESSION:** none yet; one thorough regression at the end (operator).
GUARD: `tests/tier1/care-thread.test.ts`; `tests/tier1/rights-checkin.test.ts` (s23/s24 care thread); `tests/tier1/mcs2-format.test.ts` (purpose list, v1 carve-out); `docs/safety/stpa-crisis-path.md` UCA-25/26 via `scripts/audit/stpa-trace.mjs`

## L314 · INCIDENT (process): a heavy run while another session held the shared lock, by a prefix match — 20 Nov 2026

MODE: C (a dev helper and its test; no app code)
AGENTS: 0
SESSION: session A (continuing workstream 1)
**WHAT HAPPENED:** during L313, my lock wait decided it held `mcsa-heavy.lock` by comparing only the prefix "session A". WS6's lock text ("session A (WS6), … FINAL REGRESSION") starts the same, so at ~23:07–23:08:30 my script ran `reset_db` on `mcsa_r1_test` and one Tier-1 file twice during WS6's final regression. WS6's lock file was not touched. WS6 reports its regression uses `mcsa_sa6_test`, so its schema was never touched; the effect was extra CPU and RAM during its Tier-1 phase, which passed (632). Reported to WS6 and the supervisor at once.
**EARLIER, SAME SESSION (21:57):** a lock wait that fell through after its timeout and ran a 2-second vitest unlocked, during session L's lock (different database). Same class of fault: running heavy work without proving the lock is ours.
**ALSO:** the new helper's own unit test ran twice without the lock (about 1 s each, no database).
**FIXED:**
- `scripts/dev/heavy-lock.sh`: ownership is an exact, unique token written into the lock. `lock_acquire` returns non-zero and runs nothing when it cannot take the lock (no fall-through). `lock_release` removes only a lock carrying our token.
- My runs move to a database of my own, `mcsa_sa1_test` (supervisor, 20 Nov), so no other session's reset can touch mine, and mine can touch no one's.
GUARD: `tests/unit/heavy-lock.test.ts` (a lock whose text shares the prefix is not ours: not acquired, not held, not released; a second acquirer never takes or releases a held lock)
## L626 · Two gaps from the operator's screenshots: demo experts listed on A22; A18 in a sensitive room he is not in — 11 Nov 2026 (session C)

## L367 · HARDENING (semgrep p/nodejs gcm-no-tag-length): one AES-GCM decipher did not state its tag length — 11 Nov 2026

MODE: A (`src/lib/server/crypto.ts`). Found by semgrep 1.182.1, installed on the operator's go-ahead (11 Nov). The scanners on the WS6 branch found:
- semgrep: this one finding in 195 files.
- gitleaks: no real secret.
- osv-scanner: 15 advisories, all in dev dependencies. Two of them sit in the built server:
  - SvelteKit's redirect via enhanced forms is fixed only in Kit 3.0.0. That is a major upgrade, a §12.3 stop, and the operator's call.
  - cookie 0.6.0: the app's cookie names are fixed constants.
- Triage is in `side-session-notes/.../SECURITY-SCANNERS-installed-11Nov.md`.
**FOUND:** `openV2` called `createDecipheriv('aes-256-gcm', ...)` with no `authTagLength`. The code sliced exactly 16 bytes, so a short tag could not pass today.
**FIXED:** `{ authTagLength: TAG_BYTES }`. Node now refuses any other tag length itself.
**REVIEW:** both decipher sites pass it (safety reviewer). Open nit: the guard is a source check, not a truncated-tag behaviour test.
**TESTS:** gcm-tag-length, mcs2-format, crisis-spine: pass.
GUARD: `tests/unit/gcm-tag-length.test.ts`

## L368 · DEFECT (security review F2 + F4): the automatic lockdown counted re-reads and could start one nobody could end; a held expert's claimed ticket could be read by no one — 11 Nov 2026

MODE: A (`decrypt-guard.ts`, `security/lockdown.ts`, `triage.ts`, `expert/+page.server.ts`; crisis path). Operator 11 Nov: "for all these, recommend and assume my agreement".

**FOUND:**
- **F2.** 30 help-request READS an hour across all staff started a lockdown, so an expert re-reading his own claimed ticket counted again. A lockdown ends only when two different admins agree, so with fewer than two admins it could never end, and every expert would lose his claimed tickets' words for good.
- **F4.** A held expert kept his claim but could not read it. No one else could read it either ("claim the ticket first"), and recording contact renewed his lease.

**FIXED:**
- **F2:**
  - The all-staff rule counts DISTINCT help requests. A read with no ticket counts on its own. While the audit store is down, this process's own count is distinct too.
  - With fewer than two admins able to vote (two-factor enrolled, not on the way to deletion), the rule starts no lockdown. It logs `lockdown.not_started` and an error line instead, at most once in ten minutes.
  - The ceiling itself stays the auditor's (OPEN).
- **F4:**
  - When the guard refuses a held expert, his claimed ticket goes back to the queue as a lapsed lease does:
    - claim cleared, new alert round;
    - Tier 1 goes to fallback at once (backup roster); other tiers go to open;
    - the same audit entries as the sweep, with the reason `held`;
    - it is shown in his own "returned" list.
  - It never happens mid-contact: if he has already read the ticket or recorded contact on this claim, the claim stays his.
  - While held, he cannot re-claim a ticket handed back from him. Each loop would restart the alerts. Other tickets he may still claim (L352).

**REVIEW (2 agents):** safety 4 important, 4 minor, 2 nits; tests 7 important, 3 minor, 1 nit.
- Fixed:
  - the re-claim loop;
  - no hand-back mid-contact;
  - two-factor in the admin count;
  - the sweep's audit entries;
  - a Tier-1-only log count;
  - the e2e asserts the hand-back's message and the database row;
  - a non-Tier-1 hand-back;
  - a race with the sweep (returned exactly once);
  - the real admin-count query;
  - reads with no ticket;
  - the blind rule counts distinct help requests;
  - "not started" is said again after ten minutes;
  - test tickets closed afterwards.
- **Open:**
  - A held expert who claims a NEW ticket and never opens it keeps it for the lease (600 s). Recording contact still renews it. Refusing claims or progress to held accounts would change the L352 design ("the hold stops reading only"): the operator's call.
  - A manual lockdown with fewer than two admins is still allowed and could not end.
  - A race-only copy nit: if the sweep returned the ticket first, he is told to "ask another professional".

**RED:**
- Before the fix, 8 of 8 new tests failed. Only the source check was a behavioural RED; the rest failed on a missing function.
- The review's added cases are behavioural: real admin count, distinct counting, mid-contact, non-Tier-1, race.

**TESTS:** the 21 touched Tier-1 and unit files pass: 171 tests and 1 to-do. Audits pass: security-boundary, staff-authz, log-scan, no-raw-html, secret-scan, store-isolation, monitor-boundary, two-queues, type-ratchet. The e2e change in admin-decrypt.spec runs in the next full regression.
GUARD: `tests/tier1/lockdown-rule.test.ts`; `tests/tier1/held-handback.test.ts`; `tests/tier1/guard-blind.test.ts`; `tests/e2e/admin-decrypt.spec.ts`

## L369 · DEFECT (found by session C): a staff account that had decided a report or verified an expert could not be deleted (POPIA s24) — 11 Nov 2026

MODE: A (migration 0039; deletion path). Operator 11 Nov: "for all these, recommend and assume my agreement".
**FOUND:**
- `operational.reports.decided_by` (0013) is `ON DELETE SET NULL`, but a CHECK required it once decided.
- `operational.verification_decisions.decided_by` (0015) is `ON DELETE SET NULL` and `NOT NULL`. WS6 found this one while checking session C's report.
- Either way, the deletion sweep's DELETE of such a moderator failed, and his identity link stayed.
**FIXED (0039):**
- A decision keeps what, when and why.
- WHO is required when the decision is MADE: on INSERT, and on any change of status or decision time, by trigger. It becomes empty only when that person is deleted.
- Review fix: the app role may no longer UPDATE or DELETE a verification decision. It could have blanked out who decided, and the app only inserts and reads them. The cascades run as the table owner and still work.
- No other SET NULL plus NOT NULL pair remains (the safety reviewer checked 0019 and 0023).
**REVIEW:** fixed the re-decide hole (a report whose decider was deleted could be changed with no one named) and the reopen-then-decide case. Cleanup is asserted.
**RED:** 2 of 2 failed before the fix (behavioural: the sweep could not delete him). **TESTS:** staff-deletion (4), experts, rights-checkin: pass. U4 grants matrix regenerated.
GUARD: `tests/tier1/staff-deletion.test.ts`

## L370 · DEMO SCREENS (operator "demo everything", relayed by session B): two security features that had no UI — 11 Nov 2026

MODE: additive UI (new `src/lib/evidence-check.js`, `src/routes/admin/security/verify/`, `+page.svelte`/`+page.server.ts` on /admin/security, `tools/verify-evidence.mjs`). Operator wants every built feature demoable. HONESTY: no 2-agent review and no behavioural RED on this unit — it adds screens over logic already guarded by L365–L369; it got the advisor review (20 Nov, below), the fast audits, the equivalence unit test, and the deferred e2e+axe.
**BUILT:**
- **"Check an evidence file"** (/admin/security/verify, admins only, second factor first): the exported audit evidence file is checked IN THE ADMIN'S BROWSER with Web Crypto — it is never uploaded (it holds pseudonymous ids and staff's typed reasons). A whole file says Verified with both chain ends; a changed entry says Broken at its position; a cut count or a wrong format is refused.
- **Lockdown readiness** on /admin/security: when fewer than two admins could end a lockdown, a notice says the fixed rule will not start one and a hand-started one could not be ended (L368); and it shows when the rule last declined to start one.
**SHARED RULES:** `src/lib/evidence-check.js` holds the check rules once; the command line (`tools/verify-evidence.mjs`, Node crypto) and the browser page (Web Crypto) both use them, so they can never drift. Neither hashes its own way — each uses its platform's SHA-256 (CLAUDE.md §4).
**TESTS:**
- `tests/unit/evidence-check.test.ts`: the command line and the browser give the SAME answer on nine kinds of file (whole, capped, changed, cut-middle, reordered, count-edited, empty, wrong-format, bad-hex). Equivalence, not two copies.
- `tests/tier1/lockdown-rule.test.ts`: `lockdownReadiness` returns the admin count and the last "not started" time.
- Fast audits PASS: no-raw-html, token-diff, log-scan, secret-scan, security-boundary, staff-authz (now 20 staff routes).
**DEFERRED to the single final regression (RAM-critical, browser needed):** `tests/e2e/admin-evidence-ui.spec.ts` (export → check in browser → tamper → broken) and axe at 320 px on /admin/security/verify (it is in ADMIN_TARGETS, so the a11y spec covers it).

**ADVISOR REVIEW (20 Nov) — corrections made before the tip was cited:**
- **L368 e2e was wrong (correctness):** `tests/e2e/admin-decrypt.spec.ts` asserted the ticket was handed back after a refused *second* read. But the expert had already read it once on that claim ("first contact"), so the L368 mid-contact guard correctly KEEPS his claim. Assertions corrected: the claim stays his (`status 'claimed'`, `claimed_by` = him), and the body does not say "gone back to the queue". The hand-back-to-queue path (held before any read) stays covered by `tests/tier1/held-handback.test.ts`.
- **Stale wording:** `tools/verify-evidence.mjs` header and the ASVS map said "without the app / no dependency"; now that the tool shares `src/lib/evidence-check.js`, both say "no npm dependency; shares one rule module; still runs with no server or database".
- **Author email:** L370 re-committed under uchirai.govere@gmail.com to match L365–L369 (the branch already mixes earlier emails).
GUARD: `tests/unit/evidence-check.test.ts`; `tests/e2e/admin-evidence-ui.spec.ts`; `tests/tier1/held-handback.test.ts`
## L429 · The resource list put to use (free, local), review fixes, and the look-check sheet — 11 Nov 2026 (session B)

MODE: B (tools, tests, docs; one generator refactor with identical output)
AGENTS: 1 (Trail of Bits differential-review + ponytail-review over L421–L428, plus the Feaster UX audit rules)
SESSION: 2026-11-11 session B
**OPERATOR:** "safely and securely and without incurring cost make use of all and only the repos and resources in this file that will help with the tasks you have been asked to do" (`Downloads/MCSA_All_Repo_and_YouTube_Links.md`).
**USED (free, nothing installed):** the adopted review skills already in this session (trailofbits `differential-review`, ponytail `ponytail-review`, superpowers); the UX audits in the repo (Feaster: buttons, icons, never cut off; Antonio: the DM header says "Met in a Fireside" without naming it, already true at `src/lib/server/dm.ts:80`); Playwright (adopted) for the sheet; the project's dependency audit: production 0 known vulnerabilities, dev tooling 14 (6 low, 8 moderate, 0 high; the one bundled into the app is a low `cookie` advisory inside SvelteKit: upgrades are the security session's). **NOT USED:** gitleaks, osv-scanner, semgrep, chaos-maker, toxiproxy, impeccable, ui-skills: none is on this laptop, and each needs a download (§12.3 stop, the operator's yes first); the videos themselves (the audits cover them); every Consider / Study only / Don't use entry.
**REVIEW-FOUND: 4**, fixed: (1) the showcase seed never proved the server at `--origin` writes to the demo database it checks: a dev server on that port would have taken three signups and posts. It now stops after the first signup unless that account is in the demo database, and parses the database host instead of pattern-matching it; (2) the converter's plain-region positions (A7, A8, the heavy-day card) went stale after the button pass lengthened the text: recomputed before the gap pass (output byte-identical today); (3) no guard that a 12px uppercase primary label can never be cut off: added; (4) SHOWCASE.md still said the branch had no full regression, and the hub's switch is now described as it is (it ships in every build; 404 unless two server flags are set). NOT CHANGED, with reason: A14/A18 sample identity for a signed-in man (wire.js, session C's L620, not this branch); the text "›" chevron in S1 (the design's existing pattern); "Sharp. Let's set you up" (the mock-up's words; for the operator); Admin_demo reusing Mod_demo's encrypted TOTP (demo only; field encryption without row-bound data predates this range: for the security session).
**LOOK CHECK (step 7):** `docs/design/look-check-2026-11-10/`, six captures at 390 px (Home A4, a Fireside A10, Profile A14; dark and light) from the showcase build e76ef06. The website side is missing: `https://mcsa.space` served a parked Hostinger domain page, so those captures were deleted and the script no longer has a default site.
**CHECKS RUN:** website-components, identity-seams, showcase, seed-showcase-guard 21/21; audits 23 of 25 PASS, 2 SKIP (store-isolation, db-grants: no database in this worktree; not green, did not run). Converter output unchanged (no diff in src/lib/mockup).
RED: seed-showcase-guard failed on the L422 seed (no same-database check, `@localhost:5432` pattern); the no-cut-off test is a new guard on passing code.
GUARD: `tests/unit/seed-showcase-guard.test.ts`, `tests/unit/website-components.test.ts` (never cut off)
MODE: A (`src/routes/api/rooms/[id]/about/+server.ts`, new `src/lib/server/room-access.ts`)
AGENTS: 1 (the advisor's review of the session, read-only)
SESSION: 2026-11-20 session C
**FOUND BY:** advisor review: design rooms get their `operational.rooms` row lazily (on the first post or join), so L629's `cfg.sensitive || tier !== 'open'` treated an unknown tier as non-open: `GET /api/rooms/money/about` returned 404 to everyone on a fresh database, and A18 then said "shown to its members" for an open room (`screens-firesides.spec.ts` would have failed in the final regression).
**FIXED:** `membersOnly(cfg, tier)`: members only when sensitive, or when the tier is known and not open.
**FIXES:** L629 (A): the defect above.
**CHECKS RUN:** RED (module missing), then `tests/unit/about-access.test.ts` 4/4 (unknown tier on an open room is not walled; sensitive always; a known non-open tier always); type-ratchet, no-raw-html, log-scan, secret-scan, staff-authz PASS. E2E in the final regression.
GUARD: `tests/unit/about-access.test.ts`, `tests/e2e/screens-firesides.spec.ts`

## L430 · Better Man → Journal: private, encrypted on the phone, works offline, nothing sent (N119) — 11 Nov 2026 (session B)

MODE: A (service worker kept-pages; on-phone encrypted store; 2-agent review)
AGENTS: 2 (correctness/security; rules, accessibility and UX)
SESSION: 2026-11-11 session B
**OPERATOR:** "focus more on the functionality of the sections you were tasked with" (11 Nov); the UI sessions carry the look.
**SPEC:** `handoff/docs/claude/MCSA_Better_Me_Journal_SMART_v1.md` §4; screen N119.
**BUILT:** `/journal` (native page, help first): optional fixed prompts; "Save to this phone"; entries AES-GCM encrypted in IndexedDB under a non-extractable key (`src/lib/private-store.js`, the offline queue's method, its own database); newest first; delete one or all (each asks first); export to a text file; "Leave now" quick exit; the composer's lexicon pre-sort (the same ⟦CLINICIAN-UNSIGNED⟧ list, no AI) shows "Heavy day? Help is here" on his phone only, and the result carries no category, so nothing about a match is kept, sent or logged; told plainly on the page every time. Kept by the service worker for a cold open with no signal (`/journal` added to PRECACHED_PAGES and KEPT_PAGE). A localStorage marker: after the log-out wipe (which clears localStorage) the journal deletes itself before anything is shown. Copy in `config/journal.v0.json`, ⟦COPY-UNREVIEWED⟧.
**REVIEW-FOUND: 15**, fixed: the delete reported success when the browser blocked or refused it (now true/false, and other tabs close their connection on a version change); two tabs opening at once could wipe a fresh journal (the wipe now needs a different marker, not a missing one); a connection left open on an error; the export link revoked after 1 s and never attached (now attached, revoked after 30 s, honest "should download now"); the privacy note said "locked" with no PIN (now "stored encrypted") and never said the phone checks his words (now said); no quick exit (added "Leave now"); focus fell to the page body after delete/confirm (now moved to the question, then back); no saving state and double saves (button disabled, "Saving…"); repeat status lines not re-announced; the help card not announced (the status says "A help card is below"); identical "Delete this entry" names (now with the date); empty-save error not tied to the box (aria-invalid, aria-describedby); small footer links (48px); backup state invisible (now "Backup: off"); e2e checks widened (whole stored row, any request carrying his words). NOT CHANGED, with reason: the explicit log-out wipe is one line in `MockupApp.svelte` (`await wipeAllPrivate()` in wipeDevice), session C's file: session C adds it after this merges, with a test (until then the marker deletes it on the next open, before anything is shown); the heavy-day card's fixed plain palette outside `.phone` is a tokens change: the redesign session builds it (until then: system font, high contrast, no photo, the page's own ink/white); the PIN lock (spec "PIN or quick exit": the quick exit is built).
RED: tests/unit/journal.test.ts failed before src/lib/journal.js existed.
GUARD: `tests/unit/journal.test.ts`, `tests/e2e/journal.spec.ts`, `tests/unit/sw-kept-pages.test.ts`, `tests/unit/recovered-batch-2.test.ts`

## L431 · Better Man → My goals: a goal, an if-then step, Done / Not today, days you showed up (N91/N92) — 11 Nov 2026 (session B)

MODE: A (shared encrypted store refactor; service worker; 2-agent review)
AGENTS: 2 (correctness and the store; rules, accessibility and UX)
SESSION: 2026-11-11 session B
**SPEC:** `handoff/docs/claude/MCSA_Brotherhood_Growth_Spec_v1.md` §3 (and 19 Oct updates), Better Man Excellence §3 and §7; screens N91, N92.
**BUILT:** `/goals` (native page, help first): a theme (four, from the spec) and a goal in his own words or a starter (the spec's examples, ⟦COPY-UNREVIEWED⟧; "One alcohol-free day a week" marked ⟦CLINICIAN-UNSIGNED⟧; Money & hustle says "Not financial advice"); the next tiny step as an if-then plan ("When ___, I will ___."); Done today / Not today, one answer per day, nothing resets, no run counts and no loss language; "days you showed up"; change the step; pause and pick up again; delete (asks first); the Sunday look-back (two questions, 30 seconds; the latest is shown). Encrypted on the phone in its own database through the same store as the journal (refactored into `src/lib/private-store.js`, `privateStore(name)`); every change is made to the goal as stored now, never from a copy the page loaded earlier, and never re-creates a deleted goal. Kept for a cold open (`/goals` in the service worker's lists). What is not built is listed in `config/goals.v0.json` and named on the page.
**REVIEW-FOUND: 16**, fixed: a page left open past midnight showed the old day (today is re-read on load and when he comes back); a stale tab overwrote another tab's answers and could re-create a deleted goal (update from what is stored now; refuse if gone); a failed step edit closed the form and lost his words (closes only after the save); double taps saved two look-backs; an empty look-back hid the prompt; no length cap; focus fell to the body when Done/Not today were disabled while saving (no longer disabled; focus returns to the pressed button); unreadable goals vanished silently (counted); the money label; the alcohol starter unmarked; the not-built list incomplete (person check-in, day 3/7/14 touchpoints, lesson-to-step, Home card, scam lesson, crew starter, past look-backs); the page named only two of them; aria-label on a paragraph; form errors not tied to the inputs; the edit form unnamed; Done/Not today not tied to their goal (aria-describedby); focus on a legend (now the form's heading); e2e: cross-store log-out (journal opened first) and a two-tab change added. NOT CHANGED, with reason: Done/Not today stay toggle buttons with aria-pressed (a radio pair would read as a form choice, not an action that saves); the explicit log-out wipe (session C, as L430).
RED: tests/unit/goals.test.ts failed before src/lib/goals.js existed.
GUARD: `tests/unit/goals.test.ts`, `tests/e2e/goals.spec.ts`
**L430-L431 CHECKS RUN:** unit journal 9/9, goals 14/14, sw-kept-pages 6/6 (32 with the store tests); type-ratchet PASS (src 220, any 18); no-raw-html, token-diff, log-scan, secret-scan, no-typed-numbers PASS; gitleaks (installed 11 Nov by session A): no new finding. **NOT RUN YET:** `tests/e2e/journal.spec.ts` and `tests/e2e/goals.spec.ts` (14 tests) and the axe sweep of /journal and /goals. One run at 15:12 was cut by the laptop shutting down (worker exit 0xC0000142, no test reached); the operator then asked (11 Nov evening) for ONE thorough regression at the end of all the work, so they run there. Not claimed as passing until then.

## L432 · Admin home (/admin): one place for the admin tools — 20 Nov 2026 (session B)

MODE: B (new native route; no shared files)
SESSION: 2026-11-20 session B
**OPERATOR (11 Nov):** "screens for admin … everything should have a UI"; proposal board docs/design/ui-proposal-2026-11-11 approved ("Yes, build all incl. grootman").
**BUILT:** `src/routes/admin/+page.server.ts` (admin-only, server-side; no-store) and `+page.svelte` in the website look (generated --w-*/--t-* tokens, the three fonts, `.adm-` prefixes; switched to the redesign session's `.lk-` classes on the final merge). Rows link the tools that already work on this branch: audit chain, decryption monitor (live: reads today, holds), security console, experts waiting (live count, /verify). Counts and states only. "Check an evidence file" (/admin/security/verify) is session A's uncommitted L370: they add the row with it. Fireside requests stay on /moderate (moderator work).
**CHECKS:** unit admin-home 5/5; axe /admin (signed in) in a11y.spec; type ratchet at baseline.
GUARD: `tests/unit/admin-home.test.ts`

## L433 · Grootman (mentorship) and opt-in goal co-signing — 20 Nov 2026 (session B)

MODE: A (migration, consent purpose, s23 export; 1 advisor review + 1 gate review)
SESSION: 2026-11-20 session B
**OPERATOR (11 Nov):** grootman design approved (§12.6 stop lifted for this design: "Yes, build all incl. grootman"); goal sharing "Build it (opt-in only)". 20 Nov (relayed by the supervisor session, ~22:05): the "worried he's not safe" button "Open /help for now"; "Days you showed up" stays.
**BUILT:** migration **0045** (renumbered from 0044, which session A's #44 care thread takes; highest committed anywhere was 0043): `operational.mentorship` and `operational.goal_shares`, provenance on both; a trigger refuses any share without the man's own granted `grootman_share` consent AND outside his own mentorship. Shared words (title, step, the grootman's one-line tweak) are field-encrypted. A shared goal is aspiration data (Data-Lifecycle type 2, operational). No `grootman` role: a grootman is authorised by a mentorship row. `src/lib/server/grootman.ts` (myGrootman, myMen, menteeShares, shareGoal (idempotent by title), stopSharing (deletes the copy, records the withdrawal), coSign, suggestTweak, grootmanExport); `rights.exportData` adds one `grootman` field (s23; s24 by cascade). `/grootman` (his men) and `/grootman/[id]` (co-sign or suggest one line; never edit or block). `/goals` shares a goal by form action with an explicit consent checkbox; the server-rendered "shared" state survives a reload and shows the co-sign and the tweak; Stop sharing is a form action. The goals page says plainly a goal is sent only if he shares it. Demo seed: Kagiso_showcase is Sipho_showcase's grootman.
**NOT BUILT (listed in config/grootman.v0.json):** the real roster (an operations task); alerting the on-call team about another man (the card opens /help, operator 20 Nov). The shared "days you showed up" is a snapshot from share time.
**REVIEW-FOUND (advisor, applied before the run):** the s23 test called the helper, not rights.exportData (now through the real export); sharing state lived only in the session (now server-rendered); re-share made duplicates (now idempotent); /admin linked an off-branch route and a member page (removed); /grootman/[id] with a bad id gave 500 (now 404); stopSharing did not upsert the wording (now does); the trigger did not check the mentorship's member (now does).
**RUN (20 Nov 22:45-22:52, under the lock, DB mcsa_sb_grootman_test):** Tier-1 grootman 7/7 + unit 46 (7 files, 53 tests) PASS; audits 25/25 incl. store-isolation, db-grants, type-ratchet (src 220); Chromium e2e 81/82 — journal, goals, grootman, a11y (incl. /journal, /goals, /admin), offline-pages, tools. The 1: the grootman e2e's first assertion matched two elements (both the status line and the goal's "Shared" note were shown, so the share worked); the locator is now the status line. Its later steps (grootman co-signs in the browser, the man sees it, stops) did not run in the browser; the same steps pass at server level (Tier-1). Browser re-verification at the evidence regression.
RED: tests/tier1/grootman.test.ts written before grootman.ts existed.
GUARD: `tests/tier1/grootman.test.ts`, `tests/e2e/grootman.spec.ts`, `tests/unit/journal.test.ts` (a goal leaves the phone only by the consented share)

**L430-L431 browser run (owed from 11 Nov):** journal.spec and goals.spec ran in this run: PASS (the journal heavy-word assertion was scoped to the card).
**GATE (1 reviewer, 20 Nov, on the whole batch):** no blockers (authorisation scoped by mentorship in every read and update; consent enforced in the DB trigger and the action; words only through encryptField; queries parameterised; SvelteKit's origin check on; no {@html}; no crisis-path file). Non-blocking, recorded for the roster task: ending a mentorship hides its shares from the grootman but does not delete them; a roster-ending job should.

## L702 · Extended look-modes e2e to all 25 rebuilt screens + 2 overlays; fixed the one axe defect it found — 21 Nov 2026 (website-look session)

MODE: look-only (community screen; not class A)
SESSION: 2026-11-21 website-look
**WHY:** the extended quality gate (advisor + supervisor): the look-modes sweep had only ever covered a subset. Extended `tests/e2e/look-modes.spec.ts` to all 25 rebuilt screens + the checkin/sticker overlays, axe + no-overflow in five theme/mode/width configs (dark/best/320, light/saver/320, dark/offline/320, light/best/412, dark/best/412-large-text), plus geometric guards for the two operator-rejected defects (A4 reaction faces never over the count; A14 avatar never clipped by the band) and a panel-above-tab-bar hit-test and a Best→Battery-saver photo-removal test. Committed eabcb19.
**DEFECT FOUND & FIXED:** the A4 home feed was `<div role="list">` with `<article role="listitem">` children. axe `aria-allowed-role` (4 nodes × 5 configs): `listitem` is not an allowed explicit role on `<article>`. **First fix (3cb4ff1)** used `role="feed"` + `aria-label`; the advisor flagged it as a look-only breach (feed promises a posinset/setsize contract the screen doesn't implement, and `aria-label="Majita feed"` is new English-only copy outside i18n). **Swapped (current)** to `<div class="post" role="listitem">` under the existing `role="list"`: keeps the list semantics, adds no new copy, and is CSS-neutral (the style block selects `.post`, never `article`, confirmed). Only HomeScreen used `role="list"`; MemberScreen/SavedScreen articles carry no explicit role and were clean.
**RUN (21 Nov, under the lock, DB mcsa_wl_test):** before any fix, 6 passed / 5 failed — the 6 geometric+interaction tests passed, the 5 axe sweeps failed only on the home violation. The `role="feed"` version passed the dark/best/320 sweep (all 25 screens + 2 overlays) 1/1 in 38s, proving the root cause was the article role. The CURRENT `div role="listitem"` fix is a stricter subset of the same change (valid listitem, no feed contract) and has NOT yet been e2e-run on its own — it is verified in the full five-config run at step 6 / the evidence regression. Not claimed as e2e-passing until then.
GUARD: `tests/e2e/look-modes.spec.ts` (axe + no-overflow sweep across all rebuilt screens and overlays)

## L703 · New website link diffed against the built tokens before any regeneration (supervisor's required check) — 21 Nov 2026 (website-look session)

MODE: check-only (no app code changed)
SESSION: 2026-11-21 website-look
**WHY:** the operator supplied a new website deploy (`6b017415…--mcsa-preview-655.netlify.app`) as the updated look reference; the supervisor required a palette/type/spacing/component diff against what was built, with any change listed here, before regenerating any screen.
**METHOD:** two independent diffs. (1) Runtime: opened the deploy in the browser pane; read its computed `--color-*`/`--font-*` custom properties in both the dark (default) and light (`data-theme=light`) columns, and sampled a real button's border-radius (3px). (2) Source: `git log` on the `Projects/mcsaworld` repo (the deploy's source; my tokens were extracted from it 10 Nov) for every change since 10 Nov, and grepped those diffs for any new `@theme`/`--color-*`/`--font-*`/`--radius` definition.
**RESULT — no app-screen regeneration needed:**
- Palette: all 13 role colours in BOTH columns are byte-identical to `docs/extracted/overrides/theme.website.json` (dark ink #0c0806 … ember #a6724e … on-ember #0c0806; light ink #f7f0e6 … ember #85573a … on-ember #fbf6ef). No change.
- Type: `--font-sans` DM Sans, `--font-display` Cormorant Garamond, `--font-label` Montserrat, `--font-caveat` Caveat — exactly `config/fonts.v0.json` (Caveat = the Best-experience handwriting font). No change.
- Design tokens since 10 Nov: a source grep for *definition* lines only (`--color-*:`/`--font-*:`/`@theme`, no `| head`) found NO new token value — the only matches restate the existing dark/light values. The `@theme` palette/type block my app mirrors is untouched. Every CSS change since 10 Nov is a component rule that *references* existing tokens.
- Component deltas on the deploy, listed per the supervisor (NOT regressions in the built app, and NOT restyled unasked — for the operator/supervisor to decide):
  1. **Mobile bottom bar vs my TabBar.** The website's `.mb-item` active state is a TOP pill (20×3px, 4px offset, rounded all corners, `currentColor`) with the active label in `--color-ember-text` (cognac); my `.tab.on` is a top:0 pill (28×3px, rounded bottom only) in `--w-ember` with the active label in `--t-text` (full-strength). Different indicator placement/shape and active colour. The website bar also has a distinct ember-filled `.mb-cta` (a "Join" action); my bar is five equal app tabs — a deliberate IA difference (app tabs, not a marketing nav), and `--mb-h: 64px` is the *marketing* bar's height, not my TabBar's.
  2. **Sheets.** The website menu sheet (`.mb-sheet`/`.mb-panel`) is a `<dialog>` with a `.62` ink `::backdrop` and calm-aware slide; my check-in/sticker sheets are in-phone overlays with the SAME `border-radius:24px 24px 0 0` top — matching radius, comparable (not identical) backdrop/motion mechanism.
  3. **Photography.** The website added new marketing-slot photos since 10 Nov (`600cb82` + `118732e`,`a4c01c2`,`fa160e7`: life coach, new dad, podcast set, fireside seat, cricket mentor, rugby living-room, …). My Best-mode photo set (`static/look/`: room/profile/learn heads) is app-purpose-built from the website art and does not track the marketing slots — so no stale app photo, but the operator may want some of the new photography reflected in Best mode.
  - Other changes since 10 Nov are marketing-only with no app counterpart: the hero slideshow (`mobile.css`), podcast copy, byte-budget, public a11y exceptions.
- Radius: button 3px confirmed on the deploy; app cards keep the buttons' 3px per the operator's 11 Nov sidebar decision. (The earlier draft of this entry guessed "marketing feature cards are 24px" from one selector whose first match was transparent/zero-padding — removed as unverified; the only verified 24px is the menu-sheet top corners, marketing chrome.)
- New hairline tokens on the deploy: `--color-line` (paper @ ~12% alpha), `--color-line-strong` (@ ~24%). The build's `--lk-hair` is text @ 16% — deliberately stronger, per the operator's 11 Nov "more contrast". Kept; not a regression.
**LOCKED/plain-help check:** nothing in the new deploy conflicts with a LOCKED rule or the plain help/crisis screens (those keep their own high-contrast plain palette regardless).
**SCOPE of this check:** tokens + source-level component changes only. The app-screen *layout* was the operator-approved design pass (L700, "roll it out"); this entry confirms the new deploy introduced nothing that pass did not already match. A per-screen 375px visual re-compare against `docs/design/website-pass-2026-11-11/` is listed for the evidence regression, not claimed here.
GUARD: none possible — a one-time diff of an external deploy; the standing guard is `tests/unit/website-palette.test.ts` (component colours ⊆ generated tokens ⊆ theme.website.json) which already holds the built values to the same source.

## L313 · The expert's live banner: a request waiting for someone to claim it shows on /expert without a reload (server push while open, one re-check on return) — 20–21 Nov 2026

MODE: A (crisis-adjacent staff surface: a new stream route, the /expert page; the man's path untouched)
AGENTS: quality-gate on the first design (light, 6 agents: BLOCK); advisor on the pivot; one security + correctness reviewer on the redesign (no blocker; 1 major, 6 minor).
SESSION: session A (continuing workstream 1)
**OPERATOR:** 20 Nov, "Both" (OPERATOR_ANSWERS_2026-11-08.md): server push while the page is open, plus a re-check on return; on-screen only, no paid push, no polling, the outbox stays pending, the SSE path clear of the crisis path, fail-open, per-connection auth.
**FIRST DESIGN, BLOCKED (not shipped):** Postgres LISTEN/NOTIFY from `auditRaised`. The gate found: the channel is database-wide and every store's credential connects to the same database, so any non-clinical role could LISTEN and learn the moment of every crisis ticket (a §2 store-separation breach, even with an empty payload); an unhandled 'error' on the torn-down LISTEN client would crash the process that takes the man's ticket; half-open sockets; a slot in the man's clinical pool; check-in tickets published after an audit write. All removed by the redesign. GUARD for the near-miss: `tests/unit/no-db-notify.test.ts` fails if `pg_notify`, `NOTIFY` or `LISTEN` appears in src or the migrations.
**BUILT:**
- `src/lib/server/queue-watch.ts`: the queue MARK, one definition used by the /expert load, the stream's first event and the tick: `open` = tickets waiting to be claimed; `latest` = newest COALESCE(round_started_at, created_at) (round_started_at moves only when a lapsed claim returns a ticket). One timer per process (5 s, unref'd, never overlapping), running only while a stream is open; with none open, no timer and no query. Clinical credential only. Nothing on the man's path calls it (`triage.ts` unchanged).
- `src/lib/server/expert-stream.ts` + `src/routes/expert/stream/+server.ts`: SSE, plain 403 (never a redirect) for anyone but a verified, MFA-enrolled expert; events 'hello' {open, latest}, 'ticket' {}, 'ping' {} only; each stream keeps its own mark (a claim followed by an arrival is still seen); the session re-checked before any 'ticket' and every 5 ticks (`isStillVerifiedExpert`, the route's own rule); a ping only after a successful check; at 3 streams a session's oldest is ended.
- `src/lib/ExpertLiveBanner.svelte` (2 lines in `/expert/+page.svelte`, 4 in its load, for the three-way merge): "A help request has arrived since this list was loaded. Reload the list" in an assertive region (H3); "Live updates are paused…" in a separate polite one; a 20 s watchdog on silence; EventSource's own retry switched off; reopened only on return to a closed or silent stream; a hidden tab closes its stream; never reloads his list. ⟦COPY-UNREVIEWED⟧
- STPA UCA-27.
**REVIEW → FIXED:** the "claim then arrival" test could not fail (the count moved) → now only `latest` moves, asserted; a return opened two streams → a stream is fresh from when it opens; no watchdog before the first event → it starts on connect; "is waiting" could become untrue after another expert claims → reworded "has arrived since this list was loaded"; the periodic re-check had no test → added.
**RECORDED (minor):** a ticket whose transaction started before a later one and committed after it, in the same tick as a claim, moves neither count nor latest and waits for the next arrival or reload (fix later: a monotonic entries counter); no per-process cap on streams (only verified, enrolled experts can open them); not tested behind the demo link's proxy, which may buffer a stream (the watchdog then says paused); a request can take up to about 5 s to show; the server reads its own store on a timer while an expert watches (the browser never polls).
RED: the first design's Tier-1 file failed on the missing module (`a313-red.log`). After the redesign: `arrived()` forced false fails 6 of 10 (`a313b-mut.log`); earlier, the publish removed failed 3 (first design, `a313-mutA.log`).
**TESTS (DB `mcsa_sa1_test`, under the lock):** `tests/tier1/expert-live.test.ts` 11/11 after the fixes (`a313c-t1.log`); full Tier-1 + unit 530/530 (`a313b-tier1.log`); audits PASS: store-isolation, staff-authz (16 staff route files), log-scan, secret-scan, no-raw-html, no-typed-numbers, ai-boundary, token-diff, type-ratchet (src 220), stpa-trace (27 UCAs), ratchet. Browser: the banner spec + expert-view-claimed + expert-queue-paging + staff-authz + a11y (axe at 320 px on every screen and staff page) + scan-steps: 56 passed, 1 failed in the shared sign-in helper (`targets.ts:148`, timed out filling the passphrase, before any banner step; `a313b-e2e.log`); the banner spec alone on the fixed build: 4/4 (`a313c-e2e.log`).
**REGRESSION:** none yet; one thorough regression at the end (operator).
GUARD: `tests/tier1/expert-live.test.ts`; `tests/e2e/expert-live-banner.spec.ts`; `tests/unit/no-db-notify.test.ts`
## L434 · Staff summary for the in-phone staff shells (/api/staff/summary) — 21 Nov 2026 (session B)

MODE: A (staff authz; reads the clinical store for counts only)
SESSION: 2026-11-21 session B
**OPERATOR (21 Nov, relayed by the supervisor session):** staff get the native pages AND in-phone versions, both calling the same server code, never a copy. The redesign session builds the in-phone UI; session B owns server logic, data and authz. Seam agreed with the redesign session.
**BUILT:** `src/lib/server/staff-summary.ts` and `GET /api/staff/summary`: counts and states only (no handle, words, ids or decisions), no-store, fetched on screen open, never polled (§9). 401 signed out; 403 not staff. A pending expert gets only his status; staff without a second factor get `{ role, mfaEnrolled: false }` and no counts. Verified expert: expert block (status, on call, open Tier-1, claimed by him, confirmed bookings today) + review count. Moderator or admin: verify, review and moderation counts. Every man's-words view and every decision stays on the native routes, so the "why" checkpoint, the MFA gate and the crisis claim exist once. The moderation counts reuse /moderate's own lib functions; the open-ticket and open-review definitions mirror /expert's and /review's (for session A: point /expert at a shared count if it changes its statuses).
**CHECKS:** Tier-1 staff-summary 6/6 (real DB); type ratchet at baseline (src 220); no-raw-html, token-diff, log-scan, secret-scan PASS.
RED: tests/tier1/staff-summary.test.ts written before staff-summary.ts.
GUARD: `tests/tier1/staff-summary.test.ts`

## L626 · Two gaps from the operator's screenshots: demo experts listed on A22; A18 in a sensitive room he is not in — 11 Nov 2026 (session C)

MODE: A (`wire.js`, `MockupApp.svelte`, `tools/seed-demo.mjs`)
AGENTS: 0
SESSION: 2026-11-11 session C
**FOUND BY:** the screenshots for the operator (11 Nov, preview on `feec711`): (1) A22 showed the design's sample experts: the demo seed made Dr_Mokoena_demo and Dr_Ndlovu_demo verified but gave them no `expert_profiles` row, and `/api/experts` lists only experts with one; (2) A18 in Better Man Journey, for a man not in it, still showed the design's "Held by James" (`/about` is members-only, so the screen fell back to the design).
**FIXED:** the seed gives each demo expert a synthetic profile (a profession from the design's own list, a years band, languages; never a registration); A18 for a room whose details the server withholds shows no holder name or picture and "Who holds this room is shown to its members."
**CHECKS RUN:** RED (Tier-1 `demo-experts` and one unit test failing), then green: Tier-1 demo-experts, experts, booking-availability 9/9; unit 588/588; type-ratchet PASS. Full regression sc5 follows.
GUARD: `tests/tier1/demo-experts.test.ts`, `tests/unit/wire-screens.test.ts` ("L626")

## L627 · A demo seed for session C's features — 11 Nov 2026 (session C)

MODE: B (`tools/seed-screens-demo.mjs`, one line in `tools/demo-db.mjs`; demo databases only)
AGENTS: 0
SESSION: 2026-11-11 session C
**WHY:** the operator, 11 Nov (relayed by session B): "I wanna demo everything". Agreed with session B: session C owns `tools/seed-demo.mjs` and its own demo seed; `tools/seed-showcase.mjs` stays session B's.
**BUILT:** `tools/seed-screens-demo.mjs`, run by `tools/demo-db.mjs` after the other seeds (never by the test reset): the community Fireside "Night Shift" (`c-5eed0d3e00`, open, held by Mod_demo) with three rules, two pins (Thabo_demo's post and a titled resource), a weekly Fireside (Sunday 19:00, three questions); Thabo_demo's approved request for it and a waiting one ("New Dads"); his post there with Mod_demo's sticker; his room settings (shown on his profile). Synthetic words, each marked "(demo)". Idempotent.
**CHECKS RUN:** RED (script missing), then Tier-1 `seed-screens-demo` 3/3 (two runs, counts unchanged) with the demo-db and demo-preflight unit tests: 28/28.
GUARD: `tests/tier1/seed-screens-demo.test.ts`

## L628 · View-model fields for the redesign session's MJ-04 rules sheet and N11 weekly Fireside — 11 Nov 2026 (session C)

MODE: A (`wire.js`, `MockupApp.svelte`)
AGENTS: 0 (pure view-model wiring; unit-proven. Batched 2-agent class-A review at the day's end per the 11 Nov "one regression at the end" pace.)
SESSION: 2026-11-11 session C
**WHY:** agreed with session B (operator "I wanna demo everything"): the mock-up screens (the first-join rules sheet MJ-04, the weekly Fireside N11) belong to the redesign session's screens; session C supplies the wiring they read.
**BUILT:** `v.weeklyFireside` ({ state, day, time, questions, join }) on the room screen when the room has a ritual; `join()` opens the room's own feed. `v.rulesSheet` ({ heldBy, rules, pins, gotIt }) shown once after a successful join (`x_rulesSheetFor`, set by the host in `setMembership`); `gotIt()` closes it. Both read `x_roomAbout` (loaded by the existing `askOnce`); undefined when nothing is set, so there is nothing to draw.
**CHECKS RUN:** RED (2 unit failing), then `wire-screens` L628 3/3. Fast audits token-diff, no-raw-html, log-scan, secret-scan PASS; type-ratchet PASS (src 220). No generated-screen markup changed, so axe is unchanged. Final regression at the end.
GUARD: `tests/unit/wire-screens.test.ts` ("L628")

## L629 · Belt-and-braces: profile rooms and /about require open tier — 20 Nov 2026 (session C)

MODE: A (`src/lib/server/room-prefs.ts`, `src/routes/api/rooms/[id]/about/+server.ts`)
AGENTS: 0
SESSION: 2026-11-20 session C
**WHY:** the redesign session's automated review flagged that `/about` and `profileRooms` relied on `sensitive` alone. They are already safe (migration 0031 CHECK makes `(tier='open') = (NOT sensitive)`), but an explicit tier guard future-proofs against a non-sensitive non-open tier.
**BUILT:** `profileRooms` adds `AND r.tier = 'open'`; `/about` re-reads the tier and walls any non-open room to members. A Tier-1 test forces the pathological case (bmj wrongly flagged show_on_profile) and proves it never reaches a profile.
**CHECKS RUN:** Tier-1 room-prefs + firesides-community 23/23; type-ratchet PASS (src 220); no-raw-html, log-scan, secret-scan PASS. Final regression at the end.
GUARD: `tests/tier1/room-prefs.test.ts` ("L629 (belt-and-braces)")

## L631 · L629's /about guard walled open design rooms that had no row yet — 20 Nov 2026 (session C)

MODE: A (`src/routes/api/rooms/[id]/about/+server.ts`, new `src/lib/server/room-access.ts`)
AGENTS: 1 (the advisor's review of the session, read-only)
SESSION: 2026-11-20 session C
**FOUND BY:** advisor review: design rooms get their `operational.rooms` row lazily (on the first post or join), so L629's `cfg.sensitive || tier !== 'open'` treated an unknown tier as non-open: `GET /api/rooms/money/about` returned 404 to everyone on a fresh database, and A18 then said "shown to its members" for an open room (`screens-firesides.spec.ts` would have failed in the final regression).
**FIXED:** `membersOnly(cfg, tier)`: members only when sensitive, or when the tier is known and not open.
**FIXES:** L629 (A): the defect above.
**CHECKS RUN:** RED (module missing), then `tests/unit/about-access.test.ts` 4/4 (unknown tier on an open room is not walled; sensitive always; a known non-open tier always); type-ratchet, no-raw-html, log-scan, secret-scan, staff-authz PASS. E2E in the final regression.
GUARD: `tests/unit/about-access.test.ts`, `tests/e2e/screens-firesides.spec.ts`
## L801 · FINDING + DEFECT (test harness): why `interaction-latency` goes over budget in long local runs, and the over-budget value the report lost — 20 Nov 2026

MODE: B (test harness only: `tests/e2e/interaction-latency.spec.ts`, `tests/e2e/latency-record.ts`, `playwright.config.ts`, `tests/unit/latency-record.test.ts`; no app code; the 200 ms budget, the 4× slowdown, the steps and the pass/fail rule are unchanged)
AGENTS: 0. The class A review was not run (no crisis-path product code changed); `review pending` for the end-of-phase review loop.
SESSION: f3eccb42 (the latency session; the investigation started 7 Nov after L105 and resumed 20 Nov)
**QUESTION (L103, L105, L109's open item):** the "I'm not safe" tap passes alone and went over its 200 ms budget as test #126 of 179 in full Chromium runs. Is a long run the cause: service-worker caches or IndexedDB growing in a shared browser, server memory or GC, timers left by earlier specs (`page.clock` in `crisis-retry`), or a measurement that includes something other than the tap?
**METHOD:** a temporary probe (not committed; kept in the git-ignored `tmp/latency/`) did the spec's exact steps and also recorded every Event Timing entry, Long Animation Frames with script attribution, a fixed JS loop and a fixed forced-layout loop after the tap, host CPU busy% and % performance (`typeperf`), free memory, and CPU-seconds per process. It measured each tap twice: in the Playwright worker's long-lived browser, and in a freshly launched browser. Run A: a fresh server, the probe and the real spec only. Run B: the whole Chromium suite with the probe at its start, just before the real spec (#186 to #197 of 289), and at its end. The production build of `d873a13`, the heavy lock held, workers=1, own database `mcsa_lat_test`. 48 probe samples.
**RESULT ("I'm not safe" ms at 4×; budget 200):**
- Run A, start: median 188, 2 of 6 over. Run B, start: median 168, 1 of 6 over. Run B, before the real spec: median 240, 4 of 6 over. Run B, end: median 196, 2 of 6 over. The real spec in run B: 336, failed.
- Long-lived worker browser vs fresh browser: median 192 vs 180; 4 of 12 vs 5 of 12 over.
- The worst entry is `pointerdown` in 48 of 48 samples. 91% of it (median) is presentation delay: the frame that runs the click handler and draws the HELP screen. Its input delay and processing are a few ms.
- Over 48 samples, the tap's time correlates with host CPU busy% just before the tap (0.61; 0.47 in the worker browser alone) and weakly with free memory (−0.21). It does not correlate with the size of Windows memory compression (−0.04).
- CPU-seconds during the worker-browser probe windows, **among the processes a non-elevated probe can read**: the Claude desktop app's processes (five concurrent build sessions) 128, the test's own Chromium 116, then a web browser, node (the preview server and the test runner) 12, Edge WebView, python and a desktop chat app. A 12-thread laptop. Defender (MsMpEng), Memory Compression, System and PostgreSQL could not be read, so their CPU is unknown.
**CAUSE:**
- The tap's measured time is its own frame: the screen change and HELP's first style, layout and text shaping (L311 found the text shaping). Nothing else is counted.
- On this laptop the tap sits close to its budget at 4× (medians 168 to 240 ms by position, all three cells within one run's noise). Whether it passes depends on how busy the host's CPU is at that moment. The over-budget values arrive at the start of a run on a fresh server as well as late. So run length is **not needed** to explain the failures at #126; a mid-run effect is not excluded (n = 6 per cell, and the mid cell was the highest).
- "Passes alone every time" no longer holds: L308 measured it over budget alone on 10 Nov (median 264), and run A here did too. **Not separated:** on 7 Nov the standalone samples were all 56–80 ms; on 20 Nov the best "I'm not safe" of 24 samples was 80. That level shift is either a busier laptop or a heavier tap: 10 commits touched `MockupApp.svelte`, `wire.js`, `Phone.svelte` or `app.css` between `c98543a` (7 Nov) and `d873a13`. An A/B of the two builds in one sitting would separate them; not done.
- Ruled out with evidence:
  - browser accumulation: a freshly launched browser is no faster;
  - service-worker caches, IndexedDB and `page.clock`: every test gets a fresh context, so none can carry over, and the fresh browser shares nothing at all;
  - carry-over from the preceding test: the first sample at each position is not consistently worse (mid 304, then 120 and 248; end 200, then 192 and 312);
  - preview-server memory or GC: node used 12 CPU-s against Chromium's 116 in the same windows, and a signed-out tap paints the numbers without waiting for any server answer.
- L109's memory pressure is **not excluded**. Free memory correlates weakly (−0.21; −0.38 in the worker browser), and the probe could not read the CPU of Memory Compression or Defender. The stronger measured factor is CPU taken by other processes; on 20 Nov the largest readable one was the other build sessions themselves.
**DEFECT FOUND (harness):** the spec kept its rows in memory and wrote `test-results/interaction-latency.json` in `afterAll`. A failing test restarts the Playwright worker and empties that memory, so the over-budget value never reached the file. Run B: 336 ms measured and failed, and the file held only the next test's row (home → help, 112). L308 noted the same.
**FIXED:**
- `tests/e2e/latency-record.ts`: each row is appended to the report the moment it is measured, before the budget assertion. Rows are never merged, so `--repeat-each` keeps every value. A run id that `playwright.config.ts` sets once per run (`E2E_RUN_ID`, inherited by every worker, a restarted one included) tells this run's file from an old one.
- Each row also gives the worst event's name and its input delay, processing and presentation in ms, from Event Timing's own fields. The CI summary's reader (`.github/workflows/ci.yml`, `interaction` and `worstEventMs`) still finds the same fields.
- Unchanged: the budget, the 4× slowdown, the steps, which number is checked (the worst entry's duration) and the assertion.
**RED:** `tests/unit/latency-record.test.ts` against a stub that writes only its own row, as a restarted worker's `afterAll` did: 2 of 4 failed (the restart case and the repeat case). With the helper: 4 of 4.
**CHECKED:**
- The changed spec, for real (heavy lock held 22:42–22:46, production build of `d873a13`, `--repeat-each=2`): 3 of 4 went over budget on this laptop at that moment. "I'm not safe" measured 264 and 296 ms and home → help 208; one home → help passed at 112. **All four rows are in the report**, although each failure restarted the worker; before this loop the report would have held one. The pass/fail outcomes are the old code's: this is the near-budget finding above, not a change. Every worst entry is `pointerdown`, mostly presentation (233 of 264 ms; 267 of 296).
- **Mutation** `CPU_SLOWDOWN` 4 → 20: both tests fail (1120 and 1704 ms) and both rows are kept. Restored.
- `tests/unit/latency-record.test.ts` 4/4 (RED above).
**NOT DONE, with reasons:**
- Full regression alone: not run. Five sessions shared the lock tonight. The change touches only the latency spec, its helper and one config line, and the spec was run for real (above). **OPEN:** it needs a lock slot from the operator; until then this loop is not regression-green. `type-ratchet`, `ratchet` (L801 accepted), `secret-scan`, `log-scan`, `no-raw-html`, `no-typed-numbers`, `handover-drift` and `plan-tracker` were run. `ratchet` FAILS on a pre-existing line: L166's GUARD names a bare `regress.sh`. `e2e-skips` read the deliberate 20× mutation run's report.
- **Merge note:** this commit is on `claude/wonderful-sinoussi-6a187d`, based on `build/v2-refresh`. `build/v2-next` has L311's third latency test, which uses `rows.push` and a numeric `worst()`, so merging there needs that test moved to `record()` and the new `worst()`.
- L311's product remedy (HELP's text warmed at idle, `build/v2-next`, test-first, median 172 → 100 ms) is not on `build/v2-refresh`. That is where the product fix for the near-budget tap lives. This loop changes no app code.
- The measurement that counts is still CI's runner and a real entry-level phone (L109, L308). Running the latency spec only while no other session is active is an operating rule, not code.
GUARD: `tests/unit/latency-record.test.ts`
## L704 · Merged v2-next (L313 expert live banner) and showcase (L434 staff-summary) into claude/website-look — 21 Nov 2026 (website-look session)

MODE: A (resolved a conflict in a crisis-path file: src/routes/expert/+page.server.ts)
SESSION: 2026-11-21 website-look
**WHY:** the in-phone staff shells need B's `/api/staff/summary` (showcase `d6dd66f`, L434) and the app must carry session A's expert live banner (v2-next `ced9cb1`, L313). Supervisor asked both merges be recorded.
**MERGES:** `git merge ced9cb1` then `git merge d6dd66f`. Merge commits `3e9d5f1` and `abc5df4`.
**CONFLICTS RESOLVED:**
- `src/routes/expert/+page.server.ts` (CRISIS PATH, class A) — only the import block conflicted. HEAD imported `expertBookingsWithMembers` + `recordStaffRead` (the §2 staff-read justification) + `beforeDecrypt` (the decrypt gate); ced9cb1 imported `expertBookings` + `queueMark`/`QueueMark` (the live banner). The auto-merged body (unconflicted) calls `expertBookingsWithMembers` (line 71), `recordStaffRead` (72), `beforeDecrypt` (141) AND `queueMark`/`QueueMark` (38/47) — every symbol from both sides except plain `expertBookings` (unused; `bookings.ts` exports both). Resolution = the union of imports, dropping the unused `expertBookings`. No crisis control lost: the justification checkpoint, the decrypt gate and the live banner all survive.
- `BUILD_LEDGER.md` ×2 — both branches appended entries at EOF; kept both sides (L313 and L434 alongside my L700–L703).
**VERIFICATION:** type-ratchet PASS after `svelte-kit sync` (src 217 < baseline 219; the resolved expert file has zero svelte-check errors). The crisis-path BEHAVIOUR (expert-live Tier-1, staff-read/decrypt on /expert, staff-summary Tier-1) is re-run under the lock in the evidence regression — type-clean is necessary, not sufficient; not claimed as behaviour-passing until that run.
GUARD: `tests/tier1/expert-live.test.ts`, `tests/tier1/staff-summary.test.ts`, `tests/unit/no-db-notify.test.ts` (all merged in); the union import is covered by the expert page's own Tier-1 (any dropped symbol would fail compile/behaviour).

## L705 · Quality-gate BLOCK on the restyled A2/A2b consent screens, fixed (class A) — 21 Nov 2026 (website-look session)

MODE: A (consent screens; 6-lens quality gate = BLOCK, both findings fixed to the gate's own prescription)
SESSION: 2026-11-21 website-look
**GATE:** BLOCK, two majors.
**F1 (correctness):** the A2 POPIA continue button, restyled to `lk-btn wide`, became an unconditional solid primary that LOOKED enabled and played its press animation on a dead tap until all three consent boxes were ticked — the restyle dropped the generated original's `v.popiaBg`/`v.popiaFg` greyed state. Against the 7 Nov "leave no doubt" rule (applies to every screen).
**FIX:** exposed `v.popiaOk`; the CTA carries `class:inactive={!v.popiaOk}` (WASH/MUTED, the original greyed look) + `aria-disabled` and no press animation until `popiaOk`. The click gate `popiaContinue(){ if(popiaOk)… }` is unchanged — consent still enforced, no POPIA bypass. **Correction (L708, 23 Nov): the flag was first added to the GENERATED `logic.js`, which `convert-mockup` regenerated and wiped — it must live in `wire.js` (the override layer). See L708.**
**F2 (crisis-safety):** `consent-words.test.ts` asserted wording with `toContain` on raw source, but each screen's header comment repeats the guarded strings verbatim — so the guard for the LOCKED "Not now — just show me the help numbers" help line (CLAUDE.md §2) and "Turning everything off never closes the help pathway." was tautological: deleting the real control would still pass.
**FIX:** strip `<!-- … -->` comments before every assertion; 13/13 still pass on the rendered markup, and a deleted help line now fails.
RED: the F1 e2e assertion fails against the pre-fix button (no aria-disabled); the F2 strip makes a comment-only match fail.
GUARD: `tests/unit/consent-words.test.ts` (comment-stripped), `tests/e2e/onboarding.spec.ts` (A2 CTA `aria-disabled=true` until all three ticked, `false` after).

## L706 · Real /api/staff/summary counts wired into the in-phone E4/D2 shells (honest states) — 21 Nov 2026 (website-look session)

MODE: A (new host glue over a staff endpoint; counts only, no man's words)
SESSION: 2026-11-21 website-look
**WHY:** the operator wants the in-phone staff screens to show real numbers (B's /api/staff/summary, L434), not the demo placeholders the honest shells first shipped with. Seam agreed with B: counts only, requireStaff, fetched on screen open, never polled.
**BUILT:** `MockupApp.loadStaffSummary()` / `refreshStaffSummary()` over `GET /api/staff/summary`; `wire.js` fetches once when E4 (expert) or D2 (mod) opens (`askOnce`, deferred, no timer — §9) and on the shell's Refresh, threading `s.x_staff` → `v.staff` ({ state:'loading'|'ok'|'error', at, mfaEnrolled, expert?, verify?, review?, moderate? }). E4 shows waiting / yours / today from `v.staff.expert`; D2 shows reports / rallies / words / to-review. The components stay v-only (fetch is in the host). Honest states: a count renders ONLY when it is a real number (`num()` = Number.isFinite ? n : null — **null shows nothing, never 0**); a loading and an error state each carry a Refresh; `mfaEnrolled:false` routes the shell to `/mfa/enrol`, never into counts; an "as of HH:MM" freshness stamp (no polling). The counts never change what opens: the queue, every decision and every man's words stay on the native route (/expert, /moderate, /review).
**VERIFICATION:** crisis-merge Tier-1 18/18 (expert-live + staff-summary + no-db-notify) GREEN under the lock; type-ratchet PASS (src 217, after `svelte-kit sync`); staff-summary-shell 10/10; consent-words 13/13; token-diff, no-raw-html, no-typed-numbers PASS. The look-modes axe sweep of E1–E4/D2 passed in the run BEFORE the counts were added (the only failure there was onboarding's inactive-CTA click, since fixed). **NOT yet re-run after this commit** (the heavy lock was held by session A's long job through the usage window): (a) axe on the new E4/D2 counts block, (b) the onboarding consent-F1 spec with the `{force:true}` tap. Both are low-risk (standard markup; a test-only actionability change) and are covered by the evidence-pack session's authoritative final regression. Not claimed as e2e-passing until then.
**HONESTY CORRECTION (23 Nov):** the E4/D2 **counts block renders only for a signed-in staff member** (`v.staff` is set only when `host.signedIn()` and the role is staff). look-modes runs **signed out**, so no test — including the evidence regression — has ever rendered the counts block in a browser. Its honest states (finite-guard, loading/error, mfaEnrolled→/mfa/enrol) are covered by the **source guard** `tests/unit/staff-summary-shell.test.ts`, not by a browser render. A signed-in e2e with stubbed `/api/staff/summary` responses (null fields, error, `mfaEnrolled:false`) is the outstanding way to exercise it in a browser; until then it is "never executed in a browser", not "axe-passing".
RED: staff-summary-shell.test.ts asserts the finite-guard, the loading/error+Refresh states, the /mfa/enrol route and the freshness stamp; it fails against a shell that renders a bare count or 0.
GUARD: `tests/unit/staff-summary-shell.test.ts`, `tests/tier1/staff-summary.test.ts` (B's endpoint)

## L315 · DEFECT (crisis path): a help request kept offline was deleted unsent on reconnect when Crisis features was also switched on offline — 21 Nov 2026

MODE: A (crisis path: `src/lib/offline-queue.js` flush, `src/lib/MockupApp.svelte` sendQueued)
AGENTS: 2 (the class A rule: crisis safety, 111,258 tokens; tests, 110,387 tokens). The builder checked each finding against the code.
SESSION: session A (continuing workstream 1)
**OPERATOR:** 21 Nov, "fix the bug first" (before O4).
**FOUND:** while designing O4 (advisor trace). With no signal he turns Crisis features ON (the consent move is kept) and taps "I'm not safe": the phone believes the switch is on, so the request is kept with consented:true. On the next open with signal the queue sends the help request FIRST (the canonical order crisis → consent → check-in), before the server has his consent. The server answers 403 consent_required; `classifyAnswer` calls that a definite refusal; the flush DELETED the request. It never reached the on-call team and nobody was told.
**FIXED (the order unchanged, help first):** `sendQueued(path, body, last)` returns 'after_consent' for a help request refused 403 consent_required on the first ask (without settling the in-app attempt). The flush keeps that item and asks once more (last = true; that answer is final) as soon as the consent moves have been sent — before any check-in, so a failing check-in can never hold it back — and only if the kept copy is still there (the in-app attempt may have settled it: never a second ticket). If the flush stops on a 'retry' first, the request stays kept for the next flush. A consent he really withdrew still ends as before (refused, removed).
REVIEW-FOUND: no blocker. Crisis safety: (high) an open app's in-app attempt could settle the kept copy and then the flush's second ask would raise a second ticket → the kept copy is read back before re-asking; (medium) a check-in 'retry' after the consent move left the request waiting until the next open → re-asked before any check-in. Tests: a 200 alone did not prove the ticket was his → asserts consented and queuedBy; the path not pinned → exactly [403 consent_required, 200]; `dispatchEvent` hid what covered the controls (the designed G1 "no connection" panel) → the panel is answered with a real tap and the controls clicked for real.
**RECORDED:** a refusal after the second ask (consent truly off) still removes the request silently, as before (L305 recorded the same for A7); the stopped-flush and withdrawn-consent branches have no e2e of their own (fake-indexeddb for unit tests would be a §12.3 question).
RED: on the unfixed code the spec failed — "his kept request reached the team" never true (`scripts/dev/a315-red.log`).
**TESTS (DB `mcsa_sa1_test`, under the lock):** the spec plus crisis-retry, kept-help-proxy, offline-session-hint, help-not-safe, crisis-ask-now, offline-queue and consent-session-race: 41/41 with the first fix (`a315-green.log`) and 41/41 after the review fixes (`a315-green2.log`), none of the existing specs edited. Audits: type-ratchet PASS (src 220 → 218, baseline lowered), log-scan, secret-scan, no-raw-html, no-typed-numbers, ai-boundary.
**REGRESSION:** none yet; one thorough regression at the end (operator).
GUARD: `tests/e2e/kept-help-consent-order.spec.ts`

## L316 · O5 "one request per action": already true; now guarded — 21 Nov 2026

MODE: C (a test only; no app code)
AGENTS: 0
SESSION: session A (continuing workstream 1)
**OPERATOR:** 21 Nov, O1–O9 approved; O5 started at the operator's "Yes, start O5".
**FOUND:** with signal, one "I'm not safe" tap sends exactly one write (`POST /api/crisis/tickets`) and one check-in tap exactly one (`POST /api/checkin`); nothing else is written from the phone. The fan-out is already the server's, with its own retries: the ticket, its events and the Tier-1 broadcast in one call; audit writes buffered and replayed (AD1, `tests/tier1/audit-failopen.test.ts`); alerts through the outbox's rounds (`tests/tier1/alert-outbox.test.ts`). A lost request is retried on the phone's bounded schedule (`crisis-retry.spec.ts`).
**NOT A RED:** the spec passed first time, so it guards existing behaviour; it was not written against a defect, and no mutation was run on it.
**NOTE (O4 next):** the help request still has two senders after a failure: the in-app attempts (no `queuedBy`) and the kept copy (with `queuedBy`); the server keeps one ticket per clientRef. One sender per item belongs to O4's loop 3.
**TESTS:** `tests/e2e/one-request-per-action.spec.ts` 2/2 (DB `mcsa_sa1_test`, under the lock; `scripts/dev/o5-e2e.log`).
GUARD: `tests/e2e/one-request-per-action.spec.ts`

## L317 · O4 loop 1: one sync manager — the state machine, tested whole, not wired in yet — 21 Nov 2026

MODE: B (a new pure module and its unit test; no behaviour change, nothing imports it yet)
AGENTS: 0 (loop 3, which moves the help request onto it, gets the class A two-agent review)
SESSION: session A (continuing workstream 1)
**OPERATOR:** 21 Nov, O4 ("one sync manager over every queued item… honest state everywhere"); started at "Yes, start O4". Plan from the advisor: loop 1 the pure machine; loop 2 consent moves and check-ins on it with honest lines; loop 3 the help request on it, with crisis-retry, kept-help-proxy, offline-session-hint, help-not-safe, crisis-ask-now and kept-help-consent-order unedited.
**BUILT:** `src/lib/sync-manager.js`: clock, timers and send injected. States waiting → sending → sent | failed (a definite refusal) | waiting (try again). Canonical order (help, consent, check-in; `PRIORITY` imported from offline-queue.js, not copied). A waiting consent move holds the check-ins; nothing holds a help request, and a help request that must try again holds nothing. Retries on a bounded schedule, then nothing until drain() (app open, online): never a loop. One drain at a time. cancelAll() for log-out and wipe. Sent and failed in memory only (the storage policy purges on the server's answer). No IndexedDB version change; Background Sync left out (it needs the worker to know who is signed in): recorded for loop 3.
RED: the spec failed on the missing module. Mutation: removing the "check-ins wait behind a waiting consent" rule fails 1 of 9.
**TESTS:** `tests/unit/sync-manager.test.ts` 9/9 (under the lock). type-ratchet PASS.
GUARD: `tests/unit/sync-manager.test.ts`

## L318 · O4 loop 2: an honest line for check-ins and consent moves kept on the phone (saved, sending, Sent., not sent) — 21–22 Nov 2026

MODE: A (`src/lib/MockupApp.svelte`, `src/lib/offline-queue.js`, the sync manager)
AGENTS: 2 (the class A rule: crisis safety, 118,126 tokens; tests, 105,553 tokens). The builder checked each finding against the code.
SESSION: session A (continuing workstream 1)
**OPERATOR:** O4 approved 21 Nov; "Yes, loop 2", then "Continue loop 2"; parked at the usage stop ("Yes, park it", branch `wip/o4-sync-manager`); verified and merged on "Yes, verify and merge" / "Yes, merge it" (22 Nov).
**BEFORE:** a check-in or consent move made with no signal showed "Saved on this phone, not sent yet"; when it went through later the line simply disappeared: he was never told it was sent.
**BUILT:** the page's sync manager (L317's machine) tracks each check-in and consent move kept on the phone. Its send runs the one flush (crisis first, the L94 owner rule and the L165 consent order all unchanged), then asks whether that kind is still kept: none → "Sent."; refused by our server → "Not sent: it was not taken."; still kept → bounded retries, then the next open or 'online'. `flushQueue` now shares one run (a second caller joins it). A `sync-status` line (role=status, in the page before any text, never over HELP or A7) shows the state and clears 8 s after everything has settled. `keptByPath()` (read-only count by kind) throws on an unreadable queue, so "Sent." never stands on a queue that could not be read. Log-out, wipe and a change of signed-in handle cancel every timer and line. The help request keeps its own line (loop 3). ⟦COPY-UNREVIEWED⟧
REVIEW-FOUND: no blocker. Fixed: a refusal could be pinned on a later item → refusals count only for the flush that saw them, and are cleared on wipe; "Sent." over an unreadable queue → never; settled lines never went away → cleared after 8 s (`clearSettled`); another man's sign-up on the same page → everything cancelled. Tests: "Sent" was not proven to follow the server → a server 500 must never show it, then a 200 must, with the request body checked; exact text; a consent move; hidden on HELP; log-out. Recorded: each backoff tick runs a full flush, so a kept help request is re-sent more often (the server keeps one ticket per clientRef); the live region speaks on each state change; the log-out check reloads the page, so it is weak; the heavy-day card's own screen was not checked separately.
RED: on the unchanged code the spec failed (no line existed; `scripts/dev/o4l2-red.log`).
**TESTS (DB `mcsa_sa1_test`, under the lock):** before the review fixes 48/48 across the spec and 9 offline, consent, check-in and crisis specs, a11y 47/47. Verification after the fixes (22 Nov): `tests/unit/sync-manager.test.ts` 10/10; type-ratchet (src 218), token-diff, no-raw-html, log-scan, secret-scan PASS; the 10 browser specs + a11y 96 passed, 1 failed in the new spec (the designed G1 panel covered the HELP tab: a test defect), fixed in the test, then `sync-honest-states.spec.ts` 3/3 (`o4l2-verify-e2e.log`, `o4l2-verify-e2e2.log`). The quality-gate was not run on this unit (the class A two-agent review was).
**REGRESSION:** none yet; one thorough regression at the end (operator).
GUARD: `tests/e2e/sync-honest-states.spec.ts`; `tests/unit/sync-manager.test.ts`

## L371 · TEST DEFECTS (found by the integrated regression on build/evidence 66b532b, 22 Nov 00:45): three WS6 Tier-1 tests failed after the merges — 23 Nov 2026

MODE: test-only (no app code; the guard is unchanged). Reported by the supervisor.
**FOUND, with cause:**
1. `decrypt-guard.test.ts`, the source check "only staff pages import the guard": an exact list of importers. The merged admin home (session B, `src/routes/admin/+page.server.ts`, admin-only, reads `decryptMonitor()` counts) is a fourth, legitimate importer.
2. `evidence.test.ts`, the command-line verifier test: `fs.mkdtempSync('test-results/evidence-')` assumed a folder that a clean checkout does not have (ENOENT). It passed on WS6's branch only because earlier e2e runs had made the folder.
3. `verify-reveal.test.ts`, "the monitor counts reveals as field reads": it wrote 60 reads at `now() - 61 minutes` so they were outside the rate yet counted as TODAY. Between 00:00 and 01:01 SAST that is yesterday, and the integrated run was at 00:45. A time-of-day flake, not caused by the merge.
**FIXED:**
1. The check is now a rule, not a list. The three known importers must be there. Any other importer must be an admin page server (`src/routes/admin/**/+page.server.ts`) that calls `requireStaff(locals, ['admin'], …)`. Nothing else may import the guard.
2. The temp folder comes from `os.tmpdir()`.
3. The reads are written now, and a hold is opened and released straight after them: the rate counts only reads since the last release, and the monitor counts the day. It holds at any hour.
**RED/GREEN:**
1. A throwaway admin page that imports the guard and checks the admin role passes; a throwaway MEMBER page that imports it fails. Both were deleted.
2. evidence.test passes 7/7 with `test-results/` moved away; the old test failed the same way in the integrated log.
3. verify-reveal passes 10/10. Its RED is the integrated run at 00:45; the clock cannot be moved in the database.
GUARD: `tests/tier1/decrypt-guard.test.ts`; `tests/tier1/evidence.test.ts`; `tests/tier1/verify-reveal.test.ts`

## L319 · Not reproduced: the "shared-limits 8 of 35" report in the evidence write-up — 23 Nov 2026

MODE: investigation only (no code changed)
SESSION: session A, on the supervisor's request (23 Nov)
**REPORT:** EVIDENCE.md in build/evidence 6aeb65e listed `tests/tier1/shared-limits.test.ts` as failing 8 of 35 at 66b532b (guardedAttempt reached 3 instead of 6; limited() true too early; the store cap and overflow-sketch tests).
**FOUND:** on DB `mcsa_sa1_test`, at 66b532b: 35/35 alone and 35/35 inside the full vitest run (1334 passed; its 5 failures are others already on the evidence list). At 9fcf074: 35/35. The evidence regression's own log (`--workers=1-tier1.log`, 22 Nov 00:45) has 6 failures and none is shared-limits: the write-up misreported it (the supervisor confirmed, 23 Nov). `src/lib/server/ratelimit.ts` and the test are unchanged since build/post-demo-security, so no merge could have changed them.
**MOST LIKELY CAUSE OF ANY SIGHTING:** "3 instead of 6" is the limiter's designed fall-back (counting alone at half the limit) when the shared store does not answer within its 300 ms budget: a heavily loaded machine or a test database shared or reset under the run would produce exactly these failures. Not confirmed: loading the CPU on purpose was refused while another session held the heavy lock for Chromium.
**OPEN:** none in the limiter. decrypt-guard and verify-reveal failures at 66b532b are routed to WS6 (supervisor).
GUARD: `tests/tier1/shared-limits.test.ts` (unchanged; it already fails if the limiter regresses). GUARD: none possible — a misreported result in a write-up is caught by reading the run's own log, not by code.

## L372 · DEFECT (quality gate on L371 + supervisor 23 Nov: "a test that depends on the clock is a defect"): the decryption monitor could not be asked about a given day; the guard-importer rule was text-only — 23 Nov 2026

MODE: A (`src/lib/server/decrypt-guard.ts` decryptMonitor; tests). Quality gate on L371 returned FIX MINORS: 3 of 9 lenses, light mode. All of it is acted on here.
**FOUND:**
1. `decryptMonitor()` counted "since midnight SAST" from the database's now(), with no upper bound. Every test of it depended on the moment it ran. L371's fix still failed if a run crossed midnight between seeding and reading. The supervisor ruled that a clock-dependent test is a defect.
2. L371's importer rule accepted an admin page if `requireStaff(locals, ['admin']` appeared ANYWHERE in the file. One guarded action beside an open `load` would pass, and so would a check placed after `await decryptMonitor()`.
3. L371's comments in verify-reveal described the old timing.
4. Nothing stopped another test from making a temp folder under a relative path (the L371 cause).
5. Pre-existing: verify-reveal's overall-ceiling baseline used `count(*)`, not the guard's distinct count (L368).
**FIXED:**
1. `decryptMonitor({ at })`: "today" is the SAST calendar day of `at` (default now()), bounded at both ends. The admin page is unchanged (default). The tests are clock-independent:
   - they log the read under test first;
   - they write the seed reads at that SAME instant;
   - they ask about that instant's day.
   There is no hold and no "minutes ago". A boundary test on a fixed past day (10 Mar 2020) checks 23:59:59 the day before, 00:00:00, 23:59:59 and 00:00:00 the next day.
2. `everyHandlerIsAdminFirst(src)`: every exported `load` and every form action must call `requireStaff(locals, ['admin']…)` before its first `await`. It is proven inside the test with fixtures: a fully guarded page is accepted; an open load, a late check and a wider role list are rejected.
3. The stale comments were replaced with the new reasoning.
4. `tests/unit/test-temp-dirs.test.ts`: no `mkdtempSync` in tests/ unless under `os.tmpdir()`.
5. The baseline is now distinct, as the guard counts.
**NOT DONE (gate's alternative):** a role gate for all of /admin in `hooks.server.ts`. It is a defence-in-depth idea, an app change to a shared file, and out of this test-only scope. Offered to the supervisor.
**RED:**
- Old `decryptMonitor` against the new boundary test: 1 failed (it cannot be asked about a day).
- Temp-dir guard: a planted `mkdtempSync('test-results/x-')` is caught; the real tree is clean.
- Predicate: the openLoad fixture passes the OLD text-only check and fails the new one.
**TESTS:** decrypt-guard, verify-reveal, evidence, guard-blind, lockdown, lockdown-rule, security-console, test-temp-dirs: 60 passed, 1 to-do. Audits PASS: type-ratchet, security-boundary, monitor-boundary, log-scan, secret-scan, no-raw-html, staff-authz.
**PROCESS NOTE:** Python heredoc edits turned `\b` into a backspace byte twice in this loop. Found by the failing fixture, and fixed with a node byte replace.
GUARD: `tests/tier1/decrypt-guard.test.ts` (boundary + predicate fixtures); `tests/unit/test-temp-dirs.test.ts`

## L373 · TEST DEFECT (CI on build/evidence 466aa0c, supervisor 23 Nov): lockdown.spec.ts timed out claiming its ticket on a busy database — 24 Nov 2026

MODE: test-only (`tests/e2e/lockdown.spec.ts`; no app change).
**FOUND:** in CI, `lockdown.spec.ts:50` failed on Chromium, WebKit and mobile Safari with `page.waitForEvent('load')` timing out in `submitForm`. It passed on Firefox and mobile Chrome. The error-context snapshot shows the CI database held 587 open tickets, 559 of them Tier 1. The expert queue is paged and oldest-first (`ORDER BY severity_tier, created_at`, LIMIT/OFFSET), which is correct triage. So the ticket the spec had just raised was not on page 1, its Claim button never rendered, and the click waited until the load wait expired. The Chromium-family jobs run more specs first, so their database had more backlog. It is a test defect, not a product one: the spec assumed where its ticket would sit.
**FIXED:**
- Both claims in the spec (before the lockdown, and "claiming still works" during it) go BY TICKET ID through the server's claim action. Each is proven in the database (`claimed_by` = the expert).
- The first claim is also checked on his own "mine" list, which does not depend on the backlog.
- The spec now seeds 60 older Tier-1 tickets (more than one page) on every run, so the CI condition is reproduced each time. They are closed in `finally`.
**RED:** the old spec plus the same 60-ticket backlog, run locally: 1 failed, with the exact CI error (`TimeoutError: page.waitForEvent ... "load"`).
**GREEN:** `lockdown.spec.ts` + `admin-decrypt.spec.ts`: 4 passed (1.3 min), under the heavy lock (WS6 token), `--workers=1`.
GUARD: `tests/e2e/lockdown.spec.ts` (the seeded backlog keeps the busy-queue case under test on every run)

## L707 · docs/design/DESIGN.md — the design system written by hand as the interim Visual System stand-in — 21 Nov 2026 (website-look session)

MODE: docs-only (no app code, no test run, no dependency)
SESSION: 2026-11-21 website-look
**WHY:** the operator (relayed by the supervisor) asked for a hand-written DESIGN.md following the google-labs-code/stitch-skills `extract-design-md` recipe, to serve as the **interim stand-in for the missing `MCSA_Visual_System_v1.md`** (CLAUDE.md §1a) until that document arrives.
**BUILT:** `docs/design/DESIGN.md` — the full recipe structure (frontmatter colours map + §§1–6: atmosphere, colour palette & roles, typography, components, layout, Stitch notes). The recipe (SKILL.md + references/svelte.md + the example) was read from the repo via `gh api`; **no skill or dependency was installed**.
**PROVENANCE (every value from source, none from memory):** colours and roles from `src/lib/generated/tokens.css` (generated by `tools/gen-tokens.mjs` from `docs/extracted/overrides/theme.website.json`); fonts from `config/fonts.v0.json`; radii, shadow (`--lk-lift`), the golden-ratio spacing scale, motion (`--w-ease-house`) and component rules from `src/lib/look/look.css`; the AA-darkening of MUTED/LINE/ACCENT cited to `docs/extracted/overrides/tokens.override.json`. Both themes (light default + dark), the fixed dark-zone, and the plain help/crisis palette are all included. Marked clearly as interim; it re-derives when the Visual System doc lands and that doc then wins.
**CHECK:** all 32 unique hexes in DESIGN.md verified present in `src/lib/generated/tokens.css` (set-difference empty). No app code touched, so no build/test/axe needed.
GUARD: none possible — a hand-written reference document; the standing machine guard that the *app* stays on these values is `tests/unit/website-palette.test.ts` + the `token-diff` audit (component colours ⊆ tokens module ⊆ source palette).

## L708 · Evidence-regression failures from the website-look merge, fixed (consent, LOCKED plain-help, look guards, locator drift) — 23 Nov 2026 (website-look session)

MODE: A (consent + crisis-adjacent: wire.js, MockupApp.svelte, PopiaScreen; RED first; advisor review + quality-gate)
SESSION: 2026-11-23 website-look
**FOUND BY:** the evidence-pack final regression (build/evidence 66b532b / Tier-1 log) + Session A (CI 466aa0c), relayed by the supervisor. All trace to this session's website-look work.
**FIXES (commits ee00cf9 + the hardening after):**
- **CONSENT (real bug, class A):** the A2 continue button stayed permanently `aria-disabled` — `v.popiaOk` had been added to the GENERATED `logic.js`, which `convert-mockup` regenerated and silently wiped, so `v.popiaOk` was `undefined`. Moved it to `wire.js` (the override layer, which regeneration never touches), derived from the ticked boxes exactly as `PopiaScreen` reads each (`pc.boxBg !== 'var(--t-surface)'`). Covers BOTH the member CTA ("I agree — take me in", onboarding.spec) and the pro CTA ("I agree — verify me", expert-onboarding.spec), same gate. The A2 button looked permanently inactive from `6f7bd7e` to `ee00cf9`, and that state reached the evidence branch.
- **LOCKED (help/crisis stay plain):** `website-components` found only 2 plain blocks (A7, A8) — the composer's heavy-day `data-plain` card moved into `ComposerScreen` when A5 was rebuilt. The guard now scans the screen components too, matches bare `data-plain`, and — crucially — resolves each region's class names against its file's `<style>` block and rejects `--w-ember`, `--rel-*`, `--lk-lift`, the website display/label/hand fonts and the `scale(` press animation, so a class styled with the website look is caught (markup alone was vacuous for components). A7/A8 and the heavy-day card verified plain (`.talk`/`.later` are `--t-text`/transparent, 3px, system font).
- **help-warm (L311):** the off-screen warm-up box now carries `data-plain`, so it shapes HELP's own system font; since the website look the themed `.phone` font is DM Sans and the warm-up had been shaping the wrong font (useless) since the look landed.
- **look guards:** E4 VERIFIED badge text is caps (was "Verified", so `/^VERIFIED$/` matched nothing); `.room` restored to 48px (§9 ≥48) and its guard made numeric (≥44) instead of lowering the app; `ProVerify .ic` and the Rally compose `input` drop their rounder corners to the 3px card/button radius; Rally `.who` name/meta column gets `min-width:0` so it wraps and never clips under the WCAG 1.4.12 text-spacing override at 320 px.
- **identity-seams:** A14/A18 moved to components (`ProfileScreen`/`RoomSettingsScreen`); the test reads them there, same guard (design words as fallback, no literal identity, only A18 binds the holder).
- **Locator drift (behaviour verified, switches toggle):** `consent-session-race` reads the knob as `.sw.on`/`.sw:not(.on)` (was inline `left:23px/3px`); `switch-role` reads the title as `.tx b` (was an inline `font-weight:600` div).
RED: `wl-cdiag-detail.log` (the three consent specs, before the fix); a new behavioural guard in `wire-screens.test.ts` is false on a fresh A2 and true only after all three boxes toggle.
**VERIFICATION:** full unit suite 861/861; under the lock — consent-session-race, switch-role, onboarding, help-warm, never-cut-off all green, text-spacing's one clip (Rally) fixed; type-ratchet PASS (src 217, after `svelte-kit sync`). look-modes + expert-onboarding + session A's "I'm not safe" latency re-run in the final lock pass.
GUARD: `tests/unit/consent-words.test.ts` (popiaOk in wire.js + inactive press-animation suppressed), `tests/unit/wire-screens.test.ts` (behavioural popiaOk over all 8 tick states + the click-gate no-op), `tests/e2e/help-warm.spec.ts` (the warm-up box shapes HELP's own system font — the L311 font fix's guard, help-warm.spec.ts:66), `tests/unit/website-components.test.ts` (plain regions resolved against CSS), `tests/unit/look-kit.test.ts`, `tests/unit/identity-seams.test.ts`, `tests/e2e/text-spacing.spec.ts` (the Rally solidarity-cluster cap)

## L709 · Privacy centre can SHOW, WITHDRAW and GIVE-AGAIN the feelings special-information consent (POPIA s11(2)(b)) — 23 Nov 2026 (website-look session)

MODE: A (consent surface + health-data propagation; RED first; advisor review + quality-gate)
SESSION: 2026-11-23 website-look
**GAP (operator via supervisor):** `special_info_feelings` could be withdrawn only through the API — nothing in the app showed it, withdrew it, or let him give it again (CLAUDE.md §5, s11(2)(b)).
**BUILT:**
- SERVER: `identity.feelingsConsent(accountId)` → his LATEST `special_info_feelings` record `{granted, wordingVersion, at}` — the wording version is HIS record's (the s11 proof), not the current copy hash. `GET /api/consent` now returns `feelings`. Grant/withdraw already supported by `POST /api/consent` + `recordConsent` (append-only record with version). 
- UI (S2 privacy centre, website look): a card shows the state + the wording version he agreed to; **Withdraw** opens one honest confirmation (a host panel: what it stops — his check-ins — what it keeps — past data until he deletes it — and that the help page always works); **Give again** is an EXPLICIT act — the A2 sentence itself (`v.feelingsSentence`, bound from `popiaChecks[2].label`, never retyped), a tick, and a button disabled until ticked. Its own `data-action` + plain buttons, never a `c.toggle` switch (`switch-role`/`consent-session-race` index those by position). Signed out: the card renders no state.
- Grant/withdraw go through the existing offline-aware consent queue (`pushConsent`, newest-move-wins), so an offline move queues and says "not sent yet", never a false "withdrawn".
**PROPAGATION (enumerated):** `special_info_feelings` gates exactly ONE path — `checkin.ts` (the live `hasConsent` check at arrival). Withdrawal turns the check-in away; mood is only ever written via that gated path. `crisis-consent.ts` gates `crisis_features`/`crisis_request_once` and is fail-open, so **help is never gated by feelings** (Tier-1 + e2e prove the numbers still show when withdrawn). Withdrawal stops future processing; it does not erase past check-ins (that is s24 Delete, a separate act) — the confirmation says exactly this.
**RE-GRANT NOTE (OPEN — operator has NOT confirmed):** the old `POST /api/consent` comment said A2 acks are "only re-granted on the A2 screen." No LEDGER/OPERATOR_DECISIONS *decision* records that — it was a code-comment implementation choice. Re-grant in S2 was built per the supervisor-relayed instruction and is an explicit act (not a one-tap toggle), but **the operator has not confirmed S2-vs-A2**; it STAYS AS BUILT pending their answer and is NOT recorded as confirmed (supervisor, 26 Nov). If the operator says A2-only, the S2 give-again moves there.
**COPY:** all new strings in `config/copy-overrides.v0.json` (`additions.feelings*`), each marked **⟦NEEDS-SOURCE⟧** (clinician + lawyer); the only sourced clause is yourRights' "the help page keeps working". Listed in the tip.
RED: `tests/tier1/identity-consent.test.ts` (feelingsConsent + withdraw→storeCheckin consent_required→re-grant→ok) written before `feelingsConsent()` existed; `tests/unit/wire-screens.test.ts` (state surfaces, A2 sentence bound, handlers, signed-out blank).
GUARD: `tests/tier1/identity-consent.test.ts`, `tests/unit/wire-screens.test.ts`, `tests/e2e/feelings-consent.spec.ts` (signed-in show → withdraw → check-in 403 + help works → give-again → check-in 200)
**VERIFIED (under the lock, DB mcsa_wl_test):** Tier-1 `identity-consent` 8/8 (incl. the new feelings show → withdraw → `storeCheckin` consent_required → re-grant → ok); e2e 13/13 — `feelings-consent.spec` (signed-out blank; signed-in show → withdraw → check-in 403 + `/help` numbers visible → explicit re-grant → check-in 200) + `look-modes` (S2 with the new card, axe at 5 configs). Full unit suite + type-ratchet (src 217) green; token-diff, no-raw-html, ratchet PASS.
**GATE: BLOCKED — all findings fixed and verified by tests, RE-GATE PENDING.** The full nine-lens + critic gate ran 26 Nov (19 agents) and its verdict was **BLOCK**. The findings below are all fixed (commit 275c0fe) and the fixes are verified by Tier-1 + e2e, but a test-verified fix is NOT a clean gate: L709 is not closed until a **re-gate on 275c0fe+ comes back clean** — that is the first task next round (supervisor, 26 Nov). Findings fixed:
- BLOCKER (fidelity, read-after-write race): the confirm handlers re-read the server BEFORE the write landed (`pushConsent` deferred the POST behind an IndexedDB `removeWhere`; the `loadFeelingsConsent` GET fired first and deterministically won), so the card showed the PRE-change state the whole session — the s11(2)(b) surface showing the opposite of his live consent. FIX: `pushConsent` returns its write promise; the confirm handlers `await` it before re-reading; no optimistic flip (offline stays truthful). e2e now asserts the card flips IN SESSION (the prior reload masked it).
- BLOCKER (informed consent, re-grant panel): the A2 sentence's "…for the purposes above" was a dangling reference — the panel showed none of the purposes, so the re-grant was not informed/specific (s26/s27). FIX: the panel renders the A2 "Special personal information" purposes (`v.feelingsPurposes`, bound from `popiaSections`) above the sentence.
- MINOR (version label): the withdrawn-state card labelled the WITHDRAWAL row's version "the words you agreed to"; the version line now shows only when granted.
- MINOR (copy): `feelingsOn` no longer claims "colour your avatar and route help" (checkin.ts only records); those uses are named in the A2 notice on the re-grant panel.
- PRE-EXISTING, not L709 (worklist #160 / E-126): `saveOrQueue` swallows a 4xx on a live send, so a refused withdrawal shows no error (the card stays truthful). Left to its worklist item; flagged for the next round.

## L710 · Room message box sent nothing in a members-only room he had not joined (CI recovery-feed.spec.ts:107, all browsers) — 28 Nov 2026 (Screens and look workstream)

MODE: B (member screen; no store, no crisis code)
SESSION: 2026-11-28 Screens and look (workflow v2), on `claude/website-look`
**DEFECT:** in a members-only room (Better Man Journey) he had not joined, `/api/rooms/bmj/about` answers 404 `bad_room`, and the host stores `{ denied: true }` (L626, `be26974`). The Resources block in `wire.js` (L613) checked only `if (ab)`, then ran `ab.rules.map` on undefined, so EVERY render of the room threw "Cannot read properties of undefined (reading 'map')". The message box and Send never reached their handlers: no /api/posts request, and his words stayed in the box with no error shown. CI timed out on build/evidence `bc82a6f`. It reproduced locally on `66fb61d`, Chromium (an exposed-view-model probe found the page error on every render).
**FIX:** `if (ab && !ab.denied)`. The design's labelled resources list stays for a refused About. The room-settings reader (L626) already handled `denied`.
**RED:** `tests/unit/room-about-denied.test.ts` failed with the CI error on the old code (render throws; savePost never called). GREEN now; `wire-screens` 63/63 with it.
**CHECKS:** Chromium `recovery-feed` + `text-spacing` + screenshot 6/6. text-spacing (the CI "experts clipped" failure) already passes on this branch (L708). Screenshot: `mcsa-shots/L710-room-after.png` (375 px, light, demo data).
**OPEN / LISTED:** (1) after he joins, the About stays `denied` for that room until the page is reloaded (askOnce asks once), so Resources keeps the demo list. Stale, not wrong. To check with the L626 owner. (2) In the 375 px shot the JOIN pill does not show, though the accessibility tree has it ("Join this room"); its placement at phone width needs a check. (3) build/screens and build/evidence still carry the bug until this merges.
GUARD: `tests/unit/room-about-denied.test.ts`
GUARD: `tests/e2e/recovery-feed.spec.ts`

## L711 · theme-switch.spec.ts:11 failed on CI WebKit and mobile Safari only — 28 Nov 2026 (Screens and look workstream)

MODE: B (test synchronisation; no app code)
**FINDING:** CI (build/evidence `bc82a6f`): after choosing Dark, `/access` → "Light" never cleared `data-theme="dark"` within 10 s. The theme code is identical on `claude/website-look`, where the spec passes locally on webkit and mobile-safari (4/4 each). Likely cause (UNPROVEN, not reproduced): the server cannot know the choice kept on the phone, so `/access` arrives with "Light" checked and shows "Dark" only once the page has started. On a slow runner the tap on "Light" landed first, a no-op on an already-checked radio.
**CHANGE:** the test waits until the page shows his kept choice ("Dark" checked, 15 s) before tapping "Light". Only CI on WebKit can confirm it.
**LISTED:** the brief wrong radio before the page starts is a small honesty gap in the product (the screen shows "Light" when he chose "Dark"). Not fixed here.
GUARD: `tests/e2e/theme-switch.spec.ts` (cause unproven; CI confirms or refutes)
## L320 · CI's expert claim specs assumed the queue fits on page 1 (CI at 466aa0c: 573 open tickets, 12 pages) — 23–24 Nov 2026

MODE: A (crisis path: the expert's claim view; tests only, no app change)
SESSION: session A, on the supervisor's top-priority request (23 Nov)
**REPORT:** CI on build/evidence 466aa0c failed four expert specs that pass locally: expert-live-banner:33 (claim button never clickable), expert-refresh:10 (expected 51 rows, got 50), expert-view-claimed:10 (its ticket not in the list), expert-view-claimed:53 (claim timeout).
**ROOT CAUSE (proven):** CI's own page snapshots show 565–574 open tickets ("Page 1 of 12"). CI runs the Tier-1 vitest suite and then the browser suite on ONE database, and the vitest suite leaves ~520 open tickets (counted on `mcsa_sa1_test` after a full run: 495 Tier 1 from help). Since L301 the queue shows 50 a page, Tier 1 first, then the longest waiting, so a new ticket lands on the last page; the four specs looked only at page 1. The app was right (count line for the whole queue, pager links): not L313 (its diff does not touch the query), not a lost ticket.
**FIX (tests):** `tests/e2e/expert-queue.ts` — `findOpenTicket` follows the page's own "Next" links until the ticket's row is shown (fails if no page has it); `openTotal` reads the whole-queue count line. The three claim specs find their ticket that way. expert-refresh asserts the count line is unchanged before the tap, has gone UP after it (a lease returned by an earlier spec can add more than one, ST5; the L147 fault leaves it exactly as it was), and that the new ticket is reachable by its id — twice. Nothing relaxed: every original check is still made, on any page.
**OPERATOR (23 Nov ~23:30, via the supervisor):** "Top of queue" — the banner's "Reload the list" goes to page 1, the fair order stands, no jump to the newest. Already what is built; recorded in `operator/OPERATOR_ANSWERS_2026-11-08.md`.
RED: the unchanged specs on a crowded DB (full Tier-1 run first): 4 failed, exactly CI's four (`scripts/dev/l320-red-e2e.log`).
**TESTS (DB `mcsa_sa1_test`, under the lock, Chromium, --workers=1):** crowded (Tier-1 run first): the three specs + expert-queue-paging 9/9 (`l320-green2-crowded-e2e.log`); fresh DB: 7/7 (`l320-green2-fresh-e2e.log`). A first crowded run failed expert-refresh on an exact "+2" (530 vs 531: a returned lease), which is why the count check is "went up". MUTATION: the refresh form without `data-sveltekit-reload` (the L147 fault) → expert-refresh fails (count stays 516; `l320-mut-e2e.log`); page restored (no diff). Audits: type-ratchet, secret-scan, log-scan, no-raw-html PASS. Not run: the quality-gate (tests-only unit; supervisor approved the design).
**CI-DESIGN ITEM (handoff, supervisor):** CI runs vitest and e2e on one database, so e2e starts with ~520 open tickets; e2e should start from a clean seeded DB. Not changed here (`.github/workflows/ci.yml` is shared).
**NOT MINE:** expert-onboarding (the "I agree — verify me" button stays disabled) is the website-look consent gate; fixed on claude/website-look 873d7ae (redesign session).
GUARD: `tests/e2e/expert-queue.ts` (+ the three specs; a ticket on no page fails); `tests/e2e/expert-refresh.spec.ts` (mutation-checked against L147).

## J1 — "Your places": each role can reach its pages from inside the app (Dec 1 journeys, 29 Nov)
FINDING: the app linked to none of /tools, /journal, /goals, /firesides, /grootman, /admin; no role's journey ran end to end without typing an address. Now `/api/me` carries `doors` (`src/lib/server/doors.ts`, by role + "mentors anyone"), shown on S1 Settings; links only, every page still checks the role. Admin sign-in lands on /admin. S1's two dead buttons (Account, Notifications) are marked "Coming soon", not tappable.
**CHECKS:** unit+Tier-1 1432/1432; audits 25/25; Chromium vs production build: journeys 6/6 (man, grootman, pro, moderator, admin, signed-out), a11y, crisis-path, look-modes, scan-steps, staff-authz green. One reviewer (not the full gate; non-crisis). Words ⟦COPY-UNREVIEWED⟧.
GUARD: `tests/e2e/journeys.spec.ts`
GUARD: `tests/unit/doors.test.ts`

## J2 — DEFECT: a long expert handle clipped on A22 at 320 px under the text-spacing override (likely the CI text-spacing failure)
The result depended on which specs ran first (a synthetic `a11y_expert_…` handle from another spec). RED made deterministic (the spec now always meets one long handle: "experts: 1 clipped"); fix: the name wraps (`overflow-wrap: anywhere`). GREEN after.
GUARD: `tests/e2e/text-spacing.spec.ts`

## J3 — DEFECT: J1 review (one reviewer) = BLOCK, 4 majors; all fixed, RED first where a test could show it
(1) admin sign-in landed on a desk with no way to the queues or the app: /admin now links /moderate, /review, the app. (2) `node_modules` was committed as a symlink: removed, ignore rule fixed. (3) a man who had just joined saw no places until a reload: sign-up now reads his doors. (4) three journeys skipped on a failed sign-in: they now fail. Also: a verified expert gets the /review door; ended mentorship covered; text-spacing asserts its stub rendered.
FINDING (harness): the shared demo moderator's one-time code collided across parallel workers, failing whichever staff spec lost the race; `signInAsDemoModerator` retries once after the 30 s step. Chromium 127/127 (journeys 7/7, a11y, admin, onboarding, staff-authz, crisis-path, reports, text-spacing). Not re-reviewed (spend limit); listed: staff pages still have no "back to the app" link except /admin.
GUARD: `tests/e2e/journeys.spec.ts`
GUARD: `tests/e2e/targets.ts`

## J4 — DEFECT: five working screens still said "On the fire. Not live yet."; the inventory's per-screen headings were stale
`ON_THE_FIRE` carried sticker, profile, member, search and the moderator queue although the inventory's own L616 update lists them as working or partly working. Now tagged: exactly A13, A17, A25 (DEMO ONLY) and D1, D3, E5 (their own content is the design's sample). The inventory's 17 stale headings corrected to its L616 statement. **Count: 29 of 40 WORKS, 8 PARTLY, 3 DEMO ONLY**, held by a unit test; a re-read of the record, not a fresh walk of each screen.
**CHECKS:** unit+Tier-1 1432/1432; audits 25/25; Chromium 134/134 (look-modes, a11y, crisis-path, scan-steps, screens-*, journeys). No reviewer run (usage pause).
GUARD: `tests/unit/website-components.test.ts`

## J5 — staff pages lead back to the app; DEFECT: the shared demo moderator's one-time code still collided across test workers
`/moderate` and `/review` now end with "Back to the app" (`src/lib/AppLink.svelte`, to Settings, where "Your places" is); `/expert` left to Crisis. Harness: J3's single retry was not enough (a busy run locked the demo moderator out again: the journeys moderator test failed after 1.8 min). One-time-code steps are now reserved across workers in a temp file under an atomic mkdir (`tests/e2e/targets.ts` `reserveStep`), so no two workers use the same 30-second step.
**CHECKS:** Chromium 125/125 twice in a row (journeys, a11y, scan-steps, text-spacing, reports, staff-authz, crisis-path, admin, expert-onboarding); the staff runs take about 1.5 min longer. No reviewer (usage pause). Test-harness only: no app code reads the reservation.
GUARD: `tests/e2e/journeys.spec.ts`
GUARD: `tests/e2e/targets.ts`

## K1 — the website look for a script-less, server-built page (operator, 29 Nov, relayed: "speed up the website look"; refusal page "Website look, 5 languages")
`tools/gen-tokens.mjs` now also writes `src/lib/generated/look-static.ts`: `LOOK_STATIC_CSS` (one style block, 1.9 KB, from `theme.website.json` + `config/fonts.v0.json`; styles body, main, nav, section, h1, p, a.go, .note, which is the staff refusal page's own markup) and `LOOK_STATIC_CSP_FONT_SRC`. Help links in `nav` stay plain. Light only (no script can read his theme choice). RED: the module did not exist; unit 6/6 after (colours from the theme file, 4.5:1 computed, 48 dp, focus ring, only /fonts URLs).
**CHECKS:** unit+Tier-1 1438/1438 on a fresh DB; audits 25/25 (token-diff included); looked at 375 px, no overflow at 320 px (a mock of the refusal markup; the real page is Crisis's). **NOT DONE:** not wired into `staff-gate.ts` (Crisis's branch `wip/staff-deny-default`); no reviewer. Seen in passing: `tests/tier1/firesides.test.ts` "audit log records that he joined" fails on a DB with leftover e2e data (passes fresh): its owner's.
GUARD: `tests/unit/look-static.test.ts`

## J6 — DEFECT: reviewer on J3–J5 + K1 = BLOCK (1 major, 6 minors); all fixed
Major: a verified expert's sign-in landed on `/expert` with no way back to the app or his places: `AppLink` now on `/expert` and `/verify` too, asserted in the pro journey. Minors: one-time-code queue fails by name past 90 s and clears a stale lock by rename; the demo moderator's session is reused per worker (22 staff specs now 2.0 min); the K1 generator test regenerates into a temp folder and compares byte for byte; `token-diff` now reads `look-static.ts`; help links keep a plain focus ring; headings wrap; three stale inventory bullets corrected. Found by the sweep meanwhile: two reports on `/moderate` gave two identical "AI suggestion" landmarks (axe landmark-unique): each is now named by its report.
**CHECKS:** unit+Tier-1 1439/1439 (fresh DB); audits 25/25; Chromium 158/158 (every staff spec, crisis-path, text-spacing). Not re-reviewed after these fixes.
GUARD: `tests/e2e/journeys.spec.ts`
GUARD: `tests/unit/look-static.test.ts`
GUARD: `tests/e2e/a11y.spec.ts`

## J7 — DEFECT: third reviewer on J6 = BLOCK (1 major, 4 minors); fixed
Major: reusing the demo moderator's session (J6) made the demo rehearsal time a "signs in with a second factor" step that never went through the form: submission evidence would have shown a fake step. `signInAsDemoModerator(page, { fresh: true })` now always uses the real form and second factor; the rehearsal and the reports spec use it. Minors: the stale-lock clear re-checks what it moved and puts back a live lock; the pro journey asserts where "Back to the app" goes; each "AI suggestion" landmark on /moderate is named by its own visible report heading (no invented number).
**CHECKS:** unit+Tier-1 green, audits 25/25; Chromium 70/70 (journeys, demo-rehearsal, reports, ai-assist, a11y, admin-chain). Not re-reviewed.
GUARD: `tests/e2e/demo-rehearsal.spec.ts`
GUARD: `tests/e2e/journeys.spec.ts`

## U1a — DEFECT (UI/UX audit, 6 Dec): words broken mid-word in titles and chips
"Notificatio-ns" (A26 title) and "Relationship-s", "Fatherhoo-d" (A5 room chips at 320 px). RED: the new measured check found exactly these. Fix in the kit: `.lk-title` is fluid (`clamp(28px, 8.6vw, 38px)`) and breaks only a word longer than the line; A26's bar moves "Mark all read" under the title instead of squeezing it; A5's chips put the faces above the name. Help and crisis untouched.
**CHECKS:** no-mid-word-breaks 375 + 320, text-spacing, look-modes, a11y: Chromium 68/68. No reviewer yet (batched with U1b).
GUARD: `tests/e2e/no-mid-word-breaks.spec.ts`

## U1b — the craft layer: every row and pick answers a press; a screen change eases in (audit 6 Dec; operator "expensive without being expensive")
Press: a tint on rows, picks and card links in every mode (no motion, so it holds in Battery saver and Calm screen). Screen change: 180 ms opacity + 6 px rise on the look's screens, only without reduced motion and never in Battery saver or Calm screen; help and crisis are not part of the look and have no motion (measured). Nothing downloaded. RED: the enter animation and the row press rule did not exist (2 of 4 failed).
**CHECKS:** unit+Tier-1 green, audits 25/25; Chromium 131/131 (feel-craft, a11y, look-modes, text-spacing, no-mid-word-breaks, journeys, crisis-path, scan-steps).
GUARD: `tests/e2e/feel-craft.spec.ts`

## U1c — DEFECT: U1b broke two approved rules and was committed with 3 unit tests red; reviewer BLOCK on U1a/U1b; fixed
My error: `ad05f09` was committed and pushed while `look-kit` and `text-size-seam` were red (the chain did not stop on a failed test). (1) His text-size setting: every size is `calc(Npx * var(--lk-a))`; the fluid clamp broke that form, reverted (the A26 bar wrap alone keeps the title whole). (2) The approved look allows no keyframes: the screen ease-in is now a TRANSITION from `@starting-style`. Reviewer (one, non-crisis) = BLOCK: a 24-character handle could overflow a centred title (A15, A23): `.lk-title` gets `max-width: 100%; min-width: 0`. Minors fixed: a screen holding a plain help or distress card never fades in (`:not(:has([data-plain]))`); a chosen pick keeps its contrast while pressed. The no-mid-word check now exempts only handles and codes (underscore or digit) and was shown RED again on the old code.
**CHECKS:** unit+Tier-1 1439/1439; audits 25/25; Chromium 131/131. GUARD for the process error: run tests before `git commit` as separate steps, never chained after a pipe.
GUARD: `tests/e2e/no-mid-word-breaks.spec.ts`
GUARD: `tests/e2e/feel-craft.spec.ts`
GUARD: `tests/unit/look-kit.test.ts`

## U2a — /signin and /recover wear the website look (UI/UX audit 6 Dec, gap 1)
One shared page shell (`src/lib/look/LookPage.svelte` + `.lk-page` in look.css) styles the names native pages already use (h1, .sub, label, input, .primary, .ghost, .quiet, .err, .codes), sized through his text-size seam; the help link stays outside it, plain. /signin and /recover moved onto it (their own look styles removed). RED: native-look 3/3 failed before.
**CHECKS:** unit+Tier-1 1442/1442; audits 25/25 (token-diff included); Chromium 118/118 (native-look, a11y, text-spacing, scan-steps, crisis-path, onboarding, recovery). Light and dark looked at, 375 px.
GUARD: `tests/e2e/native-look.spec.ts`

## U2b — /tools, /directory, /firesides, /access wear the website look (UI/UX audit 6 Dec, gap 1)
Same shared shell; each page's own colours and fonts removed, its cards and parts restyled from tokens (sizes through the text-size seam). The shell's label rule now touches only labels around text fields (it had stacked /access's radio buttons). `access-settings.spec.ts` now proves his text size by whichever mechanism the page uses (the look's seam, or browser zoom for pages not yet in the look). LISTED, not done: the settings panel inside /access (AccessSettings.svelte) keeps its own older styling (round pills, the browser's default radios) — its own small unit.
**CHECKS:** unit+Tier-1 1442/1442; audits 25/25; Chromium 150/150 (native-look 6 pages, a11y, text-spacing, scan-steps, tools, firesides, directory, access-settings, offline-pages, crisis-path). Light, 375 px, looked at.
GUARD: `tests/e2e/native-look.spec.ts`
GUARD: `tests/e2e/access-settings.spec.ts`

## U2d — the moderator desk (/moderate) and expert checks (/verify) wear the website look
Same shared shell; their own colours and fonts removed; cards, buttons and AI-suggestion boxes from tokens, sizes through the seam. /expert and /review are Crisis and security's crisis-path pages: offered the shell, not restyled here. RED: the new signed-in native-look case had no shell to find.
**CHECKS:** unit+Tier-1 1442/1442; audits 25/25; Chromium 82/82 (native-look incl. signed-in staff, a11y, reports, rally, ai-assist, staff-authz, expert-onboarding, journeys, firesides).
GUARD: `tests/e2e/native-look.spec.ts`

### LOOK-U4 — consent cards (A2b): icons + On/Off in words (6 Dec)
Files: src/lib/screens/ConsentScreen.svelte, src/lib/look/Icon.svelte (Lucide chart, mail), tests/e2e/consent-cards.spec.ts. Consent wording unchanged (consent-words green).
Audits: audit:all exit 0; vitest 195 pass; e2e consent-cards + a11y + look-modes + text-spacing + no-mid-word-breaks + onboarding 77 pass.
Open: dead "What each one means" link (also in mock-up A2b) — operator/lawyer question, not changed.
GUARD: `tests/e2e/consent-cards.spec.ts` (state word matches aria-checked; no bare-letter glyph).
U4b (review nit): S2 privacy centre switches get the same icons + On/Off word (PrivacyScreen.svelte); S2 case added to consent-cards.spec.ts. Reviewer (sonnet): PASS. vitest 1442 pass, e2e 75 pass, audit:all 0.
GUARD: `tests/e2e/consent-cards.spec.ts` (S2 case).

### SPEED-1 — parallel mutation runs (opt-in) + local build skip (6 Dec, operator "coolio" to free speed-ups 1-3)
Files: tools/mutation-run.mjs (--workers N: N copies of the seeded test DB, made from it as template, dropped after), tools/mutation-worker.mjs (each run takes a free DB slot by O_EXCL lock; never a non-zero exit for a wait-out reason, since the command runner reads that as "killed"), scripts/dev/build-if-changed.sh (local only), tests/unit/mutation-worker.test.ts. Default (--workers 1) unchanged.
Measured, passkeys: --workers 1 = 542 s, --workers 3 = 407 s (1.3x on 4 CPUs: CPU-bound); 127/127 mutants same status, 0 differ. Build skip saves ~10 s per unchanged build. Stryker incremental NOT used: the command runner can't see test changes, so it would reuse stale "survived" results.
Audits: audit:all exit 0 with DB env (none skipped). One earlier audit:all exit 1 against the default DB was not reproduced, not explained.
GUARD: `tests/unit/mutation-worker.test.ts` (refuses non-test DB, bad args); equivalence = per-mutant diff above (manual, re-run when the runner changes).

### LOOK-U3 — A19/A20/A26/A17 layout + empty states (8 Dec, after the operator's "resume the build too")
Files: src/lib/look/EmptyState.svelte (new), DmListScreen/DmScreen/NotifsScreen/SavedScreen.svelte, wire.js (+dmMsgsLoaded: no "no messages" flash while a thread loads), config/copy-overrides.v0.json (+7 additions, COPY-UNREVIEWED, no facts; Saved gives no "tap to save" hint, saving isn't built), tests/e2e/empty-states.spec.ts.
A20: Report + Block on their own row, equal, 48px, never in a menu; messages sit by the message box. Empty lists: icon + line + next step only where one exists; empty filter offers Show all.
Audits: audit:all exit 0 (25/25, DB env); vitest 1447 pass; e2e 136 pass (empty-states, dm, notifications-learn, a11y, text-spacing, no-mid-word-breaks, look-modes, feel-craft, scan-steps, crisis-path). Slip: 2 type errors (v used before declared) caught by type-ratchet before commit, fixed.
GUARD: `tests/e2e/empty-states.spec.ts`; type-ratchet (caught the slip).
U3b (reviewer sonnet: PASS, 3 medium): A19 empty line now "No messages yet." (the old second sentence left out experts who write first); test asserts the exact text; A20 Report/Block fully on screen at 320px tested. Listed, not fixed: a real thread that fails to load shows a blank thread with no error (pre-existing; needs a host failure state); EmptyState's role="status" may not be announced when inserted (needs an always-mounted live region); A17 empty state untested (Saved is demo data).
SPEED-1b defect: build-if-changed.sh hashed only src/ static/ + build config and skipped a rebuild after config/copy-overrides.v0.json changed, so a test ran against a stale build (it passed only because its check was loose). Now hashes every file except tests and prose; probe confirmed (a new config file triggers a rebuild).
GUARD: none possible — as an automatic test without a build-in-the-test fixture; the probe above is manual; the helper is local-only, never CI. Operator review per RT1.
GUARD: `tests/e2e/empty-states.spec.ts` (exact A19 text; A20 at 320px).

### LOOK-U5 — onboarding A1 Role fork + A3 Describe your avatar (8 Dec)
Files: src/lib/screens/RoleScreen.svelte (greeting + choices in the thumb zone, chevrons; words unchanged), src/lib/MockupApp.svelte (A3 describe panel only: class lk, display type, look fields/buttons, demo line = info mark not a dashed box, words unchanged; other host panels untouched), tests/e2e/onboarding-look.spec.ts.
Found on the way: .lk-page (look.css) is for whole native pages (static, block, 100vh) and fights a host panel; used .lk alone.
Audits: audit:all exit 0 (DB env); vitest 1447 pass; e2e 143 pass (onboarding-look, avatar-describe, onboarding, switch-role, expert-onboarding, a11y, text-spacing, no-mid-word-breaks, look-modes, feel-craft, scan-steps, crisis-path).
GUARD: `tests/e2e/onboarding-look.spec.ts`.
U5b (reviewer sonnet: PASS, 3 low): A3 "nothing matched" line no longer all-caps (sentence style), A3 panel on the page tone like every look screen, A1 bottom padding back to the kit's 112px (clears the sync line). Tests added: HELP on top and one tap to A8 from A1 and A3; the no-match line is not uppercased. e2e 77 pass, audit:all 0.
GUARD: `tests/e2e/onboarding-look.spec.ts`.

### LOOK-U6a — E4 on-call switch + D2 rally choices (8 Dec)
Files: src/lib/screens/ExpertDashScreen.svelte (on call in the look's colours, dot + word + aria-pressed; header wraps so the title stays one line), ModQueueScreen.svelte (rally choices stacked, one line each), tests/e2e/staff-look.spec.ts.
Defect found: E4's on/off colour came from the demo's own state field, which wire.js leaves stale when the server's switch differs (on could draw as off). The new state reads the label, which follows the server.
Audits: audit:all exit 0 (DB env); vitest 1447 pass; e2e 73 pass (staff-look, never-cut-off, a11y, text-spacing, no-mid-word-breaks, look-modes).
GUARD: `tests/e2e/staff-look.spec.ts` (aria-pressed + word flip together). Stale-colour case with a real server switch not exercised (needs a staff sign-in fixture) — listed.
U6b next: E5, D1, D3 are still inline mock-up markup in Phone.svelte (rounded cards, dashed note): rebuild as look screens.
U6a-b (reviewer sonnet: PASS, 1 medium): E4's toggle kept a name that flipped to "Off" (read "Off, not pressed"); now one name "On call", state by aria-pressed + filled/hollow dot + fill. Test asserts the stable name and that fill and dot change (the old "not black" check was vacuous).
GUARD: `tests/e2e/staff-look.spec.ts`.

### LOOK-U6b — E5 Session thread, D1 Room health, D3 Escalation rebuilt in the look (8 Dec)
Files: src/lib/screens/{SessionScreen,HealthScreen,EscalationScreen}.svelte (new; same v, words unchanged; D3 chosen path by aria-pressed + ring; E5 supervision line an info line, not a dashed box), tools/convert-mockup.mjs (3 seam entries), src/lib/mockup/Phone.svelte (regenerated: only those 3 blocks changed; converter's drift check passed), tests/unit/text-size-seam.test.ts (the 40px bar height check follows D1 to its component; shown to fail at 4px), tests/e2e/staff-look.spec.ts.
Audits: audit:all exit 0 (DB env); vitest 1459 pass; e2e 131 pass (staff-look, crisis-path, scan-steps, a11y, text-spacing, no-mid-word-breaks, look-modes, never-cut-off, feel-craft).
GUARD: `tests/e2e/staff-look.spec.ts`; `tests/unit/text-size-seam.test.ts`.
U6b-b (reviewer sonnet: PASS; regeneration reproduces Phone.svelte): E4 colour checks polled (transition-safe), run 3x green. LISTED (pre-existing, demo "On the fire" screens): Start, send and Record decision are live-looking buttons with no handler, so a screen reader hears working buttons; needs a demo-state treatment decided for all On the fire screens at once.
GUARD: `tests/e2e/staff-look.spec.ts` (repeat-each 3).

### U7 — Best-experience motion + opt-in sound (Screens and look, 8 Dec 2026)
Files: src/lib/look/sound.svelte.js (new, WebAudio tone, no file), look.css (A4 react spring, A20 sent-bubble rise), Home/Dm/SettingsScreen.svelte, phone-mode.js BUILT.sound=true, copy-overrides (soundsName/soundsWhat COPY-UNREVIEWED), tests/e2e/best-motion.spec.ts.
Gated: Best only (no data-mode), not Calm screen, not reduced motion, never a screen with a data-plain help/distress card; sound off by default, kept on this phone. Audits: audit:all 0, vitest 1459, e2e 17/17.
Defect in loop: first look.css edit silently not applied, test went RED on it. GUARD: tests/e2e/best-motion.spec.ts (transition-property checks).
Open: operator to look at A4/A20/S1 before more screens get motion; "Sounds on/off" status line is build wording.
U7b — reviewer (sonnet) FAIL on U7, fixed: send tone now only after the server took the message (MockupApp sendDm r.ok); sound also silent under reduced motion, Calm screen and any on-screen data-plain card; other-tab switch followed; A20 rise targets the last .row only; switch named by its label. vitest 1462, e2e 24/24, audit:all 0.
GUARD: `tests/unit/sound-gate.test.ts` (shown RED with the tone moved out of r.ok) + `tests/e2e/best-motion.spec.ts` (reduced motion / Offline-ready / Calm / plain-card / newest-bubble cases).
LISTED: switch still shows under Calm screen (sound muted there, no note); switch track uses an inset box-shadow line like the existing radios.
U8 — motion rollout (operator 8 Dec, via supervisor: "Roll it out"). 21 member screens carry data-motion (exact list guarded); one rule set in look.css: button/row press spring, first 8 list rows rise in 30 ms apart, A20 newest message. Still on purpose: help, crisis, A9 check-in, A5 composer, A12 rally, A2/A2b consent, S2, staff. Sound moved into the host, only after the server said ok: reaction turned on, DM or sticker sent, room joined (A4 tone used to play on the tap, before confirmation). vitest 1464, e2e 93/93, audit:all 0.
GUARD: `tests/unit/sound-gate.test.ts` (shown RED with a tone ahead of the reply) + `tests/e2e/best-motion.spec.ts` (real saved post; refused save silent; silent under reduced motion, Offline-ready, Battery saver, Calm, plain card).
U8b — reviewer (sonnet) FAIL on U8, fixed: a confirmed Solidarity on the still A12 rally played the tone (sound now needs every screen on show to be marked, so A12 or an A9 sheet keeps it silent); no join tone at all (support-room membership can imply health status); row stagger removed (it delayed press feedback) and base press transitions kept; A16 Search rows never re-rise per keystroke. vitest green, e2e 83/83, audit:all 0.
GUARD: `tests/e2e/best-motion.spec.ts` (still-screen-on-show case, row delay 0s + box-shadow kept, A16 rows) + `tests/unit/sound-gate.test.ts` (no join tone).
LISTED: sound e2e legs skip (marked DID NOT RUN) without a database; sticker tone has no e2e of its own.
U8c — S1 Sounds line no longer mentions room joins (no join tone since U8b). GUARD: none possible — copy accuracy is a human read; operator reviews the line.
U9 — A17 Saved made real (supervisor relaying operator 6 Dec order: make the mock-up screens fully work). Migration 0046 operational.saved_posts (FK cascade from account and post); src/lib/server/saved.ts (save only a post he may see; list only what he may still see); /api/saved GET+POST; feed mySaved; s23 export adds saved post ids (one line in rights.ts — told Crisis). A4 real posts get a Save button (changes only after the server's yes); A17 lists from the server with loading, error + Try again, empty; Remove. Demo posts have no Save. Copy COPY-UNREVIEWED.
GUARD: `tests/tier1/saved.test.ts` (shown RED with the still-visible filter removed) + `tests/e2e/saved.spec.ts`. vitest 1470, e2e 89/89, audit:all 0.
U9b — migration renumbered 0046 → 0047_saved_posts.sql (Crisis already holds 0046 on wip/delete-keeps-ticket; supervisor). Reviewer (sonnet) PASS on U9; its findings done: stale list loads ignored (sequence), one request per double tap, focus moves to the list when a row is removed. Sign-out already reloads the page (no stale list). LISTED: s23 export lists saved ids even for posts later hidden (ids only); GET /api/saved not rate-limited (capped at 100).
GUARD: `tests/e2e/saved.spec.ts` (focus after Remove); race fixes have no deterministic test — GUARD: none possible — timing race between two fetches, operator review.
U9c — the Screens List (docs/plan/screen-inventory-2026-11-09.md) marks A17 WORKS; 'saved' leaves the On-the-fire tag set; the inventory test now expects 30 of 40. GUARD: tests/unit/website-components.test.ts (tag set == inventory DEMO ONLY list; WORKS count).
U10 — D1 Room health from real data (operator 6 Dec order, via supervisor). src/lib/server/room-health.ts inside the staff summary (moderators/admins, second factor): per open or sensitive room (private Firesides out) 14 SA days of top-level posts, this week vs last, open ABUSE reports (never the distress queue), last moderator decision; state word by config/room-health.v0.json (OPS-UNSIGNED, numbers from the mock-up's own sample). D1 shows loading/error/Refresh in words, never the sample for staff; per-room moderator line not tracked so not shown. Screens List: D1 WORKS; 31 of 40.
GUARD: `tests/tier1/room-health.test.ts` + `tests/tier1/staff-summary.test.ts` (room keys exact, counts only) + `tests/e2e/room-health.spec.ts`. vitest 1474, e2e 94/94, audit:all 0.
U10b — reviewer (sonnet) PASS on U10; findings done: a support room withholds a small week and a 1–4 open-report count (could point at one man; sensitiveMinCount 5, OPS-UNSIGNED), D1 failing never takes D2's counts with it (.catch → rooms null, "Couldn't load room health."), an expert sees "Room health is for moderators.", demo decisions no longer set the last-decision day, the posts join is index-cut.
GUARD: `tests/tier1/room-health.test.ts` (support-room suppression; demo post and reply legs now must really happen) + `tests/tier1/staff-summary.test.ts` (room keys exact incl. suppressed). vitest 1475, e2e 61/61 (room-health, staff-look, a11y), audit:all 0 after the test-file type count was put back to 24.
U11 — A15 Member profile real (operator 6 Dec order, via supervisor). Block is the same server block as A20 (label from profileRooms' new blockedByMe; never whether HE was blocked; busy while it travels; a failed block says so); Give Respect says respect goes on a post; rooms say loading / failed + Try again / not available / none / sign in; a demo person's Block says there is no one to block. Copy COPY-UNREVIEWED. Screens List: A15 WORKS, 32 of 40.
Reviewer (sonnet) PASS; done: "he can't open your profile" dropped (not true app-wide), always-present live regions, focus to the rooms heading on Try again, only his own A20 thread marked blocked, no double tap. LISTED: a man who blocked you back shows "not available" and cannot be unblocked from A15 (A20 still can); "Blocked." line stays until reload.
GUARD: `tests/unit/wire-screens.test.ts` (U11 block/rooms/respect/busy) + `tests/tier1/room-prefs.test.ts` (blockedByMe one way only) + `tests/e2e/member-profile.spec.ts` (×5 repeat, first focus target was racy). vitest 1484, e2e 74/74, audit:all 25/25; type-ratchet src 215 → 212 locked.
U12 — A2b "What each one means" (operator 8 Dec, via supervisor: "plain explainer with an expansion option in a button leading to the full notice"). The dead href="#" is now a disclosure: each switch in its own title and line (the recorded wording, same bindings) with On/Off, and "Read the full notice" showing A2's lead, sections and footer through A2's own bindings (overrides included). Only 3 labels new: COPY-UNREVIEWED, LAWYER-UNSIGNED. Consent wording, recording, help line untouched.
Reviewer (sonnet) PASS; done: intro no longer says "the words you agree to" (signed out nothing is recorded yet), the link has its own 48 px line (no negative margins). FLAG operator + lawyer: the guarded App experience line still says "your streak" though streaks were removed 17 Oct — now shown twice; changing it makes a new wording version, their call.
GUARD: `tests/unit/consent-words.test.ts` (U12: no href="#", bindings only, labels marked) + `tests/e2e/consent-explainer.spec.ts` (A2 text match, state follows switch, focus, 48 px, axe + 320 px open). vitest 1487, e2e 84/84 (consent, onboarding, journeys, a11y), audit:all 25/25.

### K1 — the UI kit on free libraries, wearing our look (13 Dec 2026)
Operator, 13 Dec (word for word): "yes, add all five, but definitely, please, make sure that they're on brand and, still like upgrade them to basically match our mastery standards. Like, it cannot be obvious that we used free things, right? So we can use them as a base, but definitely upgrade them." (§12.3 yes for the packages below.)
Packages added, pinned, maintainer and licence checked (npm view, 13 Dec): bits-ui 2.24.1 (MIT) + its required peer @internationalized/date 3.12.4 (Apache-2.0); sveltekit-superforms 3.1.0 (MIT); web-push 4.0.0 (MPL-2.0, server-only, NOT wired yet — its own unit: env secret, service-worker handler, stored subscription, a consent purpose with guarded wording); devDependencies @faker-js/faker 10.6.0 (MIT) and lucide-static 1.91.0 (ISC; icons come as generated data, never imported at runtime). Six packages, not five: the date peer is required by bits-ui; lucide-static instead of a Lucide runtime component.
Files: src/lib/look/kit/ (kit.css, Sheet, ConfirmDialog, Tabs, Menu (action sheet), Picker (native select), Toggle, Field, SubmitButton, Toaster + toast.svelte.js, form.js, index.js); src/lib/server/forms.ts; src/lib/look/Icon.svelte (+ icons.extra.js, 54 generated outlines); tools/gen-ui-icons.mjs + config/ui-icons.v0.json; tools/synthetic.mjs; src/routes/showcase/kit/ (demo-only proof page, saves nothing).
Upgrades over the libraries' defaults (the "can't tell it's free" bar): no library styling ships (Bits UI is headless); every part takes the approved look's tokens, 3px corners, warm lift, 48px targets, text that follows his size setting; motion Best-experience-only and never under reduced motion/Calm/Battery saver; the picker is the phone's own native list (zero JS, TalkBack-correct) and the "more" menu is a thumb-reach action sheet, after measuring: Bits Select + DropdownMenu brought floating-ui (+88 KB gz with client zod) — now +42 KB gz total, loaded only by screens that use the kit; client zod dropped (the server validates and returns the errors in words, measured -23 KB gz).
Defects in loop: (1) portalled sheets lost every colour (tokens are scoped to .phone) — GUARD: tests/unit/ui-kit.test.ts "every portal opens a phone lk lk-layer box" (shown RED with the class removed); (2) the toaster was pinned off-screen (.lk.lk-layer reset outranked it) — GUARD: tests/unit/ui-kit.test.ts toaster rule (shown RED); (3) the kit scrim dimmed "I need help now" — now under it, as the check-in sheet already does — GUARD: tests/unit/ui-kit.test.ts help stacking rule.
Other guards: no file outside the kit imports bits-ui/superforms/@internationalized/date; help, crisis, heavy-day and A8 never import the kit; web-push and faker never reach client code; kit CSS tokens-only, no blur, sizes scale, motion gated, 48px; icons match a fresh generator run, no pin/camera/image/video icons; synthetic data repeatable, never faker person/phone/location/internet/lorem.
Proof: browser at 390px, light and dark — sheet, confirm, action sheet, toast, toggle, server-side form errors and a valid save; no console or CSP errors; axe (wcag2a/aa, 21aa, 22aa) clean at 320px on the page and each open layer, both themes, no sideways scroll (one dark contrast hit was the scan catching the theme mid-switch; 3 settled reruns clean). vitest 1387 pass + the same 10 failures as the untouched base (shared-limits ×8, sound-gate, website-palette — pre-existing, listed); audit:all 23 PASS, 2 SKIP (store-isolation, db-grants: no database here; the kit touches no store). Bundle 232.7 KB gz of 300 (base 190.3).
LISTED: npm audit (prod) shows cross-spawn (via argon2→cross-env) and cookie (via @sveltejs/kit 2.70.3) — both from packages already in the build, not the new ones; kit 2.70.4 is the fix (its own change). Not tested on a real phone or with TalkBack (human task). Screens don't use the kit yet: Gemini's batches will, through READ-FIRST.

### K2 — six free quality tools that check the app on every run (16 Dec 2026)
Operator, 16 Dec (word for word): "Yes, all six" (to: Lighthouse CI, Unlighthouse, size-limit, Knip, Trivy, Dependabot), after "It needs to punch well above its weight and use whatever (free) third-party tools we can". Dev tools only: none reaches the app a man downloads, none sends data anywhere (reports stay local or in the CI artifact).
Added, pinned, licence checked (npm view, 16 Dec): size-limit 14.3.0 + @size-limit/file 14.3.0 (MIT), knip 6.56.2 (ISC), @lhci/cli 0.17.0 (Apache-2.0), unlighthouse 0.20.0 (MIT; ~750 packages in the lockfile, dev only, installed with --ignore-scripts). Trivy 0.77.0 (Apache-2.0) is a CI binary checked against a pinned SHA-256, not the trivy-action (its tags can be moved). Dependabot is .github/dependabot.yml (npm, actions, docker; weekly; PRs wait for a person).
Files: .size-limit.cjs (entry ≤5 kB, all client JS ≤240 kB gz, CSS ≤33 kB gz, crisis card ≤50 KB raw LOCKED; measured 3.4 / 233.0 / 31.1 / 5.9), knip.json + scripts/audit/dead-code.mjs + config/dead-code-baseline.json (a ratchet in audit:all: exports 32, types 2, duplicates 1, everything else 0 — may only go down), lighthouserc.cjs (mobile, slow 4G, 4x CPU; performance ≥0.9, accessibility 1.0, best practices ≥0.95, LCP ≤2.5 s, CLS ≤0.1, TBT ≤200 ms on /help, /directory, /signin, /recover), unlighthouse.config.mjs (every linked page, same budgets), ci.yml steps `quality` and `trivy` (gate now expects 29 outcomes), package.json quality:* scripts. src/lib/look/Photo.svelte: an eager hero photo is fetched with fetchpriority high.
Found by the tools (the point of adding them): (1) home page LCP 3.5–4.3 s on the phone profile — the Best-experience hero photo only appears after the app's code runs (mode is on-device by design, so the server cannot send it); fetchpriority did not fix it. LISTED: needs a design fix (e.g. an on-device-mode cookie the server can read, or a tone placeholder as the hero); home speed asserts are warnings until then. GUARD: lighthouserc.cjs warns on every run (the other pages fail hard). (2) Trivy: CRITICAL cross-spawn 7.0.6 (CVE-2026-137199/137197/137198, via argon2→cross-env) and HIGH @sveltejs/kit 2.70.3 (CVE-2026-128120; npm audit also flags vite). All in packages already in the build, none from the new tools. LISTED: upgrade unit (kit, vite, cross-env override), crisis/security lane first call. GUARD: the trivy CI step fails until fixed. (3) Knip: 32 unused exports, 2 unused types, 1 duplicate export in src — LISTED for a cleanup unit; GUARD: dead-code ratchet.
Trivy after the fix: cross-spawn pinned to 7.1.1 by an npm override (all 3 copies) — the CRITICAL is gone. The HIGH in @sveltejs/kit is fixed only in 3.x (SvelteKit 3.0 waits on the operator, §12.3) and is unreachable here (no remote functions): accepted in .trivyignore.yaml with its reason and an expiry of 31 Jan 2027. GUARD: tests/unit/no-remote-functions.test.ts (shown RED with a probe .remote.ts file).
Unlighthouse, 11 signed-out pages one at a time: accessibility 100 on all; performance ≥0.9 on 9; home and /access 0.86 (the same hero-photo delay, LISTED above). Signed-in and staff pages stay with tests/e2e/a11y.spec.ts.
Checks: build OK; size-limit 3.4 / 233.0 / 31.1 kB gz, card 5.9 KB; audit:all 24 PASS + 2 SKIP (no database: store-isolation, db-grants); vitest 1394 pass, 9 fail — the same shared-limits ×8 (need a database) and sound-gate failures as the untouched base; Lighthouse CI 5 pages pass (home: 2 warnings). LISTED: the CI steps have not run on GitHub yet (the first run proves them).
Also 16 Dec (operator: "remove anything that's not actually helping us"): 14 Claude Code plugins unused by MCSA switched off in user settings (backup kept); not part of the repo.

### K3 — the home hero photo paints with the page (17 Dec 2026)
Operator, 17 Dec: "Yes, fix it" (the home LCP finding LISTED in K2).
Cause: the eager hero `<Photo eager>` rendered only after hydration (the server can't know his mode), so home's largest paint waited on the app's code: perf 0.83-0.87, LCP 3.2-4.3 s on every run. fetchpriority alone did not help (render delay, not download).
Fix: an eager photo is now in the server HTML as a CSS background (`.lk-photo-bg`, inline custom properties for the AVIF/WebP addresses) that only `html:not([data-mode])` turns on (look.css). static/theme-boot.js marks Offline-ready and Battery saver on <html> before first paint, and a browser fetches a CSS background only when its rule matches, so neither mode requests a photo; a mode switch removes it at once. static/hero-boot.js (same-origin, after the head) asks for the hero named by `<meta name="lk-hero">` at high priority, in Best experience only, because a CSS background is otherwise found late. Non-hero photos keep the lazy client-only path. Behaviour change: with JavaScript off the hero now shows (default mode is Best); other photos still don't.
Files: src/lib/look/Photo.svelte, src/lib/look/look.css, static/hero-boot.js, src/app.html, lighthouserc.cjs (home back on the same hard budgets as every page), tests/unit/look-kit.test.ts, tests/e2e/look-modes.spec.ts.
Measured (local, simulated mobile, this laptop): home 5 runs perf 0.75/0.65/0.93/0.99/0.91, LCP 4362/3183/1847/1903/1939 ms (middle 0.91 / 1.9 s); /access 5 runs perf 0.89/0.75/0.95/0.91/0.98, LCP 1139-2263 ms. The first, cold run is still slow and the swings track host CPU (TBT 106-1130 ms). lhci assert: pass. Unlighthouse 11 pages one at a time: every page within budget, home 0.97.
GUARD: `tests/unit/look-kit.test.ts` ("the eager hero is a decorative CSS background turned on ONLY by html:not([data-mode])"); `tests/e2e/look-modes.spec.ts` ("no photograph is requested in Offline-ready or Battery saver…", at the network, and "…Battery saver removes it at once"); lighthouserc.cjs holds home to perf ≥0.9 and LCP ≤2.5 s as errors.
Checks: audit:all 24 PASS + 2 SKIP (no database: store-isolation, db-grants); vitest 1395 pass, 9 fail (the same shared-limits ×8 and sound-gate ×1 as the untouched base); look-modes e2e on Chromium (dev server): 11 of 13 pass, both new tests among them. The 2 that fail ("the app's own panels sit above the tab bar" — button not found; "switching to Battery saver in Settings" — data-mode never set) fail the same way on 599fe43, before this change: pre-existing, LISTED for their own unit. One more (axe light/best 412px, "execution context destroyed") failed once and passed on rerun.
LISTED: the cold first run; the CI Lighthouse step has not run on GitHub yet.

### K4 — the assistive-technology list, Knip's unused code cleared, and log-out now wipes his journal and goals (18 Dec)
Operator, 16 Dec: "specify how many assistive technologies throughout the entire app"; the 17 Dec follow-up list ("Clean up the unused code Knip found").
- docs/accessibility/assistive-tech-matrix.md: 16 assistive technologies and access needs in 5 groups, each with what a machine checks, what only a person on a real device can check, and its status. 0 of 16 checked by a person yet. Gaps named: forced colours (Windows High Contrast) has no styles; axe's spoken-name rule (Voice Access/Control) is off; 48 dp targets not measured by machine; 400% reflow untested.
- Knip: 32 unused exports, 2 types and 1 duplicate cleared to 0 (baseline lowered; config/dead-code-baseline.json). Names used inside their own file lost only `export`; four never-used names were deleted (AI_MODES, STATUSES, NOT_BUILT, the journal-store re-export of wipeAllPrivate). Knip was WRONG four times — names loaded by a dynamic import it cannot follow: VERDICTS, NON_CONTACT_FIELDS, publishedRecord (tools/directory-verify.mjs, scripts/audit/extraction-accuracy.mjs) and _forgetCache (tests/tier1/security-console.test.ts, which skips without a database, so vitest stayed green). Each is kept and marked @public with its reader named.
- DEFECT found by Knip: private-store.js's wipeAllPrivate() ("for wipeDevice") had no caller. Log-out and account deletion cleared only the localStorage marker, so his encrypted journal and goals stayed in IndexedDB until a store was next opened (device storage policy, Gate 0.5; s24 on the phone). Fix: MockupApp wipeDevice now awaits wipeAllPrivate() (3 s cap, so a store another tab holds can never hang log-out; the marker stays the backstop).
GUARD: `tests/e2e/logout-wipes-private.spec.ts` (sign up, save a journal line, log out, the store is gone). Run 18 Dec with the database up (Chrome): PASS with the fix; FAIL with the wipeAllPrivate line removed (the journal store was still listed after log-out). It waits for the network to go quiet before saving: a click before the page's code runs saves nothing, (the 4 older journal failures: fixed in K5).
GUARD: `scripts/audit/dead-code.mjs` at baseline 0 (any new unused export fails the build).
Checks: build OK; audit:all 24 PASS + 2 SKIP (no database: store-isolation, db-grants); type-ratchet PASS (274, test errors back to 24 after _forgetCache was restored); vitest 1395 pass, 9 fail (the same shared-limits ×8 and sound-gate ×1 as the base). Browser, Chrome, one worker, journal + goals: identical before and after this change (10 pass, the same 4 journal tests fail on 16225d5 too — LISTED for their own fix).

### K5 — the 4 failing journal tests: a real defect behind them; Save waits for the page's code (18 Dec)
Operator, 18 Dec: "fix the 4 failing journal tests".
- DEFECT (product, not only test): /journal is drawn by the server first. A tap on Save before the page's code ran was the browser's own form send: the page reloaded to /journal? and his words were gone, with no message. Reproduced with JavaScript off (the URL became /journal?, the box empty). On a slow phone this is a man losing what he wrote. Fix: Save is disabled until the page's code is mounted (src/routes/journal/+page.svelte); words typed before that are kept and save once it runs.
GUARD: `tests/e2e/journal.spec.ts` "before the page's code runs (a slow phone)": (1) with JavaScript off, Save is disabled and the page does not reload; (2) with the app's code held back, typed words survive and Save then saves them. Both FAIL with the fix removed, PASS with it.
- Three tests (encrypted storage; empty entry / delete; log-out wipe) failed only from that early tap: they pass now with no waits added. tests/e2e/logout-wipes-private.spec.ts drops its K4 networkidle wait for the same reason.
- The no-signal test: on the local dev server it can never pass (the dev server's code files are not kept for offline use; CI runs the production build, as does this check now with CI=true). On WebKit, Playwright cannot complete any navigation while the network is blocked (probed 1 Oct, crisis-path.spec.ts); the journal test now steps down to the same cache-level proof and records it as an annotation, never as an offline pass.
- LISTED (same pattern, not changed here): forms whose save needs the page's code in src/routes/goals, src/routes/firesides, src/routes/expert and src/lib/MockupApp.svelte. Each needs the same check.
Checks (production build, CI=true): journal + goals + log-out on all 5 browsers ×3: 249 pass, then the WebKit no-signal leg 10/10 after the step-down; type-ratchet PASS; audits 26/26 PASS with the database (store-isolation, db-grants ran); vitest 1395 pass, the same known shared-limits and sound-gate failures.

### K6 — the same early-tap defect checked on every other form; one more found and fixed; a guard over every screen (18 Dec)
Operator, 18 Dec: "Yes, fix them" (the four forms K5 listed).
- Checked each, with JavaScript OFF (what the page is before its code runs): /goals and /firesides draw their forms only after the code has loaded their data (safe); the expert claim form posts to the server and works without the code (safe); the fireside-request form appears only after a tap (safe). DEFECT: the avatar "Describe your avatar" form (MockupApp, /?screen=avatar) is drawn by the server and its "Find my avatar" button worked before the code ran: a tap reloaded the page and lost his description. Fix: disabled until mounted, as K5.
GUARD: `tests/e2e/early-tap.spec.ts` — every member and public screen (52) with JavaScript off; fails on any form that neither posts to the server nor has an action and could send itself (an enabled submit button, or Enter in a lone one-line field). FAILS on avatar with the fix removed; PASSES with it. Sign-in posts to the server (method POST), so it is allowed: his passphrase never goes into the address. LISTED: staff pages are not walked (they need a sign-in this mode cannot do).
Checks (production build, CI=true): early-tap + avatar-describe + session-race-more + journal on all 5 browsers: 340 pass; type-ratchet PASS; audits 26/26 PASS with the database.

### S1b — screen-skeleton guard no longer fails when no skeleton is left (17 Dec)
Defect: tests/unit/screen-stubs.test.ts built its tests from the skeleton pages it found; with none (this branch has none committed; Gemini built all five pilots) vitest failed the suite as empty. Fix: one test that holds when the list is empty. Proven: passes on this branch and on the Gemini review copy; a probe skeleton with no 404 and no "stub" status still fails 2 tests.
GUARD: tests/unit/screen-stubs.test.ts (the empty-list test; the per-skeleton tests unchanged).

### GC0 — crisis-build base: tools/scaffold merged; its 9 implicit-any parameters typed (19 Dec)
Branch gemini/crisis-build = build/quality-tools (6679c7e) + tools/scaffold (bedf66a); build/ui-kit was already contained. The ledger conflict was a union merge (both sides kept), as FINDINGS-BEFORE-START.md advises. The merge pushed svelte-check errors in tools from 37 to 46: the 9 untyped parameters in tools/gemini/scaffold.mjs. Fix: JSDoc types only, no behaviour change.
Defect class: a merged branch raised a ratchet count. GUARD: scripts/audit/type-ratchet.mjs (it caught this; PASS again at 274, src 212) + tests/unit/screen-stubs.test.ts 4/4.
Environment (listed for the CI team, not changed): `npm ci` refuses this lockfile under npm 10.9.9 (joi@18 peer); installed here with `npm install` and the lockfile restored unchanged.

### GC1 — Gemini batch 01 help numbers, rewritten in: /help/numbers (HP-01), /help/someone-else (N22), numbers on the error page (19 Dec)
SPEC: bring in the crisis-topic Gemini files that fit the four stores + one and the LOCKED number rule; reject the rest with reasons (review/crisis-triage.md). Stores touched: none (pages read the generated card module only; nothing is sent).
Brought in, rewritten: src/lib/help-lines.js, config/help-safety.v0.json (cut to two screens), src/lib/components/PlainNumbersBlock.svelte, src/routes/help/numbers, src/routes/help/someone-else, src/routes/+error.svelte (ours + the numbers block).
RED first: tests/tier1/help-numbers.test.ts failed with the module missing, then 2 failures against Gemini's own help-lines.js: a line with no number was silently DROPPED from the groups (a hidden number on the crisis path), and its comments called the lines verified. Both fixed; GREEN 6/6.
Re-derived against source: every number on the new pages comes from src/lib/generated/crisis-lines.ts, which is generated from docs/extracted/crisis-lines.json plus docs/extracted/overrides/crisis-lines.override.json (7 lines incl. the Cipla relabel and the GBV row, pending). No page calls a line verified (§12.4 re-dial outstanding; Appendix #8).
Removed from Gemini's version: the SMS builder (no source says any listed line takes SMS — ⟦NEEDS-SOURCE⟧ if wanted), language buttons that changed only a heading, the /help/text link, a pointer to a control that does not exist, "Verified numbers (C29)" and internal codes on the error page.
GUARD: tests/tier1/help-numbers.test.ts (no line lost or added by the grouping; a malformed line throws; no typed number and no "verified" in the copy or pages) + tests/e2e/help-numbers.spec.ts (every line a one-tap link on HP-01 with JS on and off; N22 police first, nothing sent; a 404 still shows every number) + the two routes added to tests/e2e/targets.ts (a11y, help-first, scan-steps, csp, early-tap, text-spacing now visit them).
Checks: build PASS; audit:all 26/26 PASS (store-isolation and db-grants ran against Postgres 16); type-ratchet PASS 274 (src 212); vitest 149 files / 1817 tests PASS on a fresh database; e2e Chromium (help-numbers, crisis-*, consent-*, privacy-*, help-*, kept-help-*, heavy-tap-help, no-limit-on-help, feelings-consent, a11y, scan-steps, csp, early-tap, text-spacing): 239 pass, 1 fail.
LISTED (pre-existing, not from this change): a11y "staff pages, signed in" fails on /moderate (queue) with landmark-unique (2 nodes, article:nth-child(16)); it fails identically on the base without GC1 (rebuilt and rerun). It appears only once the shared test database holds 16+ queued reports. Also: 6 Tier-1 tests (alert-outbox ×5, reports ×1) fail when vitest runs on a database e2e has already used, and pass on a fresh one. Both are for the Crisis tester/fix teams to decide; GUARD: none added here, because it is not this unit's defect.
Not tested: real devices, TalkBack, large font, other browsers (Chromium only this run).

### GC2 — review/crisis-triage.md: every Crisis-topic Gemini file sorted (19 Dec)
Every Crisis-topic file from Gemini batches 00–28 (latest download per path) is listed as accepted/rewritten (GC1), or as rejected with its reason. Operator item at the top (§12.5): the six-store schema (batches 23–28: 4 migrations, 12 server modules, 26 API routes, their tests) is REJECTED, and the existing four stores + one, roles, audit chain and /api/checkin are kept unchanged. Gemini's /api/checkin drops the consent gate, triage and dedupe. Also rejected: the batch-01 help pages that show states nothing performs ("Saved on this phone" with nothing saved, URL-driven ticket and care-thread states, a call-back number and a GPS share that go nowhere), and an admin helpline editor that would be a second source of numbers.
GUARD: none possible — a triage record, not code; the existing guards (store-isolation, db-grants, consent-gate in tests/tier1, no-typed-numbers, crisis-override) are what keep the rejected designs out if anyone ports them later.

### GC3 — six-store decision recorded (20 Dec)
Operator, 20 Dec 2026, relayed by the supervisor session, word for word: "Keep it out". review/crisis-triage.md now heads the item DECIDED: the LOCKED four stores + one stays; no research or custodian store is designed now; every 6S file stays out. Record only; no code changed.

## GH1 — consent receipts (s11 burden of proof / s23), harvested from Gemini, rebuilt on our operational store (20 Dec 2026)
- Files: `src/lib/server/receipts.ts`, `src/routes/privacy/receipts/*`, `tests/tier1/consent-receipts.test.ts`, `tests/e2e/consent-receipts.spec.ts`, `tests/e2e/targets.ts`, `review/six-store-harvest.md`.
- Reads `operational.consent_records` + `consent_wordings` only: no new store, role, table or dependency. Newest first, the words he saw, withdrawals on top, one-off marked; no account id returned; keyset cursor, bad cursor refused.
- Checks: Tier-1 6/6 (RED first: module missing); e2e 3/3 + sweeps (a11y/help-first/scan-steps/csp/early-tap/text-spacing) 122 pass, 1 fail = pre-existing /moderate landmark-unique (tester F-04).
- GUARD: tests/tier1/consent-receipts.test.ts (another man's rows / account id / bad cursor), tests/e2e/consent-receipts.spec.ts (no-store, help first, JS off).

## GH2 — moderators' decision log `/moderate/decisions`, harvested from Gemini's moderation log, rebuilt on `operational.reports` (20 Dec 2026)
- Files: `src/lib/server/reports.ts` (`decidedReports`), `src/routes/moderate/decisions/*`, link from `/moderate`, `tests/tier1/report-decisions.test.ts`, `tests/e2e/moderate-decisions.spec.ts`, `scripts/audit/two-queues.mjs`, `tests/e2e/targets.ts`.
- `requireStaff` moderator/admin; `?why=` required and audited (`moderate.decisions_viewed`); staff reads recorded for the men named (N33). Decided only, newest first; never the reporter or any account id; enforcement queue only.
- Checks (fresh DB): audit:all PASS (store-isolation, db-grants, consent-gate, staff-authz, two-queues); vitest full PASS; Tier-1 3/3 (RED first); e2e 2/2; staff a11y sweep: new pages clean, only F-04 remains.
- GUARD: tests/tier1/report-decisions.test.ts (member/expert refused, open reports absent, no ids, bad cursor), scripts/audit/two-queues.mjs (new route files can never name the clinical side), tests/e2e/moderate-decisions.spec.ts (403 for members, reporter never in page or data).
- Waits on the operator (listed in review/six-store-harvest.md, not built): anything needing a new store, DB role, staff role (researcher/sponsor/custodian), migration or dependency.

## GC4 — tester findings F-03 and G-01 fixed (20 Dec 2026)
- F-03: `src/error.html` (SvelteKit's last-resort page when the root layout fails) is now written by `tools/gen-crisis-card.mjs` from the same generated card, plus one plain line; never the error message. `token-diff` checks its colours ⊆ tokens; `no-typed-numbers` skips it as generated.
- G-01: `DECIDED_CURSOR` takes at most 18 digits, so an out-of-range cursor is the honest "could not be found" page, not a 503.
- Checks (fresh DB): audit:all 26/26; vitest 1852 pass; e2e gc1/gh adversarial, moderate-decisions, help-numbers 19/19.
- GUARD: tests/tier1/gc1-help-adversarial.test.ts (error.html exists with every line's href), tests/tier1/gh-harvest-adversarial.test.ts + tests/e2e/gh-harvest-adversarial.spec.ts (cursor past bigint), scripts/audit/token-diff.mjs (error.html missing or off-token fails).

## GC5 — CI install fixed on PR #1: lockfile back in step with npm 10 (20 Dec 2026)
- Defect: CI (`actions/setup-node` Node 22, npm 10) ran `npm ci` and refused the lockfile inherited from `build/quality-tools`: "Missing: joi@18.3.2 …" (the nested joi that `unlighthouse` → `@nuxt/ui` needs; the lock was last written by npm 11). Every later step failed; `report` failed.
- Fix: `npm install --package-lock-only` with npm 10.9.9. Adds the nested joi@18 / @hapi entries; drops npm 11's `libc` hints. No package version changed, no new dependency. `npm ci --dry-run` on the new lock: pass.
- GUARD: .github/workflows/ci.yml `npm ci` step (Node 22 / npm 10), aggregated by the `report` job — the same check that caught it fails on any future drift.

## GC6 — PR #1 CI round 2: crash on a held DB connection, vite critical, a hyphenated room name (20 Dec 2026)
- Gameday (CI): a connection dropped while CHECKED OUT crashed the server ("Unhandled 'error' event" on a pg Client) → help without numbers, the sweep stopped. L62 heard only idle clients. Fix: `src/lib/server/db.ts` and `ratelimit.ts` attach the drop listener to every client the pool opens (`pool.on('connect')`). RED first, then green.
- Dependencies (patch releases of core packages, no new dependency): vite 8.3.6 → 8.3.7 (critical RCE advisory, also the Trivy finding); @sveltejs/kit 2.70.3 → 2.70.4. `npm audit --omit=dev` still reports HIGH on @sveltejs/kit (four advisories fixed only in Kit 3, a major upgrade) — OPERATOR decision, not done.
- e2e U1 (CI only): "Relationships" hyphenated at 320 px. `RoomsScreen.svelte` room names no longer hyphenate; minimum size 19 → 17 px.
- Still over budget (`size-limit`): all client JS 241.85 / 240 kB, CSS 33.46 / 33 kB (this branch's new pages add ~2.8 kB JS). Raising a budget weakens a guard → OPERATOR decision, not done.
- Checks: audit:all 26/26; Tier-1 (db-pool-drop, report-decisions, consent-receipts, alert-outbox) 27/27; e2e no-mid-word-breaks, moderate-decisions, consent-receipts 7/7.
- GUARD: tests/tier1/db-pool-drop.test.ts "GC6 … CHECKED OUT" (terminates a held backend on three stores, fails on any uncaught error); CI gameday step; tests/e2e/no-mid-word-breaks.spec.ts; CI depaudit + Trivy steps.

## GC7 — size budget raised by operator decision (20 Dec 2026)
- Operator (relayed by the supervisor, 20 Dec): all client JS 240 → 250 kB, CSS 33 → 34 kB, in `.size-limit.cjs`. The crisis card's 50 kB stays LOCKED and untouched. Measured: JS 241.85, CSS 33.46, card 5.95 kB — all within.
- Operator: SvelteKit 3 (four HIGH advisories) goes in its own PR by the Integration & CI builder, not in PR #1; `depaudit` stays red here until that lands.
- GUARD: CI `quality` step (size-limit) with the new limits; the file header records that a budget rises only by a written operator decision.

## GC8 — "Relationships" still broke at 320 px on CI after GC6 (20 Dec 2026)
- Cause: the name's size follows the grid width (7.2cqi → 20.7 px at 320 px), above GC6's new 17 px floor, so the floor never applied; CI's font metrics leave the 13-letter word ~5.4 em of card. Fix: 6.4cqi (≈6.1 em of room at 320 px, 6.3 at 375 px). Local chromium: no-mid-word-breaks + screen a11y 42/42.
- Not this branch's to fix, reported on PR #1: Trivy's IMAGE scan (reached now that the fs scan passes) flags 10 Debian packages in `node:22-bookworm-slim` (zlib1g CRITICAL will_not_fix; dpkg, perl-base, libsystemd0, … HIGH, mostly no fix) → Integration & CI builder (base image or a reviewed `.trivyignore.yaml`).
- GUARD: tests/e2e/no-mid-word-breaks.spec.ts (320 px, CI fonts).

## GC9 — help path on Firefox and WebKit (PR #1 CI, 20 Dec 2026; user: "Fix help path first")
- Firefox asked for /favicon.ico by itself; the card's `img-src 'none'` made that a CSP violation on /help (csp + help-csp online). Now `img-src 'self'` (same-origin only; the card holds no image, asserted). RED → GREEN in tests/unit/help-csp.test.ts.
- Test harness, Firefox: route-aborts no longer reach the worker's own fetches (sw-proxy-errors saw 0 hits), so `goTrulyOffline` left the worker online and the offline legs (gc1-help-adversarial, offline-pages, …) met the real online page. Firefox now goes offline with `setOffline` alone (measured 8 Nov to block page and worker; with the route it refuses the navigation).
- Test harness, WebKit: help-csp's offline leg used page.goto offline, which WebKit's driver cannot complete ("internal error"); it now takes the cache-level proof, as crisis-path and gc1-help-adversarial already do.
- NOT fixed, reported: sw-proxy-errors needs route interception of worker requests, which Playwright offers in Chromium only — on Firefox/WebKit the test fails loudly by design (hits = 0). Skipping it there is a ratchet decision for the operator, not taken here. crisis-ask-now (Firefox, 120 s timeout) to re-read after this run.
- Unverifiable locally (Firefox/WebKit downloads blocked by the proxy): CI on this push is the check. Chromium: help-csp + csp 9/9, gc1/offline-pages/crisis-path green; unit + Tier-1 17/17; audit:all 26/26.
- GUARD: tests/unit/help-csp.test.ts (img-src 'self', no image in the card); tests/e2e/offline.ts proof of offline; CI e2e-browsers (firefox, webkit, mobile-safari).

## GC10 — G2 GBV card, intermittent on mobile-safari (reported by the CI builder via the supervisor, PR #3, 20 Dec 2026)
- Cause (by reading; WebKit cannot run here): `box.fill` straight after `goto` can land before hydration wires the textarea, so the text is never read and the GBV card never shows. Not an app fault: a man types after the page is ready.
- Fix: the first fill + check retry with `toPass` (15 s): a timing gap passes on a later attempt, a real fault fails every attempt. No sleep, no skip. Chromium: 5/5 with --repeat-each. WebKit/mobile-safari: proven only by CI.
- GUARD: tests/e2e/gbv.spec.ts G2 (still asserts the card, the wording rules and "Talk to someone").

## GC11 — sw-proxy-errors skipped in Firefox and listed for operator review (user, 20 Dec 2026: "Skip and list them")
- Playwright routes a service worker's own requests in Chromium only; in Firefox the route never fired (0 hits, CI on 15863eb), so the spec could not test anything there. The spec already skipped WebKit for the same reason; it now runs in Chromium only. The worker code is shared and passes there.
- Listed in config/e2e-skips.v0.json (project firefox) with the reason and what would let it run (a server-side fault switch for test builds instead of route interception). Awaiting operator review.
- GUARD: scripts/audit/e2e-skips.mjs (any skip not on the reviewed list fails CI); the spec still runs in full in Chromium.
## L712 — CI builder (gemini/ci-build): the merged branch type-checks again (19 Dec 2026)
Branch `gemini/ci-build` = `origin/build/quality-tools` + `origin/tools/scaffold` (ledger conflict: both sides kept, nothing dropped) + `origin/build/ui-kit` (already contained).
**DEFECT:** after the merge, type-ratchet failed: svelte-check errors in tools 37 → 46. All 9 new errors were implicit `any` parameters in `tools/gemini/scaffold.mjs` (from tools/scaffold, which never ran type-ratchet against this baseline). Fix: JSDoc types on the six helpers; no behaviour change (screen-stubs tests 4/4; `--dry` usage line unchanged).
GUARD: `scripts/audit/type-ratchet.mjs` (already in audit:all; it is what caught this — RED before, PASS 274 after).
Checks (local Postgres 16 with CI's synthetic env, production build present): audit:all 26/26 PASS, 0 SKIP after the fix. LISTED (not mine, pre-existing on build/quality-tools): `npm ci` with npm 10.9 refuses the lockfile (joi@18 missing); npm 11 installs it cleanly (`npx -y npm@11 ci`). review/gemini-2026-12-19/FINDINGS-BEFORE-START.md (inbox branch) records the same: npm 10 vs 11 peer resolution, not a broken lockfile; pinning npm/Node for CI is an operator follow-up. Not changed here.

## L713 — pre-launch gates: Gemini's release-readiness folded into one sourced audit (19 Dec 2026)
From Gemini batch 28: `tools/release-readiness.mjs` + `config/prelaunch-gates.v0.json` + `.github/workflows/mcsa-verify.yml`. Their technical half re-ran checks `audit:all` already runs, or rested on the rejected six-store layer (verify-six-stores, pg-pools.ts, hooks-pipeline.ts, DEPLOYMENT_SIX_STORES.md); that part is not carried over (review/ci-triage.md). The one new idea, a machine-checked list of human sign-offs that blocks production, becomes `scripts/audit/prelaunch-gates.mjs` (in audit:all, 27 audits) + `npm run prelaunch:production`.
**FINDING:** Gemini's gate list cited things its sources do not say: AD-14 is the Config screen, not a launch-gate screen; AD-07/AD-16 are not dial checks or kill-switches; `config/help-lines.v0.json` does not exist; Booklet 9, ECTA s12 and Δ197 were bundled into one "legal" gate with no sign-off text behind them. Rebuilt: 18 gates, each with `source.file` + a word-for-word `source.quote` (Data-Lifecycle "Breach response & accountability" and operational-resilience lists, HONESTY_REPORT §6, CLAUDE.md §5/§12.4/Gate 0, OPERATOR_DECISIONS_2026-10-19). Gemini's §12.6 grootman gate is dropped (§12.6 is a design-approval stop, not a sign-off). On its first run the audit caught my own quote for the re-dial gate: the CLAUDE.md §12.4 on disk was changed 31 Oct (five helplines dialled; police and ambulance checked against the official source); fixed to match.
GUARD: `scripts/audit/prelaunch-gates.mjs` (a quote its file does not contain fails; signoff needs a person, a past date and an evidence file) + `tests/unit/prelaunch-gates-audit.test.ts` (9 tests: clean passes; invented quote, missing source file, signoff without a person/future date/missing evidence, duplicate/bad id, missing field, Gemini's own manifest, bad JSON each FAIL; --production FAILS with gates open, passes only when all are signed).
Also: `ci-pins` FAILS on Gemini's `mcsa-verify.yml` as written (6 actions on movable @v4 tags) and PASSES without it, shown 19 Dec. The workflow is not added: a second workflow duplicating ci.yml.
Checks: audit:all 27/27 PASS (local Postgres 16, CI's synthetic env, production build); gate status today: 18 of 18 blocking gates open, so production is BLOCKED by design. docs/DEPLOY.md §4 names the command.

## L714 — SECURITY.md checked and added; the POPIA runbook folded into breach.md; review/ci-triage.md (19 Dec 2026)
- `SECURITY.md` (Gemini batch 00) added after a claim-by-claim check against the repo. **FINDING:** two claims went past their sources: the ASVS 15.1.1 reference (the map records it as remediation time frames for vulnerable components, a GAP), and "NIST SSDF" (no project document names it). The first is narrowed, the second marked ⟦NEEDS-SOURCE⟧; the contact address stays ⟦OPEN-OPERATOR⟧.
- Gemini's `docs/INCIDENT_AND_POPIA_RUNBOOK.md` checked against Data-Lifecycle: 13 claims, table in `review/ci-triage.md`. It duplicates `docs/runbooks/breach.md` and mostly rests on the rejected six-store layer (routes and columns that do not exist). Three sourced rules folded into breach.md (help stays open: CLAUDE.md §4; scope by store: Data-Lifecycle; lock-screen-neutral notice: lock-screen matrix). Two unsourced steps (a write-once copy of the audit log; crisis items drain first) are kept as ⟦NEEDS-SOURCE⟧ notes, not steps.
GUARD: none possible — whether prose matches its sources is a reading task; `scripts/audit/no-typed-numbers.mjs` and `scripts/audit/secret-scan.mjs` cover the mechanical part (both PASS), and the gate list's citations are machine-checked by `scripts/audit/prelaunch-gates.mjs`.
- `review/ci-triage.md`: all 9 CI-topic files from Gemini. Accepted 1 (SECURITY.md); folded 4 (release-readiness, prelaunch-gates config, mcsa-verify workflow, POPIA runbook); rejected 3 (verify-six-stores, DEPLOYMENT_SIX_STORES: operator §12.5; src/lib/prelaunch-gates.js: Screens lane). The six-store layer is listed for the operator.

## L715 — operator decision recorded: six-store layer kept out (20 Dec 2026)
Operator, 20 Dec 2026: "Keep it out" (relayed by the MCSA supervisor session). The LOCKED four-stores-plus-one design stays; `tools/verify-six-stores.mjs` and `docs/DEPLOYMENT_SIX_STORES.md` stay rejected. `review/ci-triage.md` now records it as decided, not pending. No code change.

## L716 — every install uses a pinned npm 11, so CI's first step can pass (20 Dec 2026)
Operator flow, 20 Dec (relayed by the supervisor session; operator "go" in this session): land work as a PR into `main`; `build-audit-test` is the required check and must install with npm 11.
**DEFECT:** `npm ci` with npm 10.9 (the npm inside `node:22` and setup-node's Node 22) refuses this lockfile ("Missing: joi@18.3.2 from lock file", @hapi peers): 2 of 2 real installs failed in a clean copy; npm 11.21.3: 2 of 2 passed. ci.yml (both jobs), mutation.yml and the Dockerfile ran plain `npm ci`, so `build-audit-test` would have failed at install on its first GitHub run. Fix: `npm install -g npm@11.21.3` (exact, engines `^20.17.0 || >=22.9.0`) before every `npm ci`. (A first probe read "npm 10 passed": `$(npm -v)` had reset `$?` in the echo; repeated without it.)
GUARD: `scripts/audit/ci-pins.mjs` rule 6 — any `npm ci` in a workflow or the Dockerfile without `npm install -g npm@<x.y.z>` before it on the same line fails; a non-exact version (npm@latest) fails. Seeded 20 Dec: Dockerfile with plain `RUN npm ci` → FAIL; mutation.yml with npm@latest → FAIL; clean → PASS.
LISTED: the Docker image build was not run here (no Docker in this container); CI's docker step is its first test. Pinning the Node base image by digest is the next infra unit.

## L717 — the required check fails on red code again: build-audit-test gates its own steps (20 Dec 2026)
Raised by the Crisis builder on PR #1, relayed by the supervisor session; this lane is CI.
**DEFECT:** in the ci.yml every builder branch carries (from build/quality-tools, L79), all 18 steps of `build-audit-test` (and the 3 of each `e2e-browsers` job) are `continue-on-error` and the only gate sits in the separate `report` job. `build-audit-test` is now the REQUIRED check on main, so it went green even when an audit, test or install failed; merging any such branch would also have replaced main's older ci.yml, whose gate is inside build-audit-test and does work. A pull_request run uses the merged workflow, and these branches changed ci.yml, so their version is the one that ran.
Fix: a last `gate` step in `build-audit-test` and in `e2e-browsers` (if: always(), not continue-on-error) that fails the job on any step outcome but success (failure, skipped, cancelled or empty: shell logic exercised locally). continue-on-error stays on the steps, on purpose: every check still runs and the evidence still uploads, which dropping it would lose. The report job's gate is unchanged.
GUARD: `scripts/audit/ci-pins.mjs` rule 7 — a ci.yml job (scorecard excepted: advisory, gated in report) whose steps are continue-on-error must end with its own `gate` step, itself not continue-on-error, `if: always()`, reading every such step's outcome. Seeded 20 Dec: build/quality-tools' ci.yml → FAIL (both jobs); gate missing gameday → FAIL; gate made continue-on-error → FAIL; clean → PASS.
LISTED: other builders' branches still carry the ungated ci.yml until they take this change (merge main once this PR lands); this session pushes only gemini/ci-build.

## L718 — vite 8.3.6 → 8.3.7: a CRITICAL advisory cleared (20 Dec 2026)
**DEFECT:** CI's Trivy lockfile scan (the `trivy` step, `fs`) fails on vite 8.3.6: CVE-2026-140097 / GHSA-p4f5-76q4-ffq7, CRITICAL, remote code execution through a network-exposed dev server (affected 8.3.0–8.3.6, fixed 8.3.7). Found running the pinned Trivy 0.77.0 locally while checking why `build-audit-test` is red. The production server does not run the vite dev server, but CI and every developer machine do, and the scan correctly fails the required check.
Fix: `vite` pinned exact at 8.3.7 (a patch release of an approved core dependency, not a new one). The lockfile also moves rolldown's optional wasm binding entries, which vite 8.3.7 lists.
Checks: Trivy fs, HIGH/CRITICAL → 0 findings (exit 0); `npm run build` exit 0; vitest 1814 passed, 2 skipped, 1 todo; `npm run audit:all` exit 0.
GUARD: `.github/workflows/ci.yml` step `trivy` (Trivy fs, `--exit-code 1` on HIGH/CRITICAL) — the check that caught it, and the one that fails if it comes back.
LISTED: the operator's relayed decision to make `depaudit` and the Trivy image scan advisory is NOT in this entry: changing what the required check reads waits for the operator's own go-ahead in this session.

## L719 — depaudit and the Trivy image scan are advisory, by a named exemption (20 Dec 2026)
Operator, 20 Dec 2026, written in this session: "make depaudit and the Trivy image scan advisory (out of the required gate) with the documented ci-pins allowlist". Both checks are red for known reasons that their own PRs clear: depaudit on the SvelteKit 2 advisories (Kit 3 upgrade PR), the image scan on base-image findings (base-image PR).
Change: `.github/workflows/ci.yml`: the Trivy step splits into `trivy` (lockfile, still HARD-gated) and `trivy-image` (advisory); `depaudit` and `trivy-image` still run, and are reported as `advisory (L719, not gated) <id> = <outcome>` lines in OUTCOMES.txt, a form the report gate's pattern does not read. Neither the job gate nor the report gate reads them. Everything else stays hard-gated, as before: install, sbom, migrate, provision, seed, fault, image (docker build), build, audits, formal, quality, trivy (fs), tier1, reseed, e2e, load, gameday.
GUARD: `scripts/audit/ci-pins.mjs` rule 7, `ADVISORY_STEPS` — the only way out of the gate is being named in that list. A listed step that is missing, or no longer continue-on-error, fails; any other soft step the gate does not read still fails. Seeded 20 Dec: tier1 dropped from the gate → FAIL; trivy-image renamed → FAIL (both missing and ungated); depaudit made hard → FAIL; clean → PASS. Report-gate pattern exercised on an advisory failure line → not matched.
LISTED: remove each entry, and its line in the gate exemption, once its findings are cleared.
- GC11 follow-up (CI on 59ca0c7, mobile-chrome 540/540 passed; e2e-skips refused the entry): an entry needs a title. Now six entries — firefox, webkit, mobile-safari × titles "page" and "our own 404" (together every test in the spec). Chromium is not listed, so a skip there still fails CI.

## GC12 — Firefox offline help-path legs: GC9's harness change reverted; a harness limit, not proven either way (21 Dec 2026)
- CI on 59ca0c7 (Firefox): with setOffline alone the worker still reached the server (help-csp: /admin/chain answered 403 from the server, not the worker's 503), and six offline-session-hint legs that passed before now failed. Reverted to the 8 Nov route-abort mode.
- Finding: in this Firefox/Playwright pairing, neither setOffline nor route-abort takes the service worker's own fetches offline. So Firefox's offline legs for pages the worker does not keep (gc1-help-adversarial offline, help-csp offline, offline-pages ×2) cannot be tested here; /help itself (cache-first) passes in Firefox (crisis-path). The worker code is shared and these legs pass in Chromium, WebKit (cache proof) and mobile-safari.
- WebKit/mobile-safari on 59ca0c7: help-csp offline (GC9 cache proof) and gbv G2 now pass. mobile-chrome 540/540.
- Open, NOT skipped: the four Firefox offline legs (needs the user's decision: skip and list, or find another offline mechanism), crisis-ask-now on Firefox (timeout), lockdown and expert-view-claimed on WebKit.
- GUARD: tests/e2e/offline.ts proof of offline (unchanged); CI e2e-browsers.

## GC13 — Firefox offline help legs skipped and listed for operator review (user, 21 Dec 2026: "Skip and list them")
- Four legs, Firefox only: gc1-help-adversarial offline, help-csp offline-from-the-worker, offline-pages Firesides and staff-page legs. Reason as in GC12: Playwright cannot take the worker's own fetches offline in Firefox. Each listed in config/e2e-skips.v0.json (project firefox) with what would let it run.
- Still covered: the same legs in Chromium (22/22 here), WebKit and mobile-safari; /help offline in Firefox (crisis-path).
- GUARD: scripts/audit/e2e-skips.mjs (only listed project+title skips pass; Chromium never listed).

## GC14 — CI on 19c7256: kept settings lost when the voice engine fails; favicon; test waits (21 Dec 2026)
- CI on 19c7256: Chromium 556 and mobile-chrome 540 all passed. Red: Firefox 3, WebKit 7, mobile Safari 8, Lighthouse (`/` LCP; `/help` best practices). The six offline-session-hint legs pass again (GC12).
- DEFECT (product): /access asked the phone's voice engine for voices while starting. If that threw, the page stopped before the layout applied his kept settings: text size, contrast and the theme choice looked lost. Reproduced in Chromium with a synthetic throwing engine (same failure text as WebKit's), then fixed: `voicesOf()` in `src/lib/access-prefs.js` treats an engine that throws as "no voices". NOT proven: that this is what happens in CI's WebKit; the next CI run says.
- DEFECT (mine, GC9): /favicon.ico never existed. Since GC9 let the help card's page ask for it, every /help visit logged a 404 and Lighthouse best practices fell to 0.92 (it passed on 15863eb). Now a real 1 KB icon made by `tools/gen-icons.mjs`. The card's bytes are unchanged.
- DEFECT (product, small): the evidence-check page was wider than a 320 px screen in WebKit (a file input's fixed width).
- Tests corrected, no assertion loosened: font names compared without quote marks (Firefox and WebKit print none); crisis-ask-now listens for /api/me before opening the page; look-modes waits for the 180 ms fade before axe measures contrast.
- STILL OPEN: the evidence download never arrives in WebKit (admin-evidence-ui, lockdown); cause unknown. The wait is now 30 s and the failure reports the server's answer, the page and the form. Also open: `/` LCP about 4 s against 2.5 s (Screens lane). WebKit cannot be installed here, so its fixes are checked in Chromium only until CI runs.
- GUARD: tests/e2e/access-settings.spec.ts ("a voice engine that fails never costs him his kept settings"); tests/unit/icons.test.ts (favicon exists and is the generated one); tests/e2e/a11y.spec.ts (admin pages at 320 px, WebKit).

## GC15 — evidence export saves in WebKit; /access diagnostics (21 Dec 2026)
- User, 21 Dec: "Shrink the avatars". Two sessions did this at once; G24 (e094314) was pushed first and is smaller (48 KB), so it is kept and this session's copy was dropped in the merge. The originals are untouched. Whether it brings home's LCP under 2.5 s is for CI to say. Other screens still fetch the full pictures (about 50 KB a face): listed for the Screens lane.
- DEFECT: evidence export in WebKit. CI on 658471b: the server answered 200 with an attachment, and the browser opened it as a page. Whether real Safari does the same is not known (needs a person with an iPhone or Mac). The console now fetches the file and saves it itself, and says so when it is refused or gets no answer; the plain form still works without JavaScript.
- CORRECTION to GC14: a throwing voice engine was a real defect, but it was not (or not all of) the WebKit failure: /access still shows the defaults on its second load there. The whole voice set-up is now fenced off from his settings, and the two tests report the page's own errors and what the phone kept. STILL OPEN until CI says.
- Seen once on CI, not repeated before: expert-refresh on WebKit (the open-ticket count fell from 11 to 10 while other specs shared the queue). Not touched.
- Merged gemini/ci-build (L720, L721): home's Lighthouse LCP and performance score are advisory; every other budget stays hard.
- GUARD: tests/e2e/admin-evidence-ui.spec.ts (refusal said, file saved, he stays on the page); tests/e2e/access-settings.spec.ts.


## L720 — home's Largest Contentful Paint is advisory; every other Lighthouse budget stays hard (20 Dec 2026)
Operator, 20 Dec 2026 (decision relayed by the supervisor; go-ahead typed in this session: "Make Lighthouse advisory", for the load-time check only, with the size budgets kept hard). CI measured home's LCP at 3.1 s against a 2.5 s budget (runs 4.0, 3.9, 3.1 s); it fails on every branch. The fix is a tracked Screens-lane follow-up.
Change, narrower than an advisory CI step: `lighthouserc.cjs` uses an `assertMatrix` with exactly one exception, `largest-contentful-paint` on `/` at 'warn' (reported, never failing). Every other budget on `/` (performance, accessibility, best practices, CLS, TBT) and every budget on `/help`, `/directory`, `/signin` and `/recover` stays 'error'. The `quality` step, size-limit included, stays hard-gated. Checked locally: Lighthouse accepts the matrix and reports home's LCP as a warning.
GUARD: `scripts/audit/ci-pins.mjs` `LH_ADVISORY` — each collected page must match exactly one assertMatrix entry, and each hard budget must be 'error', except LCP on `/` alone. Seeded 20 Dec: /help LCP set to warn → FAIL; home accessibility set to warn → FAIL; overlapping patterns → FAIL; CLS removed → FAIL; clean → PASS.
LISTED: home's performance score also failed locally (0.87 against 0.9; this container is slower than CI, where it passed). It is driven by the same LCP and stays hard; if CI fails on it, that is the same defect, not a new one. Delete the `/` entry and `LH_ADVISORY` once home is fixed.

## L721 — home's Lighthouse performance score joins its LCP as advisory (21 Dec 2026)
Operator, typed in this session on 21 Dec 2026: "Resume and make advisory" (home page only). On CI, after L720, home's performance score failed at 0.87–0.89 against 0.9 (it had passed on 483f8cf), and it is the only failing Lighthouse budget on PR #1 (19c7256) too. The score is driven by the same slow home LCP (3.8–4.1 s), so it is one defect, not two. The fix stays the Screens lane's tracked follow-up.
Change: in `lighthouserc.cjs`, the `/` entry also sets `categories:performance` to 'warn'. Home's accessibility, best practices, CLS and TBT stay 'error', and so does every budget on `/help`, `/directory`, `/signin` and `/recover`.
Checked locally: `lhci assert` on the stored runs → exit 0, with home's score and LCP reported as warnings.
GUARD: `scripts/audit/ci-pins.mjs` `LH_ADVISORY['/']` = LCP and the performance score, nothing else. Seeded 21 Dec: performance score set to warn on the other pages → FAIL; home CLS warn → FAIL; home a11y warn → FAIL; clean → PASS.
LISTED: PR #1 picks this up by merging `gemini/ci-build` again (or cherry-picking this commit). Remove the `/` entry and `LH_ADVISORY` once home is fixed.

### G24 — the first screen's faces no longer cost 777 KB (21 Dec)
- **Problem:** `/` scored 0.86 for performance in Lighthouse, with LCP at 4.2 s (one local run). It drew 24 faces at 34 px from full-size PNGs: 777 KB of a 1,060 KB page, loaded at high priority against the hero photo.
- **Fix:** small WebP copies of those 24 faces (48 KB together) in `static/avatars/wall/`, made by `tools/gen-wall-faces.mjs` with ImageMagick (no new dependency; `convert` is listed in `knip.json` beside `java` and `openssl`), loaded at low priority. The full-size art and every other screen are unchanged.
- **Measured locally, 3 runs:** performance 0.99, 0.99, 0.99; LCP 1.9 s; TBT 70 to 100 ms; CLS 0; page 336 KB. CI's own Lighthouse step is the deciding check.
GUARD: `tests/unit/wall-faces.test.ts` (24 small copies, under 80 KB together, and the first screen draws only those); `lighthouserc.cjs` holds the score and LCP in CI.

### G25 — /access and same-id voices; words typed before the app starts (21 Dec; from the Screens branch at the operator's word)
- **Real bug, fixed:** `/access` drew the voice list keyed by voice id, so two voices with one id (or none) crashed the whole page into a "500". Reproduced in Chromium with synthetic voices. It is the likely cause of WebKit's `access-settings` and `theme-switch` failures; not proven until CI's WebKit jobs run.
- **Real bug, fixed:** the composer is on screen before the app has started. On a slow connection, words typed in that time were wiped and the "Heavy day?" card never showed. They are now kept and checked. Not checked: direct messages, room replies, search.
GUARD: `tests/e2e/access-settings.spec.ts` (voices that share an id), `tests/e2e/composer-early-words.spec.ts`.

### GC16 — four CI failures on 4a7b057 that were the test set-up, not the app (21 Dec)
- **Still open first:** 7 offline tests skip on both WebKit projects and are not on the reviewed list, so the WebKit and mobile-safari jobs stay red until the operator decides (demo-rehearsal no-signal; offline-pages x4; offline-what-works; theme-switch offline). Offline behaviour on those engines is NOT PROVEN there.
- **alert-outbox L108 (Tier 1):** the Lighthouse step started an app server and never stopped it. Its 10-second alert tick could hold the alert lock while the suite ran on the same database, so the tested tick was skipped. Holding that lock on purpose gives the same failure (an empty list where three alerts were due). The step now stops its server however it ends. In the app a skipped tick is by design (L96): the next one runs within 10 s.
- **expert-queue-paging, expert-refresh (WebKit):** spec files run side by side on one database. One closed its 55 tickets while the other expected the count to rise (65 to 11), and a ticket raised mid-walk shifted a page. The refresh test now checks the page really loaded again and the ticket is there; the paging walk repeats only if the database shows the queue changed. Broken on purpose (the reload removed, the order reversed): both fail.
- **The skip gate never matched its own list:** Playwright names files without `tests/e2e/`, the list with it, so all 26 reviewed Firefox skips failed. Fixed. Two entries also said the offline-pages legs pass in WebKit; they do not, corrected.
- **Confirmed in CI on 4a7b057:** the evidence export, /access and theme-switch pass on WebKit and mobile-safari; mobile-chrome 543 and chromium 559 all pass; Lighthouse passes.
GUARD: `scripts/audit/ci-pins.mjs` (GC16: the Lighthouse server is stopped; seeded, fails without it), `tests/unit/e2e-skips.test.ts` (fails on the old comparison), `tests/e2e/expert-refresh.spec.ts`, `tests/e2e/expert-queue-paging.spec.ts`.

### GC17 — offline tests that checked nothing on Safari's engine now cut the connection for real (22 Dec)
- **Problem:** Playwright's WebKit completes no navigation while its offline switch is on. Seven offline tests skipped there, and nine more (five offline-cold-open, access-settings, crisis-path, gc1 help, help-csp) gave up and still PASSED, four of them after reading only the cache or nothing at all; journal stopped before going offline. So opening a page with no signal, the help card included, was never proven on WebKit. In Firefox four more were listed as unable to run, because the worker still reached the server.
- **Change (tests only; no app code):** `tests/e2e/signal.ts` puts a plain TCP relay, owned by the test, between the browser and the app. "No signal" closes it and destroys every connection, so the page and the service worker both lose the server in any engine. An uncached request must then fail, or the test throws. Every fall-back, skip and early pass in those files is gone.
- **Skip list:** the four Firefox entries of GC13 are removed; the six sw-proxy-errors entries stay.
- **Checked here** (WebKit and Firefox test browsers installed after the user allowed the download host): the ten changed files pass on Chromium, WebKit and Firefox, 114 tests each, none skipped; the 17 offline tests also pass on mobile-safari. With the cut disabled they fail; with the service worker blocked on WebKit, the card does not open. Not yet run in CI. Playwright's WebKit is not a real iPhone: a person still tries that.
- **Checked, nothing wrong:** the load test's `audit_chain_broken` alert. That step runs on the `mcsa_fault` database, whose log the fault-injection step tampers with on purpose.
- **Not changed:** offline-session-hint (not run on WebKit, and it needs the signal to come back), sw-proxy-errors.
GUARD: `tests/e2e/signal.ts` (throws unless the server is really out of reach) and `openFresh` (fails, never returns, when no new page opens).

### GC18 — the alert flood test counted an older request's SMS as a second message (22 Dec; reported by the CI builder)
- **Cause, reproduced on the app code of 1fe50a3:** the ladder sends push at once and SMS after 60 s, at most one message per person per channel per tick (L103). Requests left open by earlier files or runs turn 60 s old between two ticks, so in the flood's tick each expert rightly gets one push (all 12 requests) and one SMS (the older request, none of the 12). The test counted both. On purpose: 3 of 3; with 500 leftovers, as a full run leaves: 3 of 3. Six plain reruns and two timed ones did not hit it. That this is what the CI builder saw is inferred from the same error, not read from its log.
- **The app sent no alert twice on one channel.** A tick takes one lock and groups by person and channel. Read from the code, not newly tested: a crash between sending and saving can repeat an alert (at-least-once, L100); a failed send stays waiting; a skipped tick only delays (next one within 10 s). A gap to note: a request that has waited over 24 h gets no NEW alert step, which matters only if alerting itself was down that long.
- **Test fix, nothing loosened:** the file sets leftover waiting requests aside and puts them back; the flood check still demands exactly one message. A new test pins the mixed case. The debounce test now waits for the tick it started, which with a large backlog made two later tests' ticks skip.
GUARD: `tests/tier1/alert-outbox.test.ts` (16 tests; 500 leftovers, 3 of 3 pass, failed 3 of 3 before).

### GC19 — mobile-safari "Unable to preload CSS" on 24595f2: the test's own reload (22 Dec)
- **Cause, reproduced on Playwright's WebKit:** every page fetches the error page's styles as the app starts. Normally that ends before the load event. When the app starts late (its script held 400 ms), the test's reload cancels the download, WebKit says "Load request cancelled", and the same page error appears: 4 of 4. With the page allowed to settle first: 0 of 4. Chromium: 0 of 4. In CI it is inferred from the same message; 184 reloads without the delay did not hit it here.
- **For a man on a poor connection:** with those styles blocked, /help/numbers, /help/someone-else and an error page still show every number, each can be tapped, and Home still starts and its Help tab reaches the numbers. The static /help card does not use them.
- **Test fix:** it waits for the first page to settle before reloading. No error is filtered or ignored.
GUARD: `tests/e2e/gc1-help-adversarial.spec.ts` (the numbers without their styles), `tests/e2e/access-settings.spec.ts`.

## L722 — SvelteKit 3.5.3 (Svelte 5.63, adapter-node 6): the upgrade, with the help path re-proved (21 Dec 2026)
Operator, 20 Dec 2026, typed in this session: "Upgrade SvelteKit", as its own PR. The supervisor relayed the approval and the size budgets: JS 250 kB, CSS 34 kB, not edited here.
Versions: `@sveltejs/kit` 2.70.3 → 3.5.3; `svelte` 5.57.0 → 5.63.0; `@sveltejs/adapter-node` 5.5.7 → 6.0.7 (now built on `@sveltejs/adapter-server`, with no rollup); `@sveltejs/vite-plugin-svelte` 7.3.3 is now listed directly, because Kit 3 makes it a peer. `overrides.runed` is 0.38.0: bits-ui pins runed ^0.35.1, which peers on Kit 2. The six runed APIs bits-ui uses have the same signatures in 0.35.1 and 0.38.0. Net lockfile change: 45 packages fewer (the rollup family).
Kit 3 breaking changes, each handled:
- `svelte.config.js` is no longer read. Its two settings (the adapter, and the 12 CSP directives unchanged) move into `sveltekit({...})` in `vite.config.ts`.
- `$lib` is removed (the new default is `#lib`). It is kept with `alias`, which Kit 3 accepts but marks deprecated, so this upgrade changes no import. FOLLOW-UP: migrate to `#lib` subpath imports.
- `$service-worker` is removed. The worker builds its cache lists from `$app/manifest` (`immutable`, `assets`) with `asset()`, and gets `version` from `$app/env`. It does not use `resolve()`, which treats its input as a route ID; the safety reviewer found that.
- Only variables declared in the new `src/env.ts` are exposed. All 19 are declared there, private and dynamic, with pass-through schemas; checking stays in `src/lib/server/env.ts`. Server code reads them through one seam, `src/lib/server/private-env.ts`, and 6 test files now mock that seam instead of `$env/dynamic/private` (29 call sites).
- `Handle` moves to `@sveltejs/kit/hooks`.
- `tsconfig.json` extends `$app/tsconfig`.
**DEFECT (found in this upgrade):** under Kit 3, a variable the server validates but does not declare reads as absent. The first test run had 206 failures with "REFUSING TO START: AGE_POLICY is not set". Unnoticed, this would have stopped production from starting (required variables) or quietly turned off a protection (optional ones).
GUARD: `tests/unit/env-declared.test.ts`: every key of the startup schema, and every variable read through the seam, is declared; none is public or static. Seeded 21 Dec: AI_MODE, CI and SHOWCASE removed one at a time → FAIL; SESSION_SECRET made public → FAIL; clean → PASS.
**FINDING (tests review):** a mock that silently missed the module the app imports would let the refusal tests run against the real environment.
GUARD: `tests/unit/private-env-seam.test.ts`: both import paths see a sentinel mock, and the validator refuses an AGE_POLICY that exists only in the mock. `scripts/audit/secret-scan.mjs`: only `src/lib/server/private-env.ts` may import Kit's private env, and the client-file rule now knows the Kit 3 names. `tools/gemini/scaffold.mjs` stub template updated to the seam.
Checks (local, Postgres 16; a fresh database, because three Tier-1 files also failed on Kit 2 against a database left over from earlier runs):
- vitest: 1822 passed, 2 skipped, 1 todo (with the two new guard tests);
- `npm run build`: exit 0;
- `audit:all`: all pass, type-ratchet back at baseline (src 212);
- Playwright on Chromium, crisis-path, help-csp, offline ×5 and sw-proxy-errors: 106 passed (offline card, JS disabled, card weight).
Review (class A, two read-only agents, operator's Ultracode policy):
- crisis safety and correctness: nothing blocking. It rebuilt the worker's precache list (102 URLs: 83 immutable plus 19 static, all well-formed, /avatars/ and /look/ still left out) and confirmed the 12 CSP directives carried over, no secret in any client bundle, and AGE_POLICY still refusing to start.
- tests: nothing blocking. Its four should-fix items are fixed above.
LISTED: `$lib` → `#lib` migration; Kit 3 deprecation warnings (`config.alias`); the service worker is still not type-checked (as under Kit 2).
Chromium full suite (local): 523 passed, 4 failed. Two (expert-queue-paging, expert-view-claimed) refuse to run outside GitHub Actions on a database not named as a throwaway, as designed. Two (a11y /moderate landmark-unique on the 16th queue item; lockdown timeline) depend on data the run itself piles up. None touches the upgrade; CI on a fresh database is the judge. Secret-scan's new seam rule, seeded 21 Dec: a client file importing the seam → FAIL; a server file importing `$app/env/private` directly → FAIL; clean → PASS.
Ported from the Screens lane's own Kit 3 commit (28aff7e, G17), with its approach compared: Kit 3 fixes CVE-2026-128120 (remote-functions `form` DoS, affected up to 3.1.0), so `.trivyignore.yaml` drops that acceptance (`vulnerabilities: []`), and `tests/unit/no-remote-functions.test.ts` now requires the installed kit to be past 3.1.0 and the exception never to come back. Result: Trivy fs HIGH/CRITICAL 0 with an empty ignore list. `npm audit --omit=dev --audit-level=moderate` and `npm audit --audit-level=high` both exit 0, so `depaudit` can leave ci-pins ADVISORY_STEPS (L719) once this lands; that change is the operator's.
GUARD: `tests/unit/no-remote-functions.test.ts` (4 pass).

## L723 — /access on WebKit: a voice list with a repeated voiceURI turned the settings page into an error page (22 Dec 2026)
**DEFECT (found by WebKit CI on PR #4, SvelteKit 3 / Svelte 5.63):** on PR #4, three WebKit tests failed that pass on PR #3: two in `access-settings` and one in `theme-switch`. On a WebKit client navigation to `/access` the page heading read "500", and on a direct load the settings controls never appeared. No server error was logged.
- Cause: the voice picker is a keyed list (`{#each voices as v (v.voiceURI)}`), and WebKit can list two voices with the same voiceURI. A repeated key makes Svelte throw in production builds as well (`each_key_duplicate`).
- Reproduced in Chromium by giving the page two voices with the same URI: heading "500", 0 radios. With two different URIs the page is normal.
- Fix: `pickVoices` (`src/lib/access-prefs.js`) keeps the first voice for each voiceURI.
- The help path is untouched: `/help` and the crisis card don't use this list.
GUARD: `tests/unit/access-prefs.test.ts` ("lists each voiceURI once") and `tests/e2e/access-settings.spec.ts` ("a phone that lists two voices under one name still gets the settings"). Seeded 22 Dec: with the duplicate check removed, both FAIL; restored, both PASS (access-settings + theme-switch on Chromium: 21 passed).

## L724 — expert-refresh measured a queue another spec was changing; it now checks the fault directly (22 Dec 2026)
**DEFECT (test race, found by PR #4 CI on mobile-chrome and mobile-safari):** `expert-refresh` read the whole live queue's open-ticket count before and after its tap, and expected it to rise. `expert-queue-paging` ran alongside it in the same project (tests 253 and 254). That spec raises 55 tickets and then closes them, so the count moved from 64 (55 + the test's own) to 10, and the test failed through no fault of the app. This race does not depend on the SvelteKit version; PR #3 just never hit it.
- Fix: the fault this spec guards (L147: "Check for new tickets" fetched nothing) is now checked directly. Each tap must send a GET for `/expert`, and each new ticket must be reachable by its id. No shared count is compared.
GUARD: `tests/e2e/expert-refresh.spec.ts` itself, seeded 22 Dec. With `data-sveltekit-reload` removed from the refresh form (the L147 fault), it FAILS (no request within 10 s). Restored, it PASSES, including twice in parallel with `expert-queue-paging` (`--workers=2 --repeat-each=2`).

## L725 — rally e2e: the composer steps were lost before hydration on WebKit (22 Dec 2026)
**DEFECT (test, found by PR #4 CI on WebKit and mobile-safari):** `rally.spec.ts` filled the composer, flipped "Ask for a rally on this" and picked a room straight after `goto`, and ignored any error from the room click (`.catch(() => {})`). "Post & route" sends nothing unless there is text and a room is picked (`src/lib/mockup/logic.js`, `canShare`). On WebKit under SvelteKit 3 those steps were lost before the page hydrated, so the test waited 2 minutes for a POST that was never sent. Chromium was never affected.
- Fix: each step is repeated until the page itself shows it: the text box value, the switch's `aria-checked="true"` and the room's `aria-pressed="true"`. Only then does the test share. The app is unchanged.
GUARD: `tests/e2e/rally.spec.ts` (Chromium and mobile-chrome: 2 passed locally). WebKit is not installed in this container, so CI's WebKit and mobile-safari jobs decide whether the race is closed. If they still fail, this entry is reopened.

## L727 — the browser gets the words of copy-overrides, not their paper trail (size budget, 22 Dec 2026)
Operator, 22 Dec 2026, typed in this session: "Trim the JavaScript" (asked to choose between trimming and raising the 250 kB budget).
**FINDING:** SvelteKit 3 (L722) and the Crisis lane's PR #1 together put all client JS at 251.59 kB gzipped, 1.59 kB over the approved 250 kB.
- Measured on the same code: PR #3 on Kit 2 233.22 kB; Kit 3 alone +8.9 kB (`@sveltejs/kit` +8.4, `svelte` +7.3, `devalue` +6.7 kB raw, all framework runtime that can't be trimmed); PR #1 alone +9.5 kB.
- Considered and not taken: removing curated icons from `config/ui-icons.v0.json` (they are there for screens to adopt, and the Screens lane may use them); pinning Svelte back to 5.57 (it gives up bug fixes to save bytes); taking the UI kit out of the build (the demo uses it).
- Taken: `config/copy-overrides.v0.json` shipped every entry's `decision` and `status` text and the file's `note` to every phone. The app reads only `version` and each `value`. A small Vite step (`tools/vite/client-copy.mjs`, wired in `vite.config.ts`) gives the CLIENT build the words only. The server, vitest and every audit still read the whole file, and the file itself is unchanged. An unknown field stops the build instead of being dropped.
- Result: all client JS 251.59 → 248.32 kB gzipped (−3.27 kB). CSS 33.5 of 34 kB, crisis card 5.95 of 50 kB, unchanged. A built server chunk still holds the decision text; the client holds none.
GUARD: `tests/unit/client-copy.test.ts`: every word kept exactly; decision, status and note left out; an unknown key throws; the built client has the words and not the trail. And `.size-limit.cjs` (250 kB) itself. Seeded 22 Dec: with `clientCopy()` commented out, size-limit FAILS and the build test FAILS; restored, both PASS.
Checks: vitest 1882 passed (the one failure, `alert-outbox` "one message per expert per tick", fails about one run in three on its own, in the Crisis lane's area, and is unrelated to this client-only step: flagged to that lane); `audit:all` 27/27 PASS; Chromium e2e on crisis-path, help-csp, the offline suites, sw-proxy-errors, consent, privacy-checkin, dm and screens: 159 passed. The one failure, a11y on /moderate (landmark-unique on the 17th queue item), depends on local data; it was already listed in L722 and passes in CI.

## L726 — main (PR #1 and PR #3, merged 22 Dec) into the SvelteKit 3 branch (22 Dec 2026)
After the Crisis PR landed (operator's order, "Land Crisis PR first"), main was merged into `gemini/ci-sveltekit-3` (PR #4). The conflicts were resolved as in the local trial merge of 21–22 Dec:
- `package.json` / `package-lock.json`: ours, so SvelteKit 3.5.3 stays (main is still on 2.70.4). Main's `package.json` had not changed since the trial.
- `tests/e2e/expert-refresh.spec.ts`: main's (GC16, a reload marker cleared by a real reload) replaces L724's GET check. L724 stands in the ledger as history.
- `BUILD_LEDGER.md`: both tails kept.
- Overlap, not a conflict: the same WebKit voice bug was fixed twice. G25 (main) dedupes in `AccessSettings.svelte`; L723 (here) dedupes in `pickVoices`. Both run, harmlessly. Removing one is a separate small change.
FINDING: none new. The merge carries L727's trim, so the merged client JS is checked against main's 250 kB budget below.
Checks on the merged tree (fresh DB): vitest 1884 passed; `audit:all` 27/27; ci-pins and secret-scan PASS; size-limit all client JS 248.32 of 250 kB; Chromium e2e on crisis-path, help-csp, offline, sw-proxy-errors, expert-refresh, access-settings, no-mid-word-breaks, consent, rally and composer-early-words: 115 passed. Gameday not run locally (it needs a database whose name marks it disposable); CI runs it.
GUARD: the existing guards of each side, run on the merged tree: `tests/e2e/expert-refresh.spec.ts`, `tests/e2e/access-settings.spec.ts`, `tests/unit/client-copy.test.ts` and `.size-limit.cjs`.

## L728 — e2e waited for the old page after a click that loads a new one (22 Dec 2026)
**DEFECT (test):** on `19581e2`, mobile-safari failed `expert-view-claimed` "only rule: not his ticket → 403…": `page.evaluate: TypeError: Load failed` at the first `postView` after a claim.
- Cause: the claim is a plain POST form. The test clicked Claim, then called `waitForLoadState('domcontentloaded')`. The page being left had already reached that state, so the wait returned at once, and the next `fetch` ran in a document WebKit was tearing down. The app is unchanged by this; the claim itself worked.
- Fix: those five sites use `submitForm` (`tests/e2e/targets.ts`), which waits for the new page's own `load` event. They are the two claims in `expert-view-claimed`, the claim in `expert-live-banner`, and Next and Previous in `expert-queue-paging`.
GUARD: `tests/unit/e2e-click-then-loadstate.test.ts`, which fails on any e2e spec where a click line is followed by a waitForLoadState line. Seeded 22 Dec: with the old `tests/e2e/expert-view-claimed.spec.ts` restored, it FAILS and names lines 32 and 72 (the second one my own first search missed). Fixed: PASS.
Checks: Chromium, the three specs `--repeat-each=3`: 24 passed. WebKit isn't installed in this container, so CI's mobile-safari and webkit jobs are the check there.

### GC20 — "home (opened: A0 Landing)" in Firefox on main at 39e2a72: the test read the screen too early (22 Dec)
- **Cause:** with no signal the worker answers every address with the one kept page, which shows Landing until the app starts and moves to his screen (L131, by design). Measured in Firefox here: 30 to 110 ms. The test read the screen once, as soon as the page opened; GC17 made that read earlier, so this is my regression in the test. In CI it is inferred: the same wrong label on the first screen opened.
- **Test fix:** it waits up to 10 s for the screen he asked for, then names whatever is shown. An app that never moves still fails: with the L131 line removed, "every member screen" fails and names the wrong screens. "Reopens on the SAME screen" still passes then, so it does not guard L131.
- **For a man:** offline, Landing can flash before his screen. Unchanged; listed for the Screens lane.
GUARD: `tests/e2e/offline-cold-open.spec.ts`.

## L729 — nine Dependabot bumps read, tested together, put on one branch (22 Dec 2026)
Operator, 22 Dec 2026, typed in this session: "yes, go in that order", to the plan "bring them up to date and test them, then you approve or reject each one". This branch (`gemini/ci-deps`) is the tested set. Merging it is the approval (CLAUDE.md §12.3), and it has not been given.
Limits first: only Chromium runs here, so Firefox and WebKit wait for CI. The workflow bumps can only be proved by CI; each one's own Dependabot PR passed `build-audit-test` on 39e2a72.
- `argon2` 0.45.1 → 0.45.3 (password and recovery-code hashes): new hashes write their settings in the order m,t,p instead of m,p,t. Checked with both versions side by side: the new one verifies an old hash and refuses a wrong passphrase, and the old one verifies a new hash, so a rollback locks nobody out.
- `@simplewebauthn/server` 14.0.3 → 14.2.1 (staff passkeys): registration now also checks for an unexpected embedding site. It also looks up passkey provider details, which can download from the FIDO Alliance, but only once an app starts that service. MCSA never does; measured: no request.
- `bits-ui` 2.24.1 → 2.24.2: select, command and floating-layer fixes. Client JS stays 248.32 of 250 kB.
- `fast-check` 4.10.2 → 5.0.1 (tests only, major).
- Actions, each pin checked against its release tag upstream: checkout 4.4.0 → 7.0.1, download-artifact 8.0.2, setup-java 6.3.0, upload-artifact 7.0.2, scorecard-action 2.6.0. The publish step signs in with its own token, so checkout's new credential storage does not reach it.
**FINDING:** fast-check 5 has no default export, so `import fc from` gave undefined and four property-test files failed, three of them Tier 1. They now use `import * as fc`.
GUARD: `tests/unit/passkeys-no-outbound.test.ts` (no request while neither metadata service is started; no code in src or tools touches them). Seeded 22 Dec: a file in src/lib/server importing one makes it FAIL. For fast-check, the four files themselves: `tests/unit/triage-properties.test.ts`, `tests/tier1/triage-properties.test.ts`, `tests/tier1/crisis-ticket-model.test.ts`, `tests/tier1/gc1-help-adversarial.test.ts`, which fail when the import gives nothing.
Checks: fresh database, vitest 1888 passed; `audit:all` 27/27; ci-pins PASS; Chromium e2e on passkeys, recovery-feed and crisis-path: 59 passed. An earlier run on a reused database failed one test in `reports.test.ts`; it passed on the fresh one.
Left out: #6 (Node 26 image; CI and every test run on Node 22, and the Dockerfile is the Screens lane's) and #17 (dev-tools group; its own CI is red).

## L730 — the rooms screen's START ONE pill had a spoken name without its own words (22 Dec 2026)
**DEFECT:** the pill shows "START ONE" and was named "Start a Fireside". A man using voice control who says what he sees gets no match (WCAG 2.5.3, label in name). Found by axe 4.14 in Dependabot #17: the same six tests red in all four browsers. axe 4.13 did not report it.
- Fix: `src/lib/MockupApp.svelte`, the spoken name is now "Start one: a Fireside". Nothing on screen changes. Like the pill's other wording, it is ⟦COPY-UNREVIEWED⟧.
- `@axe-core/playwright` 4.13.0 → 4.14.1 comes with it, taken out of #17, so the check that found this stays.
GUARD: `tests/e2e/a11y.spec.ts` and `tests/e2e/look-modes.spec.ts` on axe 4.14.1. Before the fix: 6 failures, all this pill. After: none.
Checks: Chromium, a11y + look-modes + screens-firesides: 72 passed, 1 failed. The failure is landmark-unique on /moderate, seen before in L722 and L727; it shows only once the local queue holds many items.

### SG1 — a help request nobody claims keeps alerting people, however long it waits (23 Dec 2026)
**Limits first:** the sender is still the test one, so no alert reaches a real phone (a section 12.3 stop). The reminder period was one hour, a proposal; it is ten minutes since 23 Dec (SG4).
- **DEFECT:** a Tier-1 request got its last alert about two minutes after it was raised. After 24 hours the planner no longer looked at it at all, so an alert that fell due later was never made. If nobody claimed it, nobody was told again.
- **Fix:** no age limit. While it still waits, everyone told so far (on-call experts, the escalation role, and the backup once it has fallen back) gets a push every `remindEverySeconds`. Only a claim or a close ends it. Periods are clock periods, so many old requests are still one message per person.
- Store: clinical, migration 0048. One reminder row per request, round and person, however long the wait. No new content: the alert text is unchanged.
GUARD: `tests/tier1/alert-outbox.test.ts` (four SG1 tests, written first: all four failed before the change).

### SG2 — a consent record is evidence: locked, dated when he tapped, one per answer (23 Dec 2026)
**Limits first:** records made before this keep the date they arrived. The receipts page still shows "When we got it": `build/full-features` owns that page and can now show both times. The table's owner (migrations, never the app) can still change a record.
- **DEFECT:** the app's own database login could change or delete a consent record and its words; 0006 only said it was append-only.
- **DEFECT:** an answer given with no signal was dated when it arrived, was stored twice when a reply was lost, and a late "yes" could undo a "no" he gave after it on another phone.
- **Fix:** migration 0049 takes UPDATE, DELETE and TRUNCATE away from the app's login (deleting an account still removes his records) and adds a reference per answer. The phone sends that reference, how long the answer waited, and the version of the words on its screen. A "no" always takes effect; a "yes" is not stored if he said no after it. Words we never published are marked "not known", never claimed as the ones he saw.
- Nothing about an answer can make the server refuse it: a reference, wait or version it can't read is ignored.
GUARD: `tests/tier1/consent-integrity.test.ts` (written first: seven of nine failed before the change), `tests/e2e/offline-queue.spec.ts`.

### SG3 — his passphrase again before he downloads his data or deletes his account (22 Dec, operator: "Start with safety gaps")
- **Limits first:** passphrase only. Members have no passkey on this app (staff only, 1 Oct), and staff have a passphrase too, so none is offered here. Staff are not asked for their 6-digit code or passkey as well. Taking a deletion back still needs only the session. The panel's words are new and unreviewed. No screen reader or real phone was used.
- **DEFECT:** an open session was enough. Anyone holding his unlocked phone could save a file of everything we hold, check-ins included, or start the deletion.
- **Now:** `POST /api/me/export {passphrase}` (the GET is gone, so a link alone cannot do it) and `POST /api/me/delete {confirm:'DELETE', passphrase}`. Refusals: 403 `passphrase_needed`, 403 `passphrase_wrong`, 429 `rate_limited`.
- **Guessing:** five wrong in 15 minutes per account, both endpoints together, counted before the check so a burst cannot pass. It also goes through the sign-in step, so it is no extra place to guess. For a member, wrong tries here count towards his sign-in lock too; staff can still sign in.
- **DEFECT:** on a slow connection, the handle typed on `/recover` was emptied when the page's code started. It is now a default value, which leaves typed words alone.
GUARD: `tests/tier1/confirm-himself.test.ts` (all six failed before the change); `tests/e2e/privacy-checkin.spec.ts`; `tests/e2e/recover-early-words.spec.ts` (failed before the change).
Checks (this container): unit 1375 and Tier 1 518 passed; audits 27/27; Chromium e2e on eight specs 96 passed; client JS 248.63 of 250 kB; axe clean and no sideways scroll on both panels at 320 px. The demo scripts were edited to type the passphrase but not run here.

## L731 — depaudit and home's Lighthouse budgets are required again; one voice fix instead of two (23 Dec 2026)
Operator, 22 Dec 2026, typed in this session: "yes, go in that order" and "keep going with the rest of the list", a list that named these checks. This tightens the required gate; nothing is loosened.
Limits first: the image scan (`trivy-image`) stays advisory. On main it still finds 49 HIGH or CRITICAL (12 in Debian 12, 37 in node packages). The Screens lane's distroless image cuts that to 1 HIGH, so it can return only after that lands and the last one is dealt with.
- `depaudit` is back in the job gate and in OUTCOMES. It has passed on every CI run read since the Kit 3 upgrade, and here: `npm audit` exits 0 for runtime packages at moderate and for the whole tree at high.
- Home's largest-contentful-paint and performance score are errors again (L720, L721 undone). Evidence from CI logs: home missed at 3.1 to 4.3 s on 20 to 22 Dec, last at 2.58 s on 24595f2 (22 Dec 07:36 UTC). Every later run read, 6ae8618 to a1273fe, shows no warning. The logs do show warnings when there are any. By how much home passes is not known: LHCI prints a number only on a miss, so a slow runner could still turn this red.
- Voices: `/access` dropped repeated voices in two places (G25, L723). Now only `src/lib/access-prefs.js` does. The two differed: voices with no id were kept apart by name there, and only G25's copy caught them. The one that stays now covers both.
GUARD: `scripts/audit/ci-pins.mjs` for the gate and the budgets, `tests/unit/access-prefs.test.ts` for the voices.

### SG4 — real push alerts for on-call staff; SMS built, switched off (22 Dec, operator's 23 Dec decision)
- **Limits first:** never tried on a real phone or through a real push service; every send in the tests goes to a stand-in. Off until a server has `ALERT_SENDER=push` and its three VAPID keys. Nothing is deployed, signed up for or paid. All wording is unreviewed.
- **What:** `/expert/alerts`, for experts and admins: turn alerts on for this phone (permission is asked only on the tap), test, remove, up to five phones. `/expert` says so when he has no working phone, and an admin sees by handle everyone who would be alerted but has none.
- **Three facts, never merged:** accepted by the push service, shown on the phone, opened. Kept for the last alert only.
- **Carrier:** only Chrome's, Firefox's and Safari's push services can be called, over HTTPS, with no redirects and five seconds a call. A service that fails five times is left alone for 30 seconds. People are alerted side by side. An address the service has dropped is marked and shown, not retried.
- **Reminders every ten minutes:** the operator's choice of 23 Dec, relayed by the supervisor session, in place of one hour; the clinical lead still has to confirm it. The first comes ten minutes after a request starts waiting. Later ones follow the clock, so the second can come sooner than ten minutes after the first.
- **Each alert is kept by the push service for ten minutes,** until the next reminder is due, and only the newest is kept. A phone off for longer gets the next reminder. An alert can still arrive a few minutes after someone has claimed the request.
- **DEFECT (never merged):** with push on and SMS off, the waiting SMS step made the monitor raise "alerts undelivered" for every request unclaimed about a minute and a half, which would have hidden a real push failure. It now counts SMS that is switched off apart, and only a push that did not go out raises it. The monitor's login may now read an alert's step (migration 0051), still never the person or the request. Someone due an alert who has no phone set up still raises it: nobody told him.
- **SMS:** the address and request follow WinSMS's published examples. Its reply format was only partly confirmed (their site is blocked here), so only an explicit "accepted" counts as sent. While it is off, that step waits as pending and the ladder still escalates on time.
- **Found in passing:** `exportData` built an expert's own file (profile, credentials list, decisions) and then left it out of his download. It is included now, with the phones he added.
- **For people:** real phones, above all an iPhone from the Home Screen, with the phone locked and in battery saver; the lawyer on push services abroad (s72) and on staff numbers going to WinSMS; the clinical lead on the ten minutes. If a browser changes its push address by itself, the old one shows as stopped and he adds the phone again.
Checks (on top of PR 23, this container): unit 1385 and Tier 1 542 passed (on a fresh database); audits 27/27; before the ten-minute change, Chromium: help, offline and worker specs 106 passed, the staff alert, expert queue and privacy specs passed; WebKit: the staff page. Client JS 249.59 of 250 kB and CSS 33.96 of 34 kB, both nearly full. The page itself is not in the browser build (it never hydrates).
GUARD: `tests/tier1/staff-push.test.ts`, `tests/tier1/alert-outbox.test.ts`, `tests/e2e/staff-alerts.spec.ts`, `tests/e2e/staff-alert-worker.spec.ts`, `tests/unit/notification-lines.test.ts`.

### GC21 — "privacy reopened offline: received null" in Firefox on PR 24: the test's second read was cut off (23 Dec)
- **Limits first:** that CI's browser was too busy at that moment is inferred, not recorded. It fits: the test failed after 5.8 s although it waits 10 s for a screen that never comes, and CI's own page snapshot shows the Privacy centre complete.
- **DEFECT (test only, from GC20):** `shownScreen` found the right screen, then read it a second time with a 1 s limit. A browser busy for longer than that gave nothing, and the test failed with the page on screen.
- **Not the app:** 82 normal repeats passed in Firefox, most under heavy load, and in 75 watched opens the screen never went away.
- **Fix:** it returns the screen as first read, with no second read and no longer wait. A separate check, half a second later, says the screen is still there. A wrong screen is still named and still fails.
- **Proof** (Firefox, the browser held for 2.5 s right after the first read): the old helper gave nothing 5 times of 5, the new one the right screen 5 of 5. A screen made to vanish failed the new check 10 of 10. The spec passes on Firefox, WebKit and Chromium.
GUARD: `tests/e2e/offline-cold-open.spec.ts` (the GC21 test, and `stays`).

### M21 — a man can write to the on-call team after "I'm not safe", and the professional who holds his request can answer (23 Dec; operator, 19 Oct: "his own help request = consent")
- **Limits first:** all wording is unreviewed and clinician-unsigned. His phone does not tell him about a reply: he has to open the page. No real phone or screen reader was used. The rota is still demo accounts, so nobody real answers.
- **His page, `/care`:** the numbers first, whatever happens to the rest (signed out, no thread, the store down). Then his messages, a box to write in, "Check for a reply" and "Stop messages". Reached from the crisis screen once the server has his request, and from Settings as "Messages", which never says why.
- **The professional's page, `/expert/care/[id]`:** only the one holding the live claim. He must give a reason before anything is decrypted, and the reads go through the same guard, hold and lockdown as his other reads. He sees no handle; the man sees "On-call professional", never a name.
- **Stopping:** only the man can. The professional can then write nothing. If he writes again it opens again. His request to the team is untouched either way, and the page says so.
- **When he writes,** the professional holding his request gets a push that says nothing about him. It never replaces a waiting "someone is waiting" alert. Off with the rest of the alerts.
- Plain forms, no JavaScript needed, no app code sent. Never shed under load, never kept by the browser. Words he typed come back to him if they were not sent.
- Stores: clinical. Migration 0052 adds two event kinds (closed, reopened: when, never why). Provenance, deletion and export of messages were already in place (#44).
- **For the clinician:** (1) the 19 Oct working note says each of his messages should renew the professional's claim. NOT built: a silent professional would then keep a man who is still writing, and nobody else would be alerted. (2) what a professional does when he goes silent. (3) whether he may ever be told his message was seen; nothing says so now.
- **Not built:** the ask-first notice for a flag raised by someone else (with M19), the one-time location share, a call-back, the message after he goes silent.
- **Found in passing, not fixed:** `npm run convert:mockup` fails on main (the consent screen no longer has a link it insists on). The one generated line here came from a temporary copy with that single check relaxed; its output differs from before by this link only.
- Three server-only pages now share one stylesheet and ship no page body to the browser. Client JS 249.97 of 250 kB and CSS 33.97 of 34 kB: the next screen needs room first.
Checks (this container, fresh database): unit 1392 and Tier 1 545 passed; audits 27/27; the new spec on Chromium, WebKit and Firefox; crisis specs 73 passed on Chromium; axe clean and no sideways scroll at 320 px on both pages.
GUARD: `tests/tier1/care-thread.test.ts` (three new tests, failing first), `tests/tier1/decrypt-guard.test.ts` (claim, then guard, then read), `tests/e2e/care-thread.spec.ts`, `tests/unit/doors.test.ts`.

**M21 review fixes (23 Dec; the supervisor read the diff at 4277cec):**
- **DEFECT 1:** an ordinary conversation held the professional's account. Every reply and every check counted as a read, so the hold came on the 11th reply. Now, on the messages page only, reading again the thread of a request he holds does not count towards his hold. It is still logged every time with its reason, marked `again`. The first read in each window counts, every different request counts, and a held account reads nothing. **For the auditor to confirm, with the rate.**
- **DEFECT 2:** when a read was refused, the page said the request had "gone back to the queue" when it had not, sometimes beside "Sent. The claim stays yours.", and took the write box away. Now it uses the real outcome, says only what is true, and keeps the write box while the request is his.
- **DEFECT 3:** a kept copy of the page, sent again with other words, showed "Sent." and lost them. Now only the same reference, request, sender and words is a repeat.
- **NOT changed, for the operator:** in a lockdown he can still read a request only once (L358), so he can write but not see new answers until two admins unlock. The page says so.
- **Limits:** the monitor's alert still counts every read, so a long conversation can raise a "many reads" alert for a person to look at; it holds nobody. `/expert`'s own "Read his words" still counts every time.
- **For whoever builds closing a request:** a man can write on a request whose status is `closed`, and nobody would be told. Nothing closes a request today.
GUARD: `tests/tier1/care-conversation.test.ts` (8 tests, 7 failing before the fixes), `tests/tier1/decrypt-guard.test.ts`.

## L737 — a busy download server no longer fails the required check at once (23 Dec 2026)
DEFECT: PR 21's `build-audit-test` went red on the `formal` step alone. Maven Central answered 429 (too many requests) four times in about 7 seconds, the download of the Alloy checker gave up, and the crisis-ticket model check did not run. Everything else in the job passed. The same check, on the same commit with the same checksummed file, passes locally: 6 safety properties hold.
- `tools/fetch-pinned.mjs` now does both downloads (Alloy, Trivy): it tries each source, then waits 15, 30, 60 and 120 s between further rounds. The SHA-256 is checked on every download. A wrong file stops at once, is deleted, and no other source is tried. No file, or a wrong one, fails the step.
- Alloy has a second source, Google's public mirror of Maven Central; downloaded 23 Dec, its file has the pinned checksum. Alloy's own GitHub release is a different build (another checksum), so it is not used. Trivy has one source.
- Not done: keeping the verified jar between runs. That needs a new action (`actions/cache`), which is the operator's decision.
GUARD: `tests/unit/fetch-pinned.test.ts` (every source refused: fails; a wrong file: fails, and no other source is asked; busy then ready, and first source busy: pass) and `scripts/audit/ci-pins.mjs` (no raw https download in a workflow). Seeded: FAIL; clean: PASS.

## L738 — the Lighthouse step's server outlived its step and delivered the tests' alerts (23 Dec 2026)
DEFECT: on PR 21's re-run a Tier-1 test failed: "a flood while an older request falls due for SMS" saw a push and no SMS. The alerting is not at fault: the test's own delivery sent 6 alerts where a good run sends 39, so another live server on the same database had delivered the other 33. GC16 told the Lighthouse step's server to stop, but nothing checked that it did. Measured here on the built app: still running 65 s after the signal, twice out of twice. Reproduced: with a second server ticking every 40 ms instead of 10 s, the test fails with the same message, 3 times out of 3; with none, the whole file passes 4 out of 4.
- `.github/workflows/ci.yml`: the step now ends that server with kill -9 and waits for it to be gone.
- Open, for the crisis builder: the app itself does not stop when asked to (SIGTERM). The likely reason, not proven, is that the 10-second alert tick keeps its database connections from ever going idle. No alert is lost or doubled by it, but a real deploy would have to force the old server to stop.
GUARD: `scripts/audit/ci-pins.mjs` fails if that step does not force the server to stop and wait for it. Seeded with the old line: FAIL; clean: PASS.

---

## L739 — Screens and look builder's entries (G-series), kept together when `main` was merged in (22 Dec 2026)

### S1b — screen-skeleton guard no longer fails when no skeleton is left (17 Dec)
Defect: tests/unit/screen-stubs.test.ts built its tests from the skeleton pages it found; with none (this branch has none committed; Gemini built all five pilots) vitest failed the suite as empty. Fix: one test that holds when the list is empty. Proven: passes on this branch and on the Gemini review copy; a probe skeleton with no 404 and no "stub" status still fails 2 tests.
GUARD: `tests/unit/screen-stubs.test.ts` (the empty-list test; the per-skeleton tests unchanged).

### G12 — batch 12 part 2 built: Plans and co-sign (Screens and look builder, 19 Dec 2026)
Gemini's reply for batch 12 part 2 was never downloaded (only N115 arrived whole; cosign/choose was cut short and is dropped). Built from MCSA_Screens_List_v1.md §Better Man on the EXISTING stores, nothing parallel: a Plan is a goal from goals.js (Δ032 rename), encrypted on the phone by goals-store.js (log-out wipe unchanged); co-signing is the existing consent-recorded L433 grootman share.
- N91 /better-man/plans · N92 /better-man/plans/new · BM-09 /better-man/plans/[id] · BM-30 /better-man/plans/[id]/journal (WOOP + the merged N118 reflection; new goals-store kind 'plan-journal', deleted with its Plan) · N116 /better-man/plans/cosign/choose · BM-07 …/cosign/sent (Cancel = stopSharing) · BM-08 …/cosign/answer (Use it changes only the "I will" part, on the phone) · N117 /grootman/[id]/cosign/[shareId] (authorised by the mentorship, 404 otherwise; /grootman/[id] titles now link to it) · BM-31 /better-man/tasks/offer.
- Honest limits on the screens: only a grootman can co-sign (brother / moderator / myself shown "not built"); no "Seen", no "Change co-signer", no decline ("Not me this time") — the server has none; reminders, weekly grootman check-in, Stuck?, share-to-crew not built; BM-31 has no source of offers, so a real build shows the empty state and only a demo build (showcaseOn) shows a synthetic offer behind a demo line.
- Copy: config/plans.v0.json COPY-UNREVIEWED; the WOOP/reflection prompts PRO-UNREVIEWED; gratitude evidence ⟦NEEDS-SOURCE⟧. Spec mismatch for the operator: N116 says sharing is pre-set to "ticks only", but the existing L433 share sends the Plan's title + step + days showed up (the recorded consent wording says so); kept as-is, not narrowed.
GUARD: `tests/unit/plans.test.ts` (journal entry refuses empty/over-long, co-sign state by title, Use it touches only "I will", ids from the URL, no "proven"/"treatment") + `tests/e2e/plans-batch-12-part2.spec.ts` (help first; N92→BM-09→BM-30→N91 saved on the phone with NO non-GET request; pause/delete; signed-out co-sign pages send nothing; axe + 320 px on all 8 member pages; with the database: N116 send → BM-07 → N117 tweak + co-sign → BM-08 Use it → BM-07 cancel deletes the share; another member gets 404 on N117). chromium 5/5 with Postgres 16 locally (CI env values).

### G0 — DEFECT: merging tools/scaffold put 9 implicit-any parameters into the tools type count (19 Dec)
Found by the pre-start findings (FINDINGS-BEFORE-START.md on the inbox branch) and confirmed by svelte-check: tools/gemini/scaffold.mjs had 9 untyped parameters, so the type ratchet's tools count would rise on any branch that merges tools/scaffold. Fixed with JSDoc types only; behaviour unchanged.
GUARD: `scripts/audit/type-ratchet.mjs` (tools count; it is what caught it) + `tests/unit/screen-stubs.test.ts` still passes.

### G1 — Gemini onboarding screens reviewed and taken in: welcome, avatar, lock, recover, goodbye (group A, batches 03–04; 19 Dec)
18 screens kept and fixed: ON-27, ON-07, ON-05, ON-06, ON-01, ON-02, ON-28, ON-30, ON-12, ON-13, ON-08, N99, N100 (welcome card), N4, ON-25, N6, ON-26, N104. 20 dropped. The reasons for each file are in `review/screens-build/review-group-A.md`; the per-file list is in `review/screens-build/dispositions.md`.
**DEFECTS FOUND (in Gemini's code, fixed or dropped before it entered the branch):**
- /welcome/join sent hard-coded consents without the A2 screen, and kept recovery codes in sessionStorage. Dropped.
- striving and customise put health and faith data in plain localStorage. Dropped.
- The avatar do-over Report sheet sent nothing. Dropped.
- The PIN lock (N4) was offered as if it worked. It now says "not switched on yet", and submit waits for mount.
- Mangled `$state` and `<Icon>` lines on the install pages.
- Quoted component props across the group.
- Unsourced "verified helplines", "sponsor-funded" and SASL claims removed. The youth helpline and the SASL provider are ⟦NEEDS-SOURCE⟧.
- `hasHeavyWordsInText` now goes through the one pre-sort (`presortWith`, `src/lib/lexicon.js`). It never blocks or decides.
Stubbed: N4 lock (off); N100 strip posting (not connected); ON-13 scene is kept on the phone only.
GUARD: `tests/unit/batch-03-part1.test.ts` `tests/unit/batch-03-part2.test.ts` `tests/unit/batch-03-part3.test.ts` `tests/unit/batch-04-part1.test.ts` `tests/unit/batch-04-part2.test.ts` `tests/unit/batch-04-part3.test.ts` (static: help before main, no storage/@html/hex/tel:/digits/Crisis imports) + `tests/e2e/onboarding-batch-03-part1.spec.ts` … `tests/e2e/onboarding-batch-04-part3.spec.ts` (help first, 320 px, axe incl. target-size, under-18 with JS off, avatar 401/500 shown honestly). chromium pass 19 Dec on the production build.

### G2 — Gemini messages, safety and profile screens reviewed (group C, batches 08–09; 19 Dec)
Kept:
- Real: N10 `/safety/block` (POST /api/dm block, with timeout) and the N9/MS-15 ReportSheet (POST /api/reports, `ref` required).
- Demo-labelled: MS-18, MS-19, MS-24, N27, PF-01, PF-02, PF-06.
- Plain: MJ-14 `/worried` ("not connected — nothing is sent") and ON-32 `/for-family`. PlainNumbersBlock is replaced by the plain /help block.
Dropped (reasons in `review/screens-build/review-group-C.md`): all of His Net; the "Can we talk?" DM request flow MS-01..04 (it weakens the LOCKED DM design); message edit, delete, mute and read receipts; profile edit, Man Power and awards; the A25 grootman profile (§12.6); /messages/worried.
**DEFECTS FOUND (Gemini's code):**
- Fake success with no backend: "Call my net" said "saved, will send"; the DM request said "Conversation opened".
- MS-19 read the reason and length from the URL, so a crafted link could show any words as an official notice. Now ignored.
- An invented legal citation and points scheme (Man Power).
- A named professional body was attached to a demo person.
GUARD: `tests/unit/batch-08-part2.test.ts` `tests/unit/batch-08-part3.test.ts` `tests/unit/batch-09-part1.test.ts` `tests/unit/block-filter.test.ts` + `tests/e2e/messages-batch-08-part2.spec.ts` (N10 200/401/500/abort, body checked; /worried sends nothing) `tests/e2e/messages-batch-08-part3.spec.ts` (MS-19 URL-injection guard) `tests/e2e/profile-batch-09-part1.spec.ts`. chromium pass 19 Dec.

### G3 — Gemini settings screens reviewed (group D, batches 10–11; 19 Dec)
Kept 4:
- N35 `/settings/download-data`: the real `/api/me/export`, with a 15 s timeout. A button that waits for mount.
- N41 `/settings/about`.
- ST-04 `/settings/language`: the app's real `mcsa.lang` key.
- N113 `/settings/phone-mode`: on the tracked `$lib/phone-mode.js`.
Everything else is dropped; reasons in `review/screens-build/review-group-D.md`.
**DEFECTS FOUND (Gemini's code):**
- sms-reminders collected a phone number and kept it in localStorage while saying "stored encrypted". This breaks pseudonymity.
- delete-account said "all six stores" (STOP item), faked a re-confirm, and on 401 showed "deletion confirmed".
- The research prompt passed `ethicsApproved: true` with no study behind it.
- Settings pages showed "saved" toasts for preferences nothing reads.
- The settings access log showed invented staff reads to signed-out users.
- An invented "(Pty) Ltd" company line, now ⟦NEEDS-SOURCE⟧.
GUARD: `tests/unit/batch-11-part1.test.ts` (N35 copy vs the real export route, N41 links exist, language/mode keys vs the real modules) + `tests/e2e/settings-batch-11-part1.spec.ts` (signed out, export 500, language survives reload, phone mode sets the real mode). chromium pass 19 Dec.

### G4 — Gemini moderator, admin and research screens: 58 of 61 dropped (group G, batches 17–19; 19 Dec)
Kept, trimmed:
- `src/lib/research-workspace.js` (disclosure rule only).
- Its config, with the thresholds marked ⟦OPEN-OPERATOR⟧ ⟦NEEDS-SOURCE⟧.
- `ResearchMicroSurveySheet` (honest demo).
Added `tests/unit/research-disclosure.test.ts`. No route kept. Reasons are in `review/screens-build/review-group-G.md`.
**DEFECTS FOUND (Gemini's code):**
- Authorisation on staff pages was client-side only.
- The six-store roles (§12.5 STOP; batches 17–19 assume them too).
- Fake success on moderation actions.
- The abuse and distress queues were merged, which breaches the two-queue rule.
- Invented regulator registration numbers. They are redacted in the review copy.
GUARD: `tests/unit/research-disclosure.test.ts` (small cells hidden, rounding, secondary suppression) + `scripts/audit/staff-authz.mjs` (unchanged: no staff route was added).

### G5 — Gemini system, appeals and shared pieces reviewed (group H, batches 00, 20–22; 19 Dec)
Kept:
- N82 /system/update-available, N83 /system/storage-cleared, N84 /system/maintenance. The pages work, but nothing detects these conditions yet.
- MS-20 /appeals/new: not connected, Send always disabled.
- MS-21 /appeals/outcome: demo.
- The A13 map panel and `brotherhood-map.js`, with secondary suppression added.
Dropped: all public/legal pages (no sourced content), the other system pages, device-wipe / journal-crypto-store / offline-queue-store / phone-mode-runtime / host-navigation (each would be a second copy of a guarded module), and 8 components. All 6 overwrites of tracked files were rejected: wire.js, +error.svelte, admin/+page.svelte, grootman/+page.svelte, copy-overrides.v0.json and grootman.v0.json stay at the git version. Reasons are in `review/screens-build/review-group-H.md`.
**DEFECTS FOUND (Gemini's code):**
- "Operator decisions" were cited (12 Dec) that have no record in the repo.
- A map disclosure rule had no secondary suppression.
GUARD: `tests/unit/batch-20-part1.test.ts` `tests/unit/batch-00-panels.test.ts` `tests/unit/brotherhood-map.test.ts` + `tests/e2e/system-batch-20-part1.spec.ts`. chromium pass 19 Dec.

### G6 — Gemini Better Man screens reviewed (group E, batches 12–14; 19 Dec)
Kept, 23 routes: N114, BM-01, L1, BM-02, L2, BM-03, BM-04, BM-05, N115, BM-10, BM-32 (stub), BM-35..39, N93, N94, N95, BM-13, BM-40, BM-45 (stub), BM-24.
- N115 makes a real Plan through `newGoal` + `addGoal` (encrypted goals store).
- N93 writes to the encrypted journal.
Dropped (reasons in `review/screens-build/review-group-E.md`): `config/better-man.v0.json`, ToolEvidenceSheet, the better-man/journal pages (the real /journal exists), downloads, tools/patterns, plans/starters, resources, talks, brothers-fund/status.
**DEFECTS FOUND (Gemini's code):**
- Invented lesson text and evidence levels: courses are now labelled DEMO, and tool steps are CLINICIAN-UNSIGNED.
- Man Power was promised everywhere but is not connected.
- An `EVENT_RSVP_KEY` export was left unused (found by the dead-code audit). Removed.
Stubbed: BM-38 answers are not kept (there is no third encrypted store; operator item). BM-05 is "coming soon". BM-32 and BM-45 are not connected.
GUARD: `tests/unit/better-man.test.ts` `tests/unit/batch-12-part1.test.ts` `tests/unit/batch-13-part1.test.ts` `tests/unit/batch-14-part1.test.ts` + `tests/e2e/better-man.spec.ts` (23 routes: help first, 320 px, axe; lesson → real Plan with a Done tick; look-back in the encrypted journal; no server writes) + `scripts/audit/dead-code.mjs`. chromium pass 19 Dec.

### G7 — Gemini bookings, ask-an-expert, partners and webinars reviewed (group F, batch 02; 19 Dec)
Kept 24 files:
- Real, through `/api/bookings`: /bookings (N29), /bookings/confirmation (HP-26), /bookings/change (HP-28).
- Not connected: /ask-expert (HP-20..23).
- Demo: /partners (N121, N122) and /webinars (N5).
- /directory/[id] (HP-32) always 404s until directory records exist.
Dropped (reasons in `review/screens-build/review-group-F.md`): all /pro and /sponsor pages; Gemini's grootman workspace (§12.6); 12 bookings pages (reminders took a phone number).
**DEFECTS FOUND (Gemini's code):**
- Booking reminders collected a phone number.
- A legal rule was cited that is not in /docs.
- The pro workspace authorised on the client only.
NOT COUNTED in the tracker: none of these routes has a spec of its own. Only the a11y/early-tap/scan-steps sweeps visit the routes that take no id. This is a known gap.
GUARD: `tests/unit/batch-02-part1.test.ts` `tests/unit/batch-02-part2.test.ts` `tests/unit/batch-02-part3.test.ts` `tests/unit/directory-filter.test.ts` + `tests/e2e/a11y.spec.ts` `tests/e2e/early-tap.spec.ts` (sweep only).

### G8 — Gemini community screens reviewed: majita, firesides, challenges, posts, wins, crews, rally, events (group B, batches 05–07 + 14; 19 Dec)
Kept, nearly all labelled demo: N100 strip, MJ-23, A13, N7, MJ-04, MJ-25..32, N11, MJ-06, MJ-09, N8, MJ-10..13, N9, MJ-15/16, N96, MJ-17, N97, N102, N103, N86..N90, MJ-18..21, MJ-33..35, N101, N12.
Real wiring:
- N7 calls the existing `requestFireside`.
- N9 and the Report on /posts/[id] POST to /api/reports.
- Block goes to the real /safety/block.
Dropped (reasons in `review/screens-build/review-group-B.md`): composer-feeling, feed-mode, firesides/better-man-journey (MJ-05), events/[id]/feedback.
**DEFECTS FOUND (Gemini's code):**
- MJ-05 used a client-side GBV/distress regex to decide hold or reroute. That bypasses the server pre-sort and the human queue (CLAUDE.md §2). Dropped.
- A private classifier (`classifySensitiveDraft`) in firesides-challenges.js. Removed.
- Invented ritual time. Now ⟦NEEDS-SOURCE⟧.
- The event RSVP was kept in localStorage. It is now page state only.
- The `DEMO_POSTS` export was unused (dead-code audit).
- Crew chat has no per-message report control (§2): operator item.
GUARD: `tests/unit/batch-05-part1.test.ts` `tests/unit/batch-05-part2.test.ts` `tests/unit/batch-06-part1.test.ts` `tests/unit/batch-06-part2.test.ts` `tests/unit/batch-07-part1.test.ts` `tests/unit/batch-07-part2.test.ts` (incl. N12 guards: no localStorage.setItem, no Man Power promise) + `tests/e2e/majita-batch-05-part1.spec.ts` … `tests/e2e/majita-batch-07-part2.spec.ts` + `scripts/audit/dead-code.mjs`. chromium pass 19 Dec.

### G9 — integration: e2e sweep over the new routes, BM-09 → BM-10 link, 612 tracker, dispositions list (19 Dec)
- `tests/e2e/targets.ts` gains the 93 new routes that take no id, so `a11y`, `early-tap` and `scan-steps` cover them. Routes that take an id rely on their own specs.
- BM-09 links "I reached this goal" to `/better-man/plans/done?plan=<id>`.
- `config/screens-612.v0.json` is created. 107 rows are set by hand, and each names its route and its passing spec. Tracker: works 33 (was 32), partly 60 (was 5), demo 50 (was 2), stub 7, not-found 346. The sweep-only screens of G7, plus N12, N101 and MS-15, are left to the generator's "unchecked" label.
- `review/screens-build/` holds the per-file dispositions of all 684 Gemini files, plus the eight review reports.
Run on the integrated tree, 19 Dec, CI env with Postgres 16:
- `npm run build`: exit 0.
- type-ratchet: PASS, at baseline 274.
- vitest: 178 files and 2158 tests pass on a freshly seeded database. One run on a database the e2e run had already used failed 6 Tier-1 tests (alert-outbox, reports) on its leftover data; on a fresh one they pass. This is the L320 note in ci.yml (CI reseeds between runs).
- chromium e2e (early-tap, a11y, scan-steps, plans, goals, grootman, journal, and every reviewed spec): 360/360.
- `audit:all`: 25 of 26 PASS. ratchet passes after the fix below; bundle-budget still FAILS (below).
**DEFECT:** the dead-code audit failed on three unused exports from the review: `DEMO_POSTS`, `EVENT_RSVP_KEY`, and a `Goal` re-export in `src/lib/plans-client.ts`. Fixed.
GUARD: `scripts/audit/dead-code.mjs`.
**DEFECT (ratchet):** `scripts/audit/ratchet.mjs` splits the ledger only at `## L…` headings, so every `###` entry after L320 (K…, S1b, U…, G…) is read as part of L320. G1–G8 brought the first bold DEFECT labels into that block. That made the ratchet check all of the block's GUARD lines, and 28 older lines named their files without backticks. Fixed as formatting only: the paths are now in backticks and all of them exist. One "none possible" line gained the dash the ratchet looks for; its wording is unchanged. The commits G1–G8 fail the ratchet one by one; this commit makes it pass.
GUARD: `scripts/audit/ratchet.mjs` (now passes: 62 of 62 defect entries guarded).
**FINDING (bundle budget, OPEN — operator):** total client JS is 476.6 KB gz against the 300 KB shell budget of Gate 0.1 C2. The base `build/quality-tools` is 233.6 KB, so this branch adds about 243 KB:
- route pages: +144 KB, about 120 new pages, each loaded only when opened;
- shared chunks: +97 KB, mostly the look kit and the Svelte runtime split into chunks of their own, plus the new configs.
The audit adds up every chunk, so lazily loaded pages count against the shell. Either the budget measures the shell and the first route, or screens are cut. That is an operator decision; the budget was NOT changed here.
GUARD: `scripts/audit/bundle-budget.mjs` (it is what caught this; it stays red until the operator decides).

### G11 — bundle budget measures the first load (operator decision, 20 Dec 2026; 20 Dec)
Operator, 20 Dec 2026, relayed by the supervisor session: "Measure first load". The CI sessions are stopped, so this builder made the change.
- **What `scripts/audit/bundle-budget.mjs` now checks:**
  - **First load per route ≤ 300 KB gz.** First load = the client entry + the app + the root layout + that route's layouts + its page, each with every chunk it imports statically. It is read from the build's `.vite/manifest.json` and the generated route dictionary. Every route is checked, because a man can arrive on any shared link; "/" is the headline. The 300 figure is not raised.
  - **Lazy-route guard (new).** It fails if the shell (entry + app + root layout + root error) statically imports any page or nested layout, and if any route's first load statically imports another route's page.
  - **Total of all chunks:** printed as information only.
  - **Crisis card ≤ 50 KB raw with no `<script>`:** absolute and unchanged. It now covers `static/help-card.html` as well as the generated card.
- **Before (old measure, every chunk added up):** 476.6 KB gz > 300, FAIL. The base `build/quality-tools` was 233.6 KB.
- **After, on the same build:**
  - first load of "/": **138.8 KB gz**, the heaviest of all 152 routes;
  - shell alone: 48.6 KB gz;
  - all chunks together: 476.6 KB gz, information only;
  - bundle-budget PASS.
- **Note:** Gate 0.1 C2 also names a 150 KB initial-route figure. The old script only mentioned it and never enforced it, and it is not enforced now either. "/" is at 138.8 KB, under it today.
**FINDING:** the old audit added up every lazily loaded screen, so adding screens failed a budget meant for what a phone downloads on first visit. It also did not look at whether a lazy route's code had leaked into the first load.
GUARD: `scripts/audit/bundle-budget.mjs` + `tests/unit/bundle-budget.test.ts`. The tests use a fake build and show each rule failing on its own: a route over 300; the shell pulling in a page; one page pulling in another; a dynamic import not counted; 300 and the two 50 KB card limits pinned.

### G14 — bookings screens get a spec of their own: N29, HP-26, HP-28 (20 Dec)
`tests/e2e/bookings-native.spec.ts` covers two cases. Signed out, N29 says so and sends only the read. With the database, a member's real booking shows on N29, opens on HP-26 (status "requested"), and is cancelled from HP-28 through the real POST /api/bookings; the API then reports it "cancelled". Every page passes help-first, 320 px and axe. The tracker moves the three rows from "unchecked" to partly.
Not tested: the HP-26 calendar download. Changing a booking means cancelling and booking again; there is no reschedule endpoint.
GUARD: `tests/e2e/bookings-native.spec.ts`. chromium 2/2 pass 20 Dec on a freshly seeded database; `tests/e2e/bookings.spec.ts` still passes.

### G15 — DEFECT: `npm ci` failed in CI on every branch based on build/quality-tools; lock file re-recorded by npm 10 (20 Dec)
**DEFECT:** CI runs Node 22 with npm 10. The lock file had been written by npm 11, which leaves out the optional peer `joi` (and 7 `@hapi/*` packages) of `@nuxt/ui`, inside the `@unlighthouse` dev tool. npm 10 wants those entries, so `npm ci` stopped with "Missing: joi@18.3.2 from lock file" and every CI step after it failed. `build/quality-tools` is red the same way (e.g. 6679c7e).
- **Fix:** `npm install --package-lock-only --ignore-scripts` under npm 10.9. It adds the 8 lock entries and drops 52 `libc` fields, which are npm-11-only metadata. No direct dependency changes; package.json is untouched.
- **Shown:** `npm ci --dry-run` fails with EUSAGE before the change and passes after it.
- **Note:** a contributor on npm 11 who runs `npm install` will add the `libc` fields back, which is harmless.
GUARD: `.github/workflows/ci.yml` (its `npm ci` step is the check that caught it; a lock written by the wrong npm turns it red again).

### G16 — @sveltejs/kit 2.70.3 → 2.70.4, vite 8.3.6 → 8.4.4; size-limit measures the first load; DEFECT: contrast on 47 screens from G-series styles (20 Dec)
**Operator yes (20 Dec): "yes to both, upgrade kit and vite"** — both the patch upgrades, and size-limit measuring the first load instead of the whole build.
- **Upgrade:** package.json pins the new versions; the lock was re-recorded with npm 10. `npm audit` no longer reports the critical vite advisory. One high advisory remains: kit GHSA-3r8g-jcqq-3p5j, in remote functions `form`, fixed only in kit 3.x. This app has no remote functions; the finding is already accepted in `.trivyignore.yaml`, guarded by `tests/unit/no-remote-functions.test.ts`. `npm audit` has no ignore list, so CI's depaudit step stays red until the operator decides on kit 3.0 or on how depaudit reads accepted findings.
- **size-limit:** `.size-limit.cjs` now measures the first load of "/" (JS and CSS) through the new shared `scripts/audit/first-load.cjs`, which `scripts/audit/bundle-budget.mjs` uses too (one reader of the build, not two). Before, it measured whole-build totals: all JS 478.76 kB against a 240 kB limit, all CSS 86.56 kB against 33 kB, entry 9.65 kB against 5 kB — red since those totals stopped being the first load. After: first-load JS 141.63 kB against 142 kB, CSS 17.4 kB against 18 kB, crisis card 5.95 kB against 50 kB. These limits only ever go down. `first-load.cjs` now throws on a missing build or an unknown route, so size-limit can never measure nothing and pass.
- **DEFECT (mine, found by the e2e a11y sweep after the rebuild, not caused by the upgrade):** 47 native screens added or reviewed in G1–G14 failed axe color-contrast at 4.34:1 (or 3:1 on `/lock/unlock`):
  - (a) "Demo data" chips drew `.lk-label`'s ember colour on the wash background (58 files now set `color: var(--t-text)`);
  - (b) four page link styles lost to the global `.lk-page a:not(…)` rule (specificity 0,2,1 beats a scoped 0,2,0), so they painted ember text on wash or dark. They are now written `:global(.lk-page) a.<class>` (partners, firesides/rules, lock/unlock) or `.help-note .help-cta` (welcome/age);
  - (c) the `/webinars` inline help link now carries an underline and the text colour (link-in-text-block).
- **Shown:** axe found 44 failing tests before the fix. After a rebuild and reseed, the e2e set passes 316/316.
- **Still open:** in CI, depaudit (above), trivy and gameday (crisis sweep, not this branch's code).
GUARD: `tests/e2e/a11y.spec.ts` (axe on every screen at 320 px caught all 47; no screen is added to `config/a11y-known.v0.json` for this).
GUARD: `tests/unit/first-load.test.ts` (what the first load includes and leaves out; it throws rather than measuring nothing).

### G17 — SvelteKit 3 (kit 3.5.3, adapter-node 6.0.7, Svelte 5.63.0, vite-plugin-svelte 7.3.3) (20 Dec)
**Operator yes (20 Dec): "Upgrade to kit 3"**, given instead of teaching CI's depaudit step to skip accepted findings.
- **Why:** kit 3 fixes CVE-2026-128120 / GHSA-3r8g-jcqq-3p5j (remote functions `form` DoS, affected kit ≤ 3.1.0), which kept CI's `npm audit --audit-level=high` red. Its acceptance in `.trivyignore.yaml` is removed (list now empty).
  - `bits-ui` reaches kit through `runed`, which declares kit 2 as an optional peer. npm nested a second copy of kit 2.70.4 for it, and that copy kept the advisory alive. A `package.json` override points `runed` at the root kit. It is safe because only runed's `use-search-params` helper imports kit, and neither bits-ui nor svelte-toolbelt uses that helper.
  - Both CI audit steps now pass: no high, and no moderate in production dependencies.
- **Migration (from kit 3's own errors and source, and its changelog; the svelte.dev migration guide was not reachable from this session):**
  - `svelte.config.js` is no longer read. The adapter and the L63 CSP move unchanged into `sveltekit({...})` in `vite.config.ts`. `vite.config.ts` takes `defineConfig` from `vitest/config` so its `test:` block type-checks.
  - `$lib` is renamed `#lib`. It is kept through kit's documented `alias: { $lib: 'src/lib' }`, which kit now marks deprecated; renaming the 300+ imports is a separate unit.
  - `tsconfig.json` extends `$app/tsconfig` (kit 3 no longer writes `.svelte-kit/tsconfig.json`).
  - `Handle` is imported from `@sveltejs/kit/hooks`.
  - 5 `@ts-expect-error` lines went stale (kit 3's tsconfig types the JS modules they guarded) and are removed. svelte-check errors fall from 274 to 269.
  - **Service worker (crisis path):** `$service-worker` is removed. File lists now come from `$app/manifest` and `version` from `$app/env`. `$app/manifest` paths come without the leading `/` (e.g. `_app/immutable/...`), so every path is normalised to `/…` once. Without that, the `/avatars/` and `/look/` exclusions would silently stop matching and Battery saver would precache Best-experience photographs.
  - **Env (CLAUDE.md §4):** kit 3's `$env/dynamic/private` exposes only variables declared with `defineEnvVars`; it is no longer a view of the environment. Under kit 3 it came back empty, and 206 tests failed with "REFUSING TO START: AGE_POLICY is not set". The same would have happened in production.
    - New server-only `src/lib/server/process-env.ts` exports `process.env`. Kit 2's dynamic private env on the Node adapter was the same minus `PUBLIC_` names, and the startup schema reads none of those, so behaviour is unchanged.
    - The 4 importers, the 6 test mocks and `tools/gemini/scaffold.mjs` point at it.
    - `scripts/audit/secret-scan.mjs` now also refuses `$lib/server/process-env`, `$app/env/private` and raw `process.env` in client code. Shown: it failed on a planted client import, which was then removed.
    - Moving to kit 3's declared env vars is listed as a follow-up.
  - **adapter-node 6** still reads `ORIGIN` from the environment when `paths.origin` is unset (read in its `src/handler.js`), so the demo link and deploy setup keep working unchanged.
  - The other breaking changes were checked by grep and are not used here: `$app/stores`, `$app/paths` base/assets, `invalidateAll`, `goto` noScroll/keepFocus, `preload="off"`, `error(status, {…})`, `checkOrigin`, external redirects, `Server`/`SSRManifest`. Every `cookies.set` names its path.
  - `engines.node` is `>=22.17`, kit 3's floor; CI's Node 22 resolves to the latest 22.x.
- **Size:** first-load JS fell from 141.63 kB to 130.53 kB gz. The size-limit JS limit is lowered to 131 kB (limits only go down). CSS 17.4 kB, crisis card 5.95 kB.
- **CSP regression caught and fixed:** Svelte 5.63 server-renders `onerror={…}` on `<img>` as an inline `onerror="…"` attribute. The CSP refuses inline handlers, so `/avatar/gallery` showed 40 `script-src-attr` violations. The page now attaches the listener in the browser (`{@attach}`), which also catches an image that failed before hydration. No other media element in `src` carries `onerror`/`onload`. csp, help-csp and gallery specs pass (14/14).
- **Full chromium e2e:** 853 passed, 8 failed.
  - CSP: fixed above.
  - Two expert specs refuse a database not named `*test*` outside GitHub Actions; they passed in CI on 474cd9a.
  - Five (majita batch 05/06 specs, text-spacing on better-man screens) already failed in CI on 474cd9a, before the upgrade. Open, for the next unit.
- **Production server:** `node build` started under kit 3. `/api/health` 200, `/help` 200, a cross-site JSON write 403, CSP header present.
- **Svelte 5.63 deprecation warnings** (84 `class:`, 16 `{@const}`, 12 actions) are warnings only, listed for a later unit.
- **Shown:** build OK; vitest 180 files / 2168 tests pass; `audit:all` 26/26; type-ratchet PASS at 269; bundle-budget OK.
GUARD: `tests/unit/no-remote-functions.test.ts` (kit must stay past 3.1.0, and the CVE must not be re-accepted).
GUARD: `scripts/audit/secret-scan.mjs` (no private-env read reaches client code through the new module names).
GUARD: `tests/tier1/shared-limits.test.ts` (with the other env-mocking suites, fails if the env module stops carrying the real environment, as the first kit 3 run showed).
GUARD: `tests/e2e/csp.spec.ts` (caught the inline onerror attribute on its first kit 3 run).

### G18 — DEFECT: five e2e failures on this branch that predate kit 3 (failed in CI on 474cd9a) (21 Dec)
**Operator (20 Dec): "Fix the five failures".**
- **N100 (`majita-batch-05-part1`):** the "Demo only: nothing was sent" toast renders in the kit's Toaster (role=status), outside `<main>`. The spec looked inside `<main>`. It now reads the toaster region.
- **MJ-25 and N8/MJ-10 sheets (`majita-batch-05-part2`, `majita-batch-06-part2`):** each sheet has the dialog's icon Close and a footer Close, so `getByRole('button', { name: 'Close' })` matched two and Playwright's strict mode refused. The specs now press the footer Close inside the dialog and check that the sheet really closed (they didn't before).
- **N8 `/posts/demo-1` contrast:** the rally link chip lost to the global `.lk-page a:not(…)` link colour, ember on wash at 4.34:1, the same cause as G16a. It is now `:global(.lk-page) a.chip { color: var(--t-text) }`.
- **text-spacing (`/better-man/challenges`, `/better-man/tools`, `/better-man/tools/is-this-normal`):** the "clipped" text was `.vh`, visually-hidden screen-reader text in a 1px clipped box. The test skipped `.sr-only` but not this class. It now skips any element that is visually hidden by computed style (absolute, ≤1px, clipped to nothing), whatever its class. Real clipping still fails.
- **Shown:** these 4 spec files plus `tests/e2e/a11y.spec.ts`, 171/171 on a fresh build and reseeded database.
GUARD: `tests/e2e/text-spacing.spec.ts` (the visually-hidden rule is by style, so a new hidden-text class cannot be reported as clipped, and visible clipped text still fails).
GUARD: `tests/e2e/majita-batch-06-part2.spec.ts` (axe on N8 at 320 px; the sheet-close steps now prove the sheet closed).

### G19 — DEFECT (mine, from G17): the first-load reader read a stale kit 2 file; CI's size-limit failed and bundle-budget skipped (21 Dec)
- **What happened:** kit 3 writes the build's route list to `.svelte-kit/generated/build/client-optimized/app.js`. `scripts/audit/first-load.cjs` and `bundle-budget.mjs` still read kit 2's `.svelte-kit/generated/client-optimized/app.js`.
  - Locally, a leftover kit 2 copy was still on disk, so both checks passed, but on old route data.
  - In CI (28aff7e) the file did not exist, so size-limit threw "no client build" and bundle-budget skipped (run-all treats a skip as not green).
  - The G17 figure (130.53 kB) and its 131 kB limit therefore came from stale data.
- **Fix:** one `appJsPath()` in `scripts/audit/first-load.cjs` names kit 3's path, and both readers use it. Kit 2's path is never read, so a stale file cannot be measured instead.
  - Checked that kit 3's second client entry, `payload.js`, is loaded on a first visit (the built home page references it), so counting it is right.
- **Measured on kit 3's own data:** first-load JS 131.06 kB gz. The limit is 132 kB, correcting G17's 131 kB, which rested on the stale reading; it is still below the 142 kB before kit 3. CSS 17.4 kB, card 5.95 kB. bundle-budget: heaviest first load "/" 128.3 KB of 300.
GUARD: `tests/unit/first-load.test.ts` (a build with only a kit 2-path dictionary must throw, never be measured).

### G20 — trivy (image): drop the base image's unused npm from the runtime stage; Debian findings left for the operator (21 Dec)
- **CI on 28aff7e, `trivy image`:**
  - 35 Node findings (HIGH 34, CRITICAL 1): brace-expansion, cross-spawn and tar, all inside `/usr/local/lib/node_modules/npm`, the npm that `node:22-bookworm-slim` bundles. The app's own packages have 0 findings (`trivy fs` reports 0 too, now that kit 3 is in).
  - 10 Debian package findings (HIGH 9, CRITICAL 1). Debian reports no fix for any of them yet (fix_deferred, will_not_fix or affected).
- **Fix (Node part):** the runtime stage runs only `node build/index.js`, and no runbook, compose file or script runs npm inside the container. The runtime stage now deletes npm, npx, corepack and the yarn/pnpm shims. The build stage keeps npm.
- **Not verified here:** this session has no Docker daemon. The next CI run's `docker build` and `trivy image` are the check.
- **Open, operator decision:** the 10 Debian findings have no fix to install. The options are a different base image (e.g. distroless), `--ignore-unfixed`, or accepting them with reasons and expiries in `.trivyignore.yaml`.
GUARD: `.github/workflows/ci.yml` (its `trivy image` step scans the built image on every run; any Node finding back in the runtime image turns it red).

### G21 — runtime image on distroless (operator, 20 Dec: "Switch to distroless") (21 Dec)
- **Why:** the `node:22-bookworm-slim` runtime carried 10 HIGH/CRITICAL Debian findings with no fix available (dpkg, perl, ncurses, systemd libs, acl, gzip, zlib), plus the bundled npm's 35 (G20).
- **Image:** the runtime stage is now `gcr.io/distroless/nodejs22-debian12:nonroot`, pinned by digest `sha256:13593b75…4f8e` (read from gcr.io on 20 Dec; bump it deliberately).
  - It has no shell, no package manager and no npm. It runs as the image's own non-root user 65532.
  - Debian 12 is the same Debian as the build stage, so argon2's glibc prebuild runs against the C library it was built for.
  - `/data` (the AD1 audit-queue volume) is created in the build stage and copied over with its owner, because there is no `RUN` in the runtime.
  - `ENTRYPOINT []` and `CMD ["/nodejs/bin/node", "build/index.js"]`: node is named by its absolute path, so commands run inside the image do exactly what they say. G20's npm removal is no longer needed.
- **Deploy commands that ran inside the image:**
  - `fly.toml`'s `release_command` chained two scripts with `&&`, which needs a shell. It is now `/nodejs/bin/node tools/release.mjs`. The new `tools/release.mjs` runs migrate, then provision-db, without a shell and stops at the first failure. Shown here: both steps ran on a fresh database (exit 0); with `PG_URL_OWNER` unset it exited 1.
  - `docs/DEPLOY.md`'s seed step over `fly ssh` now names `/nodejs/bin/node`.
- **Not verified in this session:** there is no Docker daemon here, so the image build, its start and its trivy scan are checked by CI's `docker build` and `trivy image` on the next run. How Fly runs a release command against a cleared entrypoint has not been run for real; deploying is a §12.2 stop point. Distroless Debian 12 still ships glibc, OpenSSL and zlib, so trivy may still report findings in those; CI's scan will say.
GUARD: `tests/unit/distroless-image.test.ts` (pinned distroless base, no RUN in the runtime, absolute node path in CMD, release_command and the ssh step, each script present, no shell operators).

### G22 — WIP at the operator's pause: build and runtime images on Debian 13 (21 Dec)
- **Why:** CI on f25e44e showed `trivy image` still finding 8 HIGH/CRITICAL in distroless Debian 12. All 8 are in glibc and OpenSSL builds older than Debian's own fixes.
- **Shown:** a remote trivy 0.77.0 scan of `gcr.io/distroless/nodejs22-debian13:nonroot` found 0 HIGH/CRITICAL.
- **Change:** the runtime is pinned to that image by digest. The build stage moves to `node:22-trixie-slim` so both stages use the same Debian. Not yet built by CI.
- **Open at the pause:**
  - Firefox e2e on f25e44e: 29 failures, mostly the offline service worker (`sw-proxy-errors` ×21, `help-csp`, `offline-pages`, `crisis-ask-now`, `csp`, `fonts`). These are crisis-path tests and must be investigated first; G17's service-worker change is the first suspect.
  - WebKit/mobile-Safari failure counts are unchanged from before kit 3.
  - Chromium: `no-mid-word-breaks`.
  - Lighthouse `/` score (task: home-page perf).
  - gameday (Crisis team's area).
GUARD: `tests/unit/distroless-image.test.ts` (Debian 13 runtime pinned by digest, built on the same Debian).

### G23 — browser failures: one real app bug, and "no signal" made real in every browser (21 Dec)
- **Real bug, fixed:** on `/access`, a phone voice engine that throws replaced the whole page (text size, light/dark) with a "500". Reproduced in Chromium with a throwing engine; the settings now stay and the page says there is no voice. This is the likely cause of WebKit's `access-settings` and `theme-switch` failures. Not proven: WebKit cannot run in this session, so CI's WebKit jobs are the check.
- **"Relationships" broke mid-word** on Find your room at 320 px while the fallback font showed. The room name is now a little smaller there and never splits.
- **`/admin/security/verify`:** the file picker may no longer be wider than a 320 px screen.
- **Offline and proxy tests:** Firefox's service worker went past Playwright's fake network to the live server, so Firefox "no signal" tests could pass or fail without being offline. `tests/e2e/gate.ts` is a real local gateway whose connection is cut. It is used by `sw-proxy-errors`, `offline-pages`, `offline-cold-open` and `crisis-path`; the WebKit skip on `sw-proxy-errors` is gone.
  - Still on the old method: `offline-session-hint`, `offline-what-works`, `demo-rehearsal`, `access-settings`, `journal`, `theme-switch`. Their Firefox offline results are weaker proof than they look.
- **Test-only:** `crisis-ask-now` listened for an answer after it could have arrived; `fonts` accepts an unquoted family name; the CSP specs ignore only Firefox's own `/favicon.ico` request, which the policy refuses.
- **Correction to G22:** 28 of the 29 Firefox failures were already there before kit 3 (compared test by test with 474cd9a). The kit 3 service worker was not the cause.
- **Open, not explained:** WebKit `gbv`, `rally`, `expert-refresh`, `lockdown`, `admin-evidence-ui`; mobile-Safari ON-08 focus.
GUARD: `tests/e2e/access-settings.spec.ts` (a throwing voice engine), `tests/e2e/gate.ts` with `tests/e2e/sw-proxy-errors.spec.ts` (every test counts the requests that reached the gate), `tests/e2e/no-mid-word-breaks.spec.ts`.

### G24 — the first screen's faces no longer cost 777 KB (21 Dec)
- **Problem:** `/` scored 0.86 for performance in Lighthouse, with LCP at 4.2 s (one local run). It drew 24 faces at 34 px from full-size PNGs: 777 KB of a 1,060 KB page, loaded at high priority against the hero photo.
- **Fix:** small WebP copies of those 24 faces (48 KB together) in `static/avatars/wall/`, made by `tools/gen-wall-faces.mjs` with ImageMagick (no new dependency; `convert` is listed in `knip.json` beside `java` and `openssl`), loaded at low priority. The full-size art and every other screen are unchanged.
- **Measured locally, 3 runs:** performance 0.99, 0.99, 0.99; LCP 1.9 s; TBT 70 to 100 ms; CLS 0; page 336 KB. CI's own Lighthouse step is the deciding check.
GUARD: `tests/unit/wall-faces.test.ts` (24 small copies, under 80 KB together, and the first screen draws only those); `lighthouserc.cjs` holds the score and LCP in CI.

### G25 — /access and same-id voices; words typed before the app starts (21 Dec)
- **Real bug, fixed:** `/access` drew the voice list keyed by voice id, so two voices with one id (or none) crashed the whole page into a "500". Reproduced in Chromium with synthetic voices. CI on 6bf1651 showed WebKit still failing after G23's fix, so G23's cause was real but not WebKit's; this one is the better candidate. Not proven until CI's WebKit jobs run.
- **Real bug, fixed:** the composer is on screen before the app has started. On a slow connection, words typed in that time were wiped and the "Heavy day?" card never showed. They are now kept and checked. This also explains WebKit's `gbv` failure, and probably `rally`.
  - Not checked: other boxes a man can type in before the app starts (direct messages, room replies, search).
- **Test:** `help-csp`'s offline leg now cuts a real connection (G23's gate) instead of `setOffline`, under which WebKit fails every navigation.
- **Still open:** WebKit never delivers the evidence download (`admin-evidence-ui`, `lockdown`); the Crisis team added diagnostics for it on their branch.
GUARD: `tests/e2e/access-settings.spec.ts` (voices that share an id), `tests/e2e/composer-early-words.spec.ts`.

### G26 — second look at the dropped Gemini pages: the sorted list (21 Dec 2026)
- **Limitation first:** this is a plan only. No page is recovered yet, and not every page was re-read in full; each is read again before it is rebuilt.
- **Asked for** by the supervisor session, which says the operator approved it: keep and edit what is useful, discard the rest. No merge is approved.
- **Result** (`review/screens-build/second-look.md`), 165 pages: 68 recover, 31 duplicates, 32 stay out, 18 wait for the Crisis builder, 16 mentor pages wait for a §12.6 proposal.
- The other dropped files are 56 being rebuilt by Crisis and 113 supporting files, which come back only where a recovered page needs them. Total 334.
- **Checked by script:** every dropped page appears exactly once, and every 612 code used exists in the tracker.
GUARD: none possible — a sorting decision, not a defect; each recovered page brings its own spec.

### G27 — expert-refresh no longer reads another spec's tickets as a failure (21 Dec 2026)
- **Limitation first:** a test fix, run here in Chromium only; WebKit and Firefox run in CI. The app did not change.
- **Found in CI, WebKit:** the queue count fell from 64 to 10 (da3cdc2) and from 65 to 11 (4a7b057). `expert-queue-paging` closes its own 55 tickets while `expert-refresh` waits for the count to rise.
- **Fixed:** the spec now requires a fresh `/expert` page from the server after each tap, then finds the new ticket by its id.
- **Mutation-checked:** with `data-sveltekit-reload` removed from the form (the L147 fault), the spec fails; restored, it passes.
- **Still open:** `expert-queue-paging` failed once on 4a7b057 because another spec's ticket arrived during its walk. BM-09 delete failed once in WebKit on da3cdc2, cause not found.
GUARD: `tests/e2e/expert-refresh.spec.ts`.

### G28 — recovered Gemini pages, batch 1: blocked list, unblock, your area, my pros and bookings (21 Dec 2026)
- **Limitation first:** checked in Chromium only; WebKit and Firefox run in CI. The block list has no offline queue. PF-07 leaves out sponsor codes, refer a brother, "How was it?" and ratings (not built); its Ask an expert part is demo and says so.
- **Recovered** (Gemini's layout and wording, our stores): N37 `/settings/blocked`, MS-14 `/settings/blocked/unblock`, ST-25 `/settings/area`, PF-07 `/profile/pros`.
- **Store:** operational only. New read `GET /api/dm/blocks` gives a man the handles HE blocked and never who blocked him. The province stays on the phone.
- **Wording changed to match the code:** Gemini and the 612 list say old conversations stay closed after an unblock. In `dm.ts` they come back for both men, so the page says that. OPEN-OPERATOR: which is wanted.
- **Dropped from the drafts:** the town box (nothing uses a town), demo handles, a second confirm dialog.
- **Links:** the Privacy centre's "Blocked" row did nothing when tapped; it now opens the list. Profile and Settings link to the other two.
- **Checks:** vitest 183 files, 2190 passed (2 skipped, 1 todo); 26 of 26 audits; 415 Chromium e2e (new pages, a11y, early-tap, scan-steps, settings, profile, bookings, DMs).
GUARD: `tests/e2e/recovered-batch-1.spec.ts` (the Blocked row opens the list; a failed unblock never says "unblocked"), `tests/tier1/dm.test.ts` (N37), `tests/unit/recovered-batch-1.test.ts`.

### G29 — a stricter wait in the "not his ticket" expert test (22 Dec 2026)
- **Limitation first:** the cause is NOT proven. WebKit failed `expert-view-claimed.spec.ts:54` once on `1aff96d`; my next push cancelled that run before the error printed. The same test passed in the eight WebKit runs before it and in mobile Safari on the same commit.
- **Suspected:** after the Claim tap the test waited for "page loaded", which the page he is leaving already meets. Slowing the claim by 1.5 s did not reproduce it in Chromium; WebKit is not installed here.
- **Changed:** it now waits until the ticket is in his claimed list. Every status, wording and audit-log check is unchanged. Chromium: 2 of 2 pass on a throwaway database.
GUARD: `tests/e2e/expert-view-claimed.spec.ts` (waits for the claimed ticket itself). If WebKit fails here again, read the printed error first.

### G30 — two tests that measured too early: Calm screen and the Block page's contrast (22 Dec 2026)
- **Limitation first:** proven and fixed in Chromium; mobile Safari is checked in CI only. One WebKit failure on `7a8f8bd` stays unexplained: `messages-batch-08-part2.spec.ts:49` (the second Block confirm never became still, then the page closed). Seen once in the runs read; watch it.
- **Also unexplained, watch it (help path):** on `7a8f8bd` Firefox once failed to open `/?screen=crisis` (`page.goto: <unknown error>` after about a minute, `crisis-ticket.spec.ts:80`). It passed in the seven earlier Firefox runs read. The gameday drill "connections dropped mid-claim" still fails on this branch (help without numbers); its fix is on PR #1.
- **Calm screen (`feel-craft`, mobile Chrome):** the test set the attribute by hand, and the starting app wiped it when it applied the saved settings. Reproduced by slowing the app's code. It now uses the real saved setting and reloads.
- **Block page contrast (N10, mobile Safari, seen in three runs):** the check ran while the button was still fading in. Settled: no violation; at 0.75 opacity: the same violation as CI. It now waits for the button and for running animations to finish.
- **App unchanged:** both were test timing.
- **Checks:** 72 of 72 in Chromium and mobile Chrome (each test three times). Mutation: with both Calm rules removed (`look.css`, `app.css`) the Calm test fails; with only one removed it passes, because the other still stops the motion.
GUARD: `tests/e2e/feel-craft.spec.ts`, `tests/e2e/messages-batch-08-part2.spec.ts`.

### G31 — two test files taken from PR #1 (22 Dec 2026)
- **Limitation first:** CI on `c92c1c9` is still red from three things whose fixes are on PR #1 only: evidence download (`admin-evidence-ui`, `lockdown`, both Safari engines) and the gameday drill "connections dropped mid-claim" (help without numbers).
- **Taken unchanged from `gemini/crisis-build` (GC14):** `crisis-ask-now.spec.ts` (Firefox: it began listening for `/api/me` after the page had opened, so an early answer was missed and the test stalled; my G23 fixed only one of the four places) and `look-modes.spec.ts` (mobile Safari: contrast measured mid-fade).
- **Held in the same CI run:** G29 and G30's tests passed in all five browser projects. The Firefox crisis-page load error and the WebKit Block stall on `7a8f8bd` did not come back; still unexplained.
GUARD: `tests/e2e/crisis-ask-now.spec.ts`, `tests/e2e/look-modes.spec.ts`.

### G32 — the offline cold-open test waits for the screen he asked for (22 Dec 2026)
- **Limitation first:** offline, a man sees Landing for a moment before his screen appears: the cached page is always Landing and the app switches it. That is today's behaviour, not changed here.
- **Failure:** mobile Chrome on `32f1ee6`, once: "learn (opened: A0 Landing)". The test read the screen once, at the first readable moment. Watched in the browser: Landing at `loading`, `interactive` and `complete`, then the right screen (Learn, Home and Crisis alike).
- **Changed:** the test waits up to 5 s for the right screen. A screen that never opens still fails (checked with an address the app does not know).
- **Same CI run:** Firefox 861 passed, 0 failed; both G31 tests passed everywhere. Still red until PR #1 lands: evidence download (Safari engines) and the "connections dropped" drill.
GUARD: `tests/e2e/offline-cold-open.spec.ts`.

### G33 — after an unblock, the old conversation comes back (operator decision, 22 Dec 2026)
- **Decision:** asked whether an old conversation should come back or stay closed after an unblock, the operator chose "Let old chats come back". This closes the open item in G28 and replaces the 612 list's MS-14 line "Old conversations don't reopen".
- **Changed:** nothing in the app; `dm.ts` and the unblock page already did and said this. The tracker note and the page comment now carry the decision.
- **Not done:** `handoff/docs/claude/MCSA_Screens_List_v1.md` keeps its old wording, and `operator/OPERATOR_DECISIONS_2026-10-19.md` has no entry yet.
GUARD: `tests/tier1/dm.test.ts` (after an unblock both men have the thread and its messages again).

### G34 — recovered Gemini pages, batch 2: conversation info, notifications, ready without signal, backup (22 Dec 2026)
- **Limitation first:** all four are "partly" in the tracker. Not built, and said so on the pages: mute, read receipts, deleting a conversation, quiet hours, push, supportive messages, SMS reminders, any backup, and exporting goals. The first-visit "getting ready" banner on Landing is not built. The "I'm worried about him" link leads to a demo page (MJ-14). Run here in Chromium and mobile Chrome only; Firefox and the Safari engines run in CI.
- **Built:** `/messages/[id]/info` (MS-05), `/settings/notifications` (N32), `/welcome/ready` (ON-03), `/settings/backup` (ST-16). Links added from the message screen, Settings and the journal. The Settings "Notifications" row said "Coming soon"; it now opens the page.
- **Left out of Gemini's drafts:** every setting saved only on the phone with a "saved" message, "Syncing your journal", demo handles, preview switches, and links to pages that do not exist.
- **Privacy:** conversation info reads no message and marks nothing read, never names the room (Δ082), and shows only a block HE made. Private Firesides are not in the room list.
- **Finding, not fixed:** the message screen (A20) uses a flag that is true for a block in EITHER direction, so a blocked man with the conversation still open can see "Unblock" and learn he was blocked. It needs its own change to `messages()` in `dm.ts`.
- **Tests changed for the new behaviour:** `journeys.spec.ts` (Notifications is a link now) and `look-kit.test.ts` (the row's words).
GUARD: `tests/e2e/recovered-batch-2.spec.ts`, `tests/unit/recovered-batch-2.test.ts`, `tests/tier1/dm.test.ts` (MS-05), `tests/tier1/room-prefs.test.ts` (N32).

### G35 — a blocked man is no longer told he was blocked (22 Dec 2026)
- **Limitation first:** the conversation still leaves a blocked man's inbox, as before, and he can no longer send. He may guess; the app no longer says it. A conversation also disappears when the other man is deleting his account.
- **Defect (found in G34, older than it):** three giveaways on the message screen (A20): the button read "Unblock"; sending said "This thread is blocked"; and the "Met in" line changed. Trying to open a new conversation also answered `blocked`.
- **Fixed:** `dm.ts` reports a block only to the man who made it. The blocked man's message is refused as `unavailable` ("Not sent. You can't message this person now."), and opening a conversation answers the same as for a handle that does not exist.
- **Also changed:** a message to a man who is deleting his account is now refused with the same `unavailable`, where before it was accepted. The block itself still works both ways.
GUARD: `tests/tier1/dm.test.ts` (G35 lines), `tests/e2e/dm.spec.ts`.

### G36 — recovered Gemini pages, batch 3: edit profile, shared phone, downloads, lock-screen preview, low battery (22 Dec 2026)
- **Limitation first:** all five are "partly". Not built, and said so on the pages: bio, languages and province on a profile; an app PIN that is asked for; quick exit, a neutral icon and leave-no-trace; downloading courses and talks. The low-battery sheet that would appear on any screen is not built and only the tracker says so. Run here in Chromium and mobile Chrome only.
- **Built:** `/profile/edit` (N14), `/settings/shared-phone` (ST-22), `/better-man/downloads` (BM-06), `/messages/lock-preview` (MS-27), `/settings/low-battery` (ST-03), with links from Profile, Settings, Phone mode and Notifications.
- **Changed from G34:** the room switches are one component (`RoomSwitches.svelte`) for Notifications and Edit profile. `GET /api/rooms/prefs` with no room now lists all his rooms, and replaces `/api/notifications/rooms`.
- **Privacy:** private Firesides and rooms never named on a profile (health, faith, sensitive) are not offered on Edit profile. The battery level is read on the phone and not sent.
- **Left out of Gemini's drafts:** "Profile saved" with nothing saved, a made-up 18% battery, demo downloads with invented sizes, and "This phone is set up for sharing", which would not be true.
- **Held back:** `welcome/pin-offer` and `welcome/phone-safety` would promise a PIN lock the app does not enforce yet; `welcome/back` is a banner, not a page.
GUARD: `tests/e2e/recovered-batch-3.spec.ts`, `tests/unit/recovered-batch-3.test.ts`, `tests/tier1/room-prefs.test.ts`.
- **Checks (22 Dec 2026):** vitest 2214 passed; 26 of 26 audits; full Chromium 905 passed, 1 failed (`help-csp.spec.ts:65`, the service worker was not ready within the test's 8 s while three check suites shared the machine; it then passed 4 of 4 repeats). Load is the likely cause, not proven; the test is unchanged.

### G37 — two CI failures from batches 2 and 3: the ON-03 test in WebKit, and the home page's first load (22 Dec 2026)
- **Limitation first:** WebKit cannot run here, so the ON-03 fix is proven only in Chromium until CI runs it. Still failing in CI and not touched: `admin-evidence-ui.spec.ts:21` and `lockdown.spec.ts:56` (WebKit), the gameday "connections dropped mid-claim" step, and a new HIGH finding in the base image's glibc (CVE-2026-146838, no fixed version listed); accepting or waiting on that is an operator decision.
- **ON-03 in WebKit and mobile Safari:** `playwright.config.ts` turns the service worker off there unless a test opts in, and this one had not. The page was right to say "Not saved yet". The test now opts in; its checks are unchanged.
- **First load of "/":** batches 2 and 3 took the JavaScript to 132.76 kB gzipped, over the 132 kB budget. The browser was also downloading the decision notes kept beside every wording in `copy-overrides.v0.json`. `tools/strip-copy-notes.mjs` leaves them out of the browser build only: 129.43 kB. The budget is unchanged and no wording changed.
- **Sound rule:** the shared-phone page (G36) imported the sound module, which only the app host and Settings may use. It now reads the saved switch only. The guard uses `git grep`, so it could not see the page until it was committed.
- **Checks:** vitest 2217 passed on a fresh database; 26 of 26 audits; 64 related Chromium tests, then 76 in Chromium and mobile Chrome after the sound change. The full browser suites were left to CI.
- **Missed because:** `size-limit` runs in CI and not in `scripts/audit/run-all.mjs`, so the local "all audits pass" did not cover it.
GUARD: `tests/e2e/recovered-batch-2.spec.ts`, `tests/unit/client-copy.test.ts` (CI's version, since G39), `tests/unit/sound-gate.test.ts`, `tests/unit/recovered-batch-3.test.ts`, `.size-limit.cjs`.

### F1 — one post, for real: read, reply, react, save, edit, delete (22 Dec 2026)
- **Limitation first:** the edit window (15 minutes) is a stand-in until the operator sets it. A post under an open report or safety item is out of sight at once, but its words are kept until that ends; how long that may last needs the lawyer. A man who turns replies off gets the same "Replies are closed" as a post closed for heavy words, but someone watching the exact minute could still guess. Run here in Chromium only so far; no real device. The word list for safety checks has no line for the plainest suicide words (clinician and Crisis builder).
- **Built:** migration 0060; `one-post.ts`, `post-access.ts`; GET, PATCH and DELETE `/api/posts/[id]`; `/posts/[id]`, `/edit` and `/delete` now use saved data in place of the demo post. The composer has "No replies on this post".
- **Operator rules now enforced on the server:** replies are refused in the sensitive room and on heavy-words posts; counts on this page go to the author alone; block hides replies, faces and rally words both ways; earlier words are for staff moderators only (an expert in `/review` is told to ask one).
- **Defects found and fixed:** a failed post was shown as posted and its words were lost; the "Not posted" notice first drew only inside a dialog; the safety check on a post was lost if its store was down, or if he softened the words while it waited; a moderator could approve words that had been edited since he read them; a saved reply outlived its deleted post; "Edited" had no space before it.
- **Test changed for the operator's rule:** `notification-privacy.test.ts` expected a reply in the sensitive room; it now checks the refusal, then the same privacy line through an opened rally.
- **For the Crisis builder:** `posts.ts` (`presortSafely`, `retryPresort` every 60 s) and `/review` changed here.
GUARD: `tests/tier1/own-post.test.ts`, `tests/e2e/own-post.spec.ts`, `tests/unit/post-client.test.ts`, `tests/tier1/notification-privacy.test.ts`.

### F2 — wins, questions and shoutouts, for real (22 Dec 2026)
- **Limitation first:** crews do not exist yet, so a win cannot go to "my crew" and crew mates cannot thank each other. No page pairs a man with a grootman (design waits for approval), so the tests write that pairing. Five shoutouts a day is a stand-in. The heavy-words offer uses the clinician-unsigned list. One reviewer read it; mutation, coverage, Semgrep and other browsers were not run.
- **Built:** migration 0061; `walls.ts`, `shoutouts.ts`; `/wins`, `/wins/new`, `/pass-it-down`, `/shoutouts`, `/shoutouts/new` on saved data. A win, a question and an answer are posts, so reports, blocks, edit, delete and the safety check apply. The demo wins, questions and shoutouts are gone.
- **Reviewer: 15 findings, all fixed.** The main ones: any member could read who reacted to a win through the room address; a rally could be opened on a win; taking a shoutout back gave the day's limit back; an edit made after a lost answer was reported as posted with the old words; the fourth answer and later could not be marked helpful; the limit message could be used to test handles.
GUARD: `tests/tier1/walls.test.ts`, `tests/e2e/walls.spec.ts`, `tests/unit/client-ref-content.test.ts`.

### F3 — your week, days, milestones and how others see you, for real (22 Dec 2026)
- **Limitation first:** what counts as "showing up" is a stand-in for the operator to confirm: a post, reply, reaction, shoutout, message, lesson or Plan step. Other men still see a stock picture, not the avatar a man picked, and the pages say so. No separate review yet. Mutation, coverage, Semgrep and other browsers were not run.
- **Built:** migration 0062 (one row per man per day, with nothing about what he did); `progress.ts`, `progress-client.ts`; `/majita/week`, `/profile/days`, `/profile/milestones`, `/profile/preview`, `/profile/avatar`, `/milestones/[id]`. Check-ins and Help are never counted or read. Plan steps stay on the phone, which adds them itself.
- **Defects found and fixed:** the app showed a man a different default picture on his own screens than other men saw; the milestone page opened for any milestone, reached or not.
GUARD: `tests/tier1/progress.test.ts`, `tests/unit/progress-client.test.ts`, `tests/e2e/progress.spec.ts`.

### F3, after review — days, milestones and profile (22 Dec 2026)
- **Limitation first:** days a Plan step was done use the phone's own clock and time zone. `tools/seed-screens-demo.mjs:55` seeds posts without `is_demo`.
- **Defects found by the reviewer and fixed:** Plan days on the phone were added into the total the server counted, so one day could count twice (now shown apart); a deleted shoutout still earned "first shoutout"; the member profile could show posts from rooms that must never be named; the migration swallowed its error.
- **Not changed:** "brothers backed" counts events, not men: that is the operator's own wording.
GUARD: `tests/tier1/progress.test.ts`, `tests/unit/progress-client.test.ts`, `tests/unit/wire-screens.test.ts`.

### F4 — reaction counts belong to the author (22 Dec 2026)
- **Limitation first:** the demo posts still show counts. Run in Chromium only.
- **Built:** migration 0063. The server now leaves the numbers and faces out for everyone but the author, on the feed, rallies, the post page, walls and stickers. The author can show them from the post's options.
- **Defects found and fixed:** the feed, rally and walls sent the numbers to every man's phone; the rally card showed the count without his own tap; "My grootman" named a made-up man to a signed-in man; the profile still carried the old streak line.
GUARD: `tests/tier1/own-post.test.ts`, `tests/tier1/walls.test.ts`, `tests/tier1/reactions-membership.test.ts`, `tests/unit/wire-screens.test.ts`, `tests/e2e/own-post.spec.ts`.

### F5 — told why, paused in one room, and a second look (22 Dec 2026)
- **Limitation first:** the timeout lengths (24 hours, 3 days, 7 days) and the list of rules are stand-ins for the moderation lead to confirm. With one moderator on duty a second look waits, and the page says so without promising a time. A post refused by a pause is not saved, so the safety check never reads it; the refusal always offers Help (for the clinician and the Crisis builder to confirm). Held posts (MJ-09) stay demo. Support for a moderator whose call is changed waits for MD-03.
- **Built:** migration 0064 (`staff_notices`, `second_looks`, `notifications.why`); `notices.ts`; `/messages/notices`, `/messages/notices/decision`, `/messages/why`, `/firesides/timeout`, `/appeals/new`, `/appeals/outcome` and "Second looks" on `/moderate`. To remove something a moderator must now pick the rule; its words go to the man, never who decided or the staff note.
- **Operator rules enforced on the server:** the moderator who decided, and the man himself, can never answer the second look; the answer always has a reason; a changed decision puts the post back or lifts the pause.
- **Size:** first load of "/" is 131.95 of 132 kB, so the next unit that touches the home page must make room first.
- **Reviewer: 8 findings on F4 and F5, all fixed.** The main ones: a second moderator who had also removed the post on another report could answer the second look, or have his ruling undone unseen; a rally word that was not saved vanished without a word to the man. Also fixed: an old notice said the post was "back up" when it might not be; a hidden count showed as 0 while a rally loaded; the queue told a moderator he had made decisions he had not; the report's id reached the man; hidden sticker counts had no test.
- **For the operator:** when one ruling removes a post and pauses him, changing the removal leaves the pause until he asks about that too. Recommended: keep it so, since each has its own reason and its own answer.
GUARD: `tests/tier1/notices.test.ts`, `tests/e2e/notices.spec.ts`, `tests/e2e/reports.spec.ts`, `tests/e2e/rally.spec.ts`, `tests/tier1/reactions-membership.test.ts`.

### F6 — a rally opens only with the man's yes: MJ-15, MJ-16 (22 Dec 2026)
Not done yet: a moderator can't offer a rally nobody asked for, close an open one, or start "Quietly check on him" (that last one is on the crisis side); no expiry time is set; three asks a day is a stand-in. Mutation, coverage and Semgrep not run here. OPEN for the operator: a moderator who asked for a rally himself can see on `/moderate` whether the man said yes. Recommended: another moderator decides that one, once there are two.
- Asking for a rally on his own post is his yes. When a brother asks, the man gets one private question per post, never who asked. "Not now" is shown to nobody; the brother's screen does not change (`0065_rally_yes.sql`, `rally.ts`, `/rally/request`, `/rally/confirm`).
- The server refuses to open a rally without his yes. `/moderate` shows whether he answered, answered ones first. Before a rally opens, other men no longer see that anyone asked.
- Review found 8 points; 7 fixed. The two that mattered: a man could be left never asked while the moderator read "He was asked"; and a rally could open on an edit that was still saving when the moderator tapped.
GUARD: `tests/tier1/rally.test.ts` (asked once, no opening without yes, his no unseen, ask taken back, deleted post, edit during an opening), `tests/e2e/rally.spec.ts` (the whole journey at 320 px, with axe).

### G38 — the Downloads test in WebKit (22 Dec 2026)
- **Limitation first:** WebKit cannot run here, so this is proven only in Chromium and mobile Chrome until CI runs it. The cause is a guess: with the service worker off, WebKit's test session found an empty picture store after a reload. If the page itself is wrong on WebKit, the test still fails.
- **CI on `4ce5e5c`:** the ON-03 fix (G37) passes in WebKit and mobile Safari, and the first-load budget passes. `recovered-batch-3.spec.ts` BM-06 failed in both.
- **Changed:** the test opts in to the worker, as on a real phone, and leaves and returns inside the app instead of reloading. What it checks is unchanged.
GUARD: `tests/e2e/recovered-batch-3.spec.ts`.

### F7 — crews are real: N86 to N89, MJ-17 to MJ-19, MJ-21, MJ-33 (22 Dec 2026)
- **Limitation first:** the huddle, awards and merging two crews are still demo pages (F8). Who guides a crew waits for the operator's answer on the grootman design, so a moderator holds each crew for now, and he reads only what is reported, never the chat. Two crews at most, the goals list and the charter wording are stand-ins. When a place opens in a full crew, waiting men are not told; they are told when a new crew opens. A failed join still hints, a little, that a man he blocked is in that crew (20 tries an hour). Mutation, coverage and Semgrep not run here.
- **Built:** migration 0066 (`crews`, `crew_members`, `crew_waits`, `crew_goals`, `crew_goal_ticks`, `crew_nudges`, and a room tier `crew`); `crews.ts`; eight pages under `/crews`; "New crews" and move requests on `/moderate`; crew mates can be sent a shoutout; a win goes to his crew unless he picks the wall.
- **Rules held on the server:** nobody finds or joins a crew before a moderator holds it; matching uses only what he picked; eight men at most, even when ten join at once; men who blocked each other are never put together, and the answer looks like a full crew; the chat never shows in a feed, a room list, a profile or a rally; leaving tells nobody; the goal shows only who is done.
- **Defects found while building and fixed:** a late yes could have put a man in a third crew; a waiting man could have been told of a crew he is blocked from; a man told once was never told again; the crew page had no heading when signed out.
- **Reviewer: 14 findings, all fixed.** The main ones: a man could block another and see which crew vanished from the list, so learning where that man is; a reply stayed in the chat after its message was deleted and could not be removed; the man who starts a crew was recorded as agreeing to a charter he was never shown; a crew whose moderator left was stuck; what he wrote in a request outlived his account; the audit log tied a man to his crew; a win could go to the public wall when the check for his crew failed; private-theme crews accepted any sticker.
- **Added because the wording promised it:** a moderator can take over a crew with no holder, offer another crew to a man who asked to move, and see what men wait for (never who).
- **For the operator:** joining a crew on the private theme ("Steadier habits & anger") asks for no separate health consent, while a private Fireside does. Recommended: ask for the same consent, once the lawyer agrees it is health information.
GUARD: `tests/tier1/crews.test.ts` (all the rules above, on a real database), `tests/e2e/crews.spec.ts` (the whole journey at 320 px, with axe), `tests/e2e/adversarial-api.spec.ts`.

### F8 — the weekly huddle, awards, merging crews, your first crew: N90, MJ-34, MJ-35, MJ-20, ON-15 (22 Dec 2026)
- **Limitation first:** the men take turns to open a huddle; a grootman backup waits for the grootman design. "Weekday evenings" means Wednesday 19:00 and a huddle lasts 60 minutes: both stand-ins. There is no reminder before a huddle, only a calendar file. "Present for 15 minutes" is two signs from his phone, 15 minutes apart, not proof he read along. It counts as a day he showed up; Man Power is not built yet. New messages come when he taps, to save his data. Awards start only after a moderator has approved three names; nobody has yet. They also need four men, so a small crew has none. Mutation, coverage and Semgrep not run here.
- **Built:** migration 0067; `crew-huddles.ts`; `/crews/[id]/huddle`, `/awards`, `/awards/suggest`, `/merge`, `/crews/first`; award names on `/moderate`. The demo crews and their code are gone.
- **Rules held on the server:** only the man whose turn it is can close a huddle or pass his turn; who was there is shown to nobody; awards are opt-in, one each, with no counts and no hint of who suggested what; a private-theme crew needs more than half its men to want them; a merge moves one man at a time, on his own yes, and never offers two crews to each other.
- **Found:** two earlier e2e runs failed at the moderator's sign-in. The cause was this session's own test setup: databases created at the same moment raced on shared server roles, and one was left without the demo moderator. Set-up now runs one at a time and stops when it fails. The app was not at fault.
- **Reviewer (one):** 16 findings and 5 test gaps; all fixed. The main ones: in a crew of three a man could work out who suggested an award (awards now need four men taking part); a nameless opener told a man he was blocked (a man who hid his name now takes turns too, so the two read the same); the announced opener changed when the number of men changed (now stored); a merge sent twice said "nothing changed" after he had moved; a man who came early was never counted; a name taken back stayed on show; a man got no award when nobody suggested. Known and accepted: once awards are on, the men who take part see each other, and the page says so.
GUARD: `tests/tier1/crew-huddles.test.ts`, `tests/e2e/crew-huddles.spec.ts`, `tests/e2e/adversarial-api.spec.ts`.

### F9 — Man Power and Fireside challenges are real: MJ-25 to MJ-32, PF-03, PF-05, BM-24, BM-25 (22 Dec 2026)
- **Limitation first:** a confirmed real-life action (10 points) can't be earned yet, because no man can confirm another's action in the app; every page that names it says so. A finished track in Learn is reported by his phone. Man Power is shown at the moment he earns it only for a huddle and for Learn; what a brother gives him shows on My Man Power. The terms are draft wording (⟦LEGAL-UNSIGNED⟧, company name needed). Mutation, coverage, Semgrep, Firefox and WebKit not run here.
- **Stand-ins for the operator:** any man in a Fireside may send or accept; the man who sent it can't accept it; an invite is open 3 days; the same rival again after 7; five sent a day; a season is a quarter; a man with Man Power off may join and adds nothing; no result without three men with Man Power on for each side. That last one is recommended: with one man each, "won" tells each man whose total is higher, and only he may know his total.
- **Built:** migration 0068; `man-power.ts`, `challenges.ts`; `/profile/man-power`, `/profile/man-power/how`, `/challenges` and its pages. The demo challenge pages and their code are gone. Home now links to Crews and Challenges: neither could be reached from it before.
- **Rules held on the server:** four kinds, each once a South African day; only he reads his total; a score is worked out once, never stored, returned or logged; sensitive, private and crew rooms, walls and rooms that say something private never compete; one running challenge at a time for each Fireside, even with two yeses at once.
- **Found and fixed on the way:** a new man's Learn page showed the demo's progress as his own.
- **Reviewer (one): 15 findings, all fixed.** The main ones: a man who hid a Fireside and then left it was named as playing for it; a Fireside that became sensitive stayed on show; an invite blocked the Fireside that received it; one step of a track earned as a whole lesson; one helpful answer could earn every day; staff were told to check their signal; he wasn't told his name would show.
- **F8, checked since:** the full Chromium suite passed on `35b6c31` (922 tests, three shards, 22 Dec).
- **Checks:** 2,397 unit and database tests passed and 2 failed in the full run: one still expected the old "isn't connected" words, one tripped on a room this unit's own test left behind. Both corrected and re-run with their files (44 passed); the whole set was not run again. 272 related Chromium tests and all 26 audits passed.
GUARD: `tests/tier1/challenges.test.ts`, `tests/tier1/walls.test.ts`, `tests/e2e/challenges.spec.ts` (the whole journey at 320 px, with axe, and Learn starting at nothing), `tests/e2e/adversarial-api.spec.ts`.

### F10 — Start a Fireside, its rules and pins, and the weekly hour are real: N7, MJ-04, N11 (22 Dec 2026)
- **Limitation first:** text only, no sound. The rules can't be read offline yet, and an answer with no signal stays in the box instead of queueing. There is no weekly card on Home. The faces on the room list, and the sample posts on Home, are still the design's and still labelled as demo.
- **Stand-ins for the operator:** the hour can be opened only by the moderator who holds the Fireside, not by an admin, because the page says he is there. It lasts an hour from when he opens it. Once it ran, its day and time can't change until the next day.
- **Built:** migration 0069 (one row for each room and day; who came is not stored); `runWeekly`, `room-door.ts`, `GET /api/rooms/[id]/weekly`; `/firesides/rules` and `/firesides/ritual` read the server. Answers are ordinary posts for that Fireside only, so reports, pauses, blocks and the safety check hold there too. The tiny START ONE button is gone; the card on the room list does its work.
- **Found and fixed on the way:** a signed-in man saw the design's sample men among real ones in every room; a busy room showed its oldest 100 messages and hid every new one; a link to a new room could show Fatherhood under it; a failed load looked like an answer.
- **Reviewer (one): 12 findings, all fixed.** The main ones: moving the day while it was open took the hour away from the men in it; an admin could open it as "the moderator"; words he was writing vanished when the hour ended; a late answer said "Sent." and was nowhere; joining the sensitive room did not bring its rules until a reload.
- **CI on `35b6c31`:** `rally.spec.ts` failed in Firefox because the test reloaded before the save was done; the test now waits for the saved answer. **For the Crisis builder:** `expert-queue-paging.spec.ts` counts the whole queue while another worker may add to it (63 expected, 64 found). The two WebKit lockdown failures, trivy and the gameday step are the known ones.
- **Checks:** 2,405 unit and database tests passed; one failed because it still listed the card's old words, now "Start a Fireside", and passed after. 282 related Chromium tests and all 26 audits passed. Home page first load 131.78 of 132 kB. Not run: the full Chromium suite, mutation, coverage, Semgrep.
GUARD: `tests/tier1/firesides-community.test.ts`, `tests/unit/room-real-men.test.ts`, `tests/e2e/fireside-weekly.spec.ts` (the whole hour at 320 px with axe, a lost answer, an hour that ends while he writes, members-only rooms), `tests/e2e/screens-firesides.spec.ts`, `tests/e2e/rally.spec.ts`.

### F11 — The welcome card and the New majita strip are real: N100 (22 Dec 2026)
- **Limitation first:** N100 is marked partly. A card does not open his profile yet, nothing is queued with no signal (the page says so), and no grootman's line shows (that design waits for the operator). After joining, a new man finds his card under Your places and on the strip; the walk-out page (N99) is still not shown after joining.
- **Stand-ins for the operator:** a man may share in his first 30 days; his card shows for two weeks, counted from the first time he shared it. No numbers are shown to anyone.
- **What works:** he sees his card first and only his tap shows it; his Firesides only if he turns them on, and only those his profile shows; others say "Aweh, welcome" once and he hears of it; he can take it back.
- **Review (one reviewer, ten findings, all fixed):** after day 30 he could not take his Firesides off a live card; a lost answer was shown as "nobody can see this"; the strip stopped at 30 cards; taking it back and sharing again restarted the two weeks; an unsaved change looked saved; one page read could use up the database pool; nothing led a new man to his card; a man who asked for deletion was told his card was visible; three wrong or missing messages; four gaps in the tests.
- **Blocked:** the Majita map and "You're one of N" need a count written on the check-in path. The need is in `docs/plan/needs-crisis.md`. The map row cited a 12 Dec operator answer that has no record; corrected.
- **Checks:** 2,417 unit and database tests, 322 related Chromium tests and all 26 audits passed. Home page first load 131.82 of 132 kB. Not run: the full Chromium suite, mutation, coverage, Semgrep.
GUARD: `tests/tier1/welcome.test.ts`, `tests/e2e/welcome-card.spec.ts`, `tests/unit/doors.test.ts`

### F12 — A brother from his crew can back a Plan: N116, N117, BM-07, BM-08 (22 Dec 2026)
- **Limitation first:** only a crew brother or his grootman can be asked. A moderator, a man from his Net and "myself" are not offered. No Man Power is earned from a co-sign yet. With no signal nothing is sent, and the page says so. A grootman's own view has no "not me this time" (that design waits for the operator).
- **Stand-ins for the operator:** ten requests may wait at once; the words of the yes he gives before sharing.
- **What works:** he picks a brother, sees exactly what that man will see, and says yes. The brother sees the Plan's name, next step and days shown up, and nothing else; the words are encrypted on the server. He co-signs, suggests one line, or passes. The man sees waiting, seen and the answer, may use the line, change co-signer or cancel, which deletes the copy. It ends for the brother when they share no crew or one blocks the other.
- **Review (one reviewer, ten findings, all fixed):** a copy could not be taken back after he deleted the Plan or logged out; a new Plan with an old name showed the old co-sign (each Plan now has its own random number); a brother's request could hide behind a grootman's; a long step could never be sent; no way to report the man; "seen" could be set by scrolling; a suggestion vanished when the brother left the crew; a brother's words were lost when sending failed; no record of the yes after it was taken back (now in the audit log); no limit on ringing one man.
- **Not built:** the one-line suggestion is not checked against the word list (the word list belongs to the Crisis builder).
- **Removed:** three notes on member pages that said a part was "not built yet".
- **Checks (F12 and F13 together):** 2,433 unit and database tests passed and 1 failed in the full run: `cosign.test.ts` timed out connecting while it made five accounts at once beside three other suites; it now makes them one at a time and the file passes on its own. 356 related Chromium tests passed. 26 of 26 audits passed. Home page 131.9 kB of 132. Not run: Firefox and WebKit here, mutation, coverage, Semgrep.
GUARD: `tests/tier1/cosign.test.ts`, `tests/e2e/cosign-brother.spec.ts`

### F13 — Goals and journal in the current look, and unsaved words kept: N119, BM-11, BM-12, BM-14 (22 Dec 2026)
- **Limitation first:** there is still no backup: where one would be stored is an open operator decision. No voice input or read-aloud on the journal page. The quiet help card opens the help card; it does not list the numbers itself. Goals have no reminders.
- **What works:** `/goals` and `/journal` wear the app's look in light and dark, with the help route first. What he was writing in the journal is kept on the phone, encrypted, until he saves or clears it; it is never counted as an entry and never goes in the exported file. Each goal links to its guided journal and co-signers. Deleting a goal takes back the copy he shared.
- **Removed:** the "Not built yet" line on the goals page.
- **Review (one reviewer, F13 and F14 together, fifteen findings, all fixed):** the phone's kept copy of the goals page held shared goal titles in plain text after log-out (since L433; the page now carries nothing about him and asks the server after it opens); deleting a shared goal with no signal lost the page and left the copy out in silence; only one of two copies was taken back; "Course done" showed before it was known; a slow phone could overwrite an older draft; Back undid "Mark as not finished"; two quick taps lost an answer; words typed while saving were wiped; two tabs shared one draft; a full phone could be told "saved"; lost keyboard focus; an old message hid new ones; a deleted goal left its guided journal behind.
- **Known limit:** closing the browser within about a third of a second of the last letter can still lose that letter.
GUARD: `tests/e2e/journal.spec.ts`, `tests/e2e/cosign-brother.spec.ts`, `tests/unit/shares-client.test.ts`

### F14 — Better Man courses remember what he finished: L1, BM-02, BM-03, BM-04, BM-14 (22 Dec 2026)
- **Limitation first:** the courses themselves are still demo copy; a verified expert must write them, so these entries stay `demo`. Answers to "Did that help?" are not counted anywhere: that needs the de-identified store. No Man Power from these courses, no course download, no grootman check-in.
- **What works:** a finished lesson is ticked, he can carry on where he stopped, undo a tick, and ask to see a lesson again in three days (it then sits at the top of Courses; nothing buzzes). All of it is encrypted on the phone, never sent, and goes at log-out. "Course done" shows only when every lesson is ticked. A browser that keeps nothing says so and the lessons still open.
- **Journal export:** he is told first that the file is not locked and stays after the journal is deleted.
- **Fixed on 29 pages:** card headings were picking up the small-label style (spaced capitals). They now read as normal titles.
- **Stand-in for the operator:** three days before a lesson shows again.
- **Review:** with F13, above.
- **Near-miss:** splitting the log-out wipe out of `src/lib/private-store.js` first left out an import, which broke every page that opens the private stores. The type count did not notice; `tests/unit/courses-store.test.ts` and the browser tests did, before the commit.
- **Test fixes:** `tests/e2e/fireside-weekly.spec.ts` pressed the next button before the last save had answered, and failed once in WebKit on CI; it now waits for "Rules saved." and "Pinned.". One test in `tests/tier1/challenges.test.ts` held three scenarios and passed 20 seconds while three other suites ran; it is now two tests with the same assertions.
- **Checks (F13 and F14, after the fixes):** 385 related Chromium tests passed; 26 of 26 audits passed; 2,444 unit and database tests passed (the half holding the timeout above was run again after the split). The full Chromium suite (934 tests) passed before the review fixes, not after. Home page 131.1 kB of 132. Not run: Firefox and WebKit here, mutation, coverage, Semgrep.
GUARD: `tests/e2e/courses.spec.ts`, `tests/unit/courses-store.test.ts`, `tests/e2e/logout-wipes-private.spec.ts`

### F15 — The brother's fund: BM-45, BM-46, AD-17 (22 Dec 2026)
- **Limitation first:** no money moves in the app. The balance is what an admin types in after a sponsor has paid; buying the ticket happens outside. Asking needs signal; nothing is queued offline. A brother who gets a yes he never asked for can tell that somebody named him, and in a small crew he may guess who; the page says so.
- **What works:** a man asks for himself, or privately names a crew brother, his grootman or his mentee, for a ticket or a course. An admin sees who asked, who was named and by whom, and answers "Fund it" with a cost or "Not this time". A yes takes its cost from the balance once. The named brother hears only of a yes and never who named him; the man who named him sees only that staff have looked. Asking is closed while the balance is zero. Notes and answers are encrypted. It works without JavaScript.
- **Store:** migration `0072_brothers_fund.sql`, operational store: requests, and money entries with no man's name beside an amount.
- **Stand-ins for the operator:** three named brothers waiting at most; only admins decide; no criteria are shown because none are decided.
- **For the lawyer:** his data file and "Who has seen your record" say that parts involving another man are left out. A named man is not told that a request about him is waiting or was refused. Is that allowed under POPIA s23?
- **Review (one reviewer, fifteen findings, all fixed):** without JavaScript a nomination was filed as his own request; a yes vanished when the man who named him deleted his account; typed words were wiped by the next step; a sponsor payment could count twice after a lost answer; a server error lost the admin's words; copy and the data file promised too much; a double tap turned "Sent" into an error; a no to a nomination asked for words nobody reads; the admin home count differed from the desk; the limit of three could be passed; the data file stopped at 50 rows; a shared reference could link the two men; old rows stayed after a refusal; line breaks counted double.
- **Checks:** 2,453 unit and database tests passed (one failed first: the "why you see this" line broke its own rule; reworded, and that file passes). 396 related Chromium tests and 26 of 26 audits passed. Home page 131.1 kB of 132. Not run: the full Chromium suite, Firefox and WebKit here, mutation, coverage, Semgrep.
GUARD: `tests/tier1/brothers-fund.test.ts`, `tests/e2e/brothers-fund.spec.ts`

### F16 — Tools that remember, the weekly look-back, solo challenges and My patterns: N93, N94, N95, BM-38, BM-41 (22 Dec 2026)
- **Limitation first:** how he feels after a tool and his note there are still not kept: the Gate 0 storage policy says no such values on the phone, and the operator has not changed it (DSP-07). The offers after a low score or frequent use are not built (their thresholds are open), nor is "Share with my pro" (the regulatory adviser must look first). Tool steps and cards are unsigned by a clinician. No reminders.
- **What works:** after a tool, the tool, the time and "Did that help?" are kept encrypted on his phone, never sent, gone at log-out; nothing at all is kept after the heavy-day card. He can turn on My patterns: plain counts, each with its reason, with Reset. A solo challenge starts when he taps Start, counts a day once, can be left in silence, and ends on its date with a win to post or a Plan. The look-back shows his own week and is done once a week. The old second look-back form on the goals page is gone; Sunday there links to the one look-back.
- **With no signal:** Better Man's home, the look-back, the challenge list and the tool list are kept on every phone at install, so they open with no signal and say nothing about who opened what. One Better Man tool's or challenge's own page is not kept.
- **Policy record:** a row in `docs/gate0/05-device-storage-policy.md` lists what the phone now keeps, marked for the operator to confirm.
- **Stand-ins:** three answers before a tool gets a line, five uses before a time of day does.
- **Review:** one independent reviewer, 19 findings, all fixed before commit. The main ones: a man who left a challenge was later told "You did it."; "Counted for today." could show when nothing was counted; the heavy-day promise did not hold for the two breathing tools; a look-back saved after midnight used up the next week; keyboard focus was lost after most steps.
- **Checks:** 2,461 unit and database tests passed (2 skipped, 1 todo); 405 related Chromium tests passed; 26 of 26 audits; build and page budgets hold (JS 131.22 of 132 kB, CSS 17.46 of 18, help card 5.95 of 50). Not run on this unit: the full Chromium suite, Firefox and WebKit (CI runs them on the push), mutation, coverage and Semgrep.
GUARD: `tests/e2e/better-man.spec.ts`, `tests/unit/batch-13-part1.test.ts`, `tests/unit/sw-kept-pages.test.ts`, `tests/e2e/logout-wipes-private.spec.ts`

### F17 — Private messages only after a yes: A19, A20, A21, MS-01 to MS-04 (22 Dec 2026)
- **Limitation first:** A19 and A20 were marked `works` and should not have been: any two men who had posted in the same room could open a conversation without asking, and a man could write to any expert. Both break operator decisions. They are `partly` now: no edit, delete, mute, delivered or seen marks, and no queue with no signal (F18). A crew guide cannot yet ask after a report (GM-17). The heavy-words offer is unsigned by a clinician, and the word list still misses plain phrases about suicide.
- **What works:** a man may ask "Can we talk?" once one of them has replied or reacted to the other. Nothing opens until the other man says yes. His line becomes the first message on a yes, and is wiped when he takes it back or the days run out. A "Not now" can still become a yes until then. Crew mates and a grootman pair need no request. A man and a pro write only while a session is confirmed (a cancelled one makes it read-only); a pro never starts. A message sent again after a lost answer lands once, and his words stay in the box until the server has them. One notice per conversation, never with a word of it.
- **What the asker sees:** "waiting" until the 14 days run out, then "closed": the same for no answer, "Not now", a block, a block taken back and a man who left, on every page, in every server answer and in his data copy. A test compares all of them word for word. What he can still learn: a message he sends to a man who blocked him in an open conversation is refused, in the same words as to a man who is leaving.
- **Pages:** `/messages`, `/messages/[id]`, `/messages/ask`, `/messages/requests/[id]`; the old inbox screens stay only as the signed-out sample. Migration `0073_talk_requests.sql`, operational store.
- **Stand-ins for the operator:** 14 days open, 30 days before asking the same man again, five requests a day.
- **Faults found on the way, fixed here:**
  - A moderator could choose "Remove" on a reported private message or man, and it was recorded as removed though nothing was. The button is gone and the server refuses it.
  - The data copy said "This is everything" but left out his private messages and the men he blocked. His own messages and his blocks are in it now; it says where other men's messages to him are.
  - `/moderate` put its starting words back over whatever a moderator typed before the page's script was ready, so a slow phone could save the wrong Fireside rules. CI saw it on mobile Safari. F14 had put that failure down to the test; that was wrong. `/recover` has the same fault and belongs to the Crisis builder (`docs/plan/needs-crisis.md`, item 5).
  - F16 was pushed with one failing browser test: the "ready with no signal" page lists four more pages, and the test still expected the old number. The related-tests run for F16 did not include that file.
- **A wrong report, corrected:** the pull request said for a short while that CI passed in every browser on F14. GitHub marks the browser jobs as passed even when tests in them fail; only the `report` job tells the truth. Not explained yet: `goals.spec.ts:63` failed once on Firefox.
- **Review:** one independent reviewer, 25 findings. The main one: the man who asked could tell "Not now", a block and a run-out request apart by when they closed. All fixed, except keeping his unsent words after the app closes, which is F18. No second review of the fixes was done.
- **Checks:** full Chromium suite, 955 passed, none failed or skipped. Unit and database: 2,477 passed, 2 skipped, 1 todo. After those runs the moderator page's Remove button changed; the report, notices, staff-authorisation, Fireside and accessibility browser tests ran again and passed. All 26 audits pass. Home page script 130.6 of 132 kB. Not run: mutation, coverage and Semgrep, Firefox and WebKit (CI only).
GUARD: `tests/tier1/dm.test.ts`, `tests/e2e/dm.spec.ts`, `tests/e2e/fireside-weekly.spec.ts`, `tests/e2e/recovered-batch-2.spec.ts`

### F18 — Change, delete and see what was read: MS-06 to MS-09, MS-25, ST-07 (22 Dec 2026)
- **Limitation first:** nothing here waits for signal yet: with none, each action says it did not go through and keeps his words (F20). The words before an edit are kept for staff moderators, as the operator decided, but no staff page can read private messages, so today only his own data copy shows them. Fifteen minutes to change a message is a stand-in. How long deleted and edited words may be kept is open with the lawyer; here a delete wipes them at once.
- **What works:** each message has an Options button: edit, delete and copy his own; copy or report the other man's. An edit shows "Edited". A delete is for both, any time, also after a block. If the time runs out while he types, his words move to the box to send as a new message.
- **Sent, Delivered, Read:** a word beside the ticks. Read stands on the newest message he read, with nothing on the ones above it, so a gap never tells the other man that one was read in private. It shows only while both men have receipts on, never moves behind a block, and a message read while they were off never turns to Read later. Turning them off asks first.
- **Remove a conversation:** out of his own inbox only. A new message brings it back with only what is new.
- **Pages that keep records on the phone** (goals, journal, courses, tools): if the browser never answers when the store opens, the page asks once more, then says so. Before, it waited for ever. This may be why `goals` and `better-man` tests failed now and then on WebKit and Firefox in CI; that is not proven.
- **Migration:** `0074_message_controls.sql`, operational store.
- **Correction:** the F17 entry first said mutation testing was not set up here. It is (`tools/mutation-run.mjs`); it had not been run.
- **Mutation:** not measured. The run for `dm` and `talk` was started and stopped, because it slowed the other suites until they timed out. It is owed for F17 to F20 together.
- **Review:** one independent reviewer, 22 findings. 21 fixed. One known limit is left: opening the phone's private store now gives up after a time limit, but the first read from it does not.
- **Checks:** full Chromium suite 962 passed and 1 failed. The failure was `tests/e2e/empty-states.spec.ts`: this unit added an always-present status line to the inbox, so the test's "the status" matched two elements. The test now names the line it means and passes; the whole suite was not run again after that one-line test change. Unit and database suites 2,485 passed, 2 skipped and 1 marked to do. Audits 26 of 26. Home page JS 130.67 of 132 kB. Not run: coverage, Semgrep (its rules can't be downloaded here), Firefox and WebKit (CI only).
GUARD: `tests/tier1/dm.test.ts`, `tests/e2e/dm.spec.ts`, `tests/e2e/goals.spec.ts`

### F19 — Mute a man, block a crew mate, messages and privacy: MS-12, MS-13, ST-06 (22 Dec 2026)
- **Limitation first:** the list never says exactly what a mute covers, so this is a stand-in reading for the operator to confirm: no notices about anything he does; his posts, replies, faces and shoutouts out of the feed, the Firesides, the walls, rallies and the new-men strip; he can still write, and a crew's own talk is not changed. An answer to something the man himself asked still arrives. Most notices already in his list stay; an unread message or talk request from the muted man goes. Muting a moderator also hides that moderator's own posts from the lists, though never a staff notice or decision. The mood ring (ST-08) is not built.
- **What works:** Mute sits on a man's profile and in a conversation. He is never told and nothing on his side changes. Block on a profile now goes to the block page, which says what a block does and asks first. After a block, the page names each crew the two share, with Stay or Leave or move.
- **Show my counts on new posts:** off by default. It covers posts only, never replies or crew messages, and the page says it shows who the last few men were.
- **Review:** one independent reviewer, 16 findings, 15 fixed. Left for the operator: whether a moderator's posts should still show to a man who muted him.
- **Worst one, fixed before it shipped:** the crew line would have let a man work out that a crew mate had blocked him first. It now says nothing in that case.
- **Migration:** `0075_mutes.sql`, operational store.
- **Mutation:** not measured; owed for F17 to F20 together.
- **Checks:** full Chromium suite 969 passed, 0 failed (three shards, on a frozen copy); 2,496 unit and database tests passed, 2 skipped, 1 todo; audits 26 of 26; JS 130.98 kB of 132. After that run one test file changed: `tests/e2e/challenges.spec.ts` now waits for a toast to finish fading before it checks contrast (WebKit had caught it half-way in CI); 7 of 7 pass. Firefox and WebKit not run here.
GUARD: `tests/tier1/mutes.test.ts`, `tests/e2e/mutes.spec.ts`, `tests/e2e/crews.spec.ts`, `tests/e2e/member-profile.spec.ts`

### F20 — Messages with no signal: A19, MS-08, MS-09 (22 Dec 2026)
- **Limitation first:** what two men wrote to each other is never kept on the phone, so with no signal a conversation shows only his own waiting words. Opening a conversation page fresh with no signal at all is not served. Nothing goes while the app is closed: it goes the next time he opens his messages with signal, and the page says that. A20 stays partly built (no stickers or voice), and so does MS-05 (no profile link; the worried page it leads to is a demo). The new row in `docs/gate0/05-device-storage-policy.md` is for the operator to confirm.
- **What works:** with no signal he sees his inbox as this phone last saw it, with the time. He can write, delete a message and turn read receipts off; each says it has not gone yet, and he can take it back. When there is signal it goes once, in the order he did it.
- **Whose it is:** the phone's copy is encrypted and wiped at log-out. If another man signs in on the phone, the first man's copy goes as soon as the server names the new man, and the server refuses a waiting message written by someone else. After a real "signed out", nothing is shown.
- **Read marks:** if he turned receipts off and that is not saved yet, no conversation opens until it is, so the other man never sees "Read" by mistake.
- **Review:** two independent reviews. The first had 25 findings, and the way things wait on the phone was written again because of them. The second read the rewrite and had 13 more; all are fixed. The worst of both: another man on the same phone could have seen the first man's inbox; the kept inbox could come back after log-out from another tab; a message waiting in a conversation he removed was still sent; a busy server stopped a message for ever; taking a message back and sending it again could deliver it twice.
- **Not tested:** a removal while a run is half way through several messages (the code stops them first; only the removal with no answer has a test), and screen readers on a real phone.
- **Mutation:** not measured; owed for F17 to F20 together.
- **Checks:** Chromium 975 passed, 1 failed: `interaction-latency.spec.ts` (help from Home) took 288 ms against 200 with three browser groups on one machine. Run without the other two groups it passed 9 of 9, 96 to 168 ms in the 6 runs read, with 0 to 4 ms of our own code; CI has the last word. Unit and database tests: 2,497 passed, 2 skipped, 1 to do. Audits 26 of 26. Page code 131.28 of 132 kB, styles 17.44 of 18, help card 5.95 of 50. Not run here: Firefox, WebKit, mutation, coverage, Semgrep.
GUARD: `tests/e2e/dm.spec.ts`, `tests/tier1/dm.test.ts`, `tests/unit/sound-gate.test.ts`

### F21 — After a booking: HP-26 to HP-31, N29 (22 Dec 2026)
- **Limitation first:** reminders are lines in his own notifications, so he sees them only when he opens MCSA: there is no push yet, and no SMS because the operator said no phone numbers. "Refer a brother" (N110) and naming a professional to one brother wait for the lawyer. There is no call to join (N30), no sponsor code (HP-24) and no waitlist (HP-25). What he shares is words only, with no link to Help or the tool. HP-27, HP-29, HP-30, N29 and PF-07 stay partly built for these reasons.
- **What works:** he moves a booking to a new time in one step and keeps the old one if the new one was just taken. He cancels until it starts. The professional is told both times and must confirm a new time. If he moved it while the professional was looking at the old time, neither yes nor no counts until the professional has seen the new one. After the session he can say how it was, change it or take it back. After his first confirmed booking he gets two short questions, once. He can share how it went with one brother, a crew, a Fireside or the wall, and the page says who will see it and that it shows he got help.
- **What staff see:** `/admin/sessions` lists requests with no answer after 48 hours (the professional and the time, never the man) and totals per professional in closed groups of ten men. A closed group never changes, so two looks at the page don't show what one man said. If all ten said the same, the total does show that.
- **Privacy:** the answers to the two questions are kept with no name, booking or time. Known limit: somebody holding the whole database could still line up the order in which rows were written. His data copy has his sessions. Deleting his account takes his answers, and his name out of the professional's notices; a closed total stays.
- **Stand-ins for the operator:** 48 hours, groups of ten, one day before an answer is counted, the chips and choices, and all the wording. A moved booking closes messages with the professional until it is confirmed again; the page says so first.
- **For the lawyer:** the two questions and "How was it?" ask for no separate health consent. Both are optional.
- **Review:** two independent reviews, 15 and 9 findings, all fixed (the database-order limit above is recorded, not removed). The worst: a page left open could move him to the same weekday a week later; a professional could confirm a time he had never seen; one man's answer could be worked out from two looks at the admin page; the same words could be shared twice after a lost answer.
- **Checks:** unit and database tests 2,518 passed, 2 skipped, 1 to-do, after two failures were fixed: the data copy used a word a safety test bans, and a random id happened to spell "deaf" (that test now ignores random ids). Full Chromium run 986 passed, 1 failed: `cosign-brother.spec.ts`, where the app truthfully said "Sent" because the test's pretend outage missed the request (1 in 8 repeats). With the service worker off in that test, 24 of 24 passed and no check was changed. Audits 26 of 26. Home page 131.49 of 132 kB. Not run here: mutation, coverage, Semgrep, Firefox and WebKit.
GUARD: `tests/tier1/booking-followups.test.ts`, `tests/e2e/bookings-native.spec.ts`, `tests/unit/batch-02-part2.test.ts`, `tests/unit/icon-names.test.ts` (an icon name that doesn't exist drew an empty circle)

### F22 — Joining: ON-27, ON-28, ON-07, N99, and no builder notes on men's screens (22 Dec 2026)
- **Limitation first:** the walk-out has no sound, and it comes only if the avatar saves within five seconds and he taps nothing first. ON-05 has no clip, ON-06's guidance waits for a clinician, ON-30's stops link to the real screens instead of sitting on them, and ON-01 is not offered by itself: those four stay partly built. `/session-expired` and `/recover/cant-get-in` still have nothing leading to them; both need a line on the Crisis builder's pages (`docs/plan/needs-crisis.md`).
- **What works:** these pages existed but nothing led to them. Now the first screen says MCSA is for men 18 and over, with one tap to go on and one for under 18. The short story comes before the notice and opens with no signal. Right after joining he gets his walk-out once, with his own name and avatar, then his welcome card or the tour. A man who opened Help inside the app on the way gets no fanfare. The server still refuses an account without the 18+ tick.
- **His recovery codes are safe from Back.** They show once, and with the story in front, Back would have thrown them away for good. Back now stays on them, and any other way out asks first. Help is never held up.
- **Builder notes gone:** marks such as "NEEDS-SOURCE" and "Δ076" were visible on eight pages a man can open, one of them the page for boys under 18. They moved to the config files. Every public page is now checked for them, signed out, as it first loads; notes that appear only after signing in are not covered.
- **Also fixed:** the name on the first screen was almost invisible against the photo's bright sky.
- **CI on F20:** the no-signal inbox test failed on Firefox and both Safari engines because its pretend outage didn't work there. It now uses a connection the test can really cut; not yet seen passing on those engines.
- **Still to check by hand:** Back on the codes, on a real Android phone. Chrome may skip a page's own history entries when Back is pressed twice; then the browser's "leave this page?" question is the backstop.
- **Review:** two independent reviews, 13 and 7 findings, all fixed except the hand check above and the limits of the notes check. The worst: Back losing the codes, a lost signal showing the help card instead of Home, and the walk-out overriding a quick tap on Help.
- **Checks:** unit and database tests 2,519 passed and 1 failed (the page that lists what the phone keeps did not know the four new pages; fixed, that file and its browser tests re-run and pass), 2 skipped, 1 todo; the full Chromium run 997 passed, 0 failed, before that one-list fix; 26 of 26 audits; home page 131.43 of 132 kB. Not run: mutation, coverage, Semgrep, and Firefox or WebKit here.
GUARD: `tests/e2e/onboarding-batch-04-part1.spec.ts`, `tests/e2e/a11y.spec.ts` (builder notes), `tests/unit/sw-kept-pages.test.ts`, `tests/unit/recovered-batch-2.test.ts`

### F23 — Profile: province, languages, the crew view and crew shares (PF-01, N101, N102; more of N14 and N100) (22 Dec 2026)
- **Limitation first:** Edit profile has no bio. The screen list asks for one; the data rules (Data-Lifecycle, type 2) say a profile holds fixed choices only, never free text. That conflict is the operator's to settle. Nothing on these pages waits for signal: he is told, and what he picked or wrote stays on the page. Striving picks (N98) are not built, and finishing a challenge is not a milestone yet.
- **What works:** a man can show his province and the languages he speaks, from fixed lists. Both are empty until he picks. Another man sees them on his profile, a man he blocked does not, they are in his data copy and go with his account. "How others see me" now switches between any man and a crew mate, and says what a crew mate sees even when his row is hidden. A milestone can go to his crew: the words are filled in and nothing is sent until he taps Send. Joining a first crew is a milestone. A welcome card opens the man's profile, and a shoutout starts from a name in the crew.
- **Honest labels:** a signed-in man's own profile, settings, loaded notifications and a real man's profile no longer say "DEMO DATA", because nothing on them is a sample. Home, search and the room list still do.
- **Also fixed:** right after joining, before any reload, his own profile showed the design's sample man, rooms and numbers. It now shows his own at once, and sample lesson progress is never shown as his.
- **Database:** `db/migrations/0077_profile_details.sql` adds two columns to `operational.profiles`; the rollback is in the file.
- **Review:** one independent review, 9 findings, all fixed. The worst: the form still said "Saved" after he changed a pick, and a profile link could show any words as a man's name.
- **Checks:** full Chromium 1,003 passed, 0 failed; unit and database tests 2,520 passed, 4 failed, 2 skipped, 1 todo. The 4 checked the exact answer another man gets, which now names the two new empty fields; they were updated to expect both and re-run with their files (25 of 25), not the whole set again. 26 of 26 audits; home page 131.67 of 132 kB. Not run: mutation, coverage, Semgrep, and Firefox or WebKit here.
GUARD: `tests/e2e/profile-details.spec.ts`, `tests/tier1/progress.test.ts`

### F24 — A new version, and saved files the phone cleared (N82, N83) (22 Dec 2026)
- **Limitation first:** a phone that clears everything at once, including the small marker, cannot be told; Safari and Firefox are believed to do that (not tested). Unsent things that were lost are not listed one by one, and there is no "refresh failed" message.
- **What works:** when a newer version takes over while a page is open, a small bar offers Refresh. It warns first if he has typed words, even in a screen he has left. If the phone cleared the saved help numbers, they are saved again at once and he is told until he closes the bar. The page behind it says whether the numbers really open with no signal.
- **Never in the way:** the bar hides on help and crisis screens, while joining, and wherever recovery codes show.
- **Smaller home page:** notes we wrote to ourselves in two config files no longer go to the phone (about 1 kB). The server still has them; no value changed.
- **Review:** one independent review, 14 findings; 13 fixed, and the last is the missing messages above. The worst: the bar would have shown on pages that were already new, and Refresh on the "five new codes" page could have made another set.
- **Checks:** full Chromium over F24 and F25 together: 4 failed, the rest passed. Each was read, not re-tried: a warning the bar's own text could overwrite (a real bug, fixed); joining a room too early (an older bug, fixed, see F25); a new test that did not wait for the phone to know the man (fixed); and the 200 ms help-tap limit, measured at 208 with three runs side by side. That last one is this machine: 30 taps each on the pushed version and this one gave the same spread, and the pushed version also went over once (224). The next full run is with F26.
GUARD: `tests/e2e/app-notice.spec.ts`, `tests/unit/client-notes.test.ts`

### F25 — Home, the room list and Search show only what is real (A4, A11, A16) (22 Dec 2026)
- **Limitation first:** Home shows the newest 30 posts and has no way to older ones, no "you're caught up" line, and no list of what waits on him today. Nothing is kept for no signal: he is told, with Try again. For a moment before the server knows him, a signed-in man still sees the labelled sample. The lesson named on Home is sample learning content; the Learn screen says so.
- **What was wrong:** a signed-in man's Home mixed the design's made-up men with real ones, under a "DEMO DATA" label. The room list showed made-up faces, Search showed made-up past searches, and the "Search rooms" box and the emoji buttons did nothing.
- **What works:** signed in, every post, face and past search is real. His own post says "Sending…" until the server has it; if it does not go it leaves Home and his words are back in the box. The same now holds for words said in a room. Home says when it is getting posts, could not get them, has none, or he is signed out. "Search rooms" filters the rooms. Past searches live only until he closes or reloads the app.
- **No false facts about him:** a mood he did not pick, sample lesson progress and another face on his own posts are gone.
- **Open choice:** a room tile shows faces of men whose posts he can already read there, never for Better Man Journey or a private Fireside. Mental Health and Faith do show them.
- **Also fixed (older):** on a slow phone, tapping Join before the server had said who he is told a signed-in man to sign in first; and a join or leave that did not go said nothing. The tap now waits for the answer, and he is told.
- **Smaller home page:** notes to ourselves in three more config files, two of them for the crisis path, stay out of the phone's copy. No value, number or word list changed; a test compares every one.
- **Review:** one independent review, 14 findings; 12 fixed, 2 left as stated above (the moment of sample, and the faces choice). The worst: a man who had just joined, or had no signal, would have waited for posts for ever; and a post that never went could have looked posted.
- **Checks:** the full run above; after the fixes, the 31 browser tests around Home, rooms, posts and notices pass; unit and database tests 2,533 passed, 0 failed, 2 skipped, 1 todo; 26 of 26 audits; home page 131.61 of 132 kB. Not run: mutation, coverage, Semgrep, and Firefox or WebKit here.
GUARD: `tests/e2e/home-real.spec.ts`, `tests/e2e/room-join-early.spec.ts`, `tests/unit/wire-screens.test.ts`, `tests/unit/client-notes.test.ts`

### F26 — The scene behind his avatar, saved to his account (ON-13; more of PF-02) (22 Dec 2026)
- **Limitation first:** other men see his scene, but still a stock picture instead of the avatar he picked; the pages say so. A generated picture and the do-over vote are not built. The mood-colour line stays out: whether others see mood is an open operator question. Nothing is kept for later when there is no signal: he is told, and his pick stays on the page.
- **What works:** he picks one of ten scenes from My avatar. It is saved to his account and shows behind his picture on his own profile, on "How others see me", and to other men who open his profile. A man he blocked sees nothing. It is in his data copy and goes with his account. A visitor's pick stays on his phone, the page says so, and it is offered again after he joins.
- **Database:** `db/migrations/0078_profile_scene.sql` adds one column to `operational.profiles`; the rollback is in the file.
- **Review:** one reviewer read this unit and the F25 fixes: no fault in who may see or change anything; 6 medium and 9 low findings, all fixed. In F26: the save could send a different scene from the one shown; a sign-out was called a signal problem; the page said others see a scene he had not saved yet; one scene matched the page and could not be seen; no arrow keys; the way back was lost through the gallery. In F25: words that failed to send in one Fireside went into whichever room he was in now; a saved room message could vanish or stay without its buttons; a second post shared with no signal left Home without a word.
- **Rooms:** each Fireside now has its own unsent words, so private words never sit in another room's box.
- **Words that did not go are never dropped (second review):** before, a post that failed while he was writing the next one was lost. Now, if his box is empty the words go back in it; if not, the post stays at the top of Home, or in its room, marked "Not posted" with Try again. Trying again never posts it twice. It is kept only while the app is open. The update bar now warns about unsent words in every room, not only the one he is in.
- **Smaller first visit:** the moderator queue, session, room-health, booking, joining-as-a-professional and grootman screens load when they are opened, not for every man. While one is coming, or does not come, he has Back, Help and Try again.
- **The mock-up converter could not run since F25** (changed words it was not told about). It runs again, and a test now runs it every time.
- **Browser tests on GitHub (F23):** Firefox and WebKit failed four tests of ours: two asked for "offline mode" on top of a cut connection, which those browsers take to block even saved pages (see `tests/e2e/offline.ts`); one clicked before a panel had gone; one read the consent switches before they were on the screen. The tests are corrected; what they check is unchanged.
- **Checks:** full Chromium run on F26 to F29 together: 1,032 passed, 2 failed, both on this unit's own code or tests. One was the lost Help tap (F29); the other test assumed a Money & Work post would be on Home. After the two fixes the five specs around them passed (64 tests); the full run was not repeated. Unit and database tests: 2,542 passed, 2 skipped, 1 todo. 26 of 26 audits; one of them (`two-queues`) refused the first version of the Help fix, which used press handlers, so it was rewritten without them. Home page 130.88 of 132 kB. Not run: mutation, coverage, Semgrep, Firefox and WebKit.
GUARD: `tests/e2e/profile-scene.spec.ts`, `tests/tier1/progress.test.ts`, `tests/e2e/room-unsent.spec.ts`, `tests/unit/convert-mockup.test.ts`

### F27 — A button tapped before the page is ready still counts (22 Dec 2026)
- **Limitation first:** only the last button he tapped counts, only if he tapped nothing else after it, and only within 10 seconds. Text boxes and buttons inside a form are not covered. Not tried on a real slow phone.
- **What was wrong:** on a slow phone or line the page shows before its code runs. A tap on a button then did nothing, with no sign. Found when a Firefox test on GitHub lost a tap on Battery saver.
- **What works:** `static/theme-boot.js` remembers that tap, in memory only, and `src/routes/+layout.svelte` does it once the code runs. Help tapped early opens the numbers. Links and forms are left alone: they work, or wait, by themselves. The help card has no code and is not touched.
- **Review:** one independent review, 4 findings. Fixed: a tap made while the code was starting is now the one that counts, and the older one is forgotten (it could have undone a consent switch); a switch that turned out to be on already is left alone; "Download my data", "Delete my data" and leaving a room wait until the server has said who he is, instead of telling a signed-in man to sign in. Left as a stated limit: buttons inside forms.
- **Checks:** with F26.
GUARD: `tests/e2e/early-tap-counts.spec.ts`

### F28 — Older posts on Home (more of A4) (22 Dec 2026)
- **Limitation first:** the list starts again at the newest 30 when Home refreshes, for example after he posts or joins a room. The today card is not built and no post is kept for no signal, so A4 stays partly.
- **What works:** "Show older posts" brings 30 more at a time, down to the last one, and then Home says there are no older posts. No post is skipped or shown twice, even when many were made at the same moment. If a page does not come he is told, keeps what he has, and can try again. The first new post gets the focus, unless he has moved on to something else.
- **What was wrong:** the server had a way to ask for older posts, but it skipped some.
- **Who sees what:** every page uses the same rules as the first one (blocked, muted, private rooms, removed posts). A made-up place in the list is refused.
- **Review:** one independent review, 6 findings; 5 fixed, one is the limit above. The worst: after he posted in a room he had not joined, that room's posts were skipped and Home still said he was up to date.
- **Checks:** with F26.
GUARD: `tests/e2e/home-older.spec.ts`, `tests/tier1/recovery-feed.test.ts`

### F29 — First visit: what is saved, and the home-screen offer (ON-01, ON-03; more of MS-05) (22 Dec 2026)
- **Limitation first:** 30 days before asking again is a stand-in; the list leaves it open. Not tried on a real iPhone or a real Android install. The hold on Help below relies on the browser saying a button is being pressed; not checked on a real iPhone.
- **What works:** a first visit says on the landing that the phone is saving the help numbers and the app, and then what really was saved. If nothing could be saved it says so. From the second visit, Home offers to put MCSA on the home screen, once a visit, where the phone allows it. "Not now" is kept on the phone. It never shows on help or joining screens and never covers Help.
- **Review of F26 to F29 together:** a second independent review, 19 findings, all fixed except these stated ones: a rally word that had in fact been saved can come back twice in the box; without JavaScript a late screen shows only its waiting words and a working Help link; the order of queued taps is simulated, not proven on a phone. The worst one: words shared with trusted men only came back, after a failed send, set to be seen by everyone. They now come back exactly as he set them.
- **Help and a late screen (found by the full run):** some screens now arrive a moment after they are opened. If he was pressing Help on the waiting page just then, the tap could be lost. The screen now waits until he lets go. The 3-tap check also counted the waiting page's own Help; it now counts only from the real screen.
- **Messages:** the details page of a conversation now links to the other man's profile.
- **A test that was wrong:** the challenge test in `tests/e2e/better-man.spec.ts` pressed Back before the next page had opened, because the same words are a heading on both pages. It now waits for the page's own main heading.
- **Checks:** with F26.
GUARD: `tests/e2e/first-visit.spec.ts`, `tests/e2e/late-screen-help.spec.ts`, `tests/e2e/crisis-path.spec.ts`, `tests/e2e/home-real.spec.ts`, `tests/e2e/dm.spec.ts`

### F30 — Block, mute and report with no signal (N10, N37, MS-14, N9; more of MS-05, MS-12) (22 Dec 2026)
- **Limitation first:** what waits goes only while MCSA is open on his phone and he stays signed in there; logging out removes it, and the page says so. If a block keeps failing on the server's side, he still sees that man's posts on Home until it goes. If he is signed out he is asked to sign in; it is not kept. That the phone keeps these is a storage row for the operator to confirm.
- **What works:** he can block, unblock, mute, unmute and report with no signal, from every place that had the button, also the first time he uses this phone. It is kept encrypted on his phone and goes by itself: when he opens any page, when signal or the app comes back, and three more times. His phone hides a blocked man at once. The page says "Blocked" or "Thanks" only when the server did it. If the server refuses one later, he is told once, on whatever page he is.
- **What he wrote to a man he then blocks never goes**, not even after he unblocks him. It is marked in his inbox instead.
- **Another man on the same phone:** each item carries the handle of the man who made it, and the server refuses it for anyone else.
- **Reports:** one open report from one man about one thing. The same one again adds nothing; new words are added to it, or become a second report when there is no room, so nothing he said is dropped.
- **Review:** one independent review, 14 findings. The two worst, both fixed: on a fresh phone a report from Home was not kept; and an item that was gone from the phone was taken as done.
- **Checks:** with F31.
GUARD: `tests/e2e/protect-offline.spec.ts`, `tests/tier1/reports.test.ts`, `tests/e2e/mutes.spec.ts`, `tests/unit/sw-kept-pages.test.ts`

### F31 — The Today card, and Home with no signal (A4) (22 Dec 2026)
- **Limitation first:** it refreshes when he opens Home or comes back to the app, not by itself while he looks at it. With no signal he sees the newest page only, at most 30 posts, and cannot react or reply. The storage row is for the operator to confirm.
- **What works:** the first thing on Home is what waits on him: a session, a huddle, a notice, a request to talk, a rally ask, a co-sign, his welcome card. Each opens the page where he deals with it, and then goes. His own next step is read on his phone and never sent. No professional is named and none of his private words are shown, because the man next to him can see Home.
- **With no signal:** Home shows the posts this phone last saw and says when that was. Nothing can be pressed there that could not be saved. The support room, Mental Health, Faith, private Firesides and crews are never kept. A man he blocks or mutes is taken out at once. All of it goes when he logs out, when the server says he is signed out, or when another man signs in.
- **Review:** one independent review of F30's fixes and F31, 8 findings, all fixed. The worst: a man blocked with no signal could come back on Home for a moment when signal returned.
- **Size:** the two old message screens are now fetched only when opened, so Home stays inside its limit.
- **Checks:** full Chromium run on F30 and F31 together: 1,042 passed, 2 failed. Both were faults in older tests, not in the app: one counted every record on the phone, the other jumped ahead before a tap was saved. After that run the review's findings were fixed; the specs around them were run again (158 passed); the full run was not repeated. Unit and database tests: 2,556 passed, 2 skipped, 1 todo, and one test whose example screen is no longer unfinished was corrected. 26 of 26 audits. Home page 131.45 of 132 kB. Not run: mutation, coverage, Semgrep, Firefox and WebKit
GUARD: `tests/e2e/today-card.spec.ts`, `tests/tier1/today.test.ts`, `tests/e2e/home-real.spec.ts`

### F32 — A post waits for signal, and a draft is never lost (more of A5) (22 Dec 2026)
- **Limitation first:** a post goes out whenever signal comes back, also days later, and then shows as new; whether to ask him first after a day is for the operator. It goes only while MCSA is open on his phone and he stays signed in there. This covers posts from the composer; words in a room, a rally or a reply go back in their box as before. A5 stays partly: no sticker in a post, no voice.
- **What works:** he taps Share and the post is kept encrypted on his phone first, then sent. With no answer, or if he closes the app on "Sending…", Home shows it with "MCSA has not answered yet" and it goes by itself, once, with the room and the audience he chose. What he has not finished is back in the box when he opens the app again.
- **Take it back:** always works, also with no signal. If the post may already have landed, it is taken down as soon as there is an answer. If he is writing another post, he is told to finish that one first, so neither is lost.
- **Another man on the same phone, or signed out:** nothing of his is shown or sent. Every post now says whose it is, and the server refuses it for anyone else.
- **Help:** nothing on the way to Help or on the heavy-words card has changed. The server reads a post when it lands, as always.
- **Review:** two independent reviews. The first had 10 findings; the worst: closing the app on "Sending…" lost the words, taking back a post while writing another lost it, and a post that had landed could be posted twice. The second read the rework: 2 high, 5 medium and 4 low, among them an old draft wiped unseen on a slow line, a double post when the phone can't keep anything, and a retry every minute for ever. All are fixed; the last fixes had tests, not a third review.
- **On the server:** a take-back that arrives before the post itself blocks the late copy: a deleted, empty row holds its reference. The day still counts as a day he showed up. A repeat of a post that landed is answered as posted, also after a pause.
- **Checks:** with F33.
GUARD: `tests/tier1/post-taken-back.test.ts`, `tests/e2e/post-offline.spec.ts`, `tests/e2e/home-older.spec.ts`, `tests/e2e/home-real.spec.ts`, `tests/e2e/own-post.spec.ts`

### F33 — Search can look through all posts (more of A16) (22 Dec 2026)
- **Limitation first:** it finds the newest 20 posts with every word he typed; it does not guess at spelling. Not tested with a very large number of posts. Talks and the help directory are not in Search: nothing in them is verified yet.
- **What works:** what he types is still looked for on his phone only. A button, "Look through all posts", sends the words once, and says so before he presses. The server does not keep or log them.
- **Who sees what:** the same rules as Home, and stricter: no sensitive Fireside, not even his own posts there, no private Fireside, no crew. A man who blocked him, or whom he muted, is never found.
- **Words on the screen:** the line under Search now names what it skips, as the screen list asks.
- **Checks:** Full Chromium 1,052 passed, 2 failed, on the code before the second review; both were older tests that expected the old behaviour, now corrected. After the fixes the specs around them were run again: 176 passed, and `home-older` passed; `post-offline` passed 4 times over (44 of 44). The full run was not repeated. Unit and database tests 2,563 passed, 2 skipped, 1 todo. 26 of 26 audits. Home page 131.58 of 132 kB. Not run: mutation, coverage, Semgrep, Firefox and WebKit here.
GUARD: `tests/tier1/search-posts.test.ts`, `tests/e2e/screens-search.spec.ts`

### F34 — He can come back and keep his account, and Goodbye is real (N36, N104) (22 Dec 2026)
- **Limitation first:** he learns that he can still keep his account only when he opens MCSA again; nobody reminds him, because we hold no phone number or email. His passphrase is not asked before a deletion yet: that belongs to the sign-in builder and is in `docs/plan/needs-crisis.md`.
- **The fault:** the delete screen says "Sign in again before then and you can cancel". The server could cancel, but no screen offered it. A man who changed his mind would have lost his account after 30 days.
- **What works:** when he signs in again, a small bar says his account is set to be deleted. One page shows the day, and one button keeps the account.
- **Goodbye:** he can choose to see what he gave (days, posts, answers, Respect, shoutouts), for him alone. He can answer "Anything we could do better?". The answer is kept without his name and with the month only; an admin reads it and removes it. His counts and the one-time ticket travel in a ten-minute cookie that scripts can't read, never in an address, and it is taken out when the page opens. If few men leave in a month, the month can still point to one of them, so the staff page says not to share the words.
- **Review (one reviewer, 10 findings, all fixed):** the worst was a false line: "Everything is as you left it", when his journal and goals had gone from the phone. The delete screen now warns him first. Also: the goodbye work can no longer delay the deletion; keeping an account can't collide with the hourly deletion; staff are told at sign-in; the privacy centre shows a planned deletion; asking again no longer restarts the 30 days.
- **For the lawyer:** how long an answer is kept. Because nothing ties it to him, it can't be given to him or deleted for him later; the page says so before he writes.
- **Checks:** full Chromium run on F34 before its review fixes 1,061 passed, 1 failed (the tap-to-numbers speed test, while three runs shared the machine; it passed on its own afterwards); then the 206 affected browser tests passed with the fixes and F35 in; unit and database 2,587 passed, 2 skipped, 1 todo; 26 of 26 audits; Home 131.64 kB. The full run was not repeated. Mutation, coverage, Semgrep, Firefox and WebKit were not run here.
GUARD: `tests/e2e/leaving.spec.ts`, `tests/tier1/goodbye.test.ts`

### F35 — His consent receipts, and who has seen his record (N33, N34, ST-19) (22 Dec 2026)
- **Limitation first:** a change made with no signal carries the day it reached us, not the day he pressed. The app's own database login could still change a consent record. Both belong to the consent builder and are in `docs/plan/needs-crisis.md`; the screens claim neither.
- **What works:** from the privacy centre he opens every yes and no he gave, and one receipt with the words kept for it, whether it still counts, and a file to keep. A change still waiting on the phone is said on both pages.
- **On a phone someone else picks up:** the list calls a help request or a private Fireside "A private choice". The receipt itself names it.
- **Who has seen his record** existed, but only a line on the About page led to it. It is now in the privacy centre, in the current look, and in the file he downloads.
- **Review (one reviewer, 11 findings):** six fixed in full. Four belong to the consent builder and are written down, with the screen's words made true meanwhile. The waiting line still can't tell whose change it is on a shared phone, so it doesn't say.
- **Checks:** the same runs as F34, with both units in; `receipts` and `access-log` passed.
GUARD: `tests/e2e/receipts.spec.ts`, `tests/tier1/receipts.test.ts`

### F36 — "Delete everything" pressed, and the reply lost (ST-23) (22 Dec 2026)
- **Limitation first:** if he never opens the app on that phone again, what is on it stays there. And if the code can't be confirmed, he is asked to sign in, and his phone is left as it is.
- **The fault:** with a bad line he read "Could not reach us" although his account was already set to be deleted, he was signed out, and his journal was still on the phone.
- **What works:** the app says it is checking, asks the server with a one-time code made on the phone, and then tells him what is true. The phone is cleared only when the server confirms the deletion. The help numbers are never covered.
- **Data:** migration 0080 keeps the code's hash on his account while the deletion is planned; it goes when he keeps the account or is deleted. The deletion, the code and the end of his sessions are now one change.
- **Review (one reviewer, 12 findings, 4 high):** all fixed; the design changed because of it. The last one, another man signed in on the same phone, is F37.
- **Checks:** full Chromium on F36 to F39 together: 1,089 passed, 2 failed, 2 skipped. One failure was a speed test while other work shared the machine; it passed alone afterwards. The other was `progress` at 00:34 South African time: its test browser ran on UTC, so a Plan step was dated a day before a post. The spec now runs on South African time and passed inside the same hour. Unit and database tests 2,602 passed, 2 skipped, 1 todo. 26 of 26 audits. Home page 131.67 of 132 kB. Not run: mutation, coverage, Semgrep, Firefox and WebKit locally.
GUARD: `tests/e2e/delete-reply-lost.spec.ts`, `tests/tier1/goodbye.test.ts`

### F37 — Another man on the same phone could read his journal (22 Dec 2026)
- **Limitation first:** log-out by either man still clears both men's journals from that phone, as before. A phone where two men already wrote into one store can't be sorted afterwards. Five men can each keep their own; a sixth takes the place of the one away longest, whose words are then gone. After this update the old store goes to the man this phone's messages belong to, or, if it has none, to whoever signs in first. Somebody who holds the unlocked phone while no one new has signed in can still open it.
- **The fault:** a session ends by itself after 12 hours, and nothing on the phone is cleared then. The journal, goals, courses and growth pages were one store per phone, so the next man who signed in read the first man's journal. Found in the review of F36.
- **What works:** each man who signs in has his own sealed stores. The next man starts empty, and the first finds his words again when he is back. What was written before anybody signed in goes to the first man who does. Every way of signing in names him before a store opens, staff included, even if he never opens Home.
- **Review (one independent reviewer, 10 findings):** fixed: a journal page left open by the first man could write into the next man's (it now keeps to its own man's store and starts again); a sixth man could wipe the wrong store; the old store could go to the wrong man after the update; the first man's open Delete page could delete the next man's account (the server now refuses); some sign-ins named nobody; one fault in the messages store switched the protection off; a lost-reply check could clear the next man's words too. Left for the operator: log-out by one man still clears every man's stores.
- **Also found by the full run:** a page still reading the messages at the moment of log-out made an empty messages store again after the wipe (no words came back). It failed 2 of 6 repeats; now only keeping something can make a store, and 20 of 20 pass.
- **Checks:** the same run as F36 above.
GUARD: `tests/e2e/shared-phone.spec.ts`, `tests/e2e/logout-wipes-private.spec.ts`, `tests/e2e/dm.spec.ts`

### F38 — Contact us (ST-27) (22 Dec 2026)
- **Limitation first:** the design says "We answer within two working days". Nobody on staff owns that promise yet, so the page does not make it (for the operator). An admin has to open the desk to see a note: nobody is alerted. The desk shows the 50 oldest and marks nothing as urgent; whether heavy words should be marked there touches the screening rules, so it is the operator's and the clinician's choice. How long notes are kept is open (lawyer): until then they stay until he deletes them or leaves. Five waiting notes at a time is a stand-in.
- **What works:** a man picks a topic, writes, and sends. An admin reads it at `/admin/contact` and answers once; he is told in his notices and reads the answer on the same page. He can delete either. He sees in his own log that staff read it, and it is in his data file. Words are encrypted (migration 0081).
- **No signal:** the page opens, the note waits encrypted on his phone, and it goes once by itself. A block, mute or report always goes before it.
- **Help:** the help route comes first. Heavy words show the help offer while he writes and after he sends.
- **Review (one independent reviewer, 9 findings):** all fixed but the one for the operator above. The worst: a note he took back could still reach the team, and one he deleted could come back.
- **Checks:** the same run as F36 above.
GUARD: `tests/e2e/contact.spec.ts`, `tests/tier1/contact.test.ts`

### F39 — A page that is not there (X-15), and room on the home page (22 Dec 2026)
- **Limitation first:** with no signal, an address that is not there shows the kept app or the help card, not this page.
- **What works:** "We couldn't find that page.", with a way home and to help, light and dark, with scripts off too. A page that knows more says it under that.
- **Home page size:** every new page adds a little to the first load. Three jobs that only run on a press (his data file, a professional's papers, opening a session) now load when pressed. Home is 131.67 kB against the limit of 132, down from 132.1; the limit was not touched.
- **Checks:** the same run as F36 above.
GUARD: `tests/e2e/not-found.spec.ts`, `scripts/audit/bundle-budget.mjs`

### F40 — After a check-in: how many men, and "Want to talk about it?" (MJ-02, MJ-22) (22 Dec 2026)
- **Limitation first:** the grootman choice waits for the operator to approve that design, and today's map link waits for the map. A man who takes back his yes to health data still counts in that day's rounded number. The crew starter line is always the same, so a brother could learn to recognise it: a wording choice for the operator.
- **What works:** after an ordinary face a row opens once with his journal, his crews, a professional, a Fireside or the majita. "Not now" closes it. After the heaviest face, help comes first and the row stays closed. He is told how many men checked in today only if he did: rounded down to 5, nothing under 10, and changing on the quarter-hour only. Nothing is sent for him.
- **Fixed on the way:** "today" was counted from midnight UTC, so until 02:00 South African time yesterday's check-in counted as today's. An app left open overnight no longer shows yesterday's either.
- **Review:** two rounds, 13 findings. 12 fixed; the crew wording is above.
- **Checks:** full Chromium on a frozen copy 1,102 passed, 2 failed, 1 skipped: both failures were older onboarding tests that expected what F29 and F41 changed (`mcsa.kept.v1` may be stored; the avatar button comes with the pictures); corrected and passing, the full run not repeated. Unit and database tests 2,618 passed, 2 skipped, 1 todo. Audits 26 of 26. Home page 130.2 of 132 kB. Not run: mutation, coverage, Semgrep, local Firefox and WebKit. Also: seven tracker rows set from tests that already prove them (X-01, X-34, MS-15 work; N31, N2, N3, X-02 partly).
GUARD: `tests/e2e/after-checkin.spec.ts`, `tests/tier1/checkin-today.test.ts`

### F41 — Where you are signed in (N39), and faults that CI showed (22 Dec 2026)
- **Limitation first:** the list goes by sign-in time only. The kind of phone and its last use need a change to sessions, which the Crisis builder owns. A phone signed out from here can still show its last inbox until it has signal, and the page says so.
- **What works:** from Settings he sees each place he is signed in and signs out everywhere else in one press. A lost answer is never called done.
- **For the Crisis builder, first in line:** on a phone signed out from elsewhere, a check-in or consent change is lost and shown as saved (`docs/plan/needs-crisis.md`). The fault is older; signing out other phones makes it likelier.
- **Fixed from CI:** on iPhone, "Not now" on the home-screen page disappeared once the page was ready. In Firefox the home-screen offer could stay over an open check-in. Four tests were corrected without changing what they ask: one measured two buttons at different moments, two leaned on how Safari keeps things, and one read 48 as 47.99997.
- **Home page size:** the avatar pictures' describing words load when he asks for a match. Home is 130.2 kB of 132, down from 131.95.
- **Checks:** the same run as F40 above.
GUARD: `tests/e2e/devices.spec.ts`, `tests/tier1/my-sessions.test.ts`, `tests/e2e/first-visit.spec.ts`, `tests/unit/avatar-describe.test.ts`

### F42 — Log out says what it does, and finishes (N38) (22 Dec 2026)
- **Limitation first:** with no signal the server's part waits for the next time the app opens. One man logging out still clears every man's private records on a shared phone.
- **What works:** he is told first what goes from this phone and what has not been sent. If a request for a person was made while he was logging out and has not gone, the log-out stops and says so. The phone is cleared even when the server gives no answer, and it says which half is done.
- **Fixed after two reviews (15 findings):** Help stays usable during a slow log-out; a late answer can't sign him back in; a recovery is not ended by an old log-out; a reload never takes words he is typing.
GUARD: `tests/e2e/log-out.spec.ts`, `tests/e2e/logout-wipes-private.spec.ts`

### F43 — Not sent yet (N79) (22 Dec 2026)
- **Limitation first:** it shows this phone only, and nothing until it knows who he is.
- **What works:** from Settings, or the line above the tabs, he sees each thing that waits, sends it now, or takes back what can be taken back. If one of the phone's stores can't be read, it says the list may not be complete.
GUARD: `tests/e2e/waiting.spec.ts`, `tests/unit/sw-kept-pages.test.ts`

### F44 — Phone modes do what they say (N113, ST-01, ST-02, ST-03, X-07, X-08) (22 Dec 2026)
- **Limitation first:** the battery offer works only where the browser shares the level; iPhones and Firefox don't. Offline-ready saves the calm tools and nothing else more than before: not rooms, not courses. No saving of data or battery has been measured on a real phone. The words are unreviewed.
- **What works:** both "Coming" lines are gone because both behaviours exist. Offline-ready saves all eleven tools, so one he never opened opens with no signal. In Battery saver a post written with no signal waits until he next opens MCSA; what keeps him safe never waits. Each switch shows what he gets and trades off before it happens. He can change five parts of a mode, and Reset brings it back. A low battery offers Battery saver once a visit and never switches by itself.
- **Home page size:** this put Home at 133.7 kB, over the limit of 132. The limit was not raised: the "Describe your avatar" panel and three screens men reach from inside the app now load when opened. Home is 131.6 kB.
- **Fixed after review (12 findings):** with browser storage blocked, the whole app would have stopped working; an update could remove the saved tools without saving them again; a sheet that failed to load could not be tried again; the low-battery page did not open with no signal; a bar could lie over the sheet; and several lines claimed more than the app does.
- **Checks:** the same run as F45 below.
GUARD: `tests/e2e/phone-mode.spec.ts`, `tests/unit/phone-mode.test.ts`, `tests/e2e/post-offline.spec.ts`, `tests/unit/recovered-batch-2.test.ts`

### F45 — His passphrase before a download or a deletion, on the men's screens (N35, N36) (23 Dec 2026)
- **Limitation first:** today's server does not ask, so nothing is safer yet. The check itself is the Crisis builder's PR 23, which is not merged. The three refusals were tested by playing them in front of the real server.
- **What works:** when the server asks, he types his passphrase. A wrong one gives the real reason; he stays signed in, and nothing is planned or cleared. What he types is kept nowhere and is gone when he closes the panel or opens Help. There is now one place to download his data: the button in the privacy centre used to fail without a word.
- **Checks:** full Chromium on this code: 1,134 passed, 2 failed (help-csp and interaction-latency; both are time limits and the machine was also building; each passed twice when run alone afterwards). Unit and database tests: 2,635 passed, 1 failed (the list of pages allowed to use sound did not name the new Fine-tune page; corrected, passes). 26 of 26 audits. Home 131.5 kB of 132. Not run: mutation, coverage, Semgrep, Firefox and WebKit on this machine.
GUARD: `tests/e2e/passphrase-step.spec.ts`, `tests/e2e/delete-reply-lost.spec.ts`, `tests/unit/batch-11-part1.test.ts`

### F46 — Your week in check-ins (MJ-24) (23 Dec 2026)
- **Limitation first:** it starts empty; older check-ins are not added. It stays on one phone, so a new phone starts again. The words are not yet read by a clinician. While he is signed in, someone holding his unlocked phone can open it. If he takes his consent back on another phone, this one clears it only at his next tap or when he opens the page.
- **What works:** he turns it on, and the faces he taps in the last 7 days show in one picture, encrypted, on this phone only, with no signal too. The words go by how many days he tapped, never by which face; nothing says missed, up or down. It needs his health consent. Turning it off, taking the consent back, logging out or deleting clears it. Another man on the same phone never sees it.
- **Fixed on the way:** the report panel covered the tab bar and had no button to Help; it has one now, and his words are still there when he comes back.
- **Fixed after review (6 findings, with F45):** his faces stayed on the page after his sign-in had ended; a look at Help lost the result of a report; Download my data opened the help card with no signal; two untrue lines; Join sat under Help on the report panel; a tap landing during a log-out could have become the next man's.
- **Checks:** the same run as F47 below.
GUARD: `tests/e2e/week-checkins.spec.ts`, `tests/e2e/reports.spec.ts`, `tests/unit/sw-kept-pages.test.ts`

### F47 — My awards, in his profile (BM-26) (23 Dec 2026)
- **Limitation first:** awards start only when a moderator has approved the names and four men in a crew take part. A month in which nobody opens the awards has none. Course awards and voting (BM-27, BM-28) are not built.
- **Fixed after review (5 findings):** the empty page promised awards that may not have started; the share's answer may not have been read out; the off switch did not say it removes all his awards from that crew; two Share buttons could sound the same; a late answer could land on another award.
- **What works:** his profile lists every award his crews gave him, month by month, for him alone: no total, no place, and nothing about who suggested it. A name a moderator takes back disappears. Share is his tap and never names the crew. Leaving a crew, or switching awards off there, empties its part of the list.
- **Checks:** covered by the F50 run: 1,751 + 980 unit and database tests, 27 of 27 audits, Chromium
GUARD: `tests/tier1/crew-huddles.test.ts`, `tests/e2e/crew-huddles.spec.ts`

### F48 — His own reminder for a Plan, Stuck?, and sharing a win (N91, N92, BM-09) (23 Dec 2026)
- **Limitation first:** nothing rings. The reminder shows on Home when he opens the app signed in; push is not built. "Ask a grootman" is not on the Stuck? list yet. When he taps "Share this as a win", his Plan's title sits in the browser's page history until that tab closes, as it already does for milestones.
- **What works:** off until he picks days and a time. Kept with the Plan, encrypted, on his phone, and never sent. Home says "A reminder you set" and nothing more, comes on by itself if Home is open, and goes when he answers, pauses or turns it off. Stuck? offers a smaller step, a tool, his crew or a professional. After a day he showed up he can take the Plan's title to Post a win and change it first.
- **Fixed after review (6 findings):** a save the phone refused closed the panel as if it had worked; Home left open past midnight kept yesterday's reminder; a refused step change lost his words; focus was lost after Save and Cancel; the same mistake twice was read out once; a long title was cut without a sign.
- **Checks:** covered by the F50 run: 1,751 + 980 unit and database tests, 27 of 27 audits, Chromium
GUARD: `tests/unit/plan-reminder.test.ts`, `tests/e2e/plan-reminder.spec.ts`

### F49 — Two Firefox tests that hung, and two tests of ours that were wrong (23 Dec 2026)
- **Limitation first:** Firefox cannot run on this machine, so the fix is reasoned from Playwright's code and the CI timings; CI has to confirm it. `dm.spec.ts:46` and `protect-offline.spec.ts:207` failed once each in Firefox on `26b1916`. Their cause is NOT known: the job was cut off before it printed the errors, and both pass 16 of 16 here under load.
- **Hung every time:** `access-log` and `brothers-fund` gave a page without JavaScript the man's whole saved state. Playwright loads on-phone storage with a script, which Firefox appears never to finish there. They now pass his cookies only, which is all such a page can use.
- **Wrong tests:** `waiting.spec.ts` looked for an error that lasted only until the server answered; `look-modes.spec.ts` looked for a wrapper the report panel no longer has.
- **Also:** `docs/plan/size-proposal.md` says what a phone stores and how to halve it. A decision for the operator.
GUARD: `tests/unit/e2e-no-js-state.test.ts`
### G39 — `main` merged into this branch: PRs 1, 3 and 4 (22 Dec 2026)
- **Limitation first:** WebKit, Firefox and the container build cannot run here; CI has to prove them. Nothing was merged into `main`.
- **Which version was kept:** CI's for SvelteKit 3, Vite (8.3.7, so this branch's 8.4.4 goes), the environment seam, `/access` and the offline tests, as agreed. This branch's for the first-load size budget (operator, 20 Dec: "Measure first load") and `sw-proxy-errors.spec.ts`, which meets a real proxy and so runs in every browser; `main`'s copy skips Firefox and WebKit. Its entries in `config/e2e-skips.v0.json` are now unused; they record the operator's answer, so they are left for review.
- **Dropped as duplicates:** this branch's `process-env.ts` and `strip-copy-notes.mjs` (G37); `main` has `private-env.ts` and `client-copy.mjs`.
- **Broken by the automatic merge, fixed:** the G25 voices test was there twice, and Playwright refuses to start on a repeated title, so no browser test ran. An unused `@ts-expect-error` in `hooks.server.ts` put the type count up by one.
- **First load of "/":** the merge took it to 132.98 kB of JavaScript, over the 132 kB budget, mostly the help numbers now on every error page. That stays. `tools/vite/client-notes.mjs` keeps the internal notes of four config files out of the browser build instead (131.69 kB). The budgets are unchanged.
- **Found, not fixed here (needs the operator):** at install the service worker saves every built file, for every page (`shellAssets`): 444 files, about 760 kB compressed, against about 150 kB for the first screen. The design is `main`'s; this branch's extra pages roughly double it. The size budgets do not see it, and one failed file out of 444 fails the install, so the help card would not open offline. The card and its numbers are unaffected with signal.
- **Kept from this branch in a crisis test:** the worker gets 20 s to install in `crisis-path.spec.ts` (as here since G23; `main` has 5 s and skips the test when it runs out), now also in `gc1-help-adversarial.spec.ts`. Over the HTTPS test server the 444 files can take more than 5 s. Both still fail or skip loudly if it never installs.
- **Also removed:** `.lk-status` in `look.css`, which nothing uses (CSS 17.93 of 18 kB). **Migrations:** no number clashes with `main`.
- **Checks:** vitest 2296 passed; 27 of 27 audits; full Chromium 937 passed, 1 failed and 1 skipped, both on the 5 s wait above. After the 20 s wait those files pass 86 of 86 in Chromium and in mobile Chrome (that also covers `sw-proxy-errors`); 76 of 76 related tests in mobile Chrome. The full Chromium suite was not repeated after that last change; CI runs it.
GUARD: `tests/unit/client-notes.test.ts`, `.size-limit.cjs`, `scripts/audit/type-ratchet.mjs`, `tests/e2e/crisis-path.spec.ts`, `tests/e2e/gc1-help-adversarial.spec.ts`, `tests/e2e/access-settings.spec.ts`.

### G40 — both size limits in the gate: first screen and totals (operator, 22 Dec 2026: "Keep both limits")
- **Why:** the G39 merge kept this branch's first-load budget and so dropped `main`'s totals; nothing limited the whole app.
- **Now:** all client JS 520 kB (measured 515.99), all client CSS 96 kB (measured 94.26), raised from `main`'s 250 and 34 kB for 169 pages against 30. First load of "/" stays at 132 and 18 kB. The crisis card limit is untouched.
- **Limitation:** the totals have little room left, so the next batch of pages will need savings or a new operator decision.
- **Seeded:** with the totals set to 500 and 90 kB, size-limit FAILS on both; restored, it passes.
GUARD: `.size-limit.cjs`

### G41 — `main` merged again for PR 18 (22 Dec 2026)
- `main`'s cold-open test (GC20) replaces this branch's G32 wait, which the G39 merge had dropped. Both ledger entries kept. No app code changed.
GUARD: `tests/e2e/offline-cold-open.spec.ts`

### G42 — `main` merged for PR 19, dependency updates (22 Dec 2026)
- `main`'s versions taken whole; the only conflict was the ledger. This section's heading moves from L729 to L731, because `main` used L729 and L730.
- CI on `f10b1a3` (G39): Firefox 923, Chromium 939, mobile Chrome 923, mobile Safari 914 and vitest 2296 passed. WebKit 913 passed, 1 failed: the cold-open test, read too early, which G41 brings the fix for.
GUARD: `tests/e2e/offline-cold-open.spec.ts`, `scripts/audit/ratchet.mjs`

### G43 — no accent strips anywhere in the app (operator, 23 Dec 2026: "no accent strips on anything in the app")
- **Removed:** every coloured bar along one edge of a card, notice, error, tab or choice, across 73 files; most were one copied `.panel.highlight` rule.
- **Instead:** a chosen language, phone mode or webinar has a full outline; the chosen tab has a filled background. Hairlines between rows stay.
- **Limitation:** in dark mode the chosen tab's fill is faint; its brighter label and `aria-current`/`aria-selected` also mark it. A person should check it on a real phone.
- **Size:** all client CSS 94.26 → 92.22 kB, all client JS 516 → 515.55 kB.
GUARD: `tests/unit/no-accent-strips.test.ts`, which fails on a bar drawn as an inset shadow, a thick or dashed one-sided border, or a `::before`/`::after`.

### G46 — demo pages no longer promise a person who is not there (supervisor's review of PR 2, 23 Dec 2026)
- **The fault:** the crew chat said "Heavy words stay pre-sorted for human care". Nothing on that page is sent, so a man in trouble could think someone had seen his words. The help card also vanished when he pressed Send, on the crew chat and six more demo pages.
- **Now:** the crew chat and huddle say nobody gets messages there. After heavy words are sent, the help card stays on all seven: crew chat, huddle, post replies, Pass it down (answers too), wins, shoutouts and new link-ups.
- **Five more false lines reworded:** Pass it down ("A grootman will see this"), Join a crew ("We'll start a crew"), new link-ups, Ask an expert, and the timeout page's appeal note.
- **Removed:** `ResearchMicroSurveySheet`, which no page used and which linked to a page that does not exist. ST-26 goes back to not built.
- **Limitation:** the wording guard knows only these six lines; a new false promise in other words still needs a person to notice it. The word list is unsigned by a clinician.
- (G44 and G45 are batches 4 and 5, on `gemini/screens-batch-4`.)
GUARD: `tests/unit/demo-no-promise.test.ts`, `tests/e2e/demo-heavy-words.spec.ts`

### G47 — `main` and PR 21 (`gemini/ci-gate`) merged in (23 Dec 2026)
- The only conflict was this ledger; every entry from both sides is kept. This section's heading moves from L731 to L739, because `main`'s side now uses L731 to L738.
- **Taken as they are:** PR 21's CI, and the crisis, consent, sign-in and migration files (0048 to 0052). This branch keeps its own size limits (operator, 22 Dec: "Keep both limits").
- **Would have broken silently:** SG3 (PR 23) made the data download ask for his passphrase, and `/settings/download-data` still used the old call, so it could never have downloaded anything. It now asks for the passphrase and sends it as the Privacy centre does.
GUARD: `tests/e2e/settings-batch-11-part1.spec.ts`, `scripts/audit/ratchet.mjs`, `.size-limit.cjs`

### F50 — `gemini/screens-build` merged into this branch (23 Dec 2026)
- **Limitation: two gate checks fail after this merge.** All scripts together are 675 kB against 520, and all styles 114 kB against 96. The limits are not raised: `docs/plan/size-proposal.md` has the choice for the operator. And four accessibility tests fail because the merged help pages and error pages show builder notes to men; the wording is the Crisis builder's (`docs/plan/needs-crisis.md`).
- **First visit:** the help numbers on every error page took it to 135.66 kB. Five phone screens few men open first (expert dashboard, member profile, saved, rally, escalation) are now fetched when opened: 131.46 of 132 kB. The worker still saves them all for no signal.
- **No accent strips (G43):** taken out of our own 19 files too.
- **Receipts were built twice.** Ours stays (it links each receipt, and says when an answer still waits). Their tests now run against it; their page cursor is gone, because ours lists every receipt.
- **Decision log (GH2):** kept. Its test now gives the rule a removal needs on this branch.
- **`strip-copy-notes` gave way to `client-notes.mjs`,** with our two more config files added; the guards of F24 and F25 now name its test.
- **Safari's engine: 15 tests failed on `b0a0ae9`. Causes:** stand-ins put on an object WebKit can make anew (goals, app notice); a worker the WebKit projects block unless asked (phone mode); a second visit that reuses code, so nothing was held back (early tap); a clock run past the storage's time limit (posts with no signal); reads before the page was ready (room switches, shared phone); a colour mid-fade (log out); the evidence export (fixed by the merged GC15). **One was a real fault:** on the recovery page, a handle typed before the page's code ran was wiped (`main` had the same fix). **One is not explained:** the log-out panel in `sync-honest-states`; a failure now says what the page reported. None is proven in WebKit yet: only CI has it.
- **Firefox:** dm line 46 and protect-offline line 207 passed on `b0a0ae9`. Their failure on `26b1916` has no known cause. The run was cut off at 45 minutes, after 993 of 1,121 tests.
- **Fault found by the full run:** six buttons had a spoken name without the words on them (WCAG 2.5.3): Take it back, Missed you, Use it, Leave it out, Keep blocked. Fixed.
- **Checks:** 1,751 + 980 unit and database tests, 27 of 27 audits, 57 + 24 Chromium tests on the merged tree (the full Chromium run on the tree just before had 1,177 passed and 9 failed: four are the help wording above, five were label and wording faults, fixed and run again).
GUARD: `tests/unit/no-accent-strips.test.ts`, `tests/unit/client-notes.test.ts`, `tests/e2e/consent-receipts.spec.ts`, `tests/e2e/log-out.spec.ts`, `.size-limit.cjs`

### F51 — `main` (PRs 24, 26, 27, 28), PR 21 and G46/G47 merged in through `gemini/screens-build` (23 Dec 2026)
- **Limitation: two gate checks still fail.** All scripts together are 677 kB against 520, and all styles 115 against 96; the limits are unchanged. Taking scripts off every page that could do without them gives at most 60 kB (`docs/plan/size-proposal.md`). And five accessibility tests fail on builder notes in the help wording (`/help/numbers`, `/help/someone-else`, `/care`, two error pages), which is the Crisis builder's.
- **Consent, crisis and database roles:** `main`'s version kept. A consent answer now carries its reference and the version of the words he saw; clearing the week's picture on this phone (F46) sits on top.
- **Passphrase before a download or a deletion (SG3) is now real.** The `as` check comes first, then the passphrase, then the deletion. His passphrase is typed on the delete panel itself, so one press means one answer that can be lost; our second step is gone. The panel is fetched when he presses Delete, and he is told if it can't be.
- **From G46: help stays after he sends.** Our pages really send, and the offer vanished with his words. It now stays on the crew chat, huddle, post replies and edits, Pass it down, wins, shoutouts, messages, talk requests and the weekly Fireside. It is kept in memory only: nothing on the phone says he wrote heavy words, and a reload clears it. A false line, "We'll start a crew when enough men pick this", is gone from the join page.
- **Fault found on the way:** on pages with the website look, the link inside that help card had 4.34 to 1 contrast, under the 4.5 floor. Fixed.
- **`main`'s new `/care` test would have hung Firefox** (a no-JavaScript page given the whole storage state). Our guard caught it; it now gets cookies only.
- **Checks:** Chromium in full: 1,197 passed, 5 failed (the help wording above); one part was cut off by a machine restart and run again from the start. Unit and database tests 2,792 passed and 1 failed, a stand-in in main's passphrase test that lacked what our goodbye page needs; completed, with one new test, and passing. 27 of 27 audits. First visit 131.67 of 132 kB.
GUARD: `tests/e2e/demo-heavy-words.spec.ts`, `tests/unit/demo-no-promise.test.ts`, `tests/e2e/passphrase-step.spec.ts`, `tests/e2e/delete-reply-lost.spec.ts`, `tests/unit/e2e-no-js-state.test.ts`

### F52 — The phone saves only Home and the pages that work with no signal (operator, 23 Dec 2026: "Save only those pages")
- **Limitation first:** with no signal, a page outside the list no longer opens from a link inside the app unless the browser still has its own copy. Before, its scripts were there, though most such pages could show nothing without the server. His Plans open with no signal only from another Plans page; that was so before, and is the next small unit. Pages outside the list are now held only by the 300 kB first-load check, which counts scripts, not styles: a limit for those is the CI builder's and the operator's to set.
- **What changed:** the worker saves the scripts and styles of `config/saved-pages.v0.json`, with what those pages load later: 98 pages. Together 463 kB of scripts (limit 520) and 74 kB of styles (limit 96); every page together was 677 and 115. The limits are not raised: they now count what he pays for.
- **Not saved as he opens them.** On a shared phone that would show the next man what was opened, so what is saved is the same on every phone.
- **A page that doesn't load now says so** in plain words, with the help numbers. It used to show "500" and "Internal Error". "Try again" asks the server first: a plain reload with no signal would swap the page for the bare help card, which has no way back.
- **Fixed after review (4 findings):** 26 pages that need no server (the shared-phone and PIN pages, "I'm worried about him", two help pages and others) had been left off the list and would have stopped opening with no signal; every page that never asks the server must now be on the list, or named with the reason it needs signal. The error page blamed his signal for a fault on our side, also after an expert's action. "Try again" led to the dead end above. The dev server's worker failed with no build.
- **Kept safe by tests:** a page that keeps something on the phone must be on the list; one that asks the server before it opens must not be; a missing page or build stops the build; nine saved pages he never opened are opened with the signal really cut.
- **Checks:** Chromium in full on the first build of this change: 1,198 passed and 5 failed, the help wording (F51). After the review fixes the 400 tests around the worker, no signal, error pages and accessibility ran again: all pass but those five. Unit and database tests 2,804 passed, 2 skipped; one new test of ours made its temp folder the wrong way and was corrected. 27 of 27 audits. First visit 131.95 of 132 kB. Firefox and WebKit: CI only.
GUARD: `tests/unit/saved-pages.test.ts`, `tests/e2e/saved-pages.spec.ts`

### F53 — CI on `5293534`: Safari's engine down from 15 failures to 5 of ours, three of them test faults (23 Dec 2026)
- **Limitation first:** Firefox was cancelled by the next push, so the two Firefox fixes of F49 are still unproven. WebKit cannot run on this machine; the fixes below are reasoned from the CI logs and pass in Chromium. Three failures have no proven cause yet.
- **Test faults, fixed:** `phone-mode` N113 used the browser's own offline switch, under which WebKit completes no navigation (GC17); the gate's cut is the real one. `phone-mode` ST-01 and one new `saved-pages` test stopped scripts with a route, which WebKit never shows for a page the worker controls; they now run without the worker. `week-checkins` waited for ever for a worker the WebKit projects block unless asked.
- **Narrowed, not solved:** the log-out panel in `sync-honest-states` (WebKit). The page's own report shows the panel's script did not load, so the browser's plain question was asked in its place and the test tool dismissed it. He can still log out that way. Why the script did not load is not known; a failure now also lists the last files asked for and any refused answer.
- **No cause yet, seen once each:** `help-csp` (Chromium and mobile Chrome: the worker was not ready in 8 seconds; F52 gives it a third less to save, so the next run is the test); contrast on the expert profile in dark Best experience at 412 px (WebKit only) and on the search screen (mobile Safari only). Both contrast tests passed on `b0a0ae9` in the same engines.
- **Checks:** the four specs in Chromium: 24 of 24. Type ratchet and the no-JavaScript guard pass.
GUARD: `tests/e2e/phone-mode.spec.ts`, `tests/e2e/week-checkins.spec.ts`, `tests/e2e/saved-pages.spec.ts`, `tests/e2e/targets.ts`
