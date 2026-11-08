# Correction notice: overclaims in three docs (fix register F7), 19 Oct 2026

Where these lines appear, read them as corrected below. The originals are kept unchanged.

| Doc | Line as written | Corrected |
|---|---|---|
| `claude/MCSA_Intelligence_Platform_Strategy_v1.md` §4 | "…an audit chain, and now pseudonymised audit events." | Pseudonymised audit events are **not built** (Consolidation B1: the audit actor is the raw account ID; fix P1-03 pending). Say "an audit chain; pseudonymised audit events planned". |
| `claude/MCSA_Intelligence_Platform_Strategy_v1.md` §5 | "3. First intelligence product · Sponsor dashboards" | The Master Prompt (Q73) puts the "State of SA Men" report first. Follow Q73. |
| `claude/MCSA_APS_Security_Lessons_v1.md` (one-line pitch) | "per-record keys, rotation, threshold-held master keys and post-quantum transport" | **Not built** and partly gated (per-man keys are DO NOT BUILD until the lawyer rules). Don't use this line with judges. Pitch only what is built: separate stores, AES-256-GCM on clinical fields, the hash-chained audit log, passkeys for staff. |
| `claude/MCSA_Consolidation_v1.md` Part 5 | "built to be the national layer" | "A feeder that works with the existing national systems" (per Competing Technologies). |
| `claude/MCSA_Consumer_Context_v1.md` | "in-app voice calls … [BUILT on the man's side]" | Voice calls come **later** (a provider is a new-dependency stop). |
