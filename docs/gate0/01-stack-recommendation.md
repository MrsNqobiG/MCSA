# Gate 0.1 — Stack recommendation [CC-DECIDES → APPROVAL]

Per CLAUDE.md §3.1, the constraints are written before any stack is named.

## The constraints the stack must satisfy

- **C1 — PWA + offline crisis card.** Installable PWA with a service worker. The crisis card is a separate, absolute budget: ≤50 KB, works with JavaScript disabled, cache-first [CLAUDE.md §2, ⟦NEEDS-SOURCE: awaiting Build Plan 1.1–1.2⟧].
- **C2 — 3-year-old Android on prepaid data.** Target device class: 2023 entry/mid Android (≈2 GB RAM, Helio G85-class CPU) in Chrome. **App JS budget: ≤ 150 KB gzipped for the initial route, ≤ 300 KB for the whole app shell** — justified: at this CPU class, parse/execute of 150 KB gz (~500 KB raw) costs roughly 1–2 s, which is the ceiling for a "data-light" feel; and 300 KB total is under R1 of prepaid data at typical SA per-MB rates. The mock-up's own 5.17 MB bundle is the anti-benchmark.
- **C3 — store separation enforceable in SQL.** Four stores + channel state (CLAUDE.md §2) with database-level role separation: a credential for one store must be *unable* to read another; audit log append-only at the grant level.
- **C4 — South African hosting region** (data residency for special personal information; s72 cross-border is a lawyer item, so default SA).
- **C5 — one language front and back** if it saves time.
- **C6 — boring, documented, hireable.**
- **C7 — crypto without inventing crypto:** field-level AES-256-GCM, argon2 password hashing, hash-chained audit log — all from established libraries/built-ins.
- **C8 — testable per §7:** Playwright E2E incl. offline/JS-disabled crisis-path tests; store-isolation tests against a real database.

## Recommendation

| Layer | Choice | Why | Strongest argument against | Fallback |
|---|---|---|---|---|
| Language | **TypeScript everywhere** | C5; schema types shared front/back; hireable (C6) | none material | — |
| Frontend + app server | **SvelteKit (Svelte 5), adapter-node** | Smallest mainstream runtime (~35 KB gz baseline → C2 headroom); SSR by default = data-light first paint; file-based routes map 1:1 to the 37 screen keys; built-in service-worker hook (C1); server routes give us the API in the same deploy (C5, one-day deadline) | React is the more hireable default in SA (C6); Svelte 5 runes are newer than "boring" | Vite + React 18 + Fastify, route-split to stay inside C2 |
| Crisis card | **Hand-written static HTML + CSS, zero JS, served from its own route and precached** | Only way to guarantee ≤50 KB and JS-disabled operation; numbers injected at build time from `docs/extracted/crisis-lines.json` | none — any framework involvement violates C1 | — |
| Database | **PostgreSQL 16** | The only boring choice that satisfies C3 outright: one schema per store (`operational`, `clinical`, `analytics`, `audit`, `channel`), one role per schema, `REVOKE` everything cross-schema, audit table with `REVOKE UPDATE, DELETE` + trigger-maintained hash chain | separate physical databases would isolate harder | same design across 4 separate databases on one instance if schema-level isolation is judged insufficient at review |
| DB access | **`pg` with one connection pool per store-role** | The per-store credentials ARE the enforcement; no ORM hiding the grants | raw SQL is more code | add `kysely` (typed query builder, no magic) if velocity suffers |
| Migrations | **plain SQL files + `node-pg-migrate`** | migrations must express `CREATE ROLE`/`GRANT` — ORMs fight this | — | hand-rolled runner |
| Auth/crypto | **argon2id (`argon2`), Node built-in `crypto` for AES-256-GCM field encryption, httpOnly session cookies backed by a server-side session table** | C7; never write own crypto | — | — |
| Validation | **zod at every boundary** | C8/§4 schema validation; shared types | — | JSON Schema + ajv |
| Testing | **Vitest + Playwright + @axe-core/playwright** | §7 tiers incl. offline & JS-off emulation, axe per screen | — | — |
| Hosting (deploy itself is stop-gated §12.2) | **Fly.io, `jnb` (Johannesburg) region + Fly Postgres** (L928, 8 Dec 2026: a Render Frankfurt alternative is prepared as a proposal in `render.yaml`, relayed as the operator's choice; not in force until the operator's written §12.5 decision is recorded, since it leaves South Africa) | C4 with the least ceremony for a prototype; single Dockerfile | Fly's managed Postgres is not a full RDS-class service | AWS `af-south-1` (Cape Town): ECS/Lightsail + RDS |
| WhatsApp channel (last, cuttable) | not chosen now | — | — | decision deferred to M7+; non-linkage rule stands regardless |

**Approved dependency list (additions beyond this need §12.3):** `svelte`, `@sveltejs/kit`, `@sveltejs/adapter-node`, `vite`, `typescript`, `pg`, `node-pg-migrate`, `argon2`, `zod`, `vitest`, `playwright`, `@axe-core/playwright`. All pinned exact-version; one `npm audit` pass before submission.

## How the mock-up's screen definitions are extracted

Already built and proven (predates this recommendation): `tools/extract-mockup.mjs` parses the bundle's template line and emits `docs/extracted/` — 40 per-screen HTML files plus tokens/crisis-lines/lexicon/lang/seed-data/screen-index JSON. Deterministic (two runs byte-identical), hard-fails on drift. Components are built against those files; the generated tokens module reads `docs/extracted/tokens.json` and the `token-diff` audit enforces component-colours ⊆ tokens ⊆ that file.
