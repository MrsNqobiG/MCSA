# Gap report: the build against the benchmark register v1.1
*30 Sep 2026 · the register: `operator/BENCHMARKS_v1.1.md` · the code: branch `build/st5` at 0b0dd83 · docs only, no app code changed*

## Limitations first
- **Every "the build has" cell was checked in code on 30 Sep**, by a search agent and then by me for the findings below. Each cell names a `file:line`, or says `none found` with the search used. A search can miss what it wasn't written to find.
- **"None found" means none in `src`, `scripts`, `tools`, `config`, `db` or `.github`.** It does not mean the idea is absent from a proposal or a document.
- **Benchmark facts come from the register, not from me.** Its NOT CONFIRMED items stay NOT CONFIRMED here. I have not checked any standard's text.
- **Nothing here says the build "meets" a standard.** Meeting ASVS L2, WCAG 2.2 AA, ISO 14971 or IEC 62304 needs an assessment against the full text, and none has been done. What this report shows is which pieces exist.
- **The register names audit units U15–U30 and a "plan v3".** Neither is in the repo. Unit numbers appear here only where the register itself uses them.
- **Owner key:**
  - **code** — the build can do it;
  - **clinician** / **lawyer** — a professional's decision;
  - **operator** — a staffing, cost or policy decision;
  - **human** — a test only a person or a real device can do;
  - **§12.x** — a CLAUDE.md hard stop applies before any build.

## Found while checking: four gaps no record mentions (read these first)

> **Status, 30 Sep (later):**
> - **G1 fixed:** ledger L61, `src/lib/offline-queue.js`.
> - **G2 fixed:** L60; all 53 targets pass the tap-target check.
> - **G4 fixed:** L59.
> - **Also done 30 Sep:**
>   - §7 CSP default (L63).
>   - §6 action pinning, read-only token and runtime dependency audit in CI (L64).
>   - §9 restore drill and runbook (L65).
>
>   SBOM and passkeys still need a new dependency (a §12.3 stop).
> - **G3 held for the operator:** the installed app's name and icon are a shared-phone safety question (audit plan U26: what a partner or anyone else sees on the home screen). They are not a placeholder the build should choose. The manifest still has no icons.

| # | What | Evidence | Why it matters | Owner |
|---|---|---|---|---|
| **G1** | **The encrypted offline queue promised at Gate 0 was never built.** The approved device-storage policy says consent and check-ins go into an AES-GCM queue in IndexedDB and "sync when connectivity returns". In the code, consent and check-in writes are sent once; if that fails they are dropped, and he is not told | Promise: `docs/gate0/05-device-storage-policy.md:11-12,28`. Code: `src/lib/MockupApp.svelte:132-133` (`api(...).catch(() => {})`). No `indexedDB` anywhere in `src`; no `online` listener | Consent is our burden of proof (POPIA s11). Today a switch can show "on" on his phone while the server holds no record. Help is not affected: the numbers never depend on consent or on the network | code (first item below) |
| **G2** | **The accessibility sweep never checks tap-target size (WCAG 2.2 SC 2.5.8).** axe-core 4.13 ships its `target-size` rule turned off. Our sweep runs axe with its defaults, so the rule never runs. The generated screens still have 44 px inputs, send buttons and 48×28 toggles | `node_modules/axe-core` rule `target-size`: `"enabled": false`, tags `wcag22aa`, `wcag258`. `tests/e2e/a11y.spec.ts:21` has no `.withTags`. `src/lib/mockup/Phone.svelte:106,277,292,383-384,442-443` | The honesty report says the sweep runs "axe on every screen". True, but it does not cover the WCAG 2.2 AA target the register sets | code |
| **G3** | **The app cannot be installed as a PWA: the manifest has no icons.** Chrome's install prompt needs at least one icon | `static/manifest.webmanifest:9` `"icons": []` | "Installable PWA" was a Gate 0 constraint. The service worker and the offline card still work in the browser | code (icon art is a design item: placeholder until the operator supplies art) |
| **G4** | **One crisis number is typed into code instead of imported.** The service worker's last-resort text (no cache and no network) contains the Police number as a literal | `src/service-worker.ts:76`. The value matches `docs/extracted/crisis-lines.json:33` | CLAUDE.md §2: "import from there, never retype". The number is right today, but a label or number correction would not reach this line | code |

