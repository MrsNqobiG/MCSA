# MCSA: AI as a helper for staff decisions. The organiser and the second opinion (proposal v1, 29 Oct 2026)

> **Status: BEST-ACHIEVED draft, not accepted.** Twelve review rounds ran (fixed checks, three independent prosecutors, three cold readers, two of them in grace rounds). The organiser half had no serious findings in its last three reviews. The second-opinion half (U5–U6) drew new serious findings in every round, and the fixes from the final round have not been re-reviewed. Read U5–U6 as a design direction with open problems, not a buildable spec.

## U1 Limits and the boundary

**What you asked (29 Oct):** AI as a servant that organises the information and suggests triage to moderators, grootmen and pros, with a person always making the call.

**Limits, read first:**
- **Nothing here is built or decided.** It is a proposal for you.
- **Checked against your laptop's `build/st5`** (latest commit b467b27, 20 Oct; checked 29 Oct). The doc was first drafted from a 2 Oct copy (01677ab). Since then only the service worker has changed in the code, schema, audits, test tools and test posts, so every field and check named here is the same on `build/st5`. The tables for the coordinator queues and "I'm worried" flags don't exist on `build/st5` either.
- **"Triage" means two things in MCSA.** On the crisis path it is the clinician-owned tier rules, which no AI may touch. For moderators it means sorting reports. This doc says "sorting" for the second.
- **Three binding rules decide where AI may go:**
  - «No AI, ML or classifier on the crisis path (LOCKED).»
  - «No AI on the help path, the A7 button, triage, tickets, the distress queue, check-ins or anything clinical.» (OPERATOR_AI_v1, 1 Oct)
  - «Any AI on men's data is opt-in, ethics-approved and lawyer-cleared.» (locked, 24 Oct)
- **One AI helper already exists:** the moderator assistant (L75, built 1 Oct). It suggests keep or remove for a reported post. It is off by default, and runs on synthetic posts only until the legal gate is signed. Its accuracy has not been measured yet.
- **A later decision put it on hold.** On 19 Oct you decided «**Moderator AI: none for now** (no cash, no resources)», to be revisited when funded and legally cleared. This proposal is that revisit. The organiser (U3) needs no AI, so it isn't affected. Any paid AI call, even on test posts, partly reopens it (G0).
  - **Neither condition is met.** It isn't funded, and it isn't legally cleared: the lawyer's gate (G5) comes only before real posts.
  - **Phases 1–2 (U6) would run paid AI on test posts before legal clearance.** That also departs from the demo rule «synthetic data only; avatars pre-made; AI spend $0».
  - **The cost of the tests hasn't been worked out.**

**The boundary, queue by queue:**

| # | Queue or place | Who works it | AI allowed? | Rules-only organiser? |
|---|---|---|---|---|
| B1 | Help path and crisis tickets | On-call pros | No (LOCKED) | Yes, display only; the decided order doesn't change |
| B2 | Distress queue (/review) | On-call rota | No (LOCKED) | Yes, display only |
| B3 | "I'm worried about him" flags | On-call pros | No (LOCKED) | Yes, display only |
| B4 | Check-ins | Not a staff queue; the heaviest check-in sends a content-free ticket to B1 | No (LOCKED) | No: nothing to organise |
| B5 | Held anger or harm-at-home posts (front of the moderator queue) | Moderators, then the on-call pro | No: «A post that the keyword pre-sort flags for distress or GBV is never sent to AI.» The word list misses many, so U5 adds a person's check before anything is sent | Yes |
| B6 | Reported posts (the rest of the reports queue) | Moderators | On hold since 19 Oct (G0). If reopened: a suggestion only (L75), behind the legal gate, and in this proposal only after a moderator's own call (U5) | Yes |
| B7 | Member and DM reports | Moderators | No: L75 never sends them (DMs are private) | Yes |
| B8 | Coordinator queues and mentor conversations | Coordinator, grootmen | No: «no AI processing of mentor conversations» | Yes, for the queues; grootman screens are a §12.6 design stop |
| B9 | Pros' bookings, care threads and anything clinical | Pros | No (OPERATOR_AI_v1, item 1) | Yes, bookings only |
| B10 | Spam bursts | Moderators | Not an LLM: near-duplicate detection (O4 in the AI Placement doc) may flag bursts for a person | Yes |

