# Gate 0.3 — Screen × data × store matrix

Derived from `docs/converted/MCSA_Data-Lifecycle.md` types 1–10 ("[DL t·N]") — not invented. Where the doc is silent the cell says `⟦NEEDS-SOURCE⟧` (CLAUDE.md §3.3). Stores: **OP** identified operational · **CL** clinical (field-level AES-256-GCM) · **AN** de-identified analytics · **AU** append-only hash-chained audit · **CH** WhatsApp channel state. AU receives *events, never health content* for every row below [DL cross-cutting]; that column is only noted where something beyond the default happens.

| Screen(s) | Data captured | Store | POPIA hook | Who can read |
|---|---|---|---|---|
| A0 Landing | none (cached, data-light) [DL t1.1] | — | s10 minimality | — |
| Sign-in (new, 04) | handle, argon2 hash, recovery-code hash, 18+ attestation | OP | s11, s13, s10 [DL t1] | account owner; deny-by-default admin |
| A1 Role fork / E1 | chosen role; expert enters PENDING | OP | s10 [DL t7] | self; verification staff |
| A2 / A2b Consent | per-purpose opt-ins + timestamp + wording version; withdrawals | OP (+ AU event) | s11, s17–18; burden of proof ours [DL t3] | self; least-privilege staff; tamper-evident in AU |
| A3 Avatar builder / A14 Profile | avatar recipe (enumerated), aspiration token | OP | consented personal, not free data [DL t2] | app render; self edit/delete at will |
| A4 Home feed | reads posts; **no engagement signals collected** [DL t10.1] | — (reads OP content) | s10 deliberate minimisation | — |
| A5 Composer | post text; lexicon pre-sort flag; possible crisis ticket | content → OP; ticket → CL | s26/s27 if distress [DL t5] | public sees published posts; tickets deny-by-default + MFA on-call |
| A6 Sticker overlay / reactions | sticker/reaction choice (named, additive) | OP | ordinary personal [DL t5, NODE A9] | public on the post |
| A7 Crisis routing / A8 Help | **help path: no account, no data, no server** [DL t6.1]; self-raised ticket only if signed in and escalated | CL (ticket only) | s26; never reused (s15) [DL t6] | on-call experts (MFA, logged, first-to-claim) |
| A9 Check-in overlay | one mood value; acute-distress signal → NODE A7 | CL | s26 special [DL t4] | **not readable by product/marketing at all** [DL t4.5]; clinician-governed |
| A10 Room / A11 Discovery | room membership (health-adjacent!), room posts | OP; membership **never to AN unless de-identified** | s26-adjacent [DL t4/t5; CLAUDE.md §2] | room members; membership walled from analytics |
| A12 Rally | rally request, comments, timing state | OP (as posts) | [DL t5] | room/feed audience — ⟦NEEDS-SOURCE: rally-specific data rules; DL is silent⟧ |
| A13 Map | province-level presence dots | ⟦NEEDS-SOURCE: DL silent on map data; must be aggregate/de-identified (AN) or synthetic — never per-user location; no geolocation permission (CLAUDE.md §4 headers)⟧ | s10 | — |
| A16 Search | query text | ⟦NEEDS-SOURCE: DL silent; recommend session-only, never persisted to AN un-de-identified⟧ | s10 | — |
| A17 Saved | saved-item refs | OP | ordinary [DL t2-like] | self only — ⟦NEEDS-SOURCE: DL silent⟧ |
| A19/A20/A21 DMs | message text + metadata; report events | OP (encrypted at rest, strict access) — **never merged to any profile/recommender** | safeguarding load [DL t8] | participants only; human review on report; **no AI scanning** |
| A22–A24 Experts/booking | presenting issue (specific consent), booking | CL/OP boundary, walled from AN | s26/s27 [DL t7] | matching rules server-side; the matched expert |
| A25 Grootman | mentorship pairing state — §12.6 stop before build | OP | [DL silent — ⟦NEEDS-SOURCE⟧; NODE A14 vetting = safeguarding-lead item] | mentor + mentee; crisis → A7 path |
| A26 Notifications | notification records | OP | s10 | self |
| L1/L2 Learn | module downloads, progress (`lessonDone`) | OP; topic-level progress is wellbeing-adjacent → **not to AN identified** | s10 [DL t9 analogy] | self |
| S1/S2 Settings & Privacy | s23 access requests, s24 deletion requests, consent view | OP + AU; deletion cascades via provenance behind eligibility check | s23, s24, s13 [DL t1.6, C3] | self; deletion is a logged privileged operation |
| E2/E3 Credentials | uploaded credential files, verification decision | credential area of OP (access-controlled) [DL t7] | sensitive identity | verification staff (human, logged); pending expert reaches **no** user content |
| E4/E5 Expert surfaces | claim actions, session threads | CL (ticket state) + OP (threads per t8) | s26 [DL t6/t8] | that expert + participants; MFA on verified role |
| D1–D3 Moderator | reports, queue decisions; **abuse queue ≠ distress queue** | OP (enforcement) / CL (distress disclosures) — enforcement logic never touches distress content | [DL t5.3] | moderators (RBAC); privileged views hit C1 justification checkpoints |
| (no screen) Analytics | de-identified usage events only, de-identified **at capture**, provable via provenance | AN | s1/s6 outside POPIA if genuine [DL t10] | broader analytical access, re-identification prevented |
| (no screen) WhatsApp opt-in | opt-in state only; **no FK to any other store, ever** | CH | [CLAUDE.md §2; ⟦NEEDS-SOURCE: awaiting Build Plan channel spec⟧] | channel worker only |

## Provenance & audit defaults (every row)

Every record carries `source, captured_at, derived_from, pipeline_version` [DL accountability]. Every privileged read of CL asks "why" and logs it (NODE C1); single-field decryption is normal, bulk trips an alert (C2); s24 deletion cascades through `derived_from` behind the eligibility check (C3, `[legal-defined]`).

## Open cells summary

`⟦NEEDS-SOURCE⟧` count: **7** (rally data rules, map data source, search persistence, saved-items type, grootman pairing data, WhatsApp channel spec, plus retention durations for CL/DM/recording data which DL itself marks OPEN for clinician + lawyer). These become config/placeholder in the build and appear in every milestone report.
