# MCSA feature walkthrough: premortem and blind spots (v1, started 5 Oct 2026)

**Method:** see the chat checkpoint.
- 18 units, riskiest first; legal, regulatory, compliance, systems safety, cybersecurity and functional blind spots come first in each unit.
- **H1** = lost or disqualified at the competition (Dec 2026). **H2** = a man harmed, or the pilot shut down, within 12 months.
- Likelihood is L/M/H; severity is L/M/H/Critical.
- **Source:** the repo copy staged on 4 Oct, whose `BUILD_LEDGER.md` and `SESSION_STATE.md` matched the laptop's by size then. Anything committed since is unseen.

**Order:** U3 → U4 → U17 → U13 → U15 → U2 → U9 → U8 → U14 → U7 → U12 → U16 → U1 → U6 → U10 → U5 → U11 → U18.

---

## U3 · Crisis spine
**What exists:**
- **Built:**
  - the offline, zero-JS crisis card (6 lines from `crisis-lines.json`, plus a GBV row from config);
  - Tier-1 raise → broadcast → atomic first claim → 120 s timeout → fallback;
  - a 600 s claim lease;
  - a sweep every 30 s;
  - model-checked (fast-check plus Alloy) and STPA-traced.
- **Designed, not built:**
  - F-009 retry (P1-01);
  - the F-011 thread (P2-00);
  - "May we help you?" (P2-06);
  - flood defence (P1-23).

### The single worst plausible story
**A Tier-1 ticket at 02:00 reaches nobody.**
- The broadcast is only a database row plus an audit event (`triage.ts:59–62`).
- Pros see it only if they have `/expert` open and press "Check for new tickets" (`expert/+page.svelte:58`). The design is deliberately "no client polling — data-cost respect" (`triage.ts:141`).
- Monitor detectors marked `"severity": "page"` (`tier1_unclaimed`, `fallback_fired`, `roster_empty`; `monitor.v0.json`) write to `monitor.alerts` "and to the whitelisted logger" (`monitor.ts:14`). **No one is actually paged.** There is no push, SMS, email or call library in `src` or `package.json`.
- STPA has **no unsafe-control action for "alert an on-call human"** (UCA-1 to UCA-20).
- **Mitigation that exists:** at Tier 1 the card shows the numbers immediately, so he isn't left with nothing.
- H2 · L: **High** (certain without a watcher) · S: **Critical**.
- *Warning sign:* `tier1_unclaimed` incidents with no human response.
- *Prevention:* NEW. A content-free staff alert channel (web push to staff devices, SMS or voice; §12.2/§12.3), plus STPA **UCA-21 "alert on-call human"** with a guard test, plus a staffed 24/7 rota (Q81).
- *Owner:* operator (provider and rota); Claude Code (STPA, implementation).

### Other failure stories
| # | Story | H | L | S | Early warning | Prevention | Owner |
|---|---|---|---|---|---|---|---|
| 2 | **A number is wrong or dead.** None of the 7 has been dialled by a human (HONESTY_REPORT §1.3). 10111 and 10177 were not verified at a primary source (`MCSA_Citation_Verification_v1.md`). The Cipla label was already wrong once | H1+H2 | M | Critical | None until a man dials | P0-04 dial, **plus a re-dial cadence** (NEW: monthly?) | Operator |
| 3 | **His request is lost on a bad link.** The ticket is sent once with no retry (STPA UCA-4 **OPEN**) | H2 | H | High | Client-side failures; `help_path_client_failure` | P1-01 (approved, not built) | Claude Code |
| 4 | **Claimed, but nobody can reach him.** Without `crisis_features` consent the ticket is **anonymous**: `raisedBy: identified ? … : null` (`api/crisis/tickets/+server.ts`). §N makes every consent toggle **start off**, so most tickets will be anonymous, and F-011's thread then has no one to attach to | H2 | H | Critical | High share of tickets with `raised_by` null | NEW: the ticket ID returned to his device acts as a **device-held capability**, so that phone (only) can open the thread without identifying him. Explain crisis features plainly on the consent screen. Lawyer checks | Operator decision, then Claude Code |
| 5 | **A scripted flood buries real tickets.** The route has "DELIBERATELY NO RATE LIMITER" and accepts up to 5,000 characters of free text, unauthenticated, into the clinical store | H2 | M→H | Critical | Ticket-rate spikes against `monitor.baselines` | P1-23 (proposal first) | Claude Code + operator |
| 6 | **Tickets never end, so deletion is blocked forever.** "No code path closes a ticket" (lifecycle `knownGap`; UCA-20 **OPEN**). `retention.v0.json` holds deletion while a crisis ticket is open (`openCrisisTicket: true`), so **anyone who ever raised an identified ticket can never be deleted** (POPIA s24) | H2 | H | High | Deletion requests stuck "held" | Clinician defines "resolved"; build close and resolve; the lawyer reviews the hold | Clinician, lawyer, Claude Code |
| 7 | **One small machine** (`shared-cpu-1x`, 512 MB, `min_machines_running = 1`). A deploy or crash stops ticket intake and the sweep. The card survives offline | H2 | M | High | Health-check failures | The second machine is budgeted in the TIA draft; alert on `/api/health` | Operator |

