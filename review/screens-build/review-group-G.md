# Report G — moderator /mod, admin /admin/*, research /research (Gemini batches 17–19)

## Verdict in one line
58 of 61 files DROPPED. 3 KEPT with fixes: `src/lib/research-workspace.js` (trimmed), `config/research-workspace.v0.json` (trimmed), `src/lib/components/ResearchMicroSurveySheet.svelte` (copy fixed). Kept only because other groups' files import them (F: `/sponsor/*`, H: `/public/impact`, D: `/settings/research/prompt`). Added 1 new test: `tests/unit/research-disclosure.test.ts`. **Group G adds 0 screens to the 612 count.**

## Why the whole staff workspace was dropped, not fixed
I read every file. The same faults run through all of them, and fixing them would mean rewriting every page from nothing:
- **No server-side authorisation anywhere.** Every page is client-only, with no `+page.server.ts`. The "who you are" is a hard-coded config persona (`currentMod` = staff_moderator, `currentAdmin`, `currentCustodian`), and role checks happen in the browser (for example, the appeal self-conflict check and the DM-history "staff_moderator only" check). That is UI hiding used as access control (CLAUDE.md §2). The roles it relies on (`staff_moderator`, `room_moderator`, `verifier`, `researcher`, `research_custodian`, `clinical_lead`) don't exist in `src/lib/server/authz.ts` (`StaffRole = expert|moderator|admin`). They come from the rejected six-store design (§12.5 STOP item).
- **Six-store design written into the copy.** "Six-store isolation" appears in banners, titles and lib headers: admin-workspace config and lib, `/admin/audit` h1 "Six-store audit console", `/research` header, research config.
- **Fake success on every action page (rule 4).** Toasts claim things that never happened: "Appeal reversed. Plain reason sent to @member (MS-21) and logged in audit chain", "Diverted to clinical care + HP-14", "Sponsor code created (audit-logged)", "De-identified aggregate JSON downloaded (two-person sign-off audit-logged)", "Feature flags updated (audit-logged)", "Quarterly finding published", "Restriction lifted (audit-logged)". There is no write, server or audit behind any of them.
- **Two-queue breach (M6).** The `/mod/held` queue (enforcement) lists a harm-at-home distress disclosure (`held-2`, "scared I might cross a line tonight"). A moderator then "diverts it to clinical care". `validateModerationDecision` also has the moderator flag `isDistressOrSelfHarm`. Enforcement must never touch a distress disclosure (`scripts/audit/two-queues.mjs` intent).
- **It duplicates real staff surfaces with fake ones.** `/mod` and `/mod/*` shadow the real `/moderate` (enforcement queue, server-authorised, audited). `/admin/verifiers` shadows the real `/verify`. `/admin/audit` shadows the real `/admin/chain`.
- **Gemini's codes don't match the 612 tracker.** For example, Gemini MD-01 is "Moderator home" but tracker MD-01 is "Staff notice". Gemini MD-04 is "Held posts" but tracker MD-04 is "Room rules, pins and auto-rules". Gemini AD-15/AD-16 are an audit console and kill switches, but tracker AD-15 is "Load-shedding plan" and AD-16 is "Demo and hallway-test controls". Gemini RS-09 to RS-12 don't exist in the tracker, and RS-08 is roadmap there. None of the `data-screen-code` values could be trusted for counting.
- **Invented facts (rule 3).** Real regulator names with registration-number-shaped values (`"HPCSA"`/`"⟨redacted: invented number⟩"`, `"SACSSP"`/`"⟨redacted: invented number⟩"`). Org-like directory names ("Khayelitsha Community Support Clinic"). Helpline organisation names in admin config. A legal citation used as an "ethics ref" ("POPIA s27(1)(d)"). "Free sponsor-funded debrief sessions". "Studio audio (Δ096) and SASL clips". A claim that complete languages are "Verified for core strings" by a clinician.
- **Banned imports and stores.** `/admin/legal-gates` imports `$lib/prelaunch-gates.js` (Crisis/CI, banned). `/admin/kill-switches` and `/mod/wellbeing` keep state in `localStorage` and announce it as a system change.
- **AI on men's data.** `/research/ai-gate` presents a register for AI on men's data as a gated capability (rule 2).

## 1. File table

