# MCSA data self-defence spec v1 (7 Nov 2026)

**Status:** PROPOSAL. The operator asked for it on 7 Nov ("make the data points hostile to any environment they're not supposed to be in … but not shoot us in the foot"). Nothing is decided or built. Canonical decisions, CLAUDE.md [LOCKED] items and the Master Plan win where they differ.

## Limits (read first)
- **Data can't sense where it is.** Once bytes are copied, nothing inside them can switch itself off. What we can do is make a stolen copy unreadable, make theft set off alarms, and make the system lock itself when something looks wrong.
- **Not checked against the code today.** The current state of encryption in the repo comes from the Master Plan §2.4 (state at b467b27): WP-1 to WP-8 are not built; the clinical field key is an environment variable.
- **Costs:** a managed key service or hardware security module is usually a paid service. Prices weren't checked; it's a §12.2 decision. Everything else here is our own code.
- **Legal:** how long clinical records and audit logs must be kept, and whether a man's deletion may destroy them, is for the lawyer. Crypto-shredding must follow those rules.

## The one rule above all
**Nothing in this spec may ever block or slow the help path.**
- The help card and dialler never need a key, a server or a network (already true: a static card).
- "I'm not safe" requests and care threads keep working during any lockdown, through a logged break-glass path.
- Every unit below gets a Tier-1 test proving this before it merges.

## Units (each its own loop, test-first; order is Claude's suggestion)

| # | Unit | What it does | Test that proves it | Depends on |
|---|---|---|---|---|
| D1 | **The MCS2 encryption format** (Master Plan §2.4) | Every sensitive field is sealed with AES-256-GCM. A 4-byte "MCS2" marker comes first; the associated data binds the value to its **table, row id and purpose**, from a closed list. A value copied to any other row, table or system fails to decrypt. | A value moved to another row or purpose fails to decrypt; a tampered byte fails; the purpose list is closed | Settle before any v2 row is written (it is permanent once rows exist) |
| D2 | **Keys outside the database** | Field keys are never stored in Postgres or in backups. Demo: the server environment. Production: a managed key service (§12.2). A stolen database dump or backup is unreadable on its own. | A dump plus backup restore on another machine shows only sealed values; the app refuses to start with a missing key, without logging the key | D1 |
| D3 | **Per-man keys (crypto-shredding)** | Each man's sensitive fields use his own data key, wrapped by the master key. Deleting his account destroys his key after the undo window, so his data is unreadable everywhere, backups included. | After key destruction, his rows and his backup rows fail to decrypt; other men are unaffected; the deletion is logged in the audit chain | D1, D2; the lawyer on retention |
| D4 | **Keyed identifiers in logs** (Master Plan §2.4) | Replace raw actor ids (`triage.ts:56`, `posts.ts:129`) and the unsalted md5 hashes in the monitor view (`0011_monitor.sql:49, 51`) with a keyed hash (HMAC) whose key lives outside the database | Without the key, a log id can't be matched to an account; with it, staff tools still work | D2 |
| D5 | **Tripwires (honeytokens)** | Plant synthetic "men", records, staff credentials and API keys that no real screen or job ever uses. Any read of them, or login with them, raises an alert to the operator and clinical lead at once. The detection method is to be designed (for example, a check in the data-access layer or the database's own logging). | A normal journey run never touches a tripwire; touching one alerts within a set time; tripwires never appear in research outputs or exports | the monitor (Block M) |
| D6 | **Lockdown, not destruction** | The key service watches its own use: bulk decryptions, odd hours, an unknown machine, or a tripwire hit makes it **stop releasing keys** (except break-glass for the help and care path), alert people, and wait for two staff to unlock it, each with a typed reason. | A simulated bulk decrypt locks the key service; the help card, "I'm not safe" and open care threads still work during the lockdown; unlock needs two staff and is logged | D2, D5 |
| D7 | **Traceable exports** | Every staff export (data download, pro note export, research output) carries a per-person, per-export marker, so a leaked file can be traced. Exports are already rare and logged. | Two exports of the same data by two staff differ in their marker; the marker survives a copy | — |
| D8 | **Less to steal** | Keep what is decided and finish the gaps: six stores; journal on the phone; groups under 10 hidden; write the missing lifecycles (Master Plan §5: journal entries sent to a pro, emergency location, SMS number, call-back number, goal picks, USSD callback, monitor store) | Each lifecycle has a deletion test | the lawyer for retention periods |

## Never build these (they would shoot us in the foot)
- **An automatic "destroy everything" trigger.** An attacker could set it off on purpose, wiping care records, the audit trail and records the law may require us to keep.
- **A lockdown that touches the help path,** or blocks a claimed crisis ticket.
- **Keys with no recovery plan.** The master key needs a documented, tested backup and recovery (with two people), or we lock ourselves out permanently.
- **"Phone-home" or tracking code hidden in data.** It would be fragile, would leak men's data itself, and would break the privacy promise.

## Open (operator, lawyer, clinician)
1. Which unit order to accept (Claude suggests D1, D2, D4, D3, D5, D6, D7, D8 as each becomes possible).
2. The managed key service for production (§12.2; paid).
3. Retention periods for clinical notes and audit logs, and how they interact with crypto-shredding (lawyer).
4. Who holds the two unlock roles for a lockdown, and the alert path (operator and clinical lead).