**What this means for your idea:** under today's rules the second opinion can only serve moderators, on B6.
- **Grootmen:** AI on their mentor conversations is barred. Any other grootman aid would go through the opt-in, ethics and lawyer rule and the grootman design stop.
- **Pros:** AI on clinical calls is barred, and a clinical second opinion would be a regulated medical device. (See G9 in U7.)
- **Rules-only help:** the organiser (U3) can serve moderators, the coordinator and pros' bookings now, without AI. Grootmen come after their §12.6 design stop.

**Words used here:**
- **AI / LLM:** a model that writes or judges text, like the one behind the moderator assistant. **ML** and **classifier:** any learned model that sorts things.
- **Synthetic posts:** made-up test posts. No real man's words.
- **Rules-only:** fixed rules written by people, which do the same thing every time. No learning, no judgement.
- **Silent test:** the AI's answer is recorded but nobody sees it.
- **Threshold:** the line you set in advance for "good enough", e.g. "no more than X wrong removals in 100".
- **Your own key:** your own paid account with the AI service. The app never holds it in code.
- **§12 stop:** a point where the build must wait for you, under the project's rules. **§12.6** is the one for grootman screens.
- **POPIA s71, s72, s21:** decisions made by machines, sending data out of South Africa, and contracts with the companies that process data for us.
- **SAHPRA, SaMD, Class A–D:** South Africa's regulator for medicines and medical devices; "software as a medical device"; its risk classes, where D is the highest.
- **B1–B10, G0–G13 (with G8a and G8b), U1–U8:** this doc's labels for queues, gates and sections.
- **The other four languages:** isiZulu, isiXhosa, Setswana and Afrikaans.

## U2 What the evidence says, and what it doesn't

Each source was opened on 29 Oct. None of them studied MCSA's situation (staff in a South African peer app getting AI suggestions), so every use below is an inference, and is labelled as one.

