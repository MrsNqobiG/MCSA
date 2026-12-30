# POPIA s22 breach notice — TEMPLATE ⟦LAWYER-UNSIGNED⟧

*S6 (Amendment 01 §4b, approved by the operator 10 Nov 2026). The build made the frame: the headings a notice needs and where each fact comes from in the app. **The lawyer drafts the wording.** Nothing below is legal text, and nothing here decides whether a breach happened. A person decides that, and a person sends any notice (`docs/runbooks/breach.md`). This is a reasoned engineering reading, not legal advice.*

**Status:** UNSIGNED. Do not send anything built from this frame until the lawyer has written the wording and the operator has approved it.

## Where each fact comes from

| The notice needs | Where the app keeps it | Who checks it |
|---|---|---|
| When it was found | The monitor's evidence pack: its opened time and alert history (`monitor.evidence_packs`). For a leaked key there is no pack: the time in the private record (`docs/runbooks/breach.md`, "If an encryption key leaked"), never the opened time of a pack that a run of the key tool opened | The operator |
| What happened, in plain words | The security console timeline (`/admin/security`, S4 templates: what happened, what was touched, what is still safe, what to do next) | The operator, then the lawyer |
| What was touched | The audit log for the range, exported and verified (`/admin/security` → evidence export; `node tools/verify-evidence.mjs <file>`) | The security reviewer |
| Whose information may be affected | **Not produced by the app.** Working out who was affected from the audit log means re-identifying accounts. That is a two-person step (AD-02), not built. For a leaked key: everybody the breach page tells you to count, staff and people who have left too. | The Information Officer, with the lawyer |
| What was done to contain it | Lockdown records (S5) and holds (AD-18), with times and the two admins' reasons | The operator |
| What the person can do to protect themself | ⟦LAWYER drafts⟧ | The lawyer |
| The responsible party and the Information Officer | Copied verbatim from the consent screen's notice (CLAUDE.md §5): no new wording | The operator |

## Headings, wording to come

1. ⟦LAWYER drafts: to the Information Regulator⟧
2. ⟦LAWYER drafts: to the people affected, if they can be identified⟧
3. ⟦LAWYER drafts: what happened⟧
4. ⟦LAWYER drafts: what information may be affected⟧
5. ⟦LAWYER drafts: what we have done⟧
6. ⟦LAWYER drafts: what you can do⟧
7. ⟦LAWYER drafts: how to contact us, and the right to complain to the Information Regulator⟧

## Open, for the lawyer

- Can the exported evidence file go to the police as it is? It carries pseudonymous account ids and staff's typed reasons. If not, what must be removed first?
- How long must evidence files and lockdown records be kept?
- Whether a lockdown triggered by the fixed rule (no person yet) changes the s22 timing.