### Blind spots by category
- **Legal:**
  - Who is liable when a pro claims an anonymous ticket and loses contact?
  - What duty arises once claimed?
  - What does the screen promise him while no one has claimed? (UCA-10 guards "help is coming" claims.)
- **Regulatory:**
  - The words "triage" and "tier" (Q93 rename pending; SAHPRA).
  - Automatic tiering from `sourceDefaults` decides priority. Is that a POPIA s71 automated decision? (Lawyer.)
  - HPCSA telehealth rules for contacting a man through the app. (Clinician and lawyer.)
- **Compliance:**
  - Anonymous free text can still identify him ("I'm at 12 Main St"). That's special personal information stored without consent: what's the lawful basis? (Lawyer.)
  - The never-closing hold (story 6).
  - Clinical-record retention (HPCSA) against our 30-day deletion.
- **Systems safety:** no human alerting (worst story); the sweep runs only in-process; every time value is unsigned (120 s, 600 s, "heavy").
- **Cybersecurity:** flooding (story 5); expert takeover leading to crisis content (passkeys and the logged reason exist).
- **Functional:**
  - no close or resolve;
  - **no "I'm OK now" for him to cancel**;
  - no outcome recorded for tickets (F-008 covers posts);
  - no hand-over note between pros at shift change.

### Edge users (M7)
| User | Covered? |
|---|---|
| Blind | Partly: `tel:` links pass the axe checks; **no TalkBack pass** |
| Deaf | **Partly:** SADAG WhatsApp (text) is on the card. **Police (10111) and Ambulance (10177) are voice-only, so there's no text route to emergency services.** A text emergency option needs verifying and adding (numbers only from verified sources, never from memory) |
| Paralysed (voice or switch) | **Untested** |
| Shared phone | Partly: quick exit and leave-no-trace are designed, not built |
| No data or airtime | Partly: the card works offline; **calls still need airtime**, and "free" 0800 calls were charged on at least one network in a 2021 test; Please Call Me isn't built |
| Low literacy or non-English | **Weak:** only the `need`/`help` strings exist in isiZulu and isiXhosa; Setswana and Afrikaans have none |
| Under 18 | The card serves anyone without an account (good), but **no children's helpline is on the card** (to verify and add from a primary source) |
| Abuser | A GBV row exists; the reporting and flood abuse paths are story 5 |
| AI agent | Story 5 |
| Staff under pressure | Alone at night, no backup alert, 600 s lease; vicarious trauma (§R moderator wellbeing; extend to pros) |

### Operator decisions on U3 (5 Oct 2026)
- **Staff alerting, all four layers:** content-free web push to staff phones; an SMS backup; an automated voice call for the backup roster; and escalation to the clinical lead and the operator if fallback goes unclaimed. SMS and voice are paid providers (§12.2/§12.3). Push, SMS and calls never carry his words.
- **Anonymous reach-back, both:** a device-held capability (his phone alone can open the reply thread) **and** a one-tap "let a pro reply to you here" offer when he asks for help. The lawyer checks.
- **Fixes approved:**
  - "I'm OK now", plus closing tickets (the clinician defines "resolved"; this unblocks deletion);
  - a text route to emergency services (verified source only);
  - a children's helpline on the card (verified source only);
  - a second server.
