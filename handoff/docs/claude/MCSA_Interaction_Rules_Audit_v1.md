# MCSA — Interaction Rules Audit v1: who can say what, where, to whom (17 Oct 2026)

Status: AUDIT + QUESTIONS. Nothing here is built. The §4 answers are filled in as the operator decides.

## 0. Limits, stated first
- **Code findings come from the cloud copy of the repo at commit 01677ab (2 Oct).** The laptop's `build/st5` is newer. The Projects folder wasn't connected to this session, so the two couldn't be compared. Every code finding must be re-checked on the laptop before it's fixed.
- **Code findings were traced by reading the code (high confidence).** UX findings are judgment, untested with real men.
- **The "Proposed" column holds my recommendations.** None are decisions until the operator answers in §4.

## 1. The rules as they stand

| Surface | Words | Stickers | Reactions | Who can start | Heavy-words check → human queue | Source |
|---|---|---|---|---|---|---|
| Post in a room / feed | Yes | Hint only (mock-up) | Respect, Solidarity (server); emoji + sticker (mock-up only) | Any member | Yes, with crisis-features consent | `posts.ts`, A4/A5 |
| Reply to a post | **Server accepts on any post**; screen shows replies only on opened rallies | — | — | Any member (API) | Yes | `posts.ts` L83–108, `rally.ts` L82 |
| Rally | Moderator opens or keeps it to stickers; a peer's words show "In review"; staff words show at once | Default | Solidarity | **Anyone who can see the post can ask** (not only the author) | Yes (as a post) | `rally.ts` L9–13 |
| Better Man Journey (sensitive room) | Yes | 5 gentle categories, **screen only** | Same | Members | Yes (+ legal-open flag) | `gbv.v0.json`, `wire.js` L369 |
| DM man ↔ man | Yes, 2,000 characters | **None** | None | After the unlock (2 posts, 1 room) **and** both have *posted in the same room* at some point | **No.** Only an on-phone nudge to the writer | `dm.ts` |
| DM man → expert | Yes | None | None | Any attested man, no unlock, no limit per expert | No | `dm.ts` L66 |
| DM staff → man | Only answering a thread he opened | — | — | Never initiates | No | `dm.ts` L67–71 |
| Daily check-in | Optional one-word note (proposal) | No (faces) | — | Him | No (nothing auto-sent) | A9 |
| Crews (spec) | Undefined | Undefined | Undefined | — | "like any post" | Brotherhood §2 |
| Shoutouts, welcome card, wins, pass it down, Net message (specs) | One line / optional line | — | "Aweh, welcome", Respect/Solidarity | Various | Wins: yes | Specs of 17 Oct |

## 2. Holes found (evidence → why it matters → proposed fix)

### A. The server doesn't enforce what the screen promises
- **A1 · Written replies on any post.** `createPost` accepts a `parentId` without checking that a rally is open, that the parent is visible to him, or that it's in the same room. Anyone calling the API can put words under a sensitive-room disclosure that the screen says is stickers-only. **Fix:** a server check (replies only on opened rallies, or per the §4 Q1 answer), plus the same room and visibility checks.
- **A2 · An alert for a reply he can't see.** The author is told "X replied" (`posts.ts` L102–108), but the reply is hidden unless a rally is open. **Fix:** notify only for replies he can actually see.
- **A3 · Sticker limits exist only on screen.** The sensitive room's gentle-sticker rule is applied in `wire.js` only. Sticker sends aren't saved on the server at all yet. **Fix:** when stickers become real, the server checks the category per room or crew.
- **A4 · Block covers DMs only.** `dm_blocks` is used only in `dm.ts`. A blocked man's posts still show to the man who blocked him, and he can still react to, ask for a rally on, or reply to that man's posts. Search copy promises "men who blocked you never appear", but no code implements it. **Fix:** block works everywhere (§4 Q9).

### B. Consistency and clarity
- **B1 · Five places, five rules, no explanation on screen.** **Fix:** one line in each message box saying what works there.
- **B2 · Too many ways to say "nice one":** Respect, Solidarity, emoji, stickers, "Aweh, welcome", shoutouts and milestone shares. **Fix:** a single appreciation model (§4 Q3).
- **B3 · Counts.** The mock-up shows "Respect (count)" and the author's notification carries the exact count (`notifications.ts` L34–44), against the locked "no counts" rule. **Fix:** §4 Q4.
- **B4 · "Fireside" means two things.** Rooms were renamed "Firesides" (decision record, Oct), but the Brotherhood spec uses "crew fireside" for a crew's weekly meeting. The screen inventory still says "Rooms". **Fix:** a glossary (§4 Q17).
- **B5 · Replying on the feed isn't possible, and nothing says so.** Rooms read as a conversation, oldest first (`feed.ts` L80), but a feed post has no reply box outside a rally. A man used to Facebook or WhatsApp will look for one and find nothing. **Fix:** §4 Q1.