| File | Result | Reason |
|---|---|---|
| config/admin-workspace.v0.json | DROPPED | Rules 1/3/4 and STOP item: six-store banner; non-existent roles; real regulator names plus reg-number-shaped values; helpline org names (Crisis team); invented org names |
| config/mod-workspace.v0.json | DROPPED | Two-queue breach (distress post `held-2` in the moderation held queue); fake persona `currentMod`; roles not in authz.ts |
| config/research-workspace.v0.json | FIXED | Cut to `disclosureRule` + `demoTierARows` + `demoSponsorSummary`. Removed six-store banner, fake custodian, studies (with "POPIA s27(1)(d)" as an ethics ref), unlink receipts, release queue. Thresholds (min cell 10, round to 5) moved into config, marked ⟦OPEN-OPERATOR⟧ ⟦NEEDS-SOURCE⟧ (no doc sets them). Sponsor renamed "Demo sponsor pool (synthetic)" / `DEMO-POOL`. Rows labelled synthetic |
| src/lib/admin-workspace.js | DROPPED | Validators for the six-store role model. Client-side role/2FA decisions. No server use. Only importers were dropped pages |
| src/lib/mod-workspace.js | DROPPED | Client-side staff_moderator checks. `isDistressOrSelfHarm` handled on the enforcement side. ⚠ still imported by `src/routes/mod/reports/*` (in no group; see §4) |
| src/lib/research-workspace.js | FIXED | Cut to `applyDisclosureRule` + `projectSponsorAggregatePool` (used by groups F and H). Thresholds read from config. Display text now "Hidden (fewer than N)" / "About N (rounded to S)". Dropped the study, AI-gate, micro-survey, unlink, impact and release validators |
| src/lib/components/ResearchMicroSurveySheet.svelte | FIXED | Removed false "Approved by an ethics committee. Max 3 prompts a day in 7-day bursts" and "Answers go under your research ID only". Now says "Demo preview — no study is running yet, and this answer is not sent anywhere." Default study name is "Demo study (synthetic)". Header comment states it sends nothing. Used by group D `/settings/research/prompt` |
| src/routes/admin/audit/+page.svelte | DROPPED | No server authz. "Six-store audit console". Duplicates the real `/admin/chain` |
| src/routes/admin/brothers-fund/+page.svelte | DROPPED | No server authz. Fake "grant" toasts. AD-17 needs a real queue |
| src/routes/admin/contact/+page.svelte | DROPPED | No server authz. Fake "Reply recorded" |
| src/routes/admin/content/+page.svelte | DROPPED | No server authz. Fake publish gate toasts |
| src/routes/admin/directory/+page.svelte | DROPPED | No server authz. Invented org-like entries. Fake "confirmed updated" |
| src/routes/admin/events/+page.svelte | DROPPED | No server authz. Fake "Published … with code" |
| src/routes/admin/grootman-vetting/+page.svelte | DROPPED | No server authz. Fake toasts. §12.6 area (A22/A25 design stop) |
| src/routes/admin/kill-switches/+page.svelte | DROPPED | localStorage "flags" presented as "Feature flags updated (audit-logged)". Fake system control |
| src/routes/admin/languages/+page.svelte | DROPPED | False claims ("Complete & reviewed", clinician "Verified for core strings"). Invented "Studio audio (Δ096) and SASL clips". No server authz |
| src/routes/admin/legal-gates/+page.svelte | DROPPED | Imports banned `$lib/prelaunch-gates.js` (Crisis/CI). No server authz |
| src/routes/admin/partners/+page.svelte | DROPPED | Fake listing toasts. CP-01 screen is tagged [R] in the tracker (roadmap shown as working) |
| src/routes/admin/roles/+page.svelte | DROPPED | Client-side role changes on non-existent roles (six-store role model). Fake "saved" |
| src/routes/admin/sponsors/+page.svelte | DROPPED | Fake "Sponsor code created (audit-logged)". No server authz |
| src/routes/admin/verifiers/+page.svelte | DROPPED | Duplicates the real `/verify`. Real regulator names plus reg-number-shaped values. Fake verify toasts |
| src/routes/mod/+page.svelte | DROPPED | Client-only shadow of `/moderate`. Persona-based "Signed in as". Links to dropped pages |
| src/routes/mod/appeals/+page.svelte | DROPPED | Client-side conflict and role check. No server authz |
| src/routes/mod/appeals/[id]/+page.svelte | DROPPED | Fake "reason sent to member … logged in audit chain" |
| src/routes/mod/appeals/[id]/+page.ts | DROPPED | Loads from demo config only |
| src/routes/mod/audit/+page.svelte | DROPPED | Hard-coded fake audit entries presented as the chain. Includes a "diverted to clinical care" moderator entry (two-queue) |
| src/routes/mod/crews/+page.svelte | DROPPED | Fake approval toasts. No server authz |
| src/routes/mod/dm-history/[id]/+page.svelte | DROPPED | Staff reading DM edit history guarded only in the browser. Fake "Audit entry recorded" |
| src/routes/mod/dm-history/[id]/+page.ts | DROPPED | Goes with the above |
| src/routes/mod/held/+page.svelte | DROPPED | Two-queue breach: distress disclosure in the enforcement queue, moderator "divert to clinical care" |
| src/routes/mod/pro-concerns/+page.svelte | DROPPED | Fake "resolved" toast. No server authz |
| src/routes/mod/rituals/+page.svelte | DROPPED | Fake "Weekly ritual opened" |
| src/routes/mod/rooms/+page.svelte | DROPPED | Fake approvals. Duplicates the real Fireside decision on `/moderate` |
| src/routes/mod/scams/+page.svelte | DROPPED | Fake "Posting & DM hold placed (audit-logged)" |
| src/routes/mod/timeouts/+page.svelte | DROPPED | Fake "Restriction lifted (audit-logged)" |
| src/routes/mod/wellbeing/+page.svelte | DROPPED | localStorage shift state announced as "queue assignments paused" (fake). Invented "free sponsor-funded debrief" |
| src/routes/mod/words/+page.svelte | DROPPED | Describes system behaviour not verified in the repo (on-device journal lexicon, Δ181 card) and "zero AI" while `/moderate` has an AI-assist path. Unverifiable claims |
| src/routes/research/+page.svelte | DROPPED | No researcher role exists. Six-store copy |
| src/routes/research/ai-gate/+page.svelte | DROPPED | AI on men's data presented as a gated capability (rule 2). Fake toasts |
| src/routes/research/custodian-keys/+page.svelte | DROPPED | Describes a custodian/research store split not in the four-plus-one design |
| src/routes/research/exports/+page.svelte | DROPPED | Fake "JSON downloaded (two-person sign-off audit-logged)" |
| src/routes/research/impact/+page.svelte | DROPPED | Fake "published for opted-in participants". Tracker RS-08 is roadmap |
| src/routes/research/micro-surveys/+page.svelte | DROPPED | Fake burst scheduling. Invented caps |
| src/routes/research/mood-ab-lock/+page.svelte | DROPPED | Fake compliance "lock" (no A/B system exists) |
| src/routes/research/releases/+page.svelte | DROPPED | Fake two-person release toasts |
| src/routes/research/studies/+page.svelte | DROPPED | "POPIA s27(1)(d)" used as an ethics ref (invented legal reading) |
| src/routes/research/studies/new/+page.svelte | DROPPED | Fake "Study draft saved" |
| src/routes/research/tier-a/+page.svelte | DROPPED | No researcher role or server authz. Its function survives as `applyDisclosureRule` |
| src/routes/research/unlink/+page.svelte | DROPPED | Fake unlink receipts |
| tests/e2e/admin-batch-18-part1.spec.ts | DROPPED | Tests dropped pages |
| tests/e2e/admin-batch-18-part2.spec.ts | DROPPED | Tests dropped pages |
| tests/e2e/mod-batch-17-part1.spec.ts | DROPPED | Tests dropped pages |
| tests/e2e/mod-batch-17-part2.spec.ts | DROPPED | Tests dropped pages |
| tests/e2e/research-batch-19-part1.spec.ts | DROPPED | Tests dropped pages |
| tests/e2e/research-batch-19-part2.spec.ts | DROPPED | Tests dropped pages |
| tests/unit/batch-17-part1.test.ts | DROPPED | Tests dropped mod-workspace.js |
| tests/unit/batch-17-part2.test.ts | DROPPED | Tests dropped files |
| tests/unit/batch-18-part1.test.ts | DROPPED | Tests dropped admin-workspace.js |
| tests/unit/batch-18-part2.test.ts | DROPPED | Tests dropped files |
| tests/unit/batch-19-part1.test.ts | DROPPED | Mostly tests dropped validators and dropped routes. Replaced by the new `tests/unit/research-disclosure.test.ts` for the kept functions |
| tests/unit/batch-19-part2.test.ts | DROPPED | Tests the AI gate, A/B lock and dropped routes |

