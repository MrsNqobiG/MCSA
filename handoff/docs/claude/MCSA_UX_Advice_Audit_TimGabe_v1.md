# MCSA — Audit of Tim Gabe's UX/UI advice, video by video (started 24 Oct 2026)

> **Superseded in part, 29 Oct (operator):** Man Power is never spent; it only counts toward Fireside challenges. Lines here about its rand value, codes, spending, the spend history and in-app spends (T14, T19, and the 24 Oct note on spending in the app) no longer apply. Current rules: `claude/MCSA_CANONICAL_DECISIONS.md`.

Status: AUDIT COMPLETE (10 videos; V9 and V10 added 26 Oct). Operator decisions on T1–T22 pending. Verdicts are my judgement against MCSA's decisions. "Let's talk" items are open for the operator; nothing is thrown away.

## 0. Limits, stated first
- I work only from transcripts the operator pastes. I can't watch the videos, and YouTube's full pages are refused by my fetch tool.
- Transcripts are YouTube's auto-captions, so some words are mis-heard (e.g. "ID story" means "IG story"). Quotes are kept as captioned, except obvious caption typos ("3 secondond test" is written "3 second test").
- When he says "studies show", "research shows" or "science proves", the video gives no source. I haven't checked those claims, and none go into MCSA material until they're sourced.
- He sells design strategy calls (he points to the call link three times in video 1). That's not a reason to dismiss his advice, but his examples are fintech, crypto and lending apps, not care products.

## Videos (8 unique; the operator pasted 12 links, some repeated)
| # | Video ID | Title | Status |
|---|---|---|---|
| V1 | v1f9iYZ2GhQ | "Give Me 13 Minutes & I'll Grow Your App" (Tim Gabe, 28 Jan 2026) | **Audited below** |
| V2 | yYs7iv81Ppk | "The New Way Apps Dominate in 2026" (Tim Gabe, 31 Mar 2026) | **Audited below** |
| V3 | 7dCZrtH15zc | "How a Chinese Unicorn App “Out-Addicts” Netflix" (Tim Gabe, 6 May 2026) | **Audited below** |
| V4 | LXX_qOA5D8E | "I Studied 500+ Gamified Apps (Here's What Actually Works)" (Tim Gabe, 11 May 2026) | **Audited below** |
| V5 | wmTkiF23GRQ | "Our World Class App Design Formula" (Tim Gabe, 2 Apr 2026) | **Audited below** |
| V6 | sYRhXB_ZcLI | "I Studied 10,000 Paywall Screens (THIS Makes People Pay)" (Tim Gabe, 18 May 2026) | **Audited below** |
| V7 | Aa89MC8jX2c | "How To Solve The App Onboarding Paradox" (Tim Gabe, 3 Jun 2026) | **Audited below** |
| V8 | nQKWYmrixCU | "The Twisted Psychology Behind Top 1% Apps" (Tim Gabe, 8 Jul 2026) | **Audited below** |
| V9 | eWGNjTLK84c | "How Raycast Reached a $100M+ Valuation (As a Small Startup)" (Tim Gabe, 13 May 2025) | **Audited below (26 Oct)** — operator: "This is the affect I'm trying to have MCSA have on all 4 of its user bases... ultimately" |
| V10 | ZXWUg1e1PAs | "Why Most SaaS Companies Will Die in 2026" (Tim Gabe, 7 Apr 2026) | **Audited below (26 Oct)** |

Verdicts: **Adopt** (as is) · **Adapt** (principle yes, details changed for MCSA) · **Let's talk** (I disagree in part, or it touches a locked rule).

## V1 · "Give Me 13 Minutes & I'll Grow Your App"
His four steps: (1) the 3-second test, (2) the friction sweet spot, (3) win mapping, (4) emotional design.

| # | Time | His advice (his words) | What it means for MCSA | Verdict |
|---|---|---|---|---|
| 1.1 | 0:10–0:16 | "your app itself can actually do the growth work for you if you design it correctly" | Fits a zero-cash launch: growth comes from the product and from invites, not ads | **Adopt** |
| 1.2 | 1:31–2:08 | "the 3 second test"; "people form impressions in 50 milliseconds"; "trust decisions in less than 3 seconds"; wrong first impression "could scare away 20 to 30%" | The principle applies to the landing (O0/A0), the website and the share card. His numbers are unsourced in the video, so we don't quote them | **Adopt** principle · numbers not used until sourced |
| 1.3 | 2:28–2:52 | Bad first screens are "cluttered", with "poor hierarchy, inconsistent spacing, imagery that looks kind of cheap and random copy" | A real risk for us: the converted mock-up uses inline sizes (e.g. `font-size:24px`, `14px`, `12px`, `16px` in `Phone.svelte`), and "one font/token set" is still an open operator item | **Adopt** as an audit checklist |
| 1.4 | 3:16–3:33 | The five fixes: "clean hierarchy, generous spacing, professional imagery that supports the headline, balanced typography, and outcome focused copy" | Hierarchy, spacing and type: yes. **Imagery:** it must stay light, because the landing already downloads about 24 avatar images, roughly 1 MB, on a first visit (build ledger). **Outcome copy:** yes, but never a clinical promise (F7 overclaims notice; not a medical device) | **Adapt** |
| 1.5 | 3:35–3:53 | App store screenshots designed as part of the app design | We're a PWA with no store listing yet. Our equivalents are the website hero, the install prompt, the share card and the judges' first slide. Same five rules | **Adapt** |
| 1.6 | 4:07–4:13 | "is my top of funnel a trust builder or a trust killer?" | For MCSA, trust also means privacy signals up front: pseudonymous, data never sold, 18+, not an emergency service (already on the website) | **Adopt** |
| 1.7 | 5:01–5:07 | "shorten your onboarding down to the bare bones" | The men's path O0–O9 is about 10 screens. The 18+ check and POPIA consent can't be cut; everything else is open to trimming. M1 "value before an account" already points this way | **Let's talk** (T1) |
| 1.8 | 5:19–5:50 | "UX design is not about removing all the friction. It's about finding the right level of friction" | Matches us. Deliberate friction: consent, delete/block confirmations (H5), the "Can we talk?" request. **Zero friction on Help** (3 taps or fewer, every mode) | **Adopt** |
| 1.9 | 5:53–6:11 | Welcome screen as an "IG story style carousel"; the core setup "within the first five screens" | A short story-style welcome could carry "Show up / Back-up / Step up". It must be skippable, read-aloud, offline, light on data, with no autoplay sound. Whether a first real action (check-in, a Fireside) lands within 5 screens is T1 | **Adapt** · part of T1 |
| 1.10 | 6:14–6:28 | "expanded tool tips to hide secondary but still important data" | Good for Man Power rules, phone-mode trade-offs and research tiers. On touch screens it's "tap to expand", not hover. **Never hidden:** Help, the numbers list, what he's consenting to | **Adapt** |
| 1.11 | 7:26–8:07 | "win mapping"; the "peak end rule": "people judge entire experiences by one, the most intense moment, and two, the ending moment" | Map MCSA's wins: first check-in, the walk-out, a co-signed goal, a finished course, a huddle, a conference check-in, a shoutout received. Peak-end also means designing **endings** well: the end of a session, of a care thread, of a goodbye (N104–N106) | **Adopt** |
| 1.12 | 8:16–9:01 | "users are most receptive to asks right after meaningful wins"; don't ask "when they're more likely to be frustrated or confused" | The timing logic is sound. But some of our "peaks" are relief after help, and help is never a game. Asking for a pro rating straight after a session also brushes HPCSA rule 76(d) on testimonials | **Let's talk** (T2) |
| 1.13 | 9:20–9:42 | Amplify peaks with emotion so users "return the favor or even selfishly brag about their accomplishment" | Sharing is decided and privacy-safe (H13: no handle by default, neutral preview, no tracking). A shared win must never reveal he's on a mental-health app | **Adapt** |
| 1.14 | 9:53–9:59 | "turn your app into a viral engine" | Invites, yes (M13: no sender data, no per-person counts). No invite targets, and Man Power isn't earned for invites (not on the earn list) | **Adapt** |
| 1.15 | 10:15–11:00 | Emotional design through "motion, feedback, and human touches"; "most apps … stop at functional" | Yes, within our limits: battery saver turns animation off, reduced motion is respected, low-end phones, quiet in sensitive rooms. H15 "delight that doesn't manipulate" already says this | **Adopt** within limits |
| 1.16 | 11:27–11:36 | Make the experience so reinforcing "that our app becomes irreplaceable" | For a care product, "irreplaceable" can slide into dependency. Our goal includes moving men on: to a pro, to a crew, to a real conference. No streaks (decided) | **Let's talk** (T3) |
| 1.17 | 11:38–12:08 | "voice connected audio waves" to make AI transcription "feel more alive and responsive" | A live waveform while he speaks fits voice input (allowed everywhere). Open flag: browser dictation may send audio offshore and may need signal (not checked) | **Adopt** · flag carried |

### Let's talk (V1)
- **T1 · Onboarding length.** He says bare bones, with value inside 5 screens. Which of O0–O9 stay, and does the first real action (a check-in or reading a Fireside) come before the account?
- **T2 · Asks after wins.** Where may we ask for a share, an invite or an app rating? My proposal: only after growth wins (goal, course, huddle, conference, walk-out). **Never** after help, a heavy check-in, a care thread or a session. No ratings of pros on a celebration screen.
- **T3 · "Irreplaceable".** Is the aim that he can't leave, or that he comes back because it helps? My view: the second, measured by men coming back after a check-in or help action (Experience doc), not by time in the app.

## V8 · "The Twisted Psychology Behind Top 1% Apps"
His three moves: (1) **the mirror**, where a long quiz makes a generic result feel earned (Starcross); (2) **the label**, where a generic type feels like "you" and becomes identity (16 Personalities); (3) **the flex**, where a true, flattering snapshot is shared and grows the app (Airbuds weekly recap).

**Limits for this video:** he names Forer (1948) and Aronson & Mills (1959). I recognise both as real classic studies, but I haven't checked them or how well they replicate this session. "Over a billion of these tests" is unsourced. He also contradicts V1: there he says cut onboarding "down to the bare bones" (V1 1.7); here a long quiz "is the actual amplifier".