---

## §1 UI
| Benchmark | What the build has | Gap | Owner | [LOCKED] conflict? |
|---|---|---|---|---|
| Design Tokens 2025.10 (Oklch, themes) | `docs/extracted/tokens.json` → `tools/palette.mjs` → the tokens module; the `token-diff` audit checks component colours against it | Not in the 2025.10 format; no Oklch; no spacing or motion tokens | code, after an operator decision | **Yes, possibly.** The token file is the interim authority until `MCSA_Visual_System_v1.md` arrives (§1a). Changing its format is a §12.5 question |
| Material 3 Expressive (motion, shape) | No animations at all. The only motion rule is the reduced-motion override (`src/app.css:24-31`) | No motion design | operator | **Yes, possibly.** Spring motion isn't forbidden, but blur and depth are. Needs a design decision |
| Apple Liquid Glass | No `backdrop-filter`, `box-shadow` or `blur(` in `src`. `src/app.css:1` states the rule | None: the register also advises against copying it | — | **Yes.** It conflicts with "no shadows, no blur, no gradients". Not built, and should not be |
| `prefers-reduced-motion` | `src/app.css:24-31` turns off every animation and transition | None found | — | — |

Two `repeating-linear-gradient` sticker placeholders sit in the generated `src/lib/mockup/Phone.svelte:1109,1112`. They come from the mock-up. They are recorded here because the visual rule says no gradients; they go when real sticker art arrives (Appendix #7).

## §2 UX and performance
| Benchmark | What the build has | Gap | Owner |
|---|---|---|---|
| Core Web Vitals (LCP, INP, CLS) on a low-end profile | None found (search: `lighthouse`, `web-vitals`, `LCP`, `INP`, `CLS`, `PerformanceObserver`). The closest checks are `scripts/audit/bundle-budget.mjs` (whole shell ≤ 300 KB gz, enforced at lines 42-43) and the server load test `tools/load.mjs` | No field or lab measurement. The 150 KB initial-route budget is written down (`bundle-budget.mjs:3`) but never measured | code (a Lighthouse run with a throttled mobile profile), human (a real cheap phone) |
| Web Platform Baseline (U22) | The build uses the service worker, the Cache API, `fetch` + `AbortController`: all Baseline Widely available per the register §10 | No per-feature readiness record | code |
| ISO 9241-11, SUS (U30) | None: no user testing has happened | Everything | human, operator |

## §3 Accessibility
| Benchmark | What the build has | Gap | Owner |
|---|---|---|---|
| WCAG 2.2 AA | axe with default rules on 53 targets at 320 px (`tests/e2e/targets.ts`: 46 + 3 staff + 4 moderator). 5 known items listed with reasons (`config/a11y-known.v0.json`). Text-spacing and no-time-limit specs. The help route is first in focus order | **G2**: SC 2.5.8 is never checked. No `wcag22aa` tags. 44 px controls remain in generated screens | code |
| 48 dp targets (CLAUDE.md §9) | Hard-coded per component, e.g. `src/lib/HelpLink.svelte:11`, `src/routes/signin/+page.svelte:24,31`, the card's `.line` (`tools/gen-crisis-card.mjs:109`) | No shared token and no audit | code |
| WCAG 3.0 | Not used, correctly: it is a Working Draft | — | — |
| EN 301 549 V4.1.1 | Not assessed | A full assessment | human |
| Cognitive (Making Content Usable) | Plain crisis copy; kasi voice elsewhere | Not assessed | human |
| WAI-ARIA 1.2 / APG | Landmarks, named icon-only buttons, one heading per screen (honesty report §9a) | No screen-reader test | human (TalkBack is a listed human task) |
| WAI "Input" guidance | Keyboard reach to scroll regions; visible labels; help route first | Switch access and voice control not tested | human |
| SASL (commencement NOT CONFIRMED) | Text-first help | No captions or SASL video (there is no video) | operator |

## §4 Functionality, safety and clinical
| Benchmark | What the build has | Gap | Owner |
|---|---|---|---|
| ISO 14971 / STPA hazard log (U16) | No hazard log (no file matches `*hazard*`). Related documents exist: `docs/security/threat-model.md` (STRIDE, maps each threat to a control or a GAP), `docs/converted/ManCaveSA-Master-Risk-Mitigation-Plan.md`, `docs/converted/MCSA-Risk-Mitigation-Action-Plan-v2.md` | A crisis-path hazard analysis | clinician + code (the build can draft; a clinician owns it) |
| IEC 62304 / 82304-1 / DCB0129 | Tier-1 tests written before the code on the crisis spine; hash-chained audit; ledger with a guard per defect (`scripts/audit/ratchet.mjs`) | No lifecycle documentation to these standards; no clinical safety officer | operator, clinician |
| SAHPRA MD08 | No model anywhere; the crisis path is keyword pre-sort plus humans (CLAUDE.md §2) | None while there is no AI | — |
| Safe messaging (Samaritans for platforms; U19) | None found (search: `samaritans`, `chatsafe`, `safe.?messaging`). The crisis copy is plain by rule | No written content policy | clinician, operator |
| Clinical rule sets | ST3 gate: production refuses to start on unsigned or changed rules (`src/lib/clinical-signature.js`, `src/lib/server/env.ts`). All three sets unsigned; the claim lease is a placeholder | Signatures | clinician |

## §5 AI governance
The build has no AI or ML component (CLAUDE.md §2: no model on the crisis path; none elsewhere). NIST AI RMF, ISO 42001, OWASP GenAI Top 10 and the EU AI Act have nothing to apply to yet. If an AI feature is ever proposed (e.g. the §11a scribe), it is a §12.5 question first.

## §6 DevOps
| Benchmark | What the build has | Gap | Owner |
|---|---|---|---|
| DORA metrics | Every CI run writes `SUMMARY.txt` to the `ci-results` branch | Nothing computes the five metrics. There is no deployment yet, so deployment frequency and recovery time are undefined | code |
| SLSA v1.2 / Scorecard | Dependencies pinned exactly in `package.json:23-39`; a lock file; the Docker image runs as a non-root user | Actions pinned by tag, not SHA (`ci.yml:52-53`). Workflow-level `permissions: contents: write` (`ci.yml:10-11`), needed to push `ci-results`, but broader than every job needs. Floating image tags (`postgres:16`, `node:22-bookworm-slim`). No provenance attestation | code |
| SBOM | None found (search: `cyclonedx`, `spdx`) | One per build | code (a new tool is a §12.3 stop) |
| Dependency audit | Run by hand at submission (ledger L19; L41 after adding otplib: 0 runtime advisories then) | Not run in CI; the Dockerfile skips it (`Dockerfile:6` `--no-audit`) | code |
| OpenTelemetry | None. Server logs are structured; the monitor keeps its own metrics | No traces | code (a §12.3 stop) |

## §7 Cybersecurity
| Benchmark | What the build has | Gap | Owner |
|---|---|---|---|
| OWASP ASVS 5.0 L2 | Not assessed. Existing pieces:<br>• CSP `script-src 'self'`, no `unsafe-inline` (`vite.config.ts` sveltekit({ csp }) (moved from svelte.config.js in L909b));<br>• HSTS, nosniff, `frame-ancestors 'none'`, Permissions-Policy (`src/hooks.server.ts:78-91`);<br>• origin check on `/api/*` writes (`hooks.server.ts:115-124`);<br>• argon2id (`src/lib/server/identity.ts:44`);<br>• staff TOTP (`src/lib/server/mfa.ts`);<br>• sessions deleted on MFA enrol, expert verification, recovery and deletion (`mfa.ts:60-61`, `experts.ts:148`, `identity.ts:152-155`, `rights.ts:70`);<br>• 12 h sessions (`auth.ts:12`);<br>• no limiter on the crisis route by design (`api/crisis/tickets/+server.ts:9`) | An L2 checklist pass. Gaps seen so far:<br>• ~~the CSP has no `default-src`~~ closed (`default-src 'self'`, `vite.config.ts:33`);<br>• the rate limiter is in memory and per process (`src/lib/server/http.ts:8-22`), so it doesn't hold across machines;<br>• sign-in mints a new session without ending older ones | code |
| OWASP Top 10:2025, A03 supply chain | See §6 | See §6 | code |
| NIST CSF 2.0 | Detect and Respond pieces exist (monitor detectors, incidents and evidence packs, AD5/AD6) | Govern and Recover are organisational | operator |
| WebAuthn L3 passkeys | None found (search: `webauthn`, `passkey`, `PublicKeyCredential`, `navigator.credentials`) | Passkeys for staff with TOTP as fallback. Members have a pseudonymous passphrase plus a recovery code | code (a new library is a §12.3 stop) |
| NIST SP 800-63-4 | Not assessed | — | operator |

## §8 Data quality
| Benchmark | What the build has | Gap | Owner |
|---|---|---|---|
| ISO 25012 / DAMA dimensions | Directory schema with provenance (`src/lib/directory-schema.js`; `db/migrations/0012_directory.sql:5-34`, including the source hash, the verifier and CHECKs that dialled numbers name a verifier). `scripts/audit/extraction-accuracy.mjs` fails on an undialled published number | **0 published directory records.** `docs/extracted/directory/verify.csv` has 22 rows, all unverified. The error budget and auto-accept threshold are null (`config/directory.v0.json`) | operator (dialling and verdicts) |
| Crisis lines | Import-only from `docs/extracted/crisis-lines.json`; overrides may change labels, never numbers (`scripts/audit/crisis-override.mjs`) | **G4**; the §12.4 re-dial | human |

## §9 Data storage
| Benchmark | What the build has | Gap | Owner |
|---|---|---|---|
| PostgreSQL version | 16 (CI `postgres:16` at `ci.yml:28`; the operator's machine 16.15; Gate 0 `docs/gate0/01-stack-recommendation.md:23`). `docs/DEPLOY.md:18` doesn't pin a version for Fly | Pin a 16.x minor for production; 18 is optional | operator |
| Backups, PITR, restore tests (U18) | None found in `docs/DEPLOY.md`, `docs/runbooks`, `tools` or `scripts`. Only as intentions: `docs/converted/MCSA_Data-Lifecycle.md:219` (quarterly restore drills) | Everything | code (runbook and restore test) + operator (the host's backup settings) |
| NIST SP 800-88 | s24 deletion cascade (`src/lib/server/rights.ts:87-112`), hourly, with an open-crisis hold. It runs as separate statements across store pools, not one transaction | Media sanitisation on hosting exit is organisational. The cascade is not atomic across stores (a crash mid-purge leaves partial state until the next hourly run) | operator; code for the retry proof |
| Retention | `config/retention.v0.json`: clinical, crisis and DM durations null, LEGAL-UNSIGNED | Durations | clinician + lawyer |

## §10 Offline, low-data, low-storage
| Item | What the build has | Gap | Owner |
|---|---|---|---|
| Service worker + Cache API | `src/service-worker.ts`:<br>• shell precached (`:12,37-38`);<br>• `/help` precached, and install fails without it (`:30-35`);<br>• `/help` cache-first with a background refresh (`:60-82`);<br>• navigations network-first with a 6 s timeout, then the cache, then `/help` (`:105-119`).<br>Card 5,732 bytes; ≤ 50 KB and no-script enforced (`scripts/audit/bundle-budget.mjs:16-22`, `tests/e2e/crisis-path.spec.ts:42-45`) | — | — |
| IndexedDB | None found | **G1** | code |
| `storage.persist()` / `estimate()` | None found | Asking for persistence; a storage screen | code |
| OPFS, Compression Streams, Navigation Preload | None found | Nothing needs them yet (no media, no lessons offline) | — |
| Push API | None found; no `push` handler in the service worker | Operator decision on notifications (Huawei behaviour NOT CONFIRMED) | operator |
| Data saver switch | None found (search: `prefers-reduced-data`, `Save-Data`, `navigator.connection`, `data.?saver`) | The switch | code, after a design approval (a new screen) |
| **Safety rule: an offline help request is never shown as sent** | **Holds today.** "I'm not safe right now" shows the numbers at once (`src/lib/mockup-runtime/wire.js:451-454`). The Tier-1 ticket goes out in the background with a 12 s timeout, and failure is silent (`src/lib/MockupApp.svelte:59-70,144`). No screen ever says a request was sent. Search for "alerted", "notified", "on its way", "request sent" and similar found no such wording on the help path | The register asks for an explicit "Not sent: no connection" line. Today there is silence: nothing false, but nothing true either. Adding it is crisis copy, so it needs approval | code, after copy approval |
| Safari 7-day eviction; phone-number fallback that needs no app | The card is a plain static page (`static/help-card.html`) that works without JS | No "save these numbers as a contact" option (a vCard) | code, after approval |

## §11 Staff roles
| Item | What the build has | Gap | Owner |
|---|---|---|---|
| Roles | `member`, `expert`, `moderator`, `admin` (`db/migrations/0003_operational_core.sql:9`; staff subset at `src/lib/server/authz.ts:13`). No moderator type field | Grootman role and lifecycle; CHW, social-worker and volunteer types | operator + code (new screens need approval; A22/A25 is §12.6) |
| Mentorship (grootman) | Mock-up UI only (`src/lib/mockup/Phone.svelte:570-589`). `docs/proposals/bigbro-mentorship.md` says "Nothing here is built" | The whole lifecycle | §12.6 stop |
| Least privilege and justification | A "why" is required and logged on clinical decrypt (`src/routes/expert/+page.server.ts:84-92`) and on `/review`, `/moderate` and `/verify` (`?why=`). Hash-chained audit. Monitor `justification_clustering` (`src/lib/server/monitor-core.js:154`) | Preset reasons are proposed (`docs/proposals/justification-presets.md`) | operator |
| Moderator well-being, exposure, reveal-on-demand | Two separate queues, enforced by `scripts/audit/two-queues.mjs`. None found for exposure counting or practice mode | ST7 (exposure limit, content hidden until tapped) and ST6 (practice) are in `docs/proposals/staff-trust-screens.md`, waiting for approval | operator |
| Clinical on-call | First-to-claim, timeout fallback, and ST5 claim leases on `build/st5` (ledger L53) | A roster, handover and a per-shift ticket cap. The SRE-based "about 8 people for 24/7" is the register's inference | operator (staffing and cost) |
| Telehealth (WebRTC, the APA/ATA location check) | None found (no `RTCPeerConnection` or `getUserMedia`). Permissions-Policy denies camera and microphone (`src/hooks.server.ts:83`) | Everything, if consults become a feature. The location-and-emergency-plan step would come first | operator; lawyer (HPCSA) |
| AI scribes | None | — | **§12.5**: reopens the no-model decision |
| ATAG 2.0 authoring | No authoring tools exist | — | — |

---

## Could build next (proposals only, ranked by risk to a man; nothing is built without approval)
1. **G1: the offline queue for consent and check-ins**, as the Gate 0 policy approved it: encrypted IndexedDB, a non-extractable key, flushed when the app next opens online (no Background Sync), and a visible "saved on this phone, not sent yet" state. Test first. It's already-approved design, so no new screen. The copy needs a look.
2. **G4: import the Police number** in the service worker from `crisis-lines.json` at build time, plus an audit line that fails on any number literal in `src/service-worker.ts`.
3. **G2: turn on axe `target-size` and the `wcag22aa` tags.** Then fix or list each hit (44 px inputs, 48×28 toggles in generated screens).
4. **G3: manifest icons.** ~~Placeholder brown-on-white icons generated from the tokens~~ Held (30 Sep): the icon and installed name are a U26 shared-phone safety decision for the operator — for example, whether a discreet name and icon should be the default.
5. **"Not sent: no connection"** on the help screen when the Tier-1 ticket can't reach the server. Crisis copy, so it needs approval first.
6. **`navigator.storage.persist()`** on first sign-in; a storage and data-saver screen (a new screen: propose first).
7. **Supply chain:**
   - pin Actions by SHA;
   - per-job permissions;
   - `npm audit --omit=dev` in CI;
   - an SBOM (a new tool: §12.3).
8. **Backup and restore runbook** plus one restore test against the local Postgres.
9. **Passkeys for staff** with TOTP kept (a new library: §12.3).

Owner-only items, not code: clinician signatures and the hazard log; lawyer (SC0, retention, HPCSA); staffing (on-call cover); directory dialling; icon art; the §12.4 re-dial.