- **Number checks (revised 5 Oct; supersedes "monthly re-dial"):**
  - **daily** automated comparison against each organisation's published source;
  - a content-free **"this number didn't work"** button on the card;
  - a **human re-dial monthly, and immediately on any alert**;
  - ask SADAG and LifeLine for a test-call protocol;
  - **10111 and 10177 are never dialled**, only checked against official sources.

**Ledger:** U3 frozen (local checks M1–M7 passed; 18 repo facts re-grepped).


---

## U4 · Distress pre-sort and review queue
**What exists:**
- **Built:**
  - `lexicon.js` plain substring matching, shared by the server and the composer card;
  - `lexicon.v1.json` (CLINICIAN-UNSIGNED): `distress` (9 English terms from the mock-up), plus `gbv_experiencing`, `gbv_witness` and `gbv_own_behaviour` (6 each; `legalOpen` on own behaviour). isiXhosa and isiZulu are `⟦NEEDS-SOURCE⟧`;
  - a hit creates one `clinical.review_items` row;
  - `/review` shows open items, oldest first, `LIMIT 50`. Its only action is "reviewed". A typed reason is required to open the queue.
- **Designed, not built:**
  - F-008 outcomes (P1-02);
  - per-item logging (P1-13);
  - rota-only access (P1-17).

### The single worst plausible story
**A man writes "I've sorted everything, my boys will be fine without me", and no human ever sees it.**
1. **Pre-sort only runs with his `crisis_features` consent** (`posts.ts`: `if (await hasConsent(input.accountId, 'crisis_features'))`). §N makes every toggle start off, so for most men **no pre-sort runs at all**.
2. Even with consent, the lexicon's own red team caught **44 of 91 synthetic positives (48%)**, with **0 caught** among indirect (0/17), SMS-style (0/16) and misspelt (0/9) posts (`docs/demo/redteam-presort.md`).
3. Even when caught, the item waits: no detector watches queue age, nobody is paged (see U3), and the only action is "reviewed".

- H2 · L: **High** · S: **Critical**.
- *Warning sign:* distress-queue intake far below what the community's posts suggest; the age of open items.
- *Prevention:* see the decisions; lexicon v2 from a clinician; F-008; a queue-age detector paged through P1-28.

### Other failure stories
| # | Story | H | L | S | Early warning | Prevention | Owner |
|---|---|---|---|---|---|---|---|
| 2 | **False positives exhaust reviewers.** 15 of 19 synthetic negatives were falsely matched. Fatigue sets in and real items get skimmed | H2 | M | High | Mostly "reviewed, nothing needed" | Clinician tuning; precision measured; reviewer workload metric | Clinician, Claude Code |
| 3 | **The wrong people see distress disclosures.** `REVIEWERS = ['moderator', 'expert', 'admin']`. **Admins can open the distress queue, contradicting the 3 Oct decision "admins: no clinical access by default"** (§A). Any verified expert can too (Q10 says rota only; P1-17 not built). Any non-empty reason passes. The view is logged per queue, not per item | H2 | M | High | `justification_clustering` detector (exists) | Remove `admin` (break-glass only); P1-17; P1-13; structured reasons | Claude Code |
| 4 | **The legal duty to report is unclear.** On `gbv_own_behaviour`, reviewers see "Offer help only. Take no other action. Escalate to the operator." If a man discloses harming a child, **some SA laws may impose reporting duties**, especially on registered professionals. *(Not verified this session; lawyer.)* "Escalate to the operator" sends it to an untrained person | H2 | M | Critical (legal) | Any `legal_open` item | **Lawyer opinion before any real user**; protocol escalates to the **clinical lead**, not the operator | Lawyer, clinician |
| 5 | **A distress DM is invisible by design.** DM bodies "never reach… the crisis layer"; only an on-phone nudge exists (`dm.ts`). The friend who receives "I can't do this anymore" has **no "I'm worried about him" path** | H2 | M | High | Reports on DMs mentioning worry | NEW peer-concern button | Operator decision |
| 6 | **Harmful replies pile onto a flagged post** ("just do it"). Replies are pre-sorted only for the *replier's* distress; protection depends on someone reporting | H2 | M | High | Reports on replies to flagged posts | NEW: hold replies to a flagged post for review (like rally "tiered") | Operator decision |
| 7 | **A post written offline is lost.** The offline queue covers only `/api/consent` and `/api/checkin` (`offline-queue.js`) | H2 | M | Medium | Composer send failures | Add posts to Bundle Sync (P2-08) with distress priority | Claude Code |