| # | Time | His advice (his words) | What it means for MCSA | Verdict |
|---|---|---|---|---|
| 2.1 | 0:19–0:36 | "while most of it is kind of fake"; "the psychology that makes your product feel built for your users, even if it isn't" | Faking that we "know" a man is deception. In a mental-health app it breaks trust, H15 ("delight that doesn't manipulate"), and possibly consumer law (lawyer question) | **Let's talk** (T4) |
| 2.2 | 0:57–1:14 | Feeling seen doesn't need "hundreds of interviews or a recommendation engine or custom trained AI models" | Good news for a no-cash build: feeling seen can come from simple, honest touches (his avatar, his words, his own trend) | **Adopt** (honest version) |
| 2.3 | 1:22–1:31 | The Barnum effect: "a generic thing gets engineered to feel like it was made for you and only you" | Vague, flattering "readings" about a man's mind are a form of profiling. Our closest rule: questionnaire results are "never shown to him or acted on automatically" (R9). And AI never decides anything about a man in pain | **Let's talk** (T4) |
| 2.4 | 1:34–1:38 | "The more effort someone puts in to get something, the more they value it" | Point the effort at things he **owns and builds**: his described avatar (O6), his SMART goal, his safety plan, his Net. Not at handing over data | **Adapt** |
| 2.5 | 2:12–2:20 | Before showing anything, it asks for "your birthday, your exact birth time, the city you were born in, a bunch of personal information" | Clashes with POPIA's minimum-data rule, our pseudonymity, and men's privacy fears. A commenter on this video says quiz onboarding made him feel "betrayed and even worried about what would happen with my data" (one anecdote) | **Let's talk** (T5) |
| 2.6 | 2:22–2:28 | "it sits there generating, reading your chart, building your result" | A staged loader is a fake wait. On prepaid data and low-end phones, waiting costs men something real | **Let's talk** (T6) |
| 2.7 | 2:39–2:47 | "all of that sits behind a paywall. But by now, you've sunk so much time into this that you just pay" | MCSA is free and sponsor-funded, so there's no paywall. The pattern (invest first, then charge) must never touch help, sessions or anything decided free | **Let's talk** (T5) |
| 2.8 | 4:45–5:01 | "the more someone invests before the payoff, the more they believe that payoff was worth it"; "long quiz style onboarding flows … work" | The opposite of our "value before an account" (M1) and of his own V1 advice. Effort can come *after* value, in things he builds (2.4) | **Let's talk** (T5) |
| 2.9 | 5:12–5:37 | Getting people in "is usually the easier part. The hard part … is whether they stay"; the strongest retention is something you "carry around as a part of who you are" | Retention over acquisition: yes. What men carry from MCSA should be real (a crew, a goal met, a conference attended) | **Adopt** principle |
| 2.10 | 7:35–8:00 | "give people a label they'd be proud to claim": a type, "a status like being in the top percent", "a role like … expert"; "specific enough to feel earned, flattering enough that they want it", "somewhere they can show it off" | **Roles earned by doing**: grootman, crew guide, co-signer, a helpful "pass it down" answer, conference attendee, the walk-out "majita". **Not:** type labels about his mind, or "top %" ranks (Man Power is private with no leaderboard, decided). One recognition system only (Coherence K4) | **Adapt** |
| 2.11 | 7:06–7:30 | Once a label sticks, "leaving your product means that they're basically giving up a piece of who they are" | Identity lock-in is the "irreplaceable" question again (T3). Brotherhood as identity is fine; making it hard to leave is not. Delete and goodbye stay easy | **Let's talk** (T3) |
| 2.12 | 9:13–9:27 | The recap "isn't faking anything … your real listening data, but what matters is how that data gets packaged" | A weekly or monthly "your growth" card from real data: goals, lessons, huddles, events. **Never** moods, check-ins, help, sessions or rooms | **Adopt** (growth data only) |
| 2.13 | 9:32–9:48 | "to unlock the fuller version of your recap … you have to invite friends" | Holding a man's own summary hostage to invites pressures him to reveal he's on the app, and works against his right to his own data. Invites stay free and unrewarded (M13) | **Let's talk** (T7) |
| 2.14 | 10:34–10:47 | "find the thing your product knows about your user that they want to brag about", and make sharing "the same action that grows you" | The natural brag for us is **growth and the conferences**: "I finished this course", "I was at Men's Conference SA". A conference share card also sells the next conference (our revenue line). Privacy-safe cards per H13 | **Adapt** |
| 2.15 | 10:50–11:01 | "Spotify Wrapped does it once a year. Strava does it with a map … [Wordle] with a little grid of green and yellow squares" | **Year card:** "Your year at MCSA" (growth only), timed before the conference. **Grid:** a Wordle-style grid of days he showed up for growth, which carries no mood. **Correction from V4 (6.5):** no run count and no broken-chain look, or it becomes a streak by another name. **Map:** never a location map (privacy) | **Adapt** |

### Let's talk (V8)
- **T4 · No fake personalization.** My view: every "this is you" moment shows only real things he gave us or did. No Barnum readings, no invented insights, no type labels about his mind.
- **T5 · Long, data-hungry onboarding.** My view: value first, data last and minimal, as in M1 and his own V1 advice. The effort he invests goes into his avatar, goal and safety plan. Nothing is ever charged or gated after he has invested.
- **T6 · Staged loaders.** My view: real progress only. If something is instant, show it instantly.
- **T7 · Invite-gated content.** My view: never lock his own summary behind invites. An invite can unlock something *shared*, like starting a crew huddle, which needs members anyway.
- **T3 (extended) · Identity lock-in.** Same question as V1: belonging, yes; hard to leave, no.

## V7 · "How To Solve The App Onboarding Paradox"
His rule: keep onboarding as short as possible and show real value fast. Go long only when it buys something the user needs: a first experience that can't be personal without the data, or a filter for buyers. This settles the V1/V8 contradiction: short is his default, long is the exception.

**Limits for this video:** the figures are unsourced in the video and not checked: "77% of their users within three days", Granola's "$125 million … at a $1.5 billion valuation", Cal AI's "$35 million", a weight-loss app's "113 onboarding screens" (its name is mis-captioned as "N"). None are used.

**Viewer comments worth weighing (anecdotes, not evidence):**
- one viewer says long quizzes prime trust before a paywall, citing a weight-loss app's promise that "you will definitely lose weight". That's a warning for us, because health promises are exactly what F7 removed;
- one says: keep it short, then ask "when the person is ready to use the feature";
- one says: "Good onboarding questions personalise the app for the USER not for the company".

| # | Time | His advice (his words) | What it means for MCSA | Verdict |
|---|---|---|---|---|
| 3.1 | 0:00–0:16 | Apps lose users fast "because of one onboarding choice that's either buying you retention or killing it" | Onboarding is the lever. The 77% figure isn't used | **Adopt** the concern |
| 3.2 | 0:56–1:19 | "most apps out there onboard like government forms, signup screens, permission requests, walkthroughs"; "onboarding that does the work for the user, not work for you" | **Permissions just in time:** ask for notifications at his first booking or huddle, not at sign-up (fits M4 "few reminders, opt-in"). Every onboarding screen must do something *for him* | **Adopt** |
| 3.3 | 1:33–1:57 | Granola: "Their onboarding is two screens … The value lands in the very next thing you were already going to do" | The thing a man came to do is talk to brothers, check in, or get help. The first or second screen should let him do one of those (M1). Help is already on the landing | **Adapt** · part of T1 |
| 3.4 | 1:57–2:05 | Others "onboard with signup, then a feature tour, then maybe a goals wizard. Granola skipped all of that" | Move our tour and goal picks **out of onboarding**. Goal picks appear the first time he opens Better Man; the tour becomes small hints where each feature is first used | **Adapt** · part of T1 |
| 3.5 | 3:08–3:23 | Long onboarding can "earn a personalized first experience … You give up speed, but you get a first experience built specifically for you" | The one thing we truly personalise is **crew matching** (theme, language, time, province). Ask those questions when he chooses to join a crew (N86), not on day one. Language is the only upfront choice (the chips on the landing) | **Adapt** |
| 3.6 | 3:23–3:49 | Long onboarding "filter[s] for buyers. Users who bounce on a 20 step quiz were less likely to convert anyway. The ones who finish are showing you they have deep pain and willingness to pay" | The men in the deepest pain often have the least patience and energy. For us a filter that drops them works against the whole point, and we have no buyers to find | **Let's talk** (T8) |
| 3.7 | 4:02–4:28 | "By default, keep your onboarding as short as possible. Or better yet, surface tangible value as fast as possible"; the exception "when long onboarding buys you something users actually really need in order to stick" | The rule to write into our standard: short by default; extra questions only when they buy *him* something, asked at the moment they do | **Adopt** |

### Let's talk (V7)
- **T8 · Onboarding as a filter.** His second reason for long onboarding is to screen out people unlikely to pay. My view: MCSA never screens men out by effort. The only gates are the legal ones (18+, consent), and Help sits before every gate.

### Proposal from V1 + V7 together (for T1): the "ask when it helps him" map [P, operator to confirm]
Open point: whether the 18+ check must come before he reads anything, or only at account creation, is a decision for you and the lawyer. The map below follows M1 (value before an account).
| What we need | When we ask |
|---|---|
| Language | Landing (chips), already decided |
| Help | Landing, before anything else, already decided |
| 18+ and POPIA consent | When he first does something that needs an account (post, book, join a crew) |
| Handle and avatar | At account creation (the walk-out follows) |
| Notifications | At his first booking or huddle |
| Crew answers (theme, time, province) | When he chooses to join a crew |
| Goal picks | The first time he opens Better Man |
| Research consent (tiers A/B/C) | Settings, or a quiet card after his first week; never in onboarding |

## V6 · "I Studied 10,000 Paywall Screens (THIS Makes People Pay)"
His six patterns: (1) weekly is the new monthly, (2) you have one session, (3) structure over price, (4) honest paywalls, (5) higher prices, better conversion, (6) the experimentation gap.

**How much applies:** MCSA has no subscriptions or paywall. Help and sessions are free to men, and sessions are sponsor-funded. The surfaces where money changes hands are:
- conference tickets, with Man Power discount codes;
- merch;
- the optional paid extras (decided, not yet defined);
- the sponsor and B2B side.

The lessons are read against those surfaces only.

**Limits for this video:** none of his numbers are sourced in the video, and I haven't checked them: "10,000 paywall screens", "18.7 times", "636%", "$3 billion", weekly's share rising from 43% to 55.6%, "82% of all trial starts", Blinkist's "23%" and "55%", and the RevenueCat conversion medians. Several viewers question the method: "how did you count 10000?", "You inferred too much causality from on correlation", "The RevenueCat data is misleading". None of these figures are used.

