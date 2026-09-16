# Gate 0.6 — AGE_POLICY

**Decided by the operator, 16 September 2026: `AGE_POLICY = 18_PLUS`.**

- Shipped as config (`AGE_POLICY` env var, validated at startup); the app **refuses to start** without a value — the mechanism survives the decision, per CLAUDE.md §3.6.
- Under `18_PLUS`: sign-up carries an 18+ attestation and **no DOB is collected** (s10 minimality — see `04-signin-recovery-design.md`); the NODE A2 minor path and NODE A11 age-based DM constraints exist in code but are dormant.
- Widening to `INCLUDE_16_17` is **not** an engineering toggle: it requires the ethics/lawyer sign-off on minors' lawful basis (MDR; CLAUDE.md Appendix #1) plus the safeguarding-lead-defined DM constraints, and re-opens this gate item.