### C. Care between peers (not the crisis path; the crisis path stays human and unchanged)
- **C1 · A peer who hears something heavy has no tool except "Report".** A report goes to the enforcement queue, which treats the brother as the problem. **Fix:** an "I'm worried about him" button that goes to the human team (§4 Q5).
- **C2 · DMs never reach the human queue.** `dm.ts`: "bodies never reach … the crisis layer". A man who writes something heavy to a brother in a DM is seen only by that brother. **Fix:** decide with the operator, then sign off with a clinician (§4 Q6).
- **C3 · A rally can be requested on someone else's post.** `rally.ts` L10: "anyone may ASK … (the poster included)". A man can draw a moderator's and the crowd's attention to another man's post without that man's consent. **Fix:** §4 Q2.
- **C4 · No fallback when no moderator is on shift.** Rally words wait in review indefinitely, and the poster isn't told why it's quiet. **Fix:** §4 Q10.

### D. Privacy
- **D1 · DM headers can expose the sensitive room.** "Met in Better Man Journey" appears in the thread header (`dm.ts` L75–78). On a shared phone, that reveals the room. **Fix:** §4 Q7.
- **D2 · "Talked with in a room" isn't what the code checks.** The code checks "both posted in the same room, ever". In a big room, any two men qualify. **Fix:** §4 Q8.
- **D3 · The mood ring.** The inbox shows each contact's mood ring ("how he's doing today"). His check-in is health-adjacent and gets shown to everyone he's messaged. Visibility is OPEN. **Fix:** §4 Q12.
- **D4 · Small crews are easier to recognise in** (handle + province + language + striving chips), and a web app can't block screenshots (medium confidence, untested). **Fix:** honest charter copy, and crew profiles show only what he chose.

### E. Control and boundaries
- **E1 · He can't delete or edit his own posts or messages.** No code sets `deleted_at`. This breaks Hospitality H5 (undoable or confirmed) and H14. **Fix:** §4 Q11.
- **E2 · Read receipts.** The server records `read_at`. Whether the sender sees it isn't designed, and "seen" can pressure a man. **Fix:** §4 Q13.

### F. Roles
- **F1 · Men → experts: open, unlimited DMs.** An expert can receive any number of chats outside bookings. That means workload, records obligations for registered professionals, and a free-therapy-by-chat risk. **Fix:** §4 Q14.
- **F2 · Grootman ↔ mentee have no channel.** A grootman isn't staff in `dm.ts`, so a matched pair can't message until both have unlocked DMs and posted in the same room. The decision record says they stay in touch through in-app messages, voice calls and group sessions. **Fix:** §4 Q15 (the grootman rules themselves are a §12.6 design stop).
- **F3 · Moderators can't explain a decision in a DM.** Staff never initiate DMs. The decided fix (reason presets + an automatic notice to the member) covers it. No question needed.
- **F4 · Stale `minors` flag on rooms.** Every non-sensitive room is set `minors: true` (`posts.ts` L33), while the app is 18+ with under-18s restricted to youth help (decided). **Fix:** remove or rename the flag. No question needed.

### G. Crews
- **G1 · No communication rules yet** (Brotherhood §2). **Fix:** §4 Q16.
- **G2 · The spec contradicts itself.** §4 crew view: "how many days each man *showed up*". §5: "Nobody's numbers are shown next to anyone else's." **Fix:** each man sees only his own count; the crew board shows "done" ticks only, never "not yet".
- **G3 · Audio firesides skip the heavy-words check and need new infrastructure.** The check reads text only. Live audio needs a call provider (§12.3 stop). **Fix:** §4 Q18.
- **G4 · Shrinking crews.** There's a rule for when a crew fills, none for when it empties. **Fix:** offer a merge below a size to be set (proposed: 4; not decided).
- **G5 · Can crew mates DM each other?** **Fix:** §4 Q8 covers it.

