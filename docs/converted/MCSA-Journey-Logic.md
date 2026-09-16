<!-- Converted from docs/MCSA-Journey-Logic.docx by tools/convert-docs.mjs. The source .docx is authoritative; this file exists so build loops can grep and cite it. -->

ManCaveSA

The User Journey as Decision Logic

The same journey — the man's and the expert's — written as numbered branch points with explicit IF / THEN / ELSE logic, so every decision is transparent and auditable.

Companion to the master decision record. Written to be read by non-coders as much as builders.

### How to read this

Each decision point is a numbered NODE. Under each node, the logic is written in plain IF / THEN / ELSE / GOTO lines. You can follow the branches like a flowchart in words — no code knowledge needed. A short 'in plain terms' line follows the trickier nodes.

One honesty rule governs the whole document. Where a real threshold isn't set yet — for example, exactly how severe a post must be to escalate — the logic shows a [placeholder] (e.g. [clinician-defined severity]) rather than an invented number. The algorithmic form must not make undecided things look decided. Those nodes are tagged OPEN.

■ OPEN — threshold/decision not yet set; [placeholder] shown

Legend: IF a condition · THEN what happens · ELSE the other branch · GOTO go to another node · ALWAYS runs regardless · STOP end of branch.

## Part A · The man's journey as logic

NODE A1  Arrival

IF      the man opens the link for the first time

THEN    serve the cached, data-light landing; no account, no personal data collected yet

GOTO    NODE A2 (only if he chooses to enter)

ELSE    (returning man) serve cached content; re-download almost nothing

■ VERIFIED — from our project documents

NODE A2  Account & handle

ALWAYS  assign a pseudonymous handle; keep any real identifier in the operational store only

IF      the sign-in method captures age AND age < 18

THEN    flag the account as a minor; require competent-person consent path [REC-defined for mature minors]

ELSE    proceed with standard adult consent path

NOTE    real name is NEVER required for community visibility

In plain terms: everyone gets a nickname; if we learn he's under 18, extra consent rules switch on.

■ OPEN — threshold/decision not yet set; [placeholder] shown

NODE A3  Avatar & aspiration

IF      the man selects avatar parts and an aspiration token

THEN    store the 'recipe' of enumerated choices (no image upload); use the aspiration as a declared matching seed

ELSE    apply a safe default avatar and no aspiration seed

■ VERIFIED — from our project documents

NODE A4  Consent (gate for data use, NOT for help)

IF      the man is asked to consent

THEN    present purpose-by-purpose opt-in: [app] [crisis features] [research] [marketing] — separately

ALWAYS  the crisis help path is available EVEN IF every consent is declined

NOTE    consent state becomes the control signal for what may flow to analytics/research

In plain terms: he agrees to each use of his data separately; refusing never blocks the safety net.

■ VERIFIED — from our project documents

NODE A5  The feed — ordering

IF      the feed is assembled

THEN    order deterministically: joined-rooms-first, then reverse-chronological, expert content interleaved at fixed intervals

ELSE IF (future, gated) volume ≥ [threshold] AND lawyer sign-off obtained

THEN    apply classical collaborative-filtering re-rank WITHIN the human-approved set only

DENY    engagement/dwell/behavioural signals as ranking inputs — forever

In plain terms: newest and joined-room content first; no attention-maximising algorithm, ever.

■ JUDGMENT — design reasoning

NODE A6  Posting & screening

IF      the man submits a post or comment

THEN    run the human-curated isiXhosa/isiZulu distress-idiom lexicon (NOT AI) to pre-sort

IF      content matches a HARMFUL/abuse pattern

THEN    apply a calm boundary / route to human moderation (block the harmful)

ELSE IF content matches a DISTRESS pattern

THEN    surface to human queue AND offer help — NEVER block the post (never block the hurting)

ELSE    publish normally

GOTO    NODE A7 for any distress match (severity assessment)

In plain terms: we screen to catch abuse and to notice pain — but a man's disclosure of pain is never hidden.

■ VERIFIED — from our project documents

NODE A7  Crisis severity (the two-axis model)

IF      a distress signal is raised (from a post, a check-in, or the help button)