| # | Time | His advice (his words) | What it means for MCSA | Verdict |
|---|---|---|---|---|
| 4.1 | 0:00–0:47 | "I researched 10,000 paywall screens"; "Top apps make 18.7 times more revenue" | Headline claims without a method | **Not used** (unsourced) |
| 4.2 | 1:23–3:07 | "weekly is the new monthly"; "They asked for a coffee. Seven bucks a week feels like nothing"; "why aren't you offering weekly first?" | We sell no subscriptions. A small weekly price that "feels like nothing" but costs more over a year is a poor fit for men under money pressure. The honest local cousin is **lay-by-style instalments for a conference ticket**: a fixed total, a fixed end date, no auto-renewal | **Let's talk** (T9) |
| 4.3 | 3:20–3:37 | "you have one session, that's it"; "the first session is the entire subscription game" | Our first session must deliver value (T1), but never a sale. Nothing is sold to a man on day one | **Adapt** |
| 4.4 | 4:26–4:45 | The trial screens "told the user exactly when they would be charged and explicitly promised to send a reminder"; headline "No payment due now" | For tickets, merch and paid extras: say exactly what he pays, when, and how to cancel or get a refund, before he commits. For free sessions: say plainly "Free to you. Paid by [sponsor] / the general pool" | **Adopt** |
| 4.5 | 5:19–5:31 | "your paywall is a trust screen as much as it is a pricing screen. Does it appear after the user has felt something? Does it tell them exactly when they will be charged?" | Yes, for ticket and merch screens. "After he has felt something" must mean a growth moment, never a help moment (same as T2) | **Adopt** (T2 limit) |
| 4.6 | 6:02–6:10 | "translating the paywall into a user's local language and currency" (he credits "local tests" with "62.3% LTV uplift", the highest LTV figure he lists) | Prices in **rand**, in all **five languages**, with VAT shown as the law requires (lawyer to confirm the display rule) | **Adopt** |
| 4.7 | 6:13–6:31 | "The number of plans you show drives more uplift than the price you charge" | Keep ticket options few and clear (e.g. one day, full conference). The Man Power code is applied visibly at checkout | **Adapt** |
| 4.8 | 6:46–7:00 | A weekly plan with a trial generates "$54.50" (captioned "$5450") vs "$7.40" without | Subscription maths that doesn't apply to us | **Not used** (unsourced; not applicable) |
| 4.9 | 7:20–7:26 | Yazio's paywall built on "plan options, trial framing, streak mechanics" | Streaks are already ruled out (Man Power: no streaks, no loss). Listed so nothing is dropped silently | **Already decided against** |
| 4.10 | 7:42–9:09 | "honest paywalls": "an explicit line telling users exactly when they would be charged and what for … front and center" | Our default everywhere money appears. Ambiguity costs trust | **Adopt** |
| 4.11 | 9:18–10:34 | "higher prices, better conversion"; "higher prices attract higher intent users"; "race to the bottom" is "where conversion goes to die" | Conference pricing is your business call. My concern: our men include men under financial strain, and a high price can shut out exactly the men we exist for. Sponsors, Man Power and instalments are the levers that keep it reachable | **Let's talk** (T10) |
| 4.12 | 10:39–11:21 | "they run more experiments"; "Top performers averaged almost 15 paywall experiments per year" | A/B tests on men in a mental-health app are research on people. My proposal: allowed on the website and the conference checkout, with aggregate results and no tracking. **Never** on Help, crisis, care, check-in or mood screens. Tests on wellbeing features go through the ethics process (research tiers) | **Let's talk** (T11) |
| 4.13 | 11:26–11:39 | "one home screen widget redesign … drove their day seven retention up by several percentage points" | Whether a PWA can offer a home-screen widget on our men's phones is **not checked**. The equivalents we do have are the installed icon and opt-in reminders | **Adapt** (feasibility to check) |

### Let's talk (V6)
- **T9 · Weekly pricing.** My view: no subscriptions for men. If a conference ticket needs to feel affordable, use instalments with a fixed total and end date.
- **T10 · Price level.** Your call. My view: price for reach, and let sponsors and Man Power close the gap, rather than pricing high to "signal intent".
- **T11 · Experiments.** My view: A/B testing only on marketing and checkout pages, aggregate only; never on care surfaces; anything on wellbeing features counts as research.

## V5 · "Our World Class App Design Formula"
His agency's six stages: onboarding (of the client), discovery, UX, UI, emotional integration, delivery. Each stage exists to "reduce risk".

**Limits for this video:** it is mostly a pitch for his agency. Viewers say so ("I feel like your newer Videos are just ads for your company"; "you're basically making claims about bad design without providing any evidence"). Client results ("raise tens of millions", "number two in the app store") are unsourced and not used. The process itself is standard and checkable against our own work.

**Measured in our code for 5.12** (laptop branch build/st5; counted with grep across the 18 tracked `.svelte`/`.css` files; reconstruction):
- **22** distinct `font-size` values;
- **21** distinct `border-radius` values;
- **5** distinct `font-family` declarations;
- **12** distinct hex colours. This counts hex codes only; `rgb()` and named colours are not counted.

Most of it sits in `src/lib/mockup/Phone.svelte` (408 `font-size` uses), which is **generated** from the mock-up (`docs/MCSA_App_-_Offline.html`, header: "do not edit"). So a design-system fix has to change the design source or the converter, not the generated file.

| # | Time | His advice (his words) | What it means for MCSA | Verdict |
|---|---|---|---|---|
| 5.1 | 0:41–1:02 | Design is "like building a house"; "reduce risk at each step … so that engineering moves fast after handoff and users feel something real" | Matches how we work: small checked steps, structure before finish | **Adopt** |
| 5.2 | 1:22–1:35 | Some teams "jump into pixels too soon", others "waste months on endless research", or "skip the research altogether" | We have the research and the specs. Our risk now is the opposite one: a large pile of docs and too little tested with real men. The hallway test is the missing middle | **Adopt** |
| 5.3 | 2:28–3:16 | A client portal as the "single source of truth" so details don't "spread across emails and chats" | We have this: the canonical decisions doc plus this project. No new tool (Notion) needed | **Adapt** (already in place) |
| 5.4 | 3:53–4:00 | A "discovery workshop to define outcomes, constraints, and success metrics" | Before the UI pass: a one-page design brief. Outcomes; constraints (the locked rules, prepaid data, low-end phones, five languages, offline); metrics (men coming back after a check-in or help action) | **Adapt** |
| 5.5 | 4:51–5:09 | "collect references to align taste"; "analyze competitors … by downloading and testing their actual apps"; "focused product research to derisk key decisions for key flows" | **References:** your taste. You pick 3–5 apps whose feel you want, and I explain what each does. **Competitors:** I can't install apps; you can, and our competition docs cover the rest. **Key-flow research:** the hallway test with real men | **Adapt** |
| 5.6 | 5:33–5:51 | Map "core user journeys" and "wire flows for the entire app with the biggest focus on key flows"; "a settings screen won't get as much deep attention as an onboarding flow" | We have the journeys (Screen & Journey Inventory v2). Our key flows, in order: **Help**; first visit; daily check-in; reading and posting in a Fireside; booking a pro; joining a crew | **Adopt** |
| 5.7 | 5:53–6:30 | "lowfidelity layouts to get buy in"; "wireframing is a super effective tool for focusing on solving problems before obsessing over visual details" | Most screens are past wireframes: we have the mock-up and a built app. Use low-fidelity sketches only for **changed** flows (the shorter onboarding, the help card after a heavy tap) | **Adapt** |
| 5.8 | 6:48–6:55 | "align on journeys, states, edge cases … very early" | Done in Inventory v2 (states per screen). Keep it as the checklist | **Adopt** |
| 5.9 | 6:55–7:03 | "pin potential emotional design moments on specific screens … design for feeling, not just function" | Make the win map a list of screens and the feeling each should give. It includes **quiet** moments: on Help and the care thread the feeling is calm and safe, never celebration | **Adopt** |
| 5.10 | 7:05–7:14 | "prototypes to simulate and validate the experience" | Our prototype is the mock-up and the real PWA. Validation is the hallway test | **Adapt** |
| 5.11 | 7:48–8:14 | "exploring concept direction for the entire product"; "mood boards, concept screens, lots of different directions" before high fidelity | White + brown is **locked**. Exploration can cover type, illustration, radius, density and motion inside that palette, and settles the open "one font/token set" item | **Let's talk** (T12) |
| 5.12 | 8:22–9:07 | "small inconsistencies … misaligned border radii or overusing shades of a color or not being intentional with visual emphasis"; inconsistency makes "a developer's life super miserable" | Confirmed in our code (counts above: 22 font sizes, 21 radii, 5 font families). Fix: a small token set (type scale, radii, colours, spacing) applied through the converter | **Adopt** |
| 5.13 | 9:12–9:45 | "an airtight QA protocol, checking every visual checkbox for every screen"; "from microcopy to precise opacities"; "systemize this component by component" | A per-screen UI checklist, plus an automatic check in CI that flags raw sizes or colours outside the tokens. It sits beside the a11y checks already in CI | **Adopt** |
| 5.14 | 10:13–10:28 | Animations "lightweight and … interactive"; "We use tools like [Rive]" (captioned "RI"), "the same tool Duolingo uses" | Rive would be a **new dependency** (a stop for your approval) and adds download weight. The no-dependency path is CSS and SVG animation. Either way: off in battery saver, respects reduced motion | **Let's talk** (T13) |
| 5.15 | 10:30–11:13 | "we're in the AI slop era"; competitors "stop at usability"; design emotion "to drive behavior and stickiness" | Emotion, yes. Our aim is that he feels respected and backed, not "stickiness" (T3) | **Adapt** |
| 5.16 | 11:16–12:16 | Examples: colour "meaning" on key actions; a "mesmerizing first impression"; "a tiered diamond system that makes users return for more"; logotype married to the core experience; "frontloaded emotional connection during the onboarding … with a very trust sensitive … audience" | **Colour meaning:** yes, inside white + brown. **First impression and logotype:** the landing and the walk-out. **Trust-sensitive audience:** that's our men, so the first emotional beat is "you're safe here". **Tiered diamond system:** see T14 | **Adapt** · T14 |
| 5.17 | 12:49–13:34 | Before handoff: "covering any last edge cases, any remaining states or missing accessibility details", "another round of QA", "the source file, included the specs" | Yes, except accessibility. That runs from the start (a11y sweeps already in CI), not as a final pass | **Adapt** |