New file (not in the list, added under brief rule 15): `tests/unit/research-disclosure.test.ts`, 5 tests on the kept lib. They check that the thresholds come from config marked OPEN-OPERATOR/NEEDS-SOURCE, that suppression and rounding work, that junk input is hidden, that sponsor projection leaves no raw small cell, and that demo rows are labelled synthetic.

Empty directories left by the drops were removed (`src/routes/research/`, the `src/routes/mod/*` subdirectories, and the new `src/routes/admin/*` subdirectories). Tracked `src/routes/admin/{+page.*,chain,decrypt,security}` are untouched.

PlainNumbersBlock / GrootmanWorryCard / QuickExitButton replacements: none. No such use existed in the kept files.

## 2. Screens (612 codes)
**None from group G.** No kept route remains. The kept component `ResearchMicroSurveySheet` carries `data-screen-code="ST-26"`, but it renders only through group D's `/settings/research/prompt`. ST-26 should be counted, or not, by group D: at most `code-only`, demo preview, and not connected (no consent-gated research route exists).

## 3. Operator items
- **⟦OPEN-OPERATOR⟧ ⟦NEEDS-SOURCE⟧ disclosure thresholds** (`config/research-workspace.v0.json` → `disclosureRule.minCell = 10`, `roundTo = 5`). No document in docs/ sets them, yet they are used by the sponsor pages (F) and `/public/impact` (H). The same unsourced "k ≥ 10, rounded to 5" figure is repeated in other untracked Gemini configs: `config/public-info.v0.json`, `config/settings-privacy.v0.json`, `config/settings-account.v0.json`, `config/brotherhood-map.v0.json`. Those belong to other groups and none is in git.
- **STOP item §12.5 (six-store design):** batches 17–19 already assume it (roles `staff_moderator`, `verifier`, `researcher`, `research_custodian`, `clinical_lead`; "six-store isolation" copy), not only batches 23–28. Rejected here. List it with the batch 23–28 item.
- **Staff screens in the tracker remain unbuilt:** §9 MD-xx/N56–N59 and §10 AD-xx/RS-xx/N62. Each needs a real design on top of the existing server modules (`/moderate`, `reports.ts`, `/verify`, `/admin/chain`, `/admin/decrypt`), not demo shells. There is no researcher role in authz.ts. Adding one is a [LOCKED]-adjacent RBAC decision (deny-by-default, MFA), so the operator decides.
- **ST-26 / research prompts:** any real research use needs consent-gated server routes (§5 s11/s26/s27) and an ethics decision. No study or ethics approval exists, and the copy now says so.
- **Clinician / lawyer:** nothing new from kept files.

