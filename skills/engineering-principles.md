---
name: engineering-principles
description: Check a planned or finished unit against core CS principles (concurrency, transactions, delivery, testing, debugging, queueing), each tied to a failure this build already paid for. Use when planning a unit, before the pre-gate self-check, or when diagnosing a flaky or cross-store bug.
---

# Engineering principles (from the OSSU core curriculum, applied to MCSA)

Each rule cites the course it comes from and the MCSA failure it would have prevented. A rule that doesn't apply to the unit is skipped; a rule that applies is answered in one line in the unit's ledger entry.

## Design before code (Systematic Program Design: the design recipe)
1. Write the unit's **signature, purpose and examples first**: inputs, outputs, one example per branch, including the refusal and failure branches. The examples become the tests.
2. **Data before functions:** name every state the data can be in (e.g. queued, sending, sent, refused, failed) before writing a handler. Missed states caused the queued help request being dropped on `consent_required`.

## Concurrency (Operating Systems: Three Easy Pieces)
3. Any shared resource (lock file, DB, port, queue) has **one owner, an expiry, and a fencing token**: a stale holder can never act. Failures: L313 (a run under another session's lock), L643 (moved a live lock), orphaned locks after restarts.
4. **Check-then-act is a race** unless it's atomic (rename, `mkdir`, a DB constraint, an advisory lock). Never "read the lock, then write it".
5. Killing a parent doesn't kill its children on Windows. "PID gone" ≠ "work stopped".

## Transactions across stores (Databases)
6. One logical change across two stores is done **per item, repeatable, with its own audit**. Never one big transaction in store A wrapped around writes to store B. Failure: the deletion batch (L376).
7. Every write the phone may resend carries an **idempotency key** (DG1 `clientRef`).

## Delivery over a bad network (Computer Networking)
8. Classify every answer: **sent / definitely refused / try again**. A refusal that the user can act on (e.g. consent needed) is surfaced to him, never silently dropped. Failure: L315, and the queued consent_required drop.
9. Retries have a bounded schedule with jitter and an explicit timeout. No unbounded loops.

## Testing (Software Testing, Software Debugging)
10. **Every new test is shown RED** on the code before the fix (paste the failing line). A test that can't fail is the gate's most common blocker.
11. **Each test owns its data:** its own DB or a clean seed, no reliance on what earlier tests left. Failure: CI's 520 leftover tickets.
12. Prefer **mutation checks** (break the code, watch the test fail) over arguing that a test is good.
13. Debugging: **build the feedback loop first** (a failing test or script that goes red on this bug), then bisect. Never guess-and-patch twice.

## Throughput (Parallel Programming: Amdahl; queueing: Little's law)
14. Speed is capped by the **serial step** (the lock, the gate, CI). Don't add parallel sessions that queue on it; shorten or remove the serial step instead.
15. Keep work in progress small: finish and merge one unit before opening the next.

## Tooling (The Missing Semester)
16. Anything checked more than twice by reading becomes a **script or audit** (zero tokens per run). Reviewers judge; scripts verify.

## Secure coding (Principles of Secure Coding)
17. Deny by default; validate at the boundary; fail closed for access and fail OPEN for help. Help is never gated.