### Let's talk (V5)
- **T12 · Visual exploration.** White + brown stays locked. My view: explore type, illustration, radius, density and motion inside it. The result becomes the one token set.
- **T13 · Animation tool.** Rive (new dependency, more weight) vs plain CSS/SVG (no dependency). My view: CSS/SVG first; Rive only if a specific moment can't be done without it, and only with your yes.
- **T14 · Tiers.** He cites a "tiered diamond system that makes users return for more". My view: no tiers. Man Power stays one flat, private balance (Coherence K4: one recognition system).

## V4 · "I Studied 500+ Gamified Apps (Here's What Actually Works)"
His seven patterns:
1. the PBL fallacy (points, badges, leaderboards);
2. Strava's local competitions;
3. the S-curve of feature richness;
4. the streak trap;
5. variable reward magnitude;
6. completion drive (Apple's rings);
7. competence versus badge theatre.

**Limits for this video:** he cites studies by venue only ("a 2022 Science Direct study", "a 2025 peer-reviewed study in Frontiers in Psychology", "the 2024 Springer Nature meta analysis", the Decision Lab, "a 2023 Belgium study") with no titles or links. I haven't checked any of them. Viewers point out the missing sources ("You know it would be really useful if you had your sources in the description") and that "science direct is a database". Several say the script reads as AI-written. Figures not used: "49.5% behavior change in 160,000 people", Strava's "180 million", "48% less likely to experience poor sleep", "100% of participants". The person he quotes is captioned "Yukai Shao"; I believe that's the gamification author Yu-kai Chou, but that's my recognition, not checked.

**Our own position going in:** these are already decided, and this video's claims (unchecked) point the same way:
- Man Power is private, with no leaderboard;
- there are no streaks;
- nothing is earned for time in the app.

| # | Time | His advice (his words) | What it means for MCSA | Verdict |
|---|---|---|---|---|
| 6.1 | 1:17–2:31 | "points, badges, and leaderboards" are "the three most documented failures"; "PBL is the scoreboard of a game, not the game itself" | Man Power is our "points", so it must stay tied to real growth actions (as decided) and never become the point. Milestones stay few and earned. No leaderboards (decided) | **Adopt** (aligned) |
| 6.2 | 2:41–2:54 | Strava: "one hour of realworld activity for every 2 minutes spent in the app. That's not a retention metric. That's more like an influence metric" | The best anchor yet for T3. Measure **real-world action per minute in the app**: huddles attended, sessions held, goals met, conferences attended. Never time in the app | **Adopt** |
| 6.3 | 2:56–4:12 | "thousands of hyper local micro competitions"; "winnability is the strongest predictor of competitive motivation"; kudos "increase future run frequency"; "compete more locally" | **Kudos:** yes. Our solidarity reactions and shoutouts already do this. **Competition between men:** in a mental-health app, the man who loses may be the man who is struggling. My proposal: personal bests and **crew goals done together**, not men ranked against each other | **Let's talk** (T15) |
| 6.4 | 4:43–5:53 | "feature richness follows an S-shaped curve … After that point, more features actually reverse engagement"; "stacking streaks plus points plus badges plus challenges plus leaderboards … you're past the peak" | A real risk for us, and Coherence K4 already flagged it. We have decided or designed: Man Power, milestones, shoutouts, the walk-out, avatar do-over votes, public reaction counts, awards voting and challenges (N94/N95). My own V8 proposals (year card, growth grid) would add more | **Let's talk** (T16) |
| 6.5 | 6:02–7:32 | "streaks gradually shift from motivational to obligational"; "I can't miss today"; Duolingo lets users "choose their goal level" and "buy a streak freeze" | No streaks is already decided. The lesson also catches **my V8 grid idea**: no run counts, no broken chain (corrected above) | **Already decided** · V8 2.15 corrected |
| 6.6 | 7:38–8:51 | "variable reward magnitude"; "not knowing how big it is"; "one dopamine event becomes five" | This is slot-machine design. My view: never in MCSA. Man Power amounts stay fixed and known. A reveal animation for a known reward is fine | **Let's talk** (T17) |
| 6.7 | 9:21–10:39 | "completion drive"; "A 90% filled circle creates an open loop and the brain wants to close it"; "The mechanic produces realworld positive outcomes, not engagement theater" | A progress ring on **his own SMART goal steps** fits: his goal, a real-world outcome. Guard rails: never for check-ins (never rewarded); he sets and resets it; no daily nagging. Otherwise an open loop becomes the same obligation as a streak | **Adapt** |
| 6.8 | 10:41–12:00 | Gamification has "minimal impact on competence"; "Build mechanics that signal you got better at the actual thing, not mechanics that signal you open the app a lot" | Milestones tie to competence: a course finished with its reflection, a goal met, helpful pass-it-down answers, grootman skills. Matches "celebrate his choices, not his screen time" (Welcome doc) | **Adopt** |
| 6.9 | 0:26–0:33, 10:06–10:12 | "49.5% behavior change in 160,000 people"; "48% less likely to experience poor sleep quality" | Unsourced; and health outcome claims are exactly what F7 removed from our copy | **Not used** |

### Let's talk (V4)
- **T15 · Competition.** My view: no ranking of men against each other. Personal bests ("your best week of goal steps") and crew goals met together.
- **T16 · Too many reward layers.** He says stacking mechanics reverses engagement. My proposal: keep **three**:
  1. Man Power (private, for real growth);
  2. shoutouts and solidarity (social);
  3. milestones that mark real competence.

  Fold or drop the rest: avatar do-over votes, public reaction counts (already private on request), awards voting, challenges, and my year card and grid ideas. Your call, item by item.
- **T17 · Random rewards.** My view: no random or mystery rewards anywhere. Every reward is known in advance.

## V3 · "How a Chinese Unicorn App 'Out-Addicts' Netflix"
His three patterns from ReelShort (captioned "Real Short"): (1) **graduated gates** (free, then deliberately annoying ads, then coin paywalls at cliffhangers); (2) **the anti-calculator** (pricing designed so you can't add up what you spend; he calls it "arguably a dark pattern"); (3) **the zero-decision player** (open and it plays; swipe for the next one).

**Limits for this video:** the claims about ReelShort are unsourced and not used: it "holds users longer per day than the world's biggest streaming services", shoots "entire series in 4 days", and a show costs "around $40". Viewers push back on the ethics ("cute how you're talking about ethics … and then you sugarcoat and tolerate these highly manipulative practices"). One viewer says he got hooked on one show, never paid, then deleted the app.

| # | Time | His advice (his words) | What it means for MCSA | Verdict |
|---|---|---|---|---|
| 7.1 | 0:00–0:25 | ReelShort holds users "longer per day than the world's biggest streaming services" | Unsourced | **Not used** |
| 7.2 | 1:05–1:11 | "these patterns transfer to any product where users get emotionally invested" | Our men are emotionally invested in the most vulnerable way possible. That's exactly why the manipulative parts must never transfer to MCSA | **Let's talk** (T18) |
| 7.3 | 2:01–2:18 | "No account creation, no sign up, no email. You just open the app and you're watching within seconds. The product proves its worth before it asks you for anything" | The clean part, and the same as our M1 "value before an account". It backs the T1 proposal | **Adopt** |
| 7.4 | 2:21–2:52 | Ads that are "deliberately annoying"; "The app is training you to want the paid experience by making the free experience just uncomfortable enough" | Never. Nothing free in MCSA is made worse on purpose. Whether MCSA carries ads at all isn't in the decisions I've read, so that's a question for you | **Let's talk** (T18) |
| 7.5 | 2:55–3:12 | Paywalls "at the cliffhanger moments"; "Emotional peak pricing"; "paying kind of feels like relief" | Never sell at an emotional peak. For us the peaks can be distress, and "paying feels like relief" is the exact harm we exist to prevent. Same line as T2, made stronger | **Let's talk** (T18) |
| 7.6 | 3:42–3:53 | "Design graduated friction. Attention, then effort, and then money. Each step normalizes the next one" | An honest ladder of steps he chooses: read → react → post → join a crew → attend a huddle → buy a conference ticket. Money appears only at the conference. Help is never on the ladder | **Adapt** |
| 7.7 | 4:20–6:39 | "the anti-calculator": "variable pricing … you cannot run a mental total"; bundles with "awkward ratios"; "no running total"; "Prices actually increase the deeper you get"; sunk cost | Man Power is a currency, so this is the trap to avoid. The dark version is ruled out (my view; your confirmation) | **Let's talk** (T19) |
| 7.8 | 6:47–7:48 | "The ethical version of course is to be transparent about running totals. Let users see what they have spent"; "currency abstraction … makes usage-based pricing feel lighter" | **Man Power, done honestly:** fixed earn amounts (OPEN values); the **rand value shown** wherever a code is made; his full earn and spend history in the wallet. This also fits CPA s35's requirement to state how the programme works | **Adopt** |
| 7.9 | 8:27–10:12 | "the zero decision player": "You open the app, content plays, that's it"; "Momentum through elimination of choice" | **For Help:** exactly right. Open, and help is there, with no choices in the way. **For Firesides and lessons:** endless swipe-to-next is the doomscroll pattern. We want natural stopping points ("you're all caught up") and good endings (peak-end) | **Adapt** · T20 |
| 7.10 | 10:15–10:38 | "Map every decision point in your core user flow"; "every are you sure prompt that doesn't protect the user from a real mistake, those are just exit ramps" | A tap count for each key flow. Confirmations stay only where they protect him (delete, block, leaving a Net, location share; Hospitality H5). The Help "3 taps or fewer" rule is decided; I haven't confirmed that a test counts the taps (the build ledger's L87 test measures crisis-path speed, not tap count) | **Adopt** |

### Let's talk (V3)
- **T18 · Deliberate discomfort and emotional-peak selling.** My view: never degrade a free feature on purpose, and never sell when he's emotionally raw. Also a question for you: does MCSA carry ads anywhere? I haven't found a decision either way.
- **T19 · Hidden currency maths.** My view: Man Power always shows its rand value and a full history, and it never gets "more expensive" the more he uses it.
- **T20 · Endless feeds.** My view: Firesides and lessons have natural ends, with no autoplay to the next item. The zero-decision idea is kept for Help, where it saves men.

## V2 · "The New Way Apps Dominate in 2026"
His idea: **the intelligence trap**. Layer one is engagement. Layer two is an intelligence that learns the user and "that you literally cannot export". Examples: Midjourney (a taste profile), Oura (body data and an AI advisor), Ramp (company spending rules).

**Limits for this video:** the company figures are unsourced and not used: Midjourney's "$500 million", "150 employees" and "over 70%"; Oura's "$97 million contract" and retention "in the high 80s"; Ramp's "50,000 companies"; Brex acquired "for less than half its peak valuation". Viewers dispute parts of it: "Thinking models are 'trained' for each user is a big misconception"; the Oura claim "is not correct"; and one warns against new dark patterns "when you can't export any data". The study he cites is captioned "Noron, Moan, and Arieli"; I recognise it as the IKEA-effect study by Norton, Mochon and Ariely, but I haven't checked it or the "63%" figure.

**Our position going in (decided):**
- data never sold;
- delete any time, with a download of his data;
- the journal stays on the phone;
- research results are never shown to him or acted on automatically;
- AI stays off until legally cleared, and never decides anything about a man in pain.

| # | Time | His advice (his words) | What it means for MCSA | Verdict |
|---|---|---|---|---|
| 8.1 | 0:17–0:41 | Apps win because "they've turned your usage into an intelligence that you literally cannot export"; "no regulation, no competitor can give you that back" | For men's mental-health data, this is the opposite of our trust model | **Let's talk** (T21) |
| 8.2 | 1:02–1:18 | "the best products don't just solve problems. They learn you"; switching becomes "starting over with a stranger" | Our "knows you" is **human**: his crew, his grootman, the pro he has seen, his Net, his safety plan. Continuity of care is a good reason to stay, and it isn't a trap | **Adapt** |
| 8.3 | 1:25–1:46 | Engagement alone "is like a treadmill. It keeps users running, but it doesn't stop them from jumping off" | True. Our answer is real value (T3, and Strava's measure in V4 6.2), not lock-in | **Adopt** (the observation) |
| 8.4 | 2:03–2:17 | "stored value" from Nir Eyal's *Hooked* (2014): "Users deposit value into products and that investment makes them stick around" | Stored value **he owns**: goals, avatar, safety plan, his Net, Man Power, shoutouts received, the journal (on his phone). Exportable, so it's never a hostage | **Adapt** |
| 8.5 | 2:20–2:31 | "the intelligence trap … one that can't be transferred, exported, or rebuilt overnight" | Same as 8.1 | **Let's talk** (T21) |
| 8.6 | 4:44–4:52 | The "IKEA effect": "People assign 63% more value to things they helped create" | Same lesson as V8 2.4: effort goes into things he builds. The figure isn't used | **Adopt** (principle) |
| 8.7 | 4:55–5:12 | Ask of each core action: "does this make the product better for them specifically, or just better in general?" | A good test. Our "better for him" comes from what he **chooses**: language, read-aloud, phone mode, quiet hours, his crew, his pros. No inferred profile | **Adapt** |
| 8.8 | 5:14–5:28 | "design for cumulative personalization"; find the compounding action "and make it frictionless" | Only on choices he makes, and on the phone where possible. That's the pattern already decided for the dead-zone forecast and the journal's quiet help | **Adapt** |
| 8.9 | 5:30–5:48 | "Track how much better your product performs for a six-month user versus a 10day user" | Turned around, a strong research question: do men who stay get measurably better outcomes (goals met, help reached faster, coming back after help)? Group totals only, under the research programme | **Adapt** |
| 8.10 | 6:25–7:22 | Oura: "you get the numbers, you don't get the intelligence"; "The regulation freed the container, but it couldn't free the intelligence" | Any future model trained on a man's data is special personal information under POPIA (lawyer). AI is off until cleared anyway | **Let's talk** (T21) |
| 8.11 | 8:12–8:22 | "make the intelligence visible"; "When users can see their investment growing, retention feels like partnership, not like being trapped" | Show him what he has built: goal weeks, lessons done, brothers in his Net, his own trend (M10). Always with export | **Adopt** |
| 8.12 | 8:24–8:36 | "the exit question": "what would they have to rebuild from scratch? If the answer is nothing much, you don't have an intelligence layer yet" | Flip it: leaving MCSA must be easy and safe. Full export, a warm goodbye (N104), and his care doesn't break if he leaves | **Let's talk** (T21) |
| 8.13 | 10:34–10:47 | "identify the decisions your users make repeatedly" and learn from them "to make the next one easier" | Remember his usual choices: preferred pro, usual session time, last room, sticker set. Stored with him, cleared on delete | **Adapt** |
| 8.14 | 10:51–11:07 | "count your integration roots. Every external system that depends on your product is another reason switching is painful" | Integrations that serve him (add a booking to his calendar, share a card) are fine. They're built as portability, never as reasons switching hurts | **Adapt** |
| 8.15 | 11:10–11:25 | "automate the deposit … users don't have to consciously invest. Every transaction automatically trains the AI" | Silent training on men's data clashes with consent (POPIA, special personal information), the research tiers and "AI off until cleared" | **Let's talk** (T22) |
| 8.16 | 2:58–3:13, 6:12–6:23, 9:13–10:16 | Midjourney, Oura and Ramp revenue, contract and retention figures | Unsourced | **Not used** |

### Let's talk (V2)
- **T21 · Lock-in by intelligence.** My view: everything MCSA learns about a man is his, so he can see it, export it and delete it. We never design to "make the exit door heavier". The stickiness we want is human (crew, grootman, his pro), and it should hold because it helps, not because leaving is hard.
- **T22 · Automatic training on his data.** My view: never silent. If AI is ever trained on men's data, it's opt-in under the research tiers, with ethics approval and the lawyer's sign-off.

---

## Summary across all 8 videos (24 Oct 2026)

**Totals:** 104 pieces of advice.

| Verdict | Count |
|---|---|
| Adopt | 34 |
| Adapt | 34 |
| Let's talk | 29 |
| Not used (unsourced) | 5 |
| Already decided | 2 |

Counted per video from the tables above.

**What his advice gets most right for us:**
- first impressions and consistency (our 22 font sizes and 21 corner radii);
- short onboarding with value first;
- honest pricing;
- emotional design;
- competence over badges;
- real-world action as the measure;
- removing needless decision points.

**Where we part ways most often:** the psychology tricks. Faked personalization, staged waits, selling at emotional peaks, hidden currency maths, random rewards, streaks, competition between men, and lock-in. For a men's mental-health app these become harms, not growth.

### The 22 "let's talk" items, with my proposal
| T | Topic | My proposal (operator decides) |
|---|---|---|
| T1 | Onboarding length | Landing → value → account only when needed → walk-out; the "ask when it helps him" map (V7) |
| T2 | Asks after wins | Only after growth wins; never after help, a heavy check-in, a care thread or a session |
| T3 | "Irreplaceable" | He comes back because it helps; measured by real-world action, not time in the app |
| T4 | Faked personalization | Every "this is you" moment shows only real things he gave or did |
| T5 | Long, data-hungry onboarding | Value first, minimal data last, nothing gated after he has invested |
| T6 | Staged loaders | Real progress only |
| T7 | Invite-gated content | Never lock his own things behind invites |
| T8 | Onboarding as a filter | Never screen men out by effort; only the legal gates, with Help before every gate |
| T9 | Weekly pricing | No subscriptions for men; fixed-total instalments for tickets if needed |
| T10 | Price level | Your call; price for reach, with sponsors and Man Power closing the gap |
| T11 | A/B experiments | Marketing and checkout pages only, aggregate; never on care surfaces; wellbeing tests count as research |
| T12 | Visual exploration | Inside locked white + brown; the result becomes the one token set |
| T13 | Animation tool | CSS/SVG first; Rive only with your yes (new dependency) |
| T14 | Tiers | No tiers; Man Power stays one flat, private balance |
| T15 | Competition | Personal bests and crew goals together; never men ranked against each other |
| T16 | Too many reward layers | Keep three: Man Power, shoutouts and solidarity, competence milestones; decide the rest item by item |
| T17 | Random rewards | None; every reward is known in advance |
| T18 | Deliberate discomfort, emotional-peak selling | Never; plus your answer on whether MCSA carries ads anywhere |
| T19 | Hidden currency maths | Man Power always shows its rand value and full history |
| T20 | Endless feeds | Natural end points; no autoplay; the zero-decision idea kept for Help |
| T21 | Lock-in by intelligence | Everything learned is his to see, export and delete; stickiness is human |
| T22 | Automatic training on his data | Never silent; opt-in under research tiers, ethics and lawyer first |

---

## Operator decisions (Q&A, 24 Oct 2026)
- **T1 · Onboarding:** adopt the "ask when it helps him" map, **keeping a short welcome story** (skippable) before value. Notifications, crew questions and goal picks move to the moment they're needed.
- **18+ check: before reading anything.** A one-tap confirmation on the landing, before any content. Help stays reachable before it.
- **T5 + T8 · Data and filters: rule locked.** Value first, minimal data last. Never screen men out by effort; the only gates are legal (18+, consent), with Help before every gate. Nothing is gated after he has invested.
- **T6 · Staged loaders: only for celebrations.** A short build-up is allowed on the walk-out or a milestone, and nowhere else. It respects reduced motion and battery saver.
- **T2 · Asks: after growth wins, and after sessions.**
  - Shares and invites may be suggested after a goal, course, huddle, conference or the walk-out.
  - After a session, a gentle "how was it?" is allowed. The rating stays staff-only, and no testimonial is asked for (HPCSA rule 76(d) flag).
  - Never after help, a heavy check-in or a care thread.
- **T18 · Ban both.** Nothing free is made worse on purpose. Nothing is sold on or near help, distress or care screens.
- **Ads: none at all.** No third-party ads anywhere. Sponsors appear only as "Paid by" credits on free sessions.
- **T9 + T10 · Ticket pricing: decided later**, with the business plan.
- **T16 · Reward layers: keep all four groups.** Man Power, shoutouts and milestones, plus awards voting, challenges and avatar do-over votes. His S-curve warning is noted; the walk-through and the hallway test should watch for overload.
- **T17 · No random rewards.** Instead, **words of gratitude or affirmation**, relevant and somewhat personalised. Guard rail (from T4): they are built only from real things he did (e.g. "You showed up for your crew three times this month"). Never a guess about his mind, and nothing on help or heavy moments.
- **T14 + T19 · Man Power: flat, with its rand value shown.** No tiers. One private balance. The rand value is shown wherever a code is made. Full earn and spend history. It never gets "more expensive".
- **T15 · Competition: crew vs crew, with guard rails.**
  - Opt-in per crew, scored as a per-member average.
  - A man can sit out without his crew losing anything.
  - No individual rankings, and the losing crew is never shown as "losing".
  - No ranking of individual men.
- **Pros and grootmen:** private personal-best dashboards (them and staff only); recognition comes through awards voting. No public leaderboards.
- **Man Power gifting: a brother's fund.** Men donate Man Power anonymously, and staff or sponsors allocate it.
  - It can pay for a **conference ticket or a course** for a brother. Which courses cost anything is OPEN.
  - There are no direct man-to-man transfers, so the 19 Oct "not transferable" rule stands for individuals.
  - The donation cap is OPEN.
- **Man Power never expires** (19 Oct decision kept).
- **T3 · How success is measured: both.**
  - **Headline:** real-world action (huddles attended, goals met, sessions held, men coming back after help), plus courses completed, journaling, webinar attendance and meaningful engagement.
  - **Secondary number:** time in the app. Never rewarded and never a target.
  - **Flags:**
    - The journal stays on his phone, so journaling can only be counted if he opts in to share a count. Never its content.
    - "Meaningful engagement" needs a definition (OPEN; e.g. replies received, helpful pass-it-down answers).
- **T4 · Personalisation honesty: locked.** Every "this is you" moment uses only real things he gave or did. No Barnum-style readings, no invented insights, no type labels about his mind.
- **T21 + T22 · Data is his: locked.** Everything learned about him is his to see, export and delete. No silent training. Any AI on men's data is opt-in, ethics-approved and lawyer-cleared. The stickiness we want is human (crew, grootman, pro), and leaving is easy and safe.
- **T7 · Invites: only shared things.** An invite never unlocks his own data or features. It can only help start something shared, like a crew huddle.
- **T11 · A/B experiments: marketing, checkout and growth screens.**
  - **Allowed on:** the website, the conference checkout, and the growth screens in Better Man and Majita.
  - **How:** aggregate results only, no tracking of individuals.
  - **Never on:** Help, crisis, care, check-in or mood screens.
  - Any test of a wellbeing feature goes through research ethics.
- **T12 · Visual exploration (inside the locked white + brown):**
  - type scale and fonts (today 5 families, 22 sizes → one family, one scale);
  - corners, spacing and density (21 radii → one set; one spacing scale);
  - motion style.

  Illustration and imagery are **not** reopened. The landing's ~1 MB of avatar images on first visit is still a performance fix to make, separately.
- **T13 · Animation: CSS/SVG first, and Rive approved for celebrations** (operator, 24 Oct; this is the dependency approval). Before adding it, still to check: its licence, its download size against the data budget, and that it's off in battery saver and respects reduced motion.
- **T20 · Feeds:**
  - **Firesides** have natural end points ("you're all caught up"), with no autoplay.
  - **Lessons** may autoplay the next lesson, with a switch to turn it off. Proposed guard rail: autoplay is off in battery saver, and no video autoplays on mobile data unless he allows it.
  - The zero-decision idea is kept for Help.

---

## Part 2 · The same advice applied to pros, grootmen, moderators and researchers (24 Oct 2026)

**Limits, stated first:**
- This maps the audit's principles onto the staff journeys in the role specs: `MCSA_Pro_Experience_Spec_v1.md`, `MCSA_Grootman_Experience_Spec_v1.md`, `MCSA_Moderator_Experience_Spec_v1.md`, and the research programme. It is my judgement; no pro, grootman, moderator or researcher has reviewed it.
- **The three role specs date from 29 Sept and are partly out of date against the canonical decisions:**
  - they say "inner circles", now Firesides;
  - they leave open whether pros may message men; canonical now says no DMs, only "Ask an expert" and bookings;
  - the moderator spec gives moderators the distress queue; canonical gives it to the on-call professional rota only;
  - AI scribe and assistant features sit inside the specs, while canonical says AI is off until legally cleared.

  Canonical wins. Updating or marking these specs is part of the ecosystem-map step.

**The principle families** (audit points in brackets):

| # | Principle | From |
|---|---|---|
| A | Trust at first sight; one consistent visual system | 1.2–1.6, 5.12–5.13, 5.16 |
| B | Value fast; ask only when it helps; legal gates stay | 1.7, 3.2–3.7, 7.3 |
| C | Right friction: cut needless steps, keep protective ones | 1.8, 1.10, 7.10 |
| D | Zero-decision on urgent paths | 7.9 |
| E | Win moments and good endings (peak-end) | 1.11, 5.9 |
| F | Emotional design that protects (calm where it's heavy) | 1.15, 5.14–5.16 |
| G | Honesty: no faked insight, no hidden maths | T4, T19 |
| H | Competence over badges; no leaderboards, streaks or random rewards; private dashboards | 6.1, 6.5–6.8, T15–T17 |
| I | Measure real-world outcomes, not activity | 6.2, T3 |
| J | Natural end points; no endless queues or feeds | T20 |
| K | Experiments never on care surfaces | T11 |
| L | Data belongs to the person it's about | T21–T22 |

### Pros
| Principle | Application | Verdict |
|---|---|---|
| A | Same token set as the men's app; a calm, dense "Today" screen on phone and laptop | Adopt |
| B | **Verification is a legal gate and stays.** While pending: a preview of the expert view and "read the rooms for now" (already designed as step P5 "Under review" in `MCSA_Welcome_Milestones_Onboarding_v1.md`). Availability is asked when he first goes on call, not at sign-up | Adapt |
| C | Keep the typed reason before opening clinical content (protective, audited). Cut repeat data entry, e.g. pre-fill from the booking | Adopt |
| D | **On-call alert → claim → open → act in the fewest taps.** This is the spec's "seconds-to-care" lens | Adopt |
| E | Win moments: a man completes a task the pro set, or reaches a goal (only with his consent: S1). Endings: a session wrap-up (note signed off, follow-up booked) and an end-of-shift handover summary | Adapt · S1 |
| F | Calm by design on heavy screens; exposure and breaks visible (staff-trust proposal ST7) | Adopt |
| G | **Pay view shows exactly how pay is worked out** (on-call hourly + per answer + per session, never per referral), and when it's paid (payouts still off). Any figure shown to him comes with how it was worked out | Adopt |
| H | Private personal-best dashboard plus awards (decided). No volume rankings; per-answer pay is balanced by quality checks (S6) | Adopt · S6 |
| I | What a pro sees about "his" men: outcomes or activity? (S2) | Let's talk (S2) |
| J | "Queue clear" and "shift done" states; no endless queue | Adopt |
| K | No A/B tests on on-call, care thread, notes or session screens | Adopt (confirm in S9) |
| L | Journal entries he receives are read-only copies, for that one pro, in the clinical store. Staff can see what the system records about **them** (ST1/ST2) | Adopt · S7 |
| New | **Task composer:** a library of task types, each with its fixed Man Power amount shown; plain, non-coercive wording; the man must accept. **Journal request:** request → the man chooses → shared entries appear in the record with the risk notice he saw; the request limit is shown to the pro | Adopt (per 24 Oct decisions) |

### Grootmen
| Principle | Application | Verdict |
|---|---|---|
| A | Same token set; phone-first | Adopt |
| B | **Applying, screening, training and the agreement are long on purpose.** It's a safety gate, unlike men's onboarding. Value during it: progress shown and sample situations, with no mentee until training is done | Let's talk (S3) |
| C | One-tap end of a pairing by either side (spec G14); immediate pause on a report (G15) | Adopt |
| D | "He sounds in danger" → the Help flow in one tap, with a supervisor notice; never carried alone (G9) | Adopt |
| E | Win moments: a mentee's milestone or a completed task he set (with the mentee's consent). Ending: a closure step when a pairing ends (MENTOR lifecycle) | Adapt · S1 |
| F | Warm, brotherly tone; burnout guards (caseload cap OPEN, breaks, peer support among grootmen) | Adopt |
| G | AI never reads mentor conversations (Decision Record line 507; spec G12) | Adopt (locked) |
| H | Awards voting plus a private dashboard; no rankings; training completion is a competence milestone, not points | Adopt · S4 |
| I | Measures: pairings kept, tasks completed by mentees, hand-offs done well; not messages sent | Adopt |
| J | Messaging-hours limits and a quiet end-of-day | Adopt |
| K | No A/B tests on mentor threads or hand-off screens | Adopt (S9) |
| L | Supervision reads are logged and the mentee is told (spec G10). This still clashes with "nobody else reads DMs" (Inventory flag) | Let's talk (earlier open item) |
| New | **Task composer, non-clinical only**, with a confirm duty; staff confirm if he doesn't | Adopt (per 24 Oct decisions) |

### Moderators
| Principle | Application | Verdict |
|---|---|---|
| A | Same token set; laptop and phone | Adopt |
| B | **Training before live access** (spec M1). Value fast: practice shifts on synthetic items straight away (ST6) | Adopt |
| C | Keep the typed reason to open a queue, appeals to a different moderator, and a human decision on every sanction (POPIA s71). Cut dead ends: every item has a next step (the spec's F-008 lens) | Adopt |
| D | Spam and scam bursts: one-tap bulk hold, then a human review (rules only, no moderator AI for now) | Adapt |
| E | **End-of-shift summary and debrief offer** (peak-end). Win moments: a fair appeal outcome, a Fireside kept healthy | Adopt · S5 |
| F | **Protective design:** distressing text hidden until he chooses to reveal it (spec M11); calm colours; an exposure budget that never delays help | Adopt |
| G | Notices to men say what rule was broken and how to appeal (Santa Clara) | Adopt |
| H | **Quality, not volume:** reversal-on-appeal rate and second-review agreement, private to him and staff. No "items cleared" counter as a target (the LinkedIn badge lesson) | Adopt · S6 |
| I | Measures: fair decisions, time to first look at reports, Firesides that stay healthy | Adopt |
| J | "Queue clear" state; the shift ends with a handover | Adopt |
| K | No A/B tests on queues or sanction screens | Adopt (S9) |
| L | Moderators see only that a worried flag exists (canonical). Staff see what is recorded about them (ST1/ST2) | Adopt · S7 |

### Researchers
| Principle | Application | Verdict |
|---|---|---|
| A | The console opens on **what you can't see and why** (Five Safes, cells under 10 hidden): trust first | Adopt |
| B | **Synthetic sandbox straight away; real data only after ethics approval and a signed agreement.** Just-in-time access, never by default | Adopt |
| C | **Protective friction stays:** every export request is checked before release ("safe outputs"), with a typed purpose | Adopt |
| D | Not applicable: no urgent paths | — |
| E | Ending: a study close-out that returns results to the community ("what men get back", research doc A7) | Adopt |
| F | Neutral, sober design; no celebration on data screens | Adopt |
| G | **Every chart shows its method, its group size and which cells were hidden.** No headline "insight" without its uncertainty (the honest version of T4) | Adopt · S8 |
| H | Not applicable | — |
| I | Research outcomes are the T3 measures, reported as group totals | Adopt |
| J | Not applicable | — |
| K | Research experiments are the ethics process itself (T11) | Adopt |
| L | **Consent changes flow through:** when a man withdraws (tier A/B/C), his data leaves future extracts; datasets record their consent version | Adopt |

### Let's talk (staff side)
- **S1 · Win moments for staff.** Should a pro or grootman be told when a man completes a task they set or reaches a goal? My view: yes, only if the man ticks "let him know" when he completes it. Default off.
- **S2 · What pros see about outcomes.** My view: a private view of his own men's progress, only for men who consented; no comparisons between pros. Otherwise pros may pick "easy" men.
- **S3 · Long onboarding for grootmen.** "Never screen out by effort" (T8) is about men seeking help. My view: grootmen are the exception, because screening and training keep men safe.
- **S4 · Do staff earn Man Power?** Pros, moderators and grootmen are paid (canonical "All paid"). My view: no Man Power for staff work; a grootman who is also a member earns as a member only.
- **S5 · End-of-shift summaries** for moderators and on-call pros (what you handled, what's handed over, an offer to debrief). My view: yes.
- **S6 · Quality checks to balance per-answer pay.** My view: sampled second reviews of answers and sessions, private feedback, no public scores.
- **S7 · "Data is his" for staff too.** Staff can see what MCSA records about their own work (staff-trust ST1/ST2). My view: yes.
- **S8 · Research honesty.** Every result shows method, group size and hidden cells. My view: yes, locked.
- **S9 · Experiments on staff tools.** My view: none on care tools (on-call, queues, mentor threads, notes). Scheduling and admin screens only, aggregate, with staff told.
- **S10 · Staff interface language.** English only, or all five languages like the men's side? (Open since 29 Sept in the pro spec.)

### Operator decisions, staff side and Man Power (24 Oct 2026, later)
- **R9 questionnaire and Man Power:** **the ethics committee decides.** A fixed Man Power thank-you is one option to put to it. The 19 Oct rule holds until then.
- **Streaks are back, changing the 19 Oct "no streaks" rule.** They come in three forms:
  - never-breaking totals ("weeks you showed up");
  - streaks on accepted real-life tasks;
  - crew streaks (e.g. crew huddles).

  Man Power can **freeze or restore** a streak. Protections:
  - never on check-ins, help, sessions or the journal;
  - no "about to break" alerts;
  - a broken streak is private, and the never-breaking total always sits beside it;
  - an **automatic free pause** in any week he used Help or had a heavy check-in.

  (Raised and noted: video 4's evidence that streaks drift from motivation to obligation, and the regulatory attention on streaks it cites, unchecked.)
- **Rewarding help-seeking (changes "help never earns", narrowly):**
  - a **fixed, one-time Man Power thank-you after his first attended session with a pro**, confirmed by the pro;
  - plus warm words of thanks for reaching out;
  - **never** for the crisis path, "I'm not safe", a heavy check-in or the on-call queue;
  - not random, so T17 holds.
- **Crew rematches:** a crew may **request** a rematch with Man Power its members chip in, and the other crew can decline at no cost. There is a **cap per crew per month** (value OPEN).
- **Spending Man Power in the app** (freezes, restores, rematches) is new; until now it only became discount codes. Its rand value stays visible.
- **S4 · Staff and Man Power:** staff don't earn Man Power for their work; a grootman who is also a member earns as a member.
- **Staff points and leaderboard:** staff earn **staff points**, which feed a **staff leaderboard**. **The prize is the operator's call.** Points come from four sources:
  - quality measures;
  - men's real outcomes (consented);
  - training and CPD;
  - awards votes.

  Who sees the leaderboard: the operator had no preference. **Working assumption until you say otherwise:** staff-only, team-based where possible, never ranked on volume or crisis speed, and pros included only after the lawyer checks the HPCSA side.
- **S1:** a pro or grootman is told about a man's completed task or goal **only if the man opts in** (default off).
- **S2:** a pro sees progress only for his own men who consent, with **no comparisons between pros**.
- **Conflict to resolve:** "men's real outcomes" earning staff points on a leaderboard *is* a comparison between staff, which S2 rules out for pros. It also rewards working with "easy" men. See the next question batch.
- **Outcome points, resolved:**
  - men's outcomes add points to the **whole team** (all pros, or all grootmen);
  - **grootmen** may also earn individual points from their mentees' outcomes (consented); **pros don't** (HPCSA and cherry-picking risk);
  - everyone can earn **effort-based** points (tasks set, follow-ups done).

  Proposed guard rail: a task counts toward effort points only once the man has accepted it, so nobody gains from spamming tasks.
- **S5:** every moderator and on-call shift ends with a summary, a handover and a debrief offer.
- **S6 + S7:** sampled second reviews with private feedback; staff can see what MCSA records about their own work (ST1/ST2).
- **S8:** research results always show method, group size and hidden cells (locked).
- **S9:** no A/B tests on staff care tools; scheduling and admin screens only, with staff told.
- **S10:** the staff side is **English first**, with the other four languages later.


---

## V9 · "How Raycast Reached a $100M+ Valuation (As a Small Startup)" (added 26 Oct 2026)
**Operator:** this is the effect MCSA should have on all four user bases (men, grootmen, pros, moderators).
His four moves: (1) embed into existing workflows, (2) opinionated UX with strong constraints, (3) loops that reinforce themselves, (4) overdeliver for one specific user.

**Limits for this video:**
- **His Raycast figures are unverified,** and none of them go into MCSA material: "hundreds of thousands of users, millions in funding, a team of less than 40 people, and a valuation north of $100 million".
- **The example is a developer tool, not a care product.**
- **"Strangely addictive" (1:42) is a goal we've already rejected.** The 25 Oct evidence framing aims for habit and belonging, not addiction.
- **Three ad reads for his design calls are skipped.**

| # | Time | His advice (his words) | What it means for MCSA | Verdict |
|---|---|---|---|---|
| 9.1 | 0:32–1:04 | "didn't try to reinvent people's workflow. They just embedded themselves into it"; integrations with "actual utility", not "the logo kind" | Meet each role where they already are. **Men:** the phone's dialler (Help already does this), its calendar, its share sheet, and WhatsApp (discovery only; identity never linked, LOCKED). **Pros:** their own calendar. **Moderators and grootmen:** phone-first, plus calendar. Real utility, never "logo" integrations | **Adapt** (T23) |
| 9.2 | 1:06–1:32 | "it wasn't just good UX, it was smart distribution"; value felt "inside a tool their teammates also use, which creates pull" | Our pull points are already social: supporters from other Firesides, crews, grootman pairs, link-ups, privacy-safe share cards. No referral tricks (no invite targets, decided) | **Adopt** |
| 9.3 | 1:47–1:53 | "where are my users already working? And how can our design meet them right there?" | Ask it per role (table below) | **Adopt** |
| 9.4 | 2:44–2:50 | "distribution is often just a design problem in disguise" | Fits a zero-cash launch | **Adopt** |
| 9.5 | 3:19–3:26 | "This isn't a product that is trying to please everyone. It's a product that knows exactly who it's for" | MCSA has one help path and four roles. Each role needs a one-line "who it's for" and a filter (T24) | **Let's talk** (T24) |
| 9.6 | 3:28–3:46 | One primary interaction pattern; "a constraint designed to train a different working rhythm" | **Men's core pattern:** open → the Today card → one tap. **Staff's core pattern:** open → their one queue → one decision. The constraint applies to the flow, never to accessibility: read-aloud, languages and needs-based settings stay | **Adapt** |
| 9.7 | 3:50–4:06 | "zero UI clutter"; "the power is there, but it reveals itself as you go" (progressive disclosure) | Already the Simplicity Standard (R1 one main action, R3 three or fewer choices) | **Adopt** |
| 9.8 | 4:14–4:34 | Early on they "skipped the formal onboarding completely"; the product "teach[es] you how to use it as you use it" | The 18+ check and POPIA consent can't be skipped. Everything else already moved to just-in-time asks (24 Oct). Open: drop the welcome story too? | **Let's talk** (T25) |
| 9.9 | 4:43–4:54 | Customisation existed, but they "prioritized utility for builders over browsability" | The builders here are pros and grootmen (task templates, courses) and partners (verified content). No open marketplace; everything is reviewed before men see it | **Adapt** |
| 9.10 | 4:56–5:13 | "the interaction model is intentionally rigid. Open, type, act"; "it reinforces clarity and habit by limiting variation" | Fewer options and fixed layouts make habits. That means trimming Settings and choices that don't serve a need | **Let's talk** (T26) |
| 9.11 | 5:30–5:44 | "people don't rave about an app … with the most options. They rave about qualities like speed and clarity and trust" | Speed (R13), clarity (R4) and trust (honesty rules) become MCSA's three promises | **Adopt** |
| 9.12 | 6:21–7:39 | "Each feature wasn't just a standalone utility. It was part of a bigger loop"; "Each system feeds the next" | MCSA's loop: check-in → "Want to talk about it?" → crew or Fireside → Plan step → confirmed → Man Power → Fireside challenge → link-up → conference. The Ecosystem Map already gives each feature a reason; this adds "what does it unlock next?" | **Adopt** |
| 9.13 | 7:10–7:22 | Store plus API: developers build extensions, which "kept the store growing" | **Content flywheel:** pros and partners add courses and templates, men use them, and confirmed actions and anonymised research show what works, which shapes the next course. Every piece of content is reviewed. AI stays off until cleared | **Adapt** |
| 9.14 | 7:42–7:57 | Onboarding as "ongoing activation through surprise"; "Wait, I didn't know I could do that, too." | One discovery tip at a time, only after a win, never in heavy moments, inside the one-line-a-day cap | **Adapt** |
| 9.15 | 8:12–8:26 | "Does this unlock something else that already lives inside the product, or does it just sit there waiting to be used?" | A test for every feature, including the 49 "no screen yet" items in the Ecosystem Map | **Adopt** |
| 9.16 | 9:32–9:53 | One specific user; a filter: if it didn't "increase speed, reduce cognitive load, or fit seamlessly into keyboard-driven workflows, it didn't belong" | MCSA needs its own filter line per role (T24) | **Let's talk** (T24) |
| 9.17 | 9:55–10:23 | Against a feature-rich rival, "Raycast wasn't trying to outfeature them. They competed on clarity" | MCSA has 500+ screens. For the competition, compete on clarity: show fewer things, done perfectly (T27) | **Let's talk** (T27) |
| 9.18 | 10:34–10:58 | "obsessively overdeliver for that one user"; "they designed so well for someone that everyone else eventually wanted in" | **Adopt** as the bar for every role | **Adopt** |
| 9.19 | 1:42 | "strangely addictive" | Not our goal: habit and belonging, never addiction (25 Oct evidence framing; no-dark-patterns rule H7) | **Not used** |

### The Raycast effect for each user base (proposal)
| | Men | Grootmen | Pros | Moderators |
|---|---|---|---|---|
| Where they already are | Phone dialler, calendar, share sheet, WhatsApp (discovery only), prepaid data | Phone, calls, calendar | Practice calendar, phone, their notes | Phone and laptop, shift rota |
| Core interface (one) | The Today card on Majita | His mentees on his Today card | The on-call queue / claim screen | One queue screen |
| Filter line (draft, T24) | "Does it help him show up, back a brother or step up, in 3 taps, on a cheap phone, with no data?" | "Does it help him show up for his mentees with less admin?" | "Does it save clinical time or improve care without adding risk?" | "Does it get the right item to a human faster, with less exposure?" |
| The loop | Check-in → talk → crew/Fireside → Plan step → link-up → conference | Mentee win → thank-you → steadier pairings → more men matched | Case → clean handover → thank-you → lighter rota | Rule → auto-hold → fewer repeats → calmer rooms |
| Surprise ("I didn't know…") | One tip after a win | One tip after his first pairing | One tip after his first shift | One tip after his first queue cleared |
| Their promise | Speed · clarity · trust | Speed · clarity · trust | Speed · clarity · trust | Speed · clarity · trust |

### Let's talk (V9)
- **T23 · Integrations that meet them where they are.** Proposal: "Add to my calendar" for huddles, link-ups, sessions and shifts, as a file on the phone with no account link and nothing sent anywhere. The share sheet for privacy-safe cards. WhatsApp stays discovery-only (LOCKED).
- **T24 · Who it's for, and the filter line per role.** The drafts are in the table above. Is the men's "one user" the SA man on a cheap phone with no data and a hard week?
- **T25 · Drop the welcome story?** Raycast taught by use. Proposal: keep only the 18+ check and consent up front. The welcome story becomes optional ("What is MCSA?" on the landing).
- **T26 · Fewer options.** Proposal: a settings audit that cuts every setting that doesn't serve a need or a legal right. Accessibility settings stay.
- **T27 · Compete on clarity for the competition.** Proposal: the demo shows one perfect path per role (about 5 screens each) instead of breadth, with the rest available on request.

### Operator decisions (V9, 26 Oct 2026)
- **T23 · Integrations:**
  - **Approved:**
    - "Add to my calendar" (a file on the phone, no account link);
    - the share sheet for privacy-safe cards;
    - WhatsApp stays discovery-only (LOCKED);
    - home-screen shortcuts (Check in, Help, My crew);
    - "Share into my journal" from any app (saved on his phone);
    - directions to link-ups in his own maps app;
    - the podcast in his own podcast app.
  - **Pros' practice calendar sync:** approved in principle, but it's a new dependency (a §12 stop) and needs a POPIA check before it's built.
  - **Not yet verified:** iPhone support for shortcuts and share-into.
- **T24 · Who it's for:** "both… there are levels to it… it must fit like a glove".
  - **"Make it work better for me":** an optional step after the 18+ check and consent, about 5 taps: what he's here for, steady me / get me going, language, accessibility needs, interests.
  - **After that, the app adapts on his phone only** (Today card order, the tools he uses). He can see and reset it.
  - **Levels:** he picks steady me / get me going. After a heavy check-in the app offers the steady view for the day, never forces it. Nothing is guessed silently.
- **T25 · The welcome story** stays, skippable (as decided 24 Oct).
- **T26 · Settings audit:** only duplicates go; every other setting stays.
- **T27 · Competition demo:** one perfect path per role (about 5 screens each, plus the help path), **plus showing how MCSA handles imperfections and failures:** anti-fragility, sustainability and bounce-back.


---

## V10 · "Why Most SaaS Companies Will Die in 2026" (added 26 Oct 2026)
**His claim:** as AI agents take over the functional layer (getting tasks done), the products that survive are the ones people *belong to*. He names three moves: (1) social identity as the core (Strava), (2) personal identity mechanics (Whoop Age), (3) deliberate community bets (Robinhood Social).

**Limits for this video:**
- **Every company figure is unverified and none go into MCSA material.** That covers the Gartner "40% of enterprise apps" prediction, Strava's revenue and valuation and its executive hires, Whoop's funding, valuation and daily-use figure, and the Robinhood Social details.
- **His examples are fitness, wearables and trading,** not care products.
- **Three ad reads are skipped.**
- **A viewer comment fits MCSA:** "Community and identity are much better moats than pure feature capability" (@theOtterDev). It's one opinion, not evidence.

| # | Time | His advice (his words) | What it means for MCSA | Verdict |
|---|---|---|---|---|
| 10.1 | 0:05–0:14 | "if an AI could do everything my app does through a single text message, why would anyone open my app ever again?" | An agent can find a helpline number or log a mood. It can't be a brother, a grootman or a human pro who answers. MCSA's core is already the part agents can't copy: people, and a human-gated help path | **Adopt** (as the test) |
| 10.2 | 1:29–1:52 | "Agents do not replace apps. They replace the reason users came to your app" | Our reason to come is belonging and being backed by people. The functional bits (directory, tools, courses) are useful but not the reason | **Adopt** |
| 10.3 | 1:54–2:20 | "the more emotional connection becomes the actual product"; "where identity is expressed, where rituals are honored, where community creates meaning"; agents "cannot replace belonging" | Matches the 25 Oct evidence: belonging has the strongest research behind it. Rituals: the weekly huddle, the daily check-in, link-ups, the conference | **Adopt** |
| 10.4 | 3:17–3:22 | "the difference between a product that people use and a product that people belong to" | The line for the pitch and the website: MCSA is something men belong to | **Adopt** (T30) |
| 10.5 | 3:46–4:10 | Strava's home feed is "community activity"; "The social layer is not a feature. It is the product" | MCSA already opens on Majita, the community, with the Today card on top (25 Oct). Firesides, crews and grootmen are the product; the tools support them | **Adopt** (already decided) |
| 10.6 | 5:38–5:48 | "Where does the social layer sit in your products navigation? If it's buried in a tab somewhere … you're potentially exposed" | **Men:** Majita is the first tab. **Staff:** their huddles (26 Oct) should be one tap from their home, not buried | **Adopt** |
| 10.7 | 4:37–4:50 | "if it's not on Strava it didn't happen is literally how they think" | Identity through doing: showing up, backing a brother, being a grootman. But a man's private struggle must never need to be "on MCSA" to count. Wins are shared only by his choice | **Adapt** |
| 10.8 | 5:13–5:36 | Strava hiring gaming executives for "social mechanics, leaderboards, challenges, and competitive loops" | His claim about the hires isn't verified. The 25 Oct evidence shows game mechanics have no proven benefit in mental-health apps, so we keep competition small and group-only (Fireside challenges) | **Adapt** |
| 10.9 | 6:13–8:00 | Whoop Age: one number that "represents who you are", updated weekly; "every week I am scared that this number is not going to trend in the right direction"; competing with his wife | A weekly identity number drives behaviour, but **a score about a man's mind or health** is profiling. It can drive anxiety (his own word is "scared"), it edges toward a medical device, and it breaks "the app never guesses his condition". A safe version would count only **what he did**, never what he is | **Let's talk** (T28) |
| 10.10 | 9:22–10:47 | Robinhood Social: share "verified" activity, "follow traders they trust", "start your own trade right from someone else's post"; the emphasis is "on learning and discussion" | **Verified voices:** pros' Indaba talks and verified partners. **"Do this with him":** start a Plan from a brother's shared win, but only if he chose to share it as a template. Learning and discussion, never copying for status | **Adapt** (T29) |
| 10.11 | 9:50–10:03 | Trading alone is "one of the loneliest highstake activities"; that "anxiety drives churn" | The same is true of men facing hard things alone. It's our founding insight, and the pitch can say it plainly | **Adopt** |
| 10.12 | 10:39–10:47; 11:49–11:58 | A "deliberately small and invite only" rollout "focused on learning and discussion" | A founding cohort (the Coherence Review K6 idea: men from the conferences, the podcast, CPUT and partners) before opening wider | **Adopt** (T31) |
| 10.13 | 12:00–12:02 | "Build your community layer with intention before you are forced to" | Already our direction | **Adopt** |

### Let's talk (V10)
- **T28 · A "Whoop Age" for MCSA?** My view: no score of his mind, health or worth. If you want a weekly identity number, it counts only **actions he took**: days he showed up, brothers he backed, steps done. It's shown only to him, never ranked, never shown as a decline, and never used to compete with anyone.
- **T29 · "Do this with him."** Should a man be able to start a Plan from a brother's shared win? Only if the brother ticked "others can try this", and the brother is told how many tried it (not who).
- **T30 · Pitch framing.** Use "a product men belong to, not just use: the human layer AI agents can't replace" on the website and in the competition pitch?
- **T31 · Founding cohort.** Launch invite-only to a small cohort first (conference attendees, podcast listeners, CPUT, partners' communities), focused on learning and discussion?

### Operator decisions (V10, 26 Oct 2026)
- **T28 · Identity numbers:**
  - **"Your week":** a weekly, private, actions-only number (days showed up, brothers backed, steps done). It's never ranked, never shown as a decline, and never used for competing.
  - **"Your week in check-ins":** opt-in and off by default, on his phone only. It's an attractive picture of his own mood taps, with an encouraging word. No label, no diagnosis, no red, no "getting worse", and it's never shared unless he chooses.
  - Claude's reading of "a well-being score that's cool": a picture of his own check-ins, not a computed score. The operator can correct this.
  - A clinician and the regulatory adviser sign off before real users. The demo runs on synthetic data.
  - **Operator principle:** "no pressure to improve, just encouragement, support and positive reinforcement throughout our entire app copy and interactions."
- **T29 · "Try this too":** a man can start a Plan from a brother's shared win, but only if the brother ticked "others can try this". The brother is told how many tried it, never who.
- **T30 · Pitch line approved:** "MCSA is something men belong to, not just use. It's the human layer AI agents can't replace."
- **T31 · Founding cohort:** invite-only first (conference attendees, podcast listeners, CPUT, partners' communities), focused on learning and discussion. Help stays open to anyone.