## 4. Out-of-scope needs (files outside my list)
1. **`src/routes/mod/reports/+page.svelte`, `src/routes/mod/reports/[id]/+page.svelte`, `src/routes/mod/reports/[id]/+page.ts` are in NO group** (they appear in `new-svelte.txt`). They import the dropped `$lib/mod-workspace.js`. svelte-check now shows 4 errors there: "Cannot find module '$lib/mod-workspace.js'" plus an implicit any. They have the same faults as the dropped `/mod` pages: a client-only conduct queue shadowing `/moderate`, links to the dropped `/mod/dm-history`, and "Back to Moderation workspace" pointing at `/mod`. **Recommend dropping all three.**
2. **`src/lib/host-navigation.js` (group H):** the `moderator`, `admin` and `researcher` sections link to dropped routes (`/mod`, `/mod/reports`, `/mod/appeals`, `/admin/legal-gates`, `/admin/kill-switches`, `/research`, `/research/releases`, `/research/ai-gate`). The admin title says "six-store isolated" and the pro title names HPCSA/SACSSP. The moderator entry should point at `/moderate`, and the researcher section should go.
3. **`tests/e2e/cross-role-batch-27.spec.ts` (group H):** expects `/mod` (MD-01) and `/research` (RS-01), which are now dropped. `/admin` with `AD-01` is also wrong: the tracked admin home is not AD-01.
4. **Group D `src/routes/settings/research/prompt/+page.svelte`:** its `onSend` toasts "Answer saved under your research ID" or "Saved on this phone (not sent yet)" with no write behind it (rule 4). It also passes `ethicsApproved: true`. It needs honest "demo — nothing is sent" text.
5. **Groups F and H (`/sponsor/*`, `/public/impact`):** the display text from `applyDisclosureRule` changed ("Hidden (fewer than N)", "About N (rounded to S)"). The demo sponsor is now "Demo sponsor pool (synthetic)" / `DEMO-POOL`. I found no test asserting the old strings. Their header comments still hard-code "k >= 10, rounded to 5" and should cite the config's OPEN-OPERATOR note.
6. **CI team:** `scripts/audit/staff-authz.mjs` only walks `+page.server.ts`/`+server.ts`. A client-only staff page with no server file (exactly what Gemini wrote under `/admin/*`) passes silently. `/mod` and `/research` aren't in `STAFF_PREFIXES` either. Suggested guard: under a staff prefix, any `+page.svelte` without a sibling `+page.server.ts` fails, and add `src/routes/mod` and `src/routes/research` to the prefixes.
7. **Pre-existing, not mine:** `--lk-lift` in `src/lib/look/look.css` is a box-shadow token used across look pages. CLAUDE.md §2 says "no shadows". Flag for the Screens and look owner or the operator.

## Checks
- svelte-check: **0 errors in my kept/new files.** 4 errors now appear in the unassigned `src/routes/mod/reports/*` (see §4.1). No errors in sponsor/public-impact/settings-research files.
- vitest: `tests/unit/research-disclosure.test.ts` **5 passed / 0 failed**.
- Grep on kept files (`@html`, `innerHTML`, hex, `console.`, storage, `fetch(`, `tel:`, `wa.me`, 7+ digit runs, gradient, blur): no hits.