THEN    assess Axis A = severity [clinician-defined ladder] AND Axis B = reachability

IF      Axis A = Tier 1 (imminent) [clinician-defined]

THEN    surface SA crisis lines with click-to-call AND broadcast a top-priority ticket to all on-call experts (first-to-claim)

IF      no expert claims within [timeout]

THEN    fall back to backup roster AND strengthen the external-helpline prompt

ELSE    (lower tiers) route to the human queue at the [clinician-defined] urgency

NOTE    reachability (Axis B) NEVER lowers the severity tier (Axis A)

DENY    AI making any tiering decision at launch; crisis data never feeds research/ranking/commercial use

In plain terms: how urgent is set by a clinician's rules; how we reach him is separate and never softens the urgency.

■ OPEN — threshold/decision not yet set; [placeholder] shown

NODE A8  The always-on help button

ALWAYS  render 'I need help now' on every screen, above the navigation

IF      tapped

THEN    show cached SA crisis numbers with click-to-call / SMS — works offline, on an empty balance, with no server

DENY    any AI, any gating, any data requirement on this path

■ VERIFIED — from our project documents

NODE A9  Recognition (reactions, awards, badges, streaks)

IF      a man gives respect / earns a badge / a streak advances

THEN    compute by fixed rule and count only (additive respect; no downvote; no public zero)

IF      a streak is missed

THEN    apply forgiving repair ('never miss twice'); treat as information, not failure

DENY    variable-reward loops, ML-timed nudges, engagement optimisation

■ VERIFIED — from our project documents

NODE A10  Daily check-in

IF      the man taps a mood

THEN    colour the avatar background; store the value in the clinical store (field-level encrypted)

IF      the mood indicates acute distress

THEN    GOTO NODE A7 (severity assessment)

ELSE    record privately; no trajectory profiling

IF      the man skips

THEN    no penalty, no nag

■ VERIFIED — from our project documents

NODE A11  Direct messages

IF      a DM is expert→user

THEN    allow (vetted expert); lower risk

ELSE IF a DM is user↔user AND either party is <18

THEN    apply age-based constraints [safeguarding-lead-defined] + rate limits

ALWAYS  show a one-tap report control AND keep the crisis floor reachable inside the thread

DENY    AI scanning of private message content

In plain terms: experts can message safely; peer DMs get guardrails; no machine reads private messages.

■ OPEN — threshold/decision not yet set; [placeholder] shown

NODE A12  Learning

IF      the man opens a course over Wi-Fi

THEN    download the module once; complete offline; sync progress later

THEN    suggest next course by fixed sequence + tag-match to his declared goal

DENY    an adaptive AI tutor / generative content

■ JUDGMENT — design reasoning

NODE A13  Webinars

IF      a man joins a live session

THEN    stream live AUDIO by default (~15–30 MB/hr); attendees hidden; participate via reactions + typed Q&A

IF      the session is a marquee/video session

THEN    offer an audio-only join alongside video

ALWAYS  a human moderator is present; the crisis floor stays reachable; a recording is offered afterward

NOTE    attendance-by-topic is potential health data — minimise; do not profile

■ JUDGMENT — design reasoning

NODE A14  The daily point of contact — mentorship

IF      the man engages the daily loop

THEN    provide a HUMAN 'big brother' (vetted, trained) as the point of contact; structural jobs handled by rules-based tools

IF      the mentee discloses crisis to a mentor

THEN    mentor escalates to the crisis layer (NODE A7); mentor NEVER handles crisis alone

DENY    a generative LLM as the mentor — the app is AI-free at launch

NOTE    vetting, training, matching, supervision = [safeguarding-lead + clinician + lawyer]

■ OPEN — threshold/decision not yet set; [placeholder] shown

## Part B · The expert's journey as logic

Simpler in features, higher-stakes in safeguarding. The governing rule: verification is a HUMAN decision, never an algorithm auto-approving credentials.

NODE B1  Role fork

IF      onboarding asks 'here for support, or as a professional?'

IF      answer = professional

THEN    enter the expert path in PENDING state; GOTO NODE B2

ELSE    enter the man's journey (Part A)

■ JUDGMENT — design reasoning

