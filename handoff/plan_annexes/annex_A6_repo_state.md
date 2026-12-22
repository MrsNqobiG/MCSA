# Annex A6: findings returned by a review agent on 7 Nov 2026

> Saved verbatim from the agent's reply (the agent could not write files itself). Agent output is model-written; source quotes inside it are from the pack's documents.


I couldn't save the report to `/home/claude/plan/findings_A6_repo_state.md`: the Write tool refuses report files from subagents. The key facts are below, and I can give the full structured report as text if you want it.

**How I read it.** Read only, through the laptop shell, at `$HOME/mnt/Projects/MCSA-v2`. I didn't open `.env*`, `.certs/`, `data/` or `docs/consolidation/`, and ran no builds or tests.

## Limits
- Every repo file shows a 7 Nov 10:56 modified time, so that is a copy or sync time. All dates below come from file text or git.
- Read in full: `CLAUDE.md` (195 lines) and `SESSION_STATE.md`. Read in part: `BUILD_LEDGER.md` (headings, every NOT/OPEN/NEXT line from L29 on, and L57, L77, L84, L87, L88 in full), the operator files (headers and open sections) and the proposals (first lines).
- Where I say "not built", it means no ledger entry exists. I didn't check the source code.
- Pass counts are quoted from the ledger, not re-run.
- I took the 6 Nov visual decision from the user's project memory (`decisions.md`). The repo doesn't contain it. I don't know which "handoff" you mean, so I compared against `SESSION_STATE.md`, `docs/HANDOVER.md` and the repo's decisions file.

## Ledger high-water mark
- **The last entry is L88** (17 Oct): the app now opens offline from scratch. L69b, L74b and L79b also exist. There is nothing after 17 Oct, and `SESSION_STATE.md` still says "through L75".
- **Still to do, per L88:**
  - Offline he is treated as signed out, so his session needs to be kept on the phone.
  - Posts aren't queued offline, and recent posts and messages aren't kept.
  - F-009 isn't built (the "I'm not safe" ticket retrying on a bad link). The operator approved it on 17 Oct.
  - There's no app icon: `static/manifest.webmanifest` has `"icons": []`.
  - The older offline tests haven't been re-checked under true offline.
  - A signed-in man opening `/` lands on the A0 landing screen, not Home.
- **L84 (security standard check):** 10 ranked open items. They include no idle timeout built, no `Cache-Control: no-store`, rate limits that run per process, a single key with no rotation, and missing security headers on static files, `/help` and the API.
- **L83:** the formal crisis-ticket model has never been run.
- **Expert/DM work, L40–L45, never built:** a real calendar, A23's Message button, A25 Grootman threads, push, message deletion, read receipts.
- **Voice option A (25 Sep):** there's no ledger entry for it.

## git
- **Branch and HEAD:** branch `build/v2-refresh`, HEAD `b467b27` (20 Oct, author MrsNqobiG). It's the same commit as local `build/st5`, so the refresh branch has no commits of its own yet.
- **`git status`:**
  - `M operator/OPERATOR_DECISIONS_2026-10-19.md` (+764/−11 lines, never committed; this is all of 24–31 Oct);
  - `?? .claude/settings.local.json`.
- **Remote:** `origin/build/st5` is at `e3942a1` (2 Oct), so 8 local commits are unpushed. `main` is `90ca044` (1 Oct), 17 commits behind HEAD.
- **Last 15 commits:** L77 through L88, then the two decisions-doc commits.

## CLAUDE.md
- **READ FIRST:** `operator/OPERATOR_DECISIONS_2026-10-19.md` wins wherever it disagrees with CLAUDE.md.
- **Hard stops (§12):**
  1. End of Gate 0 (passed 16 Sep).
  2. Before any deployment or paid/cloud resource.
  3. Before any dependency outside the approved core.
  4. Before marking crisis numbers verified (a human re-dials them first).
  5. Anything that weakens a LOCKED rule.
  6. The A22/A25 mentorship design needs approval.
- **Other binding rules:**
  - No AI on the crisis path.
  - Help works with no account, data or server; the offline card stays at or under 50 KB.
  - Crisis numbers only from `crisis-lines.json`.
  - Every loop logs to the ledger with a `GUARD:` line.
  - Synthetic data only.

