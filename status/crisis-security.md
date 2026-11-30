# Crisis and security: status (30 Nov 2026, ~11:30 UTC, cloud session)
**For the supervisor / operator**
1. s24 + ticket lifecycle (Screens' gate 4): fixed twice over. L381 (wip/delete-keeps-ticket): deletion no longer waits on open tickets (kept unlinked). L391 (same branch, 27fd366): an expert can close a ticket after first contact; s24 purge test passes. Closing's meaning/outcome words: CLINICIAN-UNSIGNED.
2. Operator decisions wanted: (a) L324 keeps a refused help request on the phone until he answers: departs from Gate 0.5 row 13; approve it and a maximum age (placeholder 24 h)? (b) wording for a refused help request the phone could NOT save (today: as before L324). (c) /help also carries stale-while-revalidate=2592000: an old card can show once more within 30 days after the 24 h; keep or drop? (d) should the security console watch MEMBERS' refused staff-page attempts?
**Gates (29 Nov, all cut by the spend cap, BLOCK on what ran) -> fixed 30 Nov, re-gates owed:**
- L324 (wip/ff-sw-proxy 9cf5de5): consent back-dated to first tap (confirmed blocker) and 8 more fixed. Proof re-running.
- L323 + L326 (wip/l326-gate-fixes 49c6d37, L328 merged in): all blockers/majors fixed (L389).
- Staff unit (wip/staff-deny-default 524d75c): website look wired (Screens' J6); 2-lens gate findings fixed (L390). e2e: Chromium 80/80, Firefox staff specs 7/7.
**Proven:** L322 (wip/l322-final), L328, O6 browser specs (Chromium+Firefox).
**Next:** L324 proof result; then full re-gates one at a time: L324, L323+L326, staff, L379, L381+L391, L385, L382, L322.