NODE B2  Pending state (safety-critical boundary)

WHILE   the expert is unverified

ALLOW   complete profile, upload credentials, view the expert experience

DENY    DMs to men, posting in support rooms, any 'verified' marker, [likely] read access to user content

GOTO    NODE B3

In plain terms: a pending expert can set up their own side, but cannot reach any vulnerable user until a human clears them.

■ OPEN — threshold/decision not yet set; [placeholder] shown

NODE B3  Credential verification (highest-risk step)

IF      credentials are submitted

THEN    a HUMAN reviews against [clinical/legal-defined standard, e.g. HPCSA scope]

IF      verification passes

THEN    grant verified status + user-contact permissions; log the decision

ELSE    keep in pending / reject; no user contact granted

DENY    automated/AI credential auto-approval — ever

In plain terms: a person decides who may counsel vulnerable men; a machine never does.

■ OPEN — threshold/decision not yet set; [placeholder] shown

NODE B4  Verified expert conduct

IF      a verified expert posts content

THEN    pin to relevant rooms (human-curated); positive 'turned to by' signal, transparently sorted

IF      a Tier-1 crisis ticket is broadcast

THEN    offer it to all on-call experts; first-to-claim; load-balance by fewest active conversations

IF      a man reports an expert

THEN    route to human review; enable removal of the verified marker; supervision applies

NOTE    whether an expert may INITIATE contact with a man = [safeguarding-defined, OPEN]

■ OPEN — threshold/decision not yet set; [placeholder] shown

## Part C · Privileged-side logic — the accountability machinery

These nodes govern us — staff, experts, and the system's own operators — not the man. Adopted from the Palantir-derived accountability review: the machinery of provable protection, pointed at minimisation. (SOURCED — vendor-authored engineering documentation; an input to the PIA and pen-test, not a certification.)

NODE C1  Privileged access to clinical data

IF      a privileged role requests to view a clinical record, export data, change a role, or decrypt

THEN    show a justification checkpoint ('why?'); log who, what, and the stated reason

ALWAYS  write the event to the hash-chained audit log — each entry stores the hash of the previous, so tampering is detectable, not just discouraged

DENY    unlogged or justification-free access to any clinical record

In plain terms: the people we trust with access are watched by design — protective 'speed bumps' on the privileged path, never on the man's path.

■ SOURCED — external

NODE C2  Decryption of clinical fields

IF      a single clinical field is decrypted in normal care work

THEN    allow; log it

ELSE IF decryption volume exceeds [rate threshold — auditor-defined]

THEN    alert and require review — bulk decryption must be detectable, never silent

■ OPEN — threshold/decision not yet set; [placeholder] shown

NODE C3  Subject deletion (POPIA s24)

IF      a man requests deletion of his data

THEN    run the eligibility check [legal-defined: retention duties, safeguarding holds]

IF      eligible

THEN    cascade-delete the record AND its derived records — provenance columns (source, captured-at, derived-from, pipeline-version) make every derivation findable

NOTE    deletion eventually becomes irreversible — the eligibility gate exists precisely because of that

■ OPEN — threshold/decision not yet set; [placeholder] shown

NODE C4  Operational resilience (the ops heartbeat)

ALWAYS  quarterly backup-restore drill; monthly + pre-release re-verification of every cached crisis number

IF      load-shedding hits an on-call window

THEN    apply the fallback protocol [ops-defined: backup roster + strengthened external-helpline prompt]

NOTE    a stale crisis number or an unreachable on-call roster is a catastrophic small failure — these checks are safety features, not admin

■ OPEN — threshold/decision not yet set; [placeholder] shown

### What the logic makes visible

Read as branches, three things stand out. First, every safety-critical decision routes to a human — screening surfaces, humans decide; verification is human; crisis tiering is clinician-defined. Second, the DENY lines are as important as the THEN lines — they record what the system refuses to do (no engagement ranking, no AI tiering, no private-message scanning, no AI mentor). Third, the OPEN placeholders are honest — wherever a real threshold isn't set, the logic says so rather than inventing one, which is exactly what a committee needs to see.

■ OPEN — threshold/decision not yet set; [placeholder] shown
