# MCSA Screens List v1 — every screen, in order

**Status (1 Nov 2026):** complete first version. 612 entries (602 codes; a code shared between two journeys appears in each). All 12 journeys written from the agreed skeleton, mechanically checked (order, coverage, component ids, references, every skeleton Δ present on live entries — stubs point to the screen that carries them —, a Help route on every app screen with controls — splash, sheets and channel screens state their Help rule instead —, no phone digits) and checked by a fresh reviewer per journey, with every finding fixed or logged. The perfecting loop (three clean passes) runs on this version next.

## Read this first (limits)
- **Nothing here is a design sign-off.** Layouts tagged [Claude layout] or [… proposal] are proposals. Grootman design is a §12.6 stop: those layouts are proposals unless the operator approved the item.
- **Crisis and clinical copy is CLINICIAN-UNSIGNED** wherever it appears; other copy is COPY-UNREVIEWED unless built.
- **No helpline or emergency numbers are written anywhere.** Lines are named by label; numbers come only from the verified list (AD-08).
- **A15, A17 and A25** were re-read on 1 Nov from the repo mock-up (`src/lib/mockup/Phone.svelte`, build b467b27, 20 Oct) after the laptop came back; items not in the mock-up are marked. Two copy flags came out of it (A25).
- **Status tags:** [B] built · [D] decided · [P] proposed · [R] roadmap. **Source tags** in Layout say where the layout came from (build, mock-up B, inventory, 4 Sep design, decided, Claude layout).
- **"Since 20 Oct"** lists the canonical decisions (Δ ids in the U1 delta ledger) applied to the entry. "Also linked (derived…)" lines are generated from other entries' routes so links resolve both ways; they were not checked by hand. Routes named only inside Functions lines are not part of that two-way check.
- **OPEN** marks anything not decided. Nothing has been invented to fill a gap.
- **"§12.2 / §12.3 / §12.5 / §12.6"** mean the stop list in the repo's CLAUDE.md §12 (things that need the operator's written yes), **not §12 of this list**: §12.2 deploy or paid services · §12.3 new dependencies (e.g. a sending provider) · §12.5 weakening a LOCKED rule · §12.6 grootman design.
- **Order:** within each section, entries follow the agreed skeleton: Inventory v2 order, with decided moves applied and each new screen placed after the screen it follows from. It is journey order, not strict tap order — follow From → to for the exact flow.
- **Short codes:** Δ = a canonical decision (U1 delta ledger); H-numbers (H1, H2 …) = the Hospitality Standard's rules; other ids (F-, R, G, Q, ST, SC, M, U) are ids from the source document each entry names — this list does not redefine them.

## Legend
- **Entry:** `### CODE · Name [status] — disposition` then Verb (journey step) · Who · From → to · Layout · Components · Functions · States · Data & rules · Since 20 Oct · Source (new screens).
- **Components:** C01–C46 and tokens T1–T4 are defined in the components list (claude/MCSA_Screens_U2_Components.md). C03 (Help route) is first in focus order on every app screen with controls; sheets inherit the host's, and the splash and channel screens state their own Help rule.
- **Dispositions:** changed 284, keep 201, NEW 88, MERGED 16, REMOVED 11, renamed 7, moved 5.

## Contents
- §1 · A man's first visit: install, welcome and onboarding
- §2 · Majita: the brotherhood
- §3 · Better Man: growth, learning and Man Power
- §4 · Help: the human safety net
- §5 · Messages and safety tools
- §6 · Profile and Settings
- §7 · Grootman (mentor) journey
- §8 · Professional (pro) journey
- §9 · Moderators
- §10 · Admin, partners, sponsors and research
- §11 · Screens and states that cut across every journey
- §12 · Channels outside the app: WhatsApp and USSD

## Index (code · name · status · disposition, in order)


**§1 · A man's first visit: install, welcome and onboarding**

- ON-01 · Install prompt [D] — changed
- ON-02 · Add to home screen on iPhone [P] — changed
- ON-03 · Getting your phone ready [P] — keep
- N1 · Splash / app start [P] — changed
- A0 · Landing [B] — changed
- ON-27 · 18+ confirmation [D] — NEW
- ON-28 · Welcome story (skippable) [D] — NEW
- ON-31 · Invite code entry (founding cohort) [P] — NEW
- ON-04 · Choose your language — MERGED into ST-04
- ON-05 · What is MCSA? [P] — keep
- N5 · Free webinars, no account [D] — changed
- A1 · Staff paths (from "Joining as a grootman, pro or moderator?") [B] — renamed
- ON-06 · Here for someone else [P] — changed
- ON-32 · For the people who love him (public page) [D] — NEW
- A2 · The deal (consent) [B] — changed
- ON-29 · Make it work better for me [D] — NEW
- ON-30 · Show me around (offer and stops) [D] — NEW
- ON-07 · Under 18: help for you [D] — changed
- A2b · Your data, your call — MERGED into A2
- ON-08 · Make it easier to read and hear [D] — changed
- ON-09 · Privacy and safety on this phone [D] — changed
- A3 · Describe your avatar [D] — changed
- ON-10 · Making your avatar [P] — keep
- ON-11 · Pick your avatar [D] — keep
- ON-12 · Ready-made avatars [D] — keep
- ON-13 · Pick your scene [D] — keep
- N2 · Pick your handle and passphrase [B] — changed
- N3 · Your spare keys (recovery codes) [B] — keep
- ON-14 · Pick your phone mode — REMOVED
- N98 · What are you working towards? [D] — changed
- ON-15 · Your first crew [D] — changed
- N99 · The walk-out [D] — changed
- N100 · Welcome card ("New Bruuuuu!!") [D] — renamed
- ON-16 · Quick tour — REMOVED
- ON-17 · Your first check-in: how it works — MERGED into MJ-01
- ON-18 · You're one of N majita (first map reveal) [D] — changed
- ON-19 · Can we let you know? [P] — changed
- ON-20 · Lock MCSA with a PIN? [P] — changed
- N4 · PIN set / PIN unlock [D] — changed
- N101 · First milestone [D] — changed
- ON-21 · Ask the brothers for a new avatar [D] — changed
- ON-22 · Do-over vote card [D] — changed
- ON-23 · Do-over result [P] — keep
- ON-24 · Welcome back [D] — keep
- /signin · Sign in [B] — keep
- /recover · Get back in [B] — changed
- ON-25 · Can't get back in [P] — keep
- N6 · Signed out (session expired or elsewhere) [P] — changed
- ON-26 · First visit, no signal [P] — changed

**§2 · Majita: the brotherhood**

- A4 · Majita home (feed) [B] — changed
- N100 · New majita strip / welcome card [D] — changed
- A16 · Search [B] — changed
- A26 · Notifications [B] — changed
- A9 · Daily check-in (overlay) [B] — changed
- MJ-01 · First check-in: what happens to your face [D] — changed
- MJ-02 · Checked in [D] — changed
- MJ-22 · Want to talk about it? (after a check-in) [D] — NEW
- MJ-23 · Your week [D] — NEW
- MJ-24 · Your week in check-ins (opt-in) [D; gated] — NEW
- MJ-03 · Heavy-day help card (heaviest face) [D; escalation B] — changed
- A13 · Majita map [B; today's mood layer D] — changed
- A11 · Find a Fireside [B] — changed
- N7 · Start a Fireside (request) [B as a button; flow P] — changed
- A10 · Fireside (room view) [B] — changed
- MJ-04 · Fireside rules and pins [D] — keep
- MJ-05 · Better Man Journey (the sensitive Fireside) [D] — changed
- A18 · Fireside settings [B] — changed
- MJ-25 · Fireside challenge: pick a rival [D] — NEW
- MJ-26 · Challenge invite (rival Fireside) [D] — NEW
- MJ-27 · Play or cheer [D] — NEW
- MJ-28 · Challenge in progress [D] — NEW
- MJ-29 · How scoring works [D] — NEW
- MJ-30 · Challenge result card [D] — NEW
- MJ-31 · Fireside leaderboard [D] — NEW
- MJ-32 · Challenge walkthrough [D] — NEW
- N11 · Weekly Fireside ritual [P] — keep
- MJ-06 · Timeout notice [D] — keep
- A5 · Post composer [B] — changed
- MJ-07 · Heavy-words card (on-phone pre-sort) [B, from A5] — changed
- A6 · Sticker picker [B] — changed
- MJ-08 · Voice input: first-use notice — MERGED into X-18
- MJ-09 · Post held for a moderator [D] — changed
- N8 · Post view and replies [P screen; replies D] — changed
- MJ-10 · Post actions (someone else's post) [D; long-press report B] — keep
- MJ-11 · Your post: options [D] — changed
- MJ-12 · Edit post [D] — keep
- MJ-13 · Delete post [D] — keep
- N9 · Report a post [B text; flow P] — keep
- MJ-14 · "I'm worried about him" [D] — keep
- MJ-15 · Ask for a rally [D] — changed
- MJ-16 · "Brothers want to back you — open a rally?" [D] — keep
- A12 · Rally moment [B] — changed
- N96 · Wins wall [D] — changed
- MJ-17 · Post a win [D] — changed
- N97 · Pass it down (ask / answer) [D] — changed
- N102 · Shoutout compose [D] — changed
- N103 · Shoutouts received [D] — keep
- N86 · Crews home [D] — changed
- N87 · Join a crew: theme → language → time [D] — changed
- MJ-18 · Browse open crews / join by code [D] — changed
- MJ-19 · Crew charter and small-group privacy [D charter; P privacy note] — changed
- N88 · Start a crew [D] — changed
- N89 · Crew page [D] — changed
- MJ-33 · Crew goal [D] — NEW
- N90 · Crew huddle [D] — changed
- MJ-34 · Huddle awards [D] — NEW
- MJ-35 · Suggest an award (private) [D] — NEW
- MJ-20 · Crew merge offer [D] — keep
- MJ-21 · Leave or move crew [D] — keep

**§3 · Better Man: growth, learning and Man Power**

- N114 · Better Man home (five parts) [D] — renamed
- BM-01 · First visit: what Better Man is [P] — changed
- L1 · Courses (Learn) [B] — changed
- BM-02 · Course page (lessons list) [P] — changed
- L2 · Lesson player (read-aloud) [B] — changed
- BM-03 · Lesson complete [D] — changed
- BM-04 · Course finished [P] — changed
- BM-05 · Optional extra (premium course or ebook) [D] — changed
- BM-06 · Downloads for offline [P] — keep
- N115 · Start a Plan from a lesson [D] — renamed
- N116 · Choose a co-signer [D] — changed
- BM-07 · Co-sign request sent (his waiting view) [P] — changed
- N117 · Co-sign request (co-signer's view) [D] — changed
- BM-08 · Co-sign answer (his view) [P] — keep
- N91 · My plans [D] — renamed
- N92 · Start a Plan (goal + if-then step) [D] — renamed
- BM-09 · Plan detail and progress [D] — renamed
- BM-30 · Guided goal journal (WOOP + if-then) [D] — NEW
- BM-31 · Task offer (accept or decline) [D] — NEW
- BM-32 · Confirm a finished task (setter or co-signer) [D] — NEW
- BM-35 · Tools home [D] — NEW
- BM-36 · Tool player (calm shell) [D] — NEW
- BM-37 · Tool evidence and source [D] — NEW
- BM-38 · After a tool (three short questions) [D] — NEW
- BM-39 · "Is this normal?" cards [D] — NEW
- BM-41 · My patterns (on his phone) [D] — NEW
- N118 · Goal reflection — MERGED into BM-30
- BM-10 · Plan done [P] — changed
- N93 · Weekly look-back [D] — changed
- N94 · Challenge library [D] — changed
- N95 · Challenge in progress (solo) [D] — changed
- N119 · Journal list [D] — changed
- BM-11 · Journal entry (write and read) [D] — changed
- BM-12 · Quiet help card (journal) [D] — changed
- BM-13 · Journal privacy (first-use notice and privacy page) [D] — changed
- BM-14 · Export or delete journal [D] — keep
- BM-15 · Backup choice (journal and goals) [D] — keep
- BM-33 · Journal request received [D] — NEW
- BM-34 · Choose entries to send [D] — NEW
- BM-42 · Share into my journal (from another app) [D] — NEW
- BM-43 · Share my story (lived-experience consent) [D] — NEW
- N26 · Indaba: live talks and webinars [D] — changed
- BM-16 · Talk detail and sign-up [P] — changed
- BM-17 · Live talk [D] — changed
- BM-18 · Recorded talk player [D] — keep
- BM-40 · Better Man: Pros [D] — NEW
- N12 · Events and conferences [P] — changed
- BM-45 · Ask the brother's fund (private) [D] — NEW
- BM-46 · Nominate a brother (private) [D] — NEW
- BM-19 · Event check-in (Man Power) [P] — changed
- BM-20 · Man Power wallet — REMOVED
- BM-21 · How Man Power works — REMOVED
- BM-22 · Rewards catalogue — REMOVED
- BM-23 · Redeem: your one-time code — REMOVED
- BM-24 · Man Power terms [P] — changed
- BM-25 · Man Power earned notice [P] — changed
- N101 · Milestone card + share [D] — changed
- BM-29 · My milestones — MERGED into PF-06

**§4 · Help: the human safety net**

- A8 · Help tab (home of Help) [B] — changed
- /help · Offline crisis card [B] — changed
- HP-01 · All numbers (the verified numbers list) [P] — changed
- HP-02 · Tap-to-call confirmation — REMOVED
- A7 · Crisis routing: "What do you need right now?" [B] — changed
- N20 · "Is this you?" (merged with the counsellor ask) [D] — changed
- N21 · Request status [D] — changed
- HP-03 · No counsellor free [D] — changed
- HP-04 · Saved on this phone (offline request) [D] — changed
- HP-05 · Care thread [D] — changed
- HP-06 · Ask-first notice: "Someone from MCSA would like to check in" [D] — changed
- HP-07 · Call-back number for this request [D] — changed
- HP-08 · One-time location share request [D] — changed
- HP-09 · Location shared / not shared [P] — keep
- HP-10 · Next-morning follow-up [D] — keep
- HP-11 · Gentle follow-up, then "door open" [D] — keep
- HP-12 · Close this conversation [P; closing D] — keep
- N22 · Someone else is in danger [B as option; flow P] — changed
- N23 · Text instead of calling [B as option] — keep
- HP-13 · Heavy check-in help card [D card; B escalation] — changed
- HP-14 · GBV help-first card [D] — keep
- HP-15 · "Your post is waiting for a person" [D] — changed
- N15 · His Net: manage [D] — changed
- HP-16 · Invite to my Net [D] — changed
- N16 · Net invite received [D] — changed
- N17 · Call my net [D] — keep
- HP-17 · Net call: sent / not sent yet [D] — changed
- N18 · Incoming Net call (member side) [D] — changed
- HP-18 · Remove from Net / leave a Net [D] — keep
- N24 · My safety plan (view) [D, our own design] — keep
- HP-19 · Safety plan: create or edit a step [D] — keep
- HP-20 · Ask an expert: write a question [D] — changed
- HP-21 · Question sent [D] — keep
- HP-22 · The expert's answer [D] — changed
- HP-23 · My questions [P] — changed
- A22 · Find an expert (directory) [B] — changed
- A23 · Expert profile [B] — changed
- HP-24 · Your free sessions and sponsor code [D] — changed
- HP-25 · No sessions left: waitlist [D] — changed
- A24 · Book a session (slots) [B] — changed
- N28 · Share my details with this professional [D] — keep
- HP-26 · Booking confirmation [P] — changed
- HP-31 · Two quick questions (after the first booking) [D] — NEW
- HP-27 · Reminders: push and SMS opt-in [D] — changed
- N29 · My bookings [P] — changed
- HP-28 · Reschedule or cancel [P] — keep
- N30 · Session (member side) [D hybrid; R in-app] — changed
- HP-29 · After the session ("How was it?") [P] — changed
- HP-30 · Share how it went [D] — NEW
- N111 · Rate a professional — MERGED into HP-29
- N110 · Refer a brother to this professional [D] — keep
- /directory · Free services directory [B] — changed
- HP-32 · Directory entry detail [P] — NEW
- N121 · Community partners directory [D] — moved
- N122 · Partner profile [D] — moved

**§5 · Messages and safety tools**

- A19 · Inbox [B] — changed
- A21 · Inbox locked [B] — changed
- MS-01 · "Can we talk?" request: send [D] — changed
- MS-02 · Request sent [D] — keep
- MS-03 · "Can we talk?" received [D] — changed
- MS-04 · Request outcome (sender's view) [D accepted; P otherwise] — keep
- A20 · DM thread (conversation) [B] — changed
- MS-05 · Conversation info [P] — changed
- MS-06 · Message actions sheet [D] — keep
- MS-07 · Edit a message [D] — keep
- MS-08 · Delete a message [D] — keep
- MS-09 · Read receipts switch [D] — keep
- A6 · Sticker picker in a DM [B picker; D in DMs] — changed
- MS-10 · Voice input: first-use notice — MERGED into X-18
- MS-11 · Heavy-words nudge (writer's side) [B] — keep
- MS-12 · Mute [D] — keep
- N10 · Block confirm [B in A15] — changed
- MS-13 · Blocked a crew mate [D] — keep
- N37 · Blocked list [B] — changed
- MS-14 · Unblock confirm [P] — changed
- N9 · Report sheet [B text; flow P] — keep
- MS-15 · Report sent [D] — keep
- MS-16 · "I'm worried about him" [D] — keep
- MS-17 · Worried: sent [D] — keep
- MS-18 · Staff notices [D] — keep
- MS-19 · Decision notice (removal or timeout) [D] — keep
- MS-20 · "Ask for a second look" [D] — keep
- MS-21 · Appeal outcome [D] — keep
- MS-22 · Ask-an-expert thread — MERGED into HP-22
- MS-23 · Booking thread (member side) [P; pro side E5 B] — keep
- MS-24 · "Why am I seeing this?" [P] — changed
- MS-25 · Delete a conversation [P] — keep
- A26 · Notification centre [B] — changed
- MS-26 · Notification permission ask [P] — keep
- MS-27 · Neutral lock-screen preview [D] — changed

**§6 · Profile and Settings**

- A14 · My profile [B] — changed
- N27 · Days you showed up (history) [D] — NEW
- PF-01 · How others see me [P] — keep
- A15 · Member profile [B] — NEW (in the mock-up; no Inventory v2 entry)
- N14 · Edit profile [P] — keep
- PF-02 · My avatar [D] — keep
- PF-03 · My Man Power [D] — changed
- PF-04 · Use my Man Power — REMOVED
- PF-05 · How Man Power works [D] — changed
- PF-06 · My milestones [D] — changed
- N103 · Shoutouts received [D] — keep
- PF-07 · My pros and bookings [D] — keep
- A17 · Saved [B] — NEW (in the mock-up; no Inventory v2 entry)
- A25 · My grootman [B] — NEW (in the mock-up; no Inventory v2 entry)
- S1 · Settings [B] — changed
- N113 · Phone mode [D] — changed
- ST-01 · Switch mode: what changes [D] — keep
- ST-02 · Fine-tune my mode [P] — keep
- ST-03 · Low battery: switch to saver? [P] — keep
- ST-04 · Language [D] — changed
- ST-25 · Pick your area ("Near you") [D] — NEW
- N31 · Accessibility and read-aloud [D] — changed
- ST-05 · Voice input: first-time notice — MERGED into X-18
- ST-06 · Messages and privacy [D] — changed
- ST-07 · Turn off read receipts? [D] — keep
- ST-08 · Who sees my mood ring [D] — changed
- N32 · Notifications and quiet hours [D] — changed
- ST-09 · SMS reminders [D] — keep
- S2 · Privacy centre [B] — changed
- ST-10 · Research: your say [D] — changed
- ST-11 · Join a study (Tier B) [R] — changed
- ST-12 · Interview or group consent (Tier C) [R] — keep
- ST-13 · Leave a study [D] — changed
- ST-26 · Research prompt (micro-survey) [D] — NEW
- ST-14 · Your data helped [P] — keep
- ST-15 · Today's mood on the map [D] — changed
- ST-16 · Back up my journal and goals [D] — keep
- ST-17 · Dead-zone forecast [D] — keep
- ST-18 · Who can see my details [P] — keep
- N33 · Access log [P] — changed
- N34 · Consent receipts [P] — keep
- ST-19 · Receipt detail [P] — keep
- N37 · Blocked list [B] — changed
- N35 · Download my data [B] — changed
- ST-20 · Sponsor code [D] — changed
- ST-21 · PIN and quick exit [D] — changed
- ST-22 · Shared phone check-up [P] — changed
- ST-24 · Choose an app icon [D] — NEW
- N39 · Devices and sessions [P] — keep
- N40 · Change passphrase / new recovery codes [P] — changed
- N41 · About and legal [B] — keep
- ST-27 · Contact us [P] — NEW
- N38 · Log out [B] — keep
- N36 · Delete my account [B] — changed
- ST-23 · Deletion pending [D] — changed
- N104 · Goodbye [D] — changed
- BM-26 · Awards (in Profile) [D] — moved from §3; renamed
- BM-27 · Cast a vote [P] — moved from §3
- BM-28 · Vote saved and results [P] — moved from §3

**§7 · Grootman (mentor) journey**

- GM-01 · Become a grootman [P] — changed
- GM-49 · Become a grootman later (pay-it-forward card) [D] — NEW
- GM-02 · Grootman application [P] — changed
- GM-03 · Invitation from the coordinator [P] — keep
- GM-04 · Application status [P] — changed
- GM-05 · Vetting steps [P] — keep
- GM-06 · Grootman notice and agreement (role consents) [P] — changed
- N54 · Grootman onboarding and training [P] — changed
- GM-07 · Training module [P] — keep
- GM-08 · Training check [P] — keep
- GM-09 · You're a grootman [P] — keep
- N52 · Grootman home [P] — changed
- GM-10 · Match suggestion [D] — changed
- GM-11 · My men [P] — changed
- N53 · Mentee view (limited) [P] — changed
- GM-12 · Mentee conversation [D] — changed
- GM-13 · Plan a check-in [P] — keep
- GM-47 · Set a task (grootman) [D] — NEW
- GM-14 · Voice call [R] — keep
- GM-15 · Crews I guide [D] — keep
- GM-16 · Crew huddle: guide view [D] — changed
- GM-17 · Crew reports (guide view) [P] — changed
- GM-18 · Rally words waiting (grootman on duty) [D] — keep
- GM-19 · Co-sign requests [P] — keep
- N117 · Co-sign request (co-signer's view) [D] — changed
- GM-20 · Suggest a tweak [D] — keep
- GM-21 · I can't co-sign this one [P] — keep
- GM-22 · Co-signed goal progress [P] — keep
- GM-23 · "I'm worried about him" (grootman) [D] — keep
- GM-24 · Worried flag sent [D] — keep
- GM-25 · If he's in danger: hand-off card [P] — changed
- GM-26 · After a hand-off: support offer [P] — changed
- GM-27 · Grootman rules [P] — changed
- GM-28 · Grootman awards ("most likely to") [P] — changed
- GM-29 · My pay [P] — keep
- GM-30 · My support [P] — changed
- GM-48 · Grootman huddle [D] — NEW
- GM-31 · What's recorded about me [P] — changed
- GM-32 · Pairing ended or he asked for another [P] — changed
- GM-33 · Paused while a report is reviewed [P] — changed
- GM-34 · Take a break [P] — keep
- GM-35 · Step back [P] — changed
- N106 · Goodbye (grootman) [P] — changed
- GM-36 · Coordinator home [P] — changed
- GM-37 · Applications queue [P] — keep
- GM-38 · Applicant review and decision [P] — keep
- GM-39 · Training progress [P] — keep
- GM-40 · Match a man with a grootman [D] — changed
- GM-41 · Caseloads and waitlist [D] — changed
- GM-42 · "Ask for another" requests [D] — keep
- GM-43 · Grootman support log [P] — keep
- GM-44 · Reports about grootmen [P] — changed
- GM-45 · Breaks and step-back handovers [P] — keep
- GM-46 · Grootman settings (open values) [P] — changed

**§8 · Professional (pro) journey**

- PR-01 · Professional notice [P] — changed
- N42 · Professional agreement and ethics [P] — changed
- E1 · Professional onboarding (your practice) [B] — keep
- E2 · Verify credentials [B] — changed
- PR-02 · Prove it's you: ID, live selfie, reference [D] — keep
- /mfa/enrol · Set up your second factor [B] — keep
- /mfa · Second-factor sign-in [B] — changed
- E3 · Verification status [B] — changed
- PR-03 · More information needed [P] — keep
- PR-04 · Not verified, and appeal [P] — keep
- N107 · Professional walk-out (verified welcome) [P] — changed
- N49 · Professional profile editor [P] — changed
- N45 · Availability and on-call rota [P] — changed
- N44 · Alert settings [D] — changed
- N51 · My pay [D] — changed
- E4 · Today (expert dashboard) [B] — changed
- PR-05 · Registration re-check [D] — keep
- PR-06 · Status strip and status page [D] — keep
- PR-07 · Incoming on-call alert [D] — changed
- /expert · On-call queue [B] — changed
- PR-08 · Why are you opening this? [B] — changed
- N43 · Ticket detail [D] — keep
- PR-09 · Lease reminder and "returned to the queue" [D] — changed
- /review · Distress queue [B] — changed
- PR-10 · Distress item outcome [D] — changed
- PR-11 · Worried flag check-in [D] — changed
- PR-12 · Ask-first notice status [D] — changed
- PR-13 · Care thread (professional side) [D] — changed
- PR-14 · Ask him to share his location [D] — keep
- PR-15 · Location received [D] — changed
- PR-16 · Quiet after a reply [D] — keep
- PR-17 · Next-morning follow-ups [D] — keep
- PR-18 · Close or hand over [D] — changed
- PR-51 · Shift summary [D] — NEW
- PR-19 · Practice shift [D] — keep
- PR-20 · Ask an expert inbox [D] — changed
- PR-21 · Answer a question [D] — keep
- N46 · Bookings list [P] — changed
- PR-22 · Booking request detail [P] — keep
- PR-23 · Reschedule, cancel or no-show [P] — keep
- PR-24 · Details he shared with you [D] — changed
- PR-48 · Request journal entries [D] — NEW
- PR-49 · Shared journal entries [D] — NEW
- PR-50 · Set a task (pro) [D] — NEW
- PR-52 · His tool use and trends (with consent) [D] — NEW
- PR-25 · Before the session [P] — changed
- E5 · Session thread [B] — keep
- N47 · Session room [R] — keep
- PR-26 · Session notes [D] — keep
- PR-27 · AI transcript and summary sign-off [R] — changed
- PR-28 · Export notes to my practice system [D] — keep
- PR-29 · His request for his notes [D] — keep
- PR-30 · Correction request from him [P] — keep
- PR-31 · Ask for edit history [D] — keep
- PR-32 · Edit history received [D] — keep
- PR-33 · Refer out [D] — keep
- PR-34 · My referrals [D] — keep
- PR-35 · Sponsor-funded sessions — REMOVED
- PR-36 · My lessons [P] — keep
- N120 · Lesson authoring: SMART templates [D] — changed
- PR-37 · Second-expert review [P] — keep
- PR-38 · Course outline drafting help [P] — changed
- PR-39 · Host a live talk (Indaba) [P] — keep
- PR-40 · Rally moments and pinned resources [B] — keep
- N48 · Supervision [P] — keep
- PR-53 · Pro huddle [D] — NEW
- PR-41 · What the system watches — MERGED into MD-21
- PR-42 · My record [D] — changed
- PR-43 · Exposure and breaks [D] — keep
- PR-44 · Awards and ratings (professional view) [P] — changed
- N50 · CPD course [D] — changed
- PR-45 · Pause or step back [P] — changed
- PR-46 · Hand over open work [P] — keep
- N105 · Goodbye (professional) [P] — changed
- PR-47 · Suspended, lapsed or removed [P] — keep
- PR-54 · A report about you [P] — NEW

**§9 · Moderators**

- N61 · Moderator onboarding and training [D/P] — changed
- MD-26 · Join by invite link [D] — NEW
- MD-01 · Staff notice (read and acknowledge) [P] — changed
- MD-02 · Optional staff consents [P] — changed
- MD-03 · Shift hub (Today) [P] — changed
- D1 · Room health [B] — keep
- MD-04 · Room rules, pins and auto-rules [D] — changed
- MD-05 · Pinned posts manager — MERGED into MD-04
- MD-06 · Room auto-rules — MERGED into MD-04
- MD-07 · Held posts (approve or remove) [D] — changed
- MD-27 · Spam burst: hold all [D] — NEW
- N60 · Room requests approval [P] — changed
- D2 · Moderator queue (mock-up) — MERGED into /moderate
- /moderate · Reports queue [B] — changed
- MD-08 · Report detail [D] — changed
- MD-09 · Decision sheet (keep or remove, with reason) [D] — changed
- MD-10 · Member actions panel [D/P] — keep
- MD-11 · Timeout sheet [D] — changed
- MD-12 · Rally requests [D] — changed
- MD-28 · Live talk moderation [P] — NEW
- MD-13 · Next-shift review of auto-opened words [D] — keep
- MD-14 · Worried-flag marker (staff view) [D] — keep
- MD-15 · Edit history (staff only) [D] — keep
- MD-16 · Send edit history to a professional [D] — changed
- N56 · Appeals queue ("Ask for a second look") [D] — changed
- N57 · QA second review [D] — changed
- D3 · Escalation [B] — changed
- N55 · Statutory report [D, UNSIGNED] — changed
- MD-17 · Request-abuse queue ("Something feels off") [P] — keep
- N58 · Shift wellbeing: exposure counter, break prompt, end-of-shift check-in [D] — changed
- MD-18 · Shift handover [P] — changed
- N59 · Moderators' room (private peer space) [D] — changed
- MD-19 · Policy library and runbook [P] — keep
- MD-20 · Practice shift [P] — keep
- MD-21 · What the system watches you for [P] — changed
- MD-22 · My record [P] — changed
- MD-23 · Moderation log (audit trail view) [P] — keep
- MD-24 · Moderator alert settings [P] — changed
- MD-25 · Access paused or removed [P] — keep
- N106 · Goodbye (moderator) [P] — changed

**§10 · Admin, partners, sponsors and research**

- N62 · Admin cockpit [D] — changed
- N72 · Staff and roles [P] — keep
- AD-01 · Role permissions matrix [P] — changed
- AD-02 · Two-person approvals [P] — keep
- AD-03 · Access review (join, move, leave) [P] — keep
- AD-04 · Break-glass record [P] — changed
- /verify · Verify professionals [B] — changed
- AD-05 · Credential re-check queue [P] — keep
- N112 · Professional ratings oversight [D] — changed
- AD-06 · Grootman coordination — MERGED into GM-36
- AD-07 · Audit log viewer [P] — keep
- N73 · Audit chain verify [B tool; P screen] — keep
- AD-18 · Decryption monitor [P] — NEW
- N63 · Incident doc [D] — keep
- N64 · Breach flow [D] — keep
- N65 · Rights requests [D] — changed
- N69 · Transparency report builder [D] — changed
- AD-08 · Verified numbers list [P screen; D rule] — changed
- AD-09 · Record a dial check [P] — changed
- AD-19 · Dial-check audit sample [P] — NEW
- N71 · Clinical rules status [B banner; P screen] — keep
- N70 · Content management [P] — changed
- AD-10 · Content and course sign-off [D rule; P screen] — changed
- AD-11 · Man Power catalogue — REMOVED
- AD-12 · Man Power code issuance — REMOVED
- AD-13 · Man Power earn rules [D rules] — changed
- AD-14 · Config [P] — changed
- N67 · System health [B monitors; D views] — keep
- N66 · Roster and staffing [D] — changed
- AD-15 · Load-shedding plan [D design; R build] — keep
- AD-16 · Demo and hallway-test controls [D] — changed
- CP-01 · Partner verification review [D role; R screen] — keep
- CP-02 · Partner listing editor [P] — changed
- N123 · Partner onboarding and verification [R] — keep
- CP-03 · Partner agreement [R] — keep
- CP-04 · Partner webinar submission [D] — keep
- CP-05 · Partner dashboard [R] — keep
- SP-01 · Sponsor sign-in [P] — keep
- SP-02 · Sponsor contract and pool setup [P] — keep
- N75 · Sponsor dashboard (Tier 1) [D] — changed
- SP-03 · Sponsor codes [D codes; P screen] — keep
- SP-04 · Session pool counts [D] — changed
- SP-05 · Group-total report download [P] — changed
- SP-06 · General pool (CSR and grants) [D pool; P screen] — keep
- AD-17 · Brother's fund requests [D] — NEW
- RS-01 · Research console home [D] — changed
- RS-02 · Study register and ethics gate [D] — changed
- RS-03 · Synthetic twin workspace [D] — changed
- RS-08 · Coding workspace (codebook suggestions) [R] — NEW
- RS-04 · Run on real data and disclosure check [D design; R real data] — changed
- N68 · Data releases [D] — changed
- N78 · Public release register and transparency report [D] — changed
- N74 · Open indicators (Tier 0) [D] — changed
- N77 · Methodology and disclosure policy [D] — keep
- RS-05 · Consent tiers overview [P] — keep
- RS-06 · Research ID custodian [D separation; P screen] — keep
- RS-07 · R9 sub-study governance [D] — changed
- N76 · Research request (Tier 2) [R] — keep

**§11 · Screens and states that cut across every journey**

- X-01 · Help route on every screen [B] — keep
- X-02 · Back control [B] — keep
- X-03 · Status line [D] — keep
- N79 · Offline, queued, not sent [D] — changed
- X-04 · Encrypted offline queue and sync [D] — changed
- N80 · Needs signal [D] — keep
- X-05 · Connected but nothing gets through ("lie-fi") [P] — keep
- X-06 · Cold open with no signal [D fix] — changed
- X-07 · Phone mode indicator [D] — keep
- X-08 · Low-battery offer [D] — keep
- X-09 · Dead-zone forecast and "get ready" [D forecast; P prefetch] — keep
- X-10 · Power cut (load-shedding) state [D design; R build] — changed
- N81 · Busy page (server under strain) [B] — changed
- N82 · Update available [P] — keep
- N83 · Storage cleared by the phone [P] — keep
- X-11 · Edited on two phones [R] — keep
- X-32 · Install to home screen — MERGED into ON-01
- N6 · Session expired or signed out elsewhere [P] — changed
- X-12 · Staff idle sign-out [D] — keep
- +error · Something went wrong [B] — keep
- X-13 · Notification permission prompt [P] — keep
- X-14 · Lock-screen notification text [D] — changed
- X-15 · Page not found (404) [P] — keep
- N84 · Maintenance [P] — keep
- N85 · Empty states for every list [B some; D all] — keep
- X-16 · Language switcher and its effects [B/D] — changed
- X-17 · Read-aloud control [D] — keep
- X-18 · Voice input and first-use notice [D voice; P notice] — changed
- X-19 · Accessibility baseline [B/D] — changed
- X-33 · Offline placeholder art [D] — keep
- X-20 · Notification badge (batched) [B] — keep
- X-21 · Toasts and confirmations [D] — changed
- X-22 · "Did that help?" sheet [D] — changed
- X-25 · Consent receipt [P] — keep
- X-36 · Role consents (staff) [D] — NEW
- X-37 · Make it work for me (staff customisation) [D] — NEW
- X-38 · Applicant waiting room [D] — NEW
- X-39 · Demo tour (applicants) [D] — NEW
- X-40 · Public Majita wall (read-only, applicants) [D] — NEW
- X-41 · Flexes (team board, opt-in) [D] — NEW
- X-42 · Cross-role huddle [D] — NEW
- X-26 · "Not an emergency service" notice [P app; D website] — changed
- X-27 · Who runs this app [D fix] — keep
- X-28 · DEMO DATA badge and synthetic-data banner [B] — keep
- X-29 · Demo crisis ticket label [D] — keep
- X-30 · Practice marker (staff) [P] — keep
- X-23 · Unsigned clinical rules banner (staff) [B] — keep
- X-24 · Staff status strip [P] — keep
- X-31 · PIN lock and quick exit [D] — keep
- X-34 · No-JavaScript route to help [B] — keep
- X-35 · Known defect: the false "numbers re-checked" notification [B · defect, to remove] — changed

**§12 · Channels outside the app: WhatsApp and USSD**

- CH-W1 · WhatsApp menu (front door) [D surface; P screen] — NEW
- CH-W2 · WhatsApp: what is MCSA + install link [D surface; P screen] — NEW
- CH-W3 · WhatsApp: distress message in → fixed help block only [D surface; P screen] — NEW
- CH-W4 · WhatsApp: event notice and opt-out [D surface; P screen] — NEW
- CH-U00 · USSD start [D draft; R build] — NEW
- CH-U01 · USSD 1 Help now [D draft; R build] — NEW
- CH-U02 · USSD 1.1 Show help numbers [D draft; R build] — NEW
- CH-U03 · USSD 1.2 A counsellor calls me (+ done) [D draft; R build] — NEW
- CH-U04 · USSD 1.3 Someone else is in danger [D draft; R build] — NEW
- CH-U05 · USSD 1.4 Things are hard at home [D draft; R build] — NEW
- CH-U06 · USSD 2 Meet-ups: pick province [D draft; R build] — NEW
- CH-U07 · USSD 2 Meet-ups: town and events + SMS reminder [D draft; R build] — NEW
- CH-U08 · USSD 3 A small step today [D draft; R build] — NEW
- CH-U09 · USSD 4 Talk to a grootman [D draft; R build] — NEW
- CH-U10 · USSD 4.1 Ask a grootman to call me [D draft; R build] — NEW
- CH-U11 · USSD 4.2 Crews that meet near me [D draft; R build] — NEW
- CH-U12 · USSD 5 Language [D draft; R build] — NEW

## §1 · A man's first visit: install, welcome and onboarding

_49 entries._

### ON-01 · Install prompt [D] — changed
- **Verb:** Foundation (keeps Help on the phone). **Who:** any visitor whose browser offers install (mainly Android).
- **From → to:** A0 after the first visit, or a later visit → home-screen icon → N1. One shared install screen for all roles (X-32 merged here, Δ036).
- **Layout** [Claude layout]: Help route (C03) → icon preview tile (C11) → one line on why → ★"Add to home screen" (C15 primary) → "Not now" (C15 text, same weight) → "Choose an icon" link (ST-24).
- **Components:** C03, C11, C15.
- **Functions:** "Add to home screen" → browser install dialog, then asks the browser to keep storage → home-screen icon. "Not now" → closes; not shown again for a while (interval OPEN). Icon choice → ST-24 (neutral icon offered, Δ029; whether an installed web app can change its icon is not checked).
- **States:** already installed (hidden); no browser prompt (iPhone → ON-02, else nothing); offline (hidden).
- **Data & rules:** stores only "prompt dismissed" on the phone. Never blocks the landing or the help card; no nagging (H7). Home-screen shortcuts Check in, Help, My crew are added with install (Δ147; iPhone support not verified).
- **Since 20 Oct:** Δ029 neutral icon; Δ036 one shared install screen; Δ147 shortcuts.

### ON-02 · Add to home screen on iPhone [P] — changed
- **Verb:** Foundation. **Who:** a visitor on an iPhone browser (no install prompt).
- **From → to:** A0 or Settings → back where he was.
- **Layout** [inventory order]: Help route → three picture steps → why it matters line → ★"Got it".
- **Components:** C03, C11, C15, C21.
- **Functions:** "Got it" → closes, back to the previous screen. Read-aloud (C21) → reads the steps.
- **States:** already installed (hidden); read-aloud on request.
- **Data & rules:** nothing stored. Honest copy: iPhone web notifications need the app on the home screen. Neutral icon choice as in ON-01 (Δ029).
- **Since 20 Oct:** Δ029.

### ON-03 · Getting your phone ready [P] — keep
- **Verb:** Foundation. **Who:** a first-time visitor while the app saves itself for offline use.
- **From → to:** first load of A0 → stays on A0 (non-blocking banner).
- **Layout** [inventory]: slim banner at the top of A0 with plain-words progress → "Ready offline" when done. (Help route: the host screen's C03, unchanged.)
- **Components:** C07 (banner variant), C03.
- **Functions:** none interactive; "Help is saved" link (C03) stays usable during saving.
- **States:** saving; ready; partly saved ("Help is saved. The rest will finish next time you have signal."); failed (help link still shown).
- **Data & rules:** app files only. The help card is always saved first; failed parts retry alone.

### N1 · Splash / app start [P] — changed
- **Verb:** Foundation. **Who:** anyone opening the installed app.
- **From → to:** home-screen icon → N4 (PIN set) / A0 (signed out) / **A4 Majita with the Today card** (signed in, Δ055).
- **Also linked (derived from the other entries' routes; not hand-checked):** out to ON-24.
- **Layout** [inventory]: full MCSA logo → offline-ready mark. Nothing else. (A splash with no controls; the next screen opens with the Help route first — Claude reading.)
- **Components:** none from the catalogue (the offline-ready mark is splash-only art).
- **Functions:** none; routes automatically.
- **States:** offline (routes using encrypted sign-in state on the phone); update waiting (N82 after load).
- **Data & rules:** reads encrypted sign-in state on the phone only. Help route: not shown on the splash; the splash never delays /help.
- **Since 20 Oct:** Δ055 opens on Majita with the Today card.

### A0 · Landing [B] — changed
- **Verb:** Show up (front door). **Who:** a man arriving from the podcast, CPUT, a partner's community, an event QR code, a share card or a WhatsApp link.
- **From → to:** link or icon → ON-27 ("Take me to majita"), /help ("I need help now"), N5 (after the ON-27 18+ tap), /signin, ON-05, A1 (small staff link).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N1, N104, N38, ON-03; out to ON-01, ON-02, ON-03, ST-04.
- **Layout** [inventory order; changes marked]: brand mark → "I need help now" (C03; first in focus order) → avatar wall (art) → headline "Majita. Real talk. Real backup." and tag line → ★"Take me to majita" → on that tap: **18+ confirmation, one tap, before any content (ON-27, inline)** → language chips (C14/C23) → "Need it bigger or read aloud?" chip → ON-08 [P] → free webinars link → "I already have an account — sign in" [P] → "What is MCSA?" [P] → small link "Joining as a grootman, pro or moderator?" (Δ156) → footer "Help is always one tap away — no account needed." → fine print "MCSA is for men 18 and over. Your data is never sold." [P].
- **Components:** C03, C08, C13 (wall), C14, C15, C23, C27.
- **Functions:** language chip → sets language on the phone. "Take me to majita" → ON-27 (18+ confirmation). "I need help now" → /help, no account. Webinars → ON-27 (18+), then N5. Sign in → /signin. "What is MCSA?" → ON-05. Staff link → A1 (staff paths). Invite code entry (ON-31) only if the founding-cohort launch needs one [P].
- **States:** first visit; returning signed out; returning signed in (auto-routed to A4); offline (placeholder art C27); JavaScript off (routes to /help) [B]; demo (C08).
- **Data & rules:** language remembered on the phone only; a WhatsApp arrival is never linked to his account. No account, consent or sign-in stands between him and help; a man in a hard moment never faces a role choice (Δ156).
- **Since 20 Oct:** Δ001 18+ before content, account only when needed; Δ156 the man's path first, staff by a small link; Δ164 invite-only launch, Help open to anyone.

### ON-27 · 18+ confirmation [D] — NEW
- **Verb:** Foundation (legal gate). **Who:** a man who tapped "Take me to majita".
- **From → to:** shown **on the landing (A0), inline**, as decided ("the landing carries language, Help and a one-tap 18+ confirmation before any content") → ON-28. A separate step is only an option.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from ON-05, ON-31.
- **Layout** [Claude layout inside A0]: Help route above → one line "MCSA is for men 18 and over." → ★"I'm 18 or older" → "I'm under 18" (text button).
- **Components:** C03, C15.
- **Functions:** "I'm 18 or older" → ON-28, or N5 if he came from the webinars link. "I'm under 18" → ON-07 (help for under-18s).
- **States:** offline (works; nothing sent).
- **Data & rules:** no content before this tap; Help stays reachable before it (Δ001). The only gates are legal (Δ002).
- **Source:** canonical 24 Oct (Δ001); 26 Oct path "18+ check and POPIA consent" (Δ157).

### ON-28 · Welcome story (skippable) [D] — NEW
- **Verb:** Show up. **Who:** a new man after the 18+ tap.
- **From → to:** ON-27 → A2 (consent). Order story-before-consent is Claude's reading of 24 Oct ("then a short, skippable welcome story, then value") with 26 Oct ("18+ check and POPIA consent → optional customise"); confidence medium.
- **Layout** [Claude layout]: Help route → 3–4 short story panels → "Skip" always visible top right → ★"Next" / "Let's go" on the last panel.
- **Components:** C03, C11, C15, C21.
- **Functions:** "Next" → next panel. "Skip" → A2. "Let's go" → A2. Read-aloud → reads the panel.
- **States:** offline (panels saved with the app); reduced motion (no animation).
- **Data & rules:** nothing stored. Skippable (Δ001; "Welcome story: stays, skippable", 26 Oct, Δ150). No claims of outcomes; H17 courtesy.

### ON-31 · Invite code entry (founding cohort) [P] — NEW
- **Verb:** Show up. **Who:** a man joining during the invite-only launch.
- **From → to:** A0 or a shared invite link → ON-27.
- **Layout** [Claude layout]: Help route → one line on the founding cohort → code field → ★"Continue" → "I don't have a code".
- **Components:** C03, C15.
- **Functions:** "Continue" → checks the code, then ON-27. "I don't have a code" → explains how to join the cohort; Help stays open to anyone (Δ164).
- **States:** wrong code; offline (needs signal); link with code pre-filled.
- **Data & rules:** how the invite is entered is **not decided** (canonical 26 Oct names the cohort only); this screen is a proposal.

### ON-04 · Choose your language — MERGED into ST-04
- One shared language picker (Δ036). In joining, language is picked from the A0 chips (C23); the full picker is ST-04.

### ON-05 · What is MCSA? [P] — keep
- **Verb:** Show up. **Who:** a curious visitor, no account.
- **From → to:** A0 → back to A0 or on to ON-27.
- **Layout** [inventory]: Help route → explainer player (audio by default; data warning on video) → transcript → read-aloud → SASL clip where available → ★"Take me to majita".
- **Components:** C03, C15, C21, C26.
- **Functions:** play → plays the 30-second explainer. "Take me to majita" → ON-27. Back → A0.
- **States:** offline (transcript only if media not saved); loading; media failed (transcript shown).
- **Data & rules:** no tracking of who watched. No outcome claims; the transcript says MCSA is not an emergency or medical service [P].

### N5 · Free webinars, no account [D] — changed
- **Verb:** Grow. **Who:** anyone, before joining.
- **From → to:** A0, via ON-27 (the one-tap 18+ confirmation comes before any content, Δ001; no account needed) → webinar list and player → optional "Join MCSA to go deeper".
- **Layout** [inventory]: Help route → list (title, speaker, length) → player with audio/video toggle → download → transcript, captions, SASL → end card invitation.
- **Components:** C03, C16, C17, C21.
- **Functions:** pick → opens the player. Download → saves for offline with data used shown. "Join MCSA to go deeper" → ON-27, no pressure.
- **States:** empty list; offline (downloaded items only); downloading.
- **Data & rules:** no account, nothing stored about him. Indaba and events now sit under Courses for members (Δ087).
- **Since 20 Oct:** Δ001 (18+ tap before any content; applying it to public webinars is Claude's reading — confirm).

### A1 · Staff paths (from "Joining as a grootman, pro or moderator?") [B] — renamed
- **Verb:** Foundation (role fork). **Who:** someone who tapped the small staff link on A0. A man never needs this screen (Δ156).
- **From → to:** A0 small link → PR-01 (professional), GM-01 (grootman), MD-26 (moderator, invite link only). "Here for someone else" → ON-06 (kept from the old A1; where it now sits is not decided).
- **Layout** [Claude layout]: Help route (C03, first in focus order) → short title → three options as list rows (C16) → "I'm here for someone else" → "I'm here for myself" (back to the man's path, ON-27).
- **Components:** C03, C15, C16.
- **Functions:** Professional → PR-01. Grootman → GM-01 (§12.6 design stop). Moderator → explains moderators join by an invite link from an admin (MD-26). Someone else → ON-06. For myself → ON-27.
- **States:** offline (choice works).
- **Data & rules:** nothing stored until an account exists. Help comes before any fork (LOCKED, 26 Oct).
- **Since 20 Oct:** Δ001, Δ156 (first screen is the man's path; the role choice moves behind a link).

### ON-06 · Here for someone else [P] — changed
- **Verb:** Step up (for someone else). **Who:** a partner, family member or friend worried about a man.
- **From → to:** A1 → /directory, /help, ON-32, or back.
- **Layout** [inventory]: Help route → "If he's in danger now" with numbers (C29) → how to talk to him (guidance, clinician-UNSIGNED) → ★"For the people who love him" (ON-32) → directory link.
- **Components:** C03, C11, C21, C29.
- **Functions:** a number → dials (one tap). "For the people who love him" → ON-32. Directory → /directory.
- **States:** offline (saved guidance and the help card).
- **Data & rules:** no account; nothing stored; never asks for the other man's name or details; numbers only from the verified list (by label).
- **Since 20 Oct:** Δ192 the public page for the people who love him now carries the full guidance.

### ON-32 · For the people who love him (public page) [D] — NEW
- **Verb:** Step up. **Who:** anyone who loves a man: partner, family, friend. No account.
- **From → to:** ON-06, the website, a share link → /help, /directory.
- **Layout** [Claude layout]: Help route → "If he's in danger now" (C29) → how to notice and how to talk (plain, clinician-UNSIGNED) → what MCSA is (brotherhood, help, pros) → ★"Share MCSA with him" (C40) → directory link.
- **Components:** C03, C21, C29, C40.
- **Functions:** a number → dials. "Share MCSA with him" → the phone's share sheet with a public link. Directory → /directory.
- **States:** offline (cached page); read-aloud.
- **Data & rules:** no account, no data, **never reports on him** (Δ192). No sign-up asked.
- **Source:** canonical 29 Oct barrier fix B12 (Δ192); Barriers Audit v1.

### A2 · The deal (consent) [B] — changed
- **Verb:** Foundation. **Who:** a man joining.
- **From → to:** ON-28 → ON-29 (optional) → ON-30 offer → A4. "Not now — just show me the help numbers" → /help. (The under-18 answer now sits on ON-27.)
- **Layout** [4 Oct redesign, now the only consent screen, A2b merged (Δ208)]: Help route → live summary at top ("You're letting us… / You're not allowing…") → one card per topic (app experience, crisis features, messages, how you're feeling; **research removed**: it moves to Settings, Δ029), each with a toggle, a plain line and "Tell me more" → wall-visibility line ("Your wall posts show your handle, not your name. They can be read by members, MCSA staff, and screened applicants (read-only). You can delete a post at any time.", UNSIGNED, Δ159) → responsible party, Information Officer, right to complain → full-notice link → acknowledgements (18+ already confirmed on ON-27; "I've read this") → ★"Continue" → "Not now — just show me the help numbers".
- **Components:** C03, C11, C15, C21, C25.
- **Functions:** toggle → sets that purpose (all off by default, lawyer confirms). "Tell me more" → per-source toggles. Full notice → notice page. "Continue" → stores answers on the phone until the account exists, then ON-29. "Not now" → /help.
- **States:** offline (notice saved; answers kept on the phone); loading the full notice.
- **Data & rules:** stored with a wording version and a hash of the notice text once the account exists. Help is never behind consent; only legal gates (Δ002). Research switch is no longer asked here (Δ029; ST-10). Fixes before real users (no "12 months", no "hosting in SA", five languages, the (Pty) Ltd name blank until confirmed; soften "Nothing you agree to here can be used against you"). Feelings consent stays required behind a config flag until the lawyer decides.
- **Since 20 Oct:** Δ001; Δ002; Δ157 order 18+ → consent → customise; Δ159 wall line; Δ208 one consent screen.

### ON-29 · Make it work better for me [D] — NEW
- **Verb:** Show up. **Who:** a man after consent (optional, about 5 taps).
- **From → to:** A2 → ON-30 offer → A4.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to N31, ST-04.
- **Layout** [Claude layout]: Help route → step dots (1–5) → one question per step: what he's here for (N98 picks) · "steady me" or "get me going" · language (C23) · what makes it easier to use (ON-08 options) · interests → ★"Next" / "Done" → "Skip" always visible.
- **Components:** C03, C14, C15, C23.
- **Functions:** each choice → saved on the phone; the app adapts on his phone only. "Skip" → ON-30 offer. "Done" → ON-30 offer.
- **States:** offline (all on the phone); partly answered.
- **Data & rules:** adapts on the phone only; he can see and reset it (Settings). Never guesses his condition (Δ126). Levels he picks; after a heavy check-in the steady view is offered for the day, never forced.
- **Since 20 Oct:** Δ150, Δ126.

### ON-30 · Show me around (offer and stops) [D] — NEW
- **Verb:** Show up. **Who:** men, grootmen and pros (no moderators).
- **From → to:** ON-29 (first open) or A14 Profile → up to 5 stops on real screens → ends on A4 with space.
- **Layout** [spec; Claude layout for the offer]: Help route stays visible → offer card "Want me to show you around?" → ★"Show me around" and "I'll look around myself" **same size** → each stop is a C36 overlay on the real screen with one light line and Next, Back and Skip (spec rule 3, DRAFT).
- **Components:** C15, C36, C03.
- **Functions:** "Show me around" → first stop. "I'll look around myself" → A4. "Next" → next stop (no timers). Profile entry → replay the tour or one stop (Δ183).
- **States:** never offered after a heavy check-in, on the help path or in a care thread; offline (works); calm screen and read-aloud respected.
- **Data & rules:** group counts of starts and finishes only (groups of 10+); a "tour seen" flag on his phone (spec, DRAFT). Never covers Help; real screens only, no fake content; nothing depends on it; R17 is tested without it (Δ171). Replaces ON-16 Quick tour.
- **Since 20 Oct:** Δ173, Δ183, Δ171.

### ON-07 · Under 18: help for you [D] — changed
- **Verb:** Step up. **Who:** a visitor who says he is under 18.
- **From → to:** ON-27 ("I'm under 18") → /help; no account.
- **Layout** [inventory]: Help route → kind line that MCSA is for men 18 and over → youth help resources → the general help card (C29) → "Back".
- **Components:** C03, C29, C15.
- **Functions:** a number → dials. "Back" → A0.
- **States:** offline (help card saved).
- **Data & rules:** nothing stored, not even the age answer. No youth line is in the verified list yet; the general help card shows until one is sourced and dialled. The only gates are legal (Δ002).
- **Since 20 Oct:** Δ002 (the 18+ gate now sits on ON-27, not A2).

### A2b · Your data, your call — MERGED into A2
- One consent screen (Δ208; the 4 Oct redesign).

### ON-08 · Make it easier to read and hear [D] — changed
- **Verb:** Foundation. **Who:** every man joining; also early from the A0 chip.
- **From → to:** inside ON-29 (accessibility step) or the A0 chip → back where he was. Full set in N31.
- **Layout** [inventory, renamed by function (Δ040)]: Help route → focus mode → easier reading (size, spacing, line length, his choice of font) → high contrast within the brown system → read-aloud → calm screen (no animation, sounds or haptics) → predictable layout → no surprise changes → language → optional presets (stored on his phone only) → ★"Done" → "Skip, I'm fine".
- **Components:** C03, C14, C15, C21, C23.
- **Functions:** each setting → applies at once. Preset → applies a set, stored on the phone only. "Done"/"Skip" → back.
- **States:** offline (all on the phone); no phone voice for a language (honest note).
- **Data & rules:** presets on the phone only (a condition is special personal information). Nothing flashes more than 3 times a second. No "dyslexia font" promised. Accessibility is part of onboarding, like language (Δ029).
- **Since 20 Oct:** Δ029, Δ040, Δ150.

### ON-09 · Privacy and safety on this phone [D] — changed
- **Verb:** Foundation. **Who:** every man joining.
- **From → to:** after consent → next joining step. Icon, leave-no-trace, duress PIN and visibility moved to ST-21/ST-22/ST-24 (Δ066).
- **Layout** [Claude layout, reduced per Δ066]: Help route → quick exit, with a try-it button → app PIN: "Set one now or later. Help never needs your PIN." (offered once) → ★"Continue".
- **Components:** C03, C06, C15.
- **Functions:** try quick exit → demonstrates the neutral screen. Set PIN → N4. "Continue" → next step.
- **States:** offline (on-phone settings work).
- **Data & rules:** PIN never leaves the phone. Only quick exit and the PIN in joining, the PIN once (Δ066). Where ON-09 sits in the shortened 26 Oct joining path is not decided (Claude's reading: inside ON-29 or right after it).
- **Since 20 Oct:** Δ066.

### A3 · Describe your avatar [D] — changed
- **Verb:** Show up (identity). **Who:** a man (skippable); also from PF-02.
- **From → to:** first time he needs a public identity (with N2, Claude's reading) or PF-02 → ON-10 → ON-11, or ON-12 (ready-made) → ON-13.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from ON-23.
- **Layout** [inventory]: Help route → "Describe your avatar" text box with example prompts → voice input (C22) → note "No photos. Describe a look, not a real person." → ★"Make my avatar" → "Choose a ready-made one instead" → "Skip for now"; demo label in the demo.
- **Components:** C03, C08, C15, C22, C13.
- **Functions:** "Make my avatar" → rule-based heavy-words pre-sort first (distress → help, never to the image service), blocklist, then ON-10. Ready-made → ON-12. Skip → back.
- **States:** demo (pre-made only, AI spend $0); live generation off until the legal gate opens; offline ("Needs signal…"); description blocked (plain reason).
- **Data & rules:** text only; description not kept after generation; no handle or account ID sent to the provider; POPIA s72 check before go-live. Replaces the builder (Δ201, Δ207): the builder screens in the repo mock-up (A3) and the 4 Sep designs (A1.3; AV0–AV10, AVR) are retired. Position in joining after 26 Oct is not decided.
- **Since 20 Oct:** Δ201, Δ207.

### ON-10 · Making your avatar [P] — keep
- **Verb:** Show up. **Who:** a man who sent a description.
- **From → to:** A3 → ON-11.
- **Layout** [inventory]: Help route → "Drawing you…" with plain progress → "Cancel".
- **Components:** C03, C15, C07.
- **Functions:** "Cancel" → back to A3.
- **States:** loading; slow; failed ("…Your description wasn't saved. Try again, or pick a ready-made one."); signal lost (offers ON-12); AI spend cap hit ("Avatars are paused for now. Pick a ready-made one.").
- **Data & rules:** nothing kept if it fails; a failed attempt doesn't count [P]; the spend cap switches avatars off, never help.

### ON-11 · Pick your avatar [D] — keep
- **Verb:** Show up. **Who:** a man with one or two attempts.
- **From → to:** ON-10 → ON-13.
- **Layout** [inventory]: Help route → attempts side by side (with text descriptions for screen readers) → preview at three sizes [P] → ★"This is me" → "Try once more" (while attempts remain) → "Pick a ready-made one".
- **Components:** C03, C13, C15.
- **Functions:** "This is me" → stores the chosen image, ON-13. "Try once more" → ON-10 (cap: once or twice, operator 19 Oct). Ready-made → ON-12.
- **States:** last attempt used ("Try once more" hidden).
- **Data & rules:** unchosen attempts deleted [P]; later changes via the do-over (ON-21); the image is reportable and removable like a post.

### ON-12 · Ready-made avatars [D] — keep
- **Verb:** Show up. **Who:** anyone who skips generation, any demo user, anyone offline.
- **From → to:** A3, ON-10, ON-11 or PF-02 → ON-13.
- **Layout** [inventory]: Help route → gallery of pre-made images in the house style, each with a text description → ★"This is me".
- **Components:** C03, C13, C15, C27.
- **Functions:** pick an image → selects it. "This is me" → ON-13.
- **States:** offline (saved images, or placeholder art); demo label (C08).
- **Data & rules:** stores which image he chose. Always available. Pre-made images need a licence; the repo's 10 preset images are the fallback.

### ON-13 · Pick your scene [D] — keep
- **Verb:** Show up. **Who:** a man who has an avatar.
- **From → to:** ON-11, ON-12 or PF-02 → back to the action that needed his identity (N2 when an account is being made; PF-02 when changing his scene).
- **Layout** [inventory]: Help route → 10 background scenes → preview with his avatar → mood-tint line "Today's colour changes every time you check in" + "Only you see this unless you share it" → ★"Next".
- **Components:** C03, C13, C15.
- **Functions:** pick a scene → preview updates. "Next" → continues.
- **States:** offline (scenes saved on the phone).
- **Data & rules:** scene stored with his profile; mood tint hidden unless he shares; mood colours sit inside the avatar exception and every mood also shows a word or face (Δ200, applied where mood is shown).

### N2 · Pick your handle and passphrase [B] — changed
- **Verb:** Show up. **Who:** a man creating his account.
- **From → to:** **asked only when he first posts, books or joins a crew** (Δ001, Δ208) → N3 → back to that action, then N99 (walk-out follows).
- **Layout** [mock-up B + P items]: Help route → why no real name (draft line) → handle field with live availability [P] → passphrase field with show/hide [P] and a non-blocking strength hint [P] → ★"Create my account" → reasons on error.
- **Components:** C03, C15, C07.
- **Functions:** "Create my account" → creates the account with his consents, settings and avatar together → N3.
- **States:** handle taken / passphrase too weak / too many tries / service unavailable [B]; no signal ("Creating your account needs signal. Everything you chose is kept on this phone."); lost reply (same codes re-shown within 10 minutes); heavy words in a handle (help offered).
- **Data & rules:** pseudonymous; no real name, phone number or email. Nothing on the server before this step. Passkeys for members are roadmap [R].
- **Since 20 Oct:** Δ001 and Δ208 move this step from joining to the first post, booking or crew join.

### N3 · Your spare keys (recovery codes) [B] — keep
- **Verb:** Foundation. **Who:** a man who just created his account.
- **From → to:** N2 → back to the action that needed an account.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N40; out to N99.
- **Layout** [mock-up]: Help route → five one-time codes → "Screenshot or write these down" → "Copy all" [P] → read-aloud [P] → ★"I've saved them".
- **Components:** C03, C15, C21.
- **Functions:** "Copy all" → copies. Read-aloud → reads the codes. "I've saved them" → continues.
- **States:** lost reply (same codes re-shown for 10 minutes).
- **Data & rules:** codes never sent to anyone ("send to my grootman" rejected). Honest line: "Without these or your passphrase, we can't get you back in." Recovery email roadmap [R].

### ON-14 · Pick your phone mode — REMOVED
- Phone mode leaves joining; the default is applied and he changes it in N113 (Δ029).

### N98 · What are you working towards? [D] — changed
- **Verb:** Grow. **Who:** a man (skippable); editable from Profile.
- **From → to:** step 1 of ON-29, or asked when he first sets a goal (Δ001) → next ON-29 step. Editable from A14.
- **Layout** [inventory]: Help route → two equal groups side by side, never ranked: "Things I want to build or own" [P list] and "The man I want to be" [D list, incl. "healthier body" and "closer to my faith/values"] → "Something else" (short text) → who can see them (everyone / my crews / nobody) → ★"Done" → "Skip".
- **Components:** C03, C14, C15.
- **Functions:** pick up to 3 → each suggests a crew theme and a starter Plan. Visibility → sets who sees them. "Done"/"Skip" → continues.
- **States:** none picked; offline (kept on the phone, synced later).
- **Data & rules:** "Something else" goes through the rule-based pre-sort and is never public unless he says so. Health and faith picks are special personal information: explicit, separate consent (lawyer to confirm).
- **Since 20 Oct:** Δ001 asked when needed; Δ150 part of "Make it work better for me". (Δ219, the two picks, was already in Inventory v2.)

### ON-15 · Your first crew [D] — changed
- **Verb:** Show up. **Who:** a man, when he first wants a crew (asked at the moment it's needed, Δ001).
- **From → to:** Majita or Better Man crew entry → N87, MJ-18, or "Later". Joining a crew needs an account (N2).
- **Layout** [inventory]: Help route → what a crew is (5–8 men, one theme, weekly huddle) → ★"Match me" (pre-filled) → "Browse open crews" → "I have an invite code" → "Later" → small-group privacy note [P].
- **Components:** C03, C11, C15.
- **Functions:** "Match me" → rule-based match (theme, language, time, province) → charter → join. Browse → MJ-18. Invite code → MJ-18. "Later" → back.
- **States:** no crew fits (wait list, browse, "Start one", per N87 decision); offline (queued, "not sent yet").
- **Data & rules:** no behavioural profiling; sensitive-theme crews never on his profile unless he chooses.
- **Since 20 Oct:** Δ001 asked when needed, not in joining.

### N99 · The walk-out [D] — changed
- **Verb:** Show up (celebration). **Who:** a man who just created his account, once.
- **From → to:** after N3 (the account moment, Δ001) → back to the action he started (post, booking or crew), with "Your first tiny step" waiting on A4.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from PF-02.
- **Layout** [inventory]: Help route (focus) → full-screen entrance (C41) → "Make some noise for @handle!" (draft) → striving chips if allowed → mute visible from the first frame → "Skip" → ★"Your first tiny step".
- **Components:** C41, C15, C03.
- **Functions:** mute → silences; "Skip" → back to his action; "Your first tiny step" → A4 with the step card. Then his welcome card is offered to him (N100), never posted without his tap.
- **States:** reduced motion (still image); battery saver (quiet); offline (plays from the phone); arrived via "I need help now" (waits until he's ready).
- **Data & rules:** handle only. Flag F-R4: a loud cheer can reveal on a shared phone that he joined. Replayable from Profile.
- **Since 20 Oct:** Δ001 the walk-out follows the account moment.

### N100 · Welcome card ("New Bruuuuu!!") [D] — renamed
- **Verb:** Show up / Back-up. **Who:** the new man (sees it first); members (if he shares).
- **From → to:** N99 → he chooses "Share it" (to the Majita "New majita" strip and his crew) or "Not now".
- **Layout** [Claude layout]: Help route (focus) → his card first: "New Bruuuuu!!" + fire emojis (count not set) with his handle and chips (his setting) → ★"Share it" → "Not now" (same weight).
- **Components:** C40, C15, C03.
- **Functions:** "Share it" → posts to the strip and his crew; members tap "Aweh, welcome". Share sheet (Δ147) → privacy-safe card outside the app, his tap only. "Not now" → nothing posts.
- **States:** offline (queued); chips "nobody" (handle only).
- **Data & rules:** **nothing posts in his name without his tap** (Δ067; changes the 17 Oct "always posts"). Name "New Bruuuuu!!" applies to this card only; "majita" stays everywhere else. Claude's note (not decided): give the card a spoken label for read-aloud. **Code N100 also names the members' strip (§2); they are two screens — re-coding one is OPEN.**
- **Since 20 Oct:** Δ067, Δ147.

### ON-16 · Quick tour — REMOVED
- Replaced by ON-30 "Show me around" (Δ173).

### ON-17 · Your first check-in: how it works — MERGED into MJ-01
- The first-check-in notice (map switch, mood-ring line, small link to Privacy) shows **with** the first check-in on MJ-01, not before it (Δ029, Δ072, Δ074; Claude's reading, confidence medium).

### ON-18 · You're one of N majita (first map reveal) [D] — changed
- **Verb:** Show up. **Who:** a man who just checked in for the first time and didn't opt out.
- **From → to:** A9 → MJ-22 "Want to talk about it?" on the same screen (Δ068) → A13 or A4.
- **Layout** [decided 25 Oct: one follow-up screen]: Help route → "You're one of N majita who checked in today" on top → "Want to talk about it?" options below (MJ-22 content) → "See the map" link.
- **Components:** C03, C15, C11.
- **Functions:** "See the map" → A13. An option → see MJ-22. Close → A4.
- **States:** few check-ins (national view only); offline; opted out (map line skipped, MJ-22 still shown).
- **Data & rules:** counts rounded to 5; a province only with 10+ that day; no "worst province". Only real numbers (Δ003). Heaviest face: the help card comes first (MJ-03).
- **Since 20 Oct:** Δ003, Δ068.

### ON-19 · Can we let you know? [P] — changed
- **Verb:** Foundation. **Who:** a man, the first time a crew, his Net or a booking wants to reach him.
- **From → to:** the triggering moment (asked just in time, Δ001) → browser permission dialog → back.
- **Layout** [inventory]: Help route → what we'd send and why → lock-screen line ("You have something waiting in MCSA") → quiet hours, **pre-picked 22:00–07:00** (Δ069) → ★"Yes, let me know" → "Not now".
- **Components:** C03, C15, C38.
- **Functions:** "Yes" → browser permission; choice saved to N32. "Not now" → in-app only. Quiet hours → editable here and in N32.
- **States:** browser denied; iPhone not installed (→ ON-02); push not built (in-app only, labelled).
- **Data & rules:** lock-screen text content-free. No push sender today (§12.3). SMS is a separate opt-in (ST-09).
- **Since 20 Oct:** Δ001, Δ069.

### ON-20 · Lock MCSA with a PIN? [P] — changed
- **Verb:** Foundation. **Who:** a man who was **never** offered the PIN in joining (e.g. he went straight to help, or his account came before ON-09 existed), the first time he leaves the app.
- **From → to:** leaving the app → N4 (set) or dismissed.
- **Layout** [inventory]: Help route → "Share this phone? Add a PIN so only you open MCSA. Help never needs it." → ★"Set a PIN" → "No thanks".
- **Components:** C03, C06, C15.
- **Functions:** "Set a PIN" → N4. "No thanks" → dismissed for good.
- **States:** PIN already set, or already offered in joining (never shown: the PIN is offered once, Δ066).
- **Data & rules:** only "offered" stored on the phone. Offering at this moment is a proposal; Δ066 limits the PIN offer to once.
- **Since 20 Oct:** Δ066.

### N4 · PIN set / PIN unlock [D] — changed
- **Verb:** Foundation. **Who:** a man who chose a PIN.
- **From → to:** ON-09, ON-20 or ST-21 (set); N1 or return (unlock) → where he was.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from ON-24, X-31.
- **Layout** [inventory]: unlock: "I need help now" (C03) above the keypad → keypad → quick exit → "Forgot PIN?". Set: 4–6 digits → confirm → "the help card never needs your PIN".
- **Components:** C03, C06, C15.
- **Functions:** enter PIN → unlocks. Quick exit → neutral screen. "Forgot PIN?" → /recover.
- **States:** wrong PIN (calm retry; lock-out rule OPEN); offline (works on the phone).
- **Data & rules:** checked on the phone only [P]; never on the help card. Duress PIN lives in Settings (Δ066), off until clinician and lawyer approve.
- **Since 20 Oct:** Δ066.

### N101 · First milestone [D] — changed
- **Same screen as N101 in §3** (the milestone card; the first one, e.g. joining his first crew, appears during his first weeks). Help route: as §3 (C03 first in focus).
- **Since 20 Oct:** Δ003, Δ005, Δ147.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to MJ-17, N96.

### ON-21 · Ask the brothers for a new avatar [D] — changed
- **Verb:** Back-up. **Who:** a man who has used his attempts and wants a do-over.
- **From → to:** PF-02 → ON-22 is posted → ON-23.
- **Layout** [inventory]: Help route → his current avatar → new description → optional reason → ★"Post my do-over request" → "Pick a ready-made one instead".
- **Components:** C03, C13, C15, C22.
- **Functions:** post → request goes out for brothers' votes. Ready-made → ON-12.
- **States:** request already open (status); offline (queued); live generation off (gallery only).
- **Data & rules:** same pre-sort and blocklist as A3. OPEN: vote threshold, window, frequency, reviewer. Do-over votes stay one of the reward groups (Δ007) and must not become a score.
- **Since 20 Oct:** Δ007.

### ON-22 · Do-over vote card [D] — changed
- **Verb:** Back-up. **Who:** members who see the request (where it shows is OPEN).
- **From → to:** feed or crew → vote → back.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from ON-21.
- **Layout** [inventory]: Help route (C03, first in focus order) → his avatar and handle → "@handle wants a new look. Give him a do-over?" → ★"Yes, do-over" → Report.
- **Components:** C12, C13, C15, C03.
- **Functions:** "Yes, do-over" → vote counted. Report → N9.
- **States:** voting closed; threshold met; offline (vote queued).
- **Data & rules:** who voted is not shown to him [P]; no "no" button [P]; no Man Power for voting.
- **Since 20 Oct:** Δ007.

### ON-23 · Do-over result [P] — keep
- **Verb:** Back-up. **Who:** the man who asked.
- **From → to:** a notice → A3 (one new attempt) or PF-02.
- **Layout** [inventory]: Help route → result line ("The brothers said yes. One more go." / "Not this time. The ready-made gallery is always open.") → ★"Make my new avatar" or "Open the gallery".
- **Components:** C03, C15.
- **Functions:** → A3 or ON-12.
- **States:** offline (shown when synced).
- **Data & rules:** warm, no shame (H7).

### ON-24 · Welcome back [D] — keep
- **Verb:** Show up. **Who:** a returning man still signed in.
- **From → to:** N1 → N4 (if PIN) → A4 with the Today card; "Welcome back" renders as a short banner on top of A4 (Claude's reading of Δ055, which opens the app on Majita).
- **Layout** [inventory]: Help route → "Welcome back, @handle" → what's new, batched [P] → status line (C07).
- **Components:** C03, C07, C33.
- **Functions:** none beyond continuing to A4; queued items send when signal returns.
- **States:** offline (works from the phone); long absence (no guilt copy).
- **Data & rules:** offline sign-in state encrypted, wiped at log-out. No "we missed you" pressure from the app.

### /signin · Sign in [B] — keep
- **Verb:** Foundation. **Who:** a returning man signed out on this phone.
- **From → to:** A0 → /signin/next → A4 (or N4 offer).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MD-26, N6, X-12; out to /mfa, ON-25.
- **Layout** [B + P]: "I need help now" above the form [P] → brand header [P] → handle → passphrase → ★"Sign in" → error message → "Forgot your passphrase? Use a recovery code" → "New here? Join" [P].
- **Components:** C03, C15.
- **Functions:** "Sign in" → signs in. Recovery → /recover. Join → ON-27.
- **States:** wrong details (no hint which); too many tries; offline ("Sign-in needs signal" plus help); busy (N81).
- **Data & rules:** failed attempts kept only for rate limits [P].

### /recover · Get back in [B] — changed
- **Verb:** Foundation. **Who:** a man (or staff member) who forgot a passphrase or PIN.
- **From → to:** /signin or N4 → "You're back in" → A4.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from /mfa; out to N62, ON-25.
- **Layout** [B]: Help route → recovery code → new passphrase → ★"Get back in" → codes-left counter → "Give me five new codes".
- **Components:** C03, C15.
- **Functions:** "Get back in" → resets, signs out other devices. "Give me five new codes" → new codes.
- **States:** wrong or used code; last code used (warning); lost reply (safe regeneration); offline (needs signal).
- **Data & rules:** each code works once. **Staff accounts:** a recovery code alone opens a staff account without the second factor (decision H5 stands, operator 31 Oct, Δ197); Claude's noted mitigations (single-use codes, alert to other admins, logged reason) are not decided. Grootman-assisted recovery is roadmap.
- **Since 20 Oct:** Δ197.

### ON-25 · Can't get back in [P] — keep
- **Verb:** Foundation. **Who:** a man with no passphrase and no codes, or a forgotten handle.
- **From → to:** /recover or /signin → a fresh start (ON-27 path) or /help.
- **Layout** [inventory]: Help route (C03, first in focus order) → honest line "We don't know who you are, so we can't look you up. That's how we keep you safe." → ★"Start fresh" → "Help is still here" (C03).
- **Components:** C03, C15.
- **Functions:** "Start fresh" → ON-27. Help → /help.
- **States:** offline (help works).
- **Data & rules:** no lookup by any personal detail; never a dead end (H1).

### N6 · Signed out (session expired or elsewhere) [P] — changed
- **Same screen as N6 in §11** (one shared session-expired screen for all roles, Δ036). From any screen → /signin → back where he was. Help route: as §11 (C03).
- **Since 20 Oct:** Δ036.

### ON-26 · First visit, no signal [P] — changed
- **Verb:** Foundation. **Who:** a man whose first visit was cut off before the app saved itself.
- **From → to:** opening with no signal → /help or a retry.
- **Layout** [inventory]: Help route (C03, first in focus order; on this crisis screen the numbers come first visually, C29 rule) → "MCSA isn't fully saved on this phone yet." → the help card if saved (C29) → "Try again when you have signal" → placeholder art (C27).
- **Components:** C03, C27, C29, C15.
- **Functions:** a number → dials. "Try again" → reloads when signal returns.
- **States:** help card saved / not saved (JS-off /help route).
- **Data & rules:** none stored. For a returning man the cold open shows his last-seen data, encrypted, and opens on Majita with the Today card; the help card is the fallback (Δ116).
- **Since 20 Oct:** Δ116.


## §2 · Majita: the brotherhood

_60 entries._

### A4 · Majita home (feed) [B] — changed
- **Verb:** Show up / Back-up. **Who:** any man past the 18+ tap and consent; an account is asked only when he posts, books or joins a crew (Δ001), so reading needs none (Claude's reading of Δ001 + Δ055). The app opens here (Δ055).
- **From → to:** main menu "Majita", N1, sign-in, the walk-out → A9, A13, A10, A5, N8, A12, N96, N86, A16, A26, A19, Better Man (§3), MJ-23.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MJ-03, MJ-09, N99; out to BM-31, L1, N11, N114, N97.
- **Layout** [inventory order; changes marked]: Help route (first in focus) → header: "Majita", search (A16), notifications (A26), inbox icon (A19) [D], "+" compose (A5) → **Today card (C33): his next step and anything waiting on him** (Δ035) → check-in card "Howzit today, mfethu?" with faces (C39) and a no-loss "days you showed up" line → "Your week" link (MJ-23, Δ161) → learn card (next lesson) → [P] cards: "Your next tiny step", "Crew huddle tonight", wins strip (newest) → New majita strip (N100, shared cards only) → posts (C12) newest first, his Firesides first → "Caught up" end marker [P] → footer "Your Firesides first, newest first. Nothing here is ranked."
- **Components:** C01, C02, C03, C04, C07, C08, C12, C28, C33, C39, C17.
- **Functions:** Today card item → the waiting thing (task, request, booking, mentee item). Face → A9. Learn card → next lesson (L2). Post → N8. Long-press a post → MJ-10. "+" → A5. Search → A16. Bell → A26. Inbox → A19. "Your week" → MJ-23.
- **States:** empty (no Firesides: "Find your Fireside" → A11 [P]); loading (skeleton rows, help first); offline (last-seen posts kept encrypted, wiped at log-out, Δ116); error (H2); demo (C08); blocked men never shown.
- **Data & rules:** nothing sorted by counts or behaviour; no recommender. **Reaction counts hidden by default; the author sees his own and may show them** (Δ133). "replies" everywhere (Δ081). Firesides have natural end points; no autoplay in the feed (Δ013). Free emoji reactions dropped.
- **Since 20 Oct:** Δ013, Δ035, Δ055, Δ081, Δ116, Δ133, Δ161.

### N100 · New majita strip / welcome card [D] — changed
- **Verb:** Back-up. **Who:** every member sees the strip; each card is about one new man.
- **From → to:** A4 and the new man's crew (N89) → his profile (A15).
- **Layout** [inventory + Δ067]: Help route (C03, first in focus order) → strip of the cards new men chose to share, each called **"New Bruuuuu!!" with fire emojis** (Δ067; replaces the "@handle just walked in…" draft) → "Aweh, welcome" per card → optional one-line welcome from a grootman on duty.
- **Components:** C12 (card variant), C15, C13. Help route: inherited from A4 (the strip sits on A4).
- **Functions:** "Aweh, welcome" → sends his welcome. Card → A15.
- **States:** offline (queued); empty strip hidden [P]; demo labelled.
- **Data & rules:** **only cards the new man chose to share appear** ("Share it" on his own card, Δ067); share-outside uses the share sheet by his tap (Δ147). Whether "Aweh, welcome" shows a count is OPEN (no count until the operator says so; reaction counts hidden by default, Δ133). Flag F-R4 (shared phones). **Code N100 also names the new man's own card (§1); two screens — re-coding one is OPEN.**
- **Since 20 Oct:** Δ067, Δ147.

### A16 · Search [B] — changed
- **Verb:** Show up / Grow. **Who:** any man on A4 (account not needed to search public content; Claude's reading).
- **From → to:** A4 header → lessons, webinars, directory entries, Firesides, public posts.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to N8.
- **Layout** [inventory]: Help route → search field (voice input C22) → tabs → recent searches → results (title, sub-line, kind) → line: "Search skips crews, messages and sensitive Firesides" (Δ071; wording to finalise) → "Clear recent searches" [P].
- **Components:** C03, C04, C14, C16, C17, C22.
- **Functions:** type or dictate → keyword search over public lessons, webinars and the directory. Result → its screen. Clear → empties recent searches on the phone.
- **States:** empty query (recent); no results ("Nothing found" + Help link) [P]; offline (saved items) [P]; error (H2).
- **Data & rules:** queries not stored on the server [P]. **Names the three things it skips** — crews, messages, sensitive Firesides — and "private rooms" is dropped (Δ071). The "blocked men never appear" promise needs block-everywhere built first.
- **Since 20 Oct:** Δ071.

### A26 · Notifications [B] — changed
- **Verb:** Foundation. **Who:** a signed-in man; one shared notifications screen for all roles (Δ036).
- **From → to:** A4 bell → the item's source (post, Fireside, crew, shoutout, request).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MS-26, X-20; out to A10, A12, BM-31, BM-33, MJ-26, MJ-30, MS-18, N103, N8, N89.
- **Layout** [inventory]: Help route → "Mark all read" → filters → batched items (C38) with time → "Why am I seeing this?" per item [P] → line "Batched once a day…".
- **Components:** C03, C04, C14, C16, C17, C38.
- **Functions:** item → its source. "Mark all read". "Why am I seeing this?" → MS-24.
- **States:** empty ("Nothing new. That's fine.") [P]; offline (last list kept) [P]; error (H2).
- **Data & rules:** neutral lock-screen text; sensitive Firesides never named; quiet hours per type. Crew "missed you" nudges allowed, never shaming, mutable (Δ048). Supportive messages opt-in, twice a week, hand-written, one-line-a-day cap (Δ139). The false "numbers re-checked" demo notice must be removed (X-35).
- **Since 20 Oct:** Δ036, Δ048, Δ139.

### A9 · Daily check-in (overlay) [B] — changed
- **Verb:** Show up. **Who:** a signed-in man, once a day, only if he wants.
- **From → to:** A4 check-in card, home-screen shortcut "Check in" (Δ147) → MJ-01 (first time) → MJ-02 + MJ-22, or MJ-03 (heaviest face), or back to A4 on "Not today".
- **Also linked (derived from the other entries' routes; not hand-checked):** out to HP-13, ON-18.
- **Layout** [mock-up B + decided]: Help route → five faces, **no default**, each with a word or face as well as colour (C39; Δ073, Δ200) → "Miss one, nothing breaks." → "Not today" → after his first check-in, a small "Privacy" link in place of the mood-ring line (Δ072) → optional one-word note (kept on phone) [P] → link to "days you showed up" (N27) [D].
- **Components:** C03, C07, C39, C15.
- **Functions:** face → check-in with a one-time ID; sent, or saved on the phone. Heaviest → MJ-03 (and routed to the human queue as built). Others → MJ-02 then "Want to talk about it?" (MJ-22, Δ030). "Not today" → A4.
- **States:** offline ("Saved on this phone, not sent yet"; a late check-in still escalates and carries its age); already checked in; error (H2); demo (labelled demo ticket).
- **Data & rules:** no Man Power; only the no-loss "days you showed up" total; no AI, ML or classifier; **no A/B tests** (Δ011). The mood-ring line shows on the first check-in only (MJ-01), then a small link to Privacy (Δ072).
- **Since 20 Oct:** Δ011, Δ030, Δ072, Δ073, Δ147 (home-screen shortcut), Δ200.

### MJ-01 · First check-in: what happens to your face [D] — changed
- **Verb:** Show up. **Who:** a man at his first ever check-in. Now also holds the old ON-17 content (merged; Claude's reading of Δ029/Δ072/Δ074).
- **From → to:** A9 first tap → MJ-02 (+ MJ-22) or, on the heaviest face, the **combined first-heavy screen** with MJ-03 (Δ074).
- **Also linked (derived from the other entries' routes; not hand-checked):** out to ST-08.
- **Layout** [inventory + Δ074]: Help route (C03, first in focus order) → normal face: map line (anonymous totals) → switch "Leave my check-ins out of the map" → mood-ring line (Net / crew / nobody) → small "Privacy" link → heavy-tap alert line (clinician-UNSIGNED, Δ075) → ★"Got it". **Heaviest face:** the help card (C31: numbers, his Net, Breathe with me) on top, and this notice as a short line below with "More"; numbers never move below the notice.
- **Components:** C03, C15, C29, C31, C39.
- **Functions:** switch → consent record. Mood-ring choice → sharing setting. "More" → full notice. "Got it" → ON-18 (the first-check-in follow-up: "You're one of N majita" with "Want to talk about it?" on one screen, Δ068). Privacy link → S2.
- **States:** offline (choices saved and sent later; an older change never wins); read-aloud.
- **Data & rules:** shown once (the mood-map notice at the first check-in only, Δ029/Δ072). Layout of the combined heavy screen "to be designed" (canonical 25 Oct).
- **Since 20 Oct:** Δ029, Δ072, Δ074, Δ075.

### MJ-02 · Checked in [D] — changed
- **Verb:** Show up. **Who:** a man who just checked in with any face except the heaviest.
- **From → to:** A9 (second check-in onwards; the first goes to ON-18) → MJ-22 follows (Δ030) → A13 or A4.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MJ-01.
- **Layout** [inventory + Δ030; showing both on one screen is Claude's layout, decided only for the first check-in (Δ068)]: Help route → "You're one of N majita who checked in today." (N rounded to 5) → "Want to talk about it?" (MJ-22 options) → "See today's map".
- **Components:** C03, C15, C11.
- **Functions:** "See today's map" → A13. An option → see MJ-22. Close → A4.
- **States:** offline ("Saved on this phone. Today's map needs signal.") [P]; few men (national count).
- **Data & rules:** count after his own check-in only; no pep talk, no Man Power, no streak line; no A/B tests (Δ011).
- **Since 20 Oct:** Δ011, Δ030.

### MJ-22 · Want to talk about it? (after a check-in) [D] — NEW
- **Verb:** Back-up. **Who:** a man after any check-in; on the heaviest face it comes **after** the help card.
- **From → to:** MJ-02 / ON-18 / MJ-03 → his journal (BM-11), his crew huddle (N90), a pro (HP-20 or A24); under "More": a Fireside (A10), the Majita feed (A5), his grootman (A25).
- **Also linked (derived from the other entries' routes; not hand-checked):** out to BM-35.
- **Layout** [Claude layout; order decided]: Help route (C03, first in focus order) → "Want to talk about it?" → three first options: **his journal · his crew huddle · a pro** (Δ057) → "More" (Fireside, Majita feed, grootman) → "Not now".
- **Components:** C15, C16, C03.
- **Functions:** an option → opens it with a **pre-filled draft**, sent only with his one tap (Δ030). "Not now" → A4.
- **States:** no crew or no grootman (that option hidden; Claude's reading); offline (draft saved, queued on send).
- **Data & rules:** nothing posts without his tap. On the first check-in it sits under "You're one of N majita" on one screen (Δ068).
- **Source:** canonical 24 Oct (Δ030), 25 Oct (Δ057, Δ068).

### MJ-23 · Your week [D] — NEW
- **Verb:** Grow. **Who:** a man, weekly, private.
- **From → to:** A4 link → back.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to MJ-24.
- **Layout** [Claude layout]: Help route → "Your week" heading → actions-only counts: days showed up · brothers backed · steps done → back.
- **Components:** C03, C11.
- **Functions:** none beyond reading; each count can open its list [Claude proposal].
- **States:** a quiet week (never shown as a decline); offline (last computed week).
- **Data & rules:** private; never ranked, never shown as a decline, never used for competing (Δ161). Counts the same events as the Back-up measure (27 Oct).
- **Source:** canonical 26 Oct (Δ161).

### MJ-24 · Your week in check-ins (opt-in) [D; gated] — NEW
- **Verb:** Grow. **Who:** a man who switched it on (off by default).
- **From → to:** Settings or MJ-23 → back.
- **Layout** [Claude layout]: Help route → a picture of his own mood taps for the week (C39 colours with words or faces) → one encouraging word → "Turn this off".
- **Components:** C03, C39.
- **Functions:** "Turn this off" → switches it off.
- **States:** off (not shown); few taps (picture with gaps, no label).
- **Data & rules:** on his phone only; no label, no diagnosis, no red, no "getting worse"; never shared unless he chooses. Claude's reading of "a cool well-being score": a picture, not a computed score (operator can correct). **Clinician and regulatory adviser sign off before real users; demo on synthetic data** (Δ162).
- **Source:** canonical 26 Oct (Δ162).

### MJ-03 · Heavy-day help card (heaviest face) [D; escalation B] — changed
- **Verb:** Step up. **Who:** a man who chose the heaviest face.
- **From → to:** A9 → numbers, N17, N24, BM-36 "Breathe with me", or "Want to talk about it?" (after the card) / A4.
- **Layout** [inventory + Δ053/Δ074/Δ075]: Help route → plain line that help is here, now → **numbers by label (C29), first** → "Call my net" (N17) → **"Breathe with me (2 min)"** below the numbers and his Net (Δ053) → heavy-tap alert line (clinician-UNSIGNED, Δ075) → "My safety plan" (N24) → encouragement line after the card (must be clinician-signed; sign-off still open, so UNSIGNED, Δ127) → the steady view offered for the day, never forced (Δ150) → "Not now".
- **Components:** C03, C29, C31, C34, C15.
- **Functions:** a number → dials. "Call my net" → N17 (only he can press). "Breathe with me" → BM-36 in the calm shell; afterwards **Help options instead of a booking**: on-call counsellor request, his Net, the numbers (Δ054). Safety plan → N24. "Not now" → MJ-22 / A4.
- **States:** offline (card from the phone; check-in queues and escalates on arrival); no professional free (numbers stay first); demo (labelled ticket); first heavy check-in (combined with MJ-01's notice line below, Δ074).
- **Data & rules:** ticket in the clinical store; nothing to his Net automatically; **no AI, ML or classifier**. Copy clinician-UNSIGNED. Who reviews distress items changed 31 Oct (pro rota + staff moderators with exposure limits + admins by logged break-glass, Δ196) — applies to the queue, not this screen.
- **Since 20 Oct:** Δ030, Δ053, Δ054, Δ074, Δ075, Δ127, Δ150.

### A13 · Majita map [B; today's mood layer D] — changed
- **Verb:** Show up. **Who:** a signed-in man.
- **From → to:** MJ-02, A4, his profile → Help (one tap), back.
- **Layout** [inventory]: Help route → province map with dot sizes → "Province-level only. Never closer." → today's mood layer (national first; a province only with 10+ check-ins; rounded to 5) → "Heavy day? Help is one tap away" → data table for screen readers [P].
- **Components:** C03, C39 (mood colours with words), C11.
- **Functions:** province → its rounded totals. Help line → A8. "Not today" (from A9) → **reveals the mood layer** (Δ076).
- **States:** mood layer hidden (before he checks in or taps "Not today"; a plain line explains why, Δ076); few men (national view); offline (last map with "as of") [P]; error (H2, help line stays); demo (synthetic totals).
- **Data & rules:** province only; cells under 10 hidden; his opt-out removes his check-ins. Mood colours inside the avatar exception, always with a word or face (Δ200). No ranking of provinces or men.
- **Since 20 Oct:** Δ076, Δ200.

### A11 · Find a Fireside [B] — changed
- **Verb:** Show up. **Who:** any man on Majita (joining a Fireside asks for an account, Δ001; Claude's reading).
- **From → to:** A4, empty feed, main menu, a one-time suggestion after joining a crew (Δ136) → A10, N7.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from A21; out to MJ-05.
- **Layout** [inventory]: Help route → "Find your Fireside" → language filter [P] → "Firesides live tonight" [P] → Fireside cards with faces ("Busier Firesides carry more faces. No counts." — **copy change:** the built line says "rooms"; Firesides everywhere, Δ215) → the Better Man Journey card, marked sensitive → ★"Start a Fireside".
- **Components:** C03, C04, C11, C14, C35, C17.
- **Functions:** card → A10. "Start a Fireside" → N7. Suggestion card (C35) → one suggested Fireside, shown once, easy to dismiss (Δ136).
- **States:** loading; offline (cached list; joining queues) [P]; error (H2); demo.
- **Data & rules:** no member counts on cards; no ranking by size. Fireside names are life-and-interest words, never diagnosis (Δ138).
- **Since 20 Oct:** Δ136, Δ138, Δ215.

### N7 · Start a Fireside (request) [B as a button; flow P] — changed
- **Verb:** Show up. **Who:** a man who wants a new Fireside.
- **From → to:** A11 → request status (waiting / approved / not this time).
- **Layout** [inventory minus "Who would hold it?" (Δ077)]: Help route → name → purpose → language → ★"Send request" → status line.
- **Components:** C03, C15, C19.
- **Functions:** "Send request" → goes to staff and moderators for approval; **staff assign a room moderator** (Δ077). Status → shows the reason if declined.
- **States:** draft kept offline; sent; pending; approved; declined; error (H2).
- **Data & rules:** a Fireside opens only once a paid room moderator holds it. **Names: life-and-interest words (e.g. "New Dads", "After the Loss"), never diagnosis; moderators approve names** (Δ138).
- **Since 20 Oct:** Δ077, Δ138.

### A10 · Fireside (room view) [B] — changed
- **Verb:** Show up / Back-up. **Who:** a man in or visiting a Fireside.
- **From → to:** A11, A4, A26 → N8, A5, MJ-04, A18, A12, MJ-28 (live challenge).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MJ-05, PR-40; out to A6, MJ-27, MJ-30.
- **Layout** [mock-up B; challenge banner is Claude layout]: Help route → Fireside name and description, tabs → weekly Fireside banner (N11) [P] → challenge banner when one is live (non-sensitive Firesides only, Δ125) → pinned resources → lived-experience stories where consented (Δ178) → messages, oldest first, with natural end points (no autoplay, Δ013) → message box (one line on what works here) [P] → "Join this Fireside".
- **Components:** C03, C04, C12, C15, C22, C07.
- **Functions:** "Join" → joins. Write → sends (queues offline). Long-press a message → MJ-10. Reply → N8. Rules link → MJ-04. Settings → A18. Challenge banner → MJ-28.
- **States:** not joined (read-only); offline (queued, "not sent yet"); held (MJ-09); timed out (MJ-06); empty ("Be the first to say howzit") [P]; demo.
- **Data & rules:** "replies" everywhere (Δ081). Reaction counts hidden by default (Δ133). **Only he sees his Man Power total; the Fireside's strength is never shown** (Δ124; 29 Oct wording). Room moderator powers: rules, pins, remove or approve, one-room timeouts, rule-based auto-filters that only shape or hold (no AI).
- **Since 20 Oct:** Δ013, Δ081, Δ124, Δ125, Δ133, Δ175, Δ178.

### MJ-04 · Fireside rules and pins [D] — keep
- **Verb:** Show up. **Who:** any man in the Fireside reads it; the room moderator edits it on MD-04.
- **From → to:** A10 rules link, first join (shown once [P]) → A10.
- **Layout** [inventory]: Help route → who holds the Fireside → the rules → pinned posts and resources → "Got it" (first join) [P].
- **Components:** C03, C11, C16, C15.
- **Functions:** a pin → opens it. "Got it" → A10.
- **States:** no rules yet (house rules) [P]; offline (cached); error (H2).
- **Data & rules:** public to the Fireside; only moderators and verified experts pin resources.

### MJ-05 · Better Man Journey (the sensitive Fireside) [D] — changed
- **Verb:** Back-up. **Who:** men who join the sensitive Fireside, or are offered it.
- **From → to:** A11, MJ-07 (GBV/anger routing) → the A10 views with tighter rules.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from HP-14.
- **Layout** [inventory]: Help route (C03, first in focus order) → as A10, marked sensitive → replies closed: gentle stickers and rally only → composer line about reactions (draft, to revise: see rules).
- **Components:** C03, C12, C15 (and A6 gentle set).
- **Functions:** post → as A10; brothers answer with gentle stickers and Solidarity. Rally → MJ-15/MJ-16 with his yes (never auto-opens).
- **States:** as A10; offline queue; demo.
- **Data & rules:** never named in DM headers ("Met in a Fireside", Δ082 applies here) or lock-screen text; never on his profile unless he chooses. **Reaction counts are hidden by default** (25 Oct, Δ133, supersedes the 19 Oct "public, author can hide"), so the inventory's composer line "Respect shows as a number here…" is out of date. Sensitive Firesides **never compete** in challenges (Δ125). Anger or harm-at-home posts held until a human looks; risk to others to the on-call professional. Mandatory reporting OPEN (lawyer).
- **Since 20 Oct:** Δ082, Δ125, Δ133 (found while writing; the U1 ledger had not tagged MJ-05).

### A18 · Fireside settings [B] — changed
- **Verb:** Show up. **Who:** a member of the Fireside.
- **From → to:** A10 → back, or out of the Fireside; challenge entry (MJ-25) where the Fireside starts challenges.
- **Layout** [inventory; "Start a challenge" placement is Claude layout]: Help route → settings rows → "Held by <moderator> · Moderator · supervised" (copy fix: monthly group supervision) → notification type (quiet hours) → "Show on my profile" [P] → "Start a challenge" (non-sensitive Firesides; who may start one is not decided) → "Leave this Fireside".
- **Components:** C03, C16, C19, C15.
- **Functions:** setting → saves with a toast. "Start a challenge" → MJ-25. Leave → leaves silently.
- **States:** fix the "Join" shown with settings bug; offline (queued); error (H2).
- **Data & rules:** leaving is silent (H7, H14). Sensitive Firesides never compete (Δ125).
- **Since 20 Oct:** Δ125.

### MJ-25 · Fireside challenge: pick a rival [D] — NEW
- **Verb:** Show up. **Who:** a member of a non-sensitive Fireside (who in the Fireside may start a challenge is **not decided**).
- **From → to:** A18 → MJ-26 is sent to the rival → MJ-28 once accepted.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from PF-03.
- **Layout** [Claude layout]: Help route → "Pick a rival" list of qualifying Firesides (record shown, never Man Power totals) → story theme drawn at random (soccer match, rugby match, braai-off; story only) → ★"Send the challenge" → "How scoring works" (MJ-29).
- **Components:** C03, C16, C15, C18.
- **Functions:** pick → selects the rival. Send → MJ-26 to the rival. "How scoring works" → MJ-29.
- **States:** a challenge already live (one at a time, blocked with a plain line); offline (needs signal).
- **Data & rules:** sensitive Firesides never compete; one challenge at a time; 7 days; the rival may decline with no penalty (Δ125).
- **Source:** canonical 25 Oct, restored 29 Oct (Δ125, Δ175).

### MJ-26 · Challenge invite (rival Fireside) [D] — NEW
- **Verb:** Show up. **Who:** members of the challenged Fireside.
- **From → to:** A26 notice → accept → MJ-27; decline → done.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MJ-25.
- **Layout** [Claude layout]: Help route → "<Fireside> challenges you to a <theme>" → 7 days, starts on accept → ★"Accept" → "Decline" (same weight, no penalty).
- **Components:** C03, C15, C11.
- **Functions:** Accept → challenge starts; every member gets MJ-27. Decline → hidden from the leaderboard (Δ145).
- **States:** already in a challenge (cannot accept); expired invite.
- **Data & rules:** declining costs nothing (Δ125). Who accepts for the Fireside is **not decided**.
- **Source:** canonical 25 Oct (Δ125).

### MJ-27 · Play or cheer [D] — NEW
- **Verb:** Show up / Back-up. **Who:** every member of both Firesides; men in other Firesides may cheer one live challenge.
- **From → to:** challenge start notice / A10 banner → MJ-28.
- **Layout** [Claude layout]: Help route → ★"Play" and "Cheer" (one tap each) → for a man in both Firesides: play or support one side only, or play one side and support the other → "How scoring works" link.
- **Components:** C03, C15, C18.
- **Functions:** Play → counts his lifetime Man Power in full. Cheer → counts 50%. "How scoring works" → MJ-29.
- **States:** Man Power off (whether he can play or cheer, and whether he counts, is **not decided**).
- **Data & rules:** **joining stays one tap, nothing to learn first**; the scoring is the named R17 exception (optional depth for strategists, Δ175). Score = players' lifetime Man Power + 50% of supporters'.
- **Source:** canonical 25/29 Oct (Δ125, Δ175).

### MJ-28 · Challenge in progress [D] — NEW
- **Verb:** Show up. **Who:** members and supporters during the 7 days.
- **From → to:** A10 banner → MJ-29, MJ-30 at the end.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MJ-27.
- **Layout** [Claude layout]: Help route → theme story art → days left → who's playing and cheering (handles, no totals) → "How scoring works" → his part ("You're playing").
- **Components:** C03, C11, C13, C18.
- **Functions:** "How scoring works" → MJ-29. Switch play/cheer [Claude proposal; not decided].
- **States:** sensitive Fireside (never shown); offline (last state).
- **Data & rules:** no live score numbers shown (result card is win/loss, never numbers; Man Power totals stay hidden).
- **Source:** canonical 25/29 Oct (Δ125, Δ175).

### MJ-29 · How scoring works [D] — NEW
- **Verb:** Show up. **Who:** any man on a challenge screen.
- **From → to:** MJ-25, MJ-27, MJ-28 → back; "Walk me through it" → MJ-32.
- **Layout** [Claude layout, bottom sheet]: one-paragraph rule (players' lifetime Man Power + 50% of supporters'; most wins; a tie is a draw) → "Walk me through it".
- **Components:** C18, C15, C03.
- **Functions:** "Walk me through it" → MJ-32.
- **Data & rules:** optional depth for strategists; joining never needs it (Δ175).
- **Source:** canonical 29 Oct (Δ175).

### MJ-30 · Challenge result card [D] — NEW
- **Verb:** Show up. **Who:** members and supporters when the 7 days end.
- **From → to:** A26 / A10 → MJ-31.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MJ-28.
- **Layout** [Claude layout]: Help route → win, loss or draw (**never numbers**) → winners celebrated (C41) / warm team line for the losers / warm draw card → supporters see how their pick did → encouragement line after a loss (C34, Δ127) → "See the leaderboard".
- **Components:** C03, C41, C34, C15.
- **Functions:** "See the leaderboard" → MJ-31.
- **Data & rules:** nobody loses points; no stakes. Ties = a draw, no tie-breaker (29 Oct).
- **Source:** canonical 25/29 Oct (Δ125, Δ127, Δ175).

### MJ-31 · Fireside leaderboard [D] — NEW
- **Verb:** Show up. **Who:** any man on Majita (Claude's reading).
- **From → to:** MJ-30 → a Fireside (A10).
- **Layout** [Claude layout]: Help route → season label → qualifying (non-sensitive) Firesides ranked by challenge record (wins, draws, losses, win streak) → Man Power totals hidden.
- **Components:** C03, C16.
- **Functions:** row → A10.
- **Data & rules:** declined challenges hidden (Δ145); resets each season; a quiet break month a year is a proposal (Δ137). Men are never ranked; only Firesides by record (28 Oct clarification).
- **Source:** canonical 25 Oct (Δ125, Δ137, Δ145).

### MJ-32 · Challenge walkthrough [D] — NEW
- **Verb:** Show up. **Who:** a man who switches Man Power on, or asks from Profile or MJ-29.
- **From → to:** PF-03 (switching on), A14, MJ-29 → back.
- **Layout** [Show-me-around style]: C36 stops on the real challenge screens, one light line each, Next/Back/Skip. (Help route: the host screen's C03, unchanged.)
- **Components:** C36, C03.
- **Functions:** Next / Back / Skip.
- **Data & rules:** offered when he switches Man Power on and from Profile (placement confirmed 29 Oct, Δ175). Never on the help path.
- **Source:** canonical 29 Oct (Δ175).

### N11 · Weekly Fireside ritual [P] — keep
- **Verb:** Show up. **Who:** members of a Fireside, with its moderator present.
- **From → to:** A10 banner, an A4 card (the inventory names it; A4's card list doesn't) → the live ritual thread → "Did that help?" (C24).
- **Layout** [inventory]: Help route → time → three opening questions → ★"Join" → moderator present line → short close.
- **Components:** C03, C11, C15, C24.
- **Functions:** "Join" → opens the ritual thread. Answer → posts. Close → optional "Did that help?" (Yes / A bit / Not really).
- **States:** upcoming, live, ended; offline (text queues); no moderator present (does not start) [P].
- **Data & rules:** as A10; text only for now (audio needs a provider, §12.3).

### MJ-06 · Timeout notice [D] — keep
- **Verb:** Foundation. **Who:** a man given a one-room timeout.
- **From → to:** A10 when he tries to post → MS-20 (appeal) or Help.
- **Layout** [inventory]: Help route (unchanged) → which Fireside, until when (length OPEN) → the reason he can see → ★"Ask for a second look".
- **Components:** C03, C11, C15.
- **Functions:** "Ask for a second look" → MS-20 (a staff moderator who didn't make the call reviews it).
- **States:** active, appealed, ended; offline (cached).
- **Data & rules:** decision and reason logged; one Fireside only; bans go to staff; never blocks help. Default timeout length OPEN (moderation lead).

### A5 · Post composer [B] — changed
- **Verb:** Show up / Back-up. **Who:** a signed-in man (an account is created here on his first post, N2).
- **From → to:** A4 "+", A10, MJ-22 (pre-filled draft) → A6, X-18 (first voice use), MJ-07, then the feed or MJ-09.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to HP-14.
- **Layout** [mock-up B, updated]: Help route → Cancel → text box with voice input (C22) → audience: **Majita wall by default, changeable in place** (Δ078) → wall line: "Anyone reading the Majita wall can see this: members, MCSA staff, and people applying to work with MCSA while they're being checked. Use your handle, never your real name, and don't share anything that identifies you or someone else." (UNSIGNED, Δ159) → Fireside picker → feeling chips → "Ask for a rally on this" → sticker button (A6) → ★"Post & route" [B label].
- **Components:** C03, C14, C15, C22, C32, C07.
- **Functions:** "Post & route" → heavy-words pre-sort on the phone (MJ-07), then posts unless an auto-rule holds it, or it is an anger or harm-at-home post held until a human looks (MJ-09). Sticker → A6. Rally → MJ-15. Voice → first use opens X-18.
- **States:** draft never lost; offline (queued, "not sent yet"); sending / sent / failed (text kept); fix the monospace placeholder.
- **Data & rules:** no photos, video or GIFs (stickers and emoji only). The pre-sort is a rule-based word list, not AI; it raises a human review item and decides nothing. Reaction counts are hidden by default (Δ133), so the old "Keep my Respect count private" switch becomes the author's choice to **show** them (MJ-11). Sensitive Firesides, crews and messages are never visible to applicants. Word list English only today; the five-language matcher needs clinician sign-off.
- **Since 20 Oct:** Δ001 (account at first post), Δ078, Δ133, Δ159.

### MJ-07 · Heavy-words card (on-phone pre-sort) [B, from A5] — changed
- **Verb:** Step up. **Who:** a man whose post matches the heavy-words list.
- **From → to:** A5 on "Post" → Help ("Talk to someone") or the feed ("Not now").
- **Also linked (derived from the other entries' routes; not hand-checked):** out to MJ-05.
- **Layout** [mock-up B + Δ079]: Help route → "Heavy day? Your post is going up either way…" (true for most posts; an anger or harm-at-home post is held until a human looks, MJ-09) → **one true line: someone from the care team may read the post** (draft 29 Oct: "If this is heavy, someone from our care team may read it and offer to check in. That's us looking out for you, not judging you." CLINICIAN-UNSIGNED, Δ079, Δ181) → ★"Talk to someone" → "Not now" → for anger or harm at home: the Better Man Journey offer and routing card.
- **Components:** C32, C15, C03, C21.
- **Functions:** "Talk to someone" → A8. "Not now" → posts (or holds, as above) and returns to the feed.
- **States:** offline (works fully); read-aloud.
- **Data & rules:** the on-phone match is not sent anywhere; the server raises a review item as built. Replies on this post close to stickers and rally only. How anger or harm-at-home posts are identified is OPEN. Pilot tension recorded 29 Oct: the card may make men hold back (measured, not changed).
- **Since 20 Oct:** Δ079, Δ181.

### A6 · Sticker picker [B] — changed
- **Verb:** Back-up. **Who:** members and moderators. Experts never send or receive stickers.
- **From → to:** A5, A10, N8, A12, N89, A20 → back with the sticker placed.
- **Layout** [mock-up B]: categories → recently used → grid of **text-only stickers (the phrase alone) until the art arrives** (Δ080) → "No search. Closed bank… A sticker is a full stop." → alt text / read-aloud per sticker. (Help route: the host screen's C03, unchanged.)
- **Components:** C14, C21, C03.
- **Functions:** category → filters. Sticker → placed, or sent as a reply where words are closed.
- **States:** sensitive Firesides and sensitive crews (gentle set only); offline (saved; sends queue).
- **Data & rules:** first-party stickers only; alt text AI-drafted with a human label check (off the crisis path); the server must check sticker categories per Fireside and crew. Text-only stickers supersede the 17 Oct "hidden in the demo" (Δ080, Δ207).
- **Since 20 Oct:** Δ080, Δ207.

### MJ-08 · Voice input: first-use notice — MERGED into X-18
- One shared voice-input notice for every place voice input is used (Δ036).

### MJ-09 · Post held for a moderator [D] — changed
- **Verb:** Foundation. **Who:** the author of a post held by a room auto-rule, or an anger or harm-at-home post waiting for a person.
- **From → to:** A5 after posting → A4, the post in "held" state.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to MS-20.
- **Layout** [inventory + Δ181]: Help route → why it's held (a link, a brand-new account, a listed scam word) → for an anger or harm-at-home post, the draft notice: "Your post is waiting for a quick check by a person before others see it. You can still see it. If you'd like to talk to someone now, tap here." (CLINICIAN-UNSIGNED, Δ181) → "Edit" → "Delete".
- **Components:** C03, C15, C11.
- **Functions:** "tap here" → A8. Edit → MJ-12. Delete → MJ-13.
- **States:** held; approved; removed (reason + "Ask for a second look"); no moderator on shift (honest line) [P].
- **Data & rules:** held post visible to him and moderators only; auto-rules rule-based, never AI, only shape or hold (Δ045); thresholds OPEN. No time is promised (H17).
- **Since 20 Oct:** Δ045, Δ181.

### N8 · Post view and replies [P screen; replies D] — changed
- **Verb:** Back-up. **Who:** any man who can see the post.
- **From → to:** A4, A10, A26, A16 → MJ-10, MJ-11, A12, A6, A15, MS-01.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MJ-12, N96; out to MJ-15.
- **Layout** [inventory]: Help route → the full post ("edited" label if edited) → reactions (Respect, Solidarity; **counts hidden unless the author shows them**, Δ133) and stickers → "replies" oldest first (Δ081) → reply box where replies are open, with one line on what works here → rally replies if open → Save · Share card (C40) → "Can we talk?" on the other man's name after an exchange.
- **Components:** C03, C12, C15, C40, C22.
- **Functions:** reply → posts (pre-sort as a post). React → adds a reaction. Long-press → MJ-10 / MJ-11. Save → A17. Share → C40. "Can we talk?" → MS-01.
- **States:** replies closed (sensitive or heavy-words post: stickers and rally only); deleted by author; removed by a moderator (reason to author only); offline (replies queue); error (H2, text kept).
- **Data & rules:** a later DM header says "Met in a Fireside", never its name (Δ082 applies; the inventory's "Met in a room" is out of date). A blocked man can't react, reply, rally or ask to talk. The server enforces reply rules.
- **Since 20 Oct:** Δ081, Δ082, Δ133.

### MJ-10 · Post actions (someone else's post) [D; long-press report B] — keep
- **Verb:** Back-up. **Who:** a man looking at another man's post, reply or message.
- **From → to:** long-press or action icon on A4, A10, N8, A12, N89 → N9, MJ-14, MJ-15, N10, A17, MS-01.
- **Layout** [inventory]: bottom sheet (C18): Report → "I'm worried about him" (apart from Report) → Ask for a rally (hidden in crews) → Block → Save · Share card → Mute this man [P] → "Can we talk?" (after an exchange).
- **Components:** C18, C20, C03.
- **Functions:** each row → its screen; Block uses the protective confirmation (C20).
- **States:** offline (queued, except those needing signal) [P].
- **Data & rules:** nobody is told who reported, flagged or blocked.

### MJ-11 · Your post: options [D] — changed
- **Verb:** Show up. **Who:** the author of a post or reply.
- **From → to:** long-press on his own post → MJ-12, MJ-13, MJ-15.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N8.
- **Layout** [inventory, updated for Δ133]: bottom sheet: Edit (inside the edit window, length OPEN) → Delete → **"Show reaction counts on my post" (counts are hidden by default)** → "Switch replies off" / "Hide replies" → Ask for a rally on my post.
- **Components:** C18, C19, C03.
- **Functions:** each option → saves at once with a toast; switches undo with one tap.
- **States:** edit window passed (Edit greyed with a reason) [P]; offline (queued); error (H2).
- **Data & rules:** the inventory's "counts are public by default" is superseded: hidden by default, the author may show them (Δ133).
- **Since 20 Oct:** Δ133.

### MJ-12 · Edit post [D] — keep
- **Verb:** Show up. **Who:** the author, inside the edit window.
- **From → to:** MJ-11 → N8.
- **Layout** [inventory]: Help route → editor → line "Everyone will see 'edited'" → ★"Save" → "Cancel".
- **Components:** C03, C15, C22.
- **Functions:** "Save" → runs the pre-sort again [P], posts with "edited".
- **States:** window closes while editing (text kept, he's told) [P]; offline; error (H2).
- **Data & rules:** edit history for staff moderators only; sendable to a pro on request with the reason logged; retention OPEN (lawyer).

### MJ-13 · Delete post [D] — keep
- **Verb:** Show up. **Who:** the author, any time.
- **From → to:** MJ-11 → back.
- **Layout** [inventory]: Help route → what goes (replies: OPEN) → ★"Delete" → "Cancel".
- **Components:** C03, C15, C19.
- **Functions:** "Delete" → leaves public view at once.
- **States:** offline ("deleting when you have signal") [P]; error (H2).
- **Data & rules:** retention OPEN (lawyer). Proposed: a post already in the human queue stays visible to the reviewer, so deleting never cancels care [P].

### N9 · Report a post [B text; flow P] — keep
- **Verb:** Foundation. **Who:** any man reporting a post, a message or a person. Also listed in §5.
- **From → to:** MJ-10, MS-06, A20, A15, any post → confirmation (MS-15 for messages) → back.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MS-03, MS-05, N122.
- **Layout** [inventory]: bottom sheet: reasons → optional note → who reads it: "A room moderator reads this, not the room." for a Fireside post; a staff moderator for a message or a person [Claude reading of the §2 and §5 copies] → pointer to "I'm worried about him" if it's care [P] → ★"Send" → confirmation with what happens next and the right to appeal → offer to block as well [P].
- **Components:** C18, C15, C19, C03.
- **Functions:** "Send" → to the room moderator (safety items to staff moderators). Block → N10.
- **States:** sent; offline (queued); duplicate ("Already reported, thanks") [P]; error (H2).
- **Data & rules:** room moderators see reports for their own Fireside only; the author is never told who reported; DM reports carry the reported message only [P].

### MJ-14 · "I'm worried about him" [D] — keep
- **Verb:** Back-up / Step up. **Who:** any man worried about a brother.
- **From → to:** MJ-10, A20, N89 → confirmation → help card.
- **Layout** [inventory]: Help route → "This is care, not a report. You won't be punished." → optional note [P] → ★"Send" → after sending: numbers he can share (C29) and "Someone will look."
- **Components:** C03, C15, C29.
- **Functions:** "Send" → the flag goes to the on-call professional rota; the flagged man gets the ask-first notice (HP-06; yes opens a care thread).
- **States:** sent; rate limit reached (honest line, help shown); offline (queued); error (H2).
- **Data & rules:** staff moderators see only that a flag exists; room moderators never see flags; the flagged man is never told who pressed it. Rate limit OPEN. No AI. Worried flags are claimed by pros like care requests (25 Oct, Δ063, on the pro side).

### MJ-15 · Ask for a rally [D] — changed
- **Verb:** Back-up. **Who:** the author, or any brother who can see the post (not in crews or DMs).
- **From → to:** A5, MJ-10, MJ-11, N8 → confirmation → (author's yes) MJ-16 → A12.
- **Layout** [inventory]: Help route → what a rally is → for a brother: "He'll be asked first. Nothing goes public without his yes." → ★"Send request".
- **Components:** C03, C15, C19.
- **Functions:** "Send request" → to a moderator at once (who can quietly check on the man); if a brother asked, the author gets MJ-16.
- **States:** sent; daily cap reached (OPEN); already requested; offline (queued); blocked (hidden).
- **Data & rules:** the requester's handle is not shown to the author [P]; a public rally needs the author's yes. Moderators review rally requests with "Keep to stickers" pre-picked (MD-12, Δ111).
- **Since 20 Oct:** Δ111.

### MJ-16 · "Brothers want to back you — open a rally?" [D] — keep
- **Verb:** Back-up. **Who:** the author of a post a brother asked a rally for, or a moderator offered one.
- **From → to:** a private notice → A12 (yes) or back (not now).
- **Layout** [inventory]: Help route → "Brothers want to back you — open a rally?" (draft) → ★"Yes" → "Not now" (same weight).
- **Components:** C03, C15.
- **Functions:** Yes → rally opens (A12). Not now → nothing public; nobody is told.
- **States:** pending; expired (time OPEN) [P]; offline (answer queued).
- **Data & rules:** his answer is never shown to the brother who asked [P].

### A12 · Rally moment [B] — changed
- **Verb:** Back-up. **Who:** the author and any man who can see the post.
- **From → to:** MJ-16, A4 rally label, A26 → N8, A6, Help.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from A10, GM-18, PR-40; out to A15, MJ-10.
- **Layout** [mock-up B]: Help route → timing label and origin → the post → "N majita have his back" [B; whether this public count follows the 25 Oct hidden-counts rule is **not decided**, operator to settle] → Solidarity → stickers → replies (peer replies "In review") → reply box → expert and grootman answers first [P] → closing summary for the author [P].
- **Components:** C03, C12, C15, C22.
- **Functions:** sticker / Solidarity → at once. Reply → shows "In review" until a moderator checks (staff and grootman replies show at once). Author → switch replies off, hide replies. Report → N9.
- **States:** requested, open (stickers only), replies open, auto-opened (after a set time, OPEN; every auto-opened reply to the next moderator), closed; no moderator on shift (honest line + help; a grootman on duty may review, §12.6); offline; error.
- **Data & rules:** never auto-opens in the sensitive Fireside; no rallies in crews. **Reaction counts hidden by default** (Δ133 applies; the inventory's "public by default" is out of date). "replies", not "words" (Δ081). Heavy words go to the human queue.
- **Since 20 Oct:** Δ081, Δ133.

### N96 · Wins wall [D] — changed
- **Verb:** Back-up / Grow. **Who:** members.
- **From → to:** A4 wins strip, Majita menu, N101 share → MJ-17, N97, N8, N92 ("Try this too").
- **Layout** [inventory]: Help route → wins, newest first, each with a theme tag → reactions (**counts hidden unless the author shows them**, Δ133) → shoutouts the receiver chose to show → "Post a win" → "Pass it down" tab → on a win the brother marked "others can try this": ★"Try this too" (Δ163).
- **Components:** C03, C12, C15, C17.
- **Functions:** react; open → N8; "Post a win" → MJ-17; "Pass it down" → N97; "Try this too" → starts a Plan from that win (N92); the brother sees a count only, never who (Δ163).
- **States:** empty ("First win goes here. Big or small.") [P]; offline; demo.
- **Data & rules:** pseudonymous; crew-only wins show only to that crew; never sorted by popularity; wins go through the pre-sort.
- **Since 20 Oct:** Δ163.

### MJ-17 · Post a win [D] — changed
- **Verb:** Grow / Back-up. **Who:** any member.
- **From → to:** N96, N89, N101 → N96 or his crew.
- **Layout** [inventory]: Help route → one line (his win) with voice input → theme tag → "Who sees this": **my crew by default (the wall if he has no crew), changeable in place** (Δ078) → "Others can try this" tick (Δ163) → sticker → ★"Post".
- **Components:** C03, C14, C15, C22, C32.
- **Functions:** "Post" → pre-sort as in A5 → wall or crew. Tick → lets brothers start a Plan from it.
- **States:** draft kept; offline (queued); error (H2).
- **Data & rules:** goals stay on his phone; only what he posts is shared; no Man Power for posts.
- **Since 20 Oct:** Δ078, Δ163.

### N97 · Pass it down (ask / answer) [D] — changed
- **Verb:** Back-up. **Who:** grootmen and older members share; any member asks.
- **From → to:** N96 tab, A4 → an answer thread → "Mark as helpful".
- **Layout** [inventory]: Help route → lessons shared → "Ask: how did you…?" box → answers under each question → "Helpful" on each answer.
- **Components:** C03, C12, C15, C22.
- **Functions:** ask → posts a question. Answer → posts. "Helpful" → marks it; **a reply marked helpful by the person helped** earns its giver Man Power (25 Oct earning kinds, Δ123). Claude's reading: this points to the man who asked as the one who marks; the inventory's "who may mark helpful is OPEN" is not formally closed.
- **States:** no answers yet ("A grootman will see this.") [P]; offline; error.
- **Data & rules:** pseudonymous; moderated like posts; no count of helpful marks shown; no ranking of givers [P].
- **Since 20 Oct:** Δ123.

### N102 · Shoutout compose [D] — changed
- **Verb:** Back-up. **Who:** grootmen (to members and grootmen); members (to their grootman and crew mates). Pros get no shoutouts.
- **From → to:** A15, N89, the grootman screens → sent → N103 for the receiver.
- **Layout** [inventory]: Help route → one line → reason chip (showed up / kept his word / helped a brother / made us laugh / pass-it-down wisdom), **optional, none pre-picked** (Δ083) → ★"Send".
- **Components:** C03, C14, C15.
- **Functions:** "Send" → the receiver gets it privately first.
- **States:** daily cap reached (OPEN); offline (queued); error.
- **Data & rules:** nothing that reveals a man's struggles. **A shoutout received earns Man Power** (25 Oct earning: backing a brother); giving one does not [P reading]. Shoutouts stay one of the reward groups (Δ007).
- **Since 20 Oct:** Δ007, Δ083, Δ123.

### N103 · Shoutouts received [D] — keep
- **Verb:** Back-up. **Who:** the man who received shoutouts.
- **From → to:** A26, A14 → choose where to show it.
- **Layout** [inventory]: Help route → each shoutout (from, line, reason) → "Show on my profile" → "Show on the wins wall" → "Keep private".
- **Components:** C03, C16, C15, C17.
- **Functions:** each option → sets where it shows.
- **States:** empty ("None yet.") [P]; offline (cached).
- **Data & rules:** private until he shows it; no counts, no "top grootman".

### N86 · Crews home [D] — changed
- **Verb:** Show up. **Who:** any man on Majita (joining a crew asks for an account, Δ001).
- **From → to:** A4, Majita menu, home-screen shortcut "My crew" (Δ147) → N87, MJ-18, N88, N89.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MJ-21.
- **Layout** [inventory]: Help route → his crew (or crews; more than one is OPEN) → next huddle time → "Join a crew" → "Start a crew" → one line per circle (Firesides / Crew / Net / Grootman) [P].
- **Components:** C03, C11, C15, C16.
- **Functions:** his crew → N89. Join → N87. Start → N88.
- **States:** no crew yet (join prompt); offline (board kept encrypted); demo.
- **Data & rules:** growth and peer support, not therapy; Help one tap away.
- **Since 20 Oct:** Δ147.

### N87 · Join a crew: theme → language → time [D] — changed
- **Verb:** Show up. **Who:** a man joining a crew (account created here if needed, N2).
- **From → to:** N86, ON-15 → MJ-19 → N89.
- **Layout** [inventory]: Help route → theme → language → weekly time → sensitive themes marked → "Browse open crews instead" · "I have a code" (MJ-18) → ★"Match me" [Claude copy].
- **Components:** C03, C14, C15.
- **Functions:** "Match me" → rule-based matching (theme, language, time, province) into crews of 5–8. **No match: a wait-list line ("We'll start a crew when enough men pick this"), open crews to browse, and a "Start one" link** (Δ084).
- **States:** no match yet (as above); offline (needs signal) [P]; error.
- **Data & rules:** only what he chose is used; no profiling; money/body content not advice.
- **Since 20 Oct:** Δ084.

### MJ-18 · Browse open crews / join by code [D] — changed
- **Verb:** Show up. **Who:** a man who prefers to choose, or has a code.
- **From → to:** N87, ON-15 → MJ-19 → N89; "Start one" → N88.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N86.
- **Layout** [inventory]: Help route → open crews (name, theme, language, time, guide type; no member counts [P]) → code field → "Start one" (Δ084).
- **Components:** C03, C16, C15, C17.
- **Functions:** a crew → MJ-19. Code → MJ-19. "Start one" → N88.
- **States:** invalid or full code; empty list; offline.
- **Data & rules:** codes reveal nothing about who shared them [P].
- **Since 20 Oct:** Δ084.

### MJ-19 · Crew charter and small-group privacy [D charter; P privacy note] — changed
- **Verb:** Show up. **Who:** a man about to join a crew.
- **From → to:** N87 or MJ-18 → N89.
- **Layout** [inventory]: Help route → charter (what's said here stays here; no fixing, listen first; no selling; show up or say you can't; help one tap away) → privacy note [P] → who guides this crew → ★"I agree, join" → "Not now".
- **Components:** C03, C11, C15.
- **Functions:** "I agree, join" → joins; his welcome card shows in the crew only if he shared it (Δ067).
- **States:** offline (queued join); error.
- **Data & rules:** no crew-level figure leaves the crew (below 10); the charter asks, it can't enforce.
- **Since 20 Oct:** Δ067.

### N88 · Start a crew [D] — changed
- **Verb:** Show up. **Who:** a man who wants to start one.
- **From → to:** N86, MJ-18 → pending → N89.
- **Layout** [inventory]: Help route → name, theme, language, weekly time, charter → guide choice, **default: a trained member rotating, with a grootman as backup** (Δ085) → ★"Send".
- **Components:** C03, C14, C15.
- **Functions:** "Send" → a trained crew guide or a moderator must agree to hold it. Invites from this crew unlock only shared things, e.g. starting a crew huddle (Δ006).
- **States:** pending, approved, declined (reason); offline (draft kept).
- **Data & rules:** any new group needs approval; grootman rules still a §12.6 design stop.
- **Since 20 Oct:** Δ006, Δ084, Δ085.

### N89 · Crew page [D] — changed
- **Verb:** Show up / Back-up / Grow. **Who:** crew members, the guide, the holding moderator.
- **From → to:** N86, A26 → N90, MJ-33, A6, MJ-10, MJ-17, N102, A20, MJ-20, MJ-21.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from GM-15, GM-16, MJ-19, MS-13; out to A15, BM-46, MJ-14.
- **Layout** [inventory, updated]: Help route → board: **this week's crew goal (shared, no winner, no Man Power; Δ131)** with "done" ticks only, wins, upcoming link-up → members, guide (trained member rotating, grootman backup, Δ085), charter, huddle time → crew chat (words, full sticker set; gentle set in sensitive crews) → "Hide my row" [P].
- **Components:** C03, C11, C12, C15, C35, C38.
- **Functions:** chat; tick "done"; post a win (MJ-17); shoutout (N102); DM a crew mate (A20); crew goal → MJ-33; "Missed you" nudge to a crew mate (Δ048; never shaming; mutable). One Fireside suggested after joining, later one link-up, each once (C35, Δ136).
- **States:** offline (board and messages encrypted; ticks queue); empty chat; demo.
- **Data & rules:** each man sees only his own "days showed up"; **no crew streaks** (Δ130 drops the 24 Oct crew streak, and with it the streak "pause" and rematches, Δ046/Δ047 superseded); reports go to the guide and moderators; no rallies in a crew; heavy words still pre-sorted. Crew-vs-crew challenges are gone (Δ008, Δ131); Fireside challenges are the only competition.
- **Since 20 Oct:** Δ008, Δ046 (superseded), Δ047 (superseded), Δ048, Δ085, Δ130, Δ131, Δ136.

### MJ-33 · Crew goal [D] — NEW
- **Verb:** Grow. **Who:** crew members.
- **From → to:** N89 board → back. Claude's reading: crew goals can be set from planner templates with reminders (24 Oct said this of crew challenges, which became crew goals).
- **Layout** [Claude layout]: Help route → the shared goal and its week → each member's "done" tick (never "not yet") → reminders (opt-in) → ★"I did it".
- **Components:** C03, C15, C41.
- **Functions:** "I did it" → his tick; a celebration only when real (C41).
- **States:** offline (tick queued); goal finished (celebration, no winner).
- **Data & rules:** **no winner, no Man Power** (Δ131); never shows who hasn't ticked.
- **Source:** canonical 25 Oct (Δ131).

### N90 · Crew huddle [D] — changed
- **Verb:** Show up. **Who:** crew members, with the guide.
- **From → to:** N89, a reminder (only if he asked), "Add to my calendar" (Δ147) → "Did that help?" → N89; MJ-34 monthly.
- **Layout** [inventory]: Help route → who opens today (the guide; if absent, the grootman backup, then the next member on the rota — the crew sees who in advance, Δ086) → three opening questions → crew-goal check-in → text thread → guide's close → "Did that help?" (C24).
- **Components:** C03, C11, C24, C46, C22.
- **Functions:** answer → posts. Calendar → downloads a file (C46). Close → optional "Did that help?".
- **States:** upcoming, live, ended; offline ("get ready" prefetch [P]); guide absent (as above).
- **Data & rules:** **showing up counts toward Man Power after 15 minutes present** (Δ145). Text only for the demo; audio later [R]. The guide is never a counsellor. Monthly huddle awards live here (MJ-34, Δ185). Invites unlock only shared things like starting a huddle (Δ006).
- **Since 20 Oct:** Δ006, Δ086, Δ145, Δ147, Δ185.

### MJ-34 · Huddle awards [D] — NEW
- **Verb:** Back-up. **Who:** crew members who opted in (monthly).
- **From → to:** N90 → MJ-35 (suggest) → the awards shown inside the huddle → share by his tap (C40).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from BM-26.
- **Layout** [Claude layout]: Help route → this month's awards, **every man gets exactly one** → each award card → voluntary comments → "Share mine" (his tap).
- **Components:** C03, C11, C40, C41.
- **Functions:** "Share mine" → share card. Comment → posts under the normal room rules [Claude proposal].
- **States:** opted out (not shown); sensitive-theme group (awards off unless the group turns them on — Claude's proposal, not decided).
- **Data & rules:** opt-in for every action (taking part, suggesting, receiving, commenting); shown inside the huddle only; **AI drafts the pool of award names only, a person reviews every name, AI never reads posts or picks an award** (Δ185). Suggestion counts never shown (proposal).
- **Source:** canonical 29 Oct (Δ185).

### MJ-35 · Suggest an award (private) [D] — NEW
- **Verb:** Back-up. **Who:** a man who opted in (and, for grootman awards, his mentees and the grootman huddle, Δ184).
- **From → to:** MJ-34 / GM-28 → sent → back.
- **Layout** [Claude layout]: Help route → each brother in turn → pick an award from the suggested list → ★"Send my suggestions" → "Skip".
- **Components:** C03, C14, C15.
- **Functions:** pick → private suggestion; the best fit is given, with a fallback so everyone gets one.
- **Data & rules:** private; nobody sees who suggested what. Grootman "most likely to…" awards follow the same method, one per grootman, no winner (Δ184).
- **Source:** canonical 29 Oct (Δ184, Δ185).

### MJ-20 · Crew merge offer [D] — keep
- **Verb:** Show up. **Who:** members of a crew below 4 men.
- **From → to:** notice on N89 → merged crew, or stay.
- **Layout** [inventory]: Help route → plain line → the similar crew offered → ★"Join them" → "Stay as we are".
- **Components:** C03, C15.
- **Functions:** each man answers; nobody moves without his yes.
- **States:** pending answers; offline (queued).
- **Data & rules:** any crew size may keep running.

### MJ-21 · Leave or move crew [D] — keep
- **Verb:** Show up. **Who:** a man leaving, or who blocked a crew mate.
- **From → to:** N89 settings or N10 → N86.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MS-13.
- **Layout** [inventory]: Help route → "Leave the crew" (silent) → "Ask the guide to move me" → after a block: that man's messages hidden, crew carries on.
- **Components:** C03, C15, C19.
- **Functions:** each option → done screen; nobody is told why.
- **States:** offline (queued); done.
- **Data & rules:** leaving is as easy as joining; warm wording.


## §3 · Better Man: growth, learning and Man Power

_58 entries._

### N114 · Better Man home (five parts) [D] — renamed
- **Verb:** Grow. **Who:** the man (Better Man in the main menu).
- **From → to:** main menu; a "Your next tiny step" card on A4; a reminder he asked for → **the five parts: My plans (N91) · Tools (BM-35) · Journal (N119) · Courses (L1) · Pros (BM-40)** (Δ180).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from A14, BM-01, BM-02, BM-03; out to BM-01, BM-09, L2, N92.
- **Layout** [Claude layout from decided content]: Help route, quick exit, language → five part tabs or tiles → "Your next tiny step" for each active Plan, with a Done tick → Plans from lessons with progress → "Days you showed up" summary, no loss → N27 → "Come back to this" lesson card (spaced repetition) → weekly look-back card on its day (N93) → "Stuck?" row: Ask the crew · Ask a grootman · Find a lesson → status line (C07).
- **Components:** C01, C02, C03, C06, C07, C11, C15, C23.
- **Functions:** a part → its home. Done tick → marks the step. "Stuck?" options → crew (N89), grootman (A25), courses (L1).
- **States:** empty ("Start with one lesson or one small Plan") [P]; loading (phone first); offline (all on-phone parts work); error (H2); demo.
- **Data & rules:** Plans, steps and progress encrypted on his phone; only a co-signed Plan's chosen progress goes to the server. **Moved out (Δ087):** Indaba and Events now sit under Courses; Challenges under My plans; Awards and milestones in Profile; community partners in Help. The Man Power balance is no longer here (only he sees his total, in Profile PF-03; Δ186). No streaks except the no-loss "days you showed up" (Δ130).
- **Since 20 Oct:** Δ032, Δ043, Δ087, Δ180.

### BM-01 · First visit: what Better Man is [P] — changed
- **Verb:** Grow. **Who:** the man, the first time he opens Better Man.
- **From → to:** N114 (first open) → N114, L1, N92.
- **Layout** [inventory, updated]: Help route → "Learn something. Put it to work. Look back." [draft] → "Your Plans and journal stay on this phone. Nothing leaves unless you choose to share it." (journal requests from a pro are his choice, Δ015) → "Help is always one tap away." → ★"Show me a course" → "Start a small Plan" → "Later" → read-aloud.
- **Components:** C03, C15, C21.
- **Functions:** course → L1. Plan → N92. Later → N114.
- **States:** offline (copy on the phone); skipped (never again; replayable).
- **Data & rules:** one "seen" flag on the phone; no pressure copy. The inventory's "Man Power is earned, never bought" line is dropped here: Man Power is opt-in and only counts toward Fireside challenges (Δ122, Δ186), so it doesn't belong in a Better Man welcome [Claude's reading].
- **Since 20 Oct:** Δ043, Δ180 (Better Man's parts: four on 24 Oct, five since 29 Oct).

### L1 · Courses (Learn) [B] — changed
- **Verb:** Grow. **Who:** the man.
- **From → to:** N114 Courses; A4 learn card; search → BM-02, L2, BM-05, BM-06, N26 (Indaba), N12 (Events) — both now sit under Courses (Δ087).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from BM-01, BM-04, N122; out to BM-39.
- **Layout** [mock-up B + decided]: Help route → "Written by verified experts. Three minutes. No tests, no scores." → theme filter [P] → courses (title, by, blurb, private progress) → partner-made courses marked "Not a health professional" → lived-experience stories where consented (Δ178) → optional extras marked "Coming soon" (BM-05) → "Ask the brother's fund" (BM-45) → "Indaba: live and recorded talks" → "Events and conferences" → line: **"Finishing one unlocks nothing. It does earn Man Power."** (Δ089).
- **Components:** C03, C11, C14, C16, C21, C17.
- **Functions:** course → BM-02. "Continue" → L2. Indaba → N26. Events → N12. Download → BM-06.
- **States:** loading; offline (downloaded only; others "Needs signal"); empty filter; error; demo.
- **Data & rules:** basic lessons never paywalled; "Next up" is fixed order plus spaced repetition, never behaviour; no learning profile. The sleep course is listed here [Claude's reading; Δ053 adds the course without naming a place] (sleep window only through a pro, after screening). Man Power earned only if he switched it on (Δ122).
- **Since 20 Oct:** Δ089, Δ178.

### BM-02 · Course page (lessons list) [P] — changed
- **Verb:** Grow. **Who:** the man.
- **From → to:** L1 → L2, BM-06, N114.
- **Layout** [inventory]: Help route → title, author and reviewer → partner label where it applies → lessons in order (length, done tick, "applicable" mark) → private progress line → "Not financial/medical advice" labels → download (size shown) → read-aloud → **"Ask my grootman to check in weekly" (opt-in, non-clinical)** (Δ135).
- **Components:** C03, C16, C15, C21.
- **Functions:** a lesson → L2. Download → BM-06. Grootman check-in → his grootman sees only that he started and his ticks (Δ135).
- **States:** loading; offline; download in progress or failed (retry); no grootman (option hidden; Claude's reading).
- **Data & rules:** no tests, no scores. Lived-experience stories can appear in courses (Δ178).
- **Since 20 Oct:** Δ135, Δ178.

### L2 · Lesson player (read-aloud) [B] — changed
- **Verb:** Grow. **Who:** the man.
- **From → to:** BM-02, L1, N114 → BM-03.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from BM-06.
- **Layout** [mock-up B]: Help route → title, by, counter, kicker, step title, body → "Try tonight" → read-aloud (phone voices) → Back / Next → Save (A17) [P] → Share card [P] → language switcher ("· EN" for incomplete).
- **Components:** C03, C15, C21, C23, C40.
- **Functions:** Next → next step; last step → BM-03. Read-aloud → plays on the phone. Save → A17. Share → C40.
- **States:** loading; offline (if downloaded; else "Needs signal" + Help); no phone voice for his language; error; demo.
- **Data & rules:** no lesson text sent to a server for speech. **Next-lesson autoplay only on Wi-Fi and not in battery saver, unless he turns it on** (Δ065, Δ209; overrides CLAUDE.md "no autoplay"). Firesides keep natural end points (Δ013).
- **Since 20 Oct:** Δ013, Δ065, Δ209.

### BM-03 · Lesson complete [D] — changed
- **Verb:** Grow. **Who:** the man.
- **From → to:** L2 last step → N115, BM-04, next lesson (autoplay rules above), N114.
- **Layout** [inventory]: Help route → "Done. Sharp." [draft] → "Did that help?" (C24: Yes / A bit / Not really) → on applicable lessons: "Put it to work this week?" Yes / Not now → "Come back to this in a few days?" → next lesson [P].
- **Components:** C03, C24, C15.
- **Functions:** "Did that help?" → optional answer. Yes (put it to work) → N115. Next → L2 (autoplay only on Wi-Fi, not in battery saver, unless he turns it on; Δ065).
- **States:** offline (answer queues); non-applicable lesson (no Plan prompt).
- **Data & rules:** answers de-identified, groups of 10+. "Did that help?" never in a crisis. **Learning earns Man Power: "a course or lesson finished", once a day** (25 Oct, Δ123), so the inventory's "No Man Power for a single lesson" is out of date; Man Power only counts toward Fireside challenges and only if he switched it on.
- **Since 20 Oct:** Δ013, Δ065, Δ123.

### BM-04 · Course finished [P] — changed
- **Verb:** Grow. **Who:** the man.
- **From → to:** BM-03 → BM-25 (if Man Power is on), N101, L1.
- **Layout** [inventory]: Help route → "Course done." with the course name [draft] → celebration (C41) → Man Power line if he has it on (learning: 5 points, once a day; 25 Oct) → milestone offer on his first course (N101) → "What next?" two suggestions from the same theme.
- **Components:** C03, C41, C15.
- **Functions:** milestone → N101 (share only by his tap; asks to share only after growth wins, Δ005). Suggestion → BM-02.
- **States:** offline ("Man Power will be added when you have signal"); already credited (no double credit).
- **Data & rules:** the inventory's "weekly earning cap" becomes the 25 Oct rule: each kind counts once a day, at most 25 a day (Δ123).
- **Since 20 Oct:** Δ005, Δ123.

### BM-05 · Optional extra (premium course or ebook) [D] — changed
- **Verb:** Grow. **Who:** the man.
- **From → to:** L1 (paid item) → back (no payment route yet).
- **Layout** [decided state]: Help route → title, author, what's inside, length [P] → **"Coming soon"** → "This is an optional extra. Basic lessons, help and the Firesides are always free." → ★"Back to courses" (Δ090) → "Ask the brother's fund" (BM-45).
- **Components:** C03, C15.
- **Functions:** "Back to courses" → L1.
- **States:** "Coming soon" until the payment route is decided (a CLAUDE.md §12 stop).
- **Data & rules:** never paywalled: help, crisis content, the Firesides, basic lessons; nothing sold on or near help, distress or care screens (Δ003).
- **Since 20 Oct:** Δ003, Δ090.

### BM-06 · Downloads for offline [P] — keep
- **Verb:** Foundation. **Who:** the man.
- **From → to:** L1, BM-02, N26 → L2, BM-18.
- **Layout** [inventory]: Help route → downloaded courses and talks with size each and total → "Remove" per item → phone mode note.
- **Components:** C03, C16, C17, C10.
- **Functions:** Remove → frees space. Item → L2 / BM-18.
- **States:** empty; storage cleared by the phone (N83) [P]; low storage [P].
- **Data & rules:** files on the phone only; battery saver may pause downloads.

### N115 · Start a Plan from a lesson [D] — renamed
- **Verb:** Grow. **Who:** the man, after an applicable lesson.
- **From → to:** BM-03 → BM-30 (guided journal, optional) → N116 (optional co-signer) → BM-09.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N91.
- **Layout** [inventory, renamed to Plan (Δ032)]: Help route → lesson name → suggested goal from the pro's signed template (2–3 where written) → plain SMART fields → if-then line "When ___, I will ___." → WOOP prompts (Wish, Outcome, Obstacle, Plan) from the guided goal journal (Δ033) → who sees it: **only me by default** (Δ091) → ★"Start" → "Edit" → "Write my own".
- **Components:** C03, C15, C14.
- **Functions:** "Start" → the Plan starts at once (nothing waits for a co-signer) → offers N116. Edit / Write my own → his version.
- **States:** offline (saved on the phone, starts at once); template missing ("Write my own"); [R] AI-suggested variant off.
- **Data & rules:** encrypted on the phone; no AI reads his data now. Copy says "inspired by"/"evidence-based", never "treatment" or "proven" (Δ033, Δ134). Templates signed by the pro.
- **Since 20 Oct:** Δ032, Δ033.

### N116 · Choose a co-signer [D] — changed
- **Verb:** Back-up. **Who:** the man.
- **From → to:** N115, BM-09 ("Add a co-signer"), BM-08 → BM-07.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N92.
- **Layout** [inventory + Δ092]: Help route → "Who'll back this Plan?" → **his grootman pre-picked (his crew guide if he has none)** → "Someone else": a brother from crew or Net, a moderator, myself (small Plans only) → what the co-signer sees → sharing **pre-set to "ticks only"** → ★"Send" → "Skip".
- **Components:** C03, C14, C15.
- **Functions:** "Send" → request, BM-07. Skip → back. **Sharing is asked once, here** (Plans are "only me" until then, Δ091).
- **States:** no grootman yet (greyed, "Request a grootman" link); no crew or Net; offline (queued).
- **Data & rules:** a pro is not a co-signer option; co-signers never see journal, check-ins or reflections. Grootman co-signing sits under the §12.6 design stop.
- **Since 20 Oct:** Δ091, Δ092.

### BM-07 · Co-sign request sent (his waiting view) [P] — changed
- **Verb:** Back-up. **Who:** the man.
- **From → to:** N116 → BM-09, BM-08 when answered.
- **Layout** [inventory]: Help route → "Sent to <handle>. Your Plan has already started." → status Waiting / Seen [P] → "Change co-signer" · "Cancel request" [P].
- **Components:** C03, C15, C19.
- **Functions:** change → N116. Cancel → withdraws.
- **States:** offline (queued); co-signer blocked him or left (withdrawn; another offered).
- **Data & rules:** the Plan carries on regardless; default co-signer and "ticks only" per Δ092.
- **Since 20 Oct:** Δ092.

### N117 · Co-sign request (co-signer's view) [D] — changed
- **Verb:** Back-up. **Who:** the co-signer: a grootman, crew guide, a brother, or a moderator. Shared screen with §7.
- **From → to:** batched notice, inbox item or GM-19 (grootmen) → answer sent; for grootmen: GM-22, GM-20, GM-21.
- **Layout** [inventory]: Help route → "@<handle> asked you to back a goal." → the goal and only the progress he chose to share → "You can't change or stop his goal." → ★"Co-sign" → "Suggest a tweak" (one line) → "Not me this time" [P] → "I'm worried about him" (grootmen and staff).
- **Components:** C03, C15, C11.
- **Functions:** Co-sign → BM-08 for him. Tweak → one line (pre-sorted [P]). Decline → no reason needed (for grootmen it opens GM-21, which the inventory titles "I can't co-sign this one"; one label to pick — OPEN). Worried → MJ-14 / GM-23.
- **States:** withdrawn; Plan finished or paused; offline; window expired (OPEN).
- **Data & rules:** never sees his journal, check-ins or reflections unless he shares them. **Man Power: a co-signer's confirmation of a real-life action counts once a day, only if the man has Man Power on** (25 Oct model, Δ123; replaces "only when a co-signed goal is completed with its reflection").
- **Since 20 Oct:** Δ123.

### BM-08 · Co-sign answer (his view) [P] — keep
- **Verb:** Back-up. **Who:** the man.
- **From → to:** notice or BM-07 → BM-09, N116.
- **Layout** [inventory]: Help route → one of four outcomes: "Co-signed by <handle>. Respect." / "<handle> suggests: <line>" with "Use it" · "Keep mine" / "<handle> can't co-sign this one." with "Pick someone else" / no answer yet with "Ask someone else?".
- **Components:** C03, C15.
- **Functions:** "Use it" / "Keep mine" / "Pick someone else" → BM-09 or N116.
- **States:** offline (last known answer).
- **Data & rules:** the Plan carries on whatever the answer. The inventory's "Only a co-signed goal can earn Man Power" is now covered by the 25 Oct rule: a real-life action earns when confirmed by the setter, a co-signer or an event code (Δ123 applies on BM-09).

### N91 · My plans [D] — renamed
- **Verb:** Grow. **Who:** the man.
- **From → to:** N114 → BM-09, N92, N115, N94 (challenge library sits under My plans, Δ087), BM-31 (task offers waiting).
- **Layout** [inventory, renamed (Δ032)]: Help route → active Plans, each with its next tiny step (tasks from a pro or grootman appear as Plan steps, Δ032) → co-sign badge or "Not co-signed" [P] → paused Plans (never "failed") → done Plans [P] → ★"New Plan" → "Challenges" (N94).
- **Components:** C03, C11, C15, C16, C17.
- **Functions:** a Plan → BM-09. "New Plan" → N92. "Challenges" → N94.
- **States:** empty ("No Plans yet. Want a small one?") [P]; offline (all on the phone); demo.
- **Data & rules:** encrypted on the phone; backup off by default (BM-15); no "you failed". Optional per-Plan streak is gone (25 Oct: only "days you showed up", Δ130).
- **Since 20 Oct:** Δ032.

### N92 · Start a Plan (goal + if-then step) [D] — renamed
- **Verb:** Grow. **Who:** the man.
- **From → to:** N91, N114, BM-01, N96 "Try this too", N94 (solo challenge as a template) → BM-09, N116 (optional).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from BM-10.
- **Layout** [inventory + Δ033]: Help route → theme → goal in his own words, or a starter goal → next tiny step + "When ___, I will ___." → WOOP prompts (guided goal journal, BM-30) → reminder: **none by default** (Δ058), only if he asks, at his time → who sees it: **only me by default** (Δ091) → ★"Start".
- **Components:** C03, C14, C15.
- **Functions:** "Start" → saves and starts; offers N116 (co-signer).
- **States:** offline (saved); "Something else" free text pre-sorted on the phone [P].
- **Data & rules:** encrypted on the phone; reminders push/in-app, SMS only if opted in; money/body notes. Copy "inspired by", never "treatment" (Δ134); "evidence-based", never "proven" (Δ033).
- **Since 20 Oct:** Δ032, Δ033.

### BM-09 · Plan detail and progress [D] — renamed
- **Verb:** Grow. **Who:** the man.
- **From → to:** N91, N114, BM-08 → BM-30, BM-10, N116, BM-36 (a tool step).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from BM-07, BM-38, N92.
- **Layout** [inventory, renamed]: Help route → goal, target, progress → steps with Done / Not today / Change the step (steps from his pro or grootman marked as theirs) → co-signer and what they see → guided journal (BM-30) → "Ask my grootman to check in weekly" (opt-in, Δ135) → Pause · Edit · Delete → "Stuck?" row → share a step to his crew.
- **Components:** C03, C11, C15, C16, C19.
- **Functions:** Done → ticks; adds to "days you showed up" (no loss). Target reached → BM-30 reflection then BM-10. Pause → "Paused. Nothing breaks." A step that is a confirmed real-life action can earn Man Power (Δ123: 10 points, once a day, if he has Man Power on; the 24 Oct per-task-type amount is superseded by the 25 Oct model).
- **States:** paused; offline (ticks saved); co-signer left (offer another) [P]; demo.
- **Data & rules:** ticks on the phone; only shared ticks go to the co-signer. No shaming copy.
- **Since 20 Oct:** Δ032.

### BM-30 · Guided goal journal (WOOP + if-then) [D] — NEW
- **Verb:** Grow. **Who:** the man, inside a Plan.
- **From → to:** N92, N115, BM-09 → back to the Plan; the weekly look-back (N93) reuses its first two questions (Δ095).
- **Also linked (derived from the other entries' routes; not hand-checked):** out to BM-10.
- **Layout** [Claude layout; content decided]: Help route → Wish → Outcome → Obstacle → Plan ("If ___, then I ___") → reflection pattern (the old N118, merged): "What did you do?" · "What happened?" · "What did you learn?" · "Next step?" → optional weekly gratitude line → ★"Save".
- **Components:** C03, C15, C22, C21.
- **Functions:** each prompt → saved on the phone. "Save" → back to the Plan.
- **States:** offline (all on the phone); prompt skipped.
- **Data & rules:** encrypted on the phone; prompts reviewed by a pro; copy "evidence-based", never "proven" (Δ033). The gratitude evidence is not yet checked.
- **Source:** canonical 24 Oct (Δ033), 25 Oct (Δ095); Coping Toolkit T9, T10.

### BM-31 · Task offer (accept or decline) [D] — NEW
- **Verb:** Grow. **Who:** a man whose pro (in a care relationship) or grootman set him a task.
- **From → to:** A26 / A4 Today card → accept → a step in his Plans (N91); decline → done.
- **Layout** [Claude layout]: Help route → who set it (pro or grootman) → the task (a fixed type + a short personal line; grootman tasks non-clinical) → a line that a confirmed real-life action earns Man Power (10 points, once a day, if he has it on; 25 Oct model, which supersedes the 24 Oct per-task-type amount) → ★"Accept" → "Not for me" (same weight).
- **Components:** C03, C11, C15.
- **Functions:** Accept → becomes active. "Not for me" → declined, at no cost. Later: drop it any time (in BM-09).
- **States:** never expires (nothing is lost, Δ014); offline (answer queued).
- **Data & rules:** active only once he accepts; tasks are reportable like any content. Points per the 25 Oct model (Δ123), not per task type.
- **Source:** canonical 24 Oct (Δ014), 25 Oct (task form, Δ061).

### BM-32 · Confirm a finished task (setter or co-signer) [D] — NEW
- **Verb:** Back-up. **Who:** the pro or grootman who set the task, or a co-signer (crew-mate or brother). Shared with §7 and §8.
- **From → to:** notice when he ticks a task done → confirmed → back.
- **Layout** [Claude layout]: Help route → his task and "done" tick → ★"Confirm" → "Not yet" (asks him privately) [Claude proposal].
- **Components:** C03, C15, C11.
- **Functions:** Confirm → the action counts as confirmed (Man Power if he has it on). If nobody confirms, **staff can confirm after a wait** (wait OPEN). A finished task sent to his grootman still needs **his separate "let him know" tick** (Δ061).
- **States:** waiting; confirmed; offline.
- **Data & rules:** setters are told of completion only if he opts in (24 Oct staff UX).
- **Source:** canonical 24 Oct (Δ014), 25 Oct (Δ061).

### BM-35 · Tools home [D] — NEW
- **Verb:** Grow. **Who:** the man.
- **From → to:** N114 Tools; MJ-22 (one matching tool) → BM-36, BM-37, BM-39, the Pros part (BM-40).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from BM-38.
- **Layout** [Claude layout; contents decided]: Help route → tools **grouped by need in plain words** (no diagnosis), each with its evidence level: box breathing · cyclic sighing · plan one thing that matters · move · worry time · muscle relaxation · problem-solving steps · grounding ("common practice") · WOOP + if-then · gratitude prompt · sleep wind-down (evidence not checked) → anger tools (GBV-aware; clinician sign-off) · body-image self-help → **"Talk it through with a pro"** beside the tools (Δ180) → "Is this normal?" cards (BM-39) → drinking and drugs card (29 Oct B11) → "My patterns" (BM-41, opt-in).
- **Components:** C03, C11, C16.
- **Functions:** a tool → BM-36. Info → BM-37. "Talk it through with a pro" → BM-40 / A22. A card → BM-39.
- **States:** offline (cached tools work); calm screen.
- **Data & rules:** **tools earn no Man Power**; Plan steps that use them do (Δ053). Wellbeing framing, no condition claims; condition programmes later, after SAHPRA advice (Δ041). Loneliness and focus tools live inside crews, grootmen and Plans; autism supports inside the accessibility settings (Δ053).
- **Source:** canonical 24 Oct (Δ041, Δ051, Δ053), 29 Oct (Δ180); Coping Toolkit spec §1, §3.

### BM-36 · Tool player (calm shell) [D] — NEW
- **Verb:** Grow (and the 2-minute pause on the heavy help card). **Who:** the man.
- **From → to:** BM-35, BM-09 (a tool step), MJ-03 "Breathe with me" → BM-38 (normal) or Help options (after the heavy card, Δ054).
- **Also linked (derived from the other entries' routes; not hand-checked):** out to BM-37.
- **Layout** [Coping Toolkit §2]: Help route and **Stop always visible** → the tool (e.g. a slowly traced square) → length **2 minutes by default (1, 2 or 5)** (Δ058) → optional sound and haptics (off on calm screen) → read-aloud → dizziness line on breathing tools.
- **Components:** C45, C03, C21, C15.
- **Functions:** Start / Stop. Length → 1, 2 or 5. End → BM-38. A quiet "Share how it went" sits on each tool → HP-30; only he opens it, never prompted (Δ177); **not shown when the tool was opened from the heavy-day card (MJ-03 / HP-13), on the help path or in a care thread** (Δ177: never after help, a heavy check-in or a care thread).
- **States:** reduced motion or battery saver (static count and words); offline (cached audio).
- **Data & rules:** **nothing flashes** (WCAG 2.3.1). Left out on purpose: fast or forced breathing, long breath-holds, coping by physical discomfort.
- **Source:** canonical 24/25 Oct (Δ051, Δ052, Δ058), 29 Oct (Δ177); spec §2.

### BM-37 · Tool evidence and source [D] — NEW
- **Verb:** Grow. **Who:** the man.
- **From → to:** BM-35, BM-36 → back.
- **Layout** [spec §2 "info sheet"]: Help route → what it is → how to do it → evidence level (Strong / Moderate / Early / Common practice) with its source → "not a replacement for help".
- **Components:** C18, C03, C21.
- **Functions:** source link → opens the source.
- **Data & rules:** figures must be checked against their sources before public use (24 Oct).
- **Source:** canonical 24 Oct (Δ051); spec §1–§2.

### BM-38 · After a tool (three short questions) [D] — NEW
- **Verb:** Grow. **Who:** the man after a tool. After "Breathe with me" on the heavy card, the booking is replaced by Help options (Δ054); whether the three questions still show there is Claude's reading (they are always asked, Δ058).
- **From → to:** BM-36 → BM-35 / BM-09, or a pre-filled booking (A24) when it would help.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to HP-30.
- **Layout** [spec §2b]: Help route (C03, first in focus order) → one question at a time: "Did that help?" Yes · A bit · Not really → "How do you feel now?" (1–5, **always asked**, Δ058) → optional note → Skip always one tap → when it would help: a pre-filled booking offer with **"Not now" as prominent as "Book"**, "Free to you" on free sessions.
- **Components:** C24, C15, C03.
- **Functions:** answers → saved on his phone. "Book" → A24 pre-filled. "Not now" → back.
- **States:** offer rules from his own answers on his phone ("Not really", a low rating, or frequent use this week; thresholds OPEN), at most once a day.
- **Data & rules:** answers feed his own insights; his pro only with consent; group totals per tool, cells under 10 hidden (Δ054). After the heavy-card "Breathe with me": Help options, never a booking. "Share how it went" stays quiet, never prompted, and never after help or a heavy check-in (Δ177).
- **Source:** canonical 24/25 Oct (Δ054, Δ058), 29 Oct (Δ177).

### BM-39 · "Is this normal?" cards [D] — NEW
- **Verb:** Grow / Step up. **Who:** any man (B1 "I don't need help", B10).
- **From → to:** BM-35, L1 (the cards live in Tools and Courses; Barriers Audit) → a card → a pro or a brother.
- **Layout** [Claude layout]: Help route → cards in plain words and local idioms → each card ends with "Talk it through with a pro" and "Talk to a brother" (Barriers Audit, adopted 29 Oct).
- **Components:** C03, C11, C21.
- **Functions:** card → opens. "Talk it through with a pro" → BM-40. "Talk to a brother" → N89 / MS-01.
- **Data & rules:** must be clinician-signed and native-reviewed before use — **CLINICIAN-UNSIGNED until then**; **no scores** (Δ187).
- **Source:** canonical 29 Oct (Δ187); Barriers Audit.

### BM-41 · My patterns (on his phone) [D] — NEW
- **Verb:** Grow. **Who:** the man who opted in.
- **From → to:** BM-35 → back; "Share with my pro" (consent) → PR-52 on the pro side.
- **Layout** [Claude layout]: Help route → rule-based patterns from his own logs, each with "because you…" → "Reset" → "Share with my pro" switch.
- **Components:** C03, C35, C15.
- **Functions:** Reset → clears. Share switch → his pro sees tool use and trends in his record (consent).
- **Data & rules:** on his phone; opt-in; explainable; never guesses his state; **no AI** (Δ042). A pro monitoring trends is flagged as a likely clinical task (MHRA); the regulatory adviser must look at it.
- **Source:** canonical 24 Oct (Δ042).

### N118 · Goal reflection — MERGED into BM-30
- Reflection is one pattern inside the Plan's guided journal (Δ095).

### BM-10 · Plan done [P] — changed
- **Verb:** Grow. **Who:** the man.
- **From → to:** BM-30 (reflection) → BM-25 (if Man Power is on), N101, N92.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from BM-09.
- **Layout** [inventory]: Help route → "You did it." with the Plan → celebration (C41) → Man Power line if he has it on → share a win to his crew or the wall (N96), his tap → milestone offer on his first Plan → "Next step?" [P].
- **Components:** C03, C41, C40, C15.
- **Functions:** share → MJ-17 pre-filled. Milestone → N101. Next → N92.
- **States:** offline (credit pending).
- **Data & rules:** a shared win goes through the pre-sort. Share asks only after growth wins (Δ005). The inventory's "Self-approved goals don't earn Man Power" stands as written (not changed by a later decision).
- **Since 20 Oct:** Δ005, Δ032 (goal → Plan).

### N93 · Weekly look-back [D] — changed
- **Verb:** Grow. **Who:** the man.
- **From → to:** N114 card on the day; a reminder if he asked → back.
- **Layout** [inventory + Δ095]: Help route → **the first two questions of the reflection pattern** ("What did you do?" · "What happened?"; replaces the old "What worked? Next step?") → his week at a glance (his own only) [P] → Skip.
- **Components:** C03, C15, C22.
- **Functions:** answer → saved on the phone; a "done" signal only.
- **States:** offline; missed week (no message, no loss); already done.
- **Data & rules:** answers encrypted on the phone. The inventory's weekly Man Power credit for the look-back is not one of the four 25 Oct earning kinds, so **no Man Power here** (Claude's reading of Δ123; operator to confirm).
- **Since 20 Oct:** Δ095.

### N94 · Challenge library [D] — changed
- **Verb:** Grow. **Who:** the man.
- **From → to:** N91 (Challenges sit under My plans, Δ087) → N95, N92 (as a Plan template).
- **Layout** [inventory]: Help route → 2–4 week **solo** challenges per theme ("30-day budget", "Dad dates", "Walk & talk", "Teach one thing") → sensitive challenges marked, help routes visible → ★"Start".
- **Components:** C03, C11, C16, C15.
- **Functions:** Start → N95. "Make it a Plan" → N92 template (Δ093).
- **States:** loading; offline; empty theme.
- **Data & rules:** opt-in. **Crew challenges are gone** — they became shared crew goals (MJ-33; Δ008, Δ131). Alcohol wording clinician-UNSIGNED.
- **Since 20 Oct:** Δ008, Δ087, Δ093, Δ131.

### N95 · Challenge in progress (solo) [D] — changed
- **Verb:** Grow. **Who:** the man.
- **From → to:** N94 → finish line → N101; "Make it a Plan" → N92 (Δ093).
- **Layout** [inventory, solo only]: Help route → today's or this week's tiny action: Done / Not today → "Leave any time" → finish line: "You did it." + optional win to post.
- **Components:** C03, C15, C41, C40.
- **Functions:** Done → ticks. Leave → silent. Finish → N101 / MJ-17.
- **States:** offline (ticks queue); left; finished.
- **Data & rules:** no ranking, no winner. The inventory's "crew view" is gone: crew challenges became shared crew goals (MJ-33; Δ008, Δ131). No Man Power for a challenge as such (not an earning kind); a confirmed real-life action inside it can earn (Δ123).
- **Since 20 Oct:** Δ008, Δ093, Δ131.

### N119 · Journal list [D] — changed
- **Verb:** Grow. **Who:** the man.
- **From → to:** N114 Journal; the phone's share sheet "Share into my journal" (BM-42) → BM-11, BM-13, BM-14, BM-15, BM-33 (a request waiting).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from BM-12.
- **Layout** [inventory]: Help route → "Only you can read this. Nothing leaves unless you choose to send it." (Δ015) → a waiting journal request from his pro, if any (BM-33) → ★"New entry" → entries by date [P] → today's optional prompt → Privacy (BM-13) · Export / Delete (BM-14) · Backup (BM-15).
- **Components:** C03, C06, C15, C16, C17.
- **Functions:** entry → BM-11. New → BM-11. Request → BM-33.
- **States:** empty ("Nothing here yet. One line is enough.") [P]; locked (PIN); offline (works fully); demo (synthetic).
- **Data & rules:** encrypted on the phone; synced only with backup on. **A pro may ask for entries; he chooses which entries or parts to send, or declines at no cost; grootmen cannot ask** (Δ015) — this changes "the journal never leaves his phone". No AI, no research use, no Man Power for entries.
- **Since 20 Oct:** Δ015, Δ147.

### BM-11 · Journal entry (write and read) [D] — changed
- **Verb:** Grow. **Who:** the man.
- **From → to:** N119 → N119, BM-12.
- **Layout** [inventory]: Help route → optional prompt ("One win today?", "What's on your mind?", "Who had your back?") → free writing area with voice input (C22) → read-aloud of his own entry → ★"Save" → "Delete this entry".
- **Components:** C03, C15, C21, C22.
- **Functions:** Save → on-phone heavy-words check; a match shows BM-12; otherwise saved quietly.
- **States:** draft kept; read mode; voice first use (X-18); offline.
- **Data & rules:** encrypted on the phone; voice may send audio to the browser maker (caveat; lawyer). An entry leaves the phone only if he sends it in answer to a pro's request (BM-34, Δ015), or as an encrypted copy if he turned backup on (BM-15). The Plan's guided journal (WOOP) is separate (BM-30, Δ033).
- **Since 20 Oct:** Δ015, Δ033.

### BM-12 · Quiet help card (journal) [D] — changed
- **Verb:** Step up. **Who:** the man, when his entry matches the heavy-words list.
- **From → to:** BM-11 on save → A8 / numbers, N17, N24, or back to N119.
- **Layout** [inventory]: Help route → "Heavy day? Help is here." → "This stayed on your phone. Nobody was told." → numbers (C29) → "Call my net" → "My safety plan" → "Not now".
- **Components:** C29, C03, C15.
- **Functions:** a number → dials. Net → N17. Plan → N24. Not now → N119.
- **States:** offline (numbers from the stored list).
- **Data & rules:** nothing sent, flagged or logged off the phone; rule-based, no AI; clinician-UNSIGNED. **Working assumption (UNSIGNED, routed to the clinician): the journal help card stays on; he can't turn it off** (Δ121).
- **Since 20 Oct:** Δ121.

### BM-13 · Journal privacy (first-use notice and privacy page) [D] — changed
- **Verb:** Foundation. **Who:** the man.
- **From → to:** N119 first open; then from the privacy link → N119.
- **Layout** [inventory, updated]: Help route → "Your journal is on this phone, encrypted." → "Nobody reads it: not MCSA, not AI, not researchers." → **"A pro you see may ask to read some entries. You choose what to send, or say no. If you send something that shows serious risk, the pro may need to act."** (Δ015; wording lawyer-checked, UNSIGNED) → heavy-words line → backup line → PIN line → voice line → ★"Got it".
- **Components:** C03, C15, C06.
- **Functions:** "Got it" → N119. PIN link → N4.
- **States:** offline works.
- **Data & rules:** shown before the first entry, never skipped silently. Grootmen can never ask for entries.
- **Since 20 Oct:** Δ015.

### BM-14 · Export or delete journal [D] — keep
- **Verb:** Foundation. **Who:** the man.
- **From → to:** N119 → N119.
- **Layout** [inventory]: Help route → Export to a file (with warning) → Delete one entry → Delete all (asks once) [P].
- **Components:** C03, C15, C20.
- **Functions:** Export → file on the phone. Delete all → "Delete every entry? This can't be undone." → deletes on the phone and backup.
- **States:** offline (phone delete works; backup delete queues); export failed (H2).
- **Data & rules:** no guilt copy. Entries already sent to a pro are in that pro's record (Δ015); deleting here doesn't reach them [Claude's reading — confirm with the lawyer].

### BM-15 · Backup choice (journal and goals) [D] — keep
- **Verb:** Foundation. **Who:** the man.
- **From → to:** asked once (first journal entry or first Plan); later from N119 or ST-16 → back.
- **Layout** [inventory]: Help route → "Back up your journal and Plans?" → trade-off line → Off (default) / On.
- **Components:** C03, C15.
- **Functions:** choice → saved; changeable any time.
- **States:** needs signal to turn on; turning off deletes the backup [P].
- **Data & rules:** encrypted; off by default; asked once. Which store holds it is OPEN.

### BM-33 · Journal request received [D] — NEW
- **Verb:** Step up (care). **Who:** a man **in a care relationship** with the pro who asks (a booking, care thread or claimed case; Δ063).
- **From → to:** A26 / N119 → BM-34 (choose) or "No thanks" → back.
- **Layout** [Claude layout]: Help route → who is asking (the pro's name and role) and why → plain warning: the pro may need to act if an entry shows serious risk (lawyer-checked wording, UNSIGNED) → "Your sessions never depend on this." → ★"Choose entries to send" → "No thanks" (same weight).
- **Components:** C03, C15, C11.
- **Functions:** choose → BM-34. "No thanks" → declined, at no cost.
- **States:** rate limit (requests are rate-limited; limit OPEN).
- **Data & rules:** grootmen can never request entries; sessions never conditional on sharing (Δ015).
- **Source:** canonical 24 Oct (Δ015).

### BM-34 · Choose entries to send [D] — NEW
- **Verb:** Step up. **Who:** the man answering a pro's request.
- **From → to:** BM-33 → sent → N119.
- **Layout** [Claude layout]: Help route → his entries with checkboxes → select parts of an entry (highlight) → preview of exactly what will be sent → ★"Send to <pro>" → "Cancel" → "Stop future sharing" setting.
- **Components:** C03, C15, C16.
- **Functions:** Send → the shared copy goes to the encrypted clinical store, **for that one pro only**. Stop future sharing → no more sends.
- **States:** nothing selected (Send disabled); offline (needs signal).
- **Data & rules:** everything else in the journal still never leaves his phone (Δ015).
- **Source:** canonical 24 Oct (Δ015).

### BM-42 · Share into my journal (from another app) [D] — NEW
- **Verb:** Grow. **Who:** the man, from any app's share sheet.
- **From → to:** phone share sheet → a new journal entry (BM-11) pre-filled.
- **Layout** [Claude layout]: Help route (C03, first in focus order) → the shared text or link in a new entry → ★"Save to my journal" → "Cancel".
- **Components:** C15, C03.
- **Functions:** Save → saved on his phone.
- **States:** app not installed (not offered); **iPhone support not verified** (26 Oct).
- **Data & rules:** saved on his phone only (Δ147).
- **Source:** canonical 26 Oct (Δ147).

### BM-43 · Share my story (lived-experience consent) [D] — NEW
- **Verb:** Back-up. **Who:** a man or grootman who got help and wants to tell it.
- **From → to:** Courses / Fireside / podcast invitation → consent → staff review → published pseudonymously.
- **Layout** [Claude layout]: Help route → what a story is and where it may appear (Courses, Firesides, the podcast) → safe-messaging rules (no method details) → pseudonym line → ★"I consent" → "You can withdraw any time".
- **Components:** C03, C15, C25.
- **Functions:** consent → a receipt (C25); story goes to clinician review before use. Withdraw → removed.
- **Data & rules:** consented, pseudonymous, clinician-reviewed, withdrawable (Δ178).
- **Source:** canonical 29 Oct (Δ178).

### N26 · Indaba: live talks and webinars [D] — changed
- **Verb:** Grow. **Who:** the man.
- **From → to:** **L1 Courses** (Indaba now sits under Courses, Δ087) → BM-16, BM-17, BM-18; the podcast in his own podcast app (Δ147).
- **Also linked (derived from the other entries' routes; not hand-checked):** out to BM-06.
- **Layout** [inventory]: Help route → upcoming live talks (date, time, speaker) → recorded talks → partner talks labelled "Not a health professional" → audio default, data warning on video → download, transcript, captions, SASL → "Listen to the podcast" (his podcast app).
- **Components:** C03, C16, C17, C21.
- **Functions:** talk → BM-16 or BM-18. Podcast → opens his podcast app.
- **States:** loading; offline (downloaded); empty; error; demo (one partner webinar, synthetic).
- **Data & rules:** free; battery saver keeps video off [P]. Community partners now live in Help (N121, Δ087), not here.
- **Since 20 Oct:** Δ087.

### BM-16 · Talk detail and sign-up [P] — changed
- **Verb:** Show up. **Who:** the man.
- **From → to:** N26 → BM-17, BM-18.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N122.
- **Layout** [inventory]: Help route → title, speaker and role → what it covers, length, language [P] → ★"Remind me" [P] → "Add to my calendar" (a file, no account link; Δ147) → send a question ahead [P].
- **Components:** C03, C15, C46.
- **Functions:** Remind me → push or in-app (SMS if opted in). Calendar → file download. Question → moderated.
- **States:** needs signal; full (cap OPEN); cancelled.
- **Data & rules:** the speaker sees a count, not names [P]; neutral lock-screen text.
- **Since 20 Oct:** Δ147.

### BM-17 · Live talk [D] — changed
- **Verb:** Show up / Grow. **Who:** the man.
- **From → to:** BM-16, N26 → BM-18, "Did that help?" (C24).
- **Layout** [inventory]: Help route (visible throughout) → stream (audio-first on weak signal) [P] → captions, SASL where available → Q&A box, moderated before showing [P].
- **Components:** C03, C24, C21.
- **Functions:** join → listens. Question → a moderator approves it first (staff side: MD-28 [P]).
- **States:** not started; weak signal (audio); dropped (rejoin); ended (→ recording).
- **Data & rules:** questions pre-sorted. **Showing up (webinar) counts toward Man Power after 15 minutes present** (Δ145; this settles the inventory's "how attendance is verified is OPEN" as far as the time rule goes).
- **Since 20 Oct:** Δ145.

### BM-18 · Recorded talk player [D] — keep
- **Verb:** Grow. **Who:** the man.
- **From → to:** N26, BM-06, BM-17 → N26.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from BM-16.
- **Layout** [inventory]: Help route → play/pause, speed, 15-second skip → download progress, data used → transcript, captions, read-aloud.
- **Components:** C03, C21.
- **Functions:** play → plays; progress saved.
- **States:** offline (downloaded); download failed (retry); error.
- **Data & rules:** same player as N5 plus saved progress.

### BM-40 · Better Man: Pros [D] — NEW
- **Verb:** Grow (seeing a pro as part of growing). **Who:** the man.
- **From → to:** N114 (fifth part), BM-35 "Talk it through with a pro" → **the same pro directory and booking as Help**: A22, HP-20, A24; his pros and bookings (PF-07).
- **Layout** [Claude layout]: Help route → one plain line on why men see a pro (growth framing) → ★"Find a pro" (A22) → "Ask an expert a question" (HP-20) → "Book a session" (A24) → "My pros and bookings" (PF-07).
- **Components:** C03, C11, C15, C16.
- **Functions:** each → its screen; all three entry points (Help, Better Man, Tools) open the same directory and booking (Δ180).
- **States:** no pros listed yet (honest empty state); offline (directory cached; booking needs signal).
- **Data & rules:** purpose: seeing a pro reads as part of growing, not only as an emergency (29 Oct). Crisis help stays first and alone in Help.
- **Source:** canonical 29 Oct (Δ180).

### N12 · Events and conferences [P] — changed
- **Verb:** Show up. **Who:** the man; a visitor can view an event with no account [P].
- **From → to:** **L1 Courses** (Events now sit under Courses, Δ087) → BM-19 (check-in on the day), ST-25 (first time a "Near you" list needs his area), the conference ticket site, his maps app.
- **Layout** [inventory]: Help route → conferences first, then braais, watch-togethers, play-togethers, crew link-ups [P] → list by province → detail (where, when, host) → "I'm coming" (private) [P] → "Add to my calendar" (C46) → "Directions" (his own maps app) → tickets link → safety notes [P].
- **Components:** C03, C16, C15, C46.
- **Functions:** "I'm coming" → private mark; hosts see totals. Calendar → file. Directions → maps app. Tickets → external site.
- **States:** offline (cached); empty province; past events.
- **Data & rules:** no payments in the app. **The inventory's "Man Power discount" note is gone: Man Power is never spent** (Δ186). A brother who can't afford a ticket can ask the sponsor-funded brother's fund (BM-45).
- **Since 20 Oct:** Δ087, Δ147.

### BM-45 · Ask the brother's fund (private) [D] — NEW
- **Verb:** Back-up. **Who:** a man who needs a conference ticket or a course paid.
- **From → to:** N12, L1, BM-05 → sent → a private outcome notice.
- **Layout** [Claude layout]: Help route → what the fund is (sponsor-funded; staff allocate) → what it can pay for (a ticket or a course) → short note (optional) → ★"Ask privately".
- **Components:** C03, C15, C19.
- **Functions:** "Ask privately" → only staff see it (AD-17).
- **States:** sent; answered; offline (queued).
- **Data & rules:** **only staff see who asked**; nobody donates Man Power (Δ049, Δ186). Allocating the fund is human-only (Δ044).
- **Source:** canonical 24/29 Oct (Δ049, Δ186).

### BM-46 · Nominate a brother (private) [D] — NEW
- **Verb:** Back-up. **Who:** a man who wants the fund to help a brother.
- **From → to:** A15 (his profile), N89 → sent → done.
- **Layout** [Claude layout]: Help route → which brother → what for (ticket or course) → short reason (optional) → ★"Nominate privately".
- **Components:** C03, C15, C19.
- **Functions:** "Nominate privately" → to staff (AD-17).
- **Data & rules:** **only staff see who was nominated and by whom; nobody else ever knows** (Δ186).
- **Source:** canonical 29 Oct (Δ186).

### BM-19 · Event check-in (Man Power) [P] — changed
- **Verb:** Show up. **Who:** the man at a conference or link-up.
- **From → to:** N12 on the day → BM-25 (if Man Power is on).
- **Layout** [decided 25 Oct]: Help route → ★short code field (the host shows it) → "Check in".
- **Components:** C03, C15, C07.
- **Functions:** Check in → verified; queues offline (Δ094). Wrong code → "Check the code at the venue, or ask the host."
- **States:** wrong or expired code; offline (queued; counted if the code was valid that day); already checked in.
- **Data & rules:** no location collected [P]. Showing up counts after 15 minutes present (Δ145 applies to huddles, link-ups and webinars). Event codes: the inventory says admins issue them; Man Power codes are gone (29 Oct) but **event check-in codes are a different thing and stay** [Claude's reading].
- **Since 20 Oct:** Δ094.

### BM-20 · Man Power wallet — REMOVED
- No wallet screens: Man Power is never spent (Δ088, Δ186). His total lives in PF-03.

### BM-21 · How Man Power works — REMOVED
- Duplicate of PF-05 in Profile (Δ088).

### BM-22 · Rewards catalogue — REMOVED
- Nothing to buy with Man Power (Δ186).

### BM-23 · Redeem: your one-time code — REMOVED
- No Man Power codes (Δ186).

### BM-24 · Man Power terms [P] — changed
- **Verb:** Foundation. **Who:** the man.
- **From → to:** PF-05 → back.
- **Layout** [inventory, cut down]: Help route → what Man Power is (opt-in, free) → how it's earned (the four kinds, once a day each, at most 25 a day) → **its only use: his share of his Fireside's challenge score** → never expires; can't be bought, spent or transferred → who runs it ((Pty) Ltd; name and number blank until set) → wording version and date [P].
- **Components:** C03, C21.
- **Functions:** read-aloud.
- **Data & rules:** with no redemption, Man Power may fall outside CPA s35 — lawyer to confirm (29 Oct). Whether this page is still needed depends on that answer. Wording UNSIGNED.
- **Since 20 Oct:** Δ122, Δ186.

### BM-25 · Man Power earned notice [P] — changed
- **Verb:** Grow. **Who:** the man, only if he switched Man Power on.
- **From → to:** BM-04, BM-10, BM-19, Majita actions (huddle, shoutout received, helpful reply, "Can we talk?" answered) → PF-03.
- **Layout** [inventory]: small toast (C19): "+<points> Man Power for <action>." → "See my Man Power" (PF-03). (Help route: the host screen's C03, unchanged.)
- **Components:** C19.
- **Functions:** link → PF-03.
- **States:** daily maximum reached ("That's today's Man Power. More tomorrow.") — replaces the weekly cap (Δ123).
- **Data & rules:** never shown after a help action; no sounds by default [P]; only real actions (Δ003). Points: 10 for a confirmed real-life action, 5 each for showing up, backing a brother and learning; each once a day (Δ123). Help route: the toast never covers it.
- **Since 20 Oct:** Δ003, Δ122, Δ123.

### N101 · Milestone card + share [D] — changed
- **Verb:** Grow. **Who:** a man who did something worth marking. Also listed in §1 (his first milestone).
- **From → to:** BM-04, BM-10, N95 finish, first huddle, first crew or other milestone → PF-06 (milestones live in Profile, Δ087), share.
- **Layout** [inventory]: Help route (focus) → small celebration (C41, reduced motion respected) → the milestone (first crew, first Plan step, finished a challenge, first Fireside, first "pass it down", 10/30/100 days showing up, one year, helped a brother) → ★"Share" (crew, wins wall, or a share card outside the app) → Close.
- **Components:** C03, C41, C40, C15.
- **Functions:** Share → his choice of place (share sheet outside the app, Δ147). Close.
- **States:** offline (share queues).
- **Data & rules:** shared only if he taps Share; the outside card has no handle by default and no tracking (H13); asks only after growth wins, never after help (Δ005); only real things (Δ003). **Milestones award no Man Power of their own** — the action behind them earns under the four 25 Oct kinds (accepted §9 A1-27; Δ123). Never "you lost your streak".
- **Since 20 Oct:** Δ003, Δ005, Δ147.

### BM-29 · My milestones — MERGED into PF-06
- Milestones live in Profile (Δ087).


## §4 · Help: the human safety net

_55 entries._

### A8 · Help tab (home of Help) [B] — changed
- **Verb:** Step up. **Who:** every man, signed in or not; anyone holding his phone.
- **From → to:** main menu Help; the help-first link on every screen; "Heavy day? Help is one tap away" on the map; the PIN screen; home-screen shortcut "Help" (Δ147) → A7, N22, N23, N15, N17, N24, HP-20, A22, A24, N29, /directory, N121, HP-01.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from BM-12, HP-12, HP-14, HP-15, HP-17, HP-25, MS-11, MS-19; out to HP-23, HP-24.
- **Layout** [decided 29 Oct: "Right now" first and alone (Δ180)]: Help route / quick exit → title "Help", "Free. 24 hours." [B; the 24-hour claim stays OPEN until each line is dialled] → **Right now** (alone at the top): the lines by label from the verified list, each with what it is, a one-tap call (opens the dialler; no confirm sheet, Δ097), the big number and "Copy number", and its check note ("Not yet checked by phone", or for police and ambulance the official source and date, Δ195) · ★"Talk to a human now" (A7) · cached "Listen" audio (Δ096) → language chips (five) → **Below**: "Ask an expert" (HP-20) · "Book a session" (A24 via A22) · "My bookings" (N29) [P] → **Your people and your plan**: "Call my net" (N17) · "My Net" (N15) · "My safety plan" (N24) → "Someone else is in danger" (N22) · "Text instead of calling" (N23) → "Free services near you" (/directory) · community partners (N121, moved here, Δ087) · drinking and drugs card (Δ191) → footer "MCSA is not an emergency or medical service." [P].
- **Components:** C01, C02, C03, C06, C21, C23, C26, C29, C30.
- **Functions:** a line → dials at once. "Talk to a human now" → A7, where the request is raised at once (Δ098 is scoped to A7, so the in-the-moment ask for men without crisis-features consent still applies). Others → their screens. (The inventory's separate "I'm not safe right now" option now lives on A7 only; Δ180 lists just the numbers and "Talk to a human now" in "Right now".)
- **States:** offline (opens from the phone; numbers, Net and plan work; Ask and booking "Needs signal", numbers still on top); cold open with no signal (falls back to /help today; fix planned); every mode unchanged; demo (real numbers, check notes shown); list failed (built-in card copy, never empty).
- **Data & rules:** **nothing about Help reaches the server**; the phone only notes, for itself, that Help was opened that week (Δ023). Help zero-decision (Δ013). Ships in all five languages after native review (Δ118). Nothing sold on or near this screen (Δ003). Numbers by label only — never typed by hand. **LOCKED:** reachable in 3 taps or fewer from every screen, first in focus order; never paywalled, never PIN-gated, never consent-gated; no AI, ML or classifier; voice never needed. All crisis copy is clinician-UNSIGNED.
- **Since 20 Oct:** Δ003, Δ013, Δ023, Δ087, Δ096, Δ097, Δ118, Δ147, Δ180, Δ191, Δ195.

### /help · Offline crisis card [B] — changed
- **Verb:** Step up. **Who:** anyone: no account, no data, no signal, JavaScript off, or a locked app.
- **From → to:** A0 "I need help now"; the service worker on a cold open with no signal; a JS-off phone; any C03 link → the phone's dialler; "Back to MCSA" [P].
- **Also linked (derived from the other entries' routes; not hand-checked):** in from ON-06, ON-07, ON-25, ON-26, ON-32, X-01, X-34.
- **Layout** [B + decided]: (this page is where the Help route lands; the numbers come first, C29 rule) "Talk to someone now" → one row per line from the verified list: name, what it is, one-tap call (plain `tel:`) → police and ambulance rows from the same list, with "checked against <official source> on <date>" (Δ195) → check note per helpline ("Not yet checked by phone" until a person dials it) → cached "Listen" audio link (a plain audio link that works without JavaScript, the reason it was added) that says "These numbers haven't been checked yet" until the five helplines are dialled and the police and ambulance source checks are recorded (Δ096, Δ195) → "Back to MCSA" [P].
- **Components:** C29.
- **Functions:** a row → the phone's dialler. Listen → plays the cached audio through the phone's own player (no script needed).
- **States:** offline, JS off, no account (all work); after account deletion (kept unless the full wipe removes it); storage cleared (re-cached next online open).
- **Data & rules:** none collected; **under 50 KB, zero `<script>`**; rows generated from the verified list, never hand-edited; a number change fails generation. **Excluded from the first spacing pass; gets its own reviewed unit** (Δ167). Five languages after native review (Δ118). Nothing about Help reaches the server (Δ023). GBV row only if approved and on the list; no youth line yet. Help route: this page **is** the help route. The check notes are [P] wording. All copy here is clinician-UNSIGNED.
- **Since 20 Oct:** Δ023, Δ096, Δ097, Δ118, Δ167, Δ195.

### HP-01 · All numbers (the verified numbers list) [P] — changed
- **Verb:** Step up. **Who:** a man who wants every line or a kind (text, WhatsApp, someone in danger).
- **From → to:** A8, N22, N23, N24, HP-03, HP-13, HP-14 → the dialler; N23.
- **Layout** [inventory]: Help route → groups "Talk", "Text or WhatsApp", "Someone is in danger" → per line: name, what it is, language if known, check note (helplines: "Not yet checked by phone" / "Checked by phone on <date>"; police and ambulance: official source and date, Δ195) → one-tap Call (no confirm sheet, Δ097) and "Send a text" where listed → "Listen" (Δ096) → language chips, read-aloud.
- **Components:** C29, C03, C21, C23.
- **Functions:** Call → dialler at once. Text → N23.
- **States:** offline (from the phone); list missing (→ /help); demo (real list, labelled unchecked).
- **Data & rules:** read from the verified list only; undialled lines labelled, not hidden (the directory now does the same, Δ101). Hours and cost show only once verified.
- **Since 20 Oct:** Δ096, Δ097, Δ101, Δ195.

### HP-02 · Tap-to-call confirmation — REMOVED
- The "Call <line>?" sheet is dropped: one tap opens the dialler, as on /help; the big number and "Copy number" stay on the line itself. Crisis path, built alone (Δ097).

### A7 · Crisis routing: "What do you need right now?" [B] — changed
- **Verb:** Step up. **Who:** a man who needs a person now.
- **From → to:** A8 "Talk to a human now"; HP-13; HP-14 → N20 (merged ask), N21, N22, N23, back.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MS-11, X-01.
- **Layout** [mock-up B + decided]: Help route → "What do you need right now?" → **numbers on top (C29), always** → options: "Talk to a human now" · "Text instead of calling" · "I'm not safe right now" · "Someone else is in danger" · "Go back" → police and ambulance rows with the line "MCSA can't send help unless you tell us where you are" → request status line (N21).
- **Components:** C03, C29, C30, C15.
- **Functions:** **"Talk to a human now" → raises the counsellor request at once (the merged ask); the numbers stay on top; a person answers** (Δ098). "I'm not safe right now" → the same request (as built). **Without crisis-features consent: asks in the moment, "Send this to an on-call counsellor?" Yes / No; the numbers always show** (Δ024; clinician and lawyer to confirm). On a phone with an account → N20 (the in-the-moment ask and "Is this you?" are one screen, Δ056). Text → N23. Someone else → N22.
- **States:** offline (request kept on the phone, HP-04); hallway test or demo (labelled demo request, real numbers); five languages after native review (Δ118).
- **Data & rules:** request to the clinical store with a pseudonymous reference; no post content. Urgency from clinician-owned rules (UNSIGNED); reachability never lowers it; he never sees a tier or the word "flagged". **No AI, ML or classifier.** On-call experts are alerted push first, then SMS to the expert (never his number), then escalation to the clinical lead and the operator if still unclaimed; no automated voice call (31 Oct ruling, Δ198; each sender a §12.3 approval). Crisis requests are claimed by on-call professionals in /expert; the 31 Oct change to who staffs the distress queue (Δ196) concerns /review (flagged posts), not these requests [Claude's reading of the built routes; the inventory calls this queue the distress queue]. All copy here is clinician-UNSIGNED. **Built first, test-first and alone** (crisis-path build order, Δ182).
- **Since 20 Oct:** Δ024, Δ056, Δ098, Δ118, Δ182, Δ198.

### N20 · "Is this you?" (merged with the counsellor ask) [D] — changed
- **Verb:** Step up. **Who:** whoever raised a request on a phone (with or without crisis-features consent).
- **From → to:** A7 → N21.
- **Layout** [decided 25 Oct: one screen (Δ056); clinician and lawyer to confirm]: Help route (C03, first in focus order; on this crisis screen the numbers come first visually, C29 rule) → **numbers first** (C29) → "Send this to an on-call counsellor?" Yes / No (shown when crisis-features consent is off, Δ024) → "Is this you, <handle>?" Yes / No (when an account is signed in).
- **Components:** C29, C15, C03.
- **Functions:** counsellor Yes → request sent; No → numbers only. "Is this you?" Yes → sent under his account, the care thread can open; No → sent without an account link.
- **States:** offline (answers stored with the queued request); no answer (numbers stay; request waits) [P].
- **Data & rules:** asked only after the numbers show; never delays them. "No" sends no account link.
- **Since 20 Oct:** Δ024, Δ056, Δ098.

### N21 · Request status [D] — changed
- **Verb:** Step up. **Who:** a man who raised a request.
- **From → to:** A7, N20 → HP-05, HP-03, HP-04, HP-07, HP-08.
- **Layout** [inventory]: Help route (C03, first in focus order; on this crisis screen the numbers come first visually, C29 rule) → **numbers at the top, always** → one status line at a time: "Letting a counsellor know. The numbers above work right now." / "A counsellor has been told." / "A counsellor is here" → open the care thread / "No counsellor is free — use a number above." / "Saved on this phone — sends when you have signal." → "Add a number for a call-back" (HP-07).
- **Components:** C29, C07, C15, C03.
- **Functions:** "Open the care thread" → HP-05. Call-back → HP-07.
- **States:** loading; offline; send error (kept and retried; never "sent"); demo ticket labelled.
- **Data & rules:** reads the request's real state; never claims more than the server confirms; copy clinician-UNSIGNED. Only on-call professionals claim these requests, so "A counsellor is here" stays true after the 31 Oct distress-queue change (Δ196 concerns /review) [Claude's reading]. Raised at once by "Talk to a human now" (Δ098). Duplicate-proof, queue order and run-once fixes come first in the build (Δ182).
- **Since 20 Oct:** Δ098, Δ182, Δ196 (no change here; see rules).

### HP-03 · No counsellor free [D] — changed
- **Verb:** Step up. **Who:** a man whose request timed out on both rosters.
- **From → to:** N21 → the numbers, N17, N24; later HP-10.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to HP-01.
- **Layout** [inventory, numbers moved first]: Help route → the numbers, large (C29) → "No counsellor is free — use a number above." [D, UNSIGNED] → "Your request stays open. The first counsellor on duty will check in." [P wording of a D rule] → "Call my net" → "My safety plan".
- **Components:** C29, C03, C15.
- **Functions:** a number → dials. Net → N17. Plan → N24. Close the request → HP-12.
- **States:** offline (same screen from the phone).
- **Data & rules:** never pretends a person is coming soon; crisis help never limited by session pools. Pro caseload caps send cases to others or the backup, and this honest path stays (26 Oct). A "No" to the in-the-moment ask (Δ024) sends nothing, so that man stays on A7's numbers and never reaches this screen [Claude's reading].
- **Since 20 Oct:** Δ024.

### HP-04 · Saved on this phone (offline request) [D] — changed
- **Verb:** Step up. **Who:** a man with no signal who raised a request.
- **From → to:** A7, N21 → N23 (pre-filled SMS); N21 once sent.
- **Layout** [inventory]: Help route → "Saved on this phone — sends when you have signal." → the numbers (calls work without data) → "Send a text to a line instead" (a pre-filled SMS he sends himself).
- **Components:** C29, C07, C03, C15.
- **Functions:** text → N23 pre-filled.
- **States:** retrying; sent; app closed before sending (kept; sent on next open).
- **Data & rules:** encrypted on the phone, wiped at log-out; lands exactly once (one-time ID); never shown as sent until the server confirms. **The offline crisis ticket (F-009) is built first, test-first and alone** (Δ182). All copy here is clinician-UNSIGNED.
- **Since 20 Oct:** Δ182.

### HP-05 · Care thread [D] — changed
- **Verb:** Step up. **Who:** the man and one claiming counsellor or staff member.
- **From → to:** N21 (his own request: opens at once); HP-06 Yes; A19 → HP-07, HP-08, HP-12.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from HP-09, HP-10.
- **Layout** [inventory]: Help route (C03, first in focus order; on this crisis screen the numbers come first visually, C29 rule) → **numbers pinned at the top** → "MCSA care" header with the counsellor's role → messages → composer with voice input → "Add a call-back number" → "Close this conversation".
- **Components:** C29, C03, C22, C15.
- **Functions:** send → message (queued offline). Call-back → HP-07. Close → HP-12.
- **States:** waiting for a counsellor; counsellor here; offline; no one free (HP-03); silent (HP-11); closed (read-only).
- **Data & rules:** private between him and the care team; clinical notes in the encrypted clinical store; **no AI reads or drafts anything here**; no stickers [P]. Staff never open a thread cold (they use HP-06 first, unless he asked). Working assumption (UNSIGNED): each of his messages renews the care-thread lease (25 Oct, routed to the clinician). All copy here is clinician-UNSIGNED.
- **Since 20 Oct:** Δ121.

### HP-06 · Ask-first notice: "Someone from MCSA would like to check in" [D] — changed
- **Verb:** Step up. **Who:** a man someone is worried about (a worried flag or a brother's rally request), or whose ticket was claimed without his own request.
- **From → to:** a neutral notification → HP-05 (Yes) or the help card (Not now).
- **Layout** [decided: one yes/no notice (Δ206)]: Help route (C03, first in focus order; on this crisis screen the numbers come first visually, C29 rule) → "Someone from MCSA would like to check in. Open to it?" → ★"Yes" → "Not now" → the numbers below (C29).
- **Components:** C15, C29, C03, C38.
- **Functions:** Yes → a private care thread with that staff member or counsellor. Not now → nothing more; the help card shows.
- **States:** offline (answer queued); unanswered (the pro follows up in the care thread, working assumption UNSIGNED, 25 Oct; no nagging).
- **Data & rules:** never told who raised concern; neutral lock-screen text. The five-choice menu is gone (accepted §9 A1-13, Δ206). All copy here is clinician-UNSIGNED.
- **Since 20 Oct:** Δ121, Δ206.

### HP-07 · Call-back number for this request [D] — changed
- **Verb:** Step up. **Who:** a man who wants a voice call-back.
- **From → to:** N21, HP-05 → back to the thread.
- **Layout** [inventory + Δ099]: Help route → "Want a call back? Add a number for this request only." → **"Use my saved number" (one tap, shared only for this request and only on his tap)** (Δ099) → number field → ★"Save" → "Remove" → what happens to the number.
- **Components:** C03, C15.
- **Functions:** use saved / type a number → only the claiming professional can call it, for this request.
- **States:** offline (saved, sent later); invalid number (plain error, text kept).
- **Data & rules:** encrypted for this one request; deleted when it closes (timing OPEN); never reused. All copy here is clinician-UNSIGNED.
- **Since 20 Oct:** Δ099.

### HP-08 · One-time location share request [D] — changed
- **Verb:** Step up. **Who:** a man in danger, asked by the counsellor in the care thread.
- **From → to:** HP-05 → HP-09.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N21.
- **Layout** [inventory]: Help route → "Can you share where you are so we can send help?" → what is shared (his location once) [P detail] → who sees it (the counsellor, to contact emergency services only) → when it goes (deleted after use; the use is logged) → ★"Share once" → "Not now" → police and ambulance rows with "MCSA can't send help unless you tell us where you are."
- **Components:** C03, C20, C15, C29.
- **Functions:** "Share once" → phone permission → one reading sent; nothing tracked after. "Not now" → back to the thread.
- **States:** permission denied (he can type a place instead) [P]; no GPS fix; offline (told it can't be sent; numbers shown).
- **Data & rules:** one reading, used only to contact emergency services, then deleted; logged in the audit chain; never automatic or continuous; expiry OPEN. If the shared location is unclear, the counsellor asks again in the thread (working assumption, UNSIGNED, 25 Oct). All copy here is clinician-UNSIGNED.
- **Since 20 Oct:** Δ121.

### HP-09 · Location shared / not shared [P] — keep
- **Verb:** Step up. **Who:** the man after HP-08.
- **From → to:** HP-08 → HP-05.
- **Layout** [inventory]: Help route (C03, first in focus order; on this crisis screen the numbers come first visually, C29 rule) → shared: "Sent once to your counsellor. It will be deleted after use." / not shared: "Nothing was sent. The numbers below work right now." → the numbers (C29) → back to the thread.
- **Components:** C29, C15, C03.
- **Functions:** back → HP-05.
- **States:** sending; failed (retry, numbers shown).
- **Data & rules:** never says help is on its way unless the counsellor confirms it in the thread. All copy here is clinician-UNSIGNED.

### HP-10 · Next-morning follow-up [D] — keep
- **Verb:** Step up. **Who:** a man whose request stayed open overnight.
- **From → to:** a neutral notification → HP-05.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from HP-03.
- **Layout** [inventory]: Help route (C03, first in focus order; on this crisis screen the numbers come first visually, C29 rule) → numbers pinned at the top (C29) → the care thread with the first on-duty counsellor's message (e.g. "Checking in from last night, how are you now?") → reply box → "Close this conversation".
- **Components:** C29, C03, C15, C38.
- **Functions:** reply → message. Close → HP-12.
- **States:** offline (message waits on the server); already closed (no follow-up).
- **Data & rules:** the counsellor writes first only because he asked first. All copy here is clinician-UNSIGNED.

### HP-11 · Gentle follow-up, then "door open" [D] — keep
- **Verb:** Step up. **Who:** a man who went silent after a reply.
- **From → to:** HP-05.
- **Layout** [inventory]: Help route (C03, first in focus order; on this crisis screen the numbers come first visually, C29 rule) → one gentle message after a set time, with the numbers again → a call-back only if he gave a number → standing line "We're here when you're ready".
- **Components:** C29, C03.
- **Functions:** reply → resumes the thread.
- **States:** timings OPEN (clinical lead).
- **Data & rules:** no repeated nudging; no guilt wording (H7). All copy here is clinician-UNSIGNED.

### HP-12 · Close this conversation [P; closing D] — keep
- **Verb:** Step up. **Who:** the man in a care thread.
- **From → to:** HP-05 → A8.
- **Layout** [inventory]: Help route → "Close this conversation?" → what stays (the numbers, his safety plan, his Net) → ★"Close" → "Keep it open".
- **Components:** C03, C15.
- **Functions:** Close → the professional records an outcome on their side.
- **States:** offline (queued).
- **Data & rules:** the ticket's deletion hold capped at 30 days (placeholder, UNSIGNED); no "Did that help?" here, never in a crisis. All copy here is clinician-UNSIGNED.

### N22 · Someone else is in danger [B as option; flow P] — changed
- **Verb:** Step up. **Who:** a man worried about someone in front of him, or anyone on /help.
- **From → to:** A7, A8 → the dialler.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MS-17; out to HP-01.
- **Layout** [inventory]: Help route → police and ambulance rows from the list (C29; official source and date shown, Δ195 on the list) → "What to say" (where, what happened, who is hurt) → "Can't stay on the line?" guidance → a GBV row only if approved and listed → "Worried about a brother on MCSA? Use 'I'm worried about him' on his post or profile" [P].
- **Components:** C29, C03, C21.
- **Functions:** a row → dials at once (no confirm sheet). The worried-flag pointer → MJ-14 from his post or profile.
- **States:** offline and no account (both work).
- **Data & rules:** none collected; guidance clinician-UNSIGNED.
- **Since 20 Oct:** Δ097 (one-tap dial), Δ195 (source checks for police and ambulance).

### N23 · Text instead of calling [B as option] — keep
- **Verb:** Step up. **Who:** a man who can't or won't speak.
- **From → to:** A7, A8, HP-04 → the phone's SMS app or WhatsApp.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from HP-01; out to HP-01.
- **Layout** [inventory]: Help route → SMS and WhatsApp lines from the list → a pre-filled SMS he sends himself → note that the message leaves through his phone.
- **Components:** C29, C03.
- **Functions:** a line → his phone's message app opens with the text filled.
- **States:** no SMS on the device; offline (SMS works without data).
- **Data & rules:** MCSA sends nothing; WhatsApp never linked to his app identity.

### HP-13 · Heavy check-in help card [D card; B escalation] — changed
- **Verb:** Step up. **Who:** a man who tapped the heaviest face.
- **From → to:** A9 → numbers, N17, N24, A7, BM-36 "Breathe with me".
- **Also linked (derived from the other entries' routes; not hand-checked):** out to HP-01.
- **Layout** [inventory + Δ053/Δ075]: Help route → **numbers (C29)** → "Call my net" → **"Breathe with me (2 min)" below the numbers and his Net** (Δ053) → heavy-tap alert line (clinician-UNSIGNED, Δ075) → "My safety plan" → "Talk to someone now" → "Not now".
- **Components:** C31, C29, C03, C15.
- **Functions:** a number → dials. Net → N17. Breathe → BM-36, then Help options instead of a booking (Δ054). Plan → N24. Talk → A7.
- **States:** offline (the check-in waits on the phone; a late one still escalates); demo.
- **Data & rules:** a fixed written rule, not AI; no mood value reaches analytics; what he is told about the escalation is OPEN; build check needed (today the app doesn't open a help screen after a heavy tap). No Man Power for check-ins. **HP-13 and MJ-03 describe the same card in Inventory v2; treating them as one screen is Claude's proposal, not decided.**
- **Since 20 Oct:** Δ053, Δ054, Δ075.

### HP-14 · GBV help-first card [D] — keep
- **Verb:** Step up. **Who:** a man who writes about anger, harm at home, or someone close being hurt.
- **From → to:** A5 after the rule-based pre-sort → A7, A8, MJ-05, HP-15.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to HP-01.
- **Layout** [inventory]: Help route → a plain help card in one of three variants (he is being harmed; someone close is being harmed; he is worried about harming someone) → numbers (C29) → "Talk to someone now" → "The Better Man Journey Fireside" → "Not now".
- **Components:** C29, C03, C15.
- **Functions:** Talk → A7. Better Man Journey → MJ-05. Not now → posts; the post is held for a person (HP-15).
- **States:** offline (post and card wait on the phone); dismissed.
- **Data & rules:** help first, never perpetrator-framed; plain words; never "flagged" or a tier; never blocks help; never auto-reports outside MCSA; risk to others to the on-call professional; mandatory reporting OPEN (lawyer); all copy UNSIGNED (clinician, GBV sector, lawyer).

### HP-15 · "Your post is waiting for a person" [D] — changed
- **Verb:** Step up. **Who:** the author of a post held after HP-14.
- **From → to:** HP-14 → A8, his post.
- **Layout** [Δ181 draft proposal, CLINICIAN-UNSIGNED; proposed to replace the inventory wording]: Help route → **"Your post is waiting for a quick check by a person before others see it. You can still see it. If you'd like to talk to someone now, tap here."** (CLINICIAN-UNSIGNED; no time promised, H17) → help routes → "Ask for a second look" once a decision is made (MS-20).
- **Components:** C03, C15, C11.
- **Functions:** "tap here" → A8. Second look → MS-20.
- **States:** waiting; shown; not shown (reason given).
- **Data & rules:** visible to him and reviewing staff only. "Block the harmful. Never block the hurting." Held posts jump to the front of the moderator queue (25 Oct). Same notice as MJ-09's anger/harm variant.
- **Since 20 Oct:** Δ181.

### N15 · His Net: manage [D] — changed
- **Verb:** Back-up. **Who:** the man; the people he chose.
- **From → to:** A8 "My Net", A14, S1 → HP-16, HP-18, N17.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N16, N24.
- **Layout** [inventory]: Help route → what the Net is and is not (not a crisis service) → members (up to 5, plus his grootman if both agree; §12.6) → pending invites → ★"Invite someone" → "What they'll get" preview → Remove (silent) / "Nets I'm in" with Leave.
- **Components:** C03, C16, C15, C17.
- **Functions:** Invite → HP-16. Remove / Leave → HP-18. A member → message directly (no "Can we talk?" step, Δ100).
- **States:** empty; offline (queued); full (5).
- **Data & rules:** handles only; mutual consent; leave any time, silently; **each member agreed to direct messages once, when the Net formed** (Δ100).
- **Since 20 Oct:** Δ100.

### HP-16 · Invite to my Net [D] — changed
- **Verb:** Back-up. **Who:** the man.
- **From → to:** N15, A15 "Invite to my Net" → N15.
- **Layout** [inventory]: Help route → handle search (blocked men never appear) → "What being in your Net means for him" → line that Net members can message each other directly once they agree (Δ100) → ★"Send invite".
- **Components:** C03, C15, C16.
- **Functions:** Send → pending invite.
- **States:** offline (queued); not found; already invited.
- **Data & rules:** the invitee sees only his handle and the invite; rate limit OPEN. Invites unlock only shared things (Δ006) [the Net is shared between the two].
- **Since 20 Oct:** Δ006, Δ100.

### N16 · Net invite received [D] — changed
- **Verb:** Back-up. **Who:** a man invited into another man's Net.
- **From → to:** a notification or A19 → N15.
- **Layout** [inventory + Δ100]: Help route → who invites → what it means (alerts, how to respond, the load) → a line that Net members message each other directly once they agree [Claude copy; rule from Δ100] → ★"Accept" → "Decline" (silent) → alert limits.
- **Components:** C03, C15.
- **Functions:** Accept → joins; DM consent recorded once. Decline → no message sent.
- **States:** offline; invite withdrawn.
- **Data & rules:** the inviter learns only accepted or not yet; alert cap per member per week OPEN.
- **Since 20 Oct:** Δ100.

### N17 · Call my net [D] — keep
- **Verb:** Back-up. **Who:** the man, and only him.
- **From → to:** A8, HP-03, HP-13, MJ-03, A14 → HP-17.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from BM-12, N15.
- **Layout** [inventory]: Help route (C03, first in focus order; on this crisis screen the numbers come first visually, C29 rule) → **numbers always visible** (C29) → one big button ★"Call my net" → optional line (voice input) → preview of exactly what they'll see.
- **Components:** C29, C15, C22, C03.
- **Functions:** Call my net → each member gets the alert with the "How to respond" card.
- **States:** empty Net ("Invite someone first", numbers still shown); offline (queued).
- **Data & rules:** no mood, post or crisis detail sent; only his own button triggers it; no prompts after a check-in or "I'm not safe"; never replaces the crisis path.

### HP-17 · Net call: sent / not sent yet [D] — changed
- **Verb:** Back-up. **Who:** the man after N17.
- **From → to:** N17 → A8; the next day, a quiet "Did that help?" (C24).
- **Layout** [inventory]: Help route (C03, first in focus order; on this crisis screen the numbers come first visually, C29 rule) → "Sent to your Net" / "Saved on this phone — not sent yet" → the numbers → "Talk to someone now".
- **Components:** C29, C07, C03, C24.
- **Functions:** Talk → A7. Next day: **a quiet, skippable "Did that help?" (Yes / A bit / Not really)** (Δ037, Δ119).
- **States:** sending; sent; queued; failed (kept and retried).
- **Data & rules:** no read receipts on Net alerts. All copy here is clinician-UNSIGNED.
- **Since 20 Oct:** Δ037, Δ119.

### N18 · Incoming Net call (member side) [D] — changed
- **Verb:** Back-up. **Who:** a Net member.
- **From → to:** a neutral notification → A20 (Net members message directly, Δ100 on N15), own support.
- **Layout** [inventory]: Help route → "<handle> asked for support" and his line → "How to respond" card (listen, don't judge, the numbers, "if he's in danger, call…" from the list) → ★"Message him" → "I can't right now" (private, no penalty) → pointer to his own support.
- **Components:** C03, C11, C15, C29.
- **Functions:** Message him → A20. "I can't right now" → steps back quietly.
- **States:** offline (cached); the asker left the Net (card removed).
- **Data & rules:** no history of earlier calls; quiet hours apply to Net alerts (H6).
- **Since 20 Oct:** Δ100 (Net members message directly; canonical 25 Oct Q35 names N18).

### HP-18 · Remove from Net / leave a Net [D] — keep
- **Verb:** Back-up. **Who:** either side.
- **From → to:** N15 → N15.
- **Layout** [inventory]: Help route → "Remove <handle>?" or "Leave <handle>'s Net?" → "Nobody is told." → ★"Remove" / "Leave" → "Cancel".
- **Components:** C03, C20, C15.
- **Functions:** confirm → the link ends silently.
- **States:** offline (queued).
- **Data & rules:** removed from the server; leaving as easy as joining.

### N24 · My safety plan (view) [D, our own design] — keep
- **Verb:** Step up. **Who:** the man.
- **From → to:** A8, HP-03, HP-13, MJ-03, A14, S1 → HP-19, N15, HP-01.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from BM-12.
- **Layout** [inventory]: Help route → six steps: my warning signs · things I can do on my own · people and places that take my mind off it · people I can ask (→ N15) · professionals and lines (→ HP-01) · making my space safer → read-aloud → "Edit".
- **Components:** C03, C11, C21, C15.
- **Functions:** a step → HP-19. People → N15. Lines → HP-01.
- **States:** empty ("Make your plan, one small step at a time"); offline (works); blank step ("Not filled in yet").
- **Data & rules:** encrypted on his phone; backup off by default; **our own wording, not Stanley-Brown**; clinician review UNSIGNED.

### HP-19 · Safety plan: create or edit a step [D] — keep
- **Verb:** Step up. **Who:** the man.
- **From → to:** N24 → N24.
- **Layout** [inventory]: Help route → step title and short prompt → text field with voice input → ★"Save" → "Next step" → "Back".
- **Components:** C03, C15, C22.
- **Functions:** Save → on the phone.
- **States:** draft kept; offline (works).
- **Data & rules:** on the phone only; nothing typed is lost (H3); prompts clinician-UNSIGNED.

### HP-20 · Ask an expert: write a question [D] — changed
- **Verb:** Step up / Grow. **Who:** a signed-in man (inventory).
- **From → to:** A8, A23, BM-40 → HP-21.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from HP-25, PF-07.
- **Layout** [inventory + decided]: Help route → numbers with "If you need someone now, use these." (C29) → **the pro he picks** from the directory (Δ220), **pre-picked as the pro he last saw** (Δ059) → optional "I'd prefer a man" filter with an honest wait and one-tap "First pro available" (Δ189, Δ217) → "Ask one short question. A verified professional answers within their hours." → question box with voice input → what happens to the question (kept as a record) → ★"Send".
- **Components:** C29, C03, C15, C22, C14.
- **Functions:** Send → to that professional. Filter → narrows the pro list.
- **States:** offline (queued); **cap reached: up to 3 open questions at once, each to a different pro type (GP, psychologist, psychiatrist, social worker)** (Δ202) — he can ask again once one is answered; draft kept.
- **Data & rules:** no open DMs to pros; no AI reads or sorts it; whether the rule-based pre-sort reads it is OPEN; record-keeping rules OPEN (lawyer); free to him. The male-pro filter is never on "Talk to a human now".
- **Since 20 Oct:** Δ059, Δ189, Δ202, Δ217, Δ220.

### HP-21 · Question sent [D] — keep
- **Verb:** Step up. **Who:** the man.
- **From → to:** HP-20 → HP-23.
- **Layout** [inventory]: Help route (C03, first in focus order; on this crisis screen the numbers come first visually, C29 rule) → "Sent. You'll get a notice when it's answered." → expected wait in the expert's hours → the numbers (C29).
- **Components:** C29, C03.
- **Functions:** none; a neutral notification arrives on answer.
- **States:** queued offline; sent; not answered in time (honest line + "Book a session") [P].
- **Data & rules:** never says "answered" before it is.

### HP-22 · The expert's answer [D] — changed
- **Verb:** Step up / Grow. **Who:** the man.
- **From → to:** notification, HP-23, A19 (Messages links here; the answer lives in Help, Δ036) → A23, A24, HP-29.
- **Layout** [inventory]: Help route → his question → the answer → the professional's name and role (with the council-named "verified" badge, Δ027) → ★"Book a session with them" → "How was it?" (HP-29, rating staff-only) [P] → the numbers.
- **Components:** C03, C11, C15, C29.
- **Functions:** Book → A24 pre-filled. "How was it?" → HP-29.
- **States:** offline (cached if opened before); answer withdrawn by staff (notice).
- **Data & rules:** kept as a record; no stickers; he can't reply in an open thread. MS-22 is merged here (Δ036).
- **Since 20 Oct:** Δ036.

### HP-23 · My questions [P] — changed
- **Verb:** Step up. **Who:** the man.
- **From → to:** A8, A14, A19 (the inbox links here, Δ036) → HP-22.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from HP-21, PF-07.
- **Layout** [inventory]: Help route → questions with status (waiting / answered) → a line "Up to 3 open at once, each to a different type of pro" (Δ202).
- **Components:** C03, C16, C17.
- **Functions:** a question → HP-22.
- **States:** empty; offline (cached).
- **Data & rules:** his only. Lives in Help (Δ036).
- **Since 20 Oct:** Δ036, Δ202.

### A22 · Find an expert (directory) [B] — changed
- **Verb:** Step up / Grow. **Who:** a man looking for a professional.
- **From → to:** A8, BM-40, BM-35 "Talk it through with a pro", A14 → A23. **Help, Better Man and Tools all open this one directory** (Δ180).
- **Layout** [mock-up B + decided]: Help route → "Verified by hand. Free to you, sponsor-funded." (copy fix: today says "funded by MCSA"; "Free to you" is the accepted copy, Δ215) → filters: language, province, mode, in-person [P], **"I'd prefer a man" (optional)** with an honest wait and one-tap "First pro available" (Δ189, Δ217) → expert cards: **real name, profession, a "verified" badge naming the right council (HPCSA or SACSSP)**, languages, next slot (Δ027).
- **Components:** C03, C14, C16, C17.
- **Functions:** filter → narrows (rules-based: language, province, availability). Card → A23.
- **States:** empty ("No one matches. Try fewer filters." + /directory); offline (cached list, "Needs signal"); demo (labelled demo experts).
- **Data & rules:** filters not stored [P]; copy "Men can rate professionals. Ratings are seen by MCSA staff only."; community partners never here and never on the crisis path.
- **Since 20 Oct:** Δ027, Δ180, Δ189, Δ215, Δ217.

### A23 · Expert profile [B] — changed
- **Verb:** Step up / Grow. **Who:** the man.
- **From → to:** A22, HP-22 → HP-24, A24, HP-20, N110.
- **Layout** [mock-up B + Δ027]: Help route → **real name, profession, "verified" badge naming the council; registration number in the profile detail** (Δ027) → bio, facts, "How he works" → languages, session types, in-person area [P] → ★"Book a session" → "Ask a question" (replaces "Message") → "Refer a brother" (N110) → "What you say to an expert stays between you…" [B, cut off in the mock-up]; Master Plan A2-28 proposes naming the safety exception ("…unless they believe someone is in serious danger"); the lawyer words it; COPY-UNREVIEWED; duty-to-warn is still OPEN.
- **Components:** C03, C11, C15.
- **Functions:** Book → HP-24 then A24. Ask → HP-20. Refer → N110.
- **States:** offline (needs signal to book); profile paused (registration lapsed).
- **Data & rules:** no ratings shown to men; no DMs; no shoutouts for pros. The "name stays off profile" copy conflict is settled by Δ027 (real name shown).
- **Since 20 Oct:** Δ027.

### HP-24 · Your free sessions and sponsor code [D] — changed
- **Verb:** Step up. **Who:** the man before booking.
- **From → to:** A23, A8 → A24, HP-25.
- **Layout** [inventory]: Help route → "Sessions are free to you." → sessions left this year → "Have a code from your employer or sponsor?" field → "Use the general pool" → **"Paid by <sponsor>" credit on sponsored sessions** (no ads, Δ004).
- **Components:** C03, C15.
- **Functions:** code → unlocks that sponsor's sessions; none → general pool.
- **States:** code invalid / expired; offline; pool empty → HP-25.
- **Data & rules:** the sponsor never learns who joined; groups of 10+. **Once he starts sessions, the pool reserves a set course for him** (number set by the clinical lead; Δ188); the "another chance" rule for missed sessions is a proposal. Crisis help is never limited.
- **Since 20 Oct:** Δ004, Δ188.

### HP-25 · No sessions left: waitlist [D] — changed
- **Verb:** Step up. **Who:** a man whose pool is empty.
- **From → to:** HP-24 → /directory, HP-20, A8.
- **Layout** [inventory]: Help route → "The free sessions in your pool are used up for now." → ★"Join the waitlist" → free services (/directory) → "Ask an expert" → the numbers.
- **Components:** C03, C15, C29.
- **Functions:** join → waitlist place. Others → their screens.
- **States:** on waitlist; slot frees (notice).
- **Data & rules:** never says help is unavailable. Proposal (not decided, Δ188): a man who missed sessions restarts once without rejoining the waitlist, then rejoins with priority over first-timers.
- **Since 20 Oct:** Δ188.

### A24 · Book a session (slots) [B] — changed
- **Verb:** Step up. **Who:** the man.
- **From → to:** A23, HP-24, BM-38 (pre-filled offer, Δ054), BM-40 → N28, HP-26.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from A8, HP-22, HP-28, HP-29, PF-07.
- **Layout** [mock-up B + decided]: Help route → "45 minutes · Free to you" + "Paid by <sponsor>" where it applies (Δ004) → mode (call, video, text; in-person [D]) → day → time → "Miss it and nothing happens…" → ★"Book" (**one tap with a short Undo**, Δ059).
- **Components:** C03, C14, C15, C19.
- **Functions:** Book → booked, with an Undo toast (C19) → N28 / HP-26. A pre-filled booking from a tool needs only one tap (Δ054).
- **States:** no slots; slot taken while choosing; offline (needs signal); selected vs unavailable look different (fix).
- **Data & rules:** no no-show penalty; in-person sessions follow the lawyer's HPCSA Booklet 10 check; **real booking times are one of the six crisis-path build items** (Δ182). The two first-booking questions move to one skippable screen after the first booking is confirmed (HP-31; Δ179, Δ194, Δ218). The male-pro filter applies here too (Δ217). Help, Better Man and Tools open this same booking (Δ180).
- **Since 20 Oct:** Δ004, Δ054, Δ059, Δ179, Δ180, Δ182, Δ194, Δ217.

### N28 · Share my details with this professional [D] — keep
- **Verb:** Step up. **Who:** the man.
- **From → to:** A24 → HP-26.
- **Layout** [inventory]: Help route → why (emergencies, care) → real name, area, emergency contact → "Shared with this one professional only" → "Revoke later" → ★"Share" → "Skip".
- **Components:** C03, C15, C25.
- **Functions:** Share → consent receipt. Skip → the professional may ask at the session.
- **States:** skipped; offline.
- **Data & rules:** that one professional only; revocable; pseudonymous to peers, identified to the treating clinician by consent.

### HP-26 · Booking confirmation [P] — changed
- **Verb:** Step up. **Who:** the man.
- **From → to:** A24, N28 → HP-27, N29, HP-31 (first booking).
- **Layout** [inventory]: Help route → "Requested" then "Confirmed" → date, time, mode → "Paid by <sponsor>" where it applies (Δ004) → "Add reminders" (HP-27) → "Add to my calendar" (a file, Δ147).
- **Components:** C03, C15, C46.
- **Functions:** reminders → HP-27. Calendar → file (no health detail). First confirmed booking → HP-31.
- **States:** requested; confirmed; declined (other slots offered); unconfirmed after 48 h (re-surfaces to the operator; placeholder UNSIGNED); undone within the short Undo window (Δ059).
- **Data & rules:** never "confirmed" before the professional confirms. The G5 question and "What nearly stopped you?" are asked **only after the first booking is confirmed, on one skippable screen** (HP-31; Δ218 refines Δ179/Δ194).
- **Since 20 Oct:** Δ004, Δ059, Δ147, Δ179, Δ194, Δ218.

### HP-31 · Two quick questions (after the first booking) [D] — NEW
- **Verb:** Proof (measures). **Who:** a man whose **first** booking was just confirmed.
- **From → to:** HP-26 (first confirmed booking) → N29.
- **Layout** [accepted §9 F2-25: one skippable screen]: Help route → "Is this your first time talking to a professional?" (one tap: Yes / No) → "What nearly stopped you?" (optional, short answer or choices) → ★"Done" → "Skip" (one tap).
- **Components:** C03, C14, C15.
- **Functions:** answers → saved for the G5 and G0 measures; Skip → N29.
- **States:** skipped; offline (queued).
- **Data & rules:** **only after the first booking is confirmed, on one skippable screen; never on the crisis path** (Δ218, refining Δ179 and Δ194). Answers feed group measures only (groups of 10+); targets set after the pilot baseline.
- **Source:** canonical 29 Oct (Δ179, Δ194); accepted §9 F2-25 (Δ218).

### HP-27 · Reminders: push and SMS opt-in [D] — changed
- **Verb:** Step up. **Who:** the man.
- **From → to:** HP-26, N29 → N29.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to MS-26.
- **Layout** [inventory]: Help route → push and in-app (default) → "Also remind me by SMS" with a number field → what the SMS says (neutral) → "Delete my number" (one tap) → reminder time he picks.
- **Components:** C03, C15, C38.
- **Functions:** opt in → saves; delete → removes the number at once.
- **States:** push refused; number invalid; offline.
- **Data & rules:** encrypted, never shown to pros; **opt-in at times he picks, quiet hours, nothing private on the lock screen, no "about to break" alerts** (Δ034).
- **Since 20 Oct:** Δ034.

### N29 · My bookings [P] — changed
- **Verb:** Step up. **Who:** the man.
- **From → to:** A8, A14, PF-07, notifications → HP-28, N30, HP-30.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from HP-26, HP-27, HP-31; out to HP-27, MS-23.
- **Layout** [inventory]: Help route → upcoming (with "Join session", "Reschedule", "Cancel", directions for in-person) → his reserved course of sessions, if one is held for him (Δ188) → past sessions, each with a quiet **"Share how it went"** that only he opens (Δ177).
- **Components:** C03, C16, C15, C17.
- **Functions:** Join → N30. Reschedule / Cancel → HP-28. Share how it went → HP-30. Directions → his maps app.
- **States:** empty ("No sessions booked." + "Book a session"); offline (cached; changes need signal).
- **Data & rules:** his only; no penalty for cancelling.
- **Since 20 Oct:** Δ177, Δ188.

### HP-28 · Reschedule or cancel [P] — keep
- **Verb:** Step up. **Who:** the man.
- **From → to:** N29 or MS-23 → A24 or N29.
- **Layout** [inventory]: Help route → "Change time" → "Cancel session" (confirm) → "No penalty."
- **Components:** C03, C15.
- **Functions:** change → A24. Cancel → the professional is told; the session returns to his allowance [P].
- **States:** offline (needs signal); too late to change (honest line).
- **Data & rules:** no reason required; destructive actions confirmed (Hospitality H5).

### N30 · Session (member side) [D hybrid; R in-app] — changed
- **Verb:** Step up. **Who:** the man and his professional.
- **From → to:** N29, a reminder → HP-29.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MS-23.
- **Layout** [inventory]: Help route → "Join" (audio or video; audio-first on weak signal) → captions → SASL interpreter option → "End" → "Paid by <sponsor>" credit where it applies (Δ004).
- **Components:** C03, C15.
- **Functions:** Join → the call. End → HP-29.
- **States:** weak signal; call fails (text fallback) [P]; pro late.
- **Data & rules:** no recording; transcription behind a legal gate [R]. **The pro checks his location every session and his identity in full at the first session, then a quick confirm** (Δ063; clinician to confirm). In-app calling needs a call provider (§12.3); no calling code exists yet.
- **Since 20 Oct:** Δ004, Δ063.

### HP-29 · After the session ("How was it?") [P] — changed
- **Verb:** Step up. **Who:** the man.
- **From → to:** N30 → A24, N110, HP-30.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from HP-22, PF-07.
- **Layout** [one "How was it?" after a session, N111 merged (Δ036)]: Help route → **"How was it?"** (one tap, optional; rating seen by staff only, no testimonial) → "Book another" → "Refer a brother" → a quiet "Share how it went" (only he opens it).
- **Components:** C03, C15, C14.
- **Functions:** How was it? → staff-only rating with optional compliment chips. Book → A24. Refer → N110. Share → HP-30.
- **States:** skipped.
- **Data & rules:** answers feed pilot measures, groups of 10+. **Never after help, a heavy check-in or a care thread** (Δ005). Bookings keep "How was it?" (Δ119). Never prompted to share (Δ177).
- **Since 20 Oct:** Δ005, Δ036, Δ119, Δ177.

### HP-30 · Share how it went [D] — NEW
- **Verb:** Back-up (destigmatising help-seeking). **Who:** a man who chose to share his own experience of getting help or of a tool.
- **From → to:** N29 (past session), HP-29, BM-36 / BM-38 (a tool) → a DM (A20), his Fireside, his crew huddle, or the Majita wall.
- **Layout** [Claude layout]: Help route → his words, pre-filled with an editable line ("Talking to someone helped me" / "A 2-minute pause helped me") → where it goes (DM, Fireside, crew huddle, wall) → **plain line saying who will see it and that it shows he sought help** → ★"Share" → "Cancel".
- **Components:** C40, C03, C15.
- **Functions:** Share → posts the card, which links to Help or the tool. In a DM to one brother only: "Want the name of who I saw?" (naming the pro one-to-one; **the lawyer confirms this isn't touting before it's built**).
- **States:** offline (queued).
- **Data & rules:** **the pro is never named in public**; nothing posts without his tap; never prompted, never after help, a heavy check-in or a care thread; the wall-visibility wording applies (Δ177).
- **Source:** canonical 29 Oct (Δ177).

### N111 · Rate a professional — MERGED into HP-29
- One "How was it?" after a session (Δ036).

### N110 · Refer a brother to this professional [D] — keep
- **Verb:** Back-up. **Who:** the man.
- **From → to:** A23, HP-29 → the share card.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from PF-07.
- **Layout** [inventory]: Help route → the professional's public card → "No session details are shared." → ★"Send to a brother".
- **Components:** C03, C40, C15.
- **Functions:** Send → share card (to a DM or outside, his tap).
- **States:** offline (queued).
- **Data & rules:** no names of who was seen; no tracking; pros never paid per referral. Whether this counts as touting on the pro's behalf is a lawyer check (HPCSA Rule 3(2), canonical 29 Oct) [Claude's flag].

### /directory · Free services directory [B] — changed
- **Verb:** Step up. **Who:** anyone.
- **From → to:** A8, HP-25, A22 empty state, ON-06, ON-32 → the dialler, HP-32.
- **Layout** [B + decided]: Help route → province and language filters → records (organisation, service type, numbers with check note) → verified substance-use services (Δ191).
- **Components:** C03, C14, C16, C17.
- **Functions:** a number → dials at once (no confirm sheet: HP-02 retired, Δ097). A record → HP-32 [P].
- **States:** empty [B]; offline copy [D].
- **Data & rules:** none collected. **Numbers not yet dialled are shown and labelled "not yet checked", the same as on the crisis screens** (Δ101; reverses the built "undialled numbers hidden"). Verified on a rotating slice. Substance-use numbers only after a human dials them.
- **Since 20 Oct:** Δ097, Δ101, Δ191.

### HP-32 · Directory entry detail [P] — NEW
- **Verb:** Step up. **Who:** anyone.
- **From → to:** /directory → the dialler; directions in his maps app.
- **Layout** [4 Sep design, adapted]: Help route → organisation name → check note (dialled and confirmed on <date>, or "not yet checked") → ★"Call" → "What actually happens when you walk in" (from the dial check) → hours (only once verified) → what to bring → "Directions" (maps app) → "Report a problem with this entry".
- **Components:** C03, C11, C15.
- **Functions:** Call → dials. Directions → maps app. Report → goes to the admins' verified list (AD-08 publishes to the help card and the directory).
- **States:** offline (cached); not yet checked (labelled).
- **Data & rules:** a proposal from the 4 Sep designs, not decided. Hours and cost only once verified by phone (HP-01 rule).
- **Source:** the 4 Sep Screens artifact, "Resource detail" (its own code A16, a different numbering).

### N121 · Community partners directory [D] — moved
- **Verb:** Grow. **Who:** the man.
- **From → to:** **A8 Help** (community partners now sit in Help, Δ087) → N122.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from CP-02.
- **Layout** [inventory]: Help route → "Community partners" → filters (faith leaders and other spiritual or religious leaders, traditional healers (to be researched), fitness trainers, life coaches; area; language) → entries: name, offer, cost, languages, area, verified mark, **"Not a health professional"** → "Need a health professional?" → A22 / HP-20 [P].
- **Components:** C03, C14, C16, C17.
- **Functions:** entry → N122.
- **States:** loading; offline (cached, "as of"); empty filter; demo (synthetic partners).
- **Data & rules:** public organisational data; **never on the crisis path** — it sits below the crisis section in Help, never in "Right now" (Δ087, Δ193; this settles the inventory's open placement). No paid ranking. Traditional healers are researched as partners first (B13).
- **Since 20 Oct:** Δ087, Δ193.

### N122 · Partner profile [D] — moved
- **Verb:** Grow. **Who:** the man.
- **From → to:** N121 → BM-16 (their talk), L1 (their course), N9 (report).
- **Layout** [inventory]: Help route → name, role, "Not a health professional" → offer, cost, languages, area → their talks and lessons → Report → bookable sessions [R].
- **Components:** C03, C11, C15.
- **Functions:** talk → BM-16. Course → L1. Report → report sheet.
- **States:** offline (cached); paused or removed ("No longer listed") [P].
- **Data & rules:** discouraging medical or psychological care is a removal offence; partners refer health concerns to pros. Same label for traditional healers and spiritual leaders (Δ193).
- **Since 20 Oct:** Δ087, Δ193.


## §5 · Messages and safety tools

_35 entries._

### A19 · Inbox [B] — changed
- **Verb:** Back-up. **Who:** a signed-in man.
- **From → to:** inbox icon in the Majita header, Profile → A20, MS-03, HP-05, MS-18, HP-22 (expert answers live in Help, Δ036), MS-23, HP-23, A21, N37 (blocked list lives in Settings).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from A14, A4, MS-02, MS-04, MS-25, N10; out to N16.
- **Layout** [mock-up B + decided]: Help route (first in focus) → **filters: All (default) · Brothers · MCSA & experts** (Δ102) → "Can we talk?" requests waiting, at the top → conversations (name, time, last line; "not sent yet" on queued messages) → footnote: "Only men you've had an exchange with and said yes to, your crew, your Net and your grootman. Nobody else reads your messages." [P wording].
- **Components:** C03, C04, C14, C16, C17, C07, C08.
- **Functions:** filter → narrows. A conversation → A20. A request → MS-03. Care thread → HP-05. Expert answer → HP-22.
- **States:** empty ("No conversations yet…") [P]; locked (A21); offline (last-seen list encrypted; new messages queue); loading; error (H2); demo.
- **Data & rules:** last-seen messages encrypted, wiped at log-out; men who blocked him never appear. **Pros never start or hold DMs** (the 29 Sept spec's open pro DMs are out of date, Δ021). **The inbox unlock stays as a safety gate** (Δ026). Mood ring hidden unless shared.
- **Since 20 Oct:** Δ021, Δ026, Δ102.

### A21 · Inbox locked [B] — changed
- **Verb:** Show up. **Who:** a new man who hasn't met anyone yet.
- **From → to:** inbox icon → A11.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from A19.
- **Layout** [mock-up B]: Help route → "Inbox opens once you've been in the Firesides a bit…" → what will unlock it [P] → ★"Find a Fireside" (A11). **Copy change:** the built screen says "Find a room" / "in the rooms"; Fireside follows the mock-up naming.
- **Components:** C03, C15.
- **Functions:** "Find a Fireside" → A11.
- **States:** offline (same screen).
- **Data & rules:** unlock today is two posts and one room in code [B]; **kept as a safety gate — it slows scammers and bots** (Δ026). After it, DMs still need a "Can we talk?" yes, except crew mates, Net members and a matched grootman pair.
- **Since 20 Oct:** Δ026.

### MS-01 · "Can we talk?" request: send [D] — changed
- **Verb:** Back-up. **Who:** a man who has had a real exchange with another man; also a crew guide reaching a man about a confidential report (GM-17, Δ105).
- **From → to:** A15, a post or reply he exchanged on, GM-17 → MS-02.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MJ-10, N8.
- **Layout** [inventory]: Help route → "Ask <handle> if you can talk privately" → optional short line [P] → what he'll see ("Met in a Fireside") → ★"Send request" → "Cancel".
- **Components:** C03, C15.
- **Functions:** Send → nothing goes through until the other man accepts.
- **States:** not eligible ("You can ask once you've talked in a Fireside"); already asked; blocked either way (button absent); offline (queued).
- **Data & rules:** an exchange = a reply or reaction between the two (17 Oct). **Not needed for Net members — they agreed to direct messages once when the Net formed** (Δ100) — nor for crew mates or a matched grootman pair. When a crew guide uses it after a report, **the report stays confidential** (Δ105). Rate limit and expiry OPEN.
- **Since 20 Oct:** Δ100, Δ105.

### MS-02 · Request sent [D] — keep
- **Verb:** Back-up. **Who:** the sender.
- **From → to:** MS-01 → A19.
- **Layout** [inventory]: Help route → "Request sent. If he says yes, your conversation opens." → "Withdraw" [P].
- **Components:** C03, C15, C07.
- **Functions:** Withdraw → cancels.
- **States:** queued offline; sent; withdrawn.
- **Data & rules:** no nudges to the other man.

### MS-03 · "Can we talk?" received [D] — changed
- **Verb:** Back-up. **Who:** the man asked.
- **From → to:** neutral notification, A19 requests → A20 (yes), A19 (not now), N10, N9.
- **Layout** [decided 25 Oct (Δ103)]: Help route → "<handle> would like to talk. You met in a Fireside." → ★**"Yes, let's talk"** (main button) → **"Not now"** beside it → one **"Block or report"** link.
- **Components:** C03, C15, C18, C20.
- **Functions:** Yes → opens the DM for both. Not now → closes quietly. "Block or report" → a sheet with Block (still confirms, C20) and Report (N9).
- **States:** offline (answer queued); expired (expiry OPEN).
- **Data & rules:** permission before communication; the Fireside's name is never shown; the sender isn't told "declined" in words [P].
- **Since 20 Oct:** Δ103.

### MS-04 · Request outcome (sender's view) [D accepted; P otherwise] — keep
- **Verb:** Back-up. **Who:** the sender.
- **From → to:** a notification → A20, or A19.
- **Layout** [inventory]: Help route → accepted: "<handle> said yes" → ★"Open the conversation"; not accepted: the request quietly closes ("Not now", no reason) [P].
- **Components:** C15, C03.
- **Functions:** Open → A20.
- **States:** expired.
- **Data & rules:** no reason stored; whether "not now" can be asked again, and when, is OPEN.

### A20 · DM thread (conversation) [B] — changed
- **Verb:** Back-up. **Who:** two men who agreed to talk; crew mates; Net members; a grootman and mentee.
- **From → to:** A19, MS-03, MS-04, N18 → MS-05, MS-06, N9, N10, MS-16.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from A25, MS-07, MS-08, N89; out to A15, MJ-14, MS-11.
- **Layout** [mock-up B + decided]: Help route → header: the person and **"Met in a Fireside" (no Fireside named)** (Δ082) → report and block → messages with sent / delivered / seen and "edited" marks → safety nudge "If tonight is heavy… Talk to someone" (copy clinician-UNSIGNED) → composer: text (up to 2,000 characters), stickers (text-only until art, A6), voice input → "Nobody else reads this conversation."
- **Components:** C03, C04, C12, C15, C22, C07.
- **Functions:** send → text stays until the server confirms (F9). Long-press → MS-06. Header → MS-05. A shared "how it went" card can arrive here (Δ177); naming the pro **one-to-one only**, after the lawyer confirms it isn't touting.
- **States:** empty ("Say hello"); offline (queued); send failed (kept, retry); the other man blocked him (not told; thread stops showing [P]); account left ("This account has left MCSA") [P]; demo.
- **Data & rules:** private; DMs never reach the human queue; no AI reads DMs; read receipts on by default, two-way; edit history staff-only, sendable to a pro with the reason logged.
- **Since 20 Oct:** Δ082, Δ177.

### MS-05 · Conversation info [P] — changed
- **Verb:** Back-up. **Who:** either man in a DM.
- **From → to:** thread header → MS-12, N10, N9, MS-16, MS-09, MS-25, A15, N37.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from A20.
- **Layout** [inventory]: Help route → his handle and profile link → **"Met in a Fireside"** (Δ082) → Mute → Read receipts → Block → Blocked list (N37, in Settings) → Report → "I'm worried about him" → Delete conversation.
- **Components:** C03, C16, C20.
- **Functions:** each control → its screen; boundaries honoured everywhere and offline (H6).
- **States:** offline (changes queued).
- **Data & rules:** none extra.
- **Since 20 Oct:** Δ082.

### MS-06 · Message actions sheet [D] — keep
- **Verb:** Back-up. **Who:** a man long-pressing a message.
- **From → to:** A20 → MS-07, MS-08, N9, MS-16.
- **Layout** [inventory]: bottom sheet: own message: Edit (inside the window), Delete · other man's: Report, "I'm worried about him" · Copy [P].
- **Components:** C18, C03.
- **Functions:** each → its screen.
- **States:** edit window passed (Edit hidden).
- **Data & rules:** Report sits off the scrolling row.

### MS-07 · Edit a message [D] — keep
- **Verb:** Back-up. **Who:** the author.
- **From → to:** MS-06 → A20.
- **Layout** [inventory]: Help route → the message in the composer → time left in the window → ★"Save" → "Cancel".
- **Components:** C03, C15.
- **Functions:** Save → shows "edited".
- **States:** window ends mid-edit (text kept, saved as a new message) [P]; offline.
- **Data & rules:** earlier versions for staff moderators only; retention and window length OPEN.

### MS-08 · Delete a message [D] — keep
- **Verb:** Back-up. **Who:** the author.
- **From → to:** MS-06 → A20.
- **Layout** [inventory]: Help route → "Delete this message for both of you?" [P scope] → ★"Delete" → "Cancel".
- **Components:** C03, C15.
- **Functions:** Delete → "Message deleted" [P].
- **States:** offline (queued).
- **Data & rules:** retention OPEN (lawyer); destructive action confirmed before (Hospitality H5).

### MS-09 · Read receipts switch [D] — keep
- **Verb:** Back-up. **Who:** the man.
- **From → to:** MS-05, ST-06 → back; turning off goes via ST-07.
- **Layout** [inventory]: Help route → "Show when I've read messages" (on by default) → trade-off line.
- **Components:** C03, C16.
- **Functions:** switch → saves (older change never wins).
- **States:** offline (queued).
- **Data & rules:** two-way (Q13b); shown only while both have receipts on.

### A6 · Sticker picker in a DM [B picker; D in DMs] — changed
- **Verb:** Back-up. **Who:** men in man-to-man and grootman conversations.
- **From → to:** A20 composer → A20.
- **Layout** [as A6 in §2]: categories → recently used → grid of **text-only stickers until the art arrives** (Δ080) → alt text / read-aloud. (Help route: the host screen's C03, unchanged.)
- **Components:** C14, C21, C03.
- **Functions:** a sticker → sends.
- **States:** offline (queued).
- **Data & rules:** full set in DMs; pros never send or receive stickers; first-party only. Text-only replaces the old "hidden in the demo" (Δ080, Δ207).
- **Since 20 Oct:** Δ080, Δ207.

### MS-10 · Voice input: first-use notice — MERGED into X-18
- One shared voice-input notice (Δ036).

### MS-11 · Heavy-words nudge (writer's side) [B] — keep
- **Verb:** Step up. **Who:** a man typing heavy words in a DM.
- **From → to:** A20 → A8, A7.
- **Layout** [mock-up B]: Help route → "If tonight is heavy… Talk to someone" (copy clinician-UNSIGNED) → "This stays on your phone. Nobody was notified." → ★"Talk to someone" → "Not now".
- **Components:** C32, C03, C15.
- **Functions:** Talk → A8. Not now → the message still sends.
- **States:** offline (works).
- **Data & rules:** rule-based word list, not AI; nothing leaves the phone; the other man can press "I'm worried about him". (Unlike the post card MJ-07, DMs never reach the human queue, so "Nobody was notified" is true here.)

### MS-12 · Mute [D] — keep
- **Verb:** Back-up. **Who:** the man.
- **From → to:** MS-05, A15 → back.
- **Layout** [inventory]: Help route → "Mute <handle>" → what mute does → ★"Mute" → later "Unmute".
- **Components:** C03, C15.
- **Functions:** Mute → alerts from him stop; honoured in the feed, Firesides, DMs, rallies, Net invites and search.
- **States:** offline (queued).
- **Data & rules:** never told.

### N10 · Block confirm [B in A15] — changed
- **Verb:** Back-up (protection). **Who:** the man.
- **From → to:** A20, MS-03, MS-05, A15, any post → MS-13 (crew mate), A19.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MJ-10, MS-15; out to MJ-21.
- **Layout** [mock-up B]: Help route → what blocking does (he never sees your posts, replies or reactions; can't react, reply, rally, or message you; search hides him) → "Nobody is told." → ★"Block" → "Cancel" → "Undo in your Blocked list" (N37, in Settings).
- **Components:** C20, C19, C03, C15.
- **Functions:** Block → applies everywhere; **an after-action confirmation shows — Block is the only action that gets one** (Δ060).
- **States:** offline (applied on the phone at once, sent later) [P].
- **Data & rules:** neither man is told. Block works everywhere (code today covers DMs only; fix on the build list).
- **Since 20 Oct:** Δ060.

### MS-13 · Blocked a crew mate [D] — keep
- **Verb:** Back-up. **Who:** a man who blocked someone in his crew.
- **From → to:** N10 → N89, MJ-21.
- **Layout** [inventory]: Help route → warm copy (his messages are hidden from you in the crew; the crew carries on) → "Leave the crew" → "Ask the guide to move me" → ★"Stay".
- **Components:** C03, C15.
- **Functions:** Leave / Move → MJ-21. Stay → back.
- **States:** offline.
- **Data & rules:** nobody is told why; copy unreviewed.

### N37 · Blocked list [B] — changed
- **Same screen as N37 in §6** (it lives in Settings; Messages links to it, Δ036). From MS-05 and ST-06 → MS-14. Help route: as §6 (C03).
- **Since 20 Oct:** Δ036.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from A19.

### MS-14 · Unblock confirm [P] — changed
- **Verb:** Back-up. **Who:** the man.
- **From → to:** N37 → N37.
- **Layout** [inventory]: Help route → "Unblock <handle>? He'll see your posts again. Old conversations don't reopen." [P] → ★"Unblock" → "Cancel".
- **Components:** C20, C03, C15.
- **Functions:** Unblock → the block lifts; the other man isn't told.
- **States:** offline (queued).
- **Data & rules:** **keeps its confirm; on the protective-confirmation list** (Δ104). A new DM still needs a fresh "Can we talk?" yes [P].
- **Since 20 Oct:** Δ104.

### N9 · Report sheet [B text; flow P] — keep
- **Same screen as N9 in §2** (one report sheet for posts, messages and people). From MS-06, A20, A15 or any post → MS-15. Help route: as §2 (the sheet never covers C03).

### MS-15 · Report sent [D] — keep
- **Verb:** Foundation. **Who:** the reporter.
- **From → to:** N9 → back; N10 [P].
- **Layout** [inventory]: Help route → "Thanks. A moderator will look." → what happens next → "Also block <handle>?" [P].
- **Components:** C19, C15, C03.
- **Functions:** Also block → N10.
- **States:** queued offline.
- **Data & rules:** he may be told the outcome in a staff notice (MS-18) [P].

### MS-16 · "I'm worried about him" [D] — keep
- **Verb:** Back-up / Step up. **Who:** a brother worried about another man (DM version of MJ-14).
- **From → to:** MS-06, MS-05, A15, any post → MS-17.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from A20.
- **Layout** [inventory]: Help route → "This isn't a report. A trained person on our care team will look." (copy clinician-UNSIGNED) → optional note [P] → the numbers he can share (C29) → ★"Send".
- **Components:** C03, C29, C15.
- **Functions:** Send → the flag goes to the on-call professional rota; a clinician checks in, asking first (HP-06).
- **States:** rate limit reached (OPEN); offline (queued).
- **Data & rules:** never told who pressed it; staff moderators see only that a flag exists; never room moderators. Pros claim worried flags like care requests (25 Oct).

### MS-17 · Worried: sent [D] — keep
- **Verb:** Back-up. **Who:** the brother.
- **From → to:** MS-16 → back; N22.
- **Layout** [inventory]: Help route → "Sent. Someone will look." → the numbers to share (C29) → "If he's in danger now" → N22 (copy clinician-UNSIGNED).
- **Components:** C29, C03, C15.
- **Functions:** danger → N22.
- **States:** queued offline.
- **Data & rules:** no outcome shared with him; no promise of timing.

### MS-18 · Staff notices [D] — keep
- **Verb:** Foundation. **Who:** the man.
- **From → to:** A19 "MCSA & experts" filter, A26 → MS-19, MS-21.
- **Layout** [inventory]: Help route → notices from MCSA (removal or timeout reasons, appeal outcomes, rule changes), read-only, some with an action.
- **Components:** C03, C16, C17.
- **Functions:** a notice → MS-19 / MS-21.
- **States:** empty; offline (cached).
- **Data & rules:** reason = the moderator's preset (picking the rule drafts the notice, 25 Oct) plus any note; staff never open a chat cold.

### MS-19 · Decision notice (removal or timeout) [D] — keep
- **Verb:** Foundation. **Who:** a man whose post was removed or who got a one-room timeout.
- **From → to:** MS-18 → MS-20, A8.
- **Layout** [inventory]: Help route → what was decided → the reason → how long (timeout) → "Help is never affected." → ★"Ask for a second look".
- **Components:** C03, C11, C15.
- **Functions:** second look → MS-20.
- **States:** offline.
- **Data & rules:** reason logged; a timeout never blocks help; bans go to staff.

### MS-20 · "Ask for a second look" [D] — keep
- **Verb:** Foundation. **Who:** the man.
- **From → to:** MS-19, HP-15, MJ-06, MJ-09 → MS-21.
- **Layout** [inventory]: Help route → one tap → optional structured answers → ★"Send".
- **Components:** C03, C15.
- **Functions:** Send → a staff moderator who didn't make the call reviews it.
- **States:** offline (queued); already asked.
- **Data & rules:** logged in the audit chain; crisis items exempt from appeals.

### MS-21 · Appeal outcome [D] — keep
- **Verb:** Foundation. **Who:** the man.
- **From → to:** MS-18 → back.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MS-20.
- **Layout** [inventory]: Help route → the outcome → the reason.
- **Components:** C03, C11.
- **Functions:** none.
- **States:** pending.
- **Data & rules:** logged; he is always told the reason.

### MS-22 · Ask-an-expert thread — MERGED into HP-22
- The expert's answer lives in Help; Messages links to it (Δ036).

### MS-23 · Booking thread (member side) [P; pro side E5 B] — keep
- **Verb:** Step up. **Who:** the man and his booked professional.
- **From → to:** N29, A19 → N30.
- **Layout** [inventory]: Help route → session N of M → messages about this booking → ★"Join" → "Reschedule".
- **Components:** C03, C12, C15.
- **Functions:** Join → N30. Reschedule → HP-28.
- **States:** offline (queued); cancelled (read-only).
- **Data & rules:** tied to a booking only, not an open DM; the pro's private note is never shown to him.

### MS-24 · "Why am I seeing this?" [P] — changed
- **Verb:** Foundation. **Who:** the man.
- **From → to:** A26 → N32.
- **Layout** [inventory + Δ031]: Help route → **why the notice came, as "because you…" from his own actions or settings** (Δ031) → "Change this" → N32.
- **Components:** C03, C18, C15.
- **Functions:** Change this → N32.
- **States:** none extra.
- **Data & rules:** explanations come from his own actions and choices only; never a guess about his state (Δ031).
- **Since 20 Oct:** Δ031.

### MS-25 · Delete a conversation [P] — keep
- **Verb:** Back-up. **Who:** the man.
- **From → to:** MS-05 → A19.
- **Layout** [inventory]: Help route → "Remove this conversation from your inbox?" → what stays for the other man → ★"Remove" → "Cancel".
- **Components:** C03, C15.
- **Functions:** Remove → leaves his list.
- **States:** offline.
- **Data & rules:** retention OPEN; destructive action confirmed before (Hospitality H5).

### A26 · Notification centre [B] — changed
- **Same screen as A26 in §2** (one shared notifications screen for all roles, Δ036). The full entry is in §2; Messages' view adds the "MCSA & experts" items.
- **Since 20 Oct:** Δ036, Δ048, Δ139 (see §2). Help route: as §2 (C03).

### MS-26 · Notification permission ask [P] — keep
- **Verb:** Foundation. **Who:** the man.
- **From → to:** HP-27, the first moment something needs to reach him → A26.
- **Layout** [inventory]: Help route → what we'd send → time picker → ★"Allow" → "Not now".
- **Components:** C03, C15, C38.
- **Functions:** Allow → the phone asks; choice kept.
- **States:** iPhone needs the app installed first (ON-02).
- **Data & rules:** opt-in, never default-on. Overlaps ON-19 and X-13; merging them is Claude's proposal (not decided) in line with the 24 Oct "one shared version" merges.

### MS-27 · Neutral lock-screen preview [D] — changed
- **Verb:** Foundation. **Who:** the man; anyone near his phone.
- **From → to:** every push → the app after PIN (X-14 says "after sign-in"; the sources differ — OPEN).
- **Layout** [inventory]: lock-screen line only: "You have something waiting in MCSA." (Help route: the host screen's C03, unchanged.)
- **Components:** C38.
- **Functions:** tap → opens the app (PIN if set). Help route: not on the lock screen; the app's own Help route applies once open.
- **States:** none.
- **Data & rules:** **nothing private on the lock screen** — no names, topics or professions; applies to every push and SMS; reminders opt-in, quiet hours, no "about to break" alerts (Δ034).
- **Since 20 Oct:** Δ034.


## §6 · Profile and Settings

_59 entries._

### A14 · My profile [B] — changed
- **Verb:** Show up / Grow. **Who:** the man, about himself.
- **From → to:** Profile tab → PF-01, N14, PF-02, PF-03, PF-06, PF-07, N27, N103, N15, N24, A17, A19, A25, N114, ON-30 (tour), MJ-32, BM-26.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N98; out to A22, HP-23, N17, N29.
- **Layout** [mock-up B + decided]: Help route → avatar on its scene, handle (not a display name unless he set one), "here since", province → mood ring hidden from others unless he shares (each mood with a word or face, Δ200) → striving chips with who sees them → "Days you showed up" (no loss) → N27 → **"My Man Power" — only if he switched it on; only he sees it** (PF-03) → milestones (PF-06) → **awards** (BM-26; awards and milestones live in Profile, Δ087) → my Plans summary → my pros and bookings (PF-07) → shoutouts received (N103) → my crew and Firesides → my grootman (A25) → His Net · my safety plan → Inbox · Saved · Your data (S2) · Settings → "Watch my walk-out" → **"Show me around" again, or one stop** (Δ173, Δ183) → "Edit profile" [P] · "How others see me" [P].
- **Components:** C01, C02, C03, C11, C13, C16, C39, C42.
- **Functions:** each card → its screen. Tour → ON-30 (whole tour or a single stop). Challenge walkthrough → MJ-32.
- **States:** new man (empty cards with one warm next step each); offline (cached, "last updated"); demo.
- **Data & rules:** Man Power, Plans, bookings and mood ring show to him only; no follower counts, no reputation score, no man-vs-man numbers.
- **Since 20 Oct:** Δ087, Δ173, Δ183, Δ200.

### N27 · Days you showed up (history) [D] — NEW
- **Verb:** Show up. **Who:** the man.
- **From → to:** A14, A9, N114 → back.
- **Layout** [Claude layout; rule decided]: Help route → the total, which only grows → a calendar of the days he showed up (no gaps shown as failures) → a line on what counts as showing up.
- **Components:** C03, C11.
- **Functions:** none beyond reading.
- **States:** empty ("Your first day counts the moment you show up."); offline (from the phone).
- **Data & rules:** **only "days you showed up" remains — a total that only grows; task and crew streaks are dropped** (Δ130). No "you missed" messages. What exactly counts as "showing up" for this total is not spelled out in the record [Claude's flag].
- **Source:** Inventory v2 links N27 four times (lines 1485, 1510, 3350, 3355) but has no entry; canonical 25 Oct (Δ130).

### PF-01 · How others see me [P] — keep
- **Verb:** Foundation. **Who:** the man, checking his public face.
- **From → to:** A14 → back, or N14.
- **Layout** [inventory]: Help route → preview of his A15 as another man sees it → switch "a crew mate" / "anyone" → a line under each visible item saying why it shows and where to change it.
- **Components:** C03, C14, C11.
- **Functions:** an item → the setting that controls it.
- **States:** offline (cached preview).
- **Data & rules:** Man Power, Plans, bookings, check-ins and his journal never appear.

### A15 · Member profile [B] — NEW (in the mock-up; no Inventory v2 entry)
- **Verb:** Back-up. **Who:** a man viewing another man's profile.
- **From → to:** N100, N8, posts, A12, N89, MS-05, A20 → MS-01, HP-16, N102, N10, N9, MS-16, MS-12, BM-46.
- **Layout** [mock-up B, re-read 1 Nov from `src/lib/mockup/Phone.svelte` "A15 Member profile"; additions marked]: Help route → top bar: Back · "Block" · "Report" → his avatar in a mood-colour ring (**decided: the ring is hidden unless he shares it**, so the mock-up's ring is conditional) → name (**his handle**, pseudonymous) and a meta line (area · "here since") → a short bio → ★ message button (label changes with state; "Can we talk?" until an exchange, MS-01) · "Give Respect" → "Rooms you share" (**copy change: "Firesides you share"**, Δ215) → "Recent": his posts (Fireside · time · text) → "No follower counts, no reputation score. What he's said is the whole profile." → **from inventory references, not in the mock-up:** striving chips (his visibility setting) · shoutouts he chose to show · "Invite to my Net" · "Shout him out" · "Nominate for the brother's fund" (private) · Mute · "I'm worried about him".
- **Components:** C03, C13, C11, C15, C18.
- **Functions:** message → MS-01 (or A20 once agreed). Give Respect → a reaction (counts hidden by default, Δ133). Invite → HP-16. Shout out → N102. Nominate → BM-46 (only staff ever see it). Mute → MS-12. Block → N10. Report → N9. Worried → MS-16.
- **States:** blocked either way (not shown); account left; offline (cached).
- **Data & rules:** shows only what his settings allow; never Man Power, Plans, bookings, check-ins or the mood ring (unless he shares the ring); sensitive crews never shown. **The mock-up's sample person, area and bio are design sample data, not reused.**
- **Since 20 Oct:** Δ133, Δ215.
- **Source:** repo mock-up (`Phone.svelte`, screen label "A15 Member profile"; build b467b27, 20 Oct); Inventory v2 lines 637, 1068, 1312, 2668, 2991, 3051, 3131, 3141, 3181, 3201, 3377.

### N14 · Edit profile [P] — keep
- **Verb:** Show up. **Who:** the man.
- **From → to:** A14 → A14.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from PF-01.
- **Layout** [inventory]: Help route → display name (pseudonym rules) → short bio → province → languages → avatar (PF-02) → striving picks (N98) with who sees them → "Show my Firesides" switch → ★"Save".
- **Components:** C03, C14, C15.
- **Functions:** Save → free text pre-sorted like a post; saves.
- **States:** unsaved draft; offline ("not sent yet"); name or bio held by auto-rules.
- **Data & rules:** sensitive crews never shown unless he chooses; whether a handle can change is OPEN.

### PF-02 · My avatar [D] — keep
- **Verb:** Show up. **Who:** the man.
- **From → to:** A14, N14 → A3 (do-over granted: one new attempt), ON-13, ON-12, ON-21, N99.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from ON-23.
- **Layout** [inventory]: Help route → his avatar at three sizes [P] → "Change my scene" → "Pick a ready-made one" → "Ask the brothers for a do-over" (once attempts are used) → "Watch my walk-out" → status of any open do-over.
- **Components:** C03, C13, C15.
- **Functions:** each → its screen; a new generated image only after a successful do-over vote.
- **States:** do-over pending / granted; live generation off; offline (queued).
- **Data & rules:** mood tint hidden unless shared; attempts once or twice; vote threshold and frequency OPEN; no Man Power attached.

### PF-03 · My Man Power [D] — changed
- **Verb:** Show up. **Who:** the man; with Man Power off he sees only the switch and what Man Power is; nobody else sees this screen.
- **From → to:** A14 → PF-05, MJ-32 (challenge walkthrough, offered when he switches it on), MJ-25/MJ-31.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from BM-25.
- **Layout** [rebuilt on the 25 and 29 Oct model]: Help route → **his total, which only grows** ("Only you can see this") → what it's for: **his share of his Fireside's challenge score** → recent earnings with what he did → "How it works" (PF-05) → on/off switch.
- **Components:** C03, C42, C16, C15.
- **Functions:** switch on → offers the challenge walkthrough (MJ-32, Δ175). **Switch off → asks once: keep my points (paused) or clear them** (Δ144). How it works → PF-05.
- **States:** off (screen shows only the switch and what Man Power is); zero; offline (last known total); daily maximum reached (25 a day, Δ123).
- **Data & rules:** private; never on his profile, never compared. **Gone (Δ186): "Use my Man Power", codes, rand value, the wallet, donating.** Never expires (Δ007). **The 24 Oct first-session thank-you in Man Power (Δ028) is superseded** (canonical 25 Oct: "Supersedes the 24 Oct individual Man Power model … the help-seeking thank-you in Man Power").
- **Since 20 Oct:** Δ007, Δ028, Δ122, Δ124, Δ144, Δ175, Δ186.

### PF-04 · Use my Man Power — REMOVED
- Man Power is never spent (Δ186; earlier rows Δ017, Δ122).

### PF-05 · How Man Power works [D] — changed
- **Verb:** Foundation. **Who:** any man.
- **From → to:** PF-03 → back; BM-24 (terms, if still needed).
- **Layout** [rebuilt]: Help route → what it is (opt-in, free) → **how to earn, each kind once a day: a confirmed real-life action 10 · showing up (huddle, link-up, event, webinar; after 15 minutes) 5 · backing a brother (a shoutout received, a "Can we talk?" answered, a reply marked helpful by the man helped) 5 · learning (a course or lesson finished) 5 — at most 25 a day** (Δ123) → what never earns: check-ins, help, sessions and crisis steps, time in the app, posts, research answers, tools → **its only use: his share of his Fireside's challenge score** → never expires; can't be bought, spent or moved → read-aloud.
- **Components:** C03, C21, C11.
- **Functions:** read-aloud.
- **States:** offline (saved copy).
- **Data & rules:** CPA s35 may not apply with no redemption — lawyer to confirm (29 Oct).
- **Since 20 Oct:** Δ122, Δ123, Δ186.

### PF-06 · My milestones [D] — changed
- **Verb:** Grow. **Who:** the man. Holds the merged BM-29.
- **From → to:** A14 → N101 (replay and share).
- **Layout** [inventory]: Help route → milestones reached (first crew, first Plan step, a challenge finished, first Fireside, first pass-it-down, 10/30/100 days showing up, one year, a shoutout received), each with date and "Share" → nothing for milestones not yet reached [P].
- **Components:** C03, C16, C40.
- **Functions:** a milestone → N101 replay; Share → C40.
- **States:** empty ("Your first one is coming."); offline.
- **Data & rules:** private unless shared; **no streaks other than "days you showed up"** (Δ016 superseded by Δ130); nothing about Help is used — Help use is noted only on the phone (Δ023).
- **Since 20 Oct:** Δ016, Δ023, Δ130.

### N103 · Shoutouts received [D] — keep
- **Same screen as N103 in §2.** From A14 or a notice. Help route: as §2 (C03). A shoutout received earns Man Power if he has it on (25 Oct).

### PF-07 · My pros and bookings [D] — keep
- **Verb:** Step up / Grow. **Who:** the man.
- **From → to:** A14 → N29, A24, HP-20, HP-23, N110, HP-29, ST-18, ST-20.
- **Layout** [inventory]: Help route → upcoming and past sessions [P] → his "Ask an expert" questions and answers (HP-23; **up to 3 open at once, each to a different pro type; he can ask again once one is answered**, Δ202) → pros he has seen, each with "Book again", "Refer a brother", "How was it?" → free sessions left [P] → "Enter a sponsor code" → "Ratings are seen by MCSA staff only for now."
- **Components:** C03, C16, C15, C17.
- **Functions:** each → its screen.
- **States:** empty ("No sessions yet. Help and booking live in Help."); pool empty; offline.
- **Data & rules:** him only; no open messages to pros; the Ask-an-expert cap (Δ202) or a booking; free, sponsor-funded; professional help itself lives in Help below the crisis numbers. ("Rate" is now the one "How was it?", HP-29.)

### A17 · Saved [B] — NEW (in the mock-up; no Inventory v2 entry)
- **Verb:** Grow. **Who:** the man.
- **From → to:** A14, L2 ("Save"), N8 ("Save"), MJ-10 → the saved item.
- **Layout** [mock-up B, re-read 1 Nov from `Phone.svelte` "A17 Saved"]: Help route → Back → "Saved" with "Only you can see this. Nobody is told you saved it." → items, each: avatar · name · Fireside, a kind chip, and the text → "Remove" per item [P: not in the mock-up].
- **Components:** C03, C16, C17.
- **Functions:** an item → its screen. Remove → unsaves [P].
- **States:** empty [P: the mock-up shows no empty state]; offline (saved copies on the phone).
- **Data & rules:** his only; nobody is told he saved something (mock-up copy). Inventory line 1489 says lessons and talks can be saved here too.
- **Source:** repo mock-up (`Phone.svelte`, "A17 Saved"; build b467b27); Inventory v2 lines 1489, 1600, 3350.

### A25 · My grootman [B] — NEW (in the mock-up; no Inventory v2 entry)
- **Verb:** Back-up. **Who:** a man with a matched grootman (or waiting for one).
- **From → to:** A14 ("my grootman, with next call"), MJ-22, N114 "Stuck?" → GM-12 / A20 (their conversation), "Ask for another" (to the coordinator, GM-42); GM-49 (once, if a pairing ended well — Claude proposal).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from GM-40.
- **Layout** [mock-up B, re-read 1 Nov from `Phone.svelte` "A25 My grootman"; §12.6 proposal]: Help route → Back → his grootman's avatar → name (handle) and a short meta line → "<grootman> has been where you are. He's not a counsellor. He's a grootman who made it through and stayed." → the last message from him (day) with ★"Reply" and a quick answer (e.g. "Thursday works") → "Together since" · "Calls" (marks per call) → "<grootman> is supervised by the mentor team. If it's ever not working, ask for someone else — no explanation needed." → **from inventory references, not in the mock-up:** "Plan a check-in" (GM-13) · his Plans the grootman co-signs (ticks only).
- **Components:** C03, C13, C15, C11.
- **Functions:** Reply → their conversation. Quick answer → sends that reply. Ask for someone else → the coordinator (GM-42), no reason needed.
- **States:** waiting for a match (waitlist, honest line) [inventory]; paired; paused (a report is reviewed: the coordinator re-pairs him, Δ106); offline.
- **Data & rules:** **grootman screens are a §12.6 design stop**; the grootman sees only what he shares. Matching is by the coordinator (the founders, for now). A supervisor reads the conversation only after a report or safety concern, logged, and he is told (Δ025). **Copy flags from the re-read:** (1) the mock-up's sample message has the grootman referring to the man's heavy check-in — a grootman never sees check-ins (N52), so that sample must change; (2) "supervised by the mentor team" must not suggest anyone routinely reads their messages (Δ025) — wording OPEN. The mock-up's sample name, area and history are design sample data, not reused.
- **Since 20 Oct:** Δ025, Δ106.
- **Source:** repo mock-up (`Phone.svelte`, "A25 My grootman"; build b467b27); Inventory v2 lines 3350, 3362, 4486, 4511.

### S1 · Settings [B] — changed
- **Verb:** Foundation. **Who:** the signed-in man.
- **From → to:** Settings tab → every ST screen and the settings screens below.
- **Layout** [mock-up B rows + redesigned groups + decided additions]: Help route → **Phone and data**: phone mode (N113), dead-zone forecast (ST-17), backup (ST-16), **my area for "Near you" (ST-25, Δ117)** → **Language and access**: ST-04, N31 → **Make it work for me**: what he's here for, **"steady me" / "get me going"** (Δ126), levels — see and reset (Δ150) → **Messages and privacy**: ST-06 → **Notifications and SMS**: N32 (incl. encouragement lines on/off, Δ146; supportive messages), ST-09 → **Privacy and data**: S2 (research is ST-10, moved out of joining, Δ029) → **Man Power**: on/off — turning off asks once: keep paused or clear (Δ144) → **Your week in check-ins**: on/off, off by default (Δ162; gated: a clinician and the regulatory adviser sign off before real users) → **Automations**: each of the 15 approved automations with its off switch (C37, Δ050) → **Sessions**: sponsor code (ST-20) → **Phone safety**: ST-21, ST-22, app icon (ST-24) → **My Net and safety plan**: N15, N24 → **Account**: N40, N39, N38, N36 → **About and legal**: N41, contact (ST-27) [P].
- **Components:** C01, C02, C03, C16, C37.
- **Functions:** a row → its screen; switches apply at once (queued offline).
- **States:** offline (on-phone settings work; account settings queue); demo.
- **Data & rules:** his own settings only. Language row copy fix: "Help page shows all five". **Appearance stays light** (a dark theme is a §12.5 stop). The settings audit removes only duplicates (26 Oct). The tour lives in Profile (Δ173), not here.
- **Since 20 Oct:** Δ050, Δ117, Δ126, Δ144, Δ146, Δ150, Δ162.

### N113 · Phone mode [D] — changed
- **Verb:** Foundation. **Who:** the man.
- **From → to:** S1, status-line shortcut → ST-01 on any switch; ST-02.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from X-07.
- **Layout** [inventory]: Help route → Best experience (proposed default) · Offline-ready · Battery saver, each with what he gets and trades → "Help always works, in every mode." (the help card always saved; crisis ticket retry; queued words never dropped; status line) → "Fine-tune" (ST-02).
- **Components:** C03, C10, C16, C15.
- **Functions:** a mode → ST-01 sheet → confirm.
- **States:** current mode marked; offline (applies at once).
- **Data & rules:** his choice; **no longer asked in joining — the default is applied and he changes it here** (Δ029); battery savings expected, not measured.
- **Since 20 Oct:** Δ029.

### ST-01 · Switch mode: what changes [D] — keep
- **Verb:** Foundation. **Who:** the man switching mode.
- **From → to:** N113, ST-03 → N113.
- **Layout** [inventory]: bottom sheet: "You'll get:" / "You'll trade off:" (COPY-UNREVIEWED) → "Help always works, in every mode." → ★"Switch" → "Keep my current mode".
- **Components:** C18, C15, C03.
- **Functions:** Switch → applies.
- **Data & rules:** appears on every switch.

### ST-02 · Fine-tune my mode [P] — keep
- **Verb:** Foundation. **Who:** the man.
- **From → to:** N113 → N113.
- **Layout** [inventory]: Help route → switches: sound, animations, celebrations, pictures, how much to save ahead, when to sync → live trade-off line → "Reset to mode".
- **Components:** C03, C16, C15.
- **Functions:** each switch → applies; trade-off line updates.
- **States:** custom ("Your mix").
- **Data & rules:** nothing here can turn off the help card, ticket retry or status line.

### ST-03 · Low battery: switch to saver? [P] — keep
- **Verb:** Foundation. **Who:** a man whose phone reports low battery.
- **From → to:** anywhere → ST-01 or dismissed.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from X-08.
- **Layout** [inventory]: bottom sheet: "Battery's low. Switch to Battery saver?" + trade-off line → ★"Switch" → "Not now" → "Don't ask again".
- **Components:** C18, C15.
- **Functions:** Switch → ST-01. Help route: the sheet never covers it (inherits the parent screen's C03).
- **States:** browser can't report battery (never shown).
- **Data & rules:** never switches by itself; battery read on the phone only; never on the help card or during a crisis flow.

### ST-04 · Language [D] — changed
- **Verb:** Foundation. **Who:** the man. **One shared language picker; also used in joining** (ON-04 merged here, Δ036); the landing offers language alongside Help and the 18+ tap (Δ001).
- **From → to:** S1, A0 chips, ON-29 → back (re-drawn).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from X-16.
- **Layout** [inventory]: Help route → English, isiZulu, isiXhosa, Setswana, Afrikaans, each with how complete it is ("· EN" where incomplete) → "Help in other languages" note.
- **Components:** C03, C23, C16.
- **Functions:** pick → re-draws; remembered.
- **States:** offline (saved strings).
- **Data & rules:** honest completeness; no machine translation; named human sources only. Part of "Make it work better for me" (Δ150).
- **Since 20 Oct:** Δ001, Δ036, Δ150.

### ST-25 · Pick your area ("Near you") [D] — NEW
- **Verb:** Show up. **Who:** the man, asked the first time it's useful (e.g. events or link-ups near him).
- **From → to:** the first in-app "Near you" list (e.g. N12) or S1 → back.
- **Layout** [Claude layout]: Help route → "Pick your area" (province, then town) → ★"Save" → "Not now" → line saying where the area came from (he picked it).
- **Components:** C03, C14, C15.
- **Functions:** Save → used for "Near you" only; editable here.
- **States:** never set ("Near you" shows the national view).
- **Data & rules:** optional; asked once, when useful; **the notice says where the area came from** (Δ117). No location tracking.
- **Source:** canonical 25 Oct (Δ117).

### N31 · Accessibility and read-aloud [D] — changed
- **Verb:** Foundation. **Who:** the man.
- **From → to:** S1, ON-08, ON-29 → S1.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from X-17; out to X-19.
- **Layout** [inventory, renamed by function (Δ040)]: Help route → **focus mode** → **easier reading** (size, spacing, line length, his font) → high contrast within the brown system → read-aloud (voice, speed) → **calm screen** (no animation, sounds or haptics) → **predictable layout** → **no surprise changes** → captions by default → SASL clips → voice-input settings (X-18) → **next-lesson autoplay** (on Wi-Fi only and not in battery saver by default; he can turn it on anywhere, Δ065) → optional presets (stored on his phone only) → autism supports (Δ053).
- **Components:** C03, C16, C21, C22.
- **Functions:** each → applies at once.
- **States:** no phone voice for his language (honest note); offline.
- **Data & rules:** on the phone; read-aloud on-phone only; WCAG 2.2 AA target; **nothing flashes more than 3 times a second** (Δ040).
- **Since 20 Oct:** Δ040, Δ065.

### ST-05 · Voice input: first-time notice — MERGED into X-18
- One shared voice-input notice (Δ036).

### ST-06 · Messages and privacy [D] — changed
- **Verb:** Back-up. **Who:** the man.
- **From → to:** S1 → ST-07, ST-08, N37.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to MS-09.
- **Layout** [inventory, updated for 25 Oct]: Help route → read receipts (on by default; two-way) → ST-07 → who sees my mood ring (default nobody) → ST-08 → **reaction counts: "Show my counts on new posts" (hidden by default, 25 Oct)** [P; the inventory's "Make my counts private" wording inverted for the 25 Oct default] · per-post control stays on each post [D] → who can send "Can we talk?" (read-only explanation) → "Nobody else reads your DMs" → blocked list (N37).
- **Components:** C03, C16.
- **Functions:** each → applies or opens its screen.
- **States:** offline (queued; honoured on the phone at once).
- **Data & rules:** nothing ever sorted by counts. The inventory's "counts public by default" is superseded (25 Oct; Δ133 applies here too).
- **Since 20 Oct:** Δ133.

### ST-07 · Turn off read receipts? [D] — keep
- **Verb:** Back-up. **Who:** a man switching receipts off.
- **From → to:** ST-06, MS-09 → back.
- **Layout** [inventory]: bottom sheet: "Brothers won't see when you've read their messages. You won't see when they've read yours." → ★"Turn off" → "Keep on".
- **Components:** C18, C15.
- **Functions:** Turn off → "Seen" disappears both ways for him. Help route: the sheet inherits ST-06's (C03).
- **Data & rules:** on by default, two-way; retention a lawyer check [P].

### ST-08 · Who sees my mood ring [D] — changed
- **Verb:** Back-up. **Who:** the man.
- **From → to:** ST-06, MJ-01 → back.
- **Layout** [inventory]: Help route → "Your colour shows how you checked in today." → Nobody (default) / My Net / My crew → preview of what they'd see (**the colour always with a word or face**, Δ200).
- **Components:** C03, C14, C39.
- **Functions:** pick → applies everywhere.
- **States:** no Net or crew yet (greyed, with why).
- **Data & rules:** health-adjacent; shown only to whom he chose; mood colours sit inside the avatar exception (Δ200).
- **Since 20 Oct:** Δ200.

### N32 · Notifications and quiet hours [D] — changed
- **Verb:** Foundation. **Who:** the man. **One shared notification-settings screen** (Δ036).
- **From → to:** S1, ON-19, MS-24 → ST-09.
- **Layout** [inventory + decided]: Help route → per-type switches (Firesides, DMs, Net calls, grootman, bookings, lessons, crew huddles, **crew "missed you" nudges** (Δ048), system) → **quiet hours, pre-picked 22:00–07:00**, per type (Δ069) → **encouragement lines on/off** (the heavy check-in follow-up stays, Δ146) → **supportive messages: opt-in, twice a week** (Δ139) → lock-screen privacy (neutral text only) → batching → push status → SMS reminders (ST-09).
- **Components:** C03, C16, C38.
- **Functions:** each → applies.
- **States:** push not allowed by the phone; push not built (in-app only, labelled); offline.
- **Data & rules:** nothing private on the lock screen; no "about to break" alerts; reminders at times he picks (Δ034); quiet hours on every channel. OPEN: whether a care-thread follow-up may arrive in quiet hours. Encouragement lines are hand-written; the heavy one clinician-signed (UNSIGNED; Δ127).
- **Since 20 Oct:** Δ034, Δ036, Δ048, Δ069, Δ127, Δ139, Δ146.

### ST-09 · SMS reminders [D] — keep
- **Verb:** Foundation. **Who:** the man.
- **From → to:** N32, a booking → back.
- **Layout** [inventory]: Help route → "Add a number for reminders" (off by default) → what the SMS says (neutral) → "Stored encrypted. Never shown to professionals." → "Remove my number" (one tap).
- **Components:** C03, C15, C19.
- **Functions:** add → SMS reminders; remove → one tap, undo toast [P].
- **States:** saved; removed; invalid; offline.
- **Data & rules:** opt-in. The crisis call-back uses its own per-request number, with a one-tap "Use my saved number" (HP-07, 25 Oct).

### S2 · Privacy centre [B] — changed
- **Verb:** Foundation. **Who:** the man.
- **From → to:** S1, A14 "Your data" → ST-10, ST-15, ST-16, ST-17, ST-18, N33, N34, N37, N35, N36.
- **Layout** [mock-up B + decided]: Help route → the consent switches (app experience, crisis features, messages, how you're feeling; research now lives in ST-10) → "Download your data" (N35) → Blocked (N37) → "Delete my account" (N36; copy fix: deletion also wipes the saved help card on the phone, F12) → "Every access to your data is logged…" (N33) → "Map sees province only." → research (ST-10) → today's mood on the map (ST-15) → backup (ST-16) → dead-zone forecast (ST-17) → who can see my details (ST-18) → consent receipts (N34).
- **Components:** C03, C16, C25.
- **Functions:** a switch → receipt [P] and applies on server and phone. Others → their screens.
- **States:** offline (queued; older change never wins); pending changes listed.
- **Data & rules:** stored with wording version; **everything learned about him is his to see, export and delete; no silent training; AI on men's data opt-in, ethics-approved and lawyer-cleared** (Δ010, LOCKED); consent gates data, never help.
- **Since 20 Oct:** Δ010.

### ST-10 · Research: your say [D] — changed
- **Verb:** Proof. **Who:** the man. **The research switch moved here from joining** (Δ029).
- **From → to:** S2, S1 → ST-11, ST-12, ST-13, ST-14, ST-26.
- **Layout** [inventory]: Help route → Tier A (group totals, de-identified; the research switch) → Tier B (a study over time; separate consent → ST-11) [R] → Tier C (interviews; per session → ST-12) [R] → studies he's in, with Leave (ST-13) → "Your data helped" (ST-14) [P] → "Research is never needed to use MCSA or get help."
- **Components:** C03, C16, C25.
- **Functions:** per tier → its consent.
- **States:** no studies open ("…An ethics committee must approve each one first."); offline.
- **Data & rules:** POPIA consent separate from research consent; cells under 10 suppressed, rounded to 5, two-person sign-off; no Man Power for research answers; **his data is his to see, export and delete; AI on men's data only opt-in, ethics-approved and lawyer-cleared** (Δ010).
- **Since 20 Oct:** Δ010, Δ029.

### ST-11 · Join a study (Tier B) [R] — changed
- **Verb:** Proof. **Who:** a man invited to an approved study.
- **From → to:** ST-10 or an invitation → ST-10.
- **Layout** [inventory]: Help route → the study in plain words → what is collected → who sees it (research ID only; a separate custodian holds the link) → how to leave → ethics approval reference → ★"Yes, I'll join" → "No thanks" → read-aloud.
- **Components:** C03, C15, C25, C21.
- **Functions:** Join → receipt. No thanks → never asked again for this study.
- **States:** offline (not shown as joined until confirmed).
- **Data & rules:** random research ID per study; **micro-surveys at most 3 a day in 7-day bursts, quiet hours respected, skip one tap** (Δ140; ST-26). **Whether R9 earns Man Power is for the ethics committee; none until it decides** (Δ018).
- **Since 20 Oct:** Δ018, Δ140.

### ST-12 · Interview or group consent (Tier C) [R] — keep
- **Verb:** Proof. **Who:** a man invited to an interview or focus group.
- **From → to:** an invitation → ST-10.
- **Layout** [inventory]: Help route → date and format → what's recorded → transcripts de-identified and stored in SA → ★"Yes, for this session" → "No thanks".
- **Components:** C03, C15, C25.
- **Functions:** Yes → consent for one session.
- **States:** session passed (closed).
- **Data & rules:** ethics approval first.

### ST-13 · Leave a study [D] — changed
- **Verb:** Proof. **Who:** a man in a study.
- **From → to:** ST-10 → ST-10.
- **Layout** [inventory]: Help route → "From now on, your data stops being used." → honest note on published group totals → ★"Leave" → "Stay".
- **Components:** C20, C03, C15.
- **Functions:** Leave → receipt; the account–research-ID link is destroyed.
- **States:** offline (queued).
- **Data & rules:** **the Leave/Stay confirm stays; study withdrawal is on the protective-confirmation list** (Δ070); no reason, no penalty.
- **Since 20 Oct:** Δ070.

### ST-26 · Research prompt (micro-survey) [D] — NEW
- **Verb:** Proof. **Who:** a man in an approved study that uses short check-in questions (ST-11).
- **From → to:** appears inside the app during a study burst → back to where he was; "Leave this study" → ST-13.
- **Layout** [Claude layout]: bottom sheet: which study is asking (name + "approved by an ethics committee") → one short question → answer control → ★"Send" → "Skip" (one tap, same size) → line: "Skipping changes nothing." → "Leave this study" link.
- **Components:** C18, C15.
- **Functions:** Send → answer saved under his research ID; Skip → closed, no follow-up nag. Help route: the sheet never covers it (inherits the parent screen's C03).
- **States:** offline (answer queued, shown as "not sent yet"); daily limit reached (not shown); quiet hours (not shown).
- **Data & rules:** **at most 3 prompts a day, in 7-day bursts; quiet hours respected; skipping takes one tap; a study may ask the ethics committee for more** (Δ140). Answers go to the study only, under the research ID (ST-11). No Man Power for research answers (ST-10). Question wording comes from each approved study (COPY-UNREVIEWED). Claude proposal, not in the sources: never shown on the help path or a care thread.
- **Since 20 Oct:** Δ140.
- **Source:** canonical 25 Oct (Micro-surveys).

### ST-14 · Your data helped [P] — keep
- **Verb:** Proof. **Who:** a man who took part in research.
- **From → to:** ST-10 → back.
- **Layout** [inventory]: Help route → which studies used his research ID → a plain quarterly findings summary ("you said, we did").
- **Components:** C03, C11, C17.
- **Functions:** he reads.
- **States:** empty.
- **Data & rules:** visible to him only; findings shown only under the disclosure rules.

### ST-15 · Today's mood on the map [D] — changed
- **Verb:** Show up. **Who:** the man.
- **From → to:** S2, or the mood-map notice at his first check-in (MJ-01; ON-17 merged into MJ-01) → back.
- **Layout** [inventory]: Help route → "Your check-ins count in today's anonymous group total on the Majita map." → one switch: "Leave my check-ins off the map" → how it works: national first, a province only with 10+ check-ins that day, counts rounded to 5, his face or dot never shown → **plain line on the hidden state: the mood layer shows after "Not today" on the map** (Δ076).
- **Components:** C03, C16.
- **Functions:** switch → applies (queued offline).
- **States:** offline (queued).
- **Data & rules:** province level only; counted unless he opts out (canonical). **No A/B tests on this screen** (mood screen, Δ011).
- **Since 20 Oct:** Δ011, Δ076.

### ST-16 · Back up my journal and goals [D] — keep
- **Verb:** Foundation. **Who:** the man.
- **From → to:** S1, S2, or a one-time ask in Better Man → back.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to BM-15.
- **Layout** [inventory]: Help route → off by default → the trade-off: "Off: only on this phone. Lose or reset the phone and they're gone." / "On: encrypted copy kept by MCSA, so you can get it back." (draft) → ★"Turn on" → "Keep off".
- **Components:** C03, C15, C16.
- **Functions:** 1. He is asked once, with the trade-off. 2. He can change it here any time.
- **States:** on, syncing; on, offline ("saved on this phone, backs up when you have signal"); turning off (asks whether to delete the backup copy [P]).
- **Data & rules:** the journal is never read by anyone, never used by AI or research, even with backup on; off by default; asked once, with the trade-off shown (canonical).

### ST-17 · Dead-zone forecast [D] — keep
- **Verb:** Foundation. **Who:** the man.
- **From → to:** S1 → back.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from S2, X-09.
- **Layout** [inventory]: Help route → "Your phone learns what time of day your signal usually drops, and saves things just before." → "It uses only your phone's own sync times. No location. It never leaves the phone." → on/off switch.
- **Components:** C03, C16.
- **Functions:** switch on or off.
- **States:** not enough history yet.
- **Data & rules:** on the phone only; operator approved, with a switch and plain explanation (19 Oct).

### ST-18 · Who can see my details [P] — keep
- **Verb:** Back-up. **Who:** the man.
- **From → to:** S2 or PF-07 → a grant's detail, with "Stop sharing".
- **Layout** [inventory]: Help route → each professional he shared details with (N28): what (real name, area, emergency contact), why, since when → "Stop sharing" [D: revoke later] → professional access requests waiting, each with "Allow", "Allow less", "Say no" and "Something feels off" (→ MD-17, staff moderators) [P, Permission Layer].
- **Components:** C03, C16, C15, C25.
- **Functions:** 1. He reviews. 2. He revokes or answers a request. 3. A receipt is issued (N34).
- **States:** none shared; request expired (treated as "no"); offline (decision queued, never shown as approved until confirmed).
- **Data & rules:** shared with that one professional only; a revoke takes effect on the next request. Silence is never consent. Saying no changes nothing in his care, and the pro isn't told why.

### N33 · Access log [P] — changed
- **Verb:** Proof. **Who:** the man.
- **From → to:** S2 → back.
- **Layout** [inventory]: Help route → entries with role, purpose and time (never other men's identities) → a plain explanation.
- **Components:** C03, C16, C17.
- **Functions:** he reads who saw what, when.
- **States:** empty; offline (cached).
- **Data & rules:** drawn from the audit chain. The access log is promised on the built S2 screen [B promise]; the screen itself is proposed. **His data is his: see, export, delete everything learned about him; no silent training** (Δ010, LOCKED).
- **Since 20 Oct:** Δ010.

### N34 · Consent receipts [P] — keep
- **Verb:** Proof. **Who:** the man.
- **From → to:** S2 → ST-19.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from X-25.
- **Layout** [inventory]: Help route → each consent change with date and wording version → pending offline changes → "Download".
- **Components:** C03, C25, C16.
- **Functions:** a receipt → ST-19.
- **States:** pending (offline, not yet confirmed).
- **Data & rules:** receipts are append-only; he can always retrieve his receipts (ECTA s12 "accessible for subsequent reference"; lawyer confirms e-consent counts as writing).

### ST-19 · Receipt detail [P] — keep
- **Verb:** Proof. **Who:** the man.
- **From → to:** N34 → back.
- **Layout** [inventory]: Help route → what he agreed to → the exact wording he saw → when → with whom (MCSA or a named professional) → status (given, changed, withdrawn, expired) → "Download" → "Change this".
- **Components:** C03, C25, C15.
- **Functions:** read, download or change it.
- **States:** withdrawn or expired (shown plainly).
- **Data & rules:** shaped to ISO/IEC TS 27560 parts (Permission Layer spec); downloading warns that the file stays on the phone (as in N35).

### N37 · Blocked list [B] — changed
- **Verb:** Back-up. **Who:** the man. **The one blocked list lives in Settings** (Δ036).
- **From → to:** S2, ST-06 or MS-05 → MS-14 (unblock confirm) → back.
- **Layout** [inventory]: Help route → blocked men by handle → "Unblock" [B] on each.
- **Components:** C03, C16, C13, C17.
- **Functions:** 1. He unblocks. 2. MS-14 confirms what changes [P].
- **States:** empty ("Nobody blocked."); offline (queued).
- **Data & rules:** neither man is told; block works everywhere: posts, replies, reactions, rallies, DMs, Net invites, search (canonical).
- **Since 20 Oct:** Δ036.

### N35 · Download my data [B] — changed
- **Verb:** Proof. **Who:** the man.
- **From → to:** S2 or N36 ("Download your data first") → the file.
- **Layout** [inventory + decided]: Help route → warning: "This file stays on this phone after you log out. Anyone using the phone can open it." [D] → what's included (account, posts, settings, consents, study data while a research link exists) → format → limit notice (5 per hour) [B] → **re-confirm identity (passphrase or passkey)** → ★"Download" (one tap) → **one combined download** (Δ060).
- **Components:** C03, C15, C16.
- **Functions:** 1. He reads the warning. 2. He re-confirms who he is. 3. One tap downloads.
- **States:** preparing; limit reached; wrong passphrase; offline ("Needs signal").
- **Data & rules:** his POPIA s23 access right; **his data is his** (Δ010, LOCKED). **Re-confirm identity, then one tap, then the undo window — the 31 Oct ruling applies this to the download too** (Δ199); what an undo window means for a download is not spelled out — flagged for the operator. On a shared phone, the warning always shows first.
- **Since 20 Oct:** Δ010, Δ060, Δ199.

### ST-20 · Sponsor code [D] — changed
- **Verb:** Step up. **Who:** a man with an employer or sponsor code.
- **From → to:** S1, PF-07 or booking → back.
- **Layout** [inventory]: Help route → code box → "Your sponsor never learns who joined. They only get group totals." → after entry: which sponsor, sessions this year (number per contract, OPEN) → "Remove code".
- **Components:** C03, C15, C16.
- **Functions:** 1. He enters the code. 2. It unlocks that sponsor's free sessions.
- **States:** accepted; not valid; expired; sponsor pool empty (waitlist and the free services directory); offline ("Needs signal").
- **Data & rules:** sponsors see group totals only; cells under 10 hidden; small cohorts get no breakdowns. No code means the general pool (CSR and grants). Crisis help is never limited. Codes are issued by the founders as admins for now. **This is the sponsor session code only; Man Power codes are gone** (Δ186).
- **Since 20 Oct:** Δ186.

### ST-21 · PIN and quick exit [D] — changed
- **Verb:** Foundation. **Who:** the man. **Holds the safety options that left joining** (Δ066).
- **From → to:** S1 → N4 (set or change PIN), the quick-exit target preview (Inventory v2 cites a code for it but has no entry — flagged), ST-22, ST-24.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from ON-09.
- **Layout** [inventory + decided]: Help route → PIN on/off and change → quick exit on/off and "Try it" → **neutral app icon → ST-24** → **leave-no-trace option** [D; exact behaviour not recorded in the sources read] → **duress PIN** [R: off until the clinician and lawyer approve] → **who sees my avatar and striving picks** → "Help never needs your PIN."
- **Components:** C03, C06, C16.
- **Functions:** each row sets or changes its option.
- **States:** offline (all on the phone).
- **Data & rules:** PIN checked on the phone [P]. PIN and quick exit work on every screen except the help card. **Joining offers only quick exit and the PIN (once); icon, leave-no-trace, duress PIN and visibility live here** (Δ066).
- **Since 20 Oct:** Δ066.

### ST-22 · Shared phone check-up [P] — changed
- **Verb:** Foundation. **Who:** a man who shares his phone.
- **From → to:** ST-21 or S1 → each linked setting.
- **Layout** [inventory]: Help route → one checklist, each with its current state and a link: PIN set · quick exit on · **app icon neutral (ST-24)** · **leave-no-trace on** · lock-screen text neutral · walk-out and celebration sound off · the Help tab is labelled "Help" · downloaded files stay on the phone (N35 warning) · log out when you're done; offline data is wiped at log-out · "Is this you, @handle?" appears after the numbers if he raises "I'm not safe" (decided Q10).
- **Components:** C03, C16.
- **Functions:** a row → its setting.
- **States:** all done ("This phone is set up for sharing.").
- **Data & rules:** nothing new stored. Honest limit: a web app can't block screenshots, and anyone holding his unlocked phone can open a browser. Icon and leave-no-trace moved out of joining into Settings (Δ066).
- **Since 20 Oct:** Δ066.

### ST-24 · Choose an app icon [D] — NEW
- **Verb:** Foundation. **Who:** the man.
- **From → to:** ON-01 (install), S1, ST-21 or ST-22 → back.
- **Layout** [Claude layout]: Help route → the MCSA icon and a neutral icon and name, side by side → ★"Use this" → honest line: whether an installed app's icon can change depends on his phone.
- **Components:** C03, C15, C16.
- **Functions:** pick → applied where the phone allows.
- **States:** phone can't change an installed app's icon (says so plainly, and offers the other shared-phone steps in ST-22).
- **Data & rules:** **neutral app icon offered** (Δ029); **moved out of joining into Settings** (Δ066). Not checked: whether an icon change on an installed PWA works on the phones men use — test before promising it.
- **Since 20 Oct:** Δ029, Δ066.
- **Source:** canonical 24 and 25 Oct.

### N39 · Devices and sessions [P] — keep
- **Verb:** Foundation. **Who:** the man.
- **From → to:** S1 → back.
- **Layout** [inventory]: Help route → signed-in devices (coarse, e.g. "Android phone, last used today") → "Sign out everywhere".
- **Components:** C03, C16, C15.
- **Functions:** sign out other devices.
- **States:** offline ("Needs signal").
- **Data & rules:** coarse device info only; /recover already signs out other devices [B].

### N40 · Change passphrase / new recovery codes [P] — changed
- **Verb:** Foundation. **Who:** the man (and staff, on their own accounts).
- **From → to:** S1 → N3 (new codes).
- **Layout** [inventory]: Help route → current passphrase → new passphrase → "Give me five new codes" → codes left.
- **Components:** C03, C15.
- **Functions:** 1. He changes his passphrase or makes new codes. 2. Old codes stop working.
- **States:** wrong current passphrase; offline ("Needs signal"); lost reply (safe regeneration).
- **Data & rules:** the same actions exist today via /recover [B]; in Settings they are proposed. **For staff accounts, a recovery code alone opens the account without the second factor (decision H5, operator's written §12.5 decision)** (Δ197); Claude's noted mitigations (single-use codes, an alert to the other admins, a logged reason) are not decided.
- **Since 20 Oct:** Δ197.

### N41 · About and legal [B] — keep
- **Verb:** Proof. **Who:** anyone signed in.
- **From → to:** S1 → notices; ST-27.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from X-38.
- **Layout** [inventory]: Help route → app version [B] → "MCSA is run by a South African private company, a (Pty) Ltd." (registered name and number blank until confirmed, never invented) [D] → "MCSA is for men 18 and over. Your data is never sold." [D] → "MCSA is not an emergency or medical service." with a link to the help card [D] → "AI never decides anything about a man in pain." [D] → privacy notice, terms, the Information Officer, how to complain to the Information Regulator [P full; contact details unverified until confirmed] → clinical rules status: "Crisis wording is not yet signed by a clinician" while unsigned [D] → demo mode note in the demo [D] → licences → "Contact us" (ST-27).
- **Components:** C03, C16, C26.
- **Functions:** a row → its notice.
- **States:** offline (saved copy).
- **Data & rules:** only true statements; no "hosting in SA" or "12 months" until true. **Build fix:** the built notice "Men's Conference SA NPC runs this app" is wrong and is on the build list. Only an About row was found in code (B is partial). "Replay the tour" is dropped here: the tour lives in Profile (A14).

### ST-27 · Contact us [P] — NEW
- **Verb:** Back-up. **Who:** any signed-in man.
- **From → to:** N41 or S1 → back (sent).
- **Layout** [4 Sep design]: Help route → "Say it to us." → "A person reads every one of these. We answer within two working days, and sooner if it's about safety." → topic chips: "Something's broken" · "A person" · "An idea" · "Something else" → "Tell us what happened…" box → "If you need help right now, don't wait for us." with a pointer to the Help route → "What we can't do here: give medical or legal advice, act on an emergency, or reach someone on your behalf." → ★"Send".
- **Components:** C03, C14, C15, C19.
- **Functions:** Send → a person reads it; confirmation toast.
- **States:** sent; offline (queued, "not sent yet").
- **Data & rules:** answered by a person, not AI. The "two working days" promise needs a staff owner before it ships (OPEN). What "A person" means as a topic (a report about someone?) is not stated in the 4 Sep design — confirm. The 4 Sep design's bottom tabs are the old nav; this list uses C02.
- **Source:** 4 Sep Screens artifact, screen labelled A25 "Contact us" there (4 Sep numbering, not the repo mock-up's A25).

### N38 · Log out [B] — keep
- **Verb:** Foundation. **Who:** the man.
- **From → to:** S1 → A0.
- **Layout** [inventory]: Help route → what is wiped (queued items, keys, settings on this phone, cached posts and messages) and what stays (the help card) → a count of anything not sent yet [P] → ★"Log out" → "Stay".
- **Components:** C03, C15.
- **Functions:** 1. He confirms. 2. The phone is wiped. 3. The help card stays.
- **States:** unsent items ("3 things haven't sent. Logging out deletes them. Wait for signal?") [P]; offline: "Signing you out fully when you have signal"; on the next connection, the server session ends before anything else [D].
- **Data & rules:** offline sign-in state is wiped at log-out [D]; a warm, short goodbye (H14), no guilt.

### N36 · Delete my account [B] — changed
- **Verb:** Foundation. **Who:** the man.
- **From → to:** S2 → N104; ST-23 if the reply is lost; N35 ("Download your data first").
- **Layout** [inventory + decided]: Help route → what goes and what stays, honestly (retention periods UNSIGNED, set with the lawyer) → "Download your data first" → N35 (one combined download, Δ060) → **re-confirm identity (passphrase or passkey)** → ★"Delete" (one tap) → "Keep my account" → **the undo window, with its length (set by the lawyer)**.
- **Components:** C03, C20, C15.
- **Functions:** 1. He reads. 2. He re-confirms who he is. 3. One tap. 4. The server confirms; the undo window starts. 5. The phone is wiped. 6. N104 shows.
- **States:** wrong passphrase; offline ("Needs signal"); lost reply → ST-23.
- **Data & rules:** deletion across all six stores; research links destroyed; **his data is his** (Δ010, LOCKED). **Re-confirm identity, then one tap, then the undo window** (Δ199, 31 Oct; replaces the one-tap-only and 7-day parts of Δ060). **Dropped:** "confirm by typing" (replaced by the re-confirm) and the Man Power balance question (Man Power has no rand value since 29 Oct, Δ186). **Undo window OPEN, the lawyer sets it; the config's 30 days applies until then; the 7-day figure (Δ060) is superseded.** One required confirmation, no extra pressure (H7); leaving is as easy as joining.
- **Since 20 Oct:** Δ010, Δ060, Δ186, Δ199.

### ST-23 · Deletion pending [D] — changed
- **Verb:** Foundation. **Who:** a man whose deletion reply was lost.
- **From → to:** N36 retry or the next app open → N104.
- **Layout** [inventory]: Help route → "Checking whether your delete went through…" → then "Your account is being deleted. This phone has been cleared." → the undo window's end date, once known.
- **Components:** C03, C07.
- **Functions:** 1. The app asks the server whether deletion is pending. 2. If yes, it wipes the phone and says so.
- **States:** still no signal ("We'll check next time you have signal").
- **Data & rules:** nothing kept on the phone after the wipe; decided 17 Oct (Q16). **The undo window applies** (Δ060, Δ199; OPEN, lawyer sets it; the config's 30 days until then); **how he undoes during the window after the phone has been wiped is not specified (OPEN)**.
- **Since 20 Oct:** Δ060, Δ199.

### N104 · Goodbye [D] — changed
- **Verb:** Back-up. **Who:** a man who deleted his account.
- **From → to:** N36 or ST-23 → A0 (or the browser closes).
- **Layout** [inventory + decided]: Help route (/help, no account needed) → a thank-you in the voice ("Thanks for every word you gave the brothers here, mfethu. The door stays open.", draft) → **custom big-ups and a breakdown of his stats — "what you gave" — only if he chooses to see it** (Δ114) → one optional question: "Anything we could do better?" → the honest data list → how to reach help without an account.
- **Components:** C03, C11, C15.
- **Functions:** 1. He reads. 2. He answers or skips the question.
- **States:** offline (answer queued, or dropped if the account is gone [P]).
- **Data & rules:** the optional answer is kept without his identity [P]. No guilt, no "are you sure you want to abandon your brothers?". Honest: deleting everything also removes the saved help card from this phone; /help still works in the browser with no account. Δ114 is written for men and moderators who step back (N106); applying its big-ups and stats to deletion is the skeleton's mapping.
- **Since 20 Oct:** Δ114.

### BM-26 · Awards (in Profile) [D] — moved from §3; renamed
- **Verb:** Grow. **Who:** the man.
- **From → to:** A14 (awards row) → BM-27 (courses), MJ-34 (his huddle's awards), GM-28 (grootman awards).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from BM-28.
- **Layout** [inventory + decided]: Help route → **Courses: vote** (voting period dates OPEN [P]) → **Grootmen: "most likely to…" awards — one for every grootman, no winner; chosen by his mentees and huddle suggesting privately** (Δ184) → **My huddle's awards** (monthly, inside the huddle only, MJ-34) (Δ185) → past course winners [D proposed until the lawyer checks] → line: "Men suggest awards for each other privately; nobody is ranked."
- **Components:** C03, C11, C16.
- **Functions:** a category → its screen.
- **States:** voting closed; no awards running ("Next awards: \<date>"); offline (view only).
- **Data & rules:** **awards and milestones live in Profile** (Δ087). **Pro awards are staff-only, folded into staff thanks** (Δ170; HPCSA testimonial risk), so no pro category here. Rewards still include awards (Δ007; rand value and donations superseded 29 Oct).
- **Since 20 Oct:** Δ007, Δ087, Δ170, Δ184, Δ185.

### BM-27 · Cast a vote [P] — moved from §3
- **Verb:** Grow. **Who:** the man. **Course awards only** (grootman awards are now "most likely to", Δ184; pro awards are staff-only, Δ170).
- **From → to:** BM-26 → BM-28.
- **Layout** [inventory]: Help route → nominee courses, in random or alphabetical order (never by popularity) [P] → one vote per period [P; rules OPEN] → optional one-line reason [P] → ★"Vote".
- **Components:** C03, C16, C15.
- **Functions:** 1. He picks one course. 2. He confirms.
- **States:** already voted (change vote until close) [P]; needs signal; eligibility not met (rule OPEN).
- **Data & rules:** votes are secret; no tallies shown to men [P]; a reason line is pre-sorted like any post [P]; no Man Power for voting. Awards live in Profile (Δ087). Huddle awards are suggested privately in MJ-35, not voted here (Δ185).
- **Since 20 Oct:** Δ087, Δ170, Δ184, Δ185.

### BM-28 · Vote saved and results [P] — moved from §3
- **Verb:** Grow. **Who:** the man.
- **From → to:** BM-27 → BM-26.
- **Layout** [inventory]: Help route → "Vote saved. Results at the conference." [P] → after close: the winning course per category.
- **Components:** C03, C19, C11.
- **Functions:** back → BM-26.
- **States:** offline (vote queued, "not sent yet").
- **Data & rules:** no counts shown; no ranking lists beyond the winner per category [P]. **No grootman winners** ("most likely to" awards have none, Δ184); **no pro winners in the app** (staff-only, Δ170); huddle awards stay inside the huddle (Δ185). Awards live in Profile (Δ087).
- **Since 20 Oct:** Δ087, Δ170, Δ184, Δ185.


## §7 · Grootman (mentor) journey

_54 entries._

### GM-01 · Become a grootman [P] — changed
- **Verb:** Foundation. **Who:** a signed-in member who wants to mentor; or someone who tapped the staff-paths link.
- **From → to:** A1 (from the small A0 link "Joining as a grootman, pro or moderator?", Δ156), a Profile or Settings row "Become a grootman", or GM-49 → GM-02; "Not now" → back.
- **Layout** [inventory; §12.6 proposal]: Help route → what a grootman is: an older brother who listens, shares his story and points to help → what a grootman is not: a counsellor, a professional or a crisis line → what it asks: training, an agreement, regular check-ins with the coordinator → "It's a paid role" line [D], amount shown as not yet set (OPEN) → **"Rise by lifting others"** (grootman goal, Δ165) → ★"Apply" → "Not now".
- **Components:** C03, C11, C15.
- **Functions:** Apply → GM-02; Not now → back.
- **States:** entry hidden if he does not meet the threshold (threshold OPEN); offline: readable, Apply needs signal (N80); demo: labelled demo.
- **Data & rules:** nothing stored until he applies. **A man in a hard moment never faces a role choice; the role paths sit behind a small link** (Δ156). **Pay-it-forward: a man who was helped can later apply** (Δ165; GM-49). Who may apply (time active, lived experience) is OPEN. Grootman rules are a §12.6 design stop.
- **Since 20 Oct:** Δ156, Δ165.

### GM-49 · Become a grootman later (pay-it-forward card) [D] — NEW
- **Verb:** Grow. **Who:** a man who was helped (e.g. a grootman pairing that ended well).
- **From → to:** shown once, inline, at a good moment (the canonical example: after a pairing ends well; Claude proposal: on A25 "My grootman" when the pairing has ended well) → GM-01; "Not for me" → dismissed for good.
- **Layout** [Claude layout; §12.6 proposal]: one card: "Rise by lifting others. One day you could be a grootman for another brother." (COPY-UNREVIEWED) → "Tell me more" → "Not for me" (same size). (Help route: the host screen's C03, unchanged.)
- **Components:** C35, C15.
- **Functions:** Tell me more → GM-01; Not for me → never shown again. Help route: the card sits inside a screen that already has C03.
- **States:** dismissed (never shown again); offline (shown from saved copy; GM-01 is readable offline).
- **Data & rules:** **shown gently, once, easy to dismiss** (Δ165). Never on the help path, a care thread or after a heavy check-in [Claude proposal, matching the tour's "never" list, Δ173]. Nothing about why he was helped is used or shown.
- **Since 20 Oct:** Δ165.
- **Source:** canonical 27 Oct (goals by role).

### GM-02 · Grootman application [P] — changed
- **Verb:** Foundation. **Who:** an applying member.
- **From → to:** GM-01 or GM-03 → GM-04.
- **Layout** [inventory + decided order; §12.6 proposal]: Help route → **"What we check and why" notice with "I agree"** (first step of the grootman path, Δ157) → why he wants to mentor (short text) → languages he speaks → province (province level only) → themes he knows (money and hustle, fatherhood and relationships, body and fitness, skills and purpose) → when he is free each week → "We never ask about your health here" → ★"Submit" → "Save draft".
- **Components:** C03, C15, C14, C22.
- **Functions:** 1. He agrees to the screening notice. 2. He fills the form; the draft saves on the phone. 3. Submit sends it to the coordinator (GM-37). 4. He lands on GM-04.
- **States:** empty; draft saved; offline: "Saved on this phone, not sent yet"; error: what happened, is it safe, what next; demo.
- **Data & rules:** application in the operational store; seen by the coordinator (founders) only. Nothing clinical is asked (Grootman spec G1). Voice input allowed, with the one-line notice the first time (X-18). **Path order: notice and agree → screening → role consents → customisation; the lawyer confirms the legal basis for screening** (Δ157).
- **Since 20 Oct:** Δ157.

### GM-03 · Invitation from the coordinator [P] — keep
- **Verb:** Foundation. **Who:** a member the coordinator invites.
- **From → to:** a neutral notification ("You have a message from MCSA") → GM-02 prefilled, or a polite decline.
- **Layout** [inventory; §12.6 proposal]: Help route → "The MCSA team thinks you'd make a good grootman" → what the role is and is not (as GM-01) → ★"Tell me more and apply" → "Not for me".
- **Components:** C03, C11, C15.
- **Functions:** apply → GM-02; decline → silent and final until he applies himself.
- **States:** expired invite (expiry OPEN); offline; demo.
- **Data & rules:** the invite and his answer are stored with the coordinator; nobody else is told. No pressure copy; "Not for me" carries no penalty.

### GM-04 · Application status [P] — changed
- **Verb:** Foundation. **Who:** an applicant.
- **From → to:** GM-02 → GM-05, GM-06 or a closed state.
- **Layout** [inventory + decided; §12.6 proposal]: Help route → **a warm line on how glad we are he applied, and exactly what he's waiting for: which check, and what happens next** (Δ158) → timeline: applied · being reviewed · interview booked · checks in progress · approved to train · not this time (short reason and "you can apply again after …", period OPEN) · on hold (grootman waitlist) → **while he waits: he uses the men's side as a member** (Δ158).
- **Components:** C03, C16, C11.
- **Functions:** a step needing him → GM-05; approval → GM-06. Each step change sends a neutral notification.
- **States:** each timeline state above; offline: last known status with "as of" time; demo.
- **Data & rules:** status and the coordinator's note (he sees the reason line only). Every decision is made by a person with a written note (Grootman spec G2).
- **Since 20 Oct:** Δ158.

### GM-05 · Vetting steps [P] — keep
- **Verb:** Foundation. **Who:** an applicant in review.
- **From → to:** GM-04 → GM-04.
- **Layout** [inventory; §12.6 proposal]: Help route → ID check (upload, kept encrypted) → references or vouching from members (handles, with their yes) → interview booking with a coordinator (pick a time) → background check step, shown as "Pending legal advice" until the lawyer decides → progress for each step.
- **Components:** C03, C16, C15.
- **Functions:** each step → completes it; the coordinator records the outcome per step; all done → GM-04 shows "approved to train" or "not this time".
- **States:** step pending / done / needs redoing; upload failed; offline: uploads need signal (N80); demo uses synthetic documents.
- **Data & rules:** ID and references in the operational store, encrypted; seen by the coordinator only; retention OPEN (lawyer). Whether police clearance or other checks apply is **[LAWYER] OPEN**. No face matching; a person compares the ID.

### GM-06 · Grootman notice and agreement (role consents) [P] — changed
- **Verb:** Foundation. **Who:** an applicant approved to train.
- **From → to:** GM-04 → X-37 (customisation) → N54.
- **Layout** [inventory; §12.6 proposal]: Help route → **shared purpose line: "We lift men, so men can lift each other, and South Africa rises with them."** (Δ166) → notice (acknowledged, not "consent"): what is recorded about him, who can see it, how long (OPEN), his rights, how to complain to the Information Regulator → code of conduct on peer-support values: voluntary, mutual, honest, led by the man → grootman rules summary (GM-27) → "I've read the notice" and "I agree to the code" as two separate ticks → **optional consents he can decline, each off by default, including "Join Flexes (team board)" (as X-36)** → ★"Sign".
- **Components:** C03, C11, C21, C25, C15.
- **Functions:** 1. He reads each card (read-aloud). 2. He ticks and signs. 3. The signed version is recorded. 4. Training opens (N54).
- **States:** new wording version (re-acknowledge at next sign-in); offline: readable, signing needs signal; demo.
- **Data & rules:** acknowledgement recorded with the exact wording version. Notice is not consent (Staff Trust rule 3). Wording COPY-UNREVIEWED until the lawyer reads it. **This is the "role consents" step, after screening; customisation follows** (Δ157) — which screen holds a grootman's customisation is not specified. Whether a second sign-in factor is required for grootmen is OPEN.
- **Since 20 Oct:** Δ157, Δ166.

### N54 · Grootman onboarding and training [P] — changed
- **Verb:** Foundation. **Who:** a grootman in training.
- **From → to:** GM-06 → GM-07 → GM-08 → GM-09.
- **Layout** [inventory; §12.6 proposal]: Help route → **shared purpose line heads the screen** (Δ166) → module list with done ticks: boundaries; recognising distress and handing it on; safe messaging; QPR; GBV awareness (help first, never perpetrator-framed); POPIA basics; the platform rules; co-signing goals; guiding a crew huddle → total time (hours OPEN; the US 40–60 hours is a reference, not a decision) → "Download for offline" → "Ask the coordinator".
- **Components:** C03, C16, C15.
- **Functions:** a module → GM-07; all done → GM-08.
- **States:** not started; in progress; all done; downloaded; offline (downloaded modules work); demo.
- **Data & rules:** completion records seen by him and the coordinator. No men are matched to him until training and the check are complete (Grootman spec G3). Training content needs clinician sign-off (OPEN).
- **Since 20 Oct:** Δ166.

### GM-07 · Training module [P] — keep
- **Verb:** Foundation. **Who:** a grootman in training.
- **From → to:** N54 → N54.
- **Layout** [inventory]: Help route → title → steps → read-aloud → captions or transcript → "Try this" scenario → Back / Next → ★"Mark done".
- **Components:** C03, C21, C15.
- **Functions:** steps → Mark done → N54.
- **States:** loading; downloaded; not downloaded and offline ("Needs signal, or download it when you have Wi-Fi"); demo.
- **Data & rules:** progress only; low data; audio-first option.

### GM-08 · Training check [P] — keep
- **Verb:** Foundation. **Who:** a grootman who finished the modules.
- **From → to:** N54 → GM-09, or back to N54 with feedback.
- **Layout** [inventory]: Help route → scenario questions in his own words (e.g. "A brother says he can't go on. What do you do?"; copy clinician-UNSIGNED) → ★"Submit" → "A coordinator reads this".
- **Components:** C03, C15, C22.
- **Functions:** Submit → a coordinator reviews (GM-39) → pass → GM-09; not yet → feedback and the modules to redo.
- **States:** submitted / in review / passed / not yet; offline queue; demo.
- **Data & rules:** answers seen by the coordinator only. Completion is assessed by a person, not a checkbox. **No AI marks it.**

### GM-09 · You're a grootman [P] — keep
- **Verb:** Foundation. **Who:** a newly active grootman.
- **From → to:** GM-08 → N52.
- **Layout** [inventory]: Help route → warm welcome → what happens next (the coordinator suggests men to him) → his status "Active" → GM-27 rules link → ★"Go to my grootman home".
- **Components:** C03, C41, C15.
- **Functions:** status becomes active; added to the matching pool; → N52.
- **States:** active; on the grootman waitlist if no men need matching yet.
- **Data & rules:** status flag (applied / active / paused) set only by the coordinator. A grootman should feel like one of the guys; no staff-style badge in Firesides (to confirm: OPEN).

### N52 · Grootman home [P] — changed
- **Verb:** Back-up. **Who:** an active grootman.
- **From → to:** Profile → "Grootman" entry; GM-09 → GM-10, GM-11, GM-15, GM-17, GM-18, GM-19, GM-25, GM-27 to GM-31, GM-34, GM-48.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from GM-32; out to GM-16, GM-28, GM-29, GM-30.
- **Layout** [inventory + decided; §12.6 proposal]: Help route → status line: active / on a break / paused → my men: count against his cap ("N of 3", **cap starts at 3 in config, the coordinator can change it per grootman**, Δ210) → next check-ins → new match suggestions → co-sign requests waiting → crews I guide and the next huddle time → rally words waiting (only when on duty) → shoutouts to give or received (N102, N103) → **support line after a hard case closes, and a weekly thank-you** (Δ128) → "Talk to the coordinator".
- **Components:** C03, C11, C16, C17.
- **Functions:** each card → its screen. **Mentee items also show on his own Today card under "Your mentees"** (C33, Δ061).
- **States:** empty ("No men matched yet. The coordinator will suggest someone."); caseload full; on a break; paused; offline (last saved view, "as of" time); loading; demo.
- **Data & rules:** shows only what each man chose to share with him; no check-ins, journal, tickets or clinical data. No grootman route reaches a staff page. No counts that rank grootmen. Δ128 is written for staff; applying it to grootmen is the skeleton's mapping.
- **Since 20 Oct:** Δ061, Δ128, Δ210.

### GM-10 · Match suggestion [D] — changed
- **Verb:** Back-up. **Who:** a grootman the coordinator suggests to a man.
- **From → to:** N52 card or notification → GM-11 (accepted) or N52.
- **Layout** [inventory + decided; §12.6 proposal]: Help route → the man's handle, languages, province and the theme he wants help with (only what he chose to share) → **"Matched on: language, area, theme"** (from the coordinator's match note, Δ108) → "Can you take him on?" ★"Yes" / "Not right now" → his caseload against the cap.
- **Components:** C03, C11, C15.
- **Functions:** 1. The coordinator suggests. 2. The grootman says yes or not right now. 3. The man also says yes, no, or "ask for someone else". 4. Both yes → messaging opens (GM-12).
- **States:** waiting for the man; man said yes (matched); man declined or asked for another (GM-32 notice, no reason shown); suggestion withdrawn; cap reached (Yes disabled); offline.
- **Data & rules:** nothing about why the man asked for a grootman is shown (Grootman spec G5). Coordinator suggests, the man agrees (operator, 29 Sept); both agree before messaging. **The match note is pre-filled, editable, and the coordinator decides** (Δ108; GM-40). Cap: 3 to start (Δ210).
- **Since 20 Oct:** Δ108, Δ210.

### GM-11 · My men [P] — changed
- **Verb:** Back-up. **Who:** a grootman with matches.
- **From → to:** N52 → N53, GM-12, GM-47.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from GM-10.
- **Layout** [inventory + decided; §12.6 proposal]: Help route → one row per man: handle, "together since", last message time, next check-in, **active tasks he set (GM-47)**, **"asked for a weekly check-in" when the man started a course or Plan** (Δ135) → "Message" → "View".
- **Components:** C03, C16, C17.
- **Functions:** a man → N53 or GM-12.
- **States:** empty; one or more; a man paused the pairing; offline (cached list).
- **Data & rules:** no mood, check-ins or posts beyond what the man shares; list order by next check-in, never by activity. **Tasks are active only once he accepts; he can decline or drop any time; grootman tasks are non-clinical** (Δ014). **For a weekly check-in the grootman sees only that he started and his ticks** (Δ135). Man Power for tasks: the 24 Oct "fixed by task type" model is superseded; a confirmed real-life action now counts once a day like any other (Δ123), only if the man has Man Power on.
- **Since 20 Oct:** Δ014, Δ123, Δ135.

### N53 · Mentee view (limited) [P] — changed
- **Verb:** Back-up. **Who:** a grootman looking at one of his men.
- **From → to:** GM-11 → GM-12, GM-13, GM-47, GM-23 ("I'm worried about him"), GM-22.
- **Layout** [inventory; §12.6 proposal]: Help route → handle, languages, province → what he chose to share (goals he shared, wins, his mood colour only if he shares it with his Net and the grootman is in it) → goals he co-signs → check-in schedule → "Message" · "Plan a check-in" · "Set a task" · "I'm worried about him" → "Ask the coordinator for help".
- **Components:** C03, C11, C15, C13.
- **Functions:** each button → its screen.
- **States:** nothing shared yet; offline (cached); man ended the pairing (read-only, then gone).
- **Data & rules:** derived from the man's own sharing choices; never his journal, check-ins, tickets or clinical notes. A grootman joins a man's Net only if both consent. **A supervisor may read their conversation only after a report or safety concern, with the read logged and the man told** (Δ025, Δ210).
- **Since 20 Oct:** Δ025, Δ210.

### GM-12 · Mentee conversation [D] — changed
- **Verb:** Back-up. **Who:** a grootman and his matched man.
- **From → to:** GM-11, N53, A25 (the man's side) or a notification → GM-13, GM-47, GM-23, GM-25.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from GM-14, GM-22; out to GM-14.
- **Layout** [inventory + decided; §12.6 proposal]: Help route → header: handle and "Your grootman match" (never the room name) → messages with sent / delivered / seen (read receipts on by default, two-way) → full sticker set → composer (text, voice input) → Report, Block, "I'm worried about him" → a quiet line: "If tonight is heavy, Help is one tap away" (copy clinician-UNSIGNED).
- **Components:** C03, C04, C12, C15, C22, C07.
- **Functions:** send or queue offline; delete any time; edit in a short window (window OPEN). **Either can write first once both agreed; the grootman may message first within a pairing** (Δ210).
- **States:** empty ("Say hello"); sending; "not sent yet" offline; failed with text kept; blocked; pairing ended (read-only); demo.
- **Data & rules:** private between the two; edit history staff moderators only (canonical, 19 Oct) — whether that access fits "no routine reading" of mentor conversations is OPEN. **The old OPEN conflict is settled: a supervisor reads mentor conversations only after a report or a safety concern, logged, and the mentee is told; no routine reading** (Δ025; re-accepted 31 Oct, Δ210). No AI processing; never mined for research. Block, report and "worried" all apply.
- **Since 20 Oct:** Δ025, Δ210.

### GM-13 · Plan a check-in [P] — keep
- **Verb:** Back-up. **Who:** a grootman or his man.
- **From → to:** N53 or GM-12 → GM-12.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to GM-14.
- **Layout** [inventory]: Help route → propose a day and time ("Thursday works") → mode: message now; voice call later [R] → reminder opt-in → ★"Send".
- **Components:** C03, C15, C46.
- **Functions:** 1. One proposes a time. 2. The other accepts or suggests another. 3. Both get a neutral reminder if they chose one.
- **States:** proposed / accepted / moved / missed (no penalty, no guilt copy); offline queue.
- **Data & rules:** schedule metadata only. The build's bookings are for verified experts only; this needs its own simple schedule (Grootman spec). Quiet hours apply.

### GM-47 · Set a task (grootman) [D] — NEW
- **Verb:** Back-up. **Who:** a grootman setting one of his men a real-life task.
- **From → to:** N53, GM-11 or GM-12 → GM-12 (the task arrives as a card the man accepts or declines).
- **Layout** [Claude layout on the decided rules; the duty is §12.6-approved (24 Oct); the form details (25 Oct) are a §12.6 proposal]: Help route → **task type, picked from a fixed non-clinical list** → **a short personal line** (checked like any message) → when (optional) → line: "He decides. It's only active once he accepts, and he can drop it any time." → ★"Send to him".
- **Components:** C03, C14, C15.
- **Functions:** Send → the man sees it and accepts or declines; when done, **the setter or a co-signer confirms; staff can confirm after a wait (wait OPEN)** (Δ014).
- **States:** sent; accepted; declined (no reason, no penalty); done and confirmed; offline (queued).
- **Data & rules:** **grootman tasks are non-clinical only: no health, medication, diagnosis or therapy instructions; reportable like any content** (Δ014). **A finished task reaches the grootman only if the man ticks a separate "let him know"** (Δ061). Man Power: the 24 Oct per-task amounts are superseded; a confirmed real-life action counts once a day like any other, only if he has Man Power on (Δ123). The fixed task-type list is not yet written (OPEN).
- **Since 20 Oct:** Δ014, Δ061, Δ123.
- **Source:** canonical 24 Oct (tasks) and 25 Oct (Man Power model); Δ061 (grootman items).

### GM-14 · Voice call [R] — keep
- **Verb:** Back-up. **Who:** a grootman and his man.
- **From → to:** GM-13 or GM-12 → GM-12.
- **Layout** [inventory]: Help route → call, mute, end → no phone numbers exchanged → data use shown.
- **Components:** C03, C15.
- **Functions:** one calls in the app; the other answers or declines.
- **States:** weak signal; failed; declined.
- **Data & rules:** not recorded or transcribed (Grootman spec G7). Calls come later; a call provider is a new-dependency stop (§12.3).

### GM-15 · Crews I guide [D] — keep
- **Verb:** Back-up. **Who:** a grootman chosen as a crew's guide or backup.
- **From → to:** N52 → N89 (crew page) or GM-16.
- **Layout** [inventory]: Help route → each crew: name, theme, language, weekly huddle time, role (guide or backup) → "Open huddle".
- **Components:** C03, C16, C15.
- **Functions:** a crew → N89 or GM-16.
- **States:** none yet; sensitive-theme crew marked; offline (cached).
- **Data & rules:** crew membership is operational data; sensitive themes are marked and never shown on profiles unless the man chooses. The crew chooses its guide model: trained member rotating with a grootman as backup, always a grootman, or self-run (Brotherhood §9).

### GM-16 · Crew huddle: guide view [D] — changed
- **Verb:** Back-up. **Who:** the grootman guiding a huddle (or the backup, when the guide is away).
- **From → to:** GM-15 or N52 → N89, GM-17 (crew reports).
- **Layout** [inventory + decided]: Help route → the three opening questions ("How was your week?", "One win?", "What's your next small step?") → **crew-goal check-in (MJ-33; done ticks only, never "not yet")** → text chat, stickers (gentle set in sensitive crews), Respect and Solidarity → charter link → "Close the huddle" with a short close → report on screen.
- **Components:** C03, C12, C15, C32.
- **Functions:** 1. He opens the huddle at the set time. 2. He keeps it to the charter. 3. Heavy words go through the rule-based pre-sort to the human queue. 4. He closes it.
- **States:** not started; live; ended; low turnout; **guide away: the grootman backup opens it; if he's away too, the next member on the rota does; the crew sees who in advance** (Δ086); offline (text queues); demo.
- **Data & rules:** crew-only messages; no crew-level numbers leave the crew. **Crew challenges became shared crew goals, with no winner and no Man Power; Fireside challenges are the only competition** (Δ131). Text only for the demo; audio later with the guide present and a note that spoken words aren't checked. No rallies inside a crew. Never a counsellor.
- **Since 20 Oct:** Δ086, Δ131.

### GM-17 · Crew reports (guide view) [P] — changed
- **Verb:** Back-up. **Who:** a crew guide.
- **From → to:** GM-16 or N52 → MS-01 ("Talk to the person"), or passed to a staff moderator.
- **Layout** [inventory + decided; §12.6 proposal]: Help route → reports from his crew (message, reason, time) → "Talk to the person" → "Pass to a staff moderator".
- **Components:** C03, C16, C15.
- **Functions:** **"Talk to the person" opens a "Can we talk?" request (MS-01); the report stays confidential** (Δ105). Pass on → the staff moderator queue.
- **States:** none; open; passed on; offline.
- **Data & rules:** reports from his own crew only (guide and moderators see reports, not the crew). He cannot remove, time out or ban. Worried flags never come to him; they go to the on-call rota.
- **Since 20 Oct:** Δ105.

### GM-18 · Rally words waiting (grootman on duty) [D] — keep
- **Verb:** Back-up. **Who:** a trained grootman on duty when no moderator is on shift.
- **From → to:** N52 card → A12 rally moment.
- **Layout** [inventory; §12.6 proposal]: Help route → the request card first (author's yes recorded, time waiting) → then the words review: words "In review" → "Keep to stickers" (pre-picked) · "Open words" [P: the moderator rally rule, Q46/MD-12, applied to grootmen].
- **Components:** C03, C44, C15.
- **Functions:** he opens words or keeps stickers only; each choice is logged.
- **States:** none; waiting; auto-opened after the set wait (time OPEN), shown to him as "Opened without review"; offline.
- **Data & rules:** rally posts only; no distress queue. Approved in principle (Interaction Audit Q10); never in the sensitive room; grootman words show at once. Needs a grootman role in code (Audit N5) and the §12.6 rules.

### GM-19 · Co-sign requests [P] — keep
- **Verb:** Back-up. **Who:** a grootman picked as co-signer.
- **From → to:** N52 card or a neutral notification → N117.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from GM-21; out to GM-22.
- **Layout** [inventory]: Help route → tabs "Waiting" and "Co-signed" → list: man's handle, goal title, date asked, "Open".
- **Components:** C03, C14, C16, C17.
- **Functions:** Open → N117.
- **States:** empty; waiting; window ending soon (window OPEN); offline.
- **Data & rules:** only the goal and the progress the man chooses to share. Co-signing is one grootman duty to add to the §12.6 rules.

### N117 · Co-sign request (co-signer's view) [D] — changed
- **Same screen as N117 in §3.** In §7: from GM-19 → GM-22 (co-signed), GM-20 (suggest a tweak) or GM-21 (step aside). Help route: as §3 (C03). Man Power: a co-signer's confirmation of a real-life action counts once a day, only if the man has Man Power on (Δ123).
- **Since 20 Oct:** Δ123.

### GM-20 · Suggest a tweak [D] — keep
- **Verb:** Back-up. **Who:** a co-signing grootman.
- **From → to:** N117 → N117.
- **Layout** [inventory]: Help route → one-line text box → ★"Send" → "He decides whether to change it."
- **Components:** C03, C15.
- **Functions:** Send → the man sees it and accepts or keeps his goal.
- **States:** sending; queued offline; sent.
- **Data & rules:** the line is kept with the goal; one line only (Better Man §3.2).

### GM-21 · I can't co-sign this one [P] — keep
- **Verb:** Back-up. **Who:** a co-signer stepping aside.
- **From → to:** N117 → GM-19.
- **Layout** [inventory]: Help route → optional reason chips (too busy, not my area, other) → "The goal carries on. He'll be offered another co-signer." → ★"Confirm".
- **Components:** C03, C14, C15.
- **Functions:** confirm → the man is offered another co-signer; his goal continues.
- **States:** confirmed; offline queue.
- **Data & rules:** the reason stays with the coordinator, not shown to the man. Not a decline of the goal; nothing blocks the man.

### GM-22 · Co-signed goal progress [P] — keep
- **Verb:** Back-up. **Who:** a grootman who co-signed.
- **From → to:** GM-19 or N53 → GM-12.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N117.
- **Layout** [inventory]: Help route → goal → steps ticked → target date → shared reflection (if he shares) → "Send a word of respect".
- **Components:** C03, C11, C15.
- **Functions:** follow progress; encouragement → GM-12.
- **States:** in progress; paused by the man (no "you failed" copy); done; nothing shared.
- **Data & rules:** shared progress only; no comparison with other men; no streaks.

### GM-23 · "I'm worried about him" (grootman) [D] — keep
- **Verb:** Step up. **Who:** a grootman worried about one of his men or any man.
- **From → to:** GM-12, N53, a post or a crew huddle → GM-24; GM-25 ("If he may be in danger right now").
- **Layout** [inventory]: Help route → "This goes to a trained MCSA professional, not a report" (copy clinician-UNSIGNED) → optional short note → "If he may be in danger right now" → GM-25 → ★"Send".
- **Components:** C03, C15, C22.
- **Functions:** Send → the on-call professional rota (PR-11); a clinician does any check-in, through the ask-first notice.
- **States:** sending; queued offline ("not sent yet"); sent; rate limit reached (limit OPEN).
- **Data & rules:** the man is never told who pressed it; staff moderators see only that a flag exists. A flag is care, not punishment; rate-limited. No AI on this path.

### GM-24 · Worried flag sent [D] — keep
- **Verb:** Step up. **Who:** the grootman who flagged.
- **From → to:** GM-23 → GM-26 or back; GM-30 ("Look after yourself too").
- **Layout** [inventory]: Help route → "Someone will look" → the help numbers he can share (C29, from the verified numbers list) → "Look after yourself too" → GM-30.
- **Components:** C03, C19, C29.
- **Functions:** he sees what happens next; he gets no clinical detail later.
- **States:** sent; offline ("Saved on this phone, sends when you have signal").
- **Data & rules:** no outcome details are sent back to him. A hand-off is never shown as sent while offline (Grootman spec X2).

### GM-25 · If he's in danger: hand-off card [P] — changed
- **Verb:** Step up. **Who:** a grootman whose man sounds unsafe.
- **From → to:** GM-12, GM-23 or N52 → his man's Help (A7, via the pre-filled message) or GM-23; afterwards GM-26.
- **Layout** [inventory + decided 25 Oct; §12.6 proposal]: Help route → "You don't carry this alone" → **step 1: a pre-filled message to him pointing to Help ("Tap Help, then I'm not safe"), sent with one tap** (Δ061; his own request opens a care thread at once) → step 2: if he won't or can't, press "I'm worried about him" (GM-23) → step 3: if life is in danger now, the emergency numbers (C29, from the verified numbers list) → "MCSA can't send help unless he says where he is."
- **Components:** C03, C15, C29.
- **Functions:** send the pre-filled message (one tap); → GM-23; a professional takes over; GM-26 offers support after.
- **States:** offline: numbers still shown, message queued ("not sent yet"); demo: labelled.
- **Data & rules:** nothing about the man is recorded by this card. The grootman never acts as a clinician and is never on the crisis path. No AI. **The pre-filled message must be clinician-signed; until then all hand-off wording is clinician-UNSIGNED** (Δ061).
- **Since 20 Oct:** Δ061.

### GM-26 · After a hand-off: support offer [P] — changed
- **Verb:** Back-up. **Who:** a grootman after a hard moment.
- **From → to:** GM-24 or GM-25 → GM-30.
- **Layout** [inventory + decided]: Help route → "That was heavy. Want to talk it through?" → "Talk to the coordinator" → **the outside confidential support line (by label)** → "Not now" (same size).
- **Components:** C03, C15.
- **Functions:** accept → the coordinator contacts him; skip → nothing follows.
- **States:** offered; accepted; skipped.
- **Data & rules:** requests go to the coordinator only; use of the outside line is never reported to managers. Never pressure; no details of the man's care are shared. **Optional only: no forced or single-session debriefs (NICE NG116); the monthly opt-in reflective round is in the grootman huddle (GM-48)** (Δ154). The inventory's name "debrief" is changed here to "support offer" to match that rule [Claude wording; confirm].
- **Since 20 Oct:** Δ154.

### GM-27 · Grootman rules [P] — changed
- **Verb:** Foundation. **Who:** every grootman and applicant.
- **From → to:** GM-06, GM-09, N52 → back; GM-31 (what's recorded about me).
- **Layout** [inventory, updated with later decisions]: Help route → status line: "Grootman rules: still a §12.6 design stop." → **decided:** not a professional, never on the crisis path · either can message first once both agree to the match (Δ210) · block, report and "I'm worried about him" apply · caseload cap set by the coordinator, **3 to start** (Δ210) · the man can "ask for another" with no reason · co-sign without editing or blocking a goal · **non-clinical tasks only, active once he accepts** (Δ014) · **he may pause or end a pairing; the coordinator hands the man over first** (Δ061) · **a supervisor reads mentor conversations only after a report or safety concern, logged, the man told** (Δ025) · **a report pauses his whole role while it's reviewed** (Δ106; safeguarding to confirm) · paid ("All paid") → **OPEN:** background checks, training hours, messaging hours, pay rates and funding, the task-type list → roadmap [R]: voice calls; a metadata-only AI helper (AI stays off until legally cleared).
- **Components:** C03, C11, C16.
- **Functions:** changes need a fresh acknowledgement.
- **States:** current version; changed ("What changed" summary).
- **Data & rules:** acknowledgement record only. Do not weaken. Anything not listed as decided stays OPEN until the operator approves the §12.6 rules.
- **Since 20 Oct:** Δ014, Δ025, Δ061, Δ106, Δ210.

### GM-28 · Grootman awards ("most likely to") [P] — changed
- **Verb:** Grow. **Who:** a grootman; also his mentees and huddle, who suggest.
- **From → to:** a notification, N52 or BM-26 → back; MJ-35 (where men suggest an award privately).
- **Layout** [decided 29 Oct; §12.6 proposal]: Help route → **his "most likely to…" award** (e.g. "Most likely to ball hard", operator's example) → line: "Every grootman gets one. There's no winner." → how it's chosen: his mentees and huddle privately suggest from a suggested list; the best fit is given.
- **Components:** C03, C11, C40.
- **Functions:** Share → only by his tap (C40) [P: the huddle-award sharing rule applied to grootmen].
- **States:** suggestions open; given; not running ("Next awards: \<date>").
- **Data & rules:** **one award for every grootman, no winner; chosen the same way as huddle awards** (Δ184). **Superseded:** the inventory's "Men vote for grootmen", public results and award categories. No ranking of individual men and no public leaderboards (Δ008). Where his award shows (beyond his own view) is not stated — OPEN.
- **Since 20 Oct:** Δ008, Δ184.

### GM-29 · My pay [P] — keep
- **Verb:** Foundation. **Who:** an active grootman.
- **From → to:** N52 → back.
- **Layout** [inventory]: Help route → "Grootmen are paid" → what counts (OPEN) → rates (OPEN) → payment history → "Query a payment".
- **Components:** C03, C16, C15.
- **Functions:** view; raise a query.
- **States:** "Pay starts when funding arrives" (assumption, OPEN); no payments yet; offline cached.
- **Data & rules:** pay records seen by him and the founders. "All paid" covers grootmen (canonical, 19 Oct); how it is funded with no cash is OPEN (Fix Register Q-D3).

### GM-30 · My support [P] — changed
- **Verb:** Back-up. **Who:** an active grootman.
- **From → to:** N52, GM-24, GM-26, GM-33 → GM-34, GM-35, GM-48, back.
- **Layout** [inventory + decided]: Help route → "Talk to the coordinator" → **grootman huddle (GM-48), with its monthly opt-in reflective round** → **the outside confidential support line (by label)** → "Take a break" (GM-34) → counselling access through Help → messaging-hours setting (limits OPEN).
- **Components:** C03, C16, C15.
- **Functions:** each → its screen; requests go to the coordinator.
- **States:** coordinator available / reply later; offline.
- **Data & rules:** support requests are private to him and the coordinator; **use of the outside line is never reported to managers; no forced debriefs** (Δ154). Burnout protection: caps, breaks, supervision (Grootman spec risk 5).
- **Since 20 Oct:** Δ154.

### GM-48 · Grootman huddle [D] — NEW
- **Verb:** Back-up. **Who:** active grootmen (one huddle for grootmen; a separate cross-role huddle exists).
- **From → to:** GM-30 or N52 → back.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to X-42.
- **Layout** [Claude layout on decided rules]: Help route → **shared purpose line: "We lift men, so men can lift each other, and South Africa rises with them."** (Δ166) → the huddle thread → **monthly reflective round: opt-in, with a clear "skip"** (Δ154) → line: "No names or details that could identify a man." → link to the cross-role huddle.
- **Components:** C03, C12, C15.
- **Functions:** post; join or skip the reflective round.
- **States:** no round this month; offline (queued).
- **Data & rules:** **one staff huddle each for moderators, grootmen and pros, plus a cross-role huddle with no identifiable cases** (Δ129). No forced debriefs (Δ154). Applying "no identifiable cases" inside the grootman huddle too is a Claude proposal. Grootman design is a §12.6 stop.
- **Since 20 Oct:** Δ129, Δ154, Δ166.
- **Source:** canonical 25, 26 and 27 Oct.

### GM-31 · What's recorded about me [P] — changed
- **Verb:** Proof. **Who:** an active grootman.
- **From → to:** N52, GM-27 or Settings → back; MD-21 (what the system watches).
- **Also linked (derived from the other entries' routes; not hand-checked):** out to X-41.
- **Layout** [inventory + decided]: Help route → what the system records about his grootman role → who can see it → his own log (dates, actions, no men's content) → **his contribution to his team's Flexes, if he opted in (no individual board)** → "Ask for a correction".
- **Components:** C03, C16, C15.
- **Functions:** read; ask for a correction.
- **States:** empty log; loaded; offline.
- **Data & rules:** his own entries only; never another man's content. Whether this is the grootman's view of the one shared staff page "what the system watches about you" (MD-21, Δ036: "grootmen included") or a separate screen is OPEN for the operator. **Staff can see what MCSA records about their work (ST1/ST2)** (Δ020). **No Man Power for grootman work** (a grootman who is also a member earns as a member); **Flexes are opt-in (26 Oct, Δ152); team boards only, rewarding care actions, never speed or volume — this supersedes the 25 Oct "team + individual boards"** (Δ132). Δ019's staff points model stands only where those later rows don't change it. A grootman is not staff, but follows the staff-trust pattern.
- **Since 20 Oct:** Δ019, Δ020, Δ132, Δ152.

### GM-32 · Pairing ended or he asked for another [P] — changed
- **Verb:** Back-up. **Who:** a grootman whose pairing ended.
- **From → to:** a neutral notification → N52.
- **Layout** [inventory + decided]: Help route → "Your pairing with \<handle> has ended. Thanks for riding with him." → no reason shown → "Talk to the coordinator".
- **Components:** C03, C11, C15.
- **Functions:** the conversation becomes read-only, then closes; his caseload frees a place.
- **States:** ended by the man; **ended or paused by the grootman — the coordinator hands the man over first** (Δ061); ended by the coordinator.
- **Data & rules:** the man's reason is never shown to the grootman. One-tap ending by either side; "ask for another" needs no reason. **On the man's side (A25, Claude proposal), a pairing that ended well is the moment the pay-it-forward card may show once** (GM-49, Δ165).
- **Since 20 Oct:** Δ061, Δ165.

### GM-33 · Paused while a report is reviewed [P] — changed
- **Verb:** Foundation. **Who:** a grootman reported by a man.
- **From → to:** a notification → GM-30.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from GM-44.
- **Layout** [inventory]: Help route → "Your grootman role is paused while a person reviews a concern" → what this means → how long (OPEN) → "Ask for a second look".
- **Components:** C03, C11, C15.
- **Functions:** matches pause; a coordinator reviews; he is told the outcome and the reason.
- **States:** paused; cleared; ended.
- **Data & rules:** the reporter's identity is not shown. **A report pauses his whole role while it's reviewed, and the coordinator re-pairs his mentees; safeguarding practice still needs to confirm** (Δ106). Appeals use one tap and a different reviewer.
- **Since 20 Oct:** Δ106.

### GM-34 · Take a break [P] — keep
- **Verb:** Back-up. **Who:** an active grootman.
- **From → to:** GM-30 or N52 → N52 (status "on a break").
- **Layout** [inventory]: Help route → break length (until he returns, or a date) → what his men are told ("taking a break; the team will look after you") → ★"Confirm".
- **Components:** C03, C15.
- **Functions:** confirm → the coordinator is told; his men are cared for or rematched.
- **States:** on a break; returning.
- **Data & rules:** his men see only the break line; no guilt copy; caseload held or moved by the coordinator.

### GM-35 · Step back [P] — changed
- **Verb:** Back-up. **Who:** a grootman leaving the role.
- **From → to:** GM-30 or Settings → N106.
- **Layout** [inventory + decided; §12.6 proposal]: Help route → what happens to his men (told kindly, offered someone new or a choice) → ★"Step back" (one tap) → the undo window.
- **Components:** C03, C15, C19.
- **Functions:** **one tap with an undo window** (Δ114); **the coordinator then hands each man over** (Δ061; GM-45) → N106.
- **States:** undo window open; confirmed; offline needs signal.
- **Data & rules:** his grootman record is kept for a period (OPEN, lawyer). No man left without someone to ask. Undo window length is not set (OPEN). Δ114 names men and moderators (its "claims hand over at once" is about moderator queue claims); applying it to grootmen is the skeleton's mapping.
- **Since 20 Oct:** Δ061, Δ114.

### N106 · Goodbye (grootman) [P] — changed
- **Verb:** Back-up. **Who:** a grootman who stepped back.
- **From → to:** GM-35 → member Majita home (N52 closes).
- **Layout** [inventory + decided]: Help route → warm thank-you → **custom big-ups and a breakdown of his stats** (men guided, huddles held; never compared) (Δ114) → "Anything we could do better?" (optional) → "The door stays open".
- **Components:** C03, C11, C15.
- **Functions:** read; optional answer; return as a member.
- **States:** shown once.
- **Data & rules:** the summary is shown to him only; no guilt or "are you sure" pressure. Code N106 is also used for the moderator goodbye (§9); separate screens, re-coding OPEN. Δ114 names men and moderators; applying it to grootmen is the skeleton's mapping.
- **Since 20 Oct:** Δ114.

### GM-36 · Coordinator home [P] — changed
- **Verb:** Back-up. **Who:** the grootman coordinator: the founders for now. **Holds the merged AD-06** (one grootman coordinator screen, Δ036).
- **From → to:** staff sign-in (admin app) → GM-37 to GM-46.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N62; out to GM-40.
- **Layout** [inventory + decided order]: Help route → **queues in order: reports about grootmen first (GM-44), then men waiting for a grootman (GM-41)** (Δ107) → "ask for another" requests (GM-42) → new applications (GM-37) → training checks to review (GM-39) → grootmen on a break or stepping back (GM-45) → support log (GM-43) → settings (GM-46).
- **Components:** C03, C09, C44, C16.
- **Functions:** a queue → its screen.
- **States:** all clear; loading; offline (read-only cached); demo with synthetic grootmen.
- **Data & rules:** no clinical access (admins for now are the founders). Becomes a paid coordinator role once funded. The order of the queues after the first two is Claude's.
- **Since 20 Oct:** Δ036, Δ107.

### GM-37 · Applications queue [P] — keep
- **Verb:** Foundation. **Who:** the coordinator.
- **From → to:** GM-36 → GM-38.
- **Layout** [inventory]: Help route → applications and invites: handle, date, stage, "Open".
- **Components:** C03, C44, C14, C17.
- **Functions:** Open → GM-38.
- **States:** empty; filtered; offline.
- **Data & rules:** application data only; a person decides every application.

### GM-38 · Applicant review and decision [P] — keep
- **Verb:** Foundation. **Who:** the coordinator.
- **From → to:** GM-37 → GM-37.
- **Layout** [inventory]: Help route → application → references → interview notes → ID check → background-check status ([LAWYER] OPEN) → decision: approve to train / not this time / hold → required note.
- **Components:** C03, C11, C15.
- **Functions:** decision recorded with a note → the applicant's GM-04 changes.
- **States:** incomplete steps block "approve"; saved; offline read-only.
- **Data & rules:** decision and note logged in the audit chain; decision with a written note (verification-decisions pattern).

### GM-39 · Training progress [P] — keep
- **Verb:** Foundation. **Who:** the coordinator.
- **From → to:** GM-36 → GM-08 outcomes.
- **Layout** [inventory]: Help route → grootmen in training → modules done → training-check answers to review → "Pass" / "Not yet" with feedback.
- **Components:** C03, C44, C15.
- **Functions:** each answer passed or returned.
- **States:** none waiting; waiting; reviewed.
- **Data & rules:** training records only; no AI marking.

### GM-40 · Match a man with a grootman [D] — changed
- **Verb:** Back-up. **Who:** the coordinator.
- **From → to:** GM-36, GM-41, GM-42, GM-44 or GM-45 → GM-10 (grootman side), A25 (man's side).
- **Layout** [inventory + decided]: Help route → the man's request (language, area, life stage, theme he chose) → grootmen with free places, filtered by language and area → **match note pre-filled with the rules matched (language, area, theme); editable** (Δ108) → ★"Suggest".
- **Components:** C03, C11, C14, C15.
- **Functions:** Suggest → both are asked; the match starts when both say yes.
- **States:** no grootman free (man goes to waitlist); suggestion pending; declined; **a grootman paused by a report is not offered, and his mentees appear here to be re-paired** (Δ106).
- **Data & rules:** only what the man chose to tell; no profiling. **Grootman matching is human-only: the pre-fill helps, the coordinator decides** (Δ044, Δ108). The man can say yes, no or "ask for someone else".
- **Since 20 Oct:** Δ044, Δ106, Δ108.

### GM-41 · Caseloads and waitlist [D] — changed
- **Verb:** Back-up. **Who:** the coordinator.
- **From → to:** GM-36 → GM-40.
- **Layout** [inventory + decided]: Help route → each grootman's caseload against his cap (**3 to start, changeable per grootman**) → men on the waitlist with wait time → ★"Match next".
- **Components:** C03, C16, C44, C15.
- **Functions:** Match next → GM-40.
- **States:** all full (waitlist grows); spaces free; offline.
- **Data & rules:** handles and counts only. **Cap starts at 3 in config; the coordinator can change it per grootman; waitlist when all are full** (Δ203, Δ210). **Men waiting come second only to reports about grootmen** (Δ107).
- **Since 20 Oct:** Δ107, Δ203, Δ210.

### GM-42 · "Ask for another" requests [D] — keep
- **Verb:** Back-up. **Who:** the coordinator.
- **From → to:** GM-36 → GM-40.
- **Layout** [inventory]: Help route → requests from men who want a different grootman → ★"Rematch".
- **Components:** C03, C44, C15.
- **Functions:** Rematch → GM-40; the previous grootman sees GM-32 with no reason.
- **States:** none; waiting.
- **Data & rules:** any reason a man gives stays with the coordinator; no explanation needed from the man.

### GM-43 · Grootman support log [P] — keep
- **Verb:** Back-up. **Who:** the coordinator.
- **From → to:** GM-36 → back.
- **Layout** [inventory]: Help route → support check-ins with each grootman → support requests (GM-26) → break requests → next check-in date.
- **Components:** C03, C16.
- **Functions:** schedule and record support check-ins.
- **States:** due; done; overdue.
- **Data & rules:** notes about grootmen only, not about their men; supervisor ratio OPEN. Support is offered, never forced (Δ154, as GM-26).

### GM-44 · Reports about grootmen [P] — changed
- **Verb:** Back-up. **Who:** the coordinator.
- **From → to:** GM-36 → GM-33 outcome; GM-40 (re-pair his mentees).
- **Layout** [inventory + decided]: Help route → **first queue on GM-36** (Δ107) → reports from men about their grootman → status → **pause on his whole role in place** → **"Read the conversation" (only because of this report; logged; the man is told)** (Δ025) → decision (clear / warn / end role) with a required note.
- **Components:** C03, C44, C15, C09.
- **Functions:** 1. A report pauses his whole role at once. 2. The coordinator re-pairs his mentees (GM-40). 3. Review and outcome recorded. 4. The man and the grootman are told.
- **States:** new; under review; decided; appealed.
- **Data & rules:** the reporter is never named to the grootman. Reports about staff go away from the person reported; a different person handles appeals. **Whole-role pause and re-pairing** (Δ106; safeguarding to confirm). Who exactly counts as the "supervisor" who may read is not named (OPEN).
- **Since 20 Oct:** Δ025, Δ106, Δ107.

### GM-45 · Breaks and step-back handovers [P] — keep
- **Verb:** Back-up. **Who:** the coordinator.
- **From → to:** GM-36 → GM-40.
- **Layout** [inventory]: Help route → grootmen on a break or stepping back → their men → "Rematch" · "Let him choose".
- **Components:** C03, C16, C15.
- **Functions:** each man handed over; told kindly; can choose.
- **States:** handover pending; done.
- **Data & rules:** handles only; no man left without a grootman option.

### GM-46 · Grootman settings (open values) [P] — changed
- **Verb:** Foundation. **Who:** the coordinator (founders).
- **From → to:** GM-36 → back.
- **Layout** [inventory + decided]: Help route → fields: caseload cap (**3, set 31 Oct**), training hours, application threshold, worried-flag rate limit, messaging hours, step-back undo window — each other field shows "OPEN" until set.
- **Components:** C03, C16.
- **Functions:** a value is set once the operator decides; the change is logged.
- **States:** unset (OPEN); set; changed.
- **Data & rules:** configuration only. No value is invented; each needs the operator's word under §12.6. **Cap starts at 3 in config** (Δ203).
- **Since 20 Oct:** Δ203.


## §8 · Professional (pro) journey

_76 entries._

### PR-01 · Professional notice [P] — changed
- **Verb:** Foundation. **Who:** a professional signing up (GP, psychologist, psychiatrist, social worker, counsellor).
- **From → to:** A1 (the small A0 link "Joining as a grootman, pro or moderator?", Δ156) → N42.
- **Layout** [inventory + decided order]: Help route → **shared purpose line** (Δ166, as all staff onboarding) → plain notice of what is recorded: account, credentials, every privileged action, the reason typed before opening a clinical record → every detector that watches staff behaviour (generated from MD-21, the one staff "what the system watches" page; PR-41 merged into it) → who sees each item; how long it is kept (OPEN) → rights of access and correction; how to complain to the Information Regulator → "I've read this" (an acknowledgement, not consent). Optional consents (e.g. pilot feedback) come later, in the role-consents step (X-36).
- **Components:** C03, C11, C25, C15.
- **Functions:** acknowledge → N42.
- **States:** new wording version (re-acknowledge at next sign-in); offline: readable, saving needs signal; demo.
- **Data & rules:** the acknowledgement and wording version are stored through the consent-record mechanism. Comes before any credential leaves his phone (Staff Trust SC1). Notice is not consent. Declining an optional consent (X-36) changes nothing about access. Lawful bases: lawyer (SC0). Pro interface English first. **Path order: notice and agree (what we check and why) → screening → role consents → customisation; pros are verified with their council (HPCSA or SACSSP); the lawyer confirms the legal basis for screening** (Δ157). A man in a hard moment never faces a role choice (Δ156).
- **Since 20 Oct:** Δ156, Δ157, Δ166.

### N42 · Professional agreement and ethics [P] — changed
- **Verb:** Foundation. **Who:** a signing-up professional.
- **From → to:** PR-01 → E1.
- **Layout** [inventory]: Help route → cards, each with read-aloud: crisis protocol (on-call rota, care thread, location share only with his yes; CLINICIAN-UNSIGNED) · you never start a direct message with a man · pay: on-call hourly, per "Ask an expert" answer, per session; **never per referral** · records: notes in MCSA's encrypted clinical store; export to your own system · consent rules for sessions · no AI on the crisis path; AI features stay off until legally cleared · mandatory reporting and duty to warn: "Rules being set with our lawyer" (OPEN) → ★"Sign".
- **Components:** C03, C11, C21, C15.
- **Functions:** read each card; sign; the signed version is recorded.
- **States:** signed; wording changed (re-sign); offline: signing needs signal; demo.
- **Data & rules:** signed version stored with his staff record. No registered professional takes a real shift until the written legal protocol exists (Staff Trust). Wording COPY-UNREVIEWED. **This is the "notice and agree" step that comes before screening** (Δ157); the purpose line heads the onboarding (Δ166, shown on PR-01).
- **Since 20 Oct:** Δ157, Δ166.

### E1 · Professional onboarding (your practice) [B] — keep
- **Verb:** Foundation. **Who:** a signing-up professional.
- **From → to:** N42 → E2.
- **Layout** [mock-up B]: Help route → profession → years → registration number → languages → in-person practice area [P] → ★"Continue" → "A person reads this, not a model."
- **Components:** C03, C15.
- **Functions:** Continue → E2.
- **States:** field errors; offline: saved on the phone; demo.
- **Data & rules:** registration number stored encrypted (build). Profession is free text in the build; a register type field (HPCSA or SACSSP) is not built (Pro spec) — needed for the council-named badge (Δ027, N49). Pro interface English first.

### E2 · Verify credentials [B] — changed
- **Verb:** Foundation. **Who:** a signing-up professional.
- **From → to:** E1 or PR-03 → PR-02 (first time) or E3 (re-check after PR-03).
- **Layout** [mock-up B + decided]: Help route → three documents (certificate, ID document, proof of practice), upload state per document → ★"Submit". **No OCR pre-fill: it stays on the roadmap, off until legally cleared** (Δ038).
- **Components:** C03, C15, C16.
- **Functions:** upload each document (PDF, JPEG or PNG, up to 5 MB); each is hashed and stored; Submit → PR-02.
- **States:** uploading; failed (reason shown); too large; wrong type; offline: "Uploads need signal" (N80); demo (synthetic documents).
- **Data & rules:** documents kept for review by the founders (admins, no clinical access). **Build fixes:** the copy "reviewed by hand within five days, then deleted" conflicts with "kept for accountability" (retention OPEN, Staff Trust SC5); the visible internal note must be removed. A person decides.
- **Since 20 Oct:** Δ038.

### PR-02 · Prove it's you: ID, live selfie, reference [D] — keep
- **Verb:** Foundation. **Who:** a signing-up professional.
- **From → to:** E2 or PR-03 → /mfa/enrol (first time) or E3 (re-check after PR-03).
- **Layout** [inventory]: Help route → ID upload → live selfie → one professional reference (name and contact field) → ★"Submit".
- **Components:** C03, C15, C16.
- **Functions:** a person compares the selfie with the ID; staff contact the reference.
- **States:** missing item; camera blocked ("Allow the camera, or upload later"); offline; demo.
- **Data & rules:** stored encrypted; seen by the verifying founder only; retention OPEN. No face matching by machine (biometrics, POPIA s26). A person decides.

### /mfa/enrol · Set up your second factor [B] — keep
- **Verb:** Foundation. **Who:** every professional (a staff role).
- **From → to:** PR-02 → E3.
- **Layout** [build]: Help route → why the role needs it → "Add a passkey" → or authenticator key and link → confirm a code.
- **Components:** C03, C15.
- **Functions:** add a passkey or an authenticator; confirm a code.
- **States:** wrong code; passkey not supported; JS-off note.
- **Data & rules:** factor stored server-side; staff must enrol a second factor (build).

### /mfa · Second-factor sign-in [B] — changed
- **Verb:** Foundation. **Who:** a professional signing in.
- **From → to:** /signin → E4 (verified) or E3 (still awaiting verification); /recover (locked out).
- **Layout** [build]: Help route → passkey button → 6-digit code → "Start again" → JS-off note.
- **Components:** C03, C15.
- **Functions:** confirm with a passkey or code → E4.
- **States:** wrong code; locked out (recovery route); offline: "Sign-in needs signal".
- **Data & rules:** sign-in event logged; required on every staff sign-in — **except that a recovery code alone opens a staff account without the second factor (decision H5; operator's written §12.5 decision, weakening the LOCKED MFA rule)** (Δ197). Claude's noted mitigations (single-use codes, an alert to the other admins, a logged reason) are not decided.
- **Since 20 Oct:** Δ197.

### E3 · Verification status [B] — changed
- **Verb:** Foundation. **Who:** a professional awaiting verification.
- **From → to:** /mfa/enrol, /mfa (still awaiting verification), E2 or PR-02 (re-check) → X-36 (role consents) → X-37 (customisation) → N107 when verified; PR-03; PR-04; X-38 while waiting (Claude routing).
- **Layout** [mock-up B + decided]: Help route → **a warm line on how glad we are, and exactly what he's waiting for: which check, and what happens next** (Δ158) → "Under review" timeline → **while he waits — a man applicant uses the men's side as a member; anyone else gets "While you wait" → X-38 (demo tour, the read-only wall after a one-time tick, About MCSA, refer a pro)** (Δ158, Δ159) → line on what men will see about him (see Data & rules).
- **Components:** C03, C16, C11.
- **Functions:** each option → its screen; the outcome arrives by neutral notification.
- **States:** under review; more information needed (PR-03); verified (N107); not verified (PR-04); offline (last known status).
- **Data & rules:** status only. A founder checks the register by hand (/verify). **Copy change:** the built line "Your name and registration stay off the profile" is superseded — **men see a pro's real name, profession and a "verified" badge naming the right council, with the registration number in the profile detail** (Δ027, 24 Oct); the old E3/A23 conflict is settled by that row. The mock-up copy "rooms" becomes Firesides. **Read-only wall access for applicants is the operator's choice; the wall copy and consent say who can read it; sensitive Firesides, crews and messages are never visible to applicants** (Δ159, UNSIGNED). The verified path order is notice → screening → role consents → customisation (Δ157).
- **Since 20 Oct:** Δ027, Δ158, Δ159.

### PR-03 · More information needed [P] — keep
- **Verb:** Foundation. **Who:** a professional whose check needs more.
- **From → to:** E3 → E2 or PR-02 → E3.
- **Layout** [inventory]: Help route → what is missing, in plain words → ★"Upload now" → "Ask a question".
- **Components:** C03, C11, C15.
- **Functions:** add the item → review restarts.
- **States:** open; resolved; offline.
- **Data & rules:** the reviewer's note to him only; a person writes the request.

### PR-04 · Not verified, and appeal [P] — keep
- **Verb:** Foundation. **Who:** a professional who was declined.
- **From → to:** E3 → appeal sent, or leave.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to /verify.
- **Layout** [inventory]: Help route → the decision and the reason → ★"Ask for a second look" → "Close my account".
- **Components:** C03, C11, C15.
- **Functions:** appeal in one tap, or leave.
- **States:** declined; appeal pending; appeal outcome.
- **Data & rules:** decision and note recorded (verification decisions); a different person reviews the appeal.

### N107 · Professional walk-out (verified welcome) [P] — changed
- **Verb:** Foundation. **Who:** a newly verified professional.
- **From → to:** E3 → N49; N50 (the "Working with men" module).
- **Layout** [inventory + decided]: Help route → "Welcome to the team" → "Announce me to members as a new verified expert?" Yes / No → **"Working with men" — an onboarding module the clinical lead owns** (Δ190; content OPEN) → ★"Set up your profile".
- **Components:** C03, C41, C15.
- **Functions:** announce choice stored; → the module or N49.
- **States:** shown once; replayable; module not yet written (row hidden).
- **Data & rules:** plain, professional tone; no shoutouts for pros (canonical). The module sits in the CPD course (N50); linking it from the welcome is Claude's placement.
- **Since 20 Oct:** Δ190.

### N49 · Professional profile editor [P] — changed
- **Verb:** Foundation. **Who:** a verified professional.
- **From → to:** N107 or E4 → back.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to N45, PR-44.
- **Layout** [inventory + decided]: Help route → **real name, profession and the "verified" badge naming his council (HPCSA or SACSSP); registration number shown in the profile detail** (Δ027) → bio; "How I work" → languages; focus areas; session types (call, video, text, in person) → in-person area (area level only) → **gender, for the men's optional "I'd prefer a man" filter** (Δ189, Δ217; how it is collected and shown is OPEN — POPIA, lawyer) → preview as a man sees it (A23) → "Ratings are seen by MCSA staff only."
- **Components:** C03, C16, C15.
- **Functions:** edit; preview; save.
- **States:** draft; saved; offline (saved on the phone, "not sent yet"); demo.
- **Data & rules:** profile in the operational store; public to members as A23. No public ratings or reviews (staff-only for now). Whether he sees his own ratings is OPEN. No "turned to by" counts or sorting. The inventory's "registration kept off member view, OPEN" is settled by Δ027.
- **Since 20 Oct:** Δ027, Δ189, Δ217.

### N45 · Availability and on-call rota [P] — changed
- **Verb:** Step up. **Who:** a verified professional.
- **From → to:** N49 or E4 → N44.
- **Layout** [inventory + decided]: Help route → weekly booking availability → on-call opt-in and shifts on the rota [D] → shift caps [D] (values OPEN) → **open-case cap per pro (the clinical lead sets it, OPEN)** (Δ153) → swap requests → **calendar sync [R: approved in principle; §12.3 stop and a POPIA check before build]** (Δ149) → "Set up your week" first-run guide.
- **Components:** C03, C16, C15.
- **Functions:** set his week; opt into on-call; staff confirm the rota. **A rota shift puts him on call automatically; "End shift" takes him off call and opens the summary** (Δ063).
- **States:** first run; no availability; rota full; swap pending; offline.
- **Data & rules:** schedule metadata; rota visible to staff. Worried flags go to the on-call rota only; the distress queue is the rota plus staff moderators (exposure limits) plus admins by logged break-glass (Δ196); **worried flags are claimed like care requests; a shift can't end with unhanded cases** (Δ063). **Above the case cap, new cases go to others or the backup, and the honest "no counsellor free → numbers" path stays** (Δ153). Rota building uses queueing maths and rules, never AI about a man.
- **Since 20 Oct:** Δ063, Δ149, Δ153, Δ196.

### N44 · Alert settings [D] — changed
- **Verb:** Step up. **Who:** a professional on the rota.
- **From → to:** N45 or E4 → back.
- **Layout** [inventory + decided]: Help route → push on → SMS fallback on → **line [Claude wording]: "If an alert is still unclaimed, it goes by SMS, then to the clinical lead and the operator."** → quiet hours (never while on call) → "Send a test alert".
- **Components:** C03, C16, C15.
- **Functions:** set channels; send a test; confirm it arrived.
- **States:** push not allowed by the phone (fix steps); test failed; offline.
- **Data & rules:** his own number is used for SMS fallback; never the man's. **Push first, SMS if still unclaimed, then escalation to the clinical lead and the operator; no automated voice call** (Δ198, 31 Oct; supersedes the 6 Oct and 17 Oct layers). Wait times OPEN. Each sender is still a §12.3 approval. Lock-screen text is neutral.
- **Since 20 Oct:** Δ198.

### N51 · My pay [D] — changed
- **Verb:** Foundation. **Who:** a verified professional. **Holds part of the merged PR-35** (Δ036).
- **From → to:** E4 → back.
- **Layout** [inventory]: Help route → on-call hours (paid whether or not a ticket comes in) → "Ask an expert" answers → sessions held, by funding pool (sponsor or general) → rates: "Set when funded" (OPEN) → "MCSA never pays per referral."
- **Components:** C03, C16, C15.
- **Functions:** check tallies; query a line.
- **States:** no activity; tallies only (payouts not live); offline cached; demo.
- **Data & rules:** seen by him and the founders; no man is named in pay lines. Pay model decided (canonical). Payouts are [R]: designed now, kept off. How pay is funded is OPEN. **PR-35 merged (folded) into N46 and N51** (Δ036; which parts went where is not itemised in the source).
- **Since 20 Oct:** Δ036.

### E4 · Today (expert dashboard) [B] — changed
- **Verb:** Step up. **Who:** a verified professional.
- **From → to:** /mfa → /expert, /review, PR-11, PR-17, PR-20, N46, PR-40, N48, N51, N45, N44, N49, PR-51, PR-53; also PR-05, PR-19, PR-29, PR-30, PR-34, PR-36, PR-37, PR-39, PR-42, PR-43, PR-44, N50, PR-45, PR-54.
- **Layout** [mock-up B + decided]: Help route → name, VERIFIED, role, languages → **on-call state follows his rota shift; "End shift"** (Δ063) → status strip (PR-06) [D] → worried flags, follow-ups due and "Ask an expert" questions [D] → rally moments waiting → next session → answered this week → response target (value OPEN) → supervision → **support line after a distress shift, a hard case closing or an appeal overturned, and a weekly thank-you** (Δ128) → "No triage colours".
- **Components:** C03, C09, C07, C11, C16, C44.
- **Functions:** each card → its screen. **A rota shift puts him on call automatically; "End shift" takes him off call and opens the summary (PR-51); a shift can't end with unhanded cases** (Δ063).
- **States:** off call; on call; nothing waiting; loading; offline (last saved, "as of" time); demo banner; "unsigned clinical rules" banner.
- **Data & rules:** metadata only until he opens an item with a reason. One place for one man's context (Pro spec lens). Going off call never drops a claimed ticket.
- **Since 20 Oct:** Δ063, Δ128.

### PR-05 · Registration re-check [D] — keep
- **Verb:** Foundation. **Who:** a verified professional, every 6 months.
- **From → to:** E4 banner → E2-style upload → E4; lapsed → PR-47.
- **Layout** [inventory]: Help route → "Time for your registration re-check" → current register status → upload if asked → due date.
- **Components:** C03, C09, C15.
- **Functions:** a founder re-checks the register; he uploads anything asked; the verified marker stays or is paused.
- **States:** due; in review; passed; lapsed (→ PR-47).
- **Data & rules:** check results recorded with a note; every 6 months (master prompt Q56).

### PR-06 · Status strip and status page [D] — keep
- **Verb:** Foundation. **Who:** every professional on any staff screen.
- **From → to:** any staff screen → status page.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from X-24.
- **Layout** [inventory]: Help route → strip: roster coverage · alerts being delivered · queue backlog · returned tickets · audit store health → tap for detail.
- **Components:** C03, C09.
- **Functions:** a change to "degraded" is announced to screen readers; tap → detail.
- **States:** all well; degraded; unknown (offline).
- **Data & rules:** system metadata only; staff hear first when something is degraded (ST4, approved Q60).

### PR-07 · Incoming on-call alert [D] — changed
- **Verb:** Step up. **Who:** a professional on call.
- **From → to:** push or SMS → /expert.
- **Layout** [inventory + decided]: neutral lock-screen text ("MCSA: a man is waiting"; CLINICIAN-UNSIGNED) → in app: Help route → tier, time since tap → ★"Open queue".
- **Components:** C38, C03, C15.
- **Functions:** every on-call professional gets the broadcast; Open queue → /expert.
- **States:** push delivered; SMS fallback; **still unclaimed → escalated to the clinical lead and the operator**; claimed by someone else ("Another professional has him"); demo: "DEMO TICKET".
- **Data & rules:** no content in the alert. **Push, then SMS, then escalation to the clinical lead and the operator; no automated voice call** (Δ198; each sender a §12.3 approval). Never shed under load; rule-based alert order only (same language first). **No AI, ML or classifier on this path.**
- **Since 20 Oct:** Δ198.

### /expert · On-call queue [B] — changed
- **Verb:** Step up. **Who:** a professional on call.
- **From → to:** PR-07 or E4 → PR-08 → N43.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from PR-09, PR-18, PR-19.
- **Layout** [build + decided]: Help route → open and fallback tickets (metadata only) → his claimed tickets with lease "Renew by…" → "First contact made" · "Still with him" → returned tickets → "Check for new tickets" → bookings.
- **Components:** C03, C09, C07, C44, C15.
- **Functions:** claim → open with a reason (PR-08) → record progress. Double-tap protection [D].
- **States:** empty; new tickets; claimed; lease due; returned; **USSD callback ticket (source "ussd"; no app account, no care thread): first contact is a phone call-back with the neutral opening line (CLINICIAN-UNSIGNED); how the professional places the call is not stated (OPEN)** (CH-U03); auto-refresh while on call [D]; "as of" time [P]; works with JS off; offline: "Needs signal"; **his open-case cap reached: new cases go to others or the backup** (Δ153); demo (synthetic only).
- **Data & rules:** ticket metadata; content decrypts only after a justified, audited view. **Never shed under load** (Δ212). **Built first: the crisis path's six Step-up items, each test-first and alone (DG1, queue order, F-009, shared rate limits, run-once jobs, booking times)** (Δ182). Hallway test: no live crisis; live on-call starts only with a named clinician and ethics approval.
- **Since 20 Oct:** Δ153, Δ182, Δ212.

### PR-08 · Why are you opening this? [B] — changed
- **Verb:** Proof. **Who:** a professional opening a ticket or clinical item; **for distress items, also a staff moderator (Δ196) or an admin by break-glass (AD-04)**.
- **From → to:** /expert or /review → N43 (or the /review item).
- **Layout** [build]: Help route → typed reason box (C43) → ★"Open" → "Every view is logged."
- **Components:** C03, C43, C15.
- **Functions:** type a reason → audit entry → content decrypts.
- **States:** reason too short; refused (not authorised); **already given for this case (not asked again; the open is still logged)**; offline.
- **Data & rules:** audit entry with ids and his reason; never the man's content. A justification checkpoint before any clinical content is decrypted. **Frequency: once per case for tickets — "Ask an expert" and session threads he's already in need none** (Δ063); **once per item in the distress queue** (Δ109); **per the 25 Oct rules** (Δ211).
- **Since 20 Oct:** Δ063, Δ109, Δ196, Δ211.

### N43 · Ticket detail [D] — keep
- **Verb:** Step up. **Who:** the professional who claimed a ticket.
- **From → to:** PR-08 → PR-13, PR-09, PR-18.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from PR-10, PR-19.
- **Layout** [inventory]: Help route → tier → time since he tapped → his chosen contact route → claim [B] → renew lease [B] → "First contact made" → open care thread → outcome / close (30-day hold cap) → handover note.
- **Components:** C03, C09, C11, C15.
- **Functions:** first contact through the care thread; renew or record progress; close or hand over.
- **States:** claimed; USSD callback (no care thread; call-back by phone, OPEN how — CH-U03); first contact made; waiting for him; overnight open (PR-17); closed; handed over; offline (claim and close need signal).
- **Data & rules:** clinical store; seen by the claiming professional. His own "I'm not safe" request is consent; the care thread opens at once.

### PR-09 · Lease reminder and "returned to the queue" [D] — changed
- **Verb:** Step up. **Who:** a professional holding a claimed ticket.
- **From → to:** N43 or a notification → /expert.
- **Layout** [inventory]: Help route → "Renew by …" countdown → ★"Still with him" → after a lapse: "Returned to the queue so he isn't left waiting."
- **Components:** C03, C09, C15.
- **Functions:** renew with a progress event; on lapse the ticket returns to broadcast and the backup roster is alerted.
- **States:** active; due; lapsed; reclaimed.
- **Data & rules:** lapse and return logged. Lease length CLINICIAN-UNSIGNED. Never "you failed" or "missed" (ST5). **Working assumption, UNSIGNED until the clinician answers: each of his messages renews the care-thread lease** (Δ121).
- **Since 20 Oct:** Δ121.

### /review · Distress queue [B] — changed
- **Verb:** Step up. **Who:** **on-call professionals, plus staff moderators (with exposure limits), plus admins by a logged break-glass with a typed reason** (Δ196).
- **From → to:** E4, MD-03 (staff moderators), MD-28 (a routed live-talk question) or the admin home → PR-08 → PR-10; PR-43 (pros' exposure and breaks) or N58 (staff moderators').
- **Layout** [build + decided]: Help route → "why" gate (once per item, Δ109) → items: time, handle, post, categories ("a word-list match, not a judgement") → items collapsed with reveal [D] → tier-then-age order [D].
- **Components:** C03, C09, C43, C44.
- **Functions:** reason → reveal → outcome (PR-10).
- **States:** empty; items waiting; waiting items resurfacing; **after a set number of distress items, a moderator is offered a 10-minute pause and new items route to others — never blocking a crisis item when nobody else is on**; offline; demo with synthetic posts.
- **Data & rules:** clinical store; ids only in the audit log. The heavy-words pre-sort is a rule-based word list, not AI. The man is never told he was flagged. **Superseded:** the inventory's "on-call rota only" (Δ196, 31 Oct, resolves the 19/26 Oct conflict). **The 29 Sept role specs are out of date where they differ from the canonical file** (Δ021). Δ211 as PR-08.
- **Since 20 Oct:** Δ021, Δ109, Δ196, Δ211.

### PR-10 · Distress item outcome [D] — changed
- **Verb:** Step up. **Who:** a reviewer of a distress item (on-call pro, or a staff moderator per Δ196).
- **From → to:** /review → /review, PR-12 or N43.
- **Layout** [inventory + decided]: Help route → five outcomes, in this order, **none pre-selected** (Δ110): "Bring in a professional" (tier 1 or tier 2) · "Invite him to talk" (sends the yes/no ask-first notice, PR-12) · "Refer to a service" (verified directory records only; hidden when none qualify) · "Waiting, follow up at…" (1 to 72 hours) · "No action needed" (typed reason, never the default).
- **Components:** C03, C14, C15.
- **Functions:** pick one → recorded; two people can't close the same item.
- **States:** consent withdrawn ("Invite him to talk instead"); no verified services; saved; race lost.
- **Data & rules:** outcome stored; audit carries the item id only. F-008. Button wording CLINICIAN-UNSIGNED. GBV items show the GBV routing first. **Five outcomes, no default — a named R3 exception** (Δ110). Whether a staff moderator may pick "Bring in a professional" only, or all five, is not stated (OPEN).
- **Since 20 Oct:** Δ110.

### PR-11 · Worried flag check-in [D] — changed
- **Verb:** Step up. **Who:** an on-call professional.
- **From → to:** E4 or alert → PR-12.
- **Layout** [inventory + decided]: Help route → "Someone is worried about \<handle>" → source type (brother, grootman, crew) → time → any note → **★"Claim"** → "Send the check-in notice" → "Record: no action" with a typed reason.
- **Components:** C03, C44, C15.
- **Functions:** **worried flags are claimed like care requests** (Δ063) → send the ask-first notice → wait for the man's answer.
- **States:** new; claimed; notice sent; answered; repeated flags on one man grouped.
- **Data & rules:** who pressed the button is never shown to the man; staff moderators see only that a flag exists. Flags go to the on-call rota; a clinician does the check-in.
- **Since 20 Oct:** Δ063.

### PR-12 · Ask-first notice status [D] — changed
- **Verb:** Step up. **Who:** a professional waiting on a man's answer.
- **From → to:** PR-10 or PR-11 → PR-13 (if yes) or closed (if no).
- **Layout** [inventory + decided]: Help route → the exact notice he received: **a yes/no question: "Someone from MCSA would like to check in. Open to it?"** (Δ206; replaces the five-choice menu; copy clinician-UNSIGNED) → status: sent / seen / yes / no / no answer.
- **Components:** C03, C11, C16.
- **Functions:** yes → care thread (PR-13); no → ends; he is shown the help card; nothing more happens.
- **States:** pending; yes; no; **no answer: working assumption, UNSIGNED until the clinician answers — the pro follows up in the care thread** (Δ121).
- **Data & rules:** status only. Permission before communication. The professional never sends a direct message outside this.
- **Since 20 Oct:** Δ121, Δ206.

### PR-13 · Care thread (professional side) [D] — changed
- **Verb:** Step up. **Who:** the claiming counsellor or professional, and the man.
- **From → to:** N43, PR-12 or PR-17 → PR-14, PR-16, PR-18, PR-48, PR-50, PR-31, PR-33.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from PR-15, PR-19.
- **Layout** [inventory + decided]: Help route → his handle; how the thread opened (his request / his yes) → messages, text only, no stickers → "Ask him to share where he is" (PR-14) → "Offer a call-back" (only if he gave a number) → the verified numbers list, one tap (C29) → **"Set a task" (PR-50) · "Ask to see journal entries" (PR-48)** → "Close" · "Hand over".
- **Components:** C03, C12, C15, C29.
- **Functions:** talk; tools as needed; the man can close the thread. **Tasks: active only once he accepts; he can decline or drop any time** (Δ014); **tasks and journal requests only for men he's in a care relationship with** (Δ063).
- **States:** active; waiting for his reply; silent (PR-16); overnight open; closed by him; closed by pro; offline ("not sent yet").
- **Data & rules:** clinical store, encrypted; access logged. Opened only by his own help request or his yes. Crisis help is never limited by session pools. Man Power for tasks: the 24 Oct per-task amounts are superseded (Δ123). Copy clinician-UNSIGNED.
- **Since 20 Oct:** Δ014, Δ063, Δ123.

### PR-14 · Ask him to share his location [D] — keep
- **Verb:** Step up. **Who:** a counsellor in an emergency.
- **From → to:** PR-13 → PR-15.
- **Layout** [inventory]: Help route → preview of what he'll see: "Can you share where you are so we can send help?" (copy clinician-UNSIGNED) → ★"Send".
- **Components:** C03, C11, C15.
- **Functions:** send; the man taps to share once, or doesn't.
- **States:** sent; shared; declined; no answer.
- **Data & rules:** nothing is collected unless he taps; a one-time share, his choice.

### PR-15 · Location received [D] — changed
- **Verb:** Step up. **Who:** the counsellor who asked.
- **From → to:** PR-14 → PR-13.
- **Layout** [inventory]: Help route → his shared location → emergency numbers (C29, from the app's numbers list) → ★"I've contacted emergency services" → "This location will be deleted." (copy CLINICIAN-UNSIGNED)
- **Components:** C03, C29, C15.
- **Functions:** use it only to contact emergency services; confirm; the location is deleted; the use is logged.
- **States:** shown; used; deleted; **location unclear: working assumption, UNSIGNED — he asks again in the care thread** (Δ121).
- **Data & rules:** deleted after use; the audit chain records that it was used, not where. Numbers are never typed from memory. **The five helplines are dialled by a person before launch; the police and ambulance lines are checked against their official published source, with the source and check date recorded beside each** (Δ195; operator's written §12.5 decision).
- **Since 20 Oct:** Δ121, Δ195.

### PR-16 · Quiet after a reply [D] — keep
- **Verb:** Step up. **Who:** a professional whose man went silent.
- **From → to:** PR-13 → PR-13.
- **Layout** [inventory]: Help route → time since his last message → "Send one gentle message (with the numbers)" → "Call back" (only if he gave a number) → then "Thread stays open: We're here when you're ready." (copy clinician-UNSIGNED).
- **Components:** C03, C15, C29.
- **Functions:** one gentle message after a set time; a call-back if he gave a number; the thread stays open.
- **States:** timer running; message sent; call-back made; he replied.
- **Data & rules:** in the care thread record; timings set with the clinical lead (OPEN).

### PR-17 · Next-morning follow-ups [D] — keep
- **Verb:** Step up. **Who:** the first on-duty counsellor.
- **From → to:** E4 → PR-13.
- **Layout** [inventory]: Help route → requests left open overnight → time raised → ★"Follow up" with the line "Checking in from last night, how are you now?" (copy clinician-UNSIGNED).
- **Components:** C03, C44, C15.
- **Functions:** open each; follow up in the care thread.
- **States:** none; due; done; he closed the thread.
- **Data & rules:** request metadata; his request was his consent; he can close the thread.

### PR-18 · Close or hand over [D] — changed
- **Verb:** Step up. **Who:** a professional ending his part.
- **From → to:** N43, PR-13 or PR-51 → /expert, or back to PR-51 when he came from End shift.
- **Layout** [inventory + decided]: Help route → outcome → handover note to the next professional → "He has been told who is taking over." → ★"Close" / "Hand over".
- **Components:** C03, C15.
- **Functions:** record the outcome or hand over; the thread moves or closes.
- **States:** handover pending; accepted; closed.
- **Data & rules:** handover notes in the clinical store; nobody is left without a next step. **A shift can't end with unhanded cases** — "End shift" (PR-51) sends him here for each one (Δ063). **Handover is part of the staff shift-end flow** (Δ020).
- **Since 20 Oct:** Δ020, Δ063.

### PR-51 · Shift summary [D] — NEW
- **Verb:** Step up. **Who:** a professional ending a rota shift.
- **From → to:** E4 "End shift" → PR-18 (each unhanded case) → E4 (off call).
- **Layout** [Claude layout on decided rules]: Help route → what he handled this shift (counts and times only) → **unhanded cases, each with "Hand over" (PR-18); the shift can't end until there are none** → **an optional support offer: the outside confidential support line (by label) · "Talk to the clinical lead" [Claude proposal] · "Not now"** → ★"End shift".
- **Components:** C03, C11, C16, C15.
- **Functions:** End shift → off call (Δ063).
- **States:** cases still open (End shift disabled, with why); all handed over; offline (needs signal to end).
- **Data & rules:** **"End shift" takes him off call and opens the summary** (Δ063); **shift-end summary, handover and a support offer** (Δ020). **The 24 Oct "debrief offer" is replaced by the 26 Oct rule: no forced or single-session debriefs (NICE NG116); this support offer is not a debrief** (Δ154). Support line after a distress shift (Δ128). No comparison with other pros.
- **Since 20 Oct:** Δ020, Δ063, Δ128, Δ154.
- **Source:** canonical 24 and 25 Oct (staff UX; pro rota).

### PR-19 · Practice shift [D] — keep
- **Verb:** Foundation. **Who:** any professional in training or rehearsal.
- **From → to:** E4 → practice copies of /expert, N43, PR-13.
- **Layout** [inventory]: Help route → "PRACTICE — not a real person" on every screen → synthetic tickets → a lapsed claim returning.
- **Components:** C03, C09, C44.
- **Functions:** rehearse receive, claim, justify, view, resolve; results go to a practice log.
- **States:** running; finished.
- **Data & rules:** practice data kept apart; never in the real queue or audit chain (ST6, approved Q60). Synthetic only.

### PR-20 · Ask an expert inbox [D] — changed
- **Verb:** Step up. **Who:** a verified professional.
- **From → to:** E4 → PR-21.
- **Layout** [inventory]: Help route → questions: topic, time, answer due within his hours → "Answer".
- **Components:** C03, C44, C16, C17.
- **Functions:** a question → PR-21.
- **States:** empty; waiting; overdue; answered; **sent to "first pro available"** (any pro of that type may take it, Δ217).
- **Data & rules:** kept as a record; record-keeping rules OPEN (lawyer). A question goes to the pro he picked (20 Oct), or to the first pro available if he chose that (Δ217). No stickers. **Cap settled: a man has up to 3 open questions at once, each to a different pro type; he can ask again once one is answered** (Δ202; replaces "cap OPEN").
- **Since 20 Oct:** Δ202, Δ217.

### PR-21 · Answer a question [D] — keep
- **Verb:** Step up. **Who:** a verified professional.
- **From → to:** PR-20 → PR-20.
- **Layout** [inventory]: Help route → his question → answer box → "Suggest booking a session" → "This may need help now" (brings in the on-call rota) [P] → ★"Send".
- **Components:** C03, C11, C15.
- **Functions:** Send → sent and kept (the man reads it in HP-22); a fee per answer is logged to N51.
- **States:** draft; sent; queued offline.
- **Data & rules:** answer stored as a record; one answer, not an open chat; the man can book or ask again later.

### N46 · Bookings list [P] — changed
- **Verb:** Step up. **Who:** a verified professional. **Holds part of the merged PR-35** (Δ036).
- **From → to:** E4 → PR-22, PR-23, E5, PR-24.
- **Layout** [inventory + decided]: Help route → requests · upcoming · past → filter by mode → "Funded" or "Waitlisted" tag → **"Add to my calendar" per booking (C46); practice calendar sync [R: approved in principle; §12.3 stop and a POPIA check first]** (Δ149).
- **Components:** C03, C14, C16, C46.
- **Functions:** a booking → PR-22 or E5.
- **States:** empty; requests waiting; offline cached.
- **Data & rules:** handles and times only; sessions are free to the man. PR-35 merged (folded) into N46 and N51 (Δ036; which parts went where is not itemised).
- **Since 20 Oct:** Δ036, Δ149.

### PR-22 · Booking request detail [P] — keep
- **Verb:** Step up. **Who:** a verified professional.
- **From → to:** N46 → N46.
- **Layout** [inventory]: Help route → mode (call, video, text, in person) → day → time → ★"Confirm" → "Decline with a kind line" → "Propose another time".
- **Components:** C03, C11, C15.
- **Functions:** confirm or decline; the man is told; reminders are set.
- **States:** requested; confirmed; declined; cancelled.
- **Data & rules:** booking record. SMS reminders to the man are opt-in; his number is never shown to the pro.

### PR-23 · Reschedule, cancel or no-show [P] — keep
- **Verb:** Step up. **Who:** a verified professional.
- **From → to:** N46 → N46.
- **Layout** [inventory]: Help route → new time → reason → "Mark as no-show".
- **Components:** C03, C15.
- **Functions:** move, cancel or record a no-show; the man is told.
- **States:** moved; cancelled; no-show recorded.
- **Data & rules:** booking record; no penalty to the man; pay for a no-show slot is OPEN.

### PR-24 · Details he shared with you [D] — changed
- **Verb:** Step up. **Who:** the one professional he shared with.
- **From → to:** N46 or E5 → back; PR-52 (only if he consented to share tool use).
- **Layout** [inventory]: Help route → real name → area → emergency contact → shared date → "He can revoke this." → link to "His tool use and trends" (PR-52), shown only with his consent.
- **Components:** C03, C11, C16.
- **Functions:** view; if revoked, they disappear.
- **States:** shared; revoked; not shared.
- **Data & rules:** shared with this professional only (N28 consent receipt; he manages it in ST-18). Identified pro-to-pro consults only with his permission. **Tool use and trends: with his consent, facts and charts only, no auto "patterns", no AI** (Δ042, Δ141; detail in PR-52).
- **Since 20 Oct:** Δ042, Δ141.

### PR-48 · Request journal entries [D] — NEW
- **Verb:** Step up. **Who:** a professional in a care relationship with the man (a booking, care thread or claimed case).
- **From → to:** PR-13 or E5 → back (request sent); his answer → PR-49.
- **Layout** [Claude layout on decided rules]: Help route → what he's asking for and why (short line) → line shown to the man: **he chooses which entries or parts to send, or declines at no cost; the pro may need to act if an entry shows serious risk** (wording lawyer-checked, UNSIGNED) → ★"Send request".
- **Components:** C03, C11, C15.
- **Functions:** Send → the man decides; nothing is shared until he sends.
- **States:** sent; declined (no reason); answered; rate limit reached (limit OPEN); offline (queued).
- **Data & rules:** **a pro may ask; he picks entries or parts, or declines; the shared copy goes to the encrypted clinical store for that pro only; grootmen cannot request; sessions are never conditional on sharing; rate-limited** (Δ015). **Only for men in his care** (Δ063). Everything else in the journal still never leaves his phone.
- **Since 20 Oct:** Δ015, Δ063.
- **Source:** canonical 24 Oct (journal requests), 25 Oct (care relationship).

### PR-49 · Shared journal entries [D] — NEW
- **Verb:** Step up. **Who:** the one professional the man shared entries with.
- **From → to:** PR-48 (his answer) or E5 → back.
- **Layout** [Claude layout on decided rules]: Help route → the entries or parts he chose, with the date shared → "He can stop future sharing." → notes link (PR-26).
- **Components:** C03, C11, C16.
- **Functions:** read; the view is logged.
- **States:** shared; he stopped future sharing (existing copy stays per the record rules — retention OPEN, lawyer).
- **Data & rules:** **shared copy in the encrypted clinical store, for that one pro only; he can stop future sharing** (Δ015). What happens to copies already shared when he stops is not stated (OPEN).
- **Since 20 Oct:** Δ015.
- **Source:** canonical 24 Oct.

### PR-50 · Set a task (pro) [D] — NEW
- **Verb:** Step up. **Who:** a professional, for a man in his care.
- **From → to:** PR-13 or E5 → back (the task reaches him as a card to accept or decline).
- **Layout** [Claude layout on decided rules]: Help route → the task (app or real life) → optional: part of a structured activity plan [P: regulatory adviser to confirm first] → line: "He decides. It's only active once he accepts, and he can drop it any time." → ★"Send to him".
- **Components:** C03, C15, C11.
- **Functions:** Send → he accepts or declines; when done, **the setter or a co-signer confirms; staff can confirm after a wait (wait OPEN)** (Δ014). **The setter is told of completion only if the man opts in** (Δ020).
- **States:** sent; accepted; declined (no reason, no penalty); done and confirmed; offline (queued).
- **Data & rules:** **tasks only for men in his care** (Δ063). **A pro may set a structured activity plan, using tasks; the regulatory adviser should confirm before real use** (Δ134). Man Power: per-task amounts superseded; a confirmed real-life action counts once a day, only if he has Man Power on (Δ123). Sessions, check-ins, help and crisis steps never earn.
- **Since 20 Oct:** Δ014, Δ020, Δ063, Δ123, Δ134.
- **Source:** canonical 24 and 25 Oct.

### PR-52 · His tool use and trends (with consent) [D] — NEW
- **Verb:** Step up. **Who:** a professional whose man consented to share his tool use.
- **From → to:** PR-24 or E5 → back.
- **Layout** [Claude layout on decided rules]: Help route → **facts and charts of his consented data only** (which tools, how often, over time) → line: "No automatic 'patterns' about him. Ask him what it means." → "He can stop sharing this."
- **Components:** C03, C11.
- **Functions:** read; the view is logged.
- **States:** consent not given (screen not reachable); consent withdrawn; too little data.
- **Data & rules:** **rule-based patterns stay on his phone; with consent, his pro sees tool use and trends; no AI** (Δ042). **No auto-generated "patterns" about one man** (Δ141). **MHRA flag: a pro monitoring trends looks like a clinical monitoring task; the regulatory adviser must review it before real users** (Δ042).
- **Since 20 Oct:** Δ042, Δ141.
- **Source:** canonical 24 and 25 Oct.

### PR-25 · Before the session [P] — changed
- **Verb:** Step up. **Who:** a professional starting a session.
- **From → to:** E5 → N47 or in-person.
- **Layout** [inventory + decided]: Help route → his consent for this session → **identity: in full at the first session, then a quick confirm** → **his location today (every session)** → emergency plan → ★"Start".
- **Components:** C03, C16, C15.
- **Functions:** confirm each item → start.
- **States:** missing item blocks "Start"; offline.
- **Data & rules:** consent and location note in the clinical record. HPCSA Booklet 10 consent elements. Wording CLINICIAN-UNSIGNED. **Location checked every session; identity in full at the first session (APA/ATA; clinician to confirm)** (Δ063).
- **Since 20 Oct:** Δ063.

### E5 · Session thread [B] — keep
- **Verb:** Step up. **Who:** a professional and a man with a booking.
- **From → to:** N46 → PR-25, PR-26, PR-24, PR-48, PR-49, PR-50, PR-52, PR-31, PR-33, N48.
- **Layout** [mock-up B]: Help route → client handle → session N of M → ★"Start" → private note (only you) → messages → "Flag this thread for supervision" → note templates [D] → optional PHQ-9 and GAD-7 trend [D].
- **Components:** C03, C12, C15.
- **Functions:** open; start (PR-25); notes (PR-26).
- **States:** before; during; after; offline.
- **Data & rules:** notes in the clinical store; private process notes never shared. A positive answer on PHQ-9 item 9 goes to a human only (rule CLINICIAN-UNSIGNED). He never starts a thread outside a booking. No stickers. No typed reason needed for a session thread he's already part of (Δ063, as PR-08).

### N47 · Session room [R] — keep
- **Verb:** Step up. **Who:** a professional and a man in session.
- **From → to:** PR-25 → PR-26.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to PR-27.
- **Layout** [inventory]: Help route → audio or video → audio-first fallback → captions → SASL interpreter option → timer → end → notes side panel.
- **Components:** C03, C15.
- **Functions:** talk; end the session.
- **States:** weak signal; dropped; reconnecting.
- **Data & rules:** not recorded. Calls need a relay server (decide at deployment; a §12.3 stop). Captions in-country only. The demo needs no live calls.

### PR-26 · Session notes [D] — keep
- **Verb:** Step up. **Who:** the treating professional.
- **From → to:** E5, N47 or PR-49 → PR-28.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from PR-27, PR-30.
- **Layout** [inventory]: Help route → structured note → templates → ★"Sign and lock" → amendment history.
- **Components:** C03, C15, C22.
- **Functions:** write; sign; later changes become signed amendments.
- **States:** draft; signed; amended.
- **Data & rules:** MCSA's encrypted clinical store; only he sees them, and the man on request. Retention set with the lawyer (OPEN). Voice input allowed; the browser may send audio offshore (s72 flag for the lawyer).

### PR-27 · AI transcript and summary sign-off [R] — changed
- **Verb:** Step up. **Who:** the treating professional.
- **From → to:** N47 → PR-26 (roadmap only).
- **Layout** [inventory; roadmap]: Help route → "AI-drafted" label → transcript to check → summary from the signed transcript → Approve / Edit / Reject.
- **Components:** C03, C15.
- **Functions:** none live: the screen is designed, not built.
- **States:** draft; signed off; rejected; man refused transcription.
- **Data & rules:** **stays on the roadmap, off until legally cleared; not built now** (Δ038). **The 29 Sept spec's "AI scribe inside scope" is out of date; the canonical file wins** (Δ021). Never on the crisis path. The man can refuse and still be seen. Audio deleted straight after transcription, if ever built.
- **Since 20 Oct:** Δ021, Δ038.

### PR-28 · Export notes to my practice system [D] — keep
- **Verb:** Step up. **Who:** the treating professional.
- **From → to:** PR-26 → back.
- **Layout** [inventory]: Help route → choose notes → format → ★"Export" → "This is logged."
- **Components:** C03, C16, C15.
- **Functions:** export; logged.
- **States:** preparing; done; failed.
- **Data & rules:** export logged in the audit chain; he can export to his own practice system (canonical).

### PR-29 · His request for his notes [D] — keep
- **Verb:** Proof. **Who:** the treating professional.
- **From → to:** E4 → back.
- **Layout** [inventory]: Help route → "He asked for his notes" → date asked → response due (OPEN) → ★"Release".
- **Components:** C03, C11, C15.
- **Functions:** review; release to the man.
- **States:** new; released; overdue.
- **Data & rules:** release logged; the man sees his notes on request; private process notes stay locked.

### PR-30 · Correction request from him [P] — keep
- **Verb:** Proof. **Who:** the treating professional.
- **From → to:** E4 → PR-26.
- **Layout** [inventory]: Help route → what he says is wrong → "Correct by amendment" → "Keep, with his statement attached".
- **Components:** C03, C11, C15.
- **Functions:** decide; the man is told.
- **States:** new; corrected; kept with statement.
- **Data & rules:** recorded as an amendment; POPIA s24 (Pro spec P16).

### PR-31 · Ask for edit history [D] — keep
- **Verb:** Step up. **Who:** a professional who needs earlier versions of a man's post or message.
- **From → to:** PR-13 or E5 → MD-16 (a staff moderator decides) → PR-32.
- **Layout** [inventory]: Help route → which item → reason (required, C43) → ★"Send to staff moderators".
- **Components:** C03, C43, C15.
- **Functions:** a staff moderator decides; if yes, it is sent (with its protective confirm on the moderator's side).
- **States:** pending; sent; refused (with reason).
- **Data & rules:** the reason is logged in the audit chain. Edit history is staff moderators only; sent to a pro on request only; sending it is on the protective-confirmation list (25 Oct).

### PR-32 · Edit history received [D] — keep
- **Verb:** Step up. **Who:** the requesting professional.
- **From → to:** PR-31 → back.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from MD-16.
- **Layout** [inventory]: Help route → earlier versions with times → who sent it.
- **Components:** C03, C11.
- **Functions:** read.
- **States:** available; access ended (period OPEN).
- **Data & rules:** read-only; access logged; never forwarded.

### PR-33 · Refer out [D] — keep
- **Verb:** Step up. **Who:** a professional referring a man on.
- **From → to:** E5 or PR-13 → PR-34.
- **Layout** [inventory]: Help route → to: another professional, a psychiatrist, a verified outside service, or a grootman via the coordinator → his consent to share → what is shared → ★"Send".
- **Components:** C03, C16, C25, C15.
- **Functions:** pick where; the man agrees; sent and tracked.
- **States:** waiting for his yes; sent; refused.
- **Data & rules:** disclosure needs his written consent (NHA s14). Never paid per referral. Pro-to-pro chat is [R].

### PR-34 · My referrals [D] — keep
- **Verb:** Step up. **Who:** a referring professional.
- **From → to:** PR-33 or E4 → back.
- **Layout** [inventory]: Help route → each referral: where, date, status.
- **Components:** C03, C16, C17.
- **Functions:** track status.
- **States:** sent; received; booked; closed.
- **Data & rules:** status only; "Where's my referral?" tracking.

### PR-35 · Sponsor-funded sessions — REMOVED
- Folded into N46 bookings and N51 pay (Δ036).

### PR-36 · My lessons [P] — keep
- **Verb:** Grow. **Who:** a verified professional who writes content.
- **From → to:** E4 → N120, PR-37, PR-38, PR-39.
- **Layout** [inventory]: Help route → lessons and courses he wrote, with status (draft, in second review, live, returned) → "Mark applicable" → ★"New lesson" → "Outline help from a paper" (PR-38).
- **Components:** C03, C16, C15, C17.
- **Functions:** open or start a lesson; send for second review.
- **States:** empty ("Nothing written yet"); drafts; in review; live; returned with comments; offline (drafts saved on the phone).
- **Data & rules:** content and authorship only; no man's data. Lessons sit in Better Man. Every course is signed by a pro, with sources cited.

### N120 · Lesson authoring: SMART templates [D] — changed
- **Verb:** Grow. **Who:** the professional who wrote the lesson.
- **From → to:** PR-36 → PR-37.
- **Layout** [inventory]: Help route → "This lesson is applicable" switch (only applicable lessons offer "Put it to work this week?") → 2 to 3 SMART templates (specific, measurable, achievable, relevant, time-bound) → rule fields the app fills from his own choices (dates, counts, which striving pick it serves) → "Sensitive lesson" switch (anger, alcohol, debt crisis) → preview as the man sees it (N115) → ★"Sign templates".
- **Components:** C03, C16, C15.
- **Functions:** mark applicable; write; sign; live after second review.
- **States:** draft; signed; returned; sensitive (templates only); offline drafts.
- **Data & rules:** templates only; no AI reads any man's data. Pro template now. **The AI drafting aid stays on the roadmap, off until legally cleared; not built now** (Δ038). Sensitive templates need a clinician's eye, COPY-UNREVIEWED until then.
- **Since 20 Oct:** Δ038.

### PR-37 · Second-expert review [P] — keep
- **Verb:** Grow. **Who:** a second verified professional.
- **From → to:** a review request on E4 → PR-36 (author's view updated).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N120; out to AD-10.
- **Layout** [inventory]: Help route → the lesson and its templates → sources → comment box → ★"Approve" → "Return with comments".
- **Components:** C03, C11, C15.
- **Functions:** approve or return; the author is told.
- **States:** waiting; approved; returned; reviewer conflict ("You wrote this; pick another reviewer").
- **Data & rules:** review comments kept with the lesson record. "Each track is reviewed by a second expert" is current L1 copy [B]. The reviewer cannot be the author.

### PR-38 · Course outline drafting help [P] — changed
- **Verb:** Grow. **Who:** a professional turning his paper or thesis into a course.
- **From → to:** PR-36 → PR-36 (as a draft lesson).
- **Layout** [inventory]: Help route → upload a paper (PDF) → licence check: "Do you hold the rights to use this?" → section headings and keywords pulled from the paper by rules → suggested topics matched to a list of men's needs → outline he edits → ★"Sign and save as draft".
- **Components:** C03, C15, C16.
- **Functions:** upload; rules pull headings and keywords; edit; sign.
- **States:** processing; ready; no headings found; licence not confirmed (blocks saving); offline: upload needs signal.
- **Data & rules:** papers hold no men's data. The non-LLM path is [P] (master prompt §Q-1, proposed, not approved). **LLM outline drafting stays on the roadmap, off until legally cleared** (Δ038). Copyright checked per document.
- **Since 20 Oct:** Δ038.

### PR-39 · Host a live talk (Indaba) [P] — keep
- **Verb:** Grow. **Who:** a verified professional.
- **From → to:** PR-36 or E4 → back.
- **Layout** [inventory]: Help route → title → date and time → audio or video → transcript and captions plan → moderated Q&A on or off → ★"Submit for scheduling".
- **Components:** C03, C15, C46.
- **Functions:** propose; staff schedule it; it appears in Better Man (Courses).
- **States:** proposed; scheduled; live; recorded for webinars (with his agreement); cancelled.
- **Data & rules:** public content; men's Q&A questions are moderated before he sees them (MD-28). Indaba live talks sit under Courses (Δ087). Free webinars need no account.

### PR-40 · Rally moments and pinned resources [B] — keep
- **Verb:** Back-up. **Who:** a verified professional.
- **From → to:** E4 "rally moments waiting" → A12 rally moment; A10 Fireside.
- **Layout** [mock-up B]: Help route → rallies waiting for an expert word → "Answer" → in a Fireside: "Pin a resource".
- **Components:** C03, C12, C15.
- **Functions:** add a word to a rally (shows at once); pin a resource in a Fireside.
- **States:** none waiting; waiting; answered; offline queue.
- **Data & rules:** public posts. Experts still post in Firesides and rallies. Experts never send or receive stickers. The flow beyond E4 and A10 is [P].

### N48 · Supervision [P] — keep
- **Verb:** Back-up. **Who:** a verified professional and his supervisor.
- **From → to:** E4 or E5 "Flag this thread for supervision" → back; PR-53.
- **Layout** [inventory + decided]: Help route → threads he flagged → supervision schedule → ★"Book supervision" → **an optional support offer (never a forced or single-session debrief, Δ154)** → pro huddle (PR-53).
- **Components:** C03, C16, C15.
- **Functions:** flag a thread or book time; a supervisor follows up.
- **States:** none flagged; flagged; booked; done.
- **Data & rules:** supervisor access is scoped and logged; men's identities hidden by default. Supervision from launch. The link on E4 is [B]; the screen is [P].

### PR-53 · Pro huddle [D] — NEW
- **Verb:** Back-up. **Who:** verified professionals (one huddle for pros; a separate cross-role huddle exists).
- **From → to:** E4 or N48 → back.
- **Layout** [Claude layout on decided rules]: Help route → shared purpose line (Δ166, all staff huddles) → the huddle thread → **monthly reflective round: opt-in, with a clear "skip"** (Δ154) → line: "No names or details that could identify a man." → link to the cross-role huddle (X-42) → the outside confidential support line (by label).
- **Components:** C03, C12, C15.
- **Functions:** post; join or skip the reflective round.
- **States:** no round this month; offline (queued).
- **Data & rules:** **one staff huddle each for moderators, grootmen and pros, plus a cross-role huddle with no identifiable cases** (Δ129). **No forced debriefs; use of the outside line is never reported to managers** (Δ154). Applying "no identifiable cases" inside the pro huddle too is a Claude proposal (clinical supervision of named cases stays in N48).
- **Since 20 Oct:** Δ129, Δ154, Δ166.
- **Source:** canonical 25 and 26 Oct.

### PR-41 · What the system watches — MERGED into MD-21
- One staff "what the system watches" page for all roles (Δ036; staff see what MCSA records, Δ020).

### PR-42 · My record [D] — changed
- **Verb:** Proof. **Who:** every professional.
- **From → to:** Settings or E4 → back; MD-21 (what the system watches).
- **Layout** [inventory + decided]: Help route → his own audit entries: event type, time, the reason he typed → link: "What the system watches" (MD-21) → **his team's Flexes (X-41), if he opted in — hidden for pros until the lawyer checks HPCSA** → "Ask for a correction".
- **Components:** C03, C16, C15.
- **Functions:** read; ask for a correction.
- **States:** empty; loaded; offline.
- **Data & rules:** his own entries only; never a man's content or identity; staff A can never read staff B's record (ST2). **Staff see what MCSA records about their work** (Δ020). **No Man Power for staff work** (Δ019). **Flexes: opt-in, team boards only, care actions never speed or volume** (Δ132, Δ152); **pros on any board only after the lawyer checks HPCSA** (Δ019 working assumption).
- **Since 20 Oct:** Δ019, Δ020, Δ132, Δ152.

### PR-43 · Exposure and breaks [D] — keep
- **Verb:** Back-up. **Who:** a professional reviewing distress items.
- **From → to:** /review or E4 → back.
- **Layout** [inventory]: Help route → time on shift → items reviewed → ★"Take a break" → "The queue holds."
- **Components:** C03, C11, C15.
- **Functions:** at a limit, a break is offered; new non-urgent items go to others.
- **States:** under limit; limit reached; on break.
- **Data & rules:** his own counts only. Limits set in config by the operator (OPEN, inventory); the 26 Oct rule has the clinical lead set the moderator exposure number and the pro case cap — whether that covers this screen's limit is Claude's reading. Never delays a tier-1 ticket or removes him from the broadcast without his action (ST7). Open-case cap per pro as N45 (Δ153).

### PR-44 · Awards and ratings (professional view) [P] — changed
- **Verb:** Proof. **Who:** a verified professional.
- **From → to:** E4 or N49 → back; PR-47 (below threshold).
- **Layout** [inventory + decided]: Help route → "Men can rate professionals. Ratings are seen by MCSA staff only." → **"Professional awards come from MCSA staff, as part of staff thanks."** (Δ170) → **his private personal-best view (never compared)** (Δ008) → no scores or counts shown to men.
- **Components:** C03, C11.
- **Functions:** read; staff contact him if quality support is needed.
- **States:** award given (staff thanks); quality check-in from staff; below threshold (→ PR-47).
- **Data & rules:** ratings held by staff (N112 oversight); threshold OPEN. **Pro awards are staff-only, folded into staff thanks (HPCSA testimonial risk)** (Δ170) — the inventory's "Men vote in awards… announced at conferences" is superseded. **No public leaderboards; no ranking** (Δ008). The pro-hides-a-bad-rating feature is parked while ratings stay staff-only.
- **Since 20 Oct:** Δ008, Δ170.

### N50 · CPD course [D] — changed
- **Verb:** Grow. **Who:** a verified professional.
- **From → to:** E4 or N107 → back.
- **Layout** [inventory + decided]: Help route → onboarding course modules, including **"Working with men" (the clinical lead owns it; content OPEN)** (Δ190) → progress → completion certificate (once accredited).
- **Components:** C03, C16, C15.
- **Functions:** work through modules; certificate when accreditation exists.
- **States:** not started; in progress; complete; "Accreditation not yet in place".
- **Data & rules:** his progress only. CPD accreditation is applied for after the competition; until then the copy says "intend to", never "accredited".
- **Since 20 Oct:** Δ190.

### PR-45 · Pause or step back [P] — changed
- **Verb:** Foundation. **Who:** a verified professional.
- **From → to:** Settings or E4 → PR-46.
- **Layout** [inventory + decided]: Help route → "Pause for a while" or "Step back" → what happens to bookings, tickets and care threads → ★"Confirm" (one tap) → the undo window.
- **Components:** C03, C15, C19.
- **Functions:** **one tap with an undo window; his claims (tickets) hand over at once** (Δ114) → PR-46 for the rest.
- **States:** undo window open; paused (off the rota, profile hidden); returning; leaving.
- **Data & rules:** status change logged; handover comes first; no man left hanging. Undo window length OPEN.
- **Since 20 Oct:** Δ114.

### PR-46 · Hand over open work [P] — keep
- **Verb:** Step up. **Who:** a pausing or leaving professional.
- **From → to:** PR-45 → N105.
- **Layout** [inventory]: Help route → open bookings, claimed tickets, open care threads, unanswered questions → for each: "Hand to…" and a handover note.
- **Components:** C03, C16, C15.
- **Functions:** hand over each item; each man is told who is taking over; notes stay in the clinical store.
- **States:** items left; all handed over; a staff member takes what no one accepts.
- **Data & rules:** records keep their full retention. Who holds the clinical record when a pro leaves is **[LAWYER] OPEN** (Pro spec C11).

### N105 · Goodbye (professional) [P] — changed
- **Verb:** Foundation. **Who:** a professional who stepped back.
- **From → to:** PR-46 → signed out.
- **Layout** [inventory + decided]: Help route → "Thank you for the time and skill you gave our men. It mattered." → **custom big-ups and a breakdown of his stats** (sessions held, men helped in total, on-call hours; aggregate only) (Δ114) → optional letter of appreciation (PDF) → "Anything we could do better?"
- **Components:** C03, C11, C15.
- **Functions:** read; download the letter; sign out.
- **States:** shown once.
- **Data & rules:** summary shown to him only; aggregate counts only; no guilt or "are you sure" pressure. Δ114 names men and moderators; applying the big-ups to pros is the skeleton's mapping.
- **Since 20 Oct:** Δ114.

### PR-47 · Suspended, lapsed or removed [P] — keep
- **Verb:** Foundation. **Who:** a professional whose status changed.
- **From → to:** PR-05, PR-44, PR-54 or a staff decision → appeal or account closed.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N112.
- **Layout** [inventory]: Help route → what changed (registration lapsed, suspended, below the rating threshold, conduct decision) → the reason → what happens to his open work → ★"Ask for a second look".
- **Components:** C03, C09, C11, C15.
- **Functions:** verified marker removed; off the rota; open work moves to others; he can appeal.
- **States:** suspended; lapsed (restored on a passed re-check); removed; appeal pending; appeal outcome.
- **Data & rules:** decision and note logged in the audit chain; rating threshold OPEN. Reports about staff go away from the person reported. A different person reviews appeals.

### PR-54 · A report about you [P] — NEW
- **Verb:** Proof. **Who:** a professional a man has reported.
- **From → to:** a neutral notification or E4 → "Give your account" → back; PR-47 if his status changes.
- **Layout** [4 Sep design]: Help route → "A report about you" · status ("Under review", opened date) → what was reported in plain words (e.g. "A man reported a message you sent him.") → "Your verified mark stays up while this is looked at. If it comes down, you are told why and by whom." → type (e.g. boundary) and who reviews it ("Moderation + supervision") → where it is: reported · read by a moderator · waiting on you · then your supervisor sees both sides → ★"Give your account".
- **Components:** C03, C09, C11, C15.
- **Functions:** Give your account → his side is recorded; the reviewers decide.
- **States:** under review; waiting on him; decided (cleared, or → PR-47); appealed.
- **Data & rules:** the reporter is never named to him. Reports about staff go away from the person reported; a different person handles appeals. The 4 Sep design marks "who may start contact" OPEN; pros never start a DM with a man (N42). Whether the verified mark stays up during every review is from the 4 Sep design and not confirmed in the canonical file — confirm. The 4 Sep report number shown is design sample data, not reused.
- **Source:** 4 Sep Screens artifact, screen labelled E 10 there, "Report received" (4 Sep numbering).


## §9 · Moderators

_40 entries._

### N61 · Moderator onboarding and training [D/P] — changed
- **Verb:** Foundation. **Who:** a newly hired moderator, either tier: staff moderator (safety work) or room moderator (Fireside rules, pins, first-line removals).
- **From → to:** MD-26 (invite link) → MD-01 (notice) → MD-02 (role consents, X-36) → X-37 (customisation) → /mfa/enrol → N61 → MD-03; MD-20 (practice shift). Order per Δ157; where training and MFA sit in it is not stated (Claude's placement).
- **Layout** [inventory + decided]: Help route → **shared purpose line** (Δ166) → **moderator goal: "Keep the rooms safe so men can be honest." — exposure to hard content is named openly and carried with support** (27 Oct goals by role) → role explanation for his tier, in plain staff language → what each tier may and may never see (table) → training modules: QPR, the moderator runbook, safe-messaging basics, room rules, the "help is never gated" rule [D/P] (QPR and safe-messaging content CLINICIAN-UNSIGNED) → runbook sign-off [D/P] → progress → "Finish training before any live queue opens."
- **Components:** C03, C16, C15, C09.
- **Functions:** work through modules; sign off the runbook; live queues stay locked until training and MFA are complete.
- **States:** loading; module saved part-way; offline (saved training readable; sign-off needs signal); error on sign-off (kept, retry); demo (synthetic examples only).
- **Data & rules:** training progress and sign-off date in the operational store; visible to him and admins. **Two paid tiers, hired from outside; they join by an invite link after screening** (Δ214). Background checks and the hiring agreement are OPEN (lawyer). Training content is OPEN until written and reviewed. Who does the safety work for the demo and hallway test must be named (OPEN).
- **Since 20 Oct:** Δ157, Δ166, Δ214.

### MD-26 · Join by invite link [D] — NEW
- **Verb:** Foundation. **Who:** a moderator hired and screened outside the app, opening his invite link.
- **From → to:** the invite link (sent by an admin, N72) → /signin or account creation → MD-01; A1's moderator option explains this path.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to N61.
- **Layout** [Claude layout on decided rules]: Help route → "You've been invited to moderate for MCSA" → his tier (staff moderator or room moderator) → what happens next: notice → your consents → set up → training → ★"Accept and continue" → "This isn't me" (reports a wrong invite).
- **Components:** C03, C11, C15.
- **Functions:** Accept → MD-01; wrong invite → admins told.
- **States:** link expired (expiry OPEN); link already used; offline ("Needs signal").
- **Data & rules:** **moderators join only by an invite link from an admin, after screening during hiring** (Δ157); **two paid tiers, hired from outside** (Δ214). There is no in-app moderator application. Link single-use [Claude proposal].
- **Since 20 Oct:** Δ157, Δ214.
- **Source:** canonical 26 Oct (onboarding fork); Master Plan §9 row C15 (accepted 31 Oct).

### MD-01 · Staff notice (read and acknowledge) [P] — changed
- **Verb:** Foundation. **Who:** every new moderator, and every moderator after the notice wording changes.
- **From → to:** MD-26, or sign-in after a wording change → MD-02; MD-21, MD-22.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N61.
- **Layout** [inventory]: Help route → on a changed notice: "What changed" summary first → what is recorded about him: account, every privileged action, the reason he types before opening a queue → link: "What the system watches you for" (MD-21) → who can see each item → how long each is kept (OPEN: "not yet decided") → his rights to see and correct his data; how to complain to the Information Regulator → ★"I've read this".
- **Components:** C03, C11, C25, C15.
- **Functions:** acknowledge → recorded with the content-hashed wording version → MD-02.
- **States:** loading; offline ("Needs signal to record this"); error (nothing recorded, retry); changed-wording version.
- **Data & rules:** acknowledgement in the consent mechanism, with a staff purpose set; readable in MD-22. Notice is not consent (Staff Trust rule 3). Lawful basis per purpose: lawyer (SC0, OPEN). Wording COPY-UNREVIEWED. **This is the "notice" step of the moderator path: invite → notice → role consents → customisation** (Δ157, Δ214).
- **Since 20 Oct:** Δ157, Δ214.

### MD-02 · Optional staff consents [P] — changed
- **Verb:** Foundation. **Who:** every moderator.
- **From → to:** MD-01 → X-37 (customisation) → /mfa/enrol (first time), or MD-03 when changed later.
- **Layout** [inventory + decided]: Help route → only purposes he can decline without losing access (e.g. pilot feedback contact), one switch each, off by default → **"Join Flexes (team board)" — off by default** (Δ152) → "Saying no changes nothing about your work." → ★"Continue".
- **Components:** C03, C16, C25, C15.
- **Functions:** set each switch; Continue; each choice recorded; changeable later in Settings.
- **States:** loading; offline (queued, "not sent yet"); error (kept, retry).
- **Data & rules:** consent records with wording version; visible to him and admins. A test must prove a moderator who declines everything can still do every duty (SC3). **Flexes are opt-in per staff member; not joining is never visible to anyone or held against him** (Δ152; X-41). **This is the moderator's role-consents step (Δ157), i.e. his view of the shared "Role consents (staff)" screen X-36.**
- **Since 20 Oct:** Δ152, Δ157.

### MD-03 · Shift hub (Today) [P] — changed
- **Verb:** Back-up. **Who:** both tiers, on phone or laptop.
- **From → to:** sign-in → D1, /moderate, MD-07, MD-12, MD-13, MD-14, MD-27, MD-28, N56, N57, N59, MD-19, MD-20, /review (staff tier); N58, MD-18.
- **Layout** [inventory + decided]: Help route → status strip (C09) → queue counts he may see: reports, held posts, rally requests, next-shift words, appeals (staff tier only), **distress queue (staff tier only, with his exposure budget, Δ196)** → worried-flag marker count for staff moderators: "N flags exist, handled by the on-call team" (MD-14) → who else is on shift (handles and tier only) → whether an on-call professional is on duty (yes/no) → exposure budget left (N58) → "Start shift" / "End shift" → handover note from the last shift (MD-18) → **support line after a distress shift, a hard case or an appeal overturned, and a weekly thank-you** (Δ128).
- **Components:** C03, C09, C11, C16, C15.
- **Functions:** Start shift → read handover → pick a queue → End shift with a handover note.
- **States:** empty ("Nothing waiting. Quiet rooms get a visit, not a warning."); loading; offline (queues need signal; cached policy and training only, no men's content cached); degraded; demo (C08); unsigned clinical rules banner.
- **Data & rules:** shift start and end stored; counts only, no post text. Room moderators see only their own Fireside's items. **No AI on this screen or any moderator screen.** Counts are never used to rank moderators.
- **Since 20 Oct:** Δ128, Δ196.

### D1 · Room health [B] — keep
- **Verb:** Back-up. **Who:** both tiers; room moderators see only their own Firesides.
- **From → to:** MD-03 → MD-04 (rules, pins and auto-rules), MD-07, MD-23.
- **Layout** [mock-up B]: Help route → Firesides list with their moderators and state [B] → signals, labelled "never about one man" [B] → "Quiet rooms get a mentor visit, not a warning." [B]. Fix: the stat-row wrapping [D].
- **Components:** C03, C16, C11.
- **Functions:** a room → MD-04.
- **States:** empty (no rooms assigned); loading; offline (needs signal); error; demo [B].
- **Data & rules:** room-level signals only; no ranking of rooms; no per-man numbers.

### MD-04 · Room rules, pins and auto-rules [D] — changed
- **Verb:** Back-up. **Who:** room moderator for his Fireside; staff moderators for any room. **Holds the merged MD-05 and MD-06** (Δ064).
- **From → to:** D1 → saved changes show on the member's Room rules screen; held items → MD-07.
- **Layout** [inventory + decided]: Help route → **three tabs** (Δ064): **Rules** — numbered rules, short title and one plain line; add, edit, reorder, delete; preview as a member sees it · **Pins** — current pins in order; pin, unpin, reorder; pin limit OPEN; experts' pinned resources follow the A10 rules (moderator or verified expert only) · **Auto-rules** — rule switches: hold posts with links · hold posts from brand-new accounts · listed scam words (held, not removed) · near-duplicate detection; scam-word list editor; "These are fixed rules, not AI." (Δ213); threshold per rule OPEN (moderation lead, Δ121) → ★"Save" ("Members see this at once").
- **Components:** C03, C14, C16, C15.
- **Functions:** edit, preview, save; each change logged.
- **States:** empty ("No room rules yet. The MCSA house rules still apply."); loading; offline (draft kept on the phone, "Needs signal to save"); error (draft kept, retry).
- **Data & rules:** rules text public to room members; each edit goes to the audit store. Room rules add to the house rules, never override them, and can never limit help (LOCKED). **Room auto-rules can only shape or hold a post, never remove it or sanction anyone** (Δ045); **auto-rules never touch the help route, a crisis ticket or the heavy-words pre-sort** (inventory MD-06). No AI, ML or classifier (Δ044, human only).
- **Since 20 Oct:** Δ044, Δ045, Δ064, Δ121, Δ213.

### MD-05 · Pinned posts manager — MERGED into MD-04
- Rules, pins and auto-rules are one screen with three tabs (Δ064).

### MD-06 · Room auto-rules — MERGED into MD-04
- Rules, pins and auto-rules are one screen with three tabs (Δ064).

### MD-07 · Held posts (approve or remove) [D] — changed
- **Verb:** Back-up. **Who:** room moderator for his Fireside; staff moderators anywhere.
- **From → to:** MD-03 or D1 → approve (post goes live) or MD-09 (remove); MD-27 (a spam burst).
- **Layout** [inventory + decided]: Help route → **first: held posts about anger or harm at home (staff tier only), at the front of the queue** (Δ064) → each held post: room, time, which auto-rule held it, text → "Approve" / "Remove".
- **Components:** C03, C43, C44, C15.
- **Functions:** approve or remove with a reason; the author gets a plain notice either way.
- **States:** empty ("Nothing held"); loading; offline (needs signal); claimed by another moderator (locked); error.
- **Data & rules:** held text in the operational store; decisions logged in the audit store. Anger or harm-at-home posts stay hidden from public view until a human has looked; they are offered help first, never perpetrator-framed. **A staff moderator reviews and escalates them; risk to others goes to the on-call pro** (Δ064; settles the inventory's OPEN). Mandatory-reporting and duty-to-warn rules are OPEN (lawyer). Typed reason once per queue per shift (Δ064).
- **Since 20 Oct:** Δ064.

### MD-27 · Spam burst: hold all [D] — NEW
- **Verb:** Back-up. **Who:** a staff moderator facing a burst of near-identical posts (room moderators for their room [Claude proposal]).
- **From → to:** MD-07, MD-03 or /moderate (burst banner) → back.
- **Layout** [Claude layout on decided rules]: Help route → the burst: how many posts, which rooms, the shared text (matched by the near-duplicate rule) → ★"Hold all" (one tap) → then "Remove all" with one reason and an automatic notice to each author → "Release" per post.
- **Components:** C03, C44, C15, C20.
- **Functions:** **one tap holds the whole burst; removal can be done in bulk with one reason and an automatic notice to each author** (Δ064). Bulk removal keeps a confirm [Claude proposal: it acts on many men at once].
- **States:** held; a hold older than 24 hours is flagged (value OPEN); released; removed; offline (needs signal).
- **Data & rules:** **near-duplicate detection and hold-only filters are rules, not AI** (Δ213). Every author still gets the appeal route in his notice. Help is never held.
- **Since 20 Oct:** Δ064, Δ213.
- **Source:** canonical 25 Oct; Master Plan §9 row C14 (accepted 31 Oct).

### N60 · Room requests approval [P] — changed
- **Verb:** Back-up. **Who:** staff moderators.
- **From → to:** a member's "Start a Fireside" request (N7) → approved room appears in discovery (A11).
- **Layout** [inventory + decided]: Help route → request: name, purpose, language → **name check: life-and-interest names, never diagnosis words** (Δ138) → **assign a room moderator** (Δ077) → "Approve" / "Decline with a reason" / "Ask for changes".
- **Components:** C03, C11, C15.
- **Functions:** decide; the member is told the outcome and reason.
- **States:** empty; loading; offline (needs signal); error; no room moderator free (held until one is assigned).
- **Data & rules:** request and decision logged; the requester's handle is visible to staff only. **"Who would hold it?" is dropped from the request; staff assign a room moderator** (Δ077). **Moderators approve Fireside names** (Δ138). A room opens only once a moderator holds it.
- **Since 20 Oct:** Δ077, Δ138.

### D2 · Moderator queue (mock-up) — MERGED into /moderate
- The mock-up D2 is retired once /moderate has its layout (Δ036).

### /moderate · Reports queue [B] — changed
- **Verb:** Back-up. **Who:** staff moderators (all rooms); room moderators (their own room's reports only).
- **From → to:** MD-03 → MD-08; MD-27 (burst banner).
- **Layout** [build + decided; D2 merged here]: Help route → "Why" gate: a typed reason, **once per queue per shift** (Δ064, Δ211) [B gate] → rally requests, rally words in review, report items, decisions [B] → claim locks [D] → SLA timers (values OPEN) [D] → keyboard flow (WCAG 2.1.4) [D]. **Build fix:** the built "AI suggestion on synthetic posts" is switched off — moderator helpers are rules only (Δ213).
- **Components:** C03, C09, C43, C44.
- **Functions:** reason → claim (others see it locked) → decide in MD-09.
- **States:** empty; loading; offline (needs signal; nothing cached); claim lost ("Someone else took this one"); error; demo [B].
- **Data & rules:** opening reason logged (`moderate.queue_viewed`); reports in the operational store; the page imports nothing clinical. **Enforcement only: it never shows distress items** (two-queues rule) — **staff moderators work the distress queue separately in /review, with exposure limits** (Δ196, Δ153). No AI summaries of reports. Room moderators never see edit history, worried flags or distress items. Staff-watching rules are on the one shared page MD-21 (Δ036).
- **Since 20 Oct:** Δ036, Δ064, Δ153, Δ196, Δ211, Δ213.

### MD-08 · Report detail [D] — changed
- **Verb:** Back-up. **Who:** the moderator who claimed the report.
- **From → to:** /moderate → MD-09, MD-10, MD-15, D3, MD-19, MD-23.
- **Layout** [inventory]: Help route → what was reported and when → the reporter's reason and optional note → thread-only context pane (the post and its replies, nothing else from the man) [D] → the room rule it may break (link) → "Edited" marker; staff tier sees "View earlier versions" (MD-15) → prior decisions on this post → actions: Keep · Remove · Member actions · Escalate.
- **Components:** C03, C11, C12, C15.
- **Functions:** read context → pick an action. **Keep or Remove opens MD-09, where he picks the rule that drafts the notice** (Δ064).
- **States:** loading; content deleted by the author ("The author deleted this; you can still close the report"); offline (needs signal); error.
- **Data & rules:** the reporter's identity is never shown to the reported man; the context pane never shows his DMs, check-ins or private data.
- **Since 20 Oct:** Δ064.

### MD-09 · Decision sheet (keep or remove, with reason) [D] — changed
- **Verb:** Back-up. **Who:** the claiming moderator.
- **From → to:** MD-08, MD-07 or MD-13 → back to the queue; member notice sent.
- **Layout** [inventory + decided]: bottom sheet: Help route stays reachable → Keep / Remove → **pick the rule, which drafts the notice** (Δ064) → note field (optional; required when keeping a post reported 3+ times — value OPEN; code caps notes at 300 characters) → preview of the automatic notice, including "Ask for a second look" → ★"Confirm".
- **Components:** C18, C03, C15.
- **Functions:** confirm → decision recorded; notice sent.
- **States:** offline (needs signal; draft kept); error (nothing recorded, retry); double-tap protection.
- **Data & rules:** decision, decider and note stored (`0013_reports.sql`); the member sees the reason, not the moderator's name. Every decision has a named human decider; no automated sanctions (POPIA s71). The notice always says how to appeal.
- **Since 20 Oct:** Δ064.

### MD-10 · Member actions panel [D/P] — keep
- **Verb:** Back-up. **Who:** room moderators (in their room); staff moderators (anywhere).
- **From → to:** MD-08 or a member's handle → MD-11 (timeout) or D3 (ban referral).
- **Layout** [inventory]: Help route → Warn [P] (a plain private message with the rule) → Timeout in this room [D] (MD-11) → Remove this post [D] → Refer for a ban [D] (bans go to staff moderators) → history of past actions on this member in this room (staff tier sees all rooms) [P].
- **Components:** C03, C16.
- **Functions:** pick an action; give a reason; the member is told what happened and how to appeal.
- **States:** offline (needs signal); error; action already taken by another moderator.
- **Data & rules:** actions logged; the member's private data is never shown here. The sanction ladder and lengths are OPEN. No action ever blocks the help route (LOCKED).

### MD-11 · Timeout sheet [D] — changed
- **Verb:** Back-up. **Who:** room moderators for their room; staff moderators anywhere.
- **From → to:** MD-10 → the member sees the Timeout notice.
- **Layout** [inventory]: bottom sheet: Help route stays reachable → room (fixed: one room only) → length (default OPEN) → reason the man will see (required) → preview: "Help still works. Only this room is paused." → ★"Confirm".
- **Components:** C18, C03, C15.
- **Functions:** confirm → the timeout starts; the member is told.
- **States:** offline (needs signal); error; already timed out (shows end time).
- **Data & rules:** timeout record with reason and end time; audit log. One-room timeouts only; bans go to staff (M1). A timeout never blocks help, the Help tab or a crisis ticket. **The default timeout length is routed to the moderation lead (OPEN; no numbers invented)** (Δ121).
- **Since 20 Oct:** Δ121.

### MD-12 · Rally requests [D] — changed
- **Verb:** Back-up. **Who:** moderators (tier split proposed: room moderators for their room [P]).
- **From → to:** MD-03 → the author's private "Brothers want to back you — open a rally?" prompt.
- **Layout** [inventory + decided]: Help route → **request card first** (Δ111): the post, who asked (author or a brother), time → "Quietly check on him" [D] → "Ask the author" (sends the private yes/no prompt) [D] → **then the words review**: words setting once open, **"Keep to stickers" pre-picked** · "Open words" [B] (Δ111) → peer words "In review" with Show / Hide [B].
- **Components:** C03, C11, C15, C14.
- **Functions:** see a brother's request at once; quietly check on the man; ask the author privately; only on his yes does the public rally open; set words; review peer words.
- **States:** empty; waiting for the author; author said no ("Nothing public happens"); no moderator on shift (stickers and Solidarity work at once; a grootman on duty may open words, GM-18; then timed auto-open, never in the sensitive room); offline (needs signal).
- **Data & rules:** who asked is never shown publicly; the author is told privately. A public rally needs the author's yes. The auto-open wait is OPEN. Grootman words depend on the §12.6 rules.
- **Since 20 Oct:** Δ111.

### MD-28 · Live talk moderation [P] — NEW
- **Verb:** Back-up. **Who:** a staff moderator on a live talk or webinar (a human moderator is always present; staff tier because routing a distress question means reading it — Claude's reading).
- **From → to:** MD-03 or the talk's schedule → back; a distress item → /review.
- **Layout** [4 Sep design]: Help route → the talk title, "Live", minutes in, listening count → questions waiting, each marked anonymous, with approve (and hold [Claude proposal]) → flagged items with their state (e.g. a question naming a third party: held; a question that reads as distress: routed) → "Pause questions" → "Post crisis lines" (C29).
- **Components:** C03, C09, C44, C15, C29.
- **Functions:** approve → the question shows to the speaker and listeners; hold → kept back; **a question that reads as distress is routed by the moderator to the distress queue, unseen by listeners**; Pause questions; Post crisis lines.
- **States:** no questions; paused; talk ended; offline (needs signal).
- **Data & rules:** questions are moderated before the speaker sees them (BM-17, PR-39). Questions show as anonymous to listeners. **A person decides that a question is distress — no AI** (the 4 Sep wording "reads as distress" is taken as a moderator's call; the rule-based pre-sort may flag it). The 4 Sep sample ("answered in four minutes") is design copy, not a promise — no timing is promised. Crisis-lines copy CLINICIAN-UNSIGNED.
- **Source:** 4 Sep Screens artifact, screen labelled D 4 there, "Webinar moderation"; BM-17 (a moderator approves questions).

### MD-13 · Next-shift review of auto-opened words [D] — keep
- **Verb:** Back-up. **Who:** the next moderator on shift.
- **From → to:** MD-03 → keep or remove each word (MD-09).
- **Layout** [inventory]: Help route → words that went public with no human review, oldest first → room, rally, time it auto-opened → the author's own settings (words off, replies hidden) → Keep / Remove.
- **Components:** C03, C44, C15.
- **Functions:** review each; keep or remove. Heavy words in them already went to the human queue when posted.
- **States:** empty ("Nothing auto-opened since the last shift"); loading; offline (needs signal); error.
- **Data & rules:** as reports. Auto-open never happens in the sensitive room. The heavy-words pre-sort is a rule-based word list, not AI. Heavy-words items go to the distress queue (/review), not this queue.

### MD-14 · Worried-flag marker (staff view) [D] — keep
- **Verb:** Back-up. **Who:** staff moderators only.
- **From → to:** MD-03 and member detail → no further action from here.
- **Layout** [inventory]: Help route → "A worried flag exists for this member. The on-call team is handling it." → no flag text, no reporter, no outcome.
- **Components:** C03, C11.
- **Functions:** he sees that a flag exists, and knows not to treat this man's reports as purely enforcement.
- **States:** none present; flag present; offline (needs signal).
- **Data & rules:** the flag lives with the on-call rota; staff moderators see only that it exists; room moderators never see flags; the man is never told who pressed it; the rate limit is OPEN. **Open question for the operator:** whether worried flags now count as distress-queue items, which staff moderators work since 31 Oct (Δ196) — if yes, this marker-only view changes.

### MD-15 · Edit history (staff only) [D] — keep
- **Verb:** Back-up. **Who:** staff moderators only.
- **From → to:** MD-08 → MD-16.
- **Layout** [inventory]: Help route → each earlier version with time → the current version → "Send to a professional" (MD-16).
- **Components:** C03, C11, C15.
- **Functions:** open earlier versions while handling a report; the view is logged.
- **States:** no edits; loading; offline (needs signal); error; deleted post (versions kept for the retention period, OPEN).
- **Data & rules:** everyone sees "edited"; only staff moderators see earlier versions. The edit window and retention are OPEN. Room moderators never see edit history.

### MD-16 · Send edit history to a professional [D] — changed
- **Verb:** Back-up. **Who:** staff moderators, on a professional's request (PR-31).
- **From → to:** MD-15 or a PR-31 request → PR-32 (the professional receives the versions).
- **Layout** [inventory]: Help route → which professional asked → required reason (C43) → what will be sent → ★"Confirm" (protective confirm, C20).
- **Components:** C03, C43, C20, C15.
- **Functions:** reason → confirm → versions sent; reason logged in the audit chain.
- **States:** offline (needs signal); error; requester not verified (blocked).
- **Data & rules:** sent only to that professional; reason in the hash-chained audit log; on request only, never proactive. **Keeps its confirm and joins the protective-confirmation list** (Δ112).
- **Since 20 Oct:** Δ112.

### N56 · Appeals queue ("Ask for a second look") [D] — changed
- **Verb:** Back-up. **Who:** staff moderators who did not make the original call.
- **From → to:** a member's one-tap "Ask for a second look" → decision → the member is told the outcome and reason.
- **Layout** [inventory]: Help route → original decision, reason and note → the member's appeal answers → context as in MD-08 → "Uphold" / "Reverse", with a reason (C43).
- **Components:** C03, C44, C15.
- **Functions:** routed to a moderator other than the original decider; he decides; the member is told.
- **States:** empty; loading; no other moderator free ("Waiting for a second moderator"; the original decider never gets it); offline (needs signal); error.
- **Data & rules:** appeal and outcome logged; a different moderator reviews (Santa Clara Principles); response time OPEN. An overturned decision triggers the support line for the original moderator (Δ128, MD-03).
- **Since 20 Oct:** Δ128.

### N57 · QA second review [D] — changed
- **Verb:** Proof. **Who:** staff moderators.
- **From → to:** MD-03 → agreement log.
- **Layout** [inventory]: Help route → a blind sample of past decisions → "Would you decide the same?" Yes / No with a reason → agreement log.
- **Components:** C03, C44, C15.
- **Functions:** review without seeing the first decision; agreement logged; **private feedback to the first decider** (Δ020).
- **States:** empty; loading; offline (needs signal).
- **Data & rules:** **sampled second reviews with private feedback** (Δ020); **second reviews stay training-only and don't feed staff points (Flexes)** (Δ028) — never a ranking of moderators. Sample size OPEN.
- **Since 20 Oct:** Δ020, Δ028.

### D3 · Escalation [B] — changed
- **Verb:** Step up. **Who:** both tiers (room moderators escalate up; staff moderators route out).
- **From → to:** MD-08 or MD-10 → a staff moderator, the on-call professional, outside help, or N55.
- **Layout** [mock-up B + decided]: Help route → case, what was reported, context [B] → **where it goes: "Staff moderator" · "On-call professional (care or risk to others)" · "Outside help" (with the statutory route, N55, behind it)** (Δ113) → trail [B] → ★"Record decision" [B]; fix the squashed button [D].
- **Components:** C03, C14, C15.
- **Functions:** pick where it goes; record why.
- **States:** loading; offline (needs signal); error; demo [B].
- **Data & rules:** trail in the audit store. Care concerns go to the on-call rota, never to enforcement. **The built labels "Room moderator / Safety team / Outside help" are renamed** (Δ113).
- **Since 20 Oct:** Δ113.

### N55 · Statutory report [D, UNSIGNED] — changed
- **Verb:** Step up. **Who:** staff moderators.
- **From → to:** D3 ("Outside help") → logged report; a named human acts outside the app.
- **Layout** [inventory]: Help route → type: child / disabled or older person / sexual offence / child abuse material → facts → staff decision → lawyer-approved wording (not yet written).
- **Components:** C03, C14, C15.
- **Functions:** record facts and decision; the app logs it; reporting happens through named humans.
- **States:** offline (needs signal); error.
- **Data & rules:** restricted to staff moderators and admins; audit-logged. Mandatory-reporting duties are OPEN with the lawyer; nothing is automated. **Who files statutory reports is routed to the lawyer (OPEN)** (Δ121).
- **Since 20 Oct:** Δ121.

### MD-17 · Request-abuse queue ("Something feels off") [P] — keep
- **Verb:** Back-up. **Who:** staff moderators.
- **From → to:** a man's "Something feels off" on a professional's access request (ST-18) → decide → admin if staff misconduct.
- **Layout** [inventory]: Help route → the request card he saw → the professional's note → the report reason → "Dismiss" / "Warn the professional" / "Refer to admin".
- **Components:** C03, C44, C11, C15.
- **Functions:** review; decide; the man is told it was looked at.
- **States:** empty; loading; offline (needs signal).
- **Data & rules:** no clinical record content is shown. From the Permission Layer spec (M-a); not decided.

### N58 · Shift wellbeing: exposure counter, break prompt, end-of-shift check-in [D] — changed
- **Verb:** Back-up. **Who:** both tiers; the distress-item limit applies to staff moderators (room moderators never see distress items) — what a room moderator's counter counts is OPEN.
- **From → to:** always visible from MD-03 and /review (staff moderators) → break or end of shift (MD-18).
- **Layout** [inventory + decided]: Help route → exposure counter for the shift → **after a set number of distress items: "Take ten. The queue holds." — a 10-minute pause, and new items route to others if anyone else is on** (Δ153) → end-of-shift check-in: how he is → **optional support: the outside confidential support line (by label), supervision link** (Δ154 via Δ020) → **support line after a distress shift** (Δ128).
- **Components:** C03, C09, C15.
- **Functions:** counts what he reviewed; offers the pause at the limit; asks how he is at shift end.
- **States:** under limit; at limit; on break; **alone on shift: the pause never blocks a crisis item** (Δ153); offline (counter kept on the phone).
- **Data & rules:** wellbeing answers private to him and supervision, never a ranking. **The clinical lead sets the number (OPEN)** (Δ153; the inventory said "the operator"). **Applies to staff moderators working the distress queue** (Δ196). The 24 Oct "debrief offer" (Δ020) is replaced by the 26 Oct rule: no forced or single-session debriefs. A break never removes anyone from Tier-1 without their action.
- **Since 20 Oct:** Δ020, Δ128, Δ153, Δ154, Δ196.

### MD-18 · Shift handover [P] — changed
- **Verb:** Back-up. **Who:** both tiers.
- **From → to:** "End shift" on MD-03 or N58 → next moderator's MD-03.
- **Layout** [inventory]: Help route → open claimed items (auto-released at shift end) → note to the next shift (C43) → rallies waiting on an author → ★"End shift".
- **Components:** C03, C16, C15.
- **Functions:** write a note; claims released; the next moderator sees it.
- **States:** nothing open; offline (note queued, "not sent yet").
- **Data & rules:** no men's private data in notes; moderators only. No item is left claimed after a shift ends. **Shift-end summary and handover** (Δ020).
- **Since 20 Oct:** Δ020.

### N59 · Moderators' room (private peer space) [D] — changed
- **Verb:** Back-up. **Who:** both tiers.
- **From → to:** MD-03 → back; the cross-role huddle (X-42).
- **Layout** [inventory + decided]: Help route → **shared purpose line** (Δ166) → messages between moderators → pinned guidance → supervision times → **monthly reflective round: opt-in, with a clear "skip"** (Δ154) → the outside confidential support line (by label) → link to the cross-role huddle.
- **Components:** C03, C12, C15.
- **Functions:** talk and support each other; join or skip the round.
- **States:** empty; offline (queued sends); error.
- **Data & rules:** staff only; no men's identifying details. **This is the moderators' staff huddle; there are also huddles for grootmen and pros, and a cross-role huddle with no identifiable cases** (Δ129). Use of the outside line is never reported to managers (Δ154).
- **Since 20 Oct:** Δ129, Δ154, Δ166.

### MD-19 · Policy library and runbook [P] — keep
- **Verb:** Foundation. **Who:** both tiers.
- **From → to:** MD-03, MD-08 → back.
- **Layout** [inventory]: Help route → house rules → runbook (draft until the operator signs) → safe-messaging guidance (CLINICIAN-UNSIGNED) → search.
- **Components:** C03, C16, C14.
- **Functions:** look up a rule while deciding.
- **States:** offline (cached copy works); stale copy marked with its date.
- **Data & rules:** no personal data; "nothing here is policy until the operator signs it".

### MD-20 · Practice shift [P] — keep
- **Verb:** Foundation. **Who:** new and current moderators.
- **From → to:** N61 or MD-03 → back.
- **Layout** [inventory]: Help route → persistent "PRACTICE — not a real person" marker (C09) → synthetic items in the same layout.
- **Components:** C03, C09, C44.
- **Functions:** practise claiming, deciding and escalating.
- **States:** practice running; finished (summary).
- **Data & rules:** practice items live apart from the real queue, with their own log; a practice item never appears in a real queue, and the reverse (ST6). Synthetic only.

### MD-21 · What the system watches you for [P] — changed
- **Verb:** Proof. **Who:** **all staff: moderators, pros (PR-41 merged here) and grootmen** (Δ036).
- **From → to:** MD-01, PR-01, PR-42, GM-31, Settings → back.
- **Layout** [inventory]: Help route → each detector in plain words: what it reads, its threshold, what happens when it fires → "A human reviews every alert."
- **Components:** C03, C16, C11.
- **Functions:** read any time.
- **States:** loading; offline (cached copy with date).
- **Data & rules:** no personal data; generated from the monitor's config, never typed (ST1). **One staff page for all roles, grootmen included** (Δ036). **Staff can see what MCSA records about their work** (Δ020).
- **Since 20 Oct:** Δ020, Δ036.

### MD-22 · My record [P] — changed
- **Verb:** Proof. **Who:** each staff member, for himself only.
- **From → to:** Settings or MD-01 → back.
- **Layout** [inventory + decided]: Help route → his own audit entries: event type, time, the reasons he typed → his notice acknowledgements → **his team's Flexes (X-41), if he opted in**.
- **Components:** C03, C16.
- **Functions:** read.
- **States:** empty; loading; offline (needs signal).
- **Data & rules:** never shows a man's content or identity; staff A can never read staff B's record (ST2). **Staff see what MCSA records about them** (Δ020). **No Man Power for staff work** (Δ019); **Flexes: opt-in, team boards only, care actions never speed or volume** (Δ132, Δ152).
- **Since 20 Oct:** Δ019, Δ020, Δ132, Δ152.

### MD-23 · Moderation log (audit trail view) [P] — keep
- **Verb:** Proof. **Who:** staff moderators and admins.
- **From → to:** D1 or MD-08 → back.
- **Layout** [inventory]: Help route → every moderation action in a room: action, decider, reason, time.
- **Components:** C03, C16.
- **Functions:** check what was done and by whom.
- **States:** empty; loading; offline (needs signal).
- **Data & rules:** read from the hash-chained audit store; rows are never rewritten. Room moderators see only their own room's log [P].

### MD-24 · Moderator alert settings [P] — changed
- **Verb:** Back-up. **Who:** both tiers.
- **From → to:** Settings → back.
- **Layout** [inventory + decided]: Help route → queue alerts on/off → quiet hours → test alert → line [Claude wording]: "If an urgent item stays unclaimed, it goes by SMS, then to the clinical lead and the operator."
- **Components:** C03, C16, C15.
- **Functions:** set when he is alerted; send a test.
- **States:** offline (choices queued); permission not granted (X-13).
- **Data & rules:** lock-screen text never carries content (X-14). No push sender exists today; this binds the first one built. **Staff alerting: push, then SMS, then escalation to the clinical lead and the operator; no automated voice call** (Δ198; each sender a §12.3 approval).
- **Since 20 Oct:** Δ198.

### MD-25 · Access paused or removed [P] — keep
- **Verb:** Foundation. **Who:** a moderator whose access was paused or ended.
- **From → to:** sign-in → the Help route or "Contact an admin".
- **Layout** [inventory]: Help route → what changed → why, in plain words → who to contact → "Your open items were handed over."
- **Components:** C03, C11.
- **Functions:** access removed at once; open items handed over; records kept.
- **States:** paused; removed.
- **Data & rules:** his record (MD-22) stays readable if allowed (OPEN). From the moderator spec (M15); not decided.

### N106 · Goodbye (moderator) [P] — changed
- **Verb:** Back-up. **Who:** a moderator stepping back. **Code N106 is used twice in Inventory v2 (the grootman goodbye in §7 and this moderator goodbye); they are separate screens — re-coding one is OPEN for the operator.**
- **From → to:** "Step back" in Settings → signed out.
- **Layout** [inventory + decided]: Help route → **one tap with an undo window; his claims hand over at once** (Δ114) → a thank-you → **custom big-ups and a breakdown of his stats** (never compared) (Δ114) → optional support: supervision access for 30 days [inventory] and the outside confidential support line (by label).
- **Components:** C03, C11, C15, C19.
- **Functions:** confirm; claims handed over; thank-you shown.
- **States:** undo window open; offline (needs signal); error.
- **Data & rules:** staff records kept per retention (OPEN). The inventory's "private debrief offer" becomes an optional support offer (no forced or single-session debriefs, Δ154). **Δ114 names moderators directly.**
- **Since 20 Oct:** Δ114, Δ154.


## §10 · Admin, partners, sponsors and research

_58 entries._

### N62 · Admin cockpit [D] — changed
- **Verb:** Proof. **Who:** admins — the founders for now, with no clinical access. **In the separate admin app** (Δ155).
- **From → to:** staff sign-in with second factor, or /recover (a recovery code alone opens a staff account, Δ197) → N72, AD-01, AD-02, AD-03, AD-04, /verify, AD-05, AD-07, AD-08, AD-10, AD-13 to AD-19, N63 to N73, N112, CP-01, CP-02, SP-02, SP-03, SP-06, RS-01, GM-36; **break-glass (typed reason, AD-04) → /review**.
- **Also linked (derived from the other entries' routes; not hand-checked):** out to AD-14, AD-16, AD-18, N66, N69, N70, N71.
- **Layout** [inventory + decided]: Help route → status strip (C09) → three queues: incidents (N63), rights requests (N65), audit review (AD-07) → published response hours → shortcuts: verify professionals (/verify) and partners (CP-01), issue sponsor codes (SP-03), verified numbers list (AD-08), system health (N67), and [Claude routing] brother's fund requests (AD-17) and research console (RS-01) → pending two-person approvals (AD-02).
- **Components:** C03, C08, C09, C44, C16.
- **Functions:** each queue or shortcut → its screen.
- **States:** empty ("Nothing waiting"); loading; offline (needs signal; staff routes are not cached); degraded; demo (C08).
- **Data & rules:** counts and ids only; no clinical content, no post text. Admin does not include clinical access. At least two admins (people still to be found). Idle timeout 15 minutes; 12 hours overall (3 Oct). **One app with forking logic for everyone else; admins get a separate admin app** (Δ155). **Removed: "issue Man Power codes"** — Man Power codes are gone (Δ186).
- **Since 20 Oct:** Δ155, Δ186, Δ196, Δ197.

### N72 · Staff and roles [P] — keep
- **Verb:** Proof. **Who:** admins.
- **From → to:** N62 → invite → the person's onboarding (MD-26 for moderators; professional, grootman and partner flows elsewhere); AD-02 (role change).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from AD-03; out to AD-01.
- **Layout** [inventory]: Help route → staff list: handle, role, tier, status, last active, verification date → "Invite a moderator, grootman, professional or partner" → change role (→ AD-02) → session rotation on role change [B] → suspend / remove access.
- **Components:** C03, C16, C15.
- **Functions:** invite or change a role; a role grant waits for a second admin (AD-02); on approval the person's sessions are signed out and the new role applies on the next click.
- **States:** empty; loading; offline (needs signal); pending approval; error.
- **Data & rules:** staff identity and role history in the operational store; changes in the audit chain. Today no in-app screen can change a role; roles come from seed or database tools (code fact). An admin can't approve his own role change. All staff are paid once funded (Q-D3, OPEN). Moderators join only by invite link after screening (Δ157, MD-26).

### AD-01 · Role permissions matrix [P] — changed
- **Verb:** Proof. **Who:** admins (read); changes need two admins.
- **From → to:** N72 → AD-02.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N62.
- **Layout** [inventory + decided]: Help route → roles as rows (member, grootman, room moderator, staff moderator, pending professional, verified professional, on-call rota, clinical lead, admin, break-glass, partner, sponsor, researcher) → data classes as columns (identity, clinical content, post text, distress items, worried flags, edit history, audit log, credentials) → each cell: can see / can't see / with reason / with two people.
- **Components:** C03, C16.
- **Functions:** check who can see what before granting access.
- **States:** loading; offline (cached read-only copy, dated); change pending.
- **Data & rules:** no personal data. **Distress queue: the on-call rota, plus staff moderators (exposure limits), plus admins by logged break-glass** (Δ196; supersedes the inventory's "on-call rota only"). Worried flags: on-call rota; staff moderators see only that a flag exists (OPEN question pending, MD-14). Edit history: staff moderators only, sent to a pro on request. The tier table is a proposal until the operator and a clinician confirm it.
- **Since 20 Oct:** Δ196.

### AD-02 · Two-person approvals [P] — keep
- **Verb:** Proof. **Who:** admins.
- **From → to:** a request from N72, /verify, AD-07, RS or SP screens → approve or decline.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from AD-01, AD-14, N62, N69.
- **Layout** [inventory]: Help route → what is asked, who asked, why → "Approve" / "Decline with a reason" → "You can't approve your own request."
- **Components:** C03, C44, C15.
- **Functions:** a different admin approves or declines; both steps go to the audit chain.
- **States:** empty; loading; offline (needs signal); expired request.
- **Data & rules:** request metadata only; covers role grants, bulk exports, re-identification and key operations (Staff Privilege P-7; proposal).

### AD-03 · Access review (join, move, leave) [P] — keep
- **Verb:** Proof. **Who:** admins, on a schedule (quarterly proposed).
- **From → to:** N62 → N72 to remove unused access.
- **Layout** [inventory]: Help route → every staff role, last use, verification date, "remove" suggestion.
- **Components:** C03, C16, C15.
- **Functions:** review and remove access no longer needed.
- **States:** empty; loading; offline (needs signal).
- **Data & rules:** staff metadata only; from Staff Privilege P-6; not decided.

### AD-04 · Break-glass record [P] — changed
- **Verb:** Proof. **Who:** all admins and the clinical lead (alerted on every use).
- **From → to:** an alert → review within 24 hours.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N62.
- **Layout** [inventory + decided]: Help route → when the sealed account was used, by whom, what it opened, **the typed reason**, review status.
- **Components:** C03, C09, C16.
- **Functions:** any use alerts every admin; reviewed within 24 hours.
- **States:** never used; used, awaiting review; reviewed.
- **Data & rules:** audit-chain entries only. **Admins reach the distress queue only by a logged break-glass with a typed reason** (Δ196). Split credential and ceremony not designed yet (proposal).
- **Since 20 Oct:** Δ196.

### /verify · Verify professionals [B] — changed
- **Verb:** Proof. **Who:** admins (the founders for now). **Build fix:** the build also lets moderators verify; canonical gives this job to admins.
- **From → to:** N62, AD-05, or a PR-04 appeal (a different admin reviews) → verified professional (E3 → N107), or a "more needed" notice (PR-03), or declined (PR-04).
- **Layout** [build + decided]: Help route → "Why" gate: a typed reason, **once per queue per shift** (Δ115, Δ211) [B gate] → items, documents, registration ("phone the council") [B] → checklist: HPCSA iRegister or SACSSP status checked by hand [P] → decision + note [B]. **No OCR pre-fill: it stays off until legally cleared** (Δ038).
- **Components:** C03, C43, C44, C15.
- **Functions:** reason → check documents and register → record a decision → second admin (AD-02) [P].
- **States:** empty; loading; offline (needs signal); document fails to open; error.
- **Data & rules:** credentials seen by verifiers only. **Men see the pro's real name, profession and council-named badge, with the registration number in profile detail** (Δ027) — the inventory's "never shown on the public profile" is superseded for the registration number. Credential retention OPEN (SC5). A verifier can't verify someone he recruited [P]. **Verification is human-only** (Δ044).
- **Since 20 Oct:** Δ027, Δ038, Δ044, Δ115, Δ211.

### AD-05 · Credential re-check queue [P] — keep
- **Verb:** Proof. **Who:** admins.
- **From → to:** N62 → /verify or suspend (PR-47).
- **Layout** [inventory]: Help route → professionals due for a register re-check → last check date → result.
- **Components:** C03, C44, C16.
- **Functions:** re-check each register entry; record the result.
- **States:** empty; due; overdue; offline (needs signal).
- **Data & rules:** registration status only; every 6 months (PR-05); suspension on a failed check is a proposal (Staff Privilege P-6).

### N112 · Professional ratings oversight [D] — changed
- **Verb:** Proof. **Who:** admins and staff (ratings are staff-only for now).
- **From → to:** N62 → a professional's record; PR-47 (below threshold).
- **Layout** [inventory + decided]: Help route → all ratings per professional → optional compliment chips → threshold alerts → **staff thanks and pro awards (staff-only)** (Δ170).
- **Components:** C03, C16, C09.
- **Functions:** staff see every rating; below the threshold, a professional can't keep working with MCSA.
- **States:** empty; loading; below-threshold alert; offline (needs signal).
- **Data & rules:** men's ratings tied to a pseudonymous ref; never shown to men for now. Threshold OPEN. **Pro awards are staff-only, folded into staff thanks (HPCSA testimonial risk)** (Δ170). The inventory's "including ones he hid" is dropped: the pro-hides-a-rating feature is parked while ratings stay staff-only (PR-44).
- **Since 20 Oct:** Δ170.

### AD-06 · Grootman coordination — MERGED into GM-36
- One grootman coordinator screen (Δ036); supervisor reads of mentor conversations only after a report (Δ025, GM-44).

### AD-07 · Audit log viewer [P] — keep
- **Verb:** Proof. **Who:** admins.
- **From → to:** N62 → N73 (verify); AD-02 (re-identify an actor).
- **Layout** [inventory]: Help route → filter by event type, actor role, date → rows: time, event, actor ref, reason → "Rows are never rewritten."
- **Components:** C03, C14, C16.
- **Functions:** search and read entries.
- **States:** empty; loading; offline (needs signal); chain broken alert.
- **Data & rules:** pseudonymised; re-identifying an actor needs two people (AD-02). Append-only, hash-chained; the audit role can only read and insert.

### N73 · Audit chain verify [B tool; P screen] — keep
- **Verb:** Proof. **Who:** admins.
- **From → to:** AD-07 → result; N63 (broken).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N62.
- **Layout** [inventory]: Help route → ★"Check the chain" → last verified time → result → how many rows checked.
- **Components:** C03, C15, C11.
- **Functions:** run the check; intact or broken.
- **States:** running; intact; broken (opens N63); offline (needs signal).
- **Data & rules:** no content. "Intact" means nothing written was changed, not that nothing is missing (Resilience LF).

### AD-18 · Decryption monitor [P] — NEW
- **Verb:** Proof. **Who:** admins [Claude's reading; the design names only the auditor, who sets the rate].
- **From → to:** N62 → back; an account held → its review.
- **Layout** [4 Sep design]: Help route → "Live" → field reads today · held for review → each read: who (staff ref), how many fields, time, state (logged / held) → line: "One field at a time is care. Many at once is something else." → "Single-field reads during normal work are allowed and logged. Past the rate the auditor sets, the account is held and a human reviews it. Bulk decryption is never silent." → "Rate threshold still to be set by the auditor."
- **Components:** C03, C09, C16.
- **Functions:** read; a held account → human review.
- **States:** nothing held; account held; offline (needs signal).
- **Data & rules:** **bulk reads must be visible; rate threshold OPEN (auditor)** (4 Sep design). No content shown, only counts. A person decides every hold; no AI. The 4 Sep sample names and counts are design sample data, never reused. Also sourced to the Design System v3 doc's "bulk-decryption alert" (P 3 in that doc).
- **Source:** 4 Sep Screens artifact, screen labelled P 2 there, "Decryption monitor"; Design System v3 doc, "bulk-decryption alert".

### N63 · Incident doc [D] — keep
- **Verb:** Proof. **Who:** admins.
- **From → to:** N62, N73 or an alert → N64 if personal data may be affected.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N67.
- **Layout** [inventory]: Help route → roles (command and comms, ops) → timeline → status.
- **Components:** C03, C16, C15.
- **Functions:** open an incident; log each step.
- **States:** open; resolved; offline (needs signal).
- **Data & rules:** alert metadata only, never content; every incident closes with a named guard (the ratchet rule).

### N64 · Breach flow [D] — keep
- **Verb:** Proof. **Who:** admins.
- **From → to:** N63 → regulator and member notices.
- **Layout** [inventory]: Help route → suspected-at clock → eServices pre-fill → member notice draft → delay reasons.
- **Components:** C03, C11, C15.
- **Functions:** the app prepares the evidence pack; a person decides whether a breach occurred, then notifies.
- **States:** clock running; notified; offline (needs signal).
- **Data & rules:** affected record ids only. The system prepares; a human decides (Resilience AD6). The breach procedure is OPEN with the lawyer.

### N65 · Rights requests [D] — changed
- **Verb:** Proof. **Who:** admins.
- **From → to:** a member's access, correction or deletion request (Form 1/2, or ST-27 contact) → done.
- **Layout** [inventory]: Help route → Form 1/2 intake → 30-day timers → cross-store deletion progress → PAIA annual counts.
- **Components:** C03, C44, C16.
- **Functions:** work each request before its clock runs out.
- **States:** empty; due soon; overdue; offline (needs signal).
- **Data & rules:** request records only; deadlines OPEN with the lawyer. **Deletion and download now re-confirm identity, then one tap, then the undo window** (Δ199); **the window is OPEN — the lawyer sets it; the config's 30 days stays until then.** Men's own deletion and download run in-app (N35, N36, ST-23); this queue is for requests made outside the app or needing staff [Claude reading]. A 4 Sep design ("Deletion request queue", P 3 there) shows a cascade through provenance columns and safeguarding holds told to the man before the fact — not adopted; flagged for the operator.
- **Since 20 Oct:** Δ199.

### N69 · Transparency report builder [D] — changed
- **Verb:** Proof. **Who:** admins.
- **From → to:** N62 → AD-02 → N68 → N78 (publishes).
- **Layout** [inventory]: Help route → counts of moderation actions, appeals, rights requests, data releases → disclosure check result → ★"Send for second admin".
- **Components:** C03, C11, C15.
- **Functions:** build a report; it passes the disclosure check and a second admin (AD-02).
- **States:** draft; blocked by suppression; ready to publish.
- **Data & rules:** aggregates only; cells under 10 hidden. **N69 builds; N78 publishes** (Δ036). Publishing publicly vs to funders only is OPEN.
- **Since 20 Oct:** Δ036.

### AD-08 · Verified numbers list [P screen; D rule] — changed
- **Verb:** Proof. **Who:** admins.
- **From → to:** N62 → AD-09, AD-19; publishes to the help card and the directory.
- **Layout** [inventory + decided]: Help route → every help line by label: what it offers, type, status, **how it was checked (dialled by a person, or for police and ambulance: checked against the official published source), check date, who checked, and the source** → dial log (CSV export) [B] → **unchecked lines are shown to men, labelled "not yet checked"** (Δ096, Δ101; the inventory's "hidden from men" is superseded) → ★"Publish" (regenerates the help card).
- **Components:** C03, C16, C15, C09.
- **Functions:** record each check (AD-09); publish; the help card is regenerated.
- **States:** none checked yet (current reality); some overdue; offline (cached read-only); publish failed (old card stays live).
- **Data & rules:** no personal data. Numbers are never typed from memory. **The five helplines are dialled by a person before launch; the police and ambulance lines are checked against their official published source, with source and check date recorded beside each** (Δ195; operator's written §12.5 decision, superseding "a human dials them" for those two lines only). The build refuses an override that changes a number. Crisis-tier lines keep a fixed human schedule.
- **Since 20 Oct:** Δ096, Δ101, Δ195.

### AD-09 · Record a dial check [P] — changed
- **Verb:** Proof. **Who:** the person who checked the line.
- **From → to:** AD-08 → back.
- **Layout** [inventory + decided]: Help route → line (by label) → **check type: dialled, or official-source check (police and ambulance only)** → date and time → result (answered as described / wrong service / no answer; or source matches / doesn't) → **source and its date (for source checks)** → note → ★"Save".
- **Components:** C03, C14, C15.
- **Functions:** record what happened.
- **States:** offline (queued, "not sent yet"); error.
- **Data & rules:** checker's staff ref stored. **Until a line is checked, men still see it, labelled "not yet checked"; a successful check removes the label** (Δ096, Δ101). **Marking a crisis number verified is human-only** (Δ044). **Check rules per Δ195.**
- **Since 20 Oct:** Δ044, Δ096, Δ101, Δ195.

### AD-19 · Dial-check audit sample [P] — NEW
- **Verb:** Proof. **Who:** admins (Phase 2 per the 4 Sep design).
- **From → to:** AD-08 → the full sample; a mismatch → AD-09 (re-check that entry).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N62.
- **Layout** [4 Sep design]: Help route → "Random re-dial" → the mismatch rate (re-dialled entries that didn't match what the verifier logged) with the line "The number that says whether the directory can be trusted." → sample size and who re-dialled ("Two people, blind") → last run → mismatches this month, each with what was logged vs what the re-dial found → mismatch rate by month → "Open the full sample".
- **Components:** C03, C11, C16, C15.
- **Functions:** read; a mismatch → re-check (AD-09).
- **States:** never run; run; mismatches found; offline (cached, dated).
- **Data & rules:** the mismatch rate is a data-quality measure. **The 4 Sep figures and named services are design sample data, never reused.** Sample size and frequency OPEN. Whether this covers crisis lines as well as the services directory is not stated (OPEN); if it does, police and ambulance are source-checked, never re-dialled (Δ195). Phase 2; the 4 Sep design also tags it "Demo asset".
- **Since 20 Oct:** Δ195.
- **Source:** 4 Sep Screens artifact, screen labelled V 3 there, "Audit sample".

### N71 · Clinical rules status [B banner; P screen] — keep
- **Verb:** Proof. **Who:** admins and the clinical lead.
- **From → to:** N62 → back.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from X-23.
- **Layout** [inventory]: Help route → each clinical rule set: version, signed or unsigned, by whom, when.
- **Components:** C03, C16, C09.
- **Functions:** see which rules still need a clinician's signature.
- **States:** all unsigned (current); some signed; signature mismatch.
- **Data & rules:** no personal data. Production refuses to start with unsigned rules (Staff Trust ST3; proposal). Demo builds start with the unsigned-rules banner (C09).

### N70 · Content management [P] — changed
- **Verb:** Grow. **Who:** admins.
- **From → to:** N62 → AD-10.
- **Layout** [inventory + decided]: Help route → lessons, webinars, events, directory entries → **lived-experience stories** (consent record, clinician review, withdrawn state) (Δ178) → directory verification CSV → draft / in review / live.
- **Components:** C03, C16, C14, C15.
- **Functions:** add or update content; send for sign-off.
- **States:** empty; draft; awaiting sign-off; live; **story withdrawn by its author (taken down)**; offline (needs signal).
- **Data & rules:** no men's data beyond a story author's consent record. Basic lessons and help content are never paywalled. **Lived-experience stories: consented, pseudonymous, from men and grootmen who got help; in Courses, Firesides and the podcast; clinician-reviewed with safe-messaging rules (no method details); consent can be withdrawn** (Δ178). How quickly a withdrawn story comes down is not stated (OPEN).
- **Since 20 Oct:** Δ178.

### AD-10 · Content and course sign-off [D rule; P screen] — changed
- **Verb:** Grow. **Who:** a second expert reviewer, then an admin publishes.
- **From → to:** N70, CP-04 or PR-37 (approved lessons) → live in Better Man.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N62.
- **Layout** [inventory + decided]: Help route → the lesson, its SMART template (if any), author, reviewer → "Approve" / "Send back with notes" → **award-name pool review: every drafted name, "Approve" / "Remove"** (Δ185).
- **Components:** C03, C11, C15, C44.
- **Functions:** a second expert reviews; the admin publishes after approval; **a person reviews every award name before use** (Δ185).
- **States:** waiting; sent back; approved; offline (needs signal).
- **Data & rules:** reviewer names are staff-visible. Each track is reviewed by a second expert (L1 copy, built). Partner lessons are signed off like any lesson. **AI drafts the pool of award names only; it never reads anyone's posts or activity and never picks a man's award** (Δ185). AI stays off until legally cleared, so the pool is staff-written until then [Claude reading of the AI line]. Name-pool courtesy rules (no jokes about bodies, money, race, faith or mental health) are a Claude proposal, not decided.
- **Since 20 Oct:** Δ185.

### AD-11 · Man Power catalogue — REMOVED
- Man Power is never spent, so there is no catalogue (Δ186; earlier Δ122).

### AD-12 · Man Power code issuance — REMOVED
- Founders no longer issue Man Power codes (Δ186; earlier Δ122).

### AD-13 · Man Power earn rules [D rules] — changed
- **Verb:** Proof. **Who:** admins (read; changes need the operator).
- **From → to:** N62 → back.
- **Layout** [rebuilt on the 25 and 29 Oct model]: Help route → **earns, each kind at most once a day: a confirmed real-life action 10 · showing up (crew huddle, link-up, event, webinar) 5 · backing a brother (a shoutout received, a "Can we talk?" answered, a reply marked helpful by the man helped) 5 · learning (a course or lesson finished) 5 — at most 25 a day** (Δ123) → never earns: check-ins, help, sessions and crisis steps, time in the app, posts, research answers (R9 completion: the ethics committee decides; none until then, Δ018) — the inventory's "rally, worried, bookings" are not on the 25 Oct earn list either → **its only use: his share of his Fireside's challenge score (players in full, supporters at 50%)** (Δ186) → opt-in (Δ122).
- **Components:** C03, C16, C11.
- **Functions:** read the fixed rules.
- **States:** current values.
- **Data & rules:** no personal data; totals are private to each man; **his total only grows; only he sees it** (Δ186). **Superseded:** the inventory's earn list (co-signed goal with reflection, weekly look-back, etc.), "rates OPEN" and the weekly cap — values are now set (25 Oct). No leaderboard of men; earning only from confirmed actions. The 29 Oct note that lifetime totals favour older Firesides is for the pilot to watch.
- **Since 20 Oct:** Δ018, Δ122, Δ123, Δ186.

### AD-14 · Config [P] — changed
- **Verb:** Proof. **Who:** admins; some values only the operator.
- **From → to:** N62 → back; AD-02 (sensitive changes).
- **Layout** [inventory + later values]: Help route → monthly AI spend cap (demo: $0) → feature switches (AI features off until legally cleared) → values: edit window (OPEN), auto-open wait (OPEN), worried-flag rate limit (OPEN), **"Ask an expert": 3 open per man, each to a different pro type** (31 Oct), sessions per sponsor (OPEN), **grootman cap: 3** (31 Oct, also in GM-46), **deletion undo window: the config's 30 days until the lawyer sets it** (31 Oct).
- **Components:** C03, C16, C15.
- **Functions:** change a value; sensitive changes go to AD-02.
- **States:** loading; offline (needs signal); cap reached ("AI features paused; help unaffected").
- **Data & rules:** no personal data; changes audit-logged. When the AI cap is hit, AI switches off; help and the crisis path are never affected (they use no AI). Clinical values are never set here; they need a clinician signature. The 31 Oct values are added from the canonical file (Δ202, Δ203); the inventory listed them as OPEN.
- **Since 20 Oct:** Δ202, Δ203.

### N67 · System health [B monitors; D views] — keep
- **Verb:** Proof. **Who:** admins.
- **From → to:** N62 → N63 on an alert.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from X-24.
- **Layout** [inventory]: Help route → detectors and anomalies [B monitors] → telemetry clusters, sync-failure charts [D] → region outage view: opt-in sync failures by province (synthetic in the demo) [D] → offline status: queued items waiting to sync (counts only) → audit-write failures counter.
- **Components:** C03, C09, C11.
- **Functions:** watch health; open an incident on an alert.
- **States:** healthy; degraded; down; demo (synthetic, labelled); offline (needs signal).
- **Data & rules:** metadata and counts only; statistics only, never a decision about a man.

### N66 · Roster and staffing [D] — changed
- **Verb:** Proof. **Who:** admins.
- **From → to:** N62 → AD-15.
- **Layout** [inventory + decided]: Help route → on-call and moderator rota → coverage target → forecast → simulator → **open-case cap per pro (the clinical lead sets it, OPEN)** → **moderator exposure limit (the clinical lead sets the number, OPEN)** (Δ153).
- **Components:** C03, C16, C11.
- **Functions:** build the rota; check coverage.
- **States:** gap in coverage (alert); covered; offline (needs signal).
- **Data & rules:** staff availability only. Live on-call starts only with a named clinician and ethics approval. **Above a pro's case cap, new cases go to others or the backup; the moderator pause never blocks a crisis item when nobody else is on** (Δ153).
- **Since 20 Oct:** Δ153.

### AD-15 · Load-shedding plan [D design; R build] — keep
- **Verb:** Proof. **Who:** admins.
- **From → to:** N66 → back.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from X-10.
- **Layout** [inventory]: Help route → upcoming power-cut windows → pre-sync plan → widened on-call roster.
- **Components:** C03, C16.
- **Functions:** before a scheduled cut, the app pre-syncs and the roster widens.
- **States:** no schedule source (current); schedule loaded.
- **Data & rules:** no personal data. The schedule source is chosen later (likely paid: a §12.2/§12.3 stop).

### AD-16 · Demo and hallway-test controls [D] — changed
- **Verb:** Proof. **Who:** admins.
- **From → to:** N62 → back.
- **Layout** [inventory + decided]: Help route → synthetic accounts (one per role) → **the demo paths: one perfect path per role (about 5 screens each), the help path, and a failure-and-bounce-back run** (Δ151) → reset demo data → demo ticket switch → "Synthetic data only" banner state.
- **Components:** C03, C08, C16, C15.
- **Functions:** prepare the demo or hallway test.
- **States:** demo on; demo off (not allowed until live on-call is approved).
- **Data & rules:** synthetic data only. No live crisis in the hallway test; "I'm not safe" shows the real numbers (from the verified list) and a clearly labelled demo ticket. Which screens make each role's path is not yet chosen (OPEN).
- **Since 20 Oct:** Δ151.

### CP-01 · Partner verification review [D role; R screen] — keep
- **Verb:** Proof. **Who:** admins.
- **From → to:** N123 (later), or a partner contact made by hand now → CP-02 (listing) or decline.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N62.
- **Layout** [inventory]: Help route → identity check → credential check → guardrails agreement → "Approve" / "Decline".
- **Components:** C03, C11, C15.
- **Functions:** verify identity, then credentials where relevant.
- **States:** waiting; approved; declined.
- **Data & rules:** identity documents seen by admins only; admins verify partners.

### CP-02 · Partner listing editor [P] — changed
- **Verb:** Back-up. **Who:** admins (light now: listings entered by hand).
- **From → to:** CP-01 → N121 directory; CP-04.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N62.
- **Layout** [inventory + decided]: Help route → offer → cost → languages → area → **partner type, including traditional healers and other spiritual and religious leaders** (Δ193) → "Not a health professional" label (fixed, can't be removed).
- **Components:** C03, C16, C15.
- **Functions:** create or update a listing.
- **States:** draft; live; offline (needs signal).
- **Data & rules:** public listing data only. No paid ranking, no pay-to-be-listed. **Traditional healers and spiritual or religious leaders as community partners: all labelled "Not a health professional", never on the crisis path** (Δ193; faith leaders already partners since 19 Oct). Researching them first is part of the decision (B13).
- **Since 20 Oct:** Δ193.

### N123 · Partner onboarding and verification [R] — keep
- **Verb:** Foundation. **Who:** partners, once the full partner programme is built.
- **From → to:** an invite link from an admin → CP-01 (review) → CP-03.
- **Layout** [inventory]: Help route → name, what he offers, cost, languages, area → credentials where a recognised body exists → steps: identity, credentials, agreement (CP-03), training on referring health concerns.
- **Components:** C03, C16, C15.
- **Functions:** complete each step.
- **States:** step saved; offline (draft kept on the phone); submitted; under review.
- **Data & rules:** application seen by admins only. Never on the crisis path; must refer health concerns to professionals. Which body credentials each group is not checked yet.

### CP-03 · Partner agreement [R] — keep
- **Verb:** Foundation. **Who:** partners.
- **From → to:** N123 → CP-05.
- **Layout** [inventory]: Help route → guardrails → removal offences (e.g. "stop your medication" advice) → ★"Sign".
- **Components:** C03, C11, C15.
- **Functions:** read and sign.
- **States:** unsigned; signed.
- **Data & rules:** signed copy kept; wording needs the lawyer (COPY-UNREVIEWED).

### CP-04 · Partner webinar submission [D] — keep
- **Verb:** Grow. **Who:** partners; while partners are light, an admin uploads it for them [P]. The demo has one synthetic partner webinar.
- **From → to:** CP-05 or CP-02 → AD-10.
- **Layout** [inventory]: Help route → title → description → file or link → SMART template (if applicable) → ★"Submit for sign-off".
- **Components:** C03, C15.
- **Functions:** submit; signed off like any lesson.
- **States:** draft; in review; live; sent back.
- **Data & rules:** no men's data; never presented as therapy.

### CP-05 · Partner dashboard [R] — keep
- **Verb:** Back-up. **Who:** partners.
- **From → to:** sign-in → CP-04; bookings later.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from CP-03.
- **Layout** [inventory]: Help route → his listing → his webinars → group-total views → bookings (later).
- **Components:** C03, C11, C16.
- **Functions:** manage his presence.
- **States:** empty; loading; offline.
- **Data & rules:** group totals only; cells under 10 hidden. He gets the "I'm worried about him" button, never the crisis path.

### SP-01 · Sponsor sign-in [P] — keep
- **Verb:** Proof. **Who:** a named sponsor contact (employer, EAP, medical scheme, CSR funder).
- **From → to:** an invite → second factor → N75.
- **Layout** [inventory]: Help route → sign-in → second factor → "MCSA never shares who joined."
- **Components:** C03, C15.
- **Functions:** sign in.
- **States:** wrong details; needs signal; locked.
- **Data & rules:** sponsor contact details only; sponsors never see individual men.

### SP-02 · Sponsor contract and pool setup [P] — keep
- **Verb:** Proof. **Who:** admins.
- **From → to:** N62 → SP-03.
- **Layout** [inventory]: Help route → sponsor name → sessions per man per year (OPEN, per contract) → pool size → dates.
- **Components:** C03, C16, C15.
- **Functions:** set up a sponsor's pool.
- **States:** draft; active; ended.
- **Data & rules:** contract data only. Professionals are paid per session from the pool, never per referral. [Claude proposal, not in the sources:] the brother's fund is "a sponsor-funded pool" (Δ186) — whether it is set up here is not stated.

### N75 · Sponsor dashboard (Tier 1) [D] — changed
- **Verb:** Proof. **Who:** sponsors.
- **From → to:** SP-01 → SP-03, SP-04, SP-05.
- **Layout** [inventory + decided]: Help route → **headline: real-world action (huddles, goals met, sessions, coming back after help), courses completed, webinar attendance** (Δ009) → group totals for their own cohort only → suppressed cells shown as "\*" with the reason.
- **Components:** C03, C11, C09.
- **Functions:** read the totals.
- **States:** too few men ("Not enough members yet to show a breakdown"); loading; offline.
- **Data & rules:** aggregates only; men's data is never sold. **Every output: cells under 10 hidden, plus automated dominance and zero checks and an overlapping-query guard, all logged** (Δ142); small cohorts get no breakdowns. **Time in the app is secondary, never rewarded and never a target** (Δ009). "Meaningful engagement" has no definition yet (OPEN).
- **Since 20 Oct:** Δ009, Δ142.

### SP-03 · Sponsor codes [D codes; P screen] — keep
- **Verb:** Proof. **Who:** admins issue; sponsors view.
- **From → to:** SP-02 or N75 → codes shared with the sponsor's people (a man enters one in ST-20).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N62.
- **Layout** [inventory]: Help route → codes → how many used (rounded, suppressed under 10) → "Request more".
- **Components:** C03, C16, C15.
- **Functions:** admin issues codes; a man enters one in the app; that sponsor's sessions unlock.
- **States:** none issued; active; expired.
- **Data & rules:** the sponsor never learns who joined; men with no code use the general pool. These are sponsor session codes only; Man Power codes are gone (Δ186).

### SP-04 · Session pool counts [D] — changed
- **Verb:** Proof. **Who:** sponsors and admins.
- **From → to:** N75 → back.
- **Layout** [inventory + decided]: Help route → sessions used and left (group totals) → **sessions reserved for men who have started sessions (a set course each; size set by the clinical lead, OPEN)** (Δ188).
- **Components:** C03, C11.
- **Functions:** see how much of the pool is left.
- **States:** pool empty (men get a waitlist plus the free services directory).
- **Data & rules:** totals only; crisis help is never limited. **Once a man starts sessions, the pool reserves a set course for him (number set by the clinical lead, OPEN); the "another chance" rule if he drops out is a proposal awaiting the operator** (Δ188).
- **Since 20 Oct:** Δ188.

### SP-05 · Group-total report download [P] — changed
- **Verb:** Proof. **Who:** sponsors.
- **From → to:** N75 → N68 (two-person release) → file.
- **Layout** [inventory]: Help route → period picker → ★"Download".
- **Components:** C03, C15.
- **Functions:** the file passes the disclosure check first.
- **States:** blocked by suppression; ready.
- **Data & rules:** aggregates only; two-person sign-off on every release (N68). **Disclosure check: k ≥ 10 plus dominance and zero checks and an overlapping-query guard, all logged** (Δ142).
- **Since 20 Oct:** Δ142.

### SP-06 · General pool (CSR and grants) [D pool; P screen] — keep
- **Verb:** Proof. **Who:** admins.
- **From → to:** N62 → back; AD-17 [Claude routing].
- **Layout** [inventory]: Help route → funded sessions → used → left → waitlist count.
- **Components:** C03, C11.
- **Functions:** watch the pool and the waitlist.
- **States:** empty pool; funded.
- **Data & rules:** totals only; sessions are free to the man.

### AD-17 · Brother's fund requests [D] — NEW
- **Verb:** Back-up. **Who:** staff (admins for now) who allocate the brother's fund.
- **From → to:** N62, SP-06, BM-45 (he asks) or BM-46 (a brother nominates) → back; the man told the outcome privately.
- **Layout** [Claude layout on decided rules]: Help route → the fund's sponsor-funded balance → requests: a man asking for himself, or a brother nominated privately — each with what it's for (a ticket or a course) → "Fund it" / "Not this time" with a reason → line: "Only staff see who asked or who was nominated, and by whom."
- **Components:** C03, C44, C15.
- **Functions:** a person decides each request; the man is told privately.
- **States:** empty; fund empty; funded; declined; offline (needs signal).
- **Data & rules:** **a man asks privately, and only staff see the request** (Δ049). **The fund is a sponsor-funded pool that staff allocate to pay for a brother's ticket or course; a brother nominates him privately, or he asks for himself privately; nobody donates points; nobody else ever knows** (Δ186). **Allocating the brother's fund is human-only** (Δ044). Allocation criteria are not set (OPEN).
- **Since 20 Oct:** Δ044, Δ049, Δ186.
- **Source:** canonical 24 Oct and 29 Oct.

### RS-01 · Research console home [D] — changed
- **Verb:** Proof. **Who:** approved researchers.
- **From → to:** sign-in (which app researchers use is not stated) or N62 → RS-02, RS-03, RS-05, N76.
- **Layout** [inventory + decided]: Help route → "Synthetic twin" banner (C08) → studies → disclosure rules → query log → **"Suggested research topics (demo)" — topics produced off-app from synthetic aggregate exports, labelled as a demo** (31 Oct) [Claude reading: where the demo is shown is not stated] → **headline measures: real-world action, not time in the app** (Δ009).
- **Components:** C03, C08, C16, C11.
- **Functions:** pick a study; read the labelled topic suggestions.
- **States:** no approved study (locked); synthetic only (current); offline.
- **Data & rules:** no identifiable data ever shown. Five Safes tiers; only synthetic data until ethics approval. **The console itself is non-AI, on synthetic aggregate data (k ≥ 10)** (Δ204). **Topic AI runs off-app now (Claude Code with research skills, on synthetic research exports, aggregates only, never men's words); researchers decide; every study still goes to the ethics committee; AI inside the console later is a §12.2/§12.3 decision** (Stage 3 AI, 31 Oct; Δ204). Real data only after his opt-in, ethics approval and the lawyer (LOCKED). Time in the app is never a target (Δ009).
- **Since 20 Oct:** Δ009, Δ204.

### RS-02 · Study register and ethics gate [D] — changed
- **Verb:** Proof. **Who:** researchers and admins.
- **From → to:** RS-01 → RS-03; RS-07 (R9 sub-study).
- **Layout** [inventory + decided]: Help route → study → questions (R1–R9) → consent tier → ethics approval upload → status → **micro-survey settings for the study: at most 3 prompts a day in 7-day bursts, quiet hours respected; more only with the ethics committee's approval** (Δ140).
- **Components:** C03, C16, C15.
- **Functions:** no study touches real data until approval is uploaded and checked.
- **States:** awaiting approval; approved; closed.
- **Data & rules:** study metadata only; an ethics committee approves before any study starts. Micro-surveys reach men through ST-26 (skip one tap).
- **Since 20 Oct:** Δ140.

### RS-03 · Synthetic twin workspace [D] — changed
- **Verb:** Proof. **Who:** researchers.
- **From → to:** RS-01 → RS-04, RS-08.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from RS-02.
- **Layout** [inventory + decided]: Help route → synthetic tables (same schema) → analysis runner → "Synthetic" label on every output (C08).
- **Components:** C03, C08, C15.
- **Functions:** build and test his analysis.
- **States:** running; done; error.
- **Data & rules:** synthetic data only, labelled everywhere. **Non-AI console on synthetic aggregate data** (Δ204). **AI coding of men's words is a separate roadmap screen (RS-08), synthetic until legally cleared** (Δ143).
- **Since 20 Oct:** Δ143, Δ204.

### RS-08 · Coding workspace (codebook suggestions) [R] — NEW
- **Verb:** Proof. **Who:** researchers on an approved qualitative study (roadmap).
- **From → to:** RS-03 → back.
- **Layout** [Claude layout on decided rules; roadmap]: Help route → the researcher's codebook → a text excerpt (synthetic) → suggested code from the codebook → "Accept" / "Reject" per suggestion → agreement shown (researcher vs suggestion) → "Synthetic data" label (C08).
- **Components:** C03, C08, C15.
- **Functions:** none live: designed, not built.
- **States:** no codebook; synthetic only.
- **Data & rules:** **AI suggests codes from the researcher's codebook only; a human accepts or rejects each one; agreement is shown; no AI-invented themes; synthetic data only until legally cleared** (Δ143). Needs an LLM in the app — a §12.2/§12.3 decision then.
- **Since 20 Oct:** Δ143.
- **Source:** canonical 25 Oct.

### RS-04 · Run on real data and disclosure check [D design; R real data] — changed
- **Verb:** Proof. **Who:** researchers on an approved study.
- **From → to:** RS-03 → N68.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from N76.
- **Layout** [inventory + decided]: Help route → ★"Run" → automatic disclosure result: cells under 10, rounding to 5, secondary suppression, **dominance and zero checks, overlapping-query guard** (Δ142) → blocked cells shown → **every result shows its method, group size and hidden cells** (Δ020).
- **Components:** C03, C11, C15.
- **Functions:** his code runs behind the wall; the automatic check runs; a human second check follows (N68).
- **States:** blocked; passed; awaiting human check.
- **Data & rules:** no row export ever; every query logged with a purpose tag; all checks logged (Δ142). Real data is roadmap until opt-in, ethics and the lawyer.
- **Since 20 Oct:** Δ020, Δ142.

### N68 · Data releases [D] — changed
- **Verb:** Proof. **Who:** admins (two people).
- **From → to:** RS-04, SP-05, N69 → N78.
- **Layout** [inventory + decided]: Help route → output → disclosure checks (k ≥ 10, dominance, zeros, overlapping queries — Δ142) → approver 1 → approver 2.
- **Components:** C03, C11, C15, C44.
- **Functions:** two people approve before anything leaves.
- **States:** waiting; approved; rejected.
- **Data & rules:** aggregates only; cells under 10 suppressed; no percentages on small denominators. **Releasing research outputs is human-only** (Δ044).
- **Since 20 Oct:** Δ044, Δ142.

### N78 · Public release register and transparency report [D] — changed
- **Verb:** Proof. **Who:** anyone.
- **From → to:** N68 or N69 → public page.
- **Layout** [inventory]: Help route (public page: the /help link) → every release with its date and purpose (other fields proposed) → the published transparency report.
- **Components:** C03, C16, C11.
- **Functions:** the public sees what left MCSA.
- **States:** empty; listed.
- **Data & rules:** no personal data; every release appears here. **N69 builds the transparency report; N78 publishes it** (Δ036).
- **Since 20 Oct:** Δ036.

### N74 · Open indicators (Tier 0) [D] — changed
- **Verb:** Proof. **Who:** the public.
- **From → to:** website → N77.
- **Layout** [inventory + decided]: Help route → accessible tables → **headline measures: real-world action** (Δ009) → **G0 measures once there is a baseline: the path to a person (drop-off at each step); "What nearly stopped you?" (optional answer at first booking); the side-door test (share of men reaching a pro whose first way in was brotherhood)** (Δ194) → methodology link.
- **Components:** C03, C11, C16.
- **Functions:** read public indicators.
- **States:** too few men to show (expected early); offline.
- **Data & rules:** aggregates only; cells under 10 hidden. Targets come after the pilot baseline (Δ194). Time in the app is never a headline (Δ009).
- **Since 20 Oct:** Δ009, Δ194.

### N77 · Methodology and disclosure policy [D] — keep
- **Verb:** Proof. **Who:** anyone.
- **From → to:** N74 → back.
- **Layout** [inventory]: Help route → how numbers are made and protected.
- **Components:** C03, C11.
- **Functions:** read.
- **States:** none.
- **Data & rules:** none personal. "Association, not cause" stated on R3 outputs.

### RS-05 · Consent tiers overview [P] — keep
- **Verb:** Proof. **Who:** the data custodian and admins.
- **From → to:** RS-01 → RS-06.
- **Layout** [inventory]: Help route → Tier A, B and C counts (suppressed under 10) → withdrawals.
- **Components:** C03, C11.
- **Functions:** check consent coverage.
- **States:** empty; listed.
- **Data & rules:** counts only; POPIA consent and research consent stay separate.

### RS-06 · Research ID custodian [D separation; P screen] — keep
- **Verb:** Proof. **Who:** the data custodian (never the analyst).
- **From → to:** RS-05 → back.
- **Layout** [inventory]: Help route → account-to-research-ID links → withdrawals to apply.
- **Components:** C03, C16, C15.
- **Functions:** link and unlink IDs (a study withdrawal in ST-13 destroys the link).
- **States:** withdrawal pending; done.
- **Data & rules:** the analyst never sees an account or name; separation of duties.

### RS-07 · R9 sub-study governance [D] — changed
- **Verb:** Proof. **Who:** the governing clinician and admins.
- **From → to:** RS-02 → back.
- **Layout** [inventory]: Help route → questionnaire version (PHQ-8 unless a clinician runs the PHQ-9 item 9 crisis route) → consented diagnosis links → aggregate result.
- **Components:** C03, C11, C16.
- **Functions:** the clinician governs the study.
- **States:** not started (needs ethics approval); running; closed.
- **Data & rules:** research ID only; nothing shown to the man or acted on automatically; optional, clinician-governed; ethics committee first. **Whether completing R9 earns Man Power is for the ethics committee; none until it decides** (Δ018). Crisis-route wording CLINICIAN-UNSIGNED.
- **Since 20 Oct:** Δ018.

### N76 · Research request (Tier 2) [R] — keep
- **Verb:** Proof. **Who:** outside researchers, later.
- **From → to:** RS-01 → RS-04.
- **Layout** [inventory]: Help route → ethics approval upload → code submission → output checking.
- **Components:** C03, C15.
- **Functions:** he sends code; only checked results come back.
- **States:** submitted; running; released.
- **Data & rules:** no row export; roadmap only.


## §11 · Screens and states that cut across every journey

_51 entries._

### X-01 · Help route on every screen [B] — keep
- **Verb:** Step up. **Who:** every man, signed in or not; staff screens too. **This is component C03.**
- **From → to:** any screen → /help or A7.
- **Layout** [build]: help-first link, the first focusable element, hidden until focused [B] → Help tab and HELP badge in the main menu (C02) [B] → three taps or fewer to the verified numbers list, measured per screen [B].
- **Components:** C03, C02, C29.
- **Functions:** tap Help, or tab to the help-first link → the help card opens, even with no account, data or signal.
- **States:** offline (card served from the phone); JS off (static card); PIN set (help never asks for the PIN); timed out of a room (help still works).
- **Data & rules:** opening help stores nothing that identifies him. **Help is never gated by consent, PIN, timeout, phone mode or pool limits (LOCKED).** "Help always works, in every mode." First in focus order on every screen; its visual position follows each layout (C03 rule).

### X-02 · Back control [B] — keep
- **Verb:** Foundation. **Who:** everyone.
- **From → to:** any non-root screen → the screen before.
- **Layout** [build]: a back control on every non-root screen (C05), after the Help route in focus order.
- **Components:** C05, C03.
- **Functions:** back; any typed text is kept as a draft.
- **States:** draft kept; nothing to go back to (root screen).
- **Data & rules:** drafts stay encrypted on the phone; no dead ends (Hospitality H1).

### X-03 · Status line [D] — keep
- **Verb:** Foundation. **Who:** everyone. **This is component C07.**
- **From → to:** always visible → N79 when tapped; X-07 (phone mode).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from X-05, X-09.
- **Layout** [inventory]: "No signal — N saved on this phone, not sent yet" / "Sending…" / "All sent" → shortcut to phone mode (X-07). Help route stays first on the host screen.
- **Components:** C07, C10, C03.
- **Functions:** shows what is saved, sending and sent; tap → the waiting items.
- **States:** all sent; sending; waiting for signal; something failed (with retry).
- **Data & rules:** counts only on screen; no content on the lock screen. Nothing queued is ever shown as sent (M6). The status line stays in every phone mode.

### N79 · Offline, queued, not sent [D] — changed
- **Verb:** Foundation. **Who:** everyone.
- **From → to:** X-03 → back.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from X-04.
- **Layout** [inventory]: Help route → waiting items in send order: crisis ticket, consent changes, check-ins, bookings, posts, reactions, media → each: what it is, when saved, "not sent yet" → "Remove" (his own drafts only; never auto-removed).
- **Components:** C03, C16, C07, C17.
- **Functions:** see exactly what is waiting; items send in order when signal returns; each turns "sent" only once the server confirms.
- **States:** empty ("Everything's sent"); waiting; sending; one failed (kept, retry).
- **Data & rules:** waiting items stored encrypted on the phone and wiped at log-out. A queued crisis ticket never reads as if a human was alerted. **Known code gaps (20 Oct, not yet fixed): a check-in whose reply is lost is sent again — a duplicate check-in and, for the heaviest face, a duplicate on-call ticket; two open tabs can send the same queue twice; the build sends first-in, first-out, not the decided order; the offline crisis ticket (F-009) is not built. These are fixed first, test-first and alone (Δ182).** Priority: crisis → consent → check-in → bookings → posts → reactions → media.
- **Since 20 Oct:** Δ182.

### X-04 · Encrypted offline queue and sync [D] — changed
- **Verb:** Foundation. **Who:** everyone (a background behaviour with visible results).
- **From → to:** any write with no signal → N79 → server.
- **Layout** [no screen of its own]: results show in X-03 and N79; the host screen keeps its Help route.
- **Components:** C07, C03.
- **Functions:** a write with no signal is encrypted and saved in browser storage (IndexedDB) with a one-time id; on reconnect it sends exactly once.
- **States:** saved; sending; landed once; storage cleared by the phone (N83).
- **Data & rules:** ciphertext only on the phone. Log-out wipes the queue, keys and preferences, and keeps the help card. Offline sign-in state kept encrypted and wiped at log-out. Consent and check-in queueing reported passing in CI (Offline Demo Plan, before the 20 Oct code check below); tagged [D] because the inventory does not mark it built. Posts, reactions, DMs and reports still need queueing (U4, U5). Designed: the crisis ticket is retried while the app is open and kept on the phone until signal (F-009 A+B). **Known code gaps (20 Oct, not yet fixed): a check-in whose reply is lost is sent again — a duplicate check-in and, for the heaviest face, a duplicate on-call ticket; two open tabs can send the same queue twice; the build sends first-in, first-out, not the decided order; the offline crisis ticket (F-009) is not built. These are fixed first, test-first and alone (Δ182).**
- **Since 20 Oct:** Δ182.

### N80 · Needs signal [D] — keep
- **Verb:** Foundation. **Who:** anyone doing something that can't queue.
- **From → to:** sign-up, sign-in, passkeys, MFA, recovery, confirming a booking, a live rally, staff queues → back, or help.
- **Layout** [inventory]: Help route → "This needs signal. Nothing was sent." → what he typed, kept.
- **Components:** C03, C27, C15.
- **Functions:** wait for signal or go back; nothing spins forever.
- **States:** no signal; signal back (retry offered).
- **Data & rules:** typed text kept as an encrypted draft; never an endless spinner (U6).

### X-05 · Connected but nothing gets through ("lie-fi") [P] — keep
- **Verb:** Foundation. **Who:** everyone.
- **From → to:** a request that stalls → X-03 shows "waiting".
- **Layout** [inventory]: Help route stays first → "Your connection is slow or stuck. Your work is saved." → "Retry".
- **Components:** C03, C07, C15.
- **Functions:** after a timeout, the write is treated as queued and he is told.
- **States:** stalled; recovered.
- **Data & rules:** as X-04; tested with aborted and stalled routes (Offline Demo Plan test D-4b).

### X-06 · Cold open with no signal [D fix] — changed
- **Verb:** Foundation. **Who:** a man opening the installed app with no signal.
- **From → to:** app icon → **Majita with the Today card**, Help route first; the help card if anything fails.
- **Layout** [inventory + decided]: Help route → the app shell from the last visit → **opens on Majita with the Today card (C33)** → X-03 shows "No signal".
- **Components:** C03, C01, C33, C07.
- **Functions:** **his last-seen data (feed, rooms, profile) is kept encrypted on the phone and wiped at log-out; the help card stays the fallback** (Δ116).
- **States:** current behaviour (tested 17 Oct: a cold open offline shows the crisis card instead of the app on 29 of 29 member screens); fixed behaviour (app shell, then card if missing).
- **Data & rules:** the help card must still open first if anything fails (M2). **Δ116 confirmed the encrypted last-seen data (Q51), which the inventory had as "operator approval needed".** The laptop has a newer service-worker commit; whether it fixes this is not checked here.
- **Since 20 Oct:** Δ116.

### X-07 · Phone mode indicator [D] — keep
- **Verb:** Foundation. **Who:** every man. **This is component C10.**
- **From → to:** status line → N113 Phone mode.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from X-03.
- **Layout** [inventory]: current mode: Best experience / Offline-ready / Battery saver → tap to change. Help route stays first on the host screen.
- **Components:** C10, C03.
- **Functions:** tap → N113 → pick a mode and see the trade-off (ST-01).
- **States:** each of the three modes; fine-tuned ("custom").
- **Data & rules:** his choice, stored on the phone; nothing is imposed; the trade-off shows on every switch; "Help always works, in every mode."

### X-08 · Low-battery offer [D] — keep
- **Verb:** Foundation. **Who:** a man whose phone reports low battery (where the browser allows; unverified which browsers).
- **From → to:** any screen → ST-03 (the same offer, listed with Settings) → ST-01 (what changes), or dismissed.
- **Layout** [inventory, as ST-03]: bottom sheet: "Battery's low. Switch to Battery saver?" with the trade-off line → ★"Switch" → "Not now" → "Don't ask again". Same screen as ST-03.
- **Components:** C18, C15.
- **Functions:** offers; never switches by itself. Help route: the sheet never covers it.
- **States:** offered; accepted; dismissed; "don't ask again".
- **Data & rules:** battery level read on the phone only; savings expected, not measured. Never on the help card or during a crisis flow (ST-03).

### X-09 · Dead-zone forecast and "get ready" [D forecast; P prefetch] — keep
- **Verb:** Foundation. **Who:** men who leave the forecast on (ST-17).
- **From → to:** background → X-03 shows "Saved ahead"; switch in ST-17.
- **Layout** [no screen of its own]: a quiet note "Saved ahead for later" on the host screen (Help route unchanged).
- **Components:** C07, C03.
- **Functions:** the phone learns from its own sync times when signal usually drops and syncs just before; proposed: also saves his next booking, crew huddle and lesson ahead.
- **States:** on; off; nothing to prefetch.
- **Data & rules:** uses only his phone's own sync times; no location; never leaves the phone; he can switch it off (19 Oct).

### X-10 · Power cut (load-shedding) state [D design; R build] — changed
- **Verb:** Foundation. **Who:** men in an area with a scheduled power cut — **the area he picked for "Near you"** (ST-25).
- **From → to:** background → a note before the window; AD-15 (staff side).
- **Layout** [inventory + decided]: a note on the host screen (Help route unchanged): "A power cut is scheduled near you. We've saved what you need."
- **Components:** C11, C07, C03.
- **Functions:** pre-sync before the window; the on-call roster widens (AD-15).
- **States:** no schedule source (current); upcoming cut; during cut; no area picked (no note).
- **Data & rules:** schedule by area, not his location. **"Near you": he picks an area once (optional, asked the first time it's useful, editable in Settings); the notice says where the area came from** (Δ117). The schedule source is a later, likely paid, dependency (§12.2/§12.3). Whether cuts are still frequent in 2026 is not checked.
- **Since 20 Oct:** Δ117.

### N81 · Busy page (server under strain) [B] — changed
- **Verb:** Foundation. **Who:** anyone when the server sheds load.
- **From → to:** any request → help, or retry.
- **Layout** [build]: Help route first → a plain busy message → "Try again".
- **Components:** C03, C15.
- **Functions:** go to help at once or try again.
- **States:** busy; recovered.
- **Data & rules:** nothing stored. **Never shed: the crisis ticket API, the help path, Tier-1 alerts, the expert claim view (/expert), GET /api/me, the staff status strip** (Δ212 adds /expert and GET /api/me). The shedding order must be proven by load tests before it is described anywhere.
- **Since 20 Oct:** Δ212.

### N82 · Update available [P] — keep
- **Verb:** Foundation. **Who:** everyone.
- **From → to:** a new release → refresh.
- **Layout** [inventory]: a bar on the host screen (Help route unchanged): "A new version is ready. Tap to refresh." → "Unsent items are kept."
- **Components:** C19, C15, C03.
- **Functions:** tap → the new version replaces the cached one.
- **States:** update waiting; refreshing; refresh failed (old version still works).
- **Data & rules:** the queue and drafts survive the update; an old cached page must never outlive a new release (M9).

### N83 · Storage cleared by the phone [P] — keep
- **Verb:** Foundation. **Who:** a man whose phone evicted saved data.
- **From → to:** next open → re-download when signal returns.
- **Layout** [inventory]: Help route → "Your phone cleared saved items. Help still works. Reconnect to save them again." → lost unsent items, listed if known.
- **Components:** C03, C11, C27.
- **Functions:** re-saves the help card first, then the rest.
- **States:** cleared; restoring; restored.
- **Data & rules:** lost unsent items are listed honestly if known; the help card is restored first.

### X-11 · Edited on two phones [R] — keep
- **Verb:** Foundation. **Who:** a man using two devices.
- **From → to:** goals, drafts or safety plan → merged.
- **Layout** [inventory; roadmap]: a note on the host screen (Help route unchanged): "Merged changes from your other phone." → his choice where needed.
- **Components:** C19, C03.
- **Functions:** conflict-free merging keeps both edits.
- **States:** merged; needs his choice.
- **Data & rules:** encrypted on both phones; roadmap (CRDTs).

### X-32 · Install to home screen — MERGED into ON-01
- One shared install screen (Δ036); install offered after the man's path, not as a joining step (Δ029).

### N6 · Session expired or signed out elsewhere [P] — changed
- **Verb:** Foundation. **Who:** anyone whose session ended (one shared screen for all roles). Also listed in §1.
- **From → to:** any screen → /signin → back where he was.
- **Layout** [inventory]: Help route → a plain explanation → ★"Sign in again" → unsent items kept and listed.
- **Components:** C03, C07, C11, C15.
- **Functions:** sign in again; his queue sends.
- **States:** expired; signed out by a recovery elsewhere; offline (sign-in needs signal).
- **Data & rules:** the queue stays encrypted until sign-in; queued items carry his account, so they go under his own account only (fix F3) [P]; never lose what he typed (H3). Staff idle sign-out stays separate (X-12). **N6 is the one shared session-expired screen for all roles** (Δ036).
- **Since 20 Oct:** Δ036.

### X-12 · Staff idle sign-out [D] — keep
- **Verb:** Foundation. **Who:** staff: professionals and admins (15 minutes idle), moderators (1 hour idle); everyone 12 hours overall.
- **From → to:** any staff screen → /signin and the second factor.
- **Layout** [inventory]: Help route → a warning before sign-out → ★"Stay signed in" → then the signed-out notice.
- **Components:** C03, C09, C15.
- **Functions:** idle staff are signed out; claims follow the lease rules.
- **States:** warning; signed out.
- **Data & rules:** no clinical text stays on screen; timeouts accepted by the operator (3 Oct).

### +error · Something went wrong [B] — keep
- **Verb:** Foundation. **Who:** everyone.
- **From → to:** any failure → next step or help.
- **Layout** [build + redesign]: today: "Something went wrong" [B] → redesign [D]: Help route → what happened → whether his work is safe → what to do next.
- **Components:** C03, C11, C15.
- **Functions:** read the three parts and act.
- **States:** recoverable (retry); not recoverable (go back).
- **Data & rules:** no personal data in error text; every error string has three parts; no bare "Something went wrong" (H2).

### X-13 · Notification permission prompt [P] — keep
- **Verb:** Foundation. **Who:** men, asked at the first moment it matters (a crew or Net wants to reach him); staff for queue alerts.
- **From → to:** that moment → the phone's own permission box.
- **Layout** [inventory]: bottom sheet: what he'll get → lock-screen text is neutral → "Allow" / "Not now" (same size).
- **Components:** C18, C15, C38.
- **Functions:** he decides; "Not now" changes nothing else. Help route: the sheet never covers it.
- **States:** never asked; allowed; blocked by the phone (how to change it).
- **Data & rules:** no push sender exists in the build today; asked once, not nagged; in-app notifications still work.

### X-14 · Lock-screen notification text [D] — changed
- **Verb:** Foundation. **Who:** everyone.
- **From → to:** any push or SMS → the app after sign-in (MS-27 says "after PIN"; the sources differ — OPEN).
- **Layout** [inventory]: neutral text only, e.g. "You have something waiting in MCSA" → details only inside the app after sign-in (Help route first there).
- **Components:** C38, C03.
- **Functions:** tap → sign-in → the item.
- **States:** push; SMS (opt-in only); quiet hours (held).
- **Data & rules:** no names, professions, rooms or topics on the lock screen. **Reminders are opt-in at times he picks; quiet hours; nothing private on the lock screen; no "about to break" alerts** (Δ034). Nothing goes out without passing the contact gate.
- **Since 20 Oct:** Δ034.

### X-15 · Page not found (404) [P] — keep
- **Verb:** Foundation. **Who:** anyone following a broken link.
- **From → to:** a bad link → home or help.
- **Layout** [inventory]: Help route → "We couldn't find that page." → "Go home" / "Get help".
- **Components:** C03, C15.
- **Functions:** pick a way back.
- **States:** signed in; signed out; offline.
- **Data & rules:** nothing stored; help is on this page too.

### N84 · Maintenance [P] — keep
- **Verb:** Foundation. **Who:** everyone during planned work.
- **From → to:** any screen → help still works.
- **Layout** [inventory]: Help route → what's paused, until when → "Help and the numbers are not affected."
- **Components:** C03, C11.
- **Functions:** his writes queue until the work ends.
- **States:** planned; running; over.
- **Data & rules:** queued items stay encrypted; maintenance never touches the help card.

### N85 · Empty states for every list [B some; D all] — keep
- **Verb:** Foundation. **Who:** everyone. **This is component C17.**
- **From → to:** any empty list → a next step.
- **Layout** [inventory]: on the host screen (Help route unchanged): a plain line and one next step — for feed, Firesides, inbox, saved, notifications, experts, bookings, Net, goals, staff queues.
- **Components:** C17, C03.
- **Functions:** he is never left on a blank screen.
- **States:** first time; cleared; filtered to nothing.
- **Data & rules:** none; no guilt or streak copy.

### X-16 · Language switcher and its effects [B/D] — changed
- **Verb:** Foundation. **Who:** everyone, from any screen, before sign-in too. **This is component C23; the picker screen is ST-04.**
- **From → to:** language control → the same screen in the chosen language; ST-04.
- **Layout** [build]: Help route stays first → English, isiZulu, isiXhosa, Setswana, Afrikaans; incomplete ones marked "· EN" [B].
- **Components:** C23, C03.
- **Functions:** pick → the screen changes at once; missing strings show in English and the language is marked incomplete; remembered on the phone.
- **States:** complete; incomplete (marked); offline (works from saved strings).
- **Data & rules:** stored on the phone. Silent fallback is forbidden; translations are never machine-made or from memory; non-English strings are unreviewed by native speakers. **Crisis screens ship in all five languages at launch, after native review; the copy says "five", not "three"** (Δ118; settles the inventory's OPEN).
- **Since 20 Oct:** Δ118.

### X-17 · Read-aloud control [D] — keep
- **Verb:** Foundation. **Who:** everyone. **This is component C21.**
- **From → to:** any text block → spoken text; voice choice in N31.
- **Layout** [inventory]: on the host screen (Help route unchanged): play, pause, speed.
- **Components:** C21, C03.
- **Functions:** the phone's own voice reads the text.
- **States:** playing; paused; no voice for this language on the phone; offline (works where the phone has voices; unverified).
- **Data & rules:** speech made on the phone; nothing sent. The no-JS help card can't read aloud; it uses tap-to-call (and the cached "Listen" audio, HP-01).

### X-18 · Voice input and first-use notice [D voice; P notice] — changed
- **Verb:** Foundation. **Who:** everyone, on any text field. **The one shared voice-input notice: MJ-08, MS-10, ST-05 merged here** (Δ036). **This is component C22.**
- **From → to:** microphone → typed text in the field.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from A5.
- **Layout** [inventory]: on the host field (Help route unchanged): microphone button → first time only, a one-line notice that the browser may send audio to its maker [P].
- **Components:** C22, C03.
- **Functions:** speech becomes text; he checks it before sending.
- **States:** listening; not supported; permission denied; offline.
- **Data & rules:** the browser's recogniser may send audio offshore (POPIA s72; lawyer check after the competition). Voice input is allowed everywhere (19 Oct); it transcribes and decides nothing. Typing and the numbers always work without voice.
- **Since 20 Oct:** Δ036.

### X-19 · Accessibility baseline [B/D] — changed
- **Verb:** Foundation. **Who:** everyone, staff included.
- **From → to:** every screen; settings in N31.
- **Layout** [build + decided]: Help route first → large text and reduced motion respected [B] → 24 px or larger targets [D] → screen-reader labels → captions and SASL clips where available [D] → **settings named by what they do: focus mode, easier reading, read-aloud, calm screen, predictable layout, no surprise changes** (Δ040; in N31).
- **Components:** C03, T1, T2, T3, T4.
- **Functions:** the app follows his phone settings.
- **States:** large text; reduced motion; screen reader on.
- **Data & rules:** preferences on the phone; **optional presets are stored on his phone only, because a condition is special personal information** (Δ040). WCAG 2.2 AA target; **nothing flashes more than three times a second** (Δ040). No "dyslexia font" is promised. Staff "degraded" alerts use an assertive live region. White and brown, no shadows, gradients or blur (LOCKED); no dark theme without a written decision.
- **Since 20 Oct:** Δ040.

### X-33 · Offline placeholder art [D] — keep
- **Verb:** Foundation. **Who:** everyone. **This is component C27.**
- **From → to:** any picture not saved → placeholder.
- **Layout** [inventory]: a plain placeholder in the brand style, in the picture's place (Help route unchanged).
- **Components:** C27, C03.
- **Functions:** the layout holds; text still reads.
- **States:** picture missing; picture loaded later.
- **Data & rules:** none; Battery saver uses still images.

### X-20 · Notification badge (batched) [B] — keep
- **Verb:** Foundation. **Who:** everyone. **This is component C28.**
- **From → to:** badge → A26 Notifications.
- **Layout** [build]: a batched count on the host screen (Help route unchanged) [B].
- **Components:** C28, C03.
- **Functions:** tap → A26.
- **States:** none; some; quiet hours.
- **Data & rules:** count only; batching frequency OPEN.

### X-21 · Toasts and confirmations [D] — changed
- **Verb:** Foundation. **Who:** everyone. **These are components C19 (toast) and C20 (protective confirmation).**
- **From → to:** any action → same screen.
- **Layout** [inventory + decided]: toast: what happened, whether it's safe, what's next, "Undo" where possible → protective confirm only on the list below, saying exactly what goes. Help route unchanged.
- **Components:** C19, C20, C03.
- **Functions:** see the result; undo.
- **States:** done; queued ("saved, not sent yet"); undone; failed.
- **Data & rules:** no toast ever says "sent" for a queued item (Hospitality H2, H4, H5). **After-action confirmations only for Block** (Δ060), **and Block still confirms** (25 Oct, Q38). **The protective-confirmation list (C20): delete, block, leaving a Net, location share, posting a mood publicly (the earlier list, Simplicity brief), now also study withdrawal, unblock, sending edit history to a pro, and the account-deletion re-confirm** (Δ070, Δ104, Δ112, Δ120, Δ199). **Account deletion and data download: re-confirm identity, then one tap, then the undo window** (Δ060 as changed by Δ199, 31 Oct). **Honesty rules (LOCKED): "this is you" moments use only real things; staged loaders only on celebrations; no random rewards; nothing sold on or near help, distress or care screens** (Δ003).
- **Since 20 Oct:** Δ003, Δ060, Δ120, Δ199.

### X-22 · "Did that help?" sheet [D] — changed
- **Verb:** Proof. **Who:** men, after lessons, Firesides, tools and Net calls (next day). **This is component C24.**
- **From → to:** that moment → back.
- **Layout** [inventory + decided]: bottom sheet: **one answer set everywhere: "Yes" / "A bit" / "Not really"** → skip (Δ119).
- **Components:** C24, C18.
- **Functions:** one tap and it closes. Help route: the sheet never covers it.
- **States:** answered; skipped; offline (queued).
- **Data & rules:** used in aggregate under the research switch. **Bookings keep "How was it?" (HP-29); after a Net call it is quiet, skippable and the next day** (Δ119, Δ037). **Never after help, a heavy check-in or a care thread** (Δ005); never shown in a crisis. Session ratings stay staff-only, no testimonial (Δ005).
- **Since 20 Oct:** Δ005, Δ037, Δ119.

### X-25 · Consent receipt [P] — keep
- **Verb:** Proof. **Who:** men after any consent or permission change. **This is component C25.**
- **From → to:** a switch change or a granted request → N34 history.
- **Layout** [inventory]: on the host screen (Help route unchanged): what changed → date → wording version → "Pending until sent" if offline → "Download" → "Revoke".
- **Components:** C25, C19, C03.
- **Functions:** he gets a receipt he can keep.
- **States:** confirmed; pending (offline); revoked.
- **Data & rules:** receipts are hash-chained and downloadable; an older offline change never overwrites a newer one.

### X-36 · Role consents (staff) [D] — NEW
- **Verb:** Foundation. **Who:** a grootman or pro after screening, or a moderator after the notice — the "role consents" step for every staff role.
- **From → to:** E3 (verified pro), GM-06 (the grootman's role consents), MD-02 (the moderator's role consents) → X-37.
- **Layout** [Claude layout on decided rules]: Help route → only purposes he can decline without losing access (e.g. pilot feedback contact), one switch each, off by default → "Join Flexes (team board)" (X-41), off by default — **hidden for pros until the lawyer's HPCSA check** (Δ019) → "Saying no changes nothing about your work." → ★"Continue".
- **Components:** C03, C16, C25, C15.
- **Functions:** each choice recorded with wording version; changeable later in Settings.
- **States:** offline (queued, "not sent yet"); error (kept, retry).
- **Data & rules:** **order for every staff path: notice and agree → (screening) → role consents → customisation** (Δ157). Notice is not consent. A staff member who declines everything can still do every duty (SC3). Which consents each role gets is not itemised (OPEN).
- **Since 20 Oct:** Δ157.
- **Source:** canonical 26 Oct (onboarding fork).

### X-37 · Make it work for me (staff customisation) [D] — NEW
- **Verb:** Foundation. **Who:** any staff role, after role consents.
- **From → to:** X-36 → the role's next step (N107 for pros; /mfa/enrol then N61 for moderators; N54 for grootmen [Claude routing]).
- **Also linked (derived from the other entries' routes; not hand-checked):** in from GM-06, MD-02.
- **Layout** [Claude layout; the men's step "Make it work better for me" as the pattern]: Help route → language (**five languages for grootmen; English first for pros and moderators**, 24 Oct) → accessibility needs (N31 settings) → alert channels (N44 / MD-24) → "Skip for now" (same size) → ★"Done".
- **Components:** C03, C16, C23, C15.
- **Functions:** each choice applies at once; all optional.
- **States:** skipped (defaults applied); offline (on-phone choices apply).
- **Data & rules:** **"customisation" is the last step of every staff path** (Δ157). What it contains for staff is not specified; this layout is a Claude proposal modelled on the men's optional step (about 5 taps: what he's here for, steady me / get me going, language, accessibility, interests, 26 Oct).
- **Since 20 Oct:** Δ157.
- **Source:** canonical 26 Oct.

### X-38 · Applicant waiting room [D] — NEW
- **Verb:** Foundation. **Who:** anyone whose screening is pending who is not a man using the men's side (e.g. a woman pro or moderator); a man applicant uses the men's side as a member.
- **From → to:** E3 ("While you wait", Claude routing) → X-39, X-40 (after the one-time tick), N41 (About), "Refer a pro". A grootman applicant is a man, so he uses the men's side (GM-04) instead.
- **Layout** [Claude layout on decided rules]: Help route → **how excited we are to have them, and exactly what they're waiting for: which check, and what happens next** → "While you wait": take the demo tour (X-39) · **one-time tick before the wall: "While you wait, you can read the public wall, read-only. Men trust us with their words: no screenshots, no sharing, no contact."** (Δ159, UNSIGNED) → read the public Majita wall, read-only (X-40) · About MCSA · refer a pro.
- **Components:** C03, C11, C16.
- **Functions:** each option → its screen.
- **States:** check pending; more needed; approved (→ role consents, X-36); offline (last known status).
- **Data & rules:** **while screening is pending: a man uses the men's side; anyone else can take a demo tour with synthetic content, read the public wall read-only, see About MCSA, refer a pro; everyone sees a status screen saying how excited we are and exactly what they're waiting for** (Δ158). **Sensitive Firesides, crews and messages are never visible to applicants** (Δ159). Which screen "refer a pro" opens is not stated (OPEN).
- **Since 20 Oct:** Δ158, Δ159.
- **Source:** canonical 26 Oct.

### X-39 · Demo tour (applicants) [D] — NEW
- **Verb:** Foundation. **Who:** an applicant waiting on screening.
- **From → to:** X-38 → back.
- **Layout** [Claude layout on decided rules]: Help route → "DEMO DATA" (C08) on every screen → the men's main screens with synthetic content → tour stops (C36) → "End tour".
- **Components:** C03, C08, C36, C15.
- **Functions:** Next through the stops; leave any time.
- **States:** in tour; ended.
- **Data & rules:** **synthetic content only** (Δ158). Uses the "Show me around" tour pattern (≤5 stops, never covers Help) [Claude proposal].
- **Since 20 Oct:** Δ158.
- **Source:** canonical 26 Oct.

### X-40 · Public Majita wall (read-only, applicants) [D] — NEW
- **Verb:** Foundation. **Who:** a screened applicant waiting on his or her check.
- **From → to:** X-38 (after its one-time tick) → the wall, read-only → back.
- **Layout** [decided wording, UNSIGNED]: Help route → the public Majita wall (posts as in A4, Firesides filtered out; the who-can-read line sits in the composer, A5), read-only: no replies, reactions or messages.
- **Components:** C03, C12, C15.
- **Functions:** read.
- **States:** reading; offline (cached wall, read-only).
- **Data & rules:** **wording UNSIGNED until the lawyer reviews it; not an indemnity.** **The wall composer tells men who can read it (members, staff, and applicants being checked); the POPIA consent says so too; sensitive Firesides, crews and messages are never visible to applicants** (Δ159). Claude's flag from 26 Oct stands: this shows real men's words to people who aren't members yet; the operator chose it (Δ158).
- **Since 20 Oct:** Δ158, Δ159.
- **Source:** canonical 26 Oct.

### X-41 · Flexes (team board, opt-in) [D] — NEW
- **Verb:** Proof. **Who:** staff who opted in (moderators, grootmen; pros only after the lawyer checks HPCSA).
- **From → to:** X-36 (opt in), MD-22, PR-42, GM-31 → back.
- **Layout** [Claude layout on decided rules]: Help route → his team's board: Flexes from care actions (clean handovers, supervision attended, appeals handled well) → "No individual ranking. Never speed or volume." → the prize, once the operator decides (OPEN).
- **Components:** C03, C11.
- **Functions:** read; leave Flexes in Settings.
- **States:** not joined (screen not shown; invisible to others); joined; no prize set.
- **Data & rules:** **staff don't earn Man Power** (Δ019). **Staff points are called "Flexes"** (Δ062). **Team boards only, care actions, never speed or volume; no individual ranking for distress work; supersedes the 25 Oct "team + individual boards"** (Δ132). **Opt-in for each staff member; not joining is never visible to anyone or held against them** (Δ152). Second reviews never feed Flexes (Δ028). Staff-only, team-based is a working assumption (Δ019).
- **Since 20 Oct:** Δ019, Δ028, Δ062, Δ132, Δ152.
- **Source:** canonical 24, 25 and 26 Oct.

### X-42 · Cross-role huddle [D] — NEW
- **Verb:** Back-up. **Who:** moderators, grootmen and pros together.
- **From → to:** N59, GM-48, PR-53 → back.
- **Layout** [Claude layout on decided rules]: Help route → shared purpose line (Δ166) → the thread → "No identifiable cases here." → the outside confidential support line (by label).
- **Components:** C03, C12, C15.
- **Functions:** post and read.
- **States:** empty; offline (queued).
- **Data & rules:** **one cross-role huddle; no identifiable cases are discussed in it** (Δ129). The monthly opt-in reflective round is "in the staff huddles" (Δ154); whether that includes this cross-role huddle is Claude's reading — it is placed in the role huddles here.
- **Since 20 Oct:** Δ129, Δ154, Δ166.
- **Source:** canonical 25 Oct.

### X-26 · "Not an emergency service" notice [P app; D website] — changed
- **Verb:** Step up. **Who:** everyone. **This is component C26.**
- **From → to:** help screens, footer, crisis screen.
- **Layout** [inventory]: next to the numbers (C29): "MCSA is not an emergency or medical service." → on the crisis screen: "MCSA can't send help unless you say where you are." (copy CLINICIAN-UNSIGNED). Help route first on the host.
- **Components:** C26, C29, C03.
- **Functions:** read.
- **States:** always shown.
- **Data & rules:** the website footer line was added (canonical). Police and ambulance lines come from the verified numbers list (AD-08), checked against their official published source (Δ195) — until then shown "not yet checked" (Δ096, Δ101); never typed.
- **Since 20 Oct:** Δ096, Δ101, Δ195.

### X-27 · Who runs this app [D fix] — keep
- **Verb:** Proof. **Who:** everyone.
- **From → to:** About and legal (N41).
- **Layout** [inventory]: in N41: the operating company as a (Pty) Ltd; name and number left blank until known. (Help route: the host screen's C03, unchanged.)
- **Components:** C16, C03.
- **Functions:** the wrong "NPC" notice is replaced.
- **States:** current (wrong); fixed.
- **Data & rules:** company details are never invented.

### X-28 · DEMO DATA badge and synthetic-data banner [B] — keep
- **Verb:** Proof. **Who:** everyone, wherever seeded or synthetic content shows. **This is component C08.**
- **From → to:** every demo screen.
- **Layout** [build]: "DEMO DATA" chip [B]; "Synthetic data" banner on staff, sponsor and research screens [D]. Help route unchanged.
- **Components:** C08, C03.
- **Functions:** nobody mistakes demo data for real men.
- **States:** demo; live (no badge).
- **Data & rules:** synthetic data only in the demo; avatars pre-made; AI spend $0.

### X-29 · Demo crisis ticket label [D] — keep
- **Verb:** Step up. **Who:** hallway testers.
- **From → to:** "I'm not safe" in demo → the real numbers and a labelled demo ticket.
- **Layout** [inventory]: Help route → the numbers first (C29) → "Demo ticket — no counsellor is being alerted. Use the numbers above." (draft copy, CLINICIAN-UNSIGNED).
- **Components:** C03, C29, C08.
- **Functions:** the tester sees the flow without a live alert.
- **States:** demo only.
- **Data & rules:** synthetic accounts; live on-call starts only with a named clinician and ethics approval.

### X-30 · Practice marker (staff) [P] — keep
- **Verb:** Foundation. **Who:** staff in a practice shift. **Part of component C09.**
- **From → to:** every practice screen (MD-20, PR-19).
- **Layout** [inventory]: persistent "PRACTICE — not a real person", also to screen readers. Help route unchanged.
- **Components:** C09, C03.
- **Functions:** staff always know it's practice.
- **States:** practice on.
- **Data & rules:** practice data kept apart from real queues (ST6).

### X-23 · Unsigned clinical rules banner (staff) [B] — keep
- **Verb:** Proof. **Who:** staff in development and demo builds. **Part of component C09.**
- **From → to:** staff screens → N71.
- **Layout** [build]: "Clinical rules not yet signed by a clinician." Help route unchanged.
- **Components:** C09, C03.
- **Functions:** tap → N71.
- **States:** shown until signed.
- **Data & rules:** production must not start with unsigned rules (proposal ST3).

### X-24 · Staff status strip [P] — keep
- **Verb:** Proof. **Who:** all staff screens. **Part of component C09.**
- **From → to:** every staff screen → N67 (admins), PR-06 (pros).
- **Layout** [inventory]: roster coverage · Tier-1 alert delivery · audit store health · queue backlog. Help route stays first.
- **Components:** C09, C03.
- **Functions:** staff hear first when something is degraded.
- **States:** healthy; degraded (announced); down.
- **Data & rules:** metadata only; never shed under load.

### X-31 · PIN lock and quick exit [D] — keep
- **Verb:** Foundation. **Who:** men. **This is component C06.**
- **From → to:** every screen → N4 PIN unlock, or the quick-exit screen (Inventory v2 cites a code for it but has no entry — flagged).
- **Layout** [inventory]: quick-exit button → PIN prompt on open or return if set. Help route is never behind the PIN.
- **Components:** C06, C03.
- **Functions:** one tap goes to a neutral screen; returning needs the PIN.
- **States:** PIN off; PIN on; locked.
- **Data & rules:** PIN handling as N4; set in ST-21. The help card never needs the PIN.

### X-34 · No-JavaScript route to help [B] — keep
- **Verb:** Step up. **Who:** anyone on a phone with JavaScript off or broken.
- **From → to:** any page → the static /help card.
- **Layout** [build]: the static help card (Help route = the page itself) → tap-to-call by label.
- **Components:** C03, C29.
- **Functions:** tap to call.
- **States:** JS off.
- **Data & rules:** nothing stored; the card is under 50 KB and needs no account.

### X-35 · Known defect: the false "numbers re-checked" notification [B · defect, to remove] — changed
- **Verb:** Proof. **Who:** men in the demo (mock-up).
- **From → to:** the demo notifications list (A26).
- **Layout** [build defect]: a generated demo notification claims the crisis numbers were re-checked and are all current. That claim is false. Help route unchanged.
- **Components:** C38, C03.
- **Functions:** must be overridden in `wire.js`; `logic.js` is generated and never edited.
- **States:** present today; removed.
- **Data & rules:** source `src/lib/mockup/logic.js:330`; on the build list (19 Oct). No helpline has been dialled by a person yet and no police or ambulance source check is recorded, so no screen may say they were checked (Δ195 rules).
- **Since 20 Oct:** Δ195.


## §12 · Channels outside the app: WhatsApp and USSD

_17 entries._

### CH-W1 · WhatsApp menu (front door) [D surface; P screen] — NEW
- **Verb:** Show up. **Who:** a man who messages MCSA's WhatsApp number (opt-in only). **Not an app screen; a fixed WhatsApp message.**
- **From → to:** his first message, any non-number reply, or "0" → 1 the static crisis block (as CH-W3) · 2 and 5 → CH-W2 (about; install link) · 3 → CH-W4 (events) · 4 → "Free places to go" (target OPEN: the directory is not in the DS v3 list) · 6 → opted out. (The 4 Sep design numbers its install screen W 3; the DS v3 doc numbers its distress screen W 3 — this list follows the skeleton.)
- **Layout** [4 Sep design; DS v3 "fixed-menu front door"]: "Reply with a number." → 1 Get help now · 2 About us · 3 What's on · 4 Free places to go · 5 Get the app · 6 Stop these messages → **Help route equivalent: the crisis block (help lines by label, from the verified list) as a footer on every message.**
- **Components:** C29 (as text in the crisis block).
- **Functions:** a number → that reply; anything that is not a number → the menu again, with the crisis block attached. **The bot does not converse.**
- **States:** first contact; opted out (no further messages); unknown reply (menu again).
- **Data & rules:** **WhatsApp stays discovery-only (LOCKED)** (Δ148); **never linked to an app account; no join key between the channel store and the app's stores, by design** (4 Sep; 28 Oct USSD spec "same rule as WhatsApp, LOCKED"). No AI. The 4 Sep design prints a help number in its footer; **this list never copies numbers** — the block shows lines from the verified list (AD-08), labelled "not yet checked" until checked [Claude reading: Δ096/Δ101 extended to the channels; AD-08 does not yet list the channels among what it publishes — OPEN]; police and ambulance per Δ195. "Free places to go" (the directory) is in the 4 Sep design but not in the DS v3 list — confirm. Phase 4.1 and "cuttable" per the 4 Sep chips. A WhatsApp sending provider is a §12.2/§12.3 stop.
- **Since 20 Oct:** Δ148, Δ195.
- **Source:** 4 Sep Screens artifact, "W 1 WhatsApp menu"; Design System v3 doc, "fixed-menu front door".

### CH-W2 · WhatsApp: what is MCSA + install link [D surface; P screen] — NEW
- **Verb:** Show up. **Who:** a man who replied "2" (about) or "5" (get the app).
- **From → to:** CH-W1 → CH-W1 ("0"); the landing (A0) via a generic link — install is offered there (ON-01).
- **Layout** [4 Sep design "About" and "Install handoff"; DS v3 "what is this + generic install link"]: About: "We're a community of South African men who talk straight and hold each other up." → "Free. Private. Yours." → "Reply 0 for the menu." Install: "Get the app" → what the app gives (rooms, courses, a real person when you need one; works on a cheap phone, mostly with no data) → **a generic link** → crisis block footer (Help route equivalent).
- **Components:** C29 (in the crisis block).
- **Functions:** tap the link → the landing (A0); "0" → menu.
- **States:** link opened (not tracked); no data (link fails; the crisis block still shows).
- **Data & rules:** **the link is the same for everyone: no token, no referral code, no parameter that could tie this number to whoever installs the app** (4 Sep). Never linked to an app account (Δ148, LOCKED). The 4 Sep link's domain is design copy, not confirmed — the real install address is OPEN. Copy is COPY-UNREVIEWED; any claim ("works with no data") must match what is true at launch (X-06).
- **Since 20 Oct:** Δ148.
- **Source:** 4 Sep Screens artifact, "W 2 WhatsApp — about" and "W 3 WhatsApp — install handoff"; Design System v3 doc.

### CH-W3 · WhatsApp: distress message in → fixed help block only [D surface; P screen] — NEW
- **Verb:** Step up. **Who:** any man who messages the WhatsApp number, including one writing in distress (nothing detects it; every reply carries the block).
- **From → to:** any message he sends → the same static crisis block plus the install link → CH-W1 menu.
- **Layout** [DS v3 "distress inbound → static crisis block only"; 4 Sep W4 note]: **Help route equivalent: the static crisis block** (help lines by label from the verified list, "not yet checked" until checked) → the install link → "Reply 0 for the menu."
- **Components:** C29 (in the crisis block).
- **Functions:** **the only answer to any reply, distress or not, is the fixed menu or this same static block; the bot does not acknowledge, sort or route** (4 Sep: "Deliberately dumb, because dumb is the correct safety property here").
- **States:** sent (once per message received).
- **Data & rules:** **never engages with distress** (Consumer Context, skeleton source). **No AI, no classifier, no keyword routing** — the block is attached to every message anyway, so nothing needs to detect distress. Nothing he writes is stored beyond what WhatsApp itself keeps [Claude reading; storage of inbound text by the provider is not checked]. Discovery-only (Δ148, LOCKED). Copy CLINICIAN-UNSIGNED.
- **Since 20 Oct:** Δ148.
- **Source:** Design System v3 doc, W 3; 4 Sep Screens artifact, note on "W 4".

### CH-W4 · WhatsApp: event notice and opt-out [D surface; P screen] — NEW
- **Verb:** Show up. **Who:** a man who opted in to WhatsApp messages.
- **From → to:** an event notice (push, opt-in) → "YES" → one reminder before the event; "STOP" → opted out; CH-W1 ("0").
- **Layout** [4 Sep design "event notice"; DS v3 "opt-out and what the channel store holds"]: the event: day, time, title, host → format and data use (e.g. "Audio only, about … MB an hour. Nobody sees who's listening.") → "Reply YES to be reminded." → after YES: "You're on the list. We'll send one reminder an hour before, and nothing else." → "Reply STOP any time." → crisis block footer (Help route equivalent).
- **Components:** C29 (in the crisis block).
- **Functions:** YES → one reminder; STOP → no more messages; **what the channel store holds is shown on request** (DS v3).
- **States:** opted in; reminded; opted out.
- **Data & rules:** **crisis is push, never pull** (4 Sep chip: the help block goes out with every message; nobody has to ask for it). Opt-in only; one reminder, nothing else. The channel store keeps his opt-in until STOP, and the reminder flag until the event passes [Claude reading, borrowed from the USSD spec's channel store]. Discovery-only (Δ148, LOCKED). **The 4 Sep event, host name and data figure are design sample data, never reused.**
- **Since 20 Oct:** Δ148.
- **Source:** 4 Sep Screens artifact, "W 4 WhatsApp — event notice"; Design System v3 doc, W 4.

### CH-U00 · USSD start [D draft; R build] — NEW
- **Verb:** Show up. **Who:** a man on any phone, with no data, who dials the MCSA USSD code (code not yet chosen). **Not an app screen; a USSD menu (≤160 characters a screen).**
- **From → to:** dialling the code → CH-U01, CH-U06, CH-U08, CH-U09, CH-U12.
- **Layout** [USSD spec draft]: "MCSA. Free & private." → **1 Help now** (Help route equivalent: always option 1) → 2 Meet-ups near me → 3 A small step today → 4 Talk to a grootman → 5 Language.
- **Components:** none (text menu).
- **Functions:** a number → that branch; "0 Back" everywhere.
- **States:** session timeout (3 minutes at most); unknown reply (menu again).
- **Data & rules:** **first version covers all four loop steps; a USSD user is never linked to an app account** (Δ172; same rule as WhatsApp, LOCKED). **Proposed rules, to confirm (28 Oct): a doorway to people, not a place; he never types how he feels (the network can read every screen); store only a callback or SMS number, deleted when done; no AI; neutral on shared phones (titles say "MCSA" only).** At most 5 options a screen (spec). Whether the dialled code stays in call history must be tested on real handsets. **Nothing is built or tested; no provider, code or handset test exists; a paid provider is a §12.2 stop.** Remote men have not been asked what they need (OPEN).
- **Since 20 Oct:** Δ172.
- **Source:** MCSA USSD Layer Spec v1 (28 Oct, draft).

### CH-U01 · USSD 1 Help now [D draft; R build] — NEW
- **Verb:** Step up. **Who:** a man who chose 1 on CH-U00.
- **From → to:** CH-U00 → CH-U02, CH-U03, CH-U04, CH-U05; "0" → CH-U00.
- **Also linked (derived from the other entries' routes; not hand-checked):** in from CH-U10.
- **Layout** [USSD spec draft]: "Help now" → 1 Show help numbers → 2 A counsellor calls me → 3 Someone else is in danger → 4 Things are hard at home → 0 Back.
- **Components:** none (text menu).
- **Functions:** a number → that branch. Verified numbers show within 2 screens of the start.
- **States:** session timeout.
- **Data & rules:** stores nothing. Help first (spec rule 3). Wording CLINICIAN-UNSIGNED. No AI (LOCKED crisis-path rule). **Cost to him: OPEN — skipped for now (operator); Claude's recorded view is that the help branch should be free, or "Any man, any phone" breaks for a man with no airtime** (28 Oct).
- **Since 20 Oct:** Δ172.
- **Source:** USSD Layer Spec v1.

### CH-U02 · USSD 1.1 Show help numbers [D draft; R build] — NEW
- **Verb:** Step up. **Who:** a man who chose "Show help numbers".
- **From → to:** CH-U01 → "0" back.
- **Layout** [USSD spec draft]: the verified lines for his language, by label (e.g. the suicide crisis line, police, ambulance) with their numbers from the verified list → 0 Back. (Help route equivalent: this is the Help now branch; "0 Back" returns to it.)
- **Components:** none (text; same source as C29).
- **Functions:** he reads and dials himself.
- **States:** a line not yet checked (shown labelled "not yet checked").
- **Data & rules:** stores nothing. **Numbers come only from the verified list (AD-08): helplines dialled by a person before launch; police and ambulance checked against their official published source** (Δ195; updates the spec's "after a human dials them"). Never typed from memory. Must fit 160 characters in all five languages (native-reviewed, re-counted).
- **Since 20 Oct:** Δ172, Δ195.
- **Source:** USSD Layer Spec v1.

### CH-U03 · USSD 1.2 A counsellor calls me (+ done) [D draft; R build] — NEW
- **Verb:** Step up. **Who:** a man who wants a counsellor to call him.
- **From → to:** CH-U01 or CH-U04/CH-U05 → "Done" screen; or the numbers (CH-U02).
- **Layout** [USSD spec draft]: "A counsellor will call this number. We keep it only until they call." → 1 Yes, call me → 2 Show numbers instead → after Yes: "Done. If you're in danger now, call [the emergency line by label]." (Help route equivalent: this is the Help now branch; "0 Back" returns to it.)
- **Components:** none (text menu).
- **Functions:** Yes → **a content-free request to the on-call rota, the same human queue as the app (source "ussd")** → /expert. **No one free: he's told plainly and shown the numbers.**
- **States:** request sent; no counsellor free (numbers shown); session timeout before Yes (nothing sent).
- **Data & rules:** stores his number, request type and time in the clinical store as a content-free ticket, until the ticket closes (retention with the lawyer) — request type and time go beyond the proposed "store only a callback number" rule (28 Oct, to confirm). **No AI on this path (LOCKED crisis-path rule).** **The callback opening line must be neutral ("Hi, it's MCSA returning your call. Is now a good time?") — clinician to sign.** This is the crisis path: built test-first and alone; no AI. The request type itself is visible to the network and provider. Staffing for callbacks is OPEN.
- **Since 20 Oct:** Δ172.
- **Source:** USSD Layer Spec v1.

### CH-U04 · USSD 1.3 Someone else is in danger [D draft; R build] — NEW
- **Verb:** Step up. **Who:** a man worried about someone else.
- **From → to:** CH-U01 → CH-U03 ("1 A counsellor calls me" for advice); "0" back.
- **Layout** [USSD spec draft]: police and ambulance by label with their numbers from the verified list → 1 A counsellor calls me → 0 Back. (Help route equivalent: this is the Help now branch; "0 Back" returns to it.)
- **Components:** none (text menu).
- **Functions:** he dials, or asks for a callback.
- **States:** line not yet checked (labelled).
- **Data & rules:** stores nothing unless he asks for a callback (CH-U03). Police and ambulance per Δ195. Wording CLINICIAN-UNSIGNED.
- **Since 20 Oct:** Δ172, Δ195.
- **Source:** USSD Layer Spec v1.

### CH-U05 · USSD 1.4 Things are hard at home [D draft; R build] — NEW
- **Verb:** Step up. **Who:** a man for whom things are hard at home.
- **From → to:** CH-U01 → CH-U03; "0" back.
- **Layout** [USSD spec draft]: help-first wording (never perpetrator-framed) → the GBV lines by label from the verified list → 1 A counsellor calls me → 0 Back. (Help route equivalent: this is the Help now branch; "0 Back" returns to it.)
- **Components:** none (text menu).
- **Functions:** he dials, or asks for a callback.
- **States:** line not yet checked (labelled).
- **Data & rules:** help first, never perpetrator-framed (decided 19 Oct). **Wording needs clinician sign-off (CLINICIAN-UNSIGNED).** Stores nothing unless he asks for a callback.
- **Since 20 Oct:** Δ172.
- **Source:** USSD Layer Spec v1.

### CH-U06 · USSD 2 Meet-ups: pick province [D draft; R build] — NEW
- **Verb:** Show up. **Who:** a man looking for meet-ups.
- **From → to:** CH-U00 → CH-U07; "0" back.
- **Layout** [USSD spec draft]: "Pick your province:" → 1 EC · 2 FS · 3 GP · 4 KZN · 5 LP · 6 MP · 7 NC · 8 NW · 9 WC. Help now stays one "0" away (CH-U00 option 1).
- **Components:** none (text menu).
- **Functions:** a province → CH-U07.
- **States:** session timeout.
- **Data & rules:** stores nothing. Nine options on one screen breaks the spec's own "at most 5 options a screen" rule — flagged for the spec.
- **Since 20 Oct:** Δ172.
- **Source:** USSD Layer Spec v1.

### CH-U07 · USSD 2 Meet-ups: town and events + SMS reminder [D draft; R build] — NEW
- **Verb:** Show up. **Who:** a man who picked a province.
- **From → to:** CH-U06 → an SMS reminder (opt-in); "0" back.
- **Layout** [USSD spec draft]: the town → the next public huddles, link-ups and conferences, with date and place (staff-entered, public events only) → 1 I'm coming: SMS me a reminder → 0 Back. (Help route equivalent: "0 Back" to the start, where Help now is option 1.)
- **Components:** none (text menu).
- **Functions:** 1 → opt-in SMS reminder before the event.
- **States:** no events in that town; reminder set.
- **Data & rules:** the reminder keeps his number in the channel store until the event passes (opt-in, SMS); never linked to an app account (Δ172). SMS sending is a provider decision (§12.3).
- **Since 20 Oct:** Δ172.
- **Source:** USSD Layer Spec v1.

### CH-U08 · USSD 3 A small step today [D draft; R build] — NEW
- **Verb:** Grow. **Who:** a man who chose "A small step today".
- **From → to:** CH-U00 → another step, or weekly SMS; "0" back.
- **Layout** [USSD spec draft]: "Today: [one small step from the hand-written library]" (each step ≤106 characters) → 1 Another one → 2 A step by SMS each week → 0 Back. (Help route equivalent: "0 Back" to the start, where Help now is option 1.)
- **Components:** none (text menu).
- **Functions:** another step; or opt in to a weekly SMS step (stops with one reply, respects quiet hours).
- **States:** weekly SMS on; stopped.
- **Data & rules:** steps come from a hand-written, clinician-reviewed library with "a 2-minute pause" framing, per the USSD spec (draft), which extends the 25 Oct Breathe-with-me framing; the library itself is not written or checked. The weekly SMS keeps his number in the channel store until he stops. No Man Power (not linked to any account).
- **Since 20 Oct:** Δ172.
- **Source:** USSD Layer Spec v1.

### CH-U09 · USSD 4 Talk to a grootman [D draft; R build] — NEW
- **Verb:** Back-up. **Who:** a man who chose "Talk to a grootman".
- **From → to:** CH-U00 → CH-U10, CH-U11; "0" back.
- **Layout** [USSD spec draft]: "A grootman is a trained mentor, not a counsellor." → 1 Ask a grootman to call me → 2 Find a crew that meets near me → 0 Back. (Help route equivalent: "0 Back" to the start, where Help now is option 1.)
- **Components:** none (text menu).
- **Functions:** a number → that branch.
- **States:** session timeout.
- **Data & rules:** stores nothing at this step. Grootman rules are a §12.6 design stop.
- **Since 20 Oct:** Δ172.
- **Source:** USSD Layer Spec v1.

### CH-U10 · USSD 4.1 Ask a grootman to call me [D draft; R build] — NEW
- **Verb:** Back-up. **Who:** a man asking for a grootman's call.
- **From → to:** CH-U09 → done (request to GM-36, matched from GM-41); CH-U01 via the fixed line below.
- **Layout** [USSD spec draft; §12.6 proposal]: **a fixed line for everyone: "In danger now? → Help now" (CH-U01)** [Claude proposal; nothing detects crisis] → what happens next (the coordinator matches and assigns) → 1 Yes, ask → 0 Back.
- **Components:** none (text menu).
- **Functions:** Yes → a request to the grootman coordinator (GM-36; the founders, for now).
- **States:** requested; no grootman free (waitlist; cap 3 per grootman, Δ203).
- **Data & rules:** stores his number, area and language in the channel store until the request closes. **Grootmen calling from their own phones would expose their numbers: needs a masked-calling provider (paid, §12 stop) or an MCSA line.** Grootman rules are a §12.6 design stop.
- **Since 20 Oct:** Δ172, Δ203.
- **Source:** USSD Layer Spec v1.

### CH-U11 · USSD 4.2 Crews that meet near me [D draft; R build] — NEW
- **Verb:** Show up. **Who:** a man looking for an in-person crew.
- **From → to:** CH-U09 → an SMS when one starts (opt-in); "0" back.
- **Layout** [USSD spec draft]: crews that meet in person, by area (staff-entered listings) → or "We'll SMS you when one starts near you" (opt-in) → 0 Back. (Help route equivalent: "0 Back" to the start, where Help now is option 1.)
- **Components:** none (text menu).
- **Functions:** read; opt in to an SMS.
- **States:** none near him (SMS offer); listed.
- **Data & rules:** the SMS opt-in keeps his number in the channel store until he stops. Never linked to an app account.
- **Since 20 Oct:** Δ172.
- **Source:** USSD Layer Spec v1.

### CH-U12 · USSD 5 Language [D draft; R build] — NEW
- **Verb:** Foundation. **Who:** any USSD user.
- **From → to:** CH-U00 → CH-U00 in the chosen language.
- **Layout** [USSD spec draft]: the five languages, numbered → 0 Back. Help now stays option 1 in every language.
- **Components:** none (text menu).
- **Functions:** pick → the menus re-draw.
- **States:** a language not yet native-reviewed (not offered until it is) [Claude proposal].
- **Data & rules:** **five languages, each screen native-reviewed and re-counted** (some languages need more characters to stay under 160). Whether the choice is remembered between sessions without storing his number is not stated (OPEN).
- **Since 20 Oct:** Δ172.
- **Source:** USSD Layer Spec v1.
