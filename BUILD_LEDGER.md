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

**SPEC:** `operator/OPERATOR_GBV_v1.md` loop G0; operator said go 21 Sep. No code.
**DONE:** `docs/gbv/G0-reconcile.md`. Mock-up re-decoded in full (template + all 5 non-image resources): 0 GBV matches — finding 1 confirmed. `/docs` table of every GBV / abuse / duty-to-warn line with what it governs. MDR line 355 cites a GBV number "VERIFIED, UX §6" — that spec is absent; conflict with CLAUDE.md §2 left for Q1.
**NEW FINDING:** two crisis-card numbers (SADAG Mental Health Line, LifeLine) appear in NO project document, and the docs name a different number for the same SADAG service. No number is asserted right or wrong — the §12.4 human re-dial is now a necessity, not a formality.
**NOT SEARCHED:** the seven image-only PDFs.
**STOP:** G1 waits for the operator's answers to Q1–Q5 (as the addendum requires).
