# Crisis and security: status (30 Nov 2026, ~13:30 UTC, cloud session)
**For the supervisor / operator**
1. L324 changed back to the APPROVED storage rule (its full gate, all lenses, found the keep-until-he-answers design broke Gate 0.5 row 13 without approval): the kept copy is deleted once our server answers; he is taken to help and asked there and then; not asked again later. Nothing to approve now; the earlier question about a maximum age is withdrawn.
2. Still open for the operator: (a) wording for a refused help request the phone could NOT save; (b) /help's stale-while-revalidate=2592000 (an old card can show once more within 30 days after the 24 h): keep or drop?; (c) should the security console also watch MEMBERS' refused staff-page attempts?
3. The worker's last-resort page and staff fallback pages carry crisis wording written by the build: listed for the operator + a clinician (HONESTY_REPORT §5).
**Full gates run today (no spend cap hit), all BLOCK, all fixed, re-gates owed:** L324 (wip/ff-sw-proxy 6918b02, L392); L323+L326+L328 (wip/l326-gate-fixes a3b7004, L393).
**Gating now:** staff unit (wip/staff-deny-default 524d75c); L381+L391 deletion + ticket close (wip/delete-keeps-ticket 27fd366).
**Proofs:** L324 proof running; then L326, L323 on the fixes branch. Done earlier: L322, L328 ALL CHECKS HELD.
**Ready for Integration:** nothing gated clean yet.
