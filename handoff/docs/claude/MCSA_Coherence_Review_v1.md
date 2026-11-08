# MCSA — Coherence review: the concept, the story, and what isn't thought through yet (19 Oct 2026)

Status: REVIEW (judgement), with evidence where it can be checked. Operator decisions are in §5.

## 0. Limits, stated first
- **This is my judgement of the whole, built from this session and a search of the project docs.** I have not re-read all 69 docs line by line in this pass. A full line-by-line coherence audit is §4's proposal.
- **Nothing here has been tested with real men.** Every judgement about how men will feel is a hypothesis until the hallway test.
- **I don't know the current status of some items** (named clinician, track, stage dates). They're marked "status unknown", not assumed.

## 1. What I think of the concept
**The core is strong and distinctive (confidence: medium-high; judgement).**
1. **Men come through a side door.** They come for brotherhood and self-improvement (money, fatherhood, fitness, skills), not for "mental health". The project's own UX research cites this as the recurring pattern for reaching men.
2. **Help is human, and it works with no data.** The crisis path is human-gated, opens in 3 taps or fewer, and works offline. This is also the regulatory moat: it supports the "not a medical device" position, which an AI-triage competitor can't take.
3. **It's built for South African reality:** offline-first, prepaid-friendly, 5 languages, read-aloud, POPIA-native.
4. **It earns trust by proving it.** That means an audit chain, consent receipts, research that never exposes a man, and AI kept away from decisions about men in pain.

**What it could be, in one line:**
> **"Men's Conference SA: the brotherhood men choose, with a human safety net and a referral rail into care, on any phone, with or without data."**

The conferences give it a physical heartbeat; the app is the year-round home between them. Man Power ties the two together.

**The real danger is dilution, not a weak idea.** About 164 screens and around 15 subsystems have been designed. A judge sees what's demonstrated, and a scattered demo reads as "no focus".

## 2. One story for judges (60 seconds, four beats)
1. **The problem:** SA men die by suicide at far higher rates than women, and most never seek help. *(Use only verified statistics with sources. None are quoted here from memory.)*
2. **Show up:** brotherhood and growth (crews, goals, conferences, Man Power). Men come for this.
3. **Back-up:** brothers have your back (rallies, "I'm worried about him", his Net, grootmen). Humans, not algorithms.
4. **Step up:** a human professional in 3 taps or fewer, even with no data. Bookings, reminders, referrals tracked.

**Proof, shown live:** the offline phone, the attack demo, the research console. **Where it goes:** one slide (the rail, research, partners).

Every feature must sit under one of the three verbs (Show up / Back-up / Step up) or under Proof. **A feature that fits none of them doesn't go in the demo.**

## 3. What isn't thought through yet (evidence → fix)
| # | Problem | Evidence | Fix |
|---|---|---|---|
| K1 | **The name drifts** | Project index: "Men's Conference SA". The Risk-Mitigation Plan v2 says "ManCaveSA" ("ManCaveSA's minimise-and-protect ethic") | Pick one; update every doc (§5 Q1) |
| K2 | **The AI story contradicts itself** | The Decision Record closing note: "The app is AI-free at launch". Since 4 Oct: generated avatars, moderator AI, the course engine, etc. | One stance everywhere (§5 Q3) |
| K3 | **Feature sprawl** | 40 mock-up + 11 native + 113 new screens. The "layered app" question from 17 Oct (three things on day one) **was never answered** | §5 Q2 |
| K4 | **Too many reward systems overlap** | Man Power, milestones, shoutouts, walk-out, avatar do-over votes, public reaction counts | One recognition system. Milestones *award* Man Power; shoutouts are the social layer; nothing else adds a new score |
| K5 | **Names collide** | Rooms → "Inner circles" → "Firesides"; crews meet in "huddles"; footer tabs decided 29 Sep (Majita · Better Man · Indaba · You · Help) vs the Screen Inventory's mock-up tab bar (Home, Rooms, Learn, Inbox, Profile) | One glossary; update the inventory and specs |
| K6 | **Cold start: empty rooms kill community apps** | Crews of 5–8 matched by theme + language + time + province need many men; rallies need moderators awake | A founding cohort from the conferences and the launch podcast; crews open only at a minimum size; wider matching at first (e.g. national) |
| K7 | **Who answers at 2 a.m.?** | Staffing maths still outstanding. Named-clinician status unknown | Staffing maths with sources; the honest "no counsellor free → numbers" (decided); a named clinical advisor |
| K8 | **Proof debts a judge will probe** | 7 crisis numbers never dialled by a human; 0 verified directory entries; no usability test; not deployed (no cash); the pre-sort word list is English-only and clinician-UNSIGNED | Dial the numbers (you); verify a small directory core; run the hallway test; zero-cash demo path; say "English + partial" honestly |
| K9 | **Over-big visions** | Bloomberg terminal, information railway, Android-like standard, white-label permission layer | One "where this goes" slide. Our own SWOT warns that judges punish overclaiming |
| K10 | **Which track the pitch is framed for** | The 4 Oct evaluation says Track 3; you're unsure, and we design for both | See §5: both tracks lead the pitch; the official primary is pending the operator's check of the entry |
| K11 | **Professional ratings** | Decided 17 Oct, but A22 copy says "No ratings and no reviews". HPCSA rule 76(d) flag (2006 text) | Staff-only until settled (current default) |
| K12 | **Known code loopholes** | Reply rules, rally consent and block are enforced on screen only (Interaction Audit A1–A4) | First build fixes (planned) |

## 4. How we find and fix everything else
1. **A coherence audit, one doc at a time:** every one of the 69 project docs checked against the agreed decisions, with contradictions listed and the older side updated. Small units; one doc per block.
2. **A code-vs-decisions check** on the laptop branch (needs your project folder connected).
3. **The role-by-role journey check** (automated walk-throughs of every role under the four network conditions).
4. **The hallway test** with real men.

## 5. Operator decisions
(filled in as answered)
- **K1 · Name: Men's Conference SA.** "ManCaveSA" in older docs gets updated during the coherence audit.
- **K3 · Show everything, with a demo walk-through.** Not layered. **New main menu (operator):** Majita · Better Man · Help · Settings · Profile (19 Oct, later: old names restored). This replaces the 29 Sep footer (Majita · Better Man · Indaba · You · Help).
  - **Flag 1 · shared phone (resolved: the tab is called "Help" again):** a tab labelled "Crisis numbers" is visible to anyone glancing at his phone. Option: keep the content but let him choose a neutral label (e.g. "Help") in Settings. Not decided.
  - **Flag 2 · where things moved.** Inbox (decided reachable from a Majita header icon and Profile), Indaba webinars (proposed under Better Man) and Bookings (proposed under Better Man → "My pros") lose their tabs. To confirm in the glossary.
  - **Flag 3:** Settings and Profile as two separate tabs is unusual. It's kept as decided; the walk-through tests whether men find them.
- **K2 · AI stance:** "AI never decides anything about a man in pain. It works in the background (avatars, sorting, forecasting), always with a human in charge, and stays off until it's legally cleared." Replaces "AI-free at launch" everywhere.
- **K10 · Track frame:** "treat both as the main character". The pitch leads equally with Secure Workflow & Referral and AI-Enabled Care & Triage, and the AI-enabled care beat uses the K2 stance (AI around care, humans in care).
