# MCSA — Welcome, milestones, shoutouts, striving and goodbyes + the tightened onboarding (17 Oct 2026)

Status: SPEC (design). Nothing in it is built.

**Operator direction (17 Oct), in summary:**
- Share on-app milestones.
- Grootmanne give and receive shoutouts.
- At onboarding, each man picks what he's **striving towards**: material things (car, house, financial freedom) and deeper things (better relationships, being a better dad). It works as an icebreaker, shows on his profile, and helps men find what they have in common.
- Every new man gets an **arena-entrance celebration**, like a sports star walking out.
- A warm **thank-you on the way out**, for men and for professionals.
- The platform itself is part of the hosting: "they're one of the boys, we're one of the boys, and we're big fans of the boys."
- Tighten onboarding and describe its screens.

## 0. Limits, stated first
- **One piece of evidence shapes how we show the striving list.** Kasser & Ryan (1996) found that a strong focus on **financial success, appearance and recognition** went with *lower* wellbeing, and goals about **self-acceptance, relationships, community and health** with *higher* wellbeing. The results are correlational, from US samples ([PSPB 22(3):280–287](https://pure.ewha.ac.kr/en/publications/further-examining-the-american-dream-differential-correlates-of-i/)).
  - This is **not** a reason to drop the car or the house. Men want them, and wanting them is honest.
  - What changes: the app offers both kinds side by side and never ranks them. (No "what would it give you?" pairing: operator decision, §10.)
- **Public celebrations can expose a man.** Every celebration uses his handle only, is skippable, and respects reduced motion. A man who arrives through "I need help now" gets help first; the arena entrance waits.
- **Thank-yous must never guilt-trip.** "Are you sure you want to abandon your brothers?" is a dark pattern (confirmshaming). Goodbyes are warm, short and honest.
- **No evidence yet that arena entrances or shoutouts change retention.** We measure it in the pilot.

## 1. Voice: "one of the boys, and the boys' biggest fans"
**Who we sound like:** the friend who hypes you up, remembers your name and has your back. Warm, quick, a bit cheeky. English-first, with the rainbow mix from the website copy ("mfethu", "bru", "bazalwane", "aweh", "grootman"). Never one language group's slang only.

**Where the voice changes:**
- **Crisis screens are plain and calm, with no slang** (CLAUDE.md §2, LOCKED).
- **Expert screens are plain and professional.**

**Tone rules:**
- Hype the man, not the app.
- Celebrate his choices, not his screen time.
- Never shame or guilt.
- Short sentences.
- One joke maximum per screen.
- Read-aloud friendly.

| Moment | Example copy (draft, ⟦COPY-UNREVIEWED⟧) |
|---|---|
| Welcome | "Ladies and gentlemen… just kidding, it's only the majita. Make some noise for @Sipho_90!" |
| First goal | "Sharp. Small steps, big man." |
| Shoutout received | "Grootman @James_SOW says: '@Lebo_Dad showed up for his son this week.' Respect." |
| Milestone | "30 days showing up. Not perfect — present. That's the whole game." |
| Goodbye (member) | "Thanks for every word you gave the brothers here, mfethu. The door stays open. Help numbers stay on your phone." |
| Goodbye (professional) | "Thank you for the time and skill you gave our men. It mattered." |

## 2. Striving: "What are you working towards?"
- **When:** onboarding, after the avatar. Editable any time.
- **Pick:** up to 3. Two groups, shown side by side with equal weight:
  - **Things I want to build or own:** my own car; a home; financial freedom; my own business; a steady job I'm proud of; travel; looking and feeling sharp.
  - **The man I want to be:** a better dad; better relationships; a stronger mind; healthier body; closer to my faith/values; giving back to my community; finishing my studies or learning a trade.
  - **"Something else"** (short free text, pre-sorted like any post).
- **Icebreaker on profiles.** His picks show as chips on his profile (he chooses: everyone, his crews only, or nobody). On a member's profile: "You're both working towards: being a better dad." This is a simple match on what both men chose; no profiling.
- **Links into growth.** Each pick suggests a crew theme and a starter goal (Brotherhood & Growth spec).
- **Privacy.** "Something else" text is never shown publicly unless he says so. Sensitive picks (e.g. if a man types "quit drinking") stay private by default.

## 3. The arena entrance (welcome rally)
- **When:** the end of onboarding, after his first choices. Once only.
- **What he sees:**
  - a full-screen "walk-out" moment: his avatar steps forward;
  - his handle is announced in the voice ("Make some noise for @Sipho_90!");
  - his striving chips flash up;
  - a short crowd-cheer animation (respects reduced motion; crowd sound **on** by default, with a visible mute button from the first frame; read-aloud on request);
  - then "Your first tiny step" → Home.
- **What the community sees** (always, for every new man: operator decision §10): a welcome card in a "New majita" strip on Home and in his chosen crew: "@Sipho_90 just walked in — working towards: a better dad, my own business. Say aweh." Members tap **"Aweh, welcome"** (a named reaction, no counts shown).
- **Grootman welcome:** a grootman on duty can add a one-line personal welcome.
- **Skippable** at any point, and replayable from his profile ("watch my walk-out").
- **Offline:** plays from the phone; the community card queues until signal.

## 4. Milestones (and sharing them)
- **His choices, not his screen time.** Milestones mark things he did:
  - joined his first crew;
  - first goal step done;
  - finished a challenge;
  - first fireside;
  - first "pass it down";
  - 10 / 30 / 100 days showing up (no loss, no reset);
  - one year with the brotherhood;
  - helped a brother (a shoutout received).
- **A milestone card** plays a small celebration and offers "Share":
  - to his crew;
  - to the wins wall;
  - **outside the app** via a share card. The card carries no handle by default, has neutral preview text and no tracking (Hospitality H13), and he can add his handle if he wants.
- **Never:** "you lost your streak", public counts compared between men, or milestones for minutes spent.

## 5. Shoutouts (grootmanne give and receive)
- **Who:**
  - **Grootmanne** can shout out members and other grootmanne.
  - **Members** can shout out their grootman and crew mates.
  - **Professionals do not get shoutouts.** They get referrals and ratings instead (§10).
- **What:** one line + a reason chip (showed up / kept his word / helped a brother / made us laugh / pass-it-down wisdom).
- **Where it lands:** the receiver gets it privately first and chooses whether to show it on his profile or the wins wall.
- **Guardrails:**
  - no counts, no "top grootman";
  - moderated like posts;
  - nothing that reveals a man's struggles ("well done for staying sober" only if he chooses to show it);
  - a gentle cap per day to avoid spam.

## 6. Goodbyes (offboarding with gratitude)
**Member leaving or deleting:**
- A thank-you screen in the voice. Where he chooses to see it, a "what you gave" summary: posts that got Respect, brothers he welcomed, challenges finished. Shown to him only, never compared.
- One optional question: "Anything we could do better?" (free text, skippable).
- An honest list of what happens to his data (existing deletion flow).
- "The door stays open."
- Help stays on his phone unless he deleted everything.
- **No guilt, no "are you sure?" pressure beyond the required confirmation.**

**Leaving a crew or a Net:** a silent leave, with a short private "Thanks for riding with the crew" to *him*. Nobody is told.

**Professional leaving or pausing:**
- A thank-you screen.
- A private summary of their contribution (sessions held, men helped in aggregate, on-call hours).
- An optional letter of appreciation (PDF).
- An "anything we could do better?" question.
- A handover of open bookings and tickets first (no man left hanging).

**Grootman stepping back:** a thank-you, a handover to the mentor team, and his mentees told kindly ("James is stepping back — here's who's next, or choose").

**Moderator stepping back:** a thank-you, a private debrief offer, and supervision access for 30 days.

## 7. Tightened onboarding: men (screen by screen)
Target: **under 3 minutes to Home.** Optional steps are clearly skippable. Help is visible on every screen. Anything not needed on day one moves to "just in time" (asked when first relevant).

| # | Screen | Purpose | What's on it | Required? |
|---|---|---|---|---|
| O0 | **Landing** | Hook + help | Logo; "Majita. Real talk. Real backup."; **Take me to majita**; **I need help now**; language chips; free webinars link | — |
| O1 | **Who's here?** | Route | "I'm here for the majita" / "I'm a professional" / *(P)* "I'm here for someone else" | Yes |
| O2 | **The deal (consent)** | POPIA notice | Plain cards; read-aloud; responsible party and the Information Officer; tick-boxes; "Not now — just show me the help numbers" | Yes |
| O3 | **Your data, your call** | 4 switches | App experience / Crisis features / Research (incl. offline data) / Messages; "Turning everything off never closes help" | Yes (defaults shown) |
| O4 | **Pick your handle** | Account | Handle + passphrase; why no real name; live handle check | Yes |
| O5 | **Your spare keys** | Recovery codes | 5 codes; copy all; read-aloud; "I've saved them" | Yes |
| O6 | **Describe your avatar** | Avatar (decided 4 Oct: generated from his description; synthetic pre-made images in the demo) | Text description → pick from attempts; preset gallery fallback; skip | Skippable |
| O7 | **What are you working towards?** | Striving icebreaker | Up to 3 picks in two groups; "Something else"; who can see it | Skippable |
| O8 | **Your first crew** | Brotherhood | Suggested crew by theme + language + time; browse; invite code; "Later" | Skippable |
| O9 | **The walk-out** | Celebration | Arena entrance; "Your first tiny step" | Skippable |
| → | **Home** | — | First tiny step card; crew fireside time; help | — |

**Moved to just-in-time:**
- PIN: offered the first time he leaves the app, or from Settings.
- Notifications and quiet hours: asked the first time a crew or Net wants to reach him.
- Accessibility: one "Make it easier to read/hear" chip on O0 that opens the options; everything else in Settings.
- His Net and the safety plan: introduced after his first week, or from the Help screen any time.

## 8. Tightened onboarding: professionals
| # | Screen | What's on it |
|---|---|---|
| P0 | Who's here? → "I'm a professional" | — |
| P1 | The deal (consent + professional terms) | Plain notice; professional agreement (crisis protocol, ethics, records) |
| P2 | Your practice | Profession, years, registration number, languages, in-person area (hybrid) |
| P3 | Prove it's you | Documents; ID + live selfie; one reference; OCR pre-fill (human decides) |
| P4 | Second factor | Passkey or authenticator (required for the role) |
| P5 | Under review | Timeline; "read the rooms for now"; preview of the expert view |
| P6 | **Verified: your walk-out** | A professional welcome ("Welcome to the team, Dr …") shown to *them*; announced to members only as "a new verified expert joined" if the professional agrees |
| P7 | Set up your week | Availability; on-call opt-in; alert settings |

Grootmen and moderators get their own short onboarding with training (QPR, charter, safety route), within the §12.6 and moderator specs.

## 9. New screens (adds to the Screen Inventory)
- **N98** What are you working towards (onboarding + edit)
- **N99** Walk-out (members)
- **N100** New majita strip / welcome card
- **N101** Milestone card + share
- **N102** Shoutout compose
- **N103** Shoutouts received
- **N104** Goodbye (member)
- **N105** Goodbye (professional)
- **N106** Goodbye (grootman / moderator)
- **N107** Professional walk-out
- **N108** Common-ground line on a member's profile
- **N109** Voice and tone guide (internal)
- **N110** Refer a brother to this professional
- **N111** Rate a professional (rating scale OPEN + optional compliment chips)
- **N112** Professional ratings oversight (staff: all ratings incl. hidden ones, threshold alerts)

## 10. Operator decisions (17 Oct)
1. **Walk-out welcome card: everyone, always.** Every new man's card appears in the "New majita" strip and his chosen crew. The striving chips on the card still follow his own chip setting (everyone / crews / nobody, §2); if he chose "nobody", the card shows his handle only.
2. **Crowd sound: on by default.** A mute button is visible from the first frame, and his choice is remembered on the phone.
3. **No "what would it give you?" pairing.** Removed from §0 and §2.
4. **Professionals: no shoutouts.** Instead:
   - **Referrals:** a man can refer a brother to a professional (shares the professional's public card; no session details, no names of who was seen).
   - **Ratings:** a man can rate a professional, with optional compliment chips.
   - **Pro-hideable bad ratings:** a professional can hide a bad rating from men. MCSA staff always see every rating, including hidden ones.
   - **Threshold:** below a set threshold, a professional cannot keep operating with MCSA. **The threshold value is OPEN** (operator to set; not invented here).

### Flags on these decisions (recorded, not yet resolved)
- **F-R1 · Ratings vs the agreed mock-up.** A22 currently says "No ratings and no reviews…" (Screen Inventory §6). That copy must change if men can see ratings.
- **F-R2 · Psychology rule on testimonials.** The HPCSA *Ethical Rules of Conduct* (GN R.717, 4 Aug 2006), Annexure 12, rule 76(d): a psychologist "shall not solicit testimonials from a current client or any other person" who "is vulnerable to undue influence". General rule 3(2) bars canvassing or touting. Source: the 2006 text hosted by the University of Pretoria; **later amendments not checked**. Showing compliments from men in care, on a psychologist's card, may fall inside this. Confidence: medium that it is a real risk; low on how the Board would read it. Needs an HPCSA-literate reviewer (after the competition, per the lawyer decision).
- **F-R3 · Hidden bad ratings need honest disclosure.** If a professional can hide bad ratings, the average men see is not the whole picture. Men must be told plainly, e.g. "Professionals can hide ratings from this page. MCSA sees every rating."
- **F-R4 · Shared-phone exposure.** A loud cheer and a public welcome card can reveal to someone nearby that he joined. Mitigations that keep the decisions: mute visible from frame one; reduced motion respected; a man who arrived through "I need help now" gets help first and the walk-out waits. **Whether a web app can detect the phone's silent switch is unverified**; it will be tested on real phones, not assumed.
- **Design default until F-R1–F-R3 are settled:** ratings and compliments are collected and shown **to staff only** (quality monitoring and the threshold work as decided). Showing them to men waits for the operator's go after the flags above.
