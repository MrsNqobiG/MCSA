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
| **Offline session hint** (added L309, 10 Nov 2026, by the operator's 10 Nov decision "Yes, build it", recorded in `operator/OPERATOR_ANSWERS_2026-11-08.md`) | The same IndexedDB database as the queue: an HMAC-SHA-256 tag of his handle under a **non-extractable** key kept beside it. Written when the session check says he is signed in; deleted when it says nobody is; gone with the queue at log-out, deletion and wipe | Tag only (no handle, no secret) | With no signal at start-up the session check fails, and his "I'm not safe" was lost. The hint lets the phone keep that one request (encrypted, as above), after he answers the in-the-moment question (his switch is unknown offline). It is never the session: the cookie stays httpOnly, and the server checks the session, `queuedBy` and consent when the request arrives. The tag lets the flush match the request to the man who signs in later (another man's sign-in deletes it, L94). |
| Language choice, reduced-motion pref | localStorage | No | Non-personal conveniences |
| Session | httpOnly cookie only | n/a | Never in JS-readable storage |
| **His journal and unsaved journal drafts, goals and Plan notes, look-back days, finished lessons, solo challenges and which tools helped** (row added 22 Dec 2026, F16; ⟦OPERATOR TO CONFIRM⟧: it records what later operator decisions ask for, chiefly 25 Oct "Answers feed: his own on-phone insights") | IndexedDB, one database each (`src/lib/private-store.js`), AES-GCM under a **non-extractable** key; never sent; gone at log-out, deletion and wipe | Yes | He wrote or tapped them for himself. **Not kept:** how he feels after a tool (1 to 5), his note there, and anything opened from the heavy-day card. |
| **His inbox as last seen, and messages, deletes and the read-receipts switch made with no signal** (row added 22 Dec 2026, F20; ⟦OPERATOR TO CONFIRM⟧: it records the screen list's A19 "last-seen list encrypted; new messages queue" and the decision on Q51) | IndexedDB `mcsa-messages` (`src/lib/message-store.ts`), plus one localStorage flag (`mcsa.messages.off.v1`: "a receipts-off waits", no name, no words), AES-GCM under a **non-extractable** key; each waiting item goes to the server once and leaves the phone; the other man's words are kept only as the last line of each conversation, never the conversation itself; gone at log-out, deletion and wipe, and when another man's inbox opens on this phone | Yes | So he can see who he is talking to and write with no signal |
| **That he opened Help before joining** (row added 22 Dec 2026, F22; ⟦OPERATOR TO CONFIRM⟧) | Session storage, for that browser tab only: `mcsa.quiet` = 1, a word that says nothing; removed once he has joined or the tab closes | Yes | So nobody cheers at a man who came for help |
| **A scene picked before he joined** (row added 22 Dec 2026, F26; ⟦OPERATOR TO CONFIRM⟧) | `mcsa.avatar-scene.v1`, one of ten names, in this browser's storage. It goes when he saves a scene to his account, and at log-out | No | So a visitor's pick is offered again after he joins (ON-13) |
| **"Not now" to the home-screen offer** (row added 22 Dec 2026, F29; ⟦OPERATOR TO CONFIRM⟧) | `mcsa.install.v1`, the time he said it, in this browser's storage; not about him. After 30 days it no longer counts (a stand-in) | No | So he is not asked again on every visit (ON-01) |
| **That this phone once kept the help card** (row added 22 Dec 2026, F24; ⟦OPERATOR TO CONFIRM⟧) | `mcsa.kept.v1`, 1 or 0, not encrypted; the same on every phone, so it says nothing about him. Closing the bar removes it | No | So he can be told when his phone has cleared the card (N83) |

**Default no** for everything else — specifically: no clinical values beyond the sync queue, no unsent DM drafts persisted (only a message he pressed Send on, row above), no analytics buffering with identifiers, no location anything.

## What logout wipes

Everything user-linked: session cookie (server-side invalidation), the encrypted queue + its key, localStorage prefs, any per-user SW caches. **Kept: the crisis card cache and app shell.** This is a deliberate deviation from a literal "wipe all caches" reading of §3.5, surfaced for approval: the card holds zero personal data, and wiping it would remove the safety net at exactly the moment a man walks away from the app. If the operator prefers the literal wipe, it is a one-line change.

## What account deletion (s24) wipes

Everything logout wipes, **plus** an attempt to unregister the service worker and clear all Cache Storage on the confirming device (the crisis card included — the man asked us to leave nothing). Server-side cascade runs per NODE C3. Honesty note: we can only clear the device the deletion is confirmed on; other signed-in devices clear on their next (failed) session check — listed as a limitation, not hidden.

## Load-shedding / offline behaviour

The card renders from cache on **any** doubt — network error, timeout (every fetch has an explicit timeout), `navigator.onLine` never trusted on the crisis path (CLAUDE.md §7). Check-ins and consent queue locally and sync when connectivity returns; no polling loops (§9).