### Blind spots by category
- **Legal:**
  - reporting duties (story 4);
  - liability if a flagged post is "reviewed" and he later dies: no outcome record exists to show what was done (F-008).
- **Regulatory:**
  - "pre-sort" must never be presented as clinical detection;
  - **the Win Plan calls it "The AI pre-sort tested 44/91". It is the lexicon, not AI.** Fix that wording before any slide uses it (U17).
- **Compliance:**
  - running the pre-sort *without* consent would process inferred health information (POPIA s26/27);
  - a reviewer seeing `handle` plus body is special-information access, so per-item logging (P1-13) is needed for accountability.
- **Systems safety:**
  - recall of 48% (synthetic), 0% on indirect, SMS-style and misspelt posts;
  - no queue-age alert;
  - oldest-first with a cap of 50 hides the newest urgent item behind a backlog;
  - no category priority.
- **Cybersecurity:** fake distress posts from bot accounts bury the queue (§T anti-bot measures); a reviewer account takeover exposes disclosures (passkeys exist).
- **Functional:**
  - no outcomes (F-008);
  - no hand-off from the queue to a crisis ticket or a pro;
  - no SLA;
  - no reviewer notes;
  - "reviewed" can't be undone or audited for quality.

### Edge users (M7)
| User | Covered? |
|---|---|
| Blind | The composer card is readable; **no screen-reader pass** |
| Deaf | N/A (text) |
| Paralysed (voice dictation) | **Weak:** dictation produces misspellings, and misspelt recall is 0/9 |
| Shared phone | The help card shows on the device; leave-no-trace not built |
| No data | **Gap:** posts aren't queued offline (story 7) |
| Low literacy or non-English | **Weak:** SMS-style 0/16; isiXhosa and isiZulu terms `⟦NEEDS-SOURCE⟧`; Setswana and Afrikaans none |
| Under 18 | Accounts are 18+ (AGE_POLICY) |
| Abuser | `gbv_own_behaviour` routes to help; reporting duty open (story 4) |
| AI agent | Fake-distress floods; probation and rate limits (§M, §T) |
| Staff under pressure | GBV and suicide content; **no supervision or wellbeing for reviewers** (§R covers moderators; extend) |

### Operator decisions on U4 (5 Oct 2026)
- **Distress pre-sort:**
  - the word check runs **on his phone** (the shared `lexicon.js` already runs in the composer card);
  - on a hit, it asks **"Want someone to check on you?"**;
  - **one tap creates the review item with his consent**;
  - nothing reaches our server without his yes.
- **Fixes approved:**
  - queue-age alerts through the U3 staff alerting, sorted **most urgent first**, not oldest first;
  - an **"I'm worried about him" button**;
  - **replies to flagged posts held** for a moderator;
  - posts queued offline (distress first);
  - **word list v2** (clinician: SA idioms, SMS-style and misspelling folding as rules, four more languages from named sources; re-run the red team);
  - the **Win Plan wording fixed** (done 5 Oct).
- **Rally and worry button: keep both.** Rally = public brotherhood support on public posts. Worry button = private: it reaches a trained human, works for DMs, and never shows him publicly.
- **Admins removed from the distress queue**, break-glass only (confirms the 3 Oct §A decision).
- **"He may harm someone" disclosures:** escalate **moderator → clinical lead** (not the operator).
  - **Add mental-health nurses to the team** (operator).
  - Note: nurses are registered with the **SA Nursing Council (SANC)**, not the HPCSA, so verification needs a second register.
  - **The reporting-duty question still goes to the lawyer before any real user.** Escalation routing doesn't settle what the law requires.

**Ledger:** U4 frozen (local checks M1–M7 passed; 14 repo facts re-grepped; the queue-detector claim re-checked against every `reads` field).