| Source | What it tested | What it found | How far it carries to MCSA |
|---|---|---|---|
| McBain et al., *Psychiatric Services*, published online September 2, 2025 (doi 10.1176/appi.ps.20250086) | 13 clinical experts rated 30 hypothetical suicide-related queries; ChatGPT, Claude, and Gemini each answered every query 100 times (9,000 answers) | At the extremes (very low and very high risk) the chatbots matched the experts. At the top level, «all three chatbots did not provide direct responses to any very-high-risk query», which was the right behaviour. In between they didn't: «LLM-based chatbots did not meaningfully distinguish intermediate risk levels» | **Inference.** It tested chatbots answering people, not suggestions to staff. It supports keeping AI off risk judgements, which is where the lock already stands |
| Goddard, doctoral thesis, City University London, 2012 | 26 NHS General Practitioners, 20 simulated prescribing scenarios, with advice correct 70% of the time | «The rate of AB, as measured by decision switches from correct pre advice, to incorrect post advice was 5.2% of all cases», «leading to a net improvement of 8%» ("AB" is automation bias: following the machine against your own right answer) | **Inference.** Doctors prescribing, not moderators. It shows both sides: advice helped overall, and it also turned some right answers wrong. That is why U5 has people decide first, and U6 measures both kinds of switch |
| SAHPRA MD08-2025/2026 (AI/ML-enabled medical devices) | Regulator's guidance | Software «intended to drive or influence clinical decisions directly» «will likely fall into Class C or D». «Mobile apps that meet the definition above are considered SaMD». It asks for safeguards «such as human oversight or fallback mechanisms» and says «AI/ML devices should undergo clinical evaluation» | **Direct for pros, not for moderators.** A second opinion for pros' clinical calls would very likely be a Class C or D device. The guidance says nothing about mental health, triage, or software that only organises information, so this needs a regulatory adviser (G9, G10) |
| POPIA s71, via Bowmans (6 August 2026; the Information Regulator's page failed to load) | A law firm's summary | No decision that has legal consequences for a person, or affects them to a substantial degree, if it is «based solely on the basis of the automated processing of personal information» to profile them. There are exceptions | **Secondary source.** L75 already treats every AI output as a suggestion a named person decides. A lawyer should confirm the wording at source (G5) |

## U3 The organiser, rules version (no AI)

**The idea:** "We just organise it a bit better for you." Most of that needs no AI. The organiser regroups and lays out information the staff member can already see, so the whole picture is on one card. It doesn't score, rank or judge a man. The one place it pre-fills anything is the coordinator's match note, and that only applies matching rules you already decided (Q43); he edits it. That's why it is allowed even on the crisis path: it decides nothing. It never changes the queue order you've already decided (crisis first, held anger or harm posts at the front of the moderator queue).

| Role and queue | What the card puts together | Where each field comes from (checked on `build/st5`; for the builder, you can skip this column) |
|---|---|---|
| **On-call pro: crisis tickets (B1)** | Where the ticket came from (composer, check-in, help, DM or manual); the tier set by the clinician-owned rules; whether he's likely reachable; status; who holds the claim and until when; time since it was raised and time left before the fallback; a timeline of what has happened (created, pre-sorted, broadcast, claimed, progress, claim lapsed, timed out, fallback, closed) | `clinical.crisis_tickets` (source, severity_tier, reachability, status, claimed_by, lease_until, created_at, timeout_at) and `clinical.ticket_events` (kind, at) |
| **On-call rota: distress queue (B2)** | Which word-list categories the pre-sort matched and which word-list version; whether a legal question is open; how long the item has waited | `clinical.review_items` where queue is 'distress' (categories, lexicon_version, legal_open, created_at, status) |
| **"I'm worried about him" flags (B3)** | Card design to come: the flags' table isn't built yet (not on `build/st5`). The same rules apply as for B1: display only, no order change, nothing about him beyond the flag itself | To be confirmed on `build/st5` |
| **Moderator: reports queue (B5–B7)** | For reported **posts** (B5–B6), all reports on the same post grouped into one card: how many, first and latest time, the room, each reporter's reason, whether the post is already hidden, and earlier decisions and notes on that same post. Member and DM reports (B7) stay one card per report, never grouped by the man reported | `operational.reports` (target_ref, reason, created_at, status, decision_note) and `operational.posts` (room_id, hidden). The room comes from the post, not from the report, because the report's room is optional and supplied by the reporter's phone |
| **Moderator: spam bursts (B10)** | The burst as one item (one tap holds it all, as decided), with the count and time span | `operational.reports` and posts; near-duplicate grouping later (O4) |
| **Coordinator (B8)** | Reports about grootmen first, then men waiting for a grootman (order decided, Q42); how long each has waited; the match note pre-filled with the rules matched (language, area, theme), which he edits (Q43) | The decisions record. These tables aren't built yet (not on `build/st5`), so fields are to be confirmed |
| **Pro: bookings (B9)** | Requests waiting for an answer first, then confirmed sessions by day and time; the mode (call, video or text); how long each request has waited | `operational.bookings` (status, mode, day, time, created_at) |
| **Grootman** | Not designed here: grootman features are a §12.6 design stop | — |

**What the card never shows:** anything from a man's check-ins, his journal, his mentor conversations, or a count of past reports *about him*. The last would be a profile of the man, not of the post.

**This waits for your yes (G12).** The organiser needs no AI, no AI spend and no legal gate. Building it is developer time. The crisis, distress and "I'm worried" cards also need a regulatory adviser to confirm they add no clinical decision support (G10).

## U4 The organiser with an AI summary: not now

**Where an AI summary could go:** only B6 (reported posts that aren't flagged for distress or GBV). Everywhere else the boundary table already says no.

**Why I advise against it for now:**
- **It would widen what leaves the country.** L75 sends a post's text only, nothing else. When it was built, the reporter's reason was deliberately left out because it is the reporter's own free text. A summary of "what reporters are saying", or of several posts together, would send more of men's words to an overseas AI provider. That needs the lawyer's cross-border answer (POPIA s72) and the opt-in rule above.
- **The rules organiser in U3 already gives most of the benefit.** Grouping, counts, times and earlier decisions on one card need no AI.
- **Nothing has been measured yet.** L75's accuracy hasn't been measured. Your rule «Accuracy is measured, never claimed» needs each AI feature measured before anyone relies on it. Starting a second one before the first has a result would double the unmeasured surface.

**When to revisit:** once phase 4 has run for the period set in G4, if moderators say the card still leaves them reading too much. Then it comes back to you as a decision, with the data-flow change spelled out.

## U5 The second opinion: design

**Where:** B6 only, building on the moderator assistant that already exists (L75). No new kind of AI.

**What it has to guarantee, before any design:**
1. A person looks at every post before any AI does.
2. Once anyone marks a post as distress or GBV, that **post** is never sent to the AI, whatever later reports say. "Anyone" means the word list, a moderator, or the second moderator. Two cases are **not solved here**, and both go into the G13 design:
   - **A post the word list flagged earlier.** That flag lives only on the distress side, which the AI code may not read. Re-running today's word list at send time, as the built code does, misses a post flagged under an older version of the list.
   - **A staff "I'm worried about him" flag on the author.** Moderators may see only that a flag exists, and the AI code may not read the distress side.

   Until both are solved, no phase that sends posts may start.
3. The moderator's screen still never touches the distress queue's store. The existing build check (`two-queues`) stays exactly as it is.
4. Posts in rooms marked sensitive are never sent.
5. Removing a threatening post is never delayed by waiting for the AI.
6. On real posts, only posts by men who opted in are sent.
7. Your "the choice is ultimately yours" and "you do need to check" show up on the screen, not only in the rules.
8. The AI gets exactly the version of the post the moderator judged. If the post was edited after the call, nothing is sent.

**A gap the boundary has to cover.** Today, posts are kept from the AI only if the word list flags them, and the word list misses a lot.
- On 23 Sep it was tested on the word-list test set: 110 synthetic posts, not yet reviewed by a clinician, 91 of which should have been flagged. It caught 44 of 91. That included 19 of 45 distress posts and none of the misspelt, SMS-style or indirect ones. It also wrongly flagged 15 of the 19 harmless posts.
- A misspelling-proof matcher was approved on 17 Oct, so the figures may have changed.

Either way, the word list alone can't be the wall. Guarantees 1, 2 and 4 are the extra walls.

**The design: a person first, then the AI.**
1. The moderator reads the post and makes their call: keep, remove (with the rule), or **"needs a care person"**. The last uses the escalation route you already decided (Q48: "On-call professional (care or risk to others)"). It marks the post itself as "never to AI".
   - **That route isn't built** (checked on `build/st5`). Moderators can only keep or remove.
   - It is needed with or without AI: you decided that held anger or harm posts go for escalation, and risk to others goes to the on-call pro.
   - It must hand the man to a person without the moderator's screen ever reading or writing the distress queue's store. The `two-queues` check only catches some ways of breaking this, so the design must keep it by construction, not only pass the check.
   - Because someone else raised the concern, your ask-first rule applies: the man gets the ask-first notice, as with a worried flag.
   - It sits on the crisis path, so it gets its own design, clinician review and test-first build (G13), before any AI phase that uses this order.
2. The decision takes effect at once, so a removal is never held back.
3. Only after a keep or remove call, and only if the post isn't marked, isn't in a sensitive room, isn't flagged by the word list, and (on real posts) its author opted in, is the post's text sent.
4. In the silent phases (U6, phases 2–3) the AI's answer is stored and nobody sees it.
5. In phase 4 it then appears, labelled as AI, with its reason and a line that says "Check it yourself. Your call stands unless you change it." (draft wording; the moderators' briefing on checking is not drafted yet).
6. If the moderator changes their mind, that is a second decision, recorded with a one-line reason. Both calls are kept.

**Why this order:**
- **Guarantee 1 covers what the word list misses.** A moderator can miss distress too, so this narrows the gap; it doesn't close it.
- **Goddard's thesis** found that advice improved decisions overall (net +8%) but turned some right answers wrong (5.2% of cases). Deciding first lets us count both kinds of switch.
- **The person still decides**, as POPIA s71 asks.

**Stays exactly as built:**
- member and DM reports are never sent;
- only the post text goes;
- if the AI fails, the screen says so and the moderator decides as usual;
- the audit log holds ids and a status only.

**What it needs in the code (for later; nothing is built now):**
- the "needs a care person" call wired to the decided escalation route, with a "never to AI" mark on the post;
- the AI request moved to after the call, with all the checks in step 3;
- the old "Ask for an AI suggestion" button removed;
- a column for the first call and the second, if any;
- a place to store the second moderator's blind answer (U6);
- the AI request reading the post's own room, its mark and the author's opt-in from inside the AI folder, so the `ai-boundary` check (which today lets only `/moderate` call the AI, and bars the AI folder from the identity, posts and reports code) still passes;
- the second moderator's view hiding earlier calls and any AI answers on the same post;
- tests proving: nothing is sent before a call; a marked, flagged, sensitive-room or not-opted-in post is never sent; the `two-queues` and `ai-boundary` checks still pass.

**Two more things to flag:**
- **More data would leave the country.** Today no real posts are sent at all. Once live, the built design sends a post only when a moderator asks. From phase 3 on, every eligible real post would be sent once a call is made, and that continues for as long as phase 4 is live. That is more of men's words going to the AI provider, for good.
- **His rights over the stored answers.** The stored AI answers are about his post. Your locked rule says «everything learned about him is his to see, export and delete», and OPERATOR_AI_v1 says «The privacy centre says where AI is used». Whether these answers count, and how he sees them, is for the lawyer (G5).

This changes a built feature, so it waits for your yes (G8a for the silent phases, G8b for showing the answer).

**Grootmen and pros: not in this design.**
- **Grootmen:** «no AI processing of mentor conversations» stays binding. The safe help for grootmen is the rules organiser, once their screens pass the §12.6 design stop.
- **Pros:** a second opinion on clinical calls hits three walls at once: the LOCKED crisis rule (for anything on the crisis path), OPERATOR_AI_v1's "anything clinical", and SAHPRA's "likely Class C or D". The last one alone would mean clinical evaluation, and for Class C or D evidence of prior approval from a recognised regulator. It isn't impossible forever, but it is a regulated medical-device project, not an app feature. My advice: don't start it before the pilot.

## U6 The silent-test plan

**Principle:** the AI earns each step. It moves on only when the step before it has been measured and you've said yes. "Silent" means the AI's answer is recorded but nobody sees it.

| Phase | What happens | Data | Who must say yes first | Moves on when |
|---|---|---|---|---|
| **0. Check the answer key** | You and a moderator review the moderator-assistant test set: 44 synthetic posts (20 keep, 20 remove, 4 unsure), whose expected answers were still marked unreviewed on `build/st5`. Native-speaker moderators write extra synthetic posts in the other four languages; none are machine translated | Synthetic only | You, with a moderator (G2) | The key is signed |
| **1. Offline test** | Run the existing test tool (`tools/ai-eval.mjs`) on the signed set: 44 posts plus the new ones. The tool has to be changed first to split results by language; today it reports English and kasi English only | Synthetic only | You: the 19 Oct decision (G0), spend and your own key (G3), thresholds set beforehand (G4) | The results are shared with the team and are within the thresholds |
| **2. Silent, in the real workflow, synthetic posts** | Synthetic demo reports go through `/moderate` with the person-first order from U5 (which needs the care route, G13). The AI's answer is recorded and hidden. The demo posts are new ones written for this, with their own answer key signed by you and a moderator; the 44 test posts are never put into the app | Synthetic only | You (G0, G8a, G13); spend (G3); the new answer key (G2) | Agreement and false removals are within the thresholds |
| **3. Silent, real posts** | Same as phase 2, on real reported posts, only for men who opted in | Real, opted-in only | Lawyer: legal gate (G5); you and the lawyer: opt-in (G6); ethics committee (G7); you: ongoing spend (G3) and the silent change (G8a) | Same measures hold on real posts, per language |
| **4. A person first, then see** | The U5 design, live: the AI's answer is shown after the moderator's call | Real, opted-in only | You (G8b) | Ongoing, with the stop rules below |

**What gets measured (all aggregate, none about a man):**
- agreement between the moderator's call and the AI's;
- **false removals:** the AI says remove where the right answer was keep. This is the most harmful error, because it silences a man;
- missed rule breaks;
- how often the AI says "unsure";
- in phase 4, **both kinds of switch:** right to wrong (the AI misled them) and wrong to right (the AI helped);
- in phases 3 and 4, "right" is set by a second moderator who sees neither the first call nor the AI's. This roughly doubles moderator time on the posts tested. Moderators are paid staff in your plan, and none are hired yet;
- every measure split by language. No result is claimed for a language with no test posts.

**Stop rules (any one stops the phase and comes back to you):**
- any post that isn't eligible reaches the AI: marked, flagged, in a sensitive room, edited after the call, or (on real posts) from a man who didn't opt in. The U5 tests (to be built) must make this impossible; if it happens, it's treated as an incident;
- the second moderator finds distress in a post that was sent to the AI. That's the moderator gap in U5 showing up. They use the same "needs a care person" route, so the man reaches a person, and the phase pauses until you've reviewed it;
- false removals above the threshold set in G4;
- in phase 4, right-to-wrong switches exceeding wrong-to-right switches, so the AI is doing more harm than good;
- a moderator reports feeling pushed by the suggestion. The phase pauses until you've reviewed it.

**Numbers I haven't set:**
- the thresholds;
- how many posts each phase needs;
- how long each phase runs;
- the cost of every phase: 44 paid requests plus the new posts in phase 1; one per post in phase 2; and an ongoing cost in phases 3–4, one per eligible real post. None of it is worked out yet. It should be priced from the provider's published rates before G3. Moderator time for phase 0 and the second reviews is a staff cost too.
- professional fees: the lawyer (G5), the ethics committee (G7), the regulatory adviser (G10), the clinician (G13) and a statistician. Not priced.

Setting them is your call with the moderators (G4). A statistician can size the phases (a free research tool we reviewed, the aipoch sample-size skill, can help draft it). 44 posts is a small set, so phase-1 results will come with wide uncertainty.

## U7 Gates and decisions

| # | Gate | Owner | Blocks |
|---|---|---|---|
| G0 | Reopen the 19 Oct decision «**Moderator AI: none for now** (no cash, no resources)». It said to revisit when funded and legally cleared, and to choose then between running our own model in South Africa ("self-hosted in SA") and a paid service reached over the internet ("API"). Any paid AI call, even on test posts, partly reopens it. **This plan assumes the API route**, because the built assistant (L75) uses one. Self-hosting in SA would remove the cross-border question in G5, but would need its own costing and build, which this doc doesn't assess | You | Phases 1–4 |
| G1 | Keep AI off the crisis path and off anything clinical, as the rules say now. Changing that would weaken a LOCKED rule (a §12 stop). The rules-only organiser cards are not AI and aren't affected | You | All AI in this doc |
| G2 | Review the 44 expected answers, and sign the phase-2 demo answer key; have native speakers write synthetic posts in isiZulu, isiXhosa, Setswana and Afrikaans | You, with Moderators (the answer key says both) | Phases 1–2 |
| G3 | Approve the spend for each phase, including the ongoing cost of phases 3–4, with your own account key for the AI service. The cost hasn't been worked out yet | You | Phases 1–4 |
| G4 | Set the thresholds, phase sizes and durations before phase 1 runs, so the results can't move the goalposts | You, with Moderators | Phase 1 |
| G5 | The legal gate already in the code needs all five of: the s72 basis for sending data abroad, the s21 contract with the AI company that processes the data, the privacy impact assessment, the privacy-notice update, and the provider's data retention. This proposal adds: the larger volume sent from phase 3 on, ongoing while phase 4 is live (U5); his rights over the stored AI answers (U5); and the s71 wording at source | Lawyer | Phases 3–4 |
| G6 | Opt-in for AI on real posts (the locked rule), and how men are told | You, with Lawyer | Phases 3–4 |
| G7 | Ethics approval before any real post is used. The locked rule needs it whether or not results are published. You choose which research ethics committee to approach. Its approval must cover ongoing use in phase 4, not only the test | Ethics committee | Phases 3–4 |
| G8a | Change the built moderator assistant to the person-first order, with the answer hidden (silent). Your rule says «Every AI output is a suggestion a named person approves, edits or rejects»; hidden answers aren't reviewed by anyone, so the rule needs a note or an amendment from you to cover a silent test | You | Phases 2 and 3 |
| G8b | Show the AI's answer after the moderator's call | You | Phase 4 |
| G9 | Any AI for grootmen or pros. AI on mentor conversations or anything clinical would change OPERATOR_AI_v1 items 1–2. Other grootman or coordinator aids fall under the opt-in, ethics and lawyer rule and the §12.6 design stop. Pro-side AI features already designed stay "off until legally cleared" (decided earlier). A clinical second opinion would also need a SAHPRA device class and clinical evaluation | You, Regulatory adviser, Clinician; grootman screens also need Safeguarding | Not planned |
| G10 | Confirm that the rules organiser on the crisis, distress and "I'm worried" cards adds no clinical decision support | Regulatory adviser, with Clinician | U3 cards for B1–B3 |
| G11 | Re-check field names and audits on `build/st5`. **Done 29 Oct** for everything named here (commit b467b27). Still open: the coordinator and "I'm worried" tables, which aren't built yet. Re-check again if `build/st5` moves before building | You | Coordinator and B3 cards only |
| G12 | Build the rules-only organiser (U3) | You | U3 |
| G13 | Design and build the moderator's "needs a care person" route (decided in Q48, not built on `build/st5`). It's needed with or without AI. It sits on the crisis path, so: no AI, its own design, a clinician's review, test-first, and the `two-queues` check kept. It also has to solve how an "I'm worried" flag blocks AI (U5) | You, with Clinician | Phases 2–4; also needed on its own |

**Your decisions, in this order:**
1. **The organiser (G12):** yes or no to building the rules-only cards.
   - It needs no AI, no AI spend and no legal gate.
   - The moderator and bookings cards need nothing more: their fields were checked on `build/st5` (G11).
   - The coordinator card waits until its tables are built.
   - The crisis, distress and "I'm worried" cards also need a regulatory adviser's confirmation (G10).
2. **G1:** keep AI off the crisis path and clinical work (my recommendation).
3. **The care route (G13):** worth deciding on its own, because moderators need it with or without AI.
4. **The silent test, if you want it.** First you need at least one moderator, plus native speakers of isiZulu, isiXhosa, Setswana and Afrikaans; none are hired yet. Then:
   - G0 first: whether to reopen "Moderator AI: none for now", and on which route (this plan assumes the paid API; self-hosting in SA isn't costed);
   - G2: you and a moderator sign the answer keys (moderator time is a staff cost);
   - G4: what "good enough" means;
   - G3: the spend, once it's priced;
   - G8a: the person-first, hidden-answer change.
5. **Before any real post (phase 3):**
   - start G5 (lawyer) and G7 (ethics committee), which take the longest;
   - G6: opt-in.
6. **Before moderators see answers (phase 4):** G8b.

## U8 How sure I am, and sources

- **High:** the boundary table matches your rules, because each quoted rule was checked word for word against the decisions record and OPERATOR_AI_v1. The first draft missed the 19 Oct «Moderator AI: none for now» decision; an independent reviewer caught it and it is now in U1 and G0.
- **High:** the source quotes are accurate, because each one was opened on 29 Oct and is compared mechanically against the saved wording.
- **High:** keeping AI off risk and clinical judgements is right. That is because your locked rule already says so, and the McBain study points the same way, although it tested chatbots, not staff tools.
- **Medium:** the person-first order makes both kinds of switch countable. That is because it copies how Goddard measured them. **Low:** whether it reduces automation bias, because Goddard's doctors also decided first and still switched in 5.2% of cases. Nobody has tested it with moderators.
- **High:** the field names in U3, because each was re-checked on your laptop's `build/st5` (b467b27), which has the same schema as the 2 Oct copy the draft used. **Low** for the coordinator and B3 cards, because their tables don't exist yet.
- **Low:** whether a pro-facing second opinion could ever pass SAHPRA. That is because the guidance says "likely" and says nothing about mental health or triage. It needs a regulatory adviser.
- **Low:** the POPIA s71 wording, because it came from a law firm's summary, not the Act itself.

**Sources (opened 29 Oct 2026):**
- McBain RK et al., Evaluation of alignment between large language models and expert clinicians in suicide risk assessment, *Psychiatric Services*, published online September 2, 2025, doi 10.1176/appi.ps.20250086. https://www.rand.org/pubs/external_publications/EP71040.html
- Goddard K, Automation bias and prescribing decision support: rates, mediators and mitigators, doctoral thesis, City University London, 2012. https://openaccess.city.ac.uk/id/eprint/3005/
- SAHPRA, MD08-2025/2026, Regulatory Requirements of AI/ML-Enabled Medical Devices, version 1 (the listing page said "updated 19/08/2025"; I didn't record the PDF's own date). Read in full from the PDF: https://www.sahpra.org.za/wp-content/uploads/2025/09/MD08-20252026_-SAHPRA-Communication-to-Industry-AI-Medical-devices_Acknowledgements.pdf (listing page: https://www.sahpra.org.za/?p=18572)
- Bowmans, South Africa: AI in the workplace (2 of 6), POPIA considerations, 6 August 2026. https://bowmanslaw.com/insights/south-africa-ai-in-the-workplace-2-of-6-popia-considerations/
- MCSA: OPERATOR_AI_v1 (1 Oct); BUILD_LEDGER L75 and L36 (the word-list red-team, 23 Sep); `src/lib/server/ai/moderation-assist.ts`; `db/migrations` 0004, 0007, 0009, 0013, 0017, 0021, 0023 (2 Oct copy, re-checked unchanged on `build/st5` b467b27); `scripts/audit/two-queues.mjs`; `tools/ai-eval.mjs`; MCSA_CANONICAL_DECISIONS; MCSA_AI_Placement_and_Net_v1.