### H. Missing formats
- **H1 · Voice notes.** WhatsApp-native and low-literacy men may expect them. They cost data, can't be checked for heavy words, and need storage. **Fix:** §4 Q19.
- **H2 · Stickers in DMs** (decision record says yes; the design has none). **Fix:** §4 Q20.

## 3. Checking this audit (separate pass)
- **A1:** re-traced `createPost`. Checks: empty body, room exists. No parent checks. Confirmed (2 Oct copy).
- **A4:** `grep dm_blocks src` → `dm.ts` only. Confirmed.
- **E1:** `grep "deleted_at = now()"` → no hits in `src/lib/server` or `src/routes`. Confirmed.
- **D1:** `mayOpen` returns the room name as `metIn`, from any shared room, including the sensitive one. Confirmed.
- **C3:** re-read `requestRally`. Its only gates are that the post is visible to the requester and the daily cap. It doesn't check that he's the author, or whether he's blocked. Confirmed.
- **D4 screenshot claim:** not tested. *[inspection-only]*

## 4. Questions and operator answers
(filled in below as answered)

### Batch 1 (17 Oct)
- **Q1 · Replies on ordinary posts: open, with exceptions.** Men can reply in words to ordinary posts. In the sensitive room, and on posts where heavy words were found, it stays stickers + rally only. Heavy words in any reply still go to the human queue. → The server enforces this (fixes A1, A2, B5).
- **Q2 · Who can ask for a rally: "1+2+3".** Operator: "it's designed to uplift the people who need it even if we don't know and bring to our attention." Recorded reading:
  - the author can ask;
  - any brother can ask, which brings the post to a moderator's attention even if the author hasn't asked;
  - the author is told privately and has a say.

  Whether a moderator may open a *public* rally without the author's yes is clarified in batch 2 (Q2b).
- **Q3 · Appreciation: trim.** Respect + Solidarity + stickers + shoutouts for bigger moments. Free emoji dropped. "Aweh, welcome" is the welcome card's version of Respect.
- **Q4 · Counts: public counts, and the author can make his private.** Operator answer "2 + 3 (author has the option to privatize)". **This changes the "no counts" rule.** The rule was listed as locked in the Screen Inventory, so this answer is recorded as the operator's written decision.
  - Scope as recorded: reaction counts on posts only.
  - Unchanged: nothing is ever *sorted* by counts (feed newest-first, wins wall never by popularity), and there are still no leaderboards and no man-vs-man numbers in crews.
  - The scope and the sensitive room are clarified in batch 2 (Q4b).

### Batch 2 (17 Oct)
- **Q2b · The author's yes comes first.** A moderator sees a brother's request at once and can quietly check on the man. The public rally only opens if the author says yes to a private "Brothers want to back you — open a rally?".
- **Q4b · Counts: the same rule everywhere.** Public by default on every post, the sensitive room and rallies included. The author can make his private.
- **Q5 · "I'm worried about him".** A separate button, not a report. It goes to the human team as care. The man isn't punished. The brother sees the help numbers he can share and is told someone will look.
- **Q6 · DMs stay private + the worried button.** The writer gets the on-phone nudge, and the other man can press "I'm worried about him". Men are told plainly that nobody else reads DMs.

### Batch 3 (17 Oct)
- **Q7 · Hide the room name only.** The DM header says "Met in a room". The sensitive room still counts as a place two men met. Under Q8, that now means an actual exchange there, not just both having posted.
- **Q8 · DMs need an actual exchange.** One man replied to or reacted to the other, or they're in the same crew, or they're a matched grootman and mentee. Then either can open a DM.
- **Q9 · Block works everywhere.** The man who blocked never sees the other man's posts, replies or reactions. The blocked man can't react, reply, ask for a rally on, or DM the man who blocked him. Neither is told.
- **Q10 · No moderator on shift: "1,2+3", all three in this order.**
  1. Stickers and Solidarity work at once, and he sees an honest line with help visible.
  2. A trained grootman on duty can open words and review them. The answer is recorded as approval in principle. The grootman rules themselves are still a §12.6 design stop that needs writing.
  3. If neither a moderator nor a grootman acts within a set time, peer words show anyway. **Flag:** in that case no human has looked at the words. Safeguards are asked about in Q10b.

### Batch 4 (17 Oct)
- **Q10b · Safeguards when words open with no human review:**
  - never in the sensitive room;
  - the author can switch words off and hide replies on his own post;
  - every auto-opened word goes to the next moderator's queue;
  - the author and other brothers can report.

  "Only established men" was not chosen. **New direction:** "I actually want the moderators to act more like Reddit mods too." This changes the mock-up's "Reactive only" moderator stance; clarified in batch 5.
