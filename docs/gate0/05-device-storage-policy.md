# Gate 0.5 — Device storage policy [CC-DECIDES → APPROVAL]

Exactly what may persist on the phone, and what logout/deletion wipes (CLAUDE.md §3.5).

## What may persist

| Item | Mechanism | Encrypted? | Why |
|---|---|---|---|
| **Crisis card + the 6 numbers** | Service-worker Cache Storage, cache-first; card also reachable as a plain static route | **No — deliberately** | The whole point: readable with no server, no account, no JS, no data balance [DL t6.1, NODE A8]. Contains zero personal data. |
| App shell (HTML/CSS/JS, fonts, avatar art) | SW precache | No | Data-cost respect; returning man re-downloads almost nothing (NODE A1) |
| Consent state awaiting sync | Encrypted queue in IndexedDB (AES-GCM via WebCrypto, **non-extractable key** stored in IndexedDB) | Yes | Consent must record reliably even offline [DL t3.2] |
| Queued daily check-ins awaiting sync | Same encrypted queue; **purged on successful sync** | Yes | The only clinical data ever on-device, transiently [CLAUDE.md §3.5] |
| **His "I'm not safe" request awaiting sync** (added L93, 7 Nov 2026, by the operator's 17 Oct decision recorded in ledger L88: "queue a crisis ticket offline (F-009)") | Same encrypted queue; sent **first** when signal returns (L92 order); **purged once the server answers**; a log-out or deletion waits for it (see "A help request comes first" below; L652–L655) | Yes | A request made with no signal must not be lost (pre-mortem A9). It holds a random reference, the request kind and the tap time — no words. Never shown as sent until the server confirms. |
| **Offline session hint** (added L309, 10 Nov 2026, by the operator's 10 Nov decision "Yes, build it", recorded in `operator/OPERATOR_ANSWERS_2026-11-08.md`) | The same IndexedDB database as the queue: an HMAC-SHA-256 tag of his handle under a **non-extractable** key kept beside it. Written when the session check says he is signed in; deleted when it says nobody is; gone with the queue at log-out, deletion and wipe | Tag only (no handle, no secret) | With no signal at start-up the session check fails, and his "I'm not safe" was lost. The hint lets the phone keep that one request (encrypted, as above), after he answers the in-the-moment question (his switch is unknown offline). It is never the session: the cookie stays httpOnly, and the server checks the session, `queuedBy` and consent when the request arrives. The tag lets the flush match the request to the man who signs in later (another man's sign-in deletes it, L94). |
| Language choice, reduced-motion pref | localStorage | No | Non-personal conveniences |
| **Private journal and goals** (added L430/L431; listed here 29 Nov 2026, L651) | IndexedDB `mcsa-journal`, `mcsa-goals`; each record AES-GCM under a **non-extractable** key kept beside it; never sent | Yes | Better Man's private records: "private, encrypted on the phone, works offline". Removed at log-out and deletion (below). |
| Wipe-pending marker (L635) | localStorage `mcsa.private.wipe-pending.v1`, no content | No | So a private wipe that could not finish is tried again on the next open |
| Session | httpOnly cookie only | n/a | Never in JS-readable storage |

**Default no** for everything else — specifically: no clinical values beyond the sync queue, no DM drafts persisted, no analytics buffering with identifiers, no location anything.

## What logout AND account deletion wipe (one rule; amended 29 Nov 2026, L647/L651)

**Operator decision, 28 Nov 2026** (recorded in `operator/OPERATOR_ANSWERS_2026-11-08.md`): sign-out and account deletion follow the same rule on the phone. This replaces the earlier text, under which deletion also unregistered the service worker and cleared every cache, and the crisis card with them: a man who deleted his account with no signal was left with no numbers.

- **Wiped:** the session (ended by the server; the cookie is httpOnly), the encrypted queue and its key, the offline session hint, localStorage and sessionStorage, the art cache and any other cache that is not listed below, and his **private journal and goals** (`mcsa-journal`, `mcsa-goals`: IndexedDB, encrypted, kept only on this phone; L430/L431, L630). He is told before a log-out or deletion that these cannot be brought back.
- **Kept, always:** the crisis card cache (`mcsa-help-v1`), the app shell (`mcsa-shell-*`) and the service worker that serves them with no signal. They hold no personal data. The one rule is `src/lib/device-wipe.js` (`cachesToWipe`).
- **If a wipe cannot finish** (another tab holds a private store open): he is told plainly that his journal and goals are still on this phone, with a tap to clear them; never "wiped". A marker with no content (`mcsa.private.wipe-pending.v1`, localStorage) makes the next open try again, and only for stores left from an earlier signed-in life.
- **If the sign-out call does not reach the server:** he is told he is not signed out yet (only the server can end the session). His private journal and goals are cleared all the same; his kept writes (a help request above all) stay, because he is still signed in on the server and they can still go as his (L654).
- **A help request comes first** (operator: "Let it complete", "Let it complete too", "Add 'log out anyway'" on 29 Nov; "One more try first", "No, deletion waits", "Ask him" on 30 Nov; L652–L655): a help request not yet sent is never cancelled by a log-out or a deletion on his behalf. Log-out waits for it; if it still has not gone he stays signed in, unless he taps "Try once more, then log out", which tries once more and then logs out, sent or not. Deletion waits until it has been sent or refused: there is no "delete anyway". If the phone cannot read its queue, he is asked whether he asked for help. A request he starts WHILE the sign-out or delete call is running is sent without his name once the call ends his session, and he is told so (operator 1 Dec, "Hold the log-out for it", which names deletion too; L656, L402 gate 8). One case still drops one without his choice, listed, not hidden: one the phone could neither keep nor send before its attempts ran out (it is over; he is told it was not sent).

Account deletion on the server runs per NODE C3 after the grace period (the phone says "Deletion started.", never "deleted"). Honesty note: we can only clear the device the log-out or deletion is confirmed on. Another phone he was signed in on is NOT cleared by this: at its next session check it only forgets the offline session hint and drops a kept help request; its private journal and goals stay until someone logs out or deletes there (the store marker then clears them at the next open after a log-out). Listed as a limitation, not hidden.

## Load-shedding / offline behaviour

The card renders from cache on **any** doubt — network error, timeout (every fetch has an explicit timeout), `navigator.onLine` never trusted on the crisis path (CLAUDE.md §7). Check-ins and consent queue locally and sync when connectivity returns; no polling loops (§9).