---

## U17 · Governance and business
**What exists:**
- **The entry:** Applicant **CPUT**, Track 3, TRL 4.
- **Documents:**
  - the TIA pre-seed draft (submitted; revised budget unconfirmed);
  - a CPUT invention disclosure (in progress);
  - the breach runbook draft (`docs/runbooks/breach.md`).
- **People:** one builder, plus Hilda (family-medicine doctor, feedback only).
- **Not yet in place:** a named clinician, a lawyer, admins, moderators, 24/7 staffing.

### The two worst plausible stories
**H1, competition: disqualified after winning.** T&Cs s4.7 treats "a company, institution, university…" as **one Applicant with one entry**. Both our entry and the partner's name **CPUT**. The penalty includes disqualification "including after winner selection but prior to payment of Prize funds" (`MCSA_Competition_TandCs_Verified_v1.md`). You said you'd email the organisers; **I have no record of a written answer.**
- L: M · S: **Critical**.
- *Warning sign:* no written reply.
- *Prevention:* send it now and keep the reply. If there's a conflict, decide which entry stands.

**Strategic: MCSA's IP may belong to CPUT, not to you.** Under the **IPR-PFRD Act 51 of 2008**, "IP emanating from publicly financed R&D is owned by the recipient of said funding". Publicly financed includes funds from "a state agency", which would include **TIA** (Adams & Adams summary; read 5 Oct; lawyer to confirm). If TIA money flows through CPUT, MCSA's IP would likely be **CPUT's**. Then:
- your separate entity or data trust (Q72) can use it only through a **licence or a NIPMO-approved assignment**;
- transactions that breach the Act are "void ab initio";
- the "Amazon + AWS" and Rail vision rest on this;
- the competition prize is also paid to CPUT, which "decides allocation" (s10.33).

- L: H (if TIA funds it) · S: **Critical (long-term)**.
- *Warning sign:* any funding or IP paperwork signed before this is settled.
- *Prevention:*
  - **record your background IP now**: what existed before any public funding, with dates (concept June 2026; the git history; reduced to practice 21 Sep);
  - talk to CPUT's tech-transfer office **and an IP lawyer** before TIA funds land.
- *Owner:* operator, lawyer.

### Other failure stories
| # | Story | H | L | S | Early warning | Prevention | Owner |
|---|---|---|---|---|---|---|---|
| 3 | **The responsible party doesn't exist.** The consent notice names "Men's Conference SA NPC… Information Officer: privacy@mcsa.org.za" (`Phone.svelte:77`). The TIA draft budgets "CIPC registration: 325", which suggests it's **not registered yet**. An Information Officer may act only "after the responsible party has registered them with the Regulator" (POPIA s55(2), via MJK Inc). The breach runbook depends on a registered IO | H2 | H | High | No CIPC number, no IO registration | Decide the pilot's responsible party (CPUT? NPC?); register the IO; PAIA manual (lawyer) | Operator, lawyer |
| 4 | **No clinician has signed anything.** Every clinical config is `CLINICIAN-UNSIGNED`; production refuses unsigned rules (`CLINICAL_RULES_MODE`). The TIA plan says "No real user is involved before clinical and legal sign-off" | H1+H2 | H | Critical | Shortlist arrives with no named clinician | Name a clinical lead **plus mental-health nurses** (U4); sign with `tools/sign-clinical.mjs` | Operator |
| 5 | **24/7 human operations are unfunded** (Q81 budget open). Combined with no staff alerting (U3), the pilot can't be safe at night | H2 | H | Critical | An empty roster (`roster_empty` detector) | The human-ops model (Business Audit's "highest-value single analysis"); a partner helpline (Q46); staff alerting (P1-28) | Operator |
| 6 | **Research without ethics approval.** The "why did you say no" research (Q40), study tokens (§O) and the State of SA Men report need **ethics-committee approval** first. The TIA M0 deliverable "ethics application submitted" isn't done | H2 | M | High | Research features switched on before approval | Feature flags off until approval; CPUT REC application | Operator, CPUT |
| 7 | **Money.** The TIA reply is unknown. Personnel is 39.4% of the draft and "may be ineligible". The budget sits at exactly R1m with no contingency | H2 | M | High | No reply from Halimah | Follow up; a v5 budget with the avatar savings as contingency (offered) | Operator |
| 8 | **Key person.** One builder; the laptop can't run the database or browser tests; L84–L87 were unpushed (2 Oct) | H1+H2 | M | High | Unpushed commits; one person holds credentials | Push and merge; a documented handover (`HANDOVER.md` exists); a second person with access | Operator |
| 9 | **An overclaim fails due diligence** (s10.18 checks "Technology Readiness Level claims" and "Regulatory approvals"):<br>- untrue notice copy (P1-21);<br>- "none works on an empty prepaid balance";<br>- "AI pre-sort" (fixed 5 Oct);<br>- no intended-use statement (Q93) | H1 | M | High | Any claim without a linked proof | The proof pack (P0-08); intended-use statement and regulatory opinion (Q93) | Operator, lawyer |
| 10 | **Presentation not started.** No deck or video in the repo; the shortlist date is unknown | H1 | M | High | The shortlist notice arrives | A 10-slide deck, 2-page summary and demo video (Win Plan) | Operator |
| 11 | **No insurance.** Cyber and professional cover is budgeted in TIA (R23,255) but not in place | H2 | M | High | Pilot start date set without cover | Cover before any real user | Operator |

