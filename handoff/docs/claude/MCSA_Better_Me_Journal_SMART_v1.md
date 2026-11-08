# MCSA — Better Man tab: journal, goal progress tracker, and SMART goals per lesson (19 Oct 2026)

Status: SPEC (design). Nothing in it is built. Decisions are the operator's answers of 19 Oct.

## 0. Limits, stated first
- **No outcome claims.** We don't claim that journaling or SMART goals improve mental health. The pilot measures use and "did that help?" (research R3/R7). The existing goal design already uses if-then plans, with the evidence and limits noted in the Brotherhood spec.
- **Copy is ⟦COPY-UNREVIEWED⟧.** Lesson templates on sensitive topics (anger, alcohol) need a clinician's eye before launch.
- **AI personalisation is not in the demo.** It needs the legal gate first (§3.3).

## 1. Where it lives
Everything sits in the **Better Man** tab (main menu: Majita · Better Man · Help · Settings · Profile). The file keeps its old name.

## 2. The goal progress tracker (private dashboard)
- **One private screen:**
  - his goals and their next tiny step;
  - SMART goals from lessons, with progress towards the target;
  - lessons applied;
  - "days you showed up" (no loss);
  - Man Power earned.
- **Private by default.** Nothing leaves the screen unless he taps "Share", via the milestone share card or his crew.
- **Works offline.** Stored encrypted on the phone and synced when there's signal.
- It replaces nothing: it brings together goals, milestones and look-backs that are already designed.

## 3. SMART goal per lesson
### 3.1 Flow
1. **Lesson ends** (only lessons the pro marked "applicable") → "Put it to work this week?"
2. **We suggest a SMART goal** (§3.3): Specific, Measurable, Achievable, Relevant (linked to his striving picks if he wants), Time-bound.
3. **He accepts, edits, or writes his own** (his counter-proposal).
4. **He starts straight away.** Nothing is blocked.
5. **He picks a co-signer** (§3.2), who co-signs or suggests a tweak.
6. **He does it**, ticking steps on the tracker.
7. **Reflection after applying it:**
   - "What did you do?"
   - "What happened?"
   - "What did you learn?"
   - "Next step?"

   About a minute, skippable, private. He can share a win if he chooses.

### 3.2 Co-signing (operator: start now, co-sign after)
- **Who can co-sign:** his **grootman**; his **crew guide**; **a brother he picks** (from his crew or Net); **a moderator**; or **himself, for small lesson goals**.
- **What the co-signer sees:** only the goal and the progress he chooses to share. Never his journal, check-ins or reflections, unless he shares them.
- **What the co-signer can do:** co-sign, or suggest a tweak with one line. They can't edit his goal or block it.
- **Sensitive goals** (e.g. drinking less): he decides who sees them, and the default is the smallest circle.
- **If nobody co-signs in time** (window OPEN, not invented), he's offered another co-signer. The goal carries on regardless.
- **Man Power:** earned when a **co-signed** SMART goal is completed **with its reflection**. Self-approved goals earn none (anti-gaming; fits "earn only from verified actions").
- **Grootman rules remain a §12.6 design stop.** Co-signing is one duty to add to them.

### 3.3 Who writes the suggestion (operator: both)
- **Now: the pro's template + rules.** The pro who writes the lesson writes 2–3 SMART templates. AI may help draft them, and the pro signs them. The app fills in his own choices (dates, counts, which striving pick it serves) by fixed rules. **No AI reads his data.**
- **Later: AI personalisation**, after the legal gate and off by default.
  - It may use only his goal titles and striving picks, **never** his journal, check-ins, reflections or posts.
  - It never runs on sensitive lessons (anger, alcohol, debt crisis); those use templates only.
  - He always sees "suggested by AI" and decides.
  - The provider is likely offshore (s72); lawyer first.
  - This matches the AI line: AI never decides anything about a man in pain.

## 4. Journal
- **Private, encrypted on the phone, works offline.** It syncs only if he turns on backup, and then encrypted.
- **Optional prompts** (fixed list, rotating): "One win today?", "What's on your mind?", "Who had your back?". Free writing is always possible.
- **Quiet help on the phone (operator):** the same on-phone heavy-words check as posts. If it matches, a gentle "Heavy day? Help is here" card shows **on his phone only**. **Nothing is sent, flagged or read by anyone.** He's told this plainly the first time.
- **Nobody else ever reads it.** No AI, no research, no Man Power for entries (no reward for volume), not even under the research switch.
- **His control:** PIN or quick exit (decided), export to a file, delete one entry or all of them.
- **Phone modes:** works in all three.

## 5. New screens (adds to the Screen Inventory)
- **N114** Better Man dashboard (goal progress tracker)
- **N115** "Put it to work" SMART goal (suggest / edit / write my own)
- **N116** Choose a co-signer
- **N117** Co-sign request (co-signer's view: co-sign / suggest a tweak)
- **N118** Reflection after applying
- **N119** Journal (list, entry, prompts, export/delete)
- **N120** Lesson authoring: SMART templates (pro side; AI-assisted draft + pro signature)

## 6. Open values (not invented)
- Co-sign window; what counts as a "small" lesson goal; Man Power amounts.
- Journal backup default (proposed: off).
- Which lessons are "applicable" (the pro marks them).
