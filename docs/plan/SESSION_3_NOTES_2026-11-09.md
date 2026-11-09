# Session 3 notes — host the prototype on AWS (9 Nov 2026)

Worktree `.claude/worktrees/aws`, branch `build/aws`, from `66e1541` (last commit of `build/v2-refresh`). Nothing pushed.

## Limits first

- **No AWS resource was created. Nothing was deployed. Nothing cost anything.** No EC2, no RDS, no VPC change, no budget, no secret, no deploy. The status file `C:\Users\nqobi\Projects\mcsa-aws-status.txt` was **not** written (no `READY` line) because there is no deployment — session 2 has nothing to deploy from here.
- The AWS account itself (creation, Free plan, root MFA) was done by the operator in the browser; this session never saw a password, card or key.
- The only machine change this session made is a tool install (below), with the operator's yes.

## What happened, in order

1. **Read** `CLAUDE.md`, `operator/OPERATOR_ANSWERS_2026-11-08.md`, `docs/plan/CONTINUATION_PROMPT_2026-11-09.md`, the session-3 prompt, and the repo's existing deploy tooling (`Dockerfile`, `fly.toml`, `docs/DEPLOY.md`, `tools/deploy-env.mjs`, `tools/demo-db.mjs`). The repo was already architected to deploy to **Fly.io, Johannesburg** — a persistent VM + volume + Fly Postgres.
2. **Account:** operator confirmed the AWS account exists on the **Free plan** with root MFA on (console showed $100 credit, ~183 days).
3. **AWS CLI v2** installed from Amazon's official signed MSI (operator approved; it is a new tool under §12.3). Version **2.39.6**. Installer `AWSCLIV2.msi`, Authenticode signature **Valid**, signer "Amazon Web Services, Inc.". Downloaded to a temp folder, not kept in the repo.
4. **Blocker — the new (Oct 2026) Free plan is restricted.** In the console, both things the plan needed were gated:
   - **Africa (Cape Town) af-south-1** is an opt-in region, gated as "multiple regions" under *advanced features*.
   - **IAM Identity Center** (needed for safe, keyless, browser-based CLI sign-in — `aws configure sso`) showed **"Available with advanced features."**
5. **The decisive fact, on the operator's own account:** the *Activate advanced features* page showed a banner — **"You must upgrade your account before you can activate advanced features"** with an **"Upgrade account"** button — and in its table, **"Activation deletes your spend limits."** So on this account, advanced features **= a Paid-plan upgrade**, which is the operator's spending stop (CLAUDE.md §12.2; session-3 prompt "Stay on the Free plan. Never upgrade it"). AWS's general FAQ had said advanced features was "at no cost"; the operator's account contradicts it. **"Upgrade account" was not clicked.**
6. **Consequence:** on the Free plan, Cape Town **and** keyless sign-in are both locked behind the upgrade. Without IAM Identity Center the only CLI sign-in paths left are a long-lived IAM access key (forbidden by the session-3 prompt) or the operator pasting every command into browser CloudShell (slow, unverifiable, risky the day before a demo).
7. **Alternatives weighed** (operator asked about Vercel):
   - **Vercel / serverless:** poor fit. MCSA is a long-lived server that must never sleep (the Tier-1 crisis sweeper and claim-timeout worker), writes a durable audit queue to a mounted `/data` disk, and needs a 6-role Postgres. Serverless breaks all three; moving to it would need an adapter swap, a rewrite of the audit queue off local disk (class-A crisis code) and cron-based workers — not before a demo.
   - **Fly.io:** the app's designed target, has a Johannesburg region, fits the architecture — but is **not free** (pay-as-you-go).
   - **Oracle Cloud Always Free:** the genuine free + always-on fit (runs the existing Docker image; has a Johannesburg region, capacity permitting). Signup needs a card for verification; setup is a real job.
   - **Render / Railway free:** sleep on idle (breaks the crisis sweeper) / free Postgres expires. Poor fit.
8. **Operator decision:** *"let's do cloudflare and we'll park oracle cloud for later."* The 10 Nov demo runs on the existing **local Cloudflare link**. AWS hosting is **abandoned**. Oracle free VM is **parked** for after the demo. AWS/Cape Town hosting is presented to judges as a funded-launch intention — honest for a synthetic-data prototype (no real personal data, so POPIA s72 residency does not bite now; it is already on the lawyer's list).

## Loose ends

- **AWS CLI v2.39.6 is installed on the laptop** and now unused for this work. Harmless; it holds no credentials (never signed in). Remove if wanted: `msiexec /x` the installed product, or Windows "Add or remove programs" → "AWS Command Line Interface v2". Left in place pending the operator's word, in case Oracle/Fly work later wants a CLI (note: Oracle and Fly use their own CLIs, not this one).
- The `build/aws` worktree and branch hold only this record (the operator-answers AWS section, these notes, and the ledger entry). No code. Discard with `git worktree remove` + `git branch -D build/aws` if the operator does not want the record kept, or merge the doc record into the main branch later.

## Not claimed

Nothing was deployed, hosted, secured or made production-ready. No link here is new. The demo link and its checks are the existing local Cloudflare setup, which the operator runs himself (the tool safety check stops this session opening public tunnels).