**Conflicts:**
1. **The visual rule contradicts 6 Nov.** §2 says "White + brown only… no shadows, no blur, no gradients; system font stack" and "Ignore every generic … dark-mode" rule. The repo's decisions file says the same at line 25 ("white + brown, no shadows, gradients or blur (LOCKED)") and line 214. `src/app.css` line 1 enforces it in code. Nothing in the repo records the 6 Nov decision (dark warm default, website fonts, gradients and shadows). Under §12.5, a written operator decision has to land in the repo before any visual refresh starts.
2. **The UI is mechanically converted from the mock-up.** CLAUDE.md §1 and `docs/HANDOVER.md` §3 say member screens come from `tools/convert-mockup.mjs` → `src/lib/mockup/Phone.svelte`, never edited by hand. A restyle of every screen means either working through the converter's seams and tokens or dropping that approach, which is a structural decision.
3. **Three 31 Oct decisions aren't in CLAUDE.md yet:**
   - the Cipla line by label only, without its digits (§2 still shows them);
   - police and ambulance checked against their official source rather than dialled (§12.4 still says dial all);
   - build scope set by the Screen & Journey Inventory v2 plus "Describe your avatar" (§0).
4. **Deployment.** `docs/DEPLOY.md` is a Fly.io Johannesburg runbook. The 31 Oct decision is AWS free plan, Cape Town, staging only, and its two preconditions were unconfirmed. HANDOVER's line "no model reads user content" is also out of date against `OPERATOR_AI_v1.md`.
5. **The header dates are out of date:** prototype deadline 17 Sep, submission 23–25 Sep.

## Pending build work
- **SESSION_STATE "build next" (as of 2 Oct):** run the formal model in CI, measure the six unmeasured mutation modules, write tests to kill the surviving mutants in passkeys (41%) and MFA (62%), and the threat-model maps for the AI assistant.
- **31 Oct decisions waiting to be built:**
  - research console without AI (synthetic, aggregate, cells under 10 hidden);
  - "Ask an expert" cap of 3;
  - Grootman cap of 3;
  - staff alerting: push, then SMS, then escalation;
  - re-confirming identity before account deletion and data download;
  - AWS staging;
  - mood colours count under the avatar exception.
- **Approved but not installed:** gitleaks, Semgrep, repomix, `@types/pg`; ESLint, Prettier, svelte-check, `@types/node`, OpenTelemetry. `@stryker-mutator/vitest-runner` is still installed although its removal was approved.
- **Proposals waiting on a STOP or approval (11 in `docs/proposals/`):**
  - A25 mentorship;
  - incremental audit-chain check;
  - account pause on suspicious staff activity;
  - F-009 crisis-ticket retry (approved, not built);
  - F-008 distress-review outcomes;
  - expert assignment;
  - help without speech;
  - preset reasons for viewing clinical data;
  - a pre-sort that tolerates misspelling;
  - staff notice and consent;
  - staff-trust screens.
- **Specs:** the Grootman, moderator and professional specs are still skeletons, not approved for build.
- **Operator, lawyer and clinician items:**
  - re-dial 7 numbers (5 under the 31 Oct rule);
  - approve the directory source list (still `approved:false`) and fill the verification sheet;
  - Setswana and Afrikaans strings (none supplied);
  - the lawyer's lawful basis for staff, and the written legal protocol for professionals;
  - the deletion undo window (lawyer);
  - the AI legal gate (s72 and s21);
  - the accessibility blocks deferred "after submission".
- **Code surface:**
  - Dependencies: @anthropic-ai/sdk, @simplewebauthn, argon2, otplib, pg, zod.
  - Workflows: `ci.yml` and `mutation.yml`.
  - Tests: e2e 34 files, tier1 26, unit 10.
  - Audit scripts: 22 in `scripts/audit/`.
  - Routes: no member page routes. Member screens are served by `/?screen=`; the staff pages are directory, expert, help, mfa, moderate, recover, review, signin and verify.

## Worth saving to memory (from the repo, not from memory)
- The canonical decisions file has been uncommitted since 20 Oct.
- `build/v2-refresh` exists but has no commits yet.
- The ledger stops at L88.

The 6 Nov visual decision came from memory. I found no instructions in memory directing an agent.
agentId: aa7f743a707680cc6 (use SendMessage with to: 'aa7f743a707680cc6', summary: '<5-10 word recap>' to continue this agent)
<usage>subagent_tokens: 159307
tool_uses: 31
duration_ms: 260353</usage>