- **Q11 · Delete any time, edit for a short window, "plus keep a track record of edits".** Who sees the edit history, and how long deleted or edited text is kept, are clarified in batch 5. Retention periods are not invented here.
- **Q12 · Mood ring off unless he shares.** Hidden by default; he can show it to his Net, his crew or nobody.
- **Q13 · Read receipts on by default; he can switch them off.**

### Batch 5 (17 Oct)
- **M1 · Moderator powers (Reddit-style), per room:**
  - set room rules and pin posts;
  - remove or approve posts, and give one-room timeouts with a reason the man sees (bans go to staff);
  - room auto-rules, rule-based only, no AI: hold links, hold posts from brand-new accounts, block listed scam words.

  "Run the room's life" was not chosen. **Not chosen here:** whether timeouts apply to the help route. The locked rule stands: help is never gated, so a timeout never blocks help.
- **M2 · Moderators in two tiers.** Trained MCSA staff moderators handle safety work (distress, bans, reports). Volunteer room mods, chosen from trusted members, handle room rules, pins and first-line removals. **Open, linked:** the volunteer agreement and background checks (Weaknesses L12, lawyer after the competition); training content; what volunteers may never see (the distress queue stays staff-only).
- **Q11b · Edit history: moderators only.** Everyone sees "edited"; moderators see earlier versions when a report comes in.
- **Q13b · Read receipts are two-way.** A man who switches his off stops seeing other men's too.

### Batch 6 (17 Oct)
- **Q14 · Reaching experts: an "Ask an expert" question + bookings.** No open DMs to experts. A man can send one short question, answered within the expert's hours and kept as a record, or book a session. Experts still post in rooms and rallies. **Open:** the record-keeping rules for those answers (professional records; lawyer after the competition).
- **Q15 · Grootman and mentee can message as soon as both agree to the match.** Either can start. Block, report and "worried" all apply. Voice calls come later (a provider is a new-dependency stop).
- **Q16 · Crews: open and warm.**
  - words, the full sticker set, Respect and Solidarity, no review wait;
  - sensitive-theme crews get the gentle sticker set;
  - heavy words still go to the human queue;
  - crew mates can DM each other.
- **Q18 · Crew meet-ups: text only for the demo.** Audio comes after, with the guide present and an honest note that spoken words aren't checked.

### Batch 7 (17 Oct)
- **Q17 · Names:** rooms = **Firesides** (October decision kept); a crew's weekly meet-up = **crew huddle**. One word, one meaning.
- **Q19 · Voice notes: not for the demo.** Typing plus the phone's own dictation for now. Voice notes after the competition, with a data-size warning and an honest note that they aren't checked.
- **Q20 · Stickers in DMs:** the full set in member-to-member and grootman conversations. Experts never send or receive stickers.
- **G4 · Shrinking crews:** below 4 men, the crew is offered a merge with a similar crew; nobody moves without saying yes, and the crew can choose to stay small.

## 5. The agreed model in one table (after batches 1–7)
| Surface | Words | Stickers | Reactions + counts | Who can start | Reviewed before others see it? | Heavy words → human queue |
|---|---|---|---|---|---|---|
| Post (Fireside or feed) | Yes | Yes | Respect, Solidarity; public counts, author can make his private | Any member (room auto-rules may hold links or new accounts) | No (auto-rules may hold) | Yes |
| Reply to an ordinary post | Yes | Yes | Same | Any member not blocked | No | Yes |
| Reply to a sensitive-room post or a heavy-words post | No (stickers + rally only) | Gentle set (sensitive room) / yes | Same | — | — | — |
| Rally | After a moderator opens it: staff and grootman words show at once, peers' words "In review"; if no human acts within a set time, peer words auto-open (never in the sensitive room). Author can close words and hide replies | Yes, at once | Solidarity | Author asks, or a brother asks → moderator sees → **author's yes** opens it publicly | Yes, except auto-open | Yes |
| DM man ↔ man | Yes; read receipts on by default, two-way | Yes | — | After DMs unlock: an exchange (reply or reaction) lets **either man send a "Can we talk?" request**; nothing goes through until the other man accepts (N1). Same crew or a grootman match opens directly | No (private; men told plainly) | **No.** On-phone nudge + "I'm worried about him" |
| Grootman ↔ mentee | Yes | Yes | — | Either, from the match | No | No (same as DMs) |
| Man → expert | One "Ask an expert" question, or a booking | Never | — | The man | — | Handled by the expert under professional rules |
| Crew (5–8) | Yes; text-only huddles for the demo | Yes (gentle set in sensitive crews) | Same | Crew members | No | Yes |
| Welcome card / shoutouts / wins | One line | — | "Aweh, welcome" = Respect | Per spec | Moderated like posts | Wins: yes |
| Everywhere | Delete any time; edit for a short window, marked "edited"; edit history visible to moderators only | | | Block works everywhere; "I'm worried about him" works everywhere | | |

