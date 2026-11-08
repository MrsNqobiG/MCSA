# MCSA — Brotherhood and Growth: app features spec v1 (17 Oct 2026)

Status: SPEC (design). Nothing in it is built.

## Operator direction (17 Oct)
- Strengthen brotherhood and self-improvement **in the app**.
- **Themes:** money & hustle, fatherhood & relationships, body & fitness, skills & purpose.
- **Mechanics:** crews of 5–8 men with the same goal; personal goals with tiny steps; side-by-side challenges; a wins wall with "pass it down".

## 0. Limits, stated first
- **The evidence is real but modest.**
  - **If-then plans** ("When ___, I will ___"): a meta-analysis of 94 studies found a medium-to-large effect on reaching goals (d = 0.65; Gollwitzer & Sheeran 2006, *Advances in Experimental Social Psychology*, pp. 69–119). I took the effect size from a secondary summary ([goalsandprogress.com](https://goalsandprogress.com/implementation-intentions-research/)), because the chapter page doesn't show it ([citation](https://stafforini.com/works/gollwitzer-2006-implementation-intentions-and/)).
  - **Men's Sheds and similar men's groups:** "some limited evidence" of mental-health and wellbeing benefit, and no conclusive evidence yet ([Milligan et al. 2016, *Ageing & Society* 36(5)](https://www.cambridge.org/core/journals/ageing-and-society/article/older-men-and-social-activity-a-scoping-review-of-mens-sheds-and-other-gendered-interventions/76C6C5DBD76D55AD2717BC4BB421AA4A)). That review covered **older** men. Applying it to MCSA's age range is my inference.
  - **Crews and challenges for SA men are untested.** The pilot measures them (§7).
- **Don't present this as therapy or treatment.** It is growth and peer support. The crisis path stays separate and always one tap away.
- **Money content is not financial advice.** Body content is not medical advice. Both need a reviewer before launch (UNSIGNED until then).
- **Design rules carried over.**
  - No ranking, leaderboards, follower counts or streak guilt.
  - Pseudonymous.
  - Nothing is shared without his say.
  - Hospitality Standard H1–H16.
  - No profiling: matching is rule-based, using only what he chose to tell us.

## 1. The model: "side by side, then face to face"
The Men's Sheds review found successful groups shared four ingredients: **accessibility, a range of activities, local support, and skilled coordination** (Milligan 2016). MCSA's version:
- **Accessible:** offline-first, prepaid-friendly, 5 languages, read-aloud.
- **A range of activities:** four themes; goals, challenges and wins.
- **Local:** province-level crews and link-ups.
- **Skilled coordination:** trained crew guides, grootmen and moderators.

Men bond **doing something together**. Talking comes easier once they're already shoulder to shoulder. The review flags this as promising but under-studied.

## 2. Crews (5–8 men, same goal)
**What a crew is:** a small, private group around one goal theme. It meets weekly in a short fireside and does challenges side by side.

| Feature | Detail |
|---|---|
| Join a crew | He picks a theme (money & hustle / fatherhood & relationships / body & fitness / skills & purpose), a language and a time that suits him. **Rule-based matching** puts him with others who chose the same (no behavioural profiling). Or he joins by invite code from a man he knows |
| Start a crew | Name, theme, language, weekly time, crew charter; it needs a trained crew guide or a moderator to "hold" it (same rule as rooms) |
| Size | 5–8 men; a new crew opens when one fills |
| Crew charter | Five plain rules, agreed on joining: what's said here stays here; no fixing, listen first; no selling; show up or say you can't; help is one tap away for anyone |
| Weekly crew huddle | Same time each week. Three opening questions: "How was your week?", "One win?", "What's your next small step?" Then the crew challenge check-in. Text only for the demo; audio after the competition with the guide present (Interaction Audit Q18); offline-friendly (text queues) |
| Crew guide | A trained member (rotating) or a grootman. Opens the fireside, keeps it to the charter, knows the safety route. Never a counsellor |
| Crew board | This week's challenge, each man's "done" ticks only (no "not yet" shown; 17 Oct G2 fix), wins, upcoming link-up |
| Leaving | Silent, any time, no explanation |
| Safety | Report a message; the crew guide and moderators see reports, not the crew; help is one tap away; distress in a crew goes to the human queue like any post. **Sensitive-theme crews** (e.g. drinking less) are marked sensitive and follow every copy (never on his profile unless he chooses) |
| Offline | Board and last messages kept encrypted on the phone; posts and ticks queue with "not sent yet" |
| His Net | Crew members are natural Net candidates, **only if both invite and accept** (Net rules unchanged) |

## 3. Personal goals with tiny steps
| Feature | Detail |
|---|---|
| Set a goal | Theme, then a goal in his own words, or one of the starter goals per theme (reviewed by an expert before launch) |
| The next tiny step | One small action, plus an **if-then plan**: "When **[time/place]**, I will **[step]**." (implementation intentions) |
| Tick it off | Done / not today / change the step. **No streaks.** Every done step adds to "days you showed up" (no loss on missed days) |
| Weekly look-back | Sunday: "What worked? Next step?" One screen, 30 seconds |
| Private by default | Goals stay on his phone (encrypted) unless he shares a step or win with his crew or the wins wall |
| Stuck? | "Ask the crew", "Ask a grootman", or "Find a lesson". Never a push to buy anything |
| Reminders | Only if he asks, at his time, neutral text on the lock screen (quiet-hours rules apply) |
| Life happens | Pause a goal with one tap. Nothing breaks; no "you failed" message |

**Starter goals per theme** (examples; final list reviewed before launch):
- **Money & hustle:** track one week's spending; build a R50/week buffer; update my CV; one side-hustle test this month; spot a scam (with a scam-awareness lesson).
- **Fatherhood & relationships:** 15 minutes of phone-free time with my child; one honest conversation; one repair after a fight; call my father or a father figure.
- **Body & fitness:** walk 20 minutes; bed by a set time; one alcohol-free day a week; drink water; a game of soccer with the crew.
- **Skills & purpose:** one lesson this week; learn a trade skill; volunteer once; teach someone something; write down my values.

## 4. Side-by-side challenges (2–4 weeks, opt-in)
| Feature | Detail |
|---|---|
| Challenge library | 2–4 week challenges per theme, e.g. "30-day budget" (money), "Dad dates" (fatherhood), "Walk & talk" (fitness), "Teach one thing" (purpose) |
| Join | Solo or with the crew; he can leave any time |
| Daily or weekly tiny action | One check-in per action: done / not today |
| Crew view | Who's in. **Each man sees only his own "days showed up"** (G2 fix); no ranking, no "winner" |
| Finish line | A plain, warm "you did it" marker and an optional win to post. No badges arms race |
| Safety rules | Fitness: "check with a health worker if you have a condition" + safe defaults. Money: no investment advice, scam warnings, no third-party offers. Alcohol: reduction framing, with help routes if he's struggling |
| Offline | Ticks queue; the challenge content downloads once |

## 5. Wins wall + "Pass it down"
| Feature | Detail |
|---|---|
| Post a win | Big or small ("Paid off the stokvel", "Took my son to soccer", "Walked every day"). Theme tag. Pseudonymous |
| Reactions | Respect / Solidarity only. **No counts shown for ranking**; the wall is newest first, never sorted by popularity |
| Pass it down | Grootmen and older members share one lesson ("What I wish I knew at 25…"). Members can ask "Pass it down: how did you…?" |
| Visibility | He chooses: crew only, or the whole wall |
| Moderation | Same as rooms (report, human review). Win posts still go through the misspelling-proof pre-sort into the human queue (in case a "win" hides distress) |
| No comparison | Nobody's numbers are shown next to anyone else's |

## 6. How this connects to everything else
- **Home:** "Your next tiny step" card + "Crew huddle tonight 19:00" + the wins strip (newest).
- **Learn:** lessons are tagged to the four themes; finishing a lesson can become a goal step.
- **Grootmen:** a grootman can guide a crew (§12.6 design stop for grootman rules).
- **Help:** one tap on every crew, goal and challenge screen. Crisis copy stays plain.
- **Events:** crews can turn into link-ups (braai, match, walk), at province level.
- **Data and privacy:**
  - Goals live on his phone (encrypted).
  - Crew membership is operational data; sensitive themes are marked.
  - Analytics are de-identified and only shown for groups of 10 or more men.
  - Nothing is used to profile him.
- **Non-LLM methods (from the register):**
  - rule-based crew matching (theme + language + time + province);
  - spaced repetition to bring a lesson back;
  - no recommender that learns from his behaviour.

## 7. How we'll know it works (pilot, never faked)
- Share of men who set a goal and complete at least one step in week 1.
- Crew huddle attendance over 4 weeks.
- Challenge completion: "showed up" days, not "won".
- "Did that help?" after a fireside, challenge or lesson.
- A return within 7 days after a crew huddle (value-based retention), reported against the 3.3% day-30 median for mental-health apps ([Baumel 2019](https://www.jmir.org/2019/9/E14567/)).
- A short wellbeing measure such as WHO-5 at start and 8 weeks, with consent and under research governance (free to use; [CORC](https://www.corc.uk.net/outcome-experience-measures/the-world-health-organisation-five-well-being-index-who-5)).

## 8. New screens (adds to the Screen Inventory as N86–N97)
- **N86** Crews home
- **N87** Join a crew (theme → language → time)
- **N88** Start a crew
- **N89** Crew page (board, members, charter)
- **N90** Crew huddle
- **N91** My goals
- **N92** Set a goal + if-then step
- **N93** Weekly look-back
- **N94** Challenge library
- **N95** Challenge in progress
- **N96** Wins wall
- **N97** Pass it down (ask / answer)

## 9. Operator decisions (17 Oct)
- **Joining a crew:** **both.** He is matched by theme, language and time by default, and can browse open crews or join by invite code.
- **Crew guide:** **the crew chooses** between:
  - a trained member, rotating with a grootman as backup;
  - always a grootman;
  - self-run.

  Every crew keeps help one tap away and the moderator report route, whatever it picks. Self-run crews still have a moderator who "holds" them (same rule as rooms).
- **Alcohol challenges:** **yes**, framed as cutting down ("one alcohol-free day a week"), never shaming. These crews are marked sensitive and help routes are visible. Wording is clinician-UNSIGNED.
- **Money & hustle scope:** budgeting, CV, side-hustle tests and scam awareness. No investment or credit advice, no third-party offers. Labelled "not financial advice".

## 10. Operator decisions (17 Oct, second batch): how crews talk
- **Crew chat: open text + all stickers.** Sensitive-theme crews get only the gentle sticker set (the same five categories as the Better Man Journey room: I hear you, I'm with you, Respect, Stay standing, Thinking of you). **No rallies inside a crew**: the crew is already his backup. Heavy words still go through the misspelling-proof pre-sort into the human queue, like any post.
- **Crew size: any size may run.** No forced merge or close when men leave. A crew of 2 keeps going as long as it wants. (The 5–8 target applies to matching new men in, not to keeping a crew alive.)
- **Reactions everywhere, crews included: faces, no numbers.** A few faces of who reacted ("Sipho, Lebo and others"), never a count.

### Design notes that follow (mine, not yet decided; flagged)
- **Small-group privacy, told plainly at join.** In 5–8 men, writing style and shared details can identify a man more easily than in a big room. A web app cannot block screenshots (confidence fairly high: browsers expose no such control; not tested on phones). The join screen says so; the charter asks, it cannot enforce.
- **Ticks board pressure.** "Done / not yet / skip" next to each man can feel like being watched. Proposed: he can hide his own row, or show "done" only.
- **Crew analytics.** A crew (5–8, or smaller) is below the 10-man disclosure rule, so no crew-level figure is ever reported outside the crew. Pooled figures only.
- **DM unlock.** Proposed: talking in a crew counts as "talked with in a room" for the message unlock (today only rooms count, `dm.ts talkedInARoom`).
- **Name clash (my error).** Rooms are named "Firesides" (operator, Oct). This spec called the weekly crew meeting a "crew fireside". **Proposed rename: "the huddle"**, pending the operator's word. Every "crew fireside" in §2, §6 and N90 reads as "huddle" once confirmed.
- **One line per circle in the app**, so men aren't lost among rooms, crews, Net, grootman and messages: Rooms (Firesides) = topics anyone can join · Crew = your small team · Net = your people if it gets heavy · Grootman = your mentor.

## 19 Oct updates (operator decisions; these override the sections above)
- **Name:** the weekly crew meeting is the **crew huddle** (rooms are Firesides).
- **Reactions:** counts are public by default and the author can make his private (Interaction Audit Q4b). This supersedes "faces, no numbers".
- **Crew communication:** open and warm. Words, the full sticker set and Respect/Solidarity, with no review wait. Sensitive-theme crews get the gentle sticker set. Heavy words still go to the human queue. **Crew mates can DM directly** (Q16).
- **Shrinking crews:** below 4 men, offer a merge with a similar crew; nobody moves without saying yes.
- **Goals:** SMART goals per lesson and co-signing are in `MCSA_Better_Me_Journal_SMART_v1.md`.
