# Crisis and security: status (30 Nov 2026, ~08:30 UTC, cloud session)
**Gate results (all hit the monthly spend cap mid-run, 29 Nov ~22:00 UTC: NOT COMPLETE, and BLOCK on what ran):**
- L323 (wip/ff-sw-proxy de4e449): 9/9 lenses, critic cut. 4 blockers, 12 majors (skeptics partly cut). BLOCK.
- L324 (same): 9/9 lenses, skeptics/critic cut. 16 blockers, 15 majors, incl. a confirmed blocker: "Yes" back-dates his one-time consent to his first tap. BLOCK.
- L326 (same): 8/9 lenses. 8 blockers, 21 majors (e.g. last-resort text has no tel: links: done in L328). BLOCK.
- Staff unit (wip/staff-deny-default b23656a): 2/9 lenses only. 5 majors (29 Nov answers not in operator/; console ignores members' refusals). NOT COMPLETE.
**Proofs:** L322 ALL CHECKS HELD (wip/l322-final 72c721b); L328 ALL CHECKS HELD (wip/l328-sw-fallback 5f805a1). O6 browser specs green Chromium+Firefox (wip/o6-queue-alert-3 1d3bb65). Staff e2e: Chromium green; Firefox 21/29 FAILED (investigating).
**Ready for Integration:** nothing gated clean yet.
**Now:** fixing the gate findings (L324 blocker first), then full re-gates one at a time.
**For the operator (via supervisor):** should the security console also watch MEMBERS' refused staff-page attempts (today it watches staff accounts only, so the likeliest prober is never flagged)?
