# Gate 0.5 — Device storage policy [CC-DECIDES → APPROVAL]

Exactly what may persist on the phone, and what logout/deletion wipes (CLAUDE.md §3.5).

## What may persist

| Item | Mechanism | Encrypted? | Why |
|---|---|---|---|
| **Crisis card + the 6 numbers** | Service-worker Cache Storage, cache-first; card also reachable as a plain static route | **No — deliberately** | The whole point: readable with no server, no account, no JS, no data balance [DL t6.1, NODE A8]. Contains zero personal data. |
| App shell (HTML/CSS/JS, fonts, avatar art) | SW precache | No | Data-cost respect; returning man re-downloads almost nothing (NODE A1) |
| Consent state awaiting sync | Encrypted queue in IndexedDB (AES-GCM via WebCrypto, **non-extractable key** stored in IndexedDB) | Yes | Consent must record reliably even offline [DL t3.2] |
| Queued daily check-ins awaiting sync | Same encrypted queue; **purged on successful sync** | Yes | The only clinical data ever on-device, transiently [CLAUDE.md §3.5] |
| **His "I'm not safe" request awaiting sync** (added L93, 7 Nov 2026, by the operator's 17 Oct decision recorded in ledger L88: "queue a crisis ticket offline (F-009)") | Same encrypted queue; sent **first** when signal returns (L92 order); **purged once the server answers**, or on log-out | Yes | A request made with no signal must not be lost (pre-mortem A9). It holds a random reference, the request kind and the tap time — no words. Never shown as sent until the server confirms. |
| Language choice, reduced-motion pref | localStorage | No | Non-personal conveniences |
| Session | httpOnly cookie only | n/a | Never in JS-readable storage |

**Default no** for everything else — specifically: no clinical values beyond the sync queue, no DM drafts persisted, no analytics buffering with identifiers, no location anything.

## What logout wipes

Everything user-linked: session cookie (server-side invalidation), the encrypted queue + its key, localStorage prefs, any per-user SW caches. **Kept: the crisis card cache and app shell.** This is a deliberate deviation from a literal "wipe all caches" reading of §3.5, surfaced for approval: the card holds zero personal data, and wiping it would remove the safety net at exactly the moment a man walks away from the app. If the operator prefers the literal wipe, it is a one-line change.

## What account deletion (s24) wipes

Everything logout wipes, **plus** an attempt to unregister the service worker and clear all Cache Storage on the confirming device (the crisis card included — the man asked us to leave nothing). Server-side cascade runs per NODE C3. Honesty note: we can only clear the device the deletion is confirmed on; other signed-in devices clear on their next (failed) session check — listed as a limitation, not hidden.

## Load-shedding / offline behaviour

The card renders from cache on **any** doubt — network error, timeout (every fetch has an explicit timeout), `navigator.onLine` never trusted on the crisis path (CLAUDE.md §7). Check-ins and consent queue locally and sync when connectivity returns; no polling loops (§9).