### Blind spots by category
- **Legal:**
  - s4.7;
  - IP ownership (IPR-PFRD);
  - contracts: pros as contractors, paid and volunteer moderators (Q62), grootmen and nurses;
  - liability allocation between CPUT, the NPC and the operator;
  - consent and **T&Cs for men** (do the app's terms of use exist?).
- **Regulatory:**
  - SAHPRA intended use (Q93 not done);
  - HPCSA (pros), **SANC (nurses)**;
  - the Information Regulator: IO registration, and **possibly prior authorisation (POPIA s57)** for special information and for unique identifiers linked across responsible parties (the Rail). Lawyer.
- **Compliance:**
  - the PAIA manual;
  - operator agreements (s21) with Fly, Anthropic, image and TTS providers;
  - ethics approval;
  - a PIA (Regulation 4 calls for a personal information impact assessment).
- **Systems safety:** human ops (story 5); clinical sign-off (story 4).
- **Cybersecurity:**
  - the breach runbook exists, but "No named Information Officer, no PIA, no operator agreements, no penetration test" (its own words);
  - **how do we notify a pseudonymous or anonymous man of a breach?** In-app on his next sign-in only; anonymous ticket raisers can't be reached.
- **Functional:** roles not filled: clinical lead, 2 admins, moderators, nurses, grootman coordinator.

### Edge users (M7)
Mostly N/A at the governance level, with two real ones:
- **Staff under pressure:** there's no supervision, debriefing or employee-assistance plan for the people doing crisis and GBV work. NEW.
- **Under 18:** the AGE_POLICY 18+ attestation is self-declared. Legally, what happens when a minor lies is a lawyer item.

### Operator decisions on U17 (5 Oct 2026)
- **s4.7:** operator says "ignore". He handles it himself; it is not tracked further in this walkthrough. The risk itself is unchanged and stays recorded above.
- **IP:**
  - **background-IP record drafted** (`MCSA_Background_IP_Record_DRAFT_v1.md`);
  - lawyer **later**, as funds allow;
  - CPUT's tech-transfer office is free to ask in the meantime (not ticked; noted once).
- **Responsible party:** the operator will ask his partner. A **reminder is scheduled for 6 Oct 2026, 08:45 SAST**.
- **Added to the plan:**
  - terms of use for men (lawyer drafts);
  - a staff wellbeing plan (supervision, debriefs, support for crisis and GBV work);
  - an ethics application to the CPUT research ethics committee before any research feature is switched on;
  - insurance (cyber and professional) before any real user.

**Ledger:** U17 frozen (local checks passed: T&Cs quote, TIA budget lines, `Phone.svelte:77`, the breach runbook quote, `HANDOVER.md` and `sign-clinical.mjs` exist).

### Update to U17 (6 Oct 2026, operator)
- **MCSA is a (Pty) Ltd. The operator and his partner are shareholders** (operator's statement).
- **Consequences:**
  - the app's notice text **"Men's Conference SA NPC" is wrong** and must name the registered (Pty) Ltd (fold into P1-21, the notice truth fix);
  - the natural **responsible party** for the pilot is the (Pty) Ltd, which **registers the Information Officer**. Confirm with the partner (the reminder was sent 6 Oct);
  - **IP:** a company can hold the founders' background IP only through a written assignment from the founders. The IPR-PFRD question for TIA-funded work remains (lawyer later);
  - **B-BBEE:** the EME level follows black ownership of the shares.


---

## U13 · Privacy rights and the consent layer
**What exists:**
- **Built:**
  - `rights.ts`: s23 export as one JSON file, and s24 deletion (request → sessions revoked → a 30-day grace → a purge with a hold check → cascade);
  - consent records with versioned wording;
  - one-tap withdrawal (`/api/consent`);
  - the privacy centre (S2) and settings (S1).
- **Designed, not built:**
  - the Permission Layer (`decide()`, receipts, access requests);
  - regulated forgetting (P2-16);
  - the sealed envelope (P2-19);
  - leave-no-trace (P2-10);
  - consent notes (P2-39).

### The single worst plausible story
**Someone picks up his unlocked phone, taps "Download your data", and reads everything, including his decrypted crisis messages and moods.**
- `GET /api/me/export` needs **only a session**. There's no re-entry of the passphrase and no passkey tap.
- `exportData` decrypts check-in moods and help-request text ("clinical fields are decrypted here for the data subject himself").
- The same person can also **delete his account** with `POST /api/me/delete` (`confirm: 'DELETE'`, no re-auth).
- On a shared phone, or with an abusive partner, this is the most likely privacy breach in the whole app.
- H2 · L: **M–H** · S: **Critical**.
- *Warning sign:* exports from a session he says he didn't make (not detectable today).
- *Prevention:* **re-authentication for export and deletion** (extends P1-06). Show the export **in-app** with a quick-exit option rather than as a downloaded file, and warn that a downloaded file stays on the phone.

### Other failure stories
| # | Story | H | L | S | Early warning | Prevention | Owner |
|---|---|---|---|---|---|---|---|
| 2 | **One man's deletion wipes other people's data and evidence.** Account deletion cascades: `dm_threads` (`a_id`/`b_id ON DELETE CASCADE`) removes **the whole conversation, including the other man's messages**. `bookings` cascade removes **the pro's booking records**. `reports` cascade removes reports he *filed*. Reports *about* him survive (`target_ref` is plain text, not a cascading key), **but the reported content is deleted** with his posts, and any sanction stored on his account row goes with it. **So an abuser can erase the evidence and his sanction by deleting and re-registering** (§M) | H2 | H | High | Reports and bookings disappearing after deletions | Delete *his* content, but keep the other party's copy and the moderation records, de-identified (lawyer: what must be kept, and how long) | Claude Code, lawyer |
| 3 | **The s23 export is incomplete.** It omits **DMs, bookings, notifications, reports he filed, lesson progress and rally requests**, and the access log is capped at 500 rows. s23 entitles him to a record of the personal information held | H2 | H | High | A request "where are my messages?" | Add every table holding his data; build an audit that fails when a new table with an `account_id` isn't covered | Claude Code |
| 4 | **Deletion is held forever.** The purge holds while any ticket `status <> 'closed'`, and nothing ever closes a ticket (U3, P2-42) | H2 | H | High | `subject.deletion_held` events | P2-42 (decided) | Claude Code, clinician |
| 5 | **Deleted data lives on in backups.** `DEPLOY.md` doesn't define backups or how long they're kept. POPIA s14(5) requires deletion that "prevents its reconstruction" | H2 | M | High | No written backup policy | A backup retention period, plus purge-on-restore (re-apply deletions after any restore) | Operator, Claude Code |
| 6 | **There's no way to correct data.** s24(1)(a) lets him ask for correction of inaccurate data. There's no correction route or request, only export, delete and avatar | H2 | M | Medium | Complaints | A "something's wrong" request on the privacy centre, routed to the Information Officer | Claude Code |
| 7 | **The notice promises things the system doesn't do** ("12 months… then delete", SA hosting, the wrong entity "NPC"). P1-21 is decided, not built | H1+H2 | H | High | — | P1-21 plus the registered (Pty) name | Claude Code, operator |
| 8 | **Someone asks for a man's data after his death** (family, police, a coroner). There's no process. A suicide makes this foreseeable | H2 | M | Critical (human) | The first such request arrives | A written process for next-of-kin, PAIA and law-enforcement requests; **lawyer and clinician** | Lawyer, operator |

### Blind spots by category
- **Legal:**
  - next-of-kin and law-enforcement requests (story 8);
  - what must be **kept** after deletion: moderation evidence, pros' records, financial records;
  - the PAIA manual (U17).
- **Regulatory:**
  - HPCSA record retention when a *pro* deletes his account (his patients' bookings cascade away);
  - the Information Regulator's s22 notification to people who can't be identified.
- **Compliance:**
  - export completeness (s23);
  - correction (s24(1)(a));
  - backups (s14(5));
  - **withdrawal of consent doesn't say what happens to data already processed.** The copy must be clear (s11(2)(b) "withdraw consent at any time").
- **Systems safety:** deleting a man with an active crisis relationship removes the thread the pro was using (F-011 thread). Who tells the pro?
- **Cybersecurity:**
  - export and delete without re-auth (worst story);
  - a 500-row access-log cap hides older access;
  - `audit.log` keeps the old account UUID plus ticket IDs. That's "meaningless" only if no backup or other store still maps them.
- **Functional:**
  - export is raw JSON, unreadable for most men;
  - no "what we hold about you" screen;
  - the consent-notes meaning is still unconfirmed (§V).

### Edge users (M7)
| User | Covered? |
|---|---|
| Blind | JSON is navigable but hard; **no readable in-app view** |
| Deaf | N/A (text) |
| Paralysed | Untested; the delete confirmation requires typing "DELETE" (voice control can do it) |
| Shared phone | **Worst story:** no re-auth; a download stays on the device |
| No data | Export and delete need a connection; the offline queue doesn't cover them (acceptable, but the copy must say so) |
| Low literacy or non-English | **JSON export is unreadable**; the notice exists in English only (5 strings translated app-wide) |
| Under 18 | If a minor lied about age, deletion is the remedy; that needs a "report an underage account" path (lawyer) |
| Abuser | **Deletes his history to evade sanctions** (story 2) |
| AI agent | A session-hijacking agent exports everything (worst story); exports are rate-limited to 5 per hour |
| Staff under pressure | The Information Officer gets requests with no process or templates |

**U13 local check:**
- 1 defect found and fixed (story 2 overstated: reports about him survive; the reported content and his sanctions don't).
- Re-verified:
  - export and delete check only `locals.session` (0 re-auth references);
  - the decrypt comment;
  - the `DELETE` literal;
  - the DM, bookings and reporter cascades (migrations 0020, 0017, 0013);
  - the export omits 7 tables (`dm_messages`, `dm_threads`, `bookings`, `notifications`, `reports`, `lesson_progress`, `rally_requests`) and has `LIMIT 500`;
  - the `status <> 'closed'` hold;
  - `DEPLOY.md` has 0 backup mentions;
  - no correction route under `/api/me` or `/api/profile` (only GET, export, delete, avatar).

### Operator decisions on U13 (6 Oct 2026)
- **Export and delete:**
  - **re-confirm identity first** (passphrase or passkey);
  - a **readable in-app "what we hold about you" view** with quick exit;
  - a **warning before any download** that the file stays on the phone.
- **Deletion and shared records: keep other people's copies, de-identified.**
  - His content goes.
  - The other man keeps his own side of a DM conversation.
  - The pro keeps de-identified booking records.
  - Moderation evidence is kept de-identified for a period the lawyer sets.
  - Sanctions survive re-registration only through §M's pattern review (no identity linkage).
- **Fixes approved:**
  - a complete export plus a build audit that fails when a new table holding his data isn't exported;
  - a correction request routed to the Information Officer;
  - a backup retention policy plus re-applying deletions after any restore;
  - a written process for next-of-kin and law-enforcement requests (lawyer plus clinician).

**Ledger:** U13 frozen (1 defect fixed in the local check; all facts re-verified).

