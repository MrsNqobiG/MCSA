# Proposal — account-level containment on investigative alerts (AD3) · CC-DECIDES → operator + clinician

*Resilience addendum v1.1, AD3: "When `decrypt_volume`, `justification_clustering` or `off_hours_privileged` fire, automatically pause that one staff account's ability to decrypt clinical records, require it to re-authenticate, and page the operator. The pause is logged and reversible, and it expires unless a human confirms it. The design question that stops here: a pause must never prevent an on-call expert from claiming or acting on a live Tier-1 ticket. Containment that blocks the rescue is worse than the breach." Nothing here is built.*

## The scope proposed

Two paths, split by what they touch:

| Path | What it does | Under containment |
|---|---|---|
| **Claim-and-contact** | claim a Tier-1 ticket; see its *metadata* (tier, time, source); reach the man by the routes the ticket carries; write the claim's audit entries | **stays open** — always. A paused account can still take the ticket and act on it. |
| **Record view** | decrypt clinical content (the ticket text, a check-in, a presenting issue) after the justification checkpoint | **paused** — the decryption call refuses for that account with a plain "your access is paused pending review; the on-call claim path is unaffected" and the refusal is logged. |

So the rescue never depends on a decryption: the claim view already works from metadata, and the numbers a man needs are on his own screen, not in the record.

## Mechanics (for the loop that builds it, after approval)

- `operational.accounts.decrypt_paused_until timestamptz`, set by the monitor tick when one of the three detectors fires **and the alert carries an actor hash the operational store can resolve** — the monitor knows hashes, not ids; the resolution happens in a small, audited server function the monitor calls with the hash, never by the monitor reading identity. If the hash resolves to nobody (a background job, an unknown), no pause.
- Duration: `containmentHours` in config (human-set); it **expires unless the operator confirms** it in a logged action; the operator can lift it at any time (logged).
- Re-authentication: the pause invalidates the account's sessions (they sign in again; H5 rules — no code transcription when MFA exists).
- Page the operator: a net-health-severity log line + an incident record (AD5) with the detector's summary — counts, never content.
- Boundary [LOCKED, block AD]: this changes no threshold, hides nothing from a man, decides nothing about a man. It touches a **staff** account's ability to read clinical records, nothing else.

## Tests that would ship with it

- Containment fires from a synthetic burst by a synthetic expert: the next decryption refuses and is logged; the same account can still claim a Tier-1 ticket and its claim events are written.
- It expires: after `containmentHours` with no confirmation, decryption works again and the expiry is logged.
- It never fires on a hash that resolves to no account, and never on a member account (members never decrypt).
- Fault injection gains the scenario; game day gains "contained expert on call during a Tier-1 ticket — the ticket is still claimed".

## Decision requested

1. Operator + clinician: is a paused expert who can claim but cannot read the record acceptable on the Tier-1 path, or must a contained expert be taken off the roster and the backup paged instead (a roster decision with its own risk: fewer humans)?
2. The duration and who may confirm or lift.
3. Whether `off_hours_privileged` alone should ever contain (it is the weakest signal of the three).
