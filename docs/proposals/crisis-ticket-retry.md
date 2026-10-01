# Proposal: the "I'm not safe" ticket survives a bad link (fixes F-009) · STOP for approval

*Source: finding F-009 (`BUILD_LEDGER.md`, L71), re-checked in code on 1 Oct 2026. This changes the crisis path, so it is a brief, not a build: CLAUDE.md §2 locks the path as human-gated and help-first, and the ledger records that its fix "needs its own brief, written test first". Nothing here is built. All copy is `⟦COPY-UNREVIEWED⟧`.*

## The problem, in code
- Tapping **I'm not safe right now** shows the numbers at once (`v.goHelp()`, `src/lib/mockup-runtime/wire.js:455`). This part is right and stays as it is.
- Next, if he is signed in and his Crisis-features switch is on, it raises a Tier-1 ticket **once** (`wire.js:458` → `raiseTicket` in `src/lib/MockupApp.svelte:203`).
- That call is `api('/api/crisis/tickets', …).catch(() => {})`. One attempt, a 12 s abort (`MockupApp.svelte:62`), and any failure is swallowed.
- On a lossy link the ticket can be lost silently. **No on-call expert hears of it, and nothing on his screen says so.**
- What softens it today: the numbers are already on screen, and no copy promises contact. What it costs: the Tier-1 broadcast (Build Plan 1.4, CLAUDE.md §2) silently doesn't happen for exactly the man on the worst connection.

## What may NOT change (each is locked or approved policy)
1. **The numbers never wait.** Every retry runs after `goHelp()` and off the render path. A retry may never block, delay or replace the help screen.
2. **Consent gates data use, never help** (NODE A4). The ticket goes only with his Crisis-features consent, read **at each attempt**. If he turns it off mid-retry, the retries stop.
3. **A help request is never shown as sent until the server says so** (benchmark register §10; `src/lib/offline-queue.js:10-11`).
4. **No AI and no classifier** anywhere here (CLAUDE.md §2; the `ai-boundary` audit already enforces it).
5. **No rate limiter on the crisis route** (`src/routes/api/crisis/tickets/+server.ts:9-13`). Retries must therefore be bounded on the client, and duplicates absorbed on the server.

## The change: Option A, recommended
**Retry while the app is open, in memory only.** Nothing about it is written to the phone.

**On the phone**
- Each tap makes one random request id (`crypto.randomUUID()`), kept in memory only.
- Up to **6 attempts**, at about 0 s, 5 s, 15 s, 45 s, 2 min and 5 min, with jitter.
- Each attempt keeps the existing 12 s timeout.
- The browser's `online` event triggers the next attempt early. There is no polling loop: the attempts are a fixed, short schedule (CLAUDE.md §9).
- Retries stop on any of these:
  - a server `ok: true`;
  - consent switched off;
  - sign-out;
  - **Wipe this device** or account deletion;
  - the page closing.

**On the server: idempotency.** This is needed so retries can never double-broadcast to the on-call experts.
- Migration (clinical store, travels alone, rollback = drop the column): `clinical.crisis_tickets.client_ref uuid UNIQUE NULL`.
- `POST /api/crisis/tickets` accepts an optional `ref` (uuid).
- A repeat `ref` returns the **existing** ticket id and tier. It writes no new ticket and no new broadcast, and audits with ids only, as today.
- The repeat path is a single `INSERT … ON CONFLICT (client_ref) DO NOTHING RETURNING`, then a read, so two attempts arriving together still make one ticket.
- **The audit log gets nothing new.** A `ref` is not health content, but it would let someone join retries in the log, and nothing needs that.
- A ticket that arrives late carries `attemptedSeconds` (time since the tap) in its clinical event meta, the same way L61 marks a late check-in. It is shown to the claiming expert, so he knows the man tapped N minutes ago.

**What the man sees.** One plain line under the numbers, never in place of them, in the crisis voice (plain, no kasi, no personality):

| State | Line |
|---|---|
| Sending (attempt in flight or scheduled) | ⟦COPY-UNREVIEWED⟧ "Letting a counsellor know. The numbers above work right now." |
| Server confirmed | ⟦COPY-UNREVIEWED⟧ "A counsellor has been told." *(not "will call you": no contact is promised; see [CLINICIAN] below)* |
| All 6 attempts failed | ⟦COPY-UNREVIEWED⟧ "We couldn't reach a counsellor. Please use a number above." |

Today he sees nothing about the ticket. Showing state is itself a decision: a "told" line could be read as a promise. That is why every line is a clinician item.

## Option B, not recommended for now: keep it on the phone
Add `/api/crisis/tickets` to the encrypted queue, so a ticket tapped with no signal at all is sent hours later.

- **Against:**
  - It reverses an approved rule: `QUEUEABLE` is consent and check-ins only, and "never the crisis path" (Gate 0.5 device-storage policy, line 16: "no clinical values beyond the sync queue").
  - A queued "I'm not safe" is clinical data at rest on the phone, from the moment he is most likely to hand it to someone or lose it.
  - A ticket arriving many hours later can trigger a Tier-1 broadcast about a moment that has passed, with no way to reach him.
  - The operator's 1 Oct decision that late check-ins still escalate covers check-ins; whether it extends to a Tier-1 ticket is a clinician question.
- **For:** it is the only option that helps when the app is closed before any signal comes back.
- **If chosen:** it changes the approved device-storage policy, so it needs the operator **and** a clinician, plus the [CLINICIAN] max-age decision below.

## Decisions needed before build
| Who | Decision |
|---|---|
| **[OPERATOR]** | A, B, or A now and B later |
| **[CLINICIAN]** | The three lines above, and whether showing "told" is safe at all, or stays silent as today |
| **[CLINICIAN]** | For a late ticket: is there a maximum age after which it should go out as Tier 2, not a Tier-1 broadcast? It can never be lowered *by reachability* (CLAUDE.md §2), but the clinician owns the severity ladder. Under A the age is bounded by the 5-minute schedule, so this only matters for B |
| **[OPERATOR]** | The retry schedule (6 attempts over about 8 minutes is the build's suggestion, not a sourced value) |

## Tests, written first (Tier 1, CLAUDE.md §7)
1. **Idempotency, real database:**
   - the same `ref` twice gives one ticket and one broadcast;
   - two parallel requests with the same `ref` give one ticket;
   - no `ref` behaves exactly as today.
2. **E2E, using Playwright `route` to abort the first two ticket requests:**
   - the numbers are visible before the first attempt;
   - the third attempt lands;
   - exactly one ticket exists;
   - the "told" line shows only after the server's `ok`.
3. **E2E, consent switched off between attempts:** no further request is sent.
4. **E2E, Wipe this device mid-retry:** no further request is sent.
5. **E2E, all attempts fail:**
   - the numbers are still on screen;
   - the failure line shows;
   - no "told" line ever appears.
6. **Static guard in `crisis-override`:** `/api/crisis/tickets` is still absent from `QUEUEABLE`, unless Option B is approved.
7. **Mutation check:** remove the `ON CONFLICT` and test 1 must fail; remove the consent re-read and test 3 must fail.

## Still not solved after Option A, stated plainly
- If he closes the app before any signal returns, the ticket is lost, exactly as today. Only Option B changes that, at the costs above.
- **Real packet loss is still untested:** CDP throttling cannot drop packets, and netem (`tools/netem.md`) needs a Linux host.
- The roster is demo-configured (Appendix #11). A delivered ticket still needs a real person on call.