## 6. New holes the decisions create (second check)
- **N1 · "Reacted to" lets anyone unlock DMs.** If one reaction counts as an exchange, a stranger can react to a man's post and then DM him. **Proposed:** the exchange must go both ways (each man replied to or reacted to the other), or the other man replied first.
- **N2 · Block inside a crew.** Blocking a crew mate would hide half the huddle from him. **Proposed:** blocking a crew mate also offers "leave the crew" or "ask the guide to move me". Nobody is told why.
- **N3 · The "worried" button can be misused**, e.g. to harass a man with repeated flags. **Proposed:**
  - a rate limit;
  - it goes to staff only, never to volunteer mods;
  - the man is never told who pressed it.
- **N4 · Volunteer mods and sensitive data.** **Proposed:** edit history, worried flags and the distress queue are staff-only; volunteers see reports for their own room only.
- **N5 · Grootman words in rallies need a grootman role in the code.** Today the code knows only member, expert, moderator and admin. This is tied to the §12.6 grootman rules.
- **N6 · Public counts in the sensitive room.** This makes "popular" disclosures visible. The operator decided it knowingly; the author can make his private. **Proposed:** say so on the composer in that room.
- **N7 · Values still OPEN (not invented here):**
  - the auto-open wait time;
  - the edit window;
  - how long deleted and edited text is kept (retention, lawyer after the competition);
  - the "Ask an expert" cap;
  - the "worried" rate limit;
  - room auto-rule thresholds.

## 7. Follow-ups to other docs
- **Brotherhood spec:** "crew fireside" → "crew huddle"; fix the G2 contradiction (each man sees only his own count, done ticks only); crew communication per Q16.
- **Screen Inventory:**
  - A4 counts + privacy toggle;
  - A6 stickers in DMs;
  - A12 rally consent and no-moderator states;
  - A19/A20 read receipts and mood ring;
  - A22 "Ask an expert";
  - D2 moderator powers;
  - new screens: Worried sheet, Room rules, Timeout notice, Edit history (moderator).
- **Decision record:** stickers in the check-in → faces kept (sticker scope = posts, replies, rallies, crews and DMs).
- **Code fixes, to be re-checked on the laptop's `build/st5` first:**
  - A1/A2 reply rules on the server;
  - A3 sticker categories on the server;
  - A4 block everywhere;
  - D1 "Met in a room";
  - D2 real-exchange DM rule;
  - E1 delete/edit;
  - C3 rally consent;
  - F4 the stale minors flag.

### Batch 8 (17 Oct): the new holes
- **N1 · A reaction gives each man the option to ask permission to talk, not an open DM.** After any exchange (a reply or a reaction), either man can send a "Can we talk?" request, and the DM opens only when the other man accepts. This fits the Permission Layer idea ("permission before communication", 3 Oct). It replaces the one-way unlock in Q8. Crew mates and matched grootman pairs still open directly.
- **N2 · Blocking a crew mate: "1+2", with clear, warm communication at all times.** The block hides that man's messages in the crew and the crew carries on. He's also offered "leave the crew" or "ask the guide to move me". Nobody is told why. Every message here is in the warm voice, ⟦COPY-UNREVIEWED⟧.
- **N3/N4 · Staff only.** "Worried" flags and edit history are for trained staff moderators (edit history can be sent to a pro on request, with the reason logged; 19 Oct). The distress queue is for the **on-call rota only** (19 Oct). Volunteer mods see reports for their own room only. "Worried" is rate-limited, and the man is never told who pressed it.
- **N6 · Yes, one line on the sensitive-room composer:** "Respect shows as a number here. Tap to keep yours private." (draft, ⟦COPY-UNREVIEWED⟧).
