# MCSA (Men's Conference SA): consumer context for other apps and AI tools

**Version 1 · 14 October 2026 · prepared from the MCSA project records**

---

## 0. Read this first (for any app or AI reading this document)

**What this document is:**
- A complete briefing on what MCSA is building, written from the side of the person it serves: a South African man.
- Use it to understand the product, the man, the rules the product must never break, and the words it uses.

**Limitations:**
- **MCSA is a working prototype, not a live service.**
  - It is not deployed and has no real users yet.
  - It runs on made-up (synthetic) data only.
  - It is being entered in the 2026 SA MedTech Innovation Challenge as a Category A prototype, claimed at technology readiness level 4.
- **None of the crisis phone numbers in the app has yet been test-dialled by a person.**
  - Do not print, repeat or invent any helpline number from this document or from memory.
  - Numbers may only come from MCSA's verified crisis card, once it is verified.
- **No clinician has signed off the clinical rules yet.**
  - Mood thresholds, distress phrases, severity tiers and safety wording are placeholders awaiting a clinician.
- **No lawyer has reviewed the privacy and legal design yet.**
  - Retention periods, some consent rules and several legal duties are open.
- **Every feature below carries a status label:**
  - **[BUILT]** exists in the prototype code, with synthetic data.
  - **[DESIGNED]** is decided and specified but not built.
  - **[PROPOSED]** is suggested but not yet decided.
  - **[OPEN]** is undecided.
  - Never describe a [DESIGNED] or [PROPOSED] feature to a man as if it exists.
- **Where something is undecided, this document says so.** Do not fill the gap with a guess.

---

## 1. MCSA in one paragraph

MCSA is a men's community app for South Africa, with a safety net built in.
- **It installs from a link.** It is a progressive web app, so there is no app-store download.
- **It is built for a cheap Android phone on prepaid data**, including when the data runs out or the connection drops.
- **It is framed as self-development and brotherhood, not as a clinic:** goals, learning, inner circles, mentors and opportunities.
- **Underneath sits a human crisis path:**
  - When a man asks for help, a trained human decides what happens next, never software.
  - The help screen works offline, on an empty balance, with no account.

The founders call the current app "the tip of the arrow" for a much larger health-communications platform later (section 12). This document focuses on the man.

---

## 2. Who we serve: the man

**The core user:**
- A South African man, typically outside the reach of existing services:
  - unemployed, informally employed or uninsured;
  - in a township or rural area;
  - on a three-year-old Android phone, prepaid data and an unstable connection.
- Project records describe him as "the user every existing product assumes away".

**What he may be carrying:**
- stress, anxiety, depression or isolation;
- suicidal thoughts;
- money pressure and unemployment;
- relationship breakdown, separation or divorce.

**Gender-based violence (GBV) reaches him in three different ways**, and MCSA treats each as its own need:
1. he is being harmed;
2. someone close to him is being harmed;
3. he is worried about his own behaviour.

**What stops him seeking help** (from the project's research):
- Men are considerably less likely than women to seek professional support.
- Stigma, expectations of masculinity and harmful gender norms keep many silent until things are severe.
- Fear about confidentiality is a documented barrier.
- Distress often shows up as idiom rather than clinical words: "thinking too much" (kufungisisa), body complaints, or talk of financial finality.
- Help is scarce. A peer-reviewed study recorded 850 psychiatrists practising in South Africa in April 2019, about 1.53 per 100,000 people.
- Helplines exist, but he must know the number, have airtime, and be willing to phone a stranger cold.
- Employer and medical-aid platforms don't reach him if he has neither.

**What brings him in:**
- **Goals, opportunity and brotherhood, not "mental health".** The project's own line: "Men do not share a mental-health app with friends; they share 'this got me a learnership.'"
- A side door: interests and goals first. Help is always there but never forced.

**Age:** MCSA is for adult men.
- If the app learns a user is under 18, extra consent rules switch on.
- That path is **[OPEN]**: an ethics committee defines it.

**Languages:**
- Five UI languages are planned: English, isiZulu, isiXhosa, Setswana and Afrikaans.
- **Translations must come from a named human source, never machine translation.**
- Today only a handful of strings can switch language; the rest is English.

**Disability:**
- Accessibility is treated as a core strength.
- The app must work for blind men, Deaf men and men paralysed from the neck down: screen readers, read-aloud, voice and switch control, text always available.
- South African Sign Language (an official language since 2023) is planned for key fixed messages.

---

## 3. What MCSA is, and what it is not

| MCSA is | MCSA is not |
|---|---|
| A community and self-development space for men | A therapy app or a clinic |
| A way to reach a human when it gets heavy | An emergency service. It routes men to SADAG, LifeLine, police, ambulance and the GBV Command Centre; it does not replace them |
| A place where humans make every safety decision | An AI counsellor or chatbot. No AI touches the crisis path |
| Pseudonymous: he uses a handle | A place that needs his real name to take part |
| Low-data and offline-capable | A data-heavy app with photos and video in the feed |
| Free to try from a link | A product that sells his data. User data is never sold |

**Clinic and hospital-admission services are a future, two-company roadmap item.** They must never be presented as something MCSA does now.

---

## 4. Promises he can rely on (locked rules)

These are fixed design rules, not features. Any app speaking for MCSA must respect them.

1. **The Help button is on every screen.**
   - Help is reachable within three taps from anywhere; this is tested automatically.
   - The crisis card works offline, on an empty balance, with no account and even with JavaScript off. It is under 6 KB and cached on the phone.
2. **A human makes every escalation decision.**
   - No model, classifier or score sits anywhere on the crisis path.
   - Severity rules are fixed and owned by a clinician.
3. **Help is never conditional.**
   - Refusing every data consent still leaves the help path open.
   - A ban never blocks help.
   - Seeing a professional is never a condition of anything.
4. **Consent is purpose by purpose**, and he can change it any time.
5. **No machine reads his private messages.**
6. **His posts about pain are never hidden.** Distress is noticed by humans, never blocked.
7. **Nothing optimises for his attention.**
   - The feed is ordered by fixed rules: inner circles he joined, then newest first.
   - No engagement ranking, no dwell-time tracking, no variable rewards, no compulsion loops.
8. **Recognition only adds.** Respect reactions, awards and badges; no downvotes, no public zero.
   - Missing a check-in carries no penalty and no nagging.
   - A missed streak is repaired gently ("never miss twice").
9. **Media in the feed and chat is limited to MCSA's own stickers and emoji.**
   - No photos, video or outside GIFs. This keeps data use low and content safe.
   - Audio and video exist only inside a consultation with a professional.
10. **WhatsApp is only a doorway.**
    - The WhatsApp bot is deliberately simple and never engages with distress.
    - There is no link between his WhatsApp number and his MCSA account.
11. **His data is never sold.**
    - Any future insight products are aggregate only, never individual profiles.
    - They need the lawyer's and an ethics committee's sign-off.
12. **The crisis path is never monetised.**

---

## 5. Names and words MCSA uses

| Word | Meaning in MCSA |
|---|---|
| **Majita** | The home tab: inner circles at the top, the feed below |
| **Better Man** | The learning tab: courses and lessons |
| **Indaba** | The live and recorded audio talks tab ("indaba" is a common South African word for a gathering or discussion) |
| **You** | His profile, map, saved items, settings, privacy centre and inbox |
| **Help** | The fixed fifth tab: crisis numbers first, then "Talk to a professional" and "My grootman" |
| **Inner circles** | Groups (previously called "rooms"). New circles need moderator approval |
| **Grootman** | A screened, trained mentor: an older-brother figure. South African slang for "an older brother" or a respected older man |
| **Rally** | A public moment where men show support for a brother's post |
| **Pro / expert** | A verified professional: GP, psychologist, psychiatrist or social worker |
| **Handle** | His pseudonym |

**Translators must still confirm** that "Grootman", "Inner circles", "Better Man" and "Indaba" work in all five languages.

**Visual identity:**
- white and brown tones only, apart from the avatar and its background;
- premium, clean and flat;
- no dark surfaces;
- it must look high-end even though it is built for low-data phones.

---

## 6. His journey, step by step

### 6.1 Arrival [BUILT, prototype]
- He opens a link.
- A small cached landing page loads: no account, nothing collected.
- Returning visits re-download almost nothing.
- **[DESIGNED]** A one-tap "Need it bigger or read aloud?" on the landing page, so a blind or low-vision man can get through the consent screen.

### 6.2 Onboarding [DESIGNED order; parts BUILT]
1. **Role fork:** "Here for support, or as a professional?" Professionals go to their own path.
2. **One consent screen:**
   - plain summary, with expandable detail;
   - a separate toggle for each purpose and source, **all off by default**.
3. **Privacy, anonymity and security settings.**
4. **Accessibility settings:** text size, high contrast, read-aloud, reduced motion, language.
5. **Avatar:**
   - **Today [BUILT]:** a builder with drawn parts, and a choice of 10 background scenes.
   - **[DESIGNED] replacement:** "Describe your avatar", generated in one house style.
     - 3 attempts, then he can request changes with his reasons.
     - No real people, no nudity.
     - Every description passes a non-AI safety check first.
     - Synthetic mode for the competition; live generation waits for legal approval.
6. **Handle:** his pseudonym.
   - **The account is created at this step.** Nothing is stored on the server before it, so a man who drops out leaves no trace.
   - He then gets a passphrase and recovery codes.
7. **Goal:** "What are you working towards?"
   - Example presets: "Be a present dad", "Get fit again", "Get my money right", "Build my business", "Sleep better", "Learn to say the hard thing", "Find work".
   - Or he types his own.
   - The goal shows on his profile as a conversation starter; he can change or hide it.
   - No health or religion presets.
   - **[OPEN]** Final preset wording.
   - **[DESIGNED]** Optional chips for the kind of speaker and tone he likes, for pep talks (section 7.3).

### 6.3 Everyday use
He checks in on his mood, reads the Majita feed, joins inner circles, posts, rallies behind brothers, learns in Better Man, listens in Indaba, talks to his grootman, and finds or books a professional. The Help tab is always one tap away.

---

## 7. What he can do: features in detail

### 7.1 Getting help: the Help tab and crisis path

**The crisis card [BUILT]:**
- It lists crisis lines with tap-to-call: SADAG, LifeLine, police, ambulance, and the GBV Command Centre.
- It works with no data, no account and no server.
- **The numbers are not yet human-verified (section 0).**

**When he asks for help [BUILT, prototype]:**
- A short structured capture sets a severity tier from fixed rules owned by a clinician (the thresholds are still placeholders).
- **Highest tier:**
  - the numbers show immediately;
  - a ticket is broadcast to on-call professionals, and the first to claim it takes it;
  - if no one claims it in time, it falls back to a backup roster and he is pointed more strongly to the helplines.
- **How reachable he is never lowers how urgent his situation is.**
- **Known gap being fixed [DESIGNED]:** today no professional is actively alerted. They see tickets only when they open their dashboard. Push, SMS and voice alerts to staff are designed.

**"May we help you?" [DESIGNED]:**
- Like an emergency room, he is asked permission before anyone contacts him.
- A "no" is respected and logged.
- Men who decline may be followed up for research, to learn why and what would make help easier to accept. **[OPEN]** The consent rules for that follow-up.

**Other parts of the help path:**
- **[DESIGNED]** An in-app thread with the professional who claimed his ticket.
- **[DESIGNED]** "I'm OK now", which closes his ticket.
- **[DESIGNED]** A way for staff to reach back to an anonymous man through his own device.

**Sealed envelope [DESIGNED, needs clinician and lawyer sign-off]:**
- An optional emergency contact he leaves in advance, encrypted.
- It is opened only under conditions he sets, by two people, with a receipt to him afterwards.

**Stated limitation:** if he is anonymous, doesn't answer, and left no envelope, MCSA cannot send emergency services to him. This is declared openly.

### 7.2 Daily check-in [BUILT]
- One tap on a mood: **Heavy, Low, Okay, Sharp, Strong.**
- It tints his avatar's background.
- The value is stored encrypted, in a separate clinical store.
- Skipping carries no penalty.
- **"Heavy" can lead to the help path.** The thresholds are clinician placeholders, and a mood tap alone is never treated as the highest tier.
- **[DESIGNED]** An on-phone check when a check-in or post suggests distress, asking his consent at that moment.

### 7.3 Pep talks [DESIGNED]
- Every check-in gets a short motivational talk.
- He can pick a speaker style and a tone. Examples under consideration: "big brother", "coach", "wise elder", "calm mentor", "hype man", "straight talker"; gentle, firm, funny. **[OPEN]** Final wording.
- **For Low, Okay, Sharp and Strong:**
  - an AI writes the talk, within clinician-approved instructions;
  - it is screened by a non-AI blocklist before he sees it;
  - only his mood band, goal and chosen style are sent: never his handle, his account ID, or anything he typed.
- **For Heavy:**
  - **no AI at all**: a fixed talk written by a clinician;
  - it tells him plainly he deserves more support than a pep talk, and asks his consent to involve a human.
- **It is behind a "Pep talks" consent switch that starts off.**
- **Live AI use waits for legal approval.** Mood is health information, and sending it offshore needs legal clearance. The prototype uses synthetic data.
- **Every talk is available as:**
  - text;
  - on-device read-aloud, which uses no data;
  - South African Sign Language video for the fixed Heavy and Low messages [DESIGNED].
- **[OPEN]** Whether the app sends push notifications at all.

### 7.4 Majita feed and posting [BUILT]
- The feed shows his inner circles first, then the newest posts, with professional content mixed in at fixed intervals.
- He posts using text, MCSA's own stickers and emoji.
- The sticker set reflects how South Africans express moods in seven languages, with some phrases awaiting a clinician's ruling.
- **Distress check on posts:**
  - posts are checked against a human-curated phrase list (not AI);
  - this only happens if he has switched on the crisis-features consent;
  - a match sends the post to a human review queue and offers him help;
  - **the post is never blocked or hidden.**
- **Abusive content** gets a calm boundary and goes to human moderation.
- **[DESIGNED]** Posts queue offline and send when he is back online.
- **[DESIGNED]** Replies to a flagged post can be held for review.

### 7.5 Inner circles [BUILT, as "rooms"]
- He can discover, join and leave circles.
- Circles cover support, goals and interests.
- Anyone can request a new circle; a moderator approves it.
- **[PROPOSED]** A separation and divorce support circle.

### 7.6 Rally and "I'm worried about him"
- **Rally [BUILT]:** public support for a brother's post.
- **[DESIGNED]** A private "I'm worried about him" button that alerts a human, not the community.

### 7.7 Direct messages [BUILT]
- One-tap reporting, and the help path stays reachable inside every thread.
- No machine reads his messages.
- Peer messages have guardrails.
- **[OPEN]** Whether a professional may start a conversation.

### 7.8 Professionals: find, book, consult
- **Find an expert, view a profile, book a session [BUILT, prototype].**
- **Professionals are verified by a human against their registration**, for example with the HPCSA. Approval is never automatic.
- **Consultations [DESIGNED, build approved]:**
  - booking, or an online queue (a virtual walk-in);
  - audio first, with video optional because of data cost;
  - **calls are not recorded.**
- **His identity:**
  - he stays anonymous until his first consultation, when he gives ID;
  - he chooses whether MCSA keeps that ID for next time.
  - **However, professionals must keep health records for at least 6 years after they go dormant (HPCSA guideline).** Deleting his ID copy does not remove his details from consultation records during that period. He must be told this plainly.
- **[OPEN]** Who pays for consultations. Some slots may be free (pro bono) and some paid; payments are built but switched off.
- The queue screen says plainly that a queue is not for emergencies, and the crisis card stays one tap away.

### 7.9 My grootman [BUILT on the man's side; mentor side DESIGNED]
- A coordinator suggests a grootman, by language, area and shared experience.
- **He can agree, decline, or ask for another, with no reason needed.**
- They stay in touch through in-app messages, in-app voice calls (no phone numbers exchanged, not recorded) and group sessions.
- **Grootmen are screened, trained and supervised.**
- A grootman is **never** a professional and **never** handles a crisis alone. If danger shows up, he hands over to the help path.
- **Mentor supply may limit pairing**, so regional waitlists are likely.

### 7.10 Better Man: learning [BUILT, prototype]
- Short courses that download once and work offline. Progress syncs later.
- The next course follows a fixed sequence and his declared goal, with no AI tutor.
- **[PROPOSED]** Courses signed by professionals, with sources cited.

### 7.11 Indaba: talks [DESIGNED, not built]
- Live audio by default, with video optional.
- Attendees are hidden; he takes part through reactions and typed questions.
- A moderator is always present, and recordings are offered afterwards.

### 7.12 Opportunity hubs [PROPOSED]
- A verified opportunities feed: bursaries, learnerships and jobs. Employers are verified like professionals.
- An entrepreneurship hub.
- Why this matters: research found about 1 in 5 suicides associated with unemployment (Nordt et al., *Lancet Psychiatry*, 2015).
- **Main risk:** fake-job scams.

### 7.13 You: profile and other screens [BUILT, prototype]
- Profile, member profiles, search, saved items, notifications, and a "brotherhood map".

### 7.14 Privacy centre and his rights [BUILT in part; fixes DESIGNED]
- **What he can do:** see and change consents, export his data, delete his account, and request corrections **[DESIGNED]**.
- **Being fixed [DESIGNED]:**
  - re-confirming his identity before export or deletion;
  - a warning before downloading;
  - a readable in-app view of his data;
  - an export that covers everything;
  - deletion that de-identifies, rather than destroys, other men's copies of shared conversations.
- **[OPEN]** Retention periods are for the lawyer to set. No automatic deletion runs yet.

### 7.15 If he breaks the rules: restorative bans [DESIGNED]
- **Communication is paused, care stays open:**
  - **he loses** inner circles, rally comments, messages to other men, reactions and mentee pairing;
  - **he keeps** the help path, professionals already caring for him, learning, his check-ins and his data rights.
- **There is a way back:** time, learning modules and a conversation with a moderator, then re-entry on probation.
- The wording encourages and never shames. Help is offered, never required.
- **The people he harmed come first.** Their blocks stay unless they lift them; for threats or GBV, re-entry is a human decision.
- **New accounts start on probation:** no direct messages, and limited posting.

### 7.16 GBV pathway [BUILT in part]
- The three needs in section 2 each go to a human review queue, never to an automated response.
- There is a dedicated support circle, and the GBV Command Centre is on the crisis card.
- **No automatic report to any outside party exists anywhere in the code.**
- **[OPEN]** The legal duties when a man is worried about his own behaviour.
- **Known consequence to tell him plainly:** if he declines the crisis-features consent, a GBV disclosure in his post does not reach a human reviewer.

---

## 8. His data, in plain terms

**What is collected:**
- his handle, avatar recipe, goal, consents and settings;
- his posts, messages and reactions;
- his check-in moods;
- his help requests;
- bookings, and ID if he gives it for a consultation.

**How it is protected [BUILT, prototype]:**
- **Separate stores:** operational, clinical, analytics, audit, channel and monitoring data are each kept in their own store, with database-level walls between them.
- **Encryption:** sensitive clinical fields are encrypted individually.
- **A tamper-evident audit log** records who accessed what. The design also requires staff to give a reason before opening clinical records.
- **De-identification** happens at the point of capture for analytics.

**Where it is hosted:**
- Hosting in South Africa (Johannesburg) is planned.
- **It is not live yet.** Do not tell a man "your data is stored in South Africa" until it is true.

**What any AI may see:**
- **[DESIGNED]** Pep talks, with his consent: mood band, goal and chosen style only.
- **[DESIGNED]** Avatar generation: his avatar description, after a safety check.
- **Never:** his private messages, his crisis requests, or anything on the crisis path.

**Research:**
- Only with his separate consent, and only de-identified or pseudonymised.
- Any study needs ethics approval first.

**Never:** his data is never sold, and there is no advertising profile.

**His rights under POPIA (South Africa's Protection of Personal Information Act):** access, correction, deletion, and withdrawing consent.

---

## 9. What never to say to a man

Avoid these claims; each is untrue today or forbidden by design:

- **"Therapy", "treatment", "diagnosis", "AI counsellor", "triage by AI".**
- **"Someone is available 24/7".** The roster isn't staffed yet.
- **"Your data is hosted in South Africa"** or "deleted after 12 months". Neither is true yet.
- **"Nothing you agree to can be used against you".** This wording is being removed.
- **"We'll send help to you"**, or any promise of emergency dispatch.
- **Any helpline number** not taken from MCSA's verified card.
- **Any claim of clinical effectiveness.** Professional matching is designed on published evidence (Constantino et al., *JAMA Psychiatry*, 2021), but MCSA has no outcome data and makes no efficacy claim.

**Tone:**
- plain, respectful and brotherly;
- never shaming, never pressuring;
- help is always offered, never forced.

---

## 10. Open items that affect the man

- **Clinician sign-off:** mood thresholds, distress phrases, Heavy and Low pep-talk wording, flagged stickers, way-back conditions after a ban.
- **Lawyer sign-off:**
  - retention periods;
  - whether the "how you're feeling" consent can be required to join;
  - offshore AI use of mood data;
  - duties around GBV disclosures;
  - the sealed envelope;
  - minors.
- **Operations:**
  - human test-dialling of every crisis number;
  - a staffed 24/7 on-call roster;
  - staff alerting.
- **Product:**
  - who pays for consultations;
  - push notifications;
  - final goal and speaker presets;
  - who reviews avatar change requests.
- **Languages:** human translations for all five languages.

---

## 11. Who is behind MCSA

- MCSA is run by a South African private company, a (Pty) Ltd. **Its registered name and number are to be confirmed; do not invent them.**
- It has two co-founders.
- A launch podcast hosted by one co-founder is planned for 1 November 2026, from Cape Town.
- Funding is being sought through a tertiary-institution route (TIA pre-seed via CPUT), and the build is entered in the 2026 SA MedTech Innovation Challenge.

---

## 12. The bigger picture (context only; not for the man)

- **After the competition [DESIGNED]:** a secure medical communications "Rail" between professionals and practices, starting with independent mental-health practitioners and GPs.
- **Long term:** aggregate, consented insight products. No individual data is ever sold.
- **None of this changes the locked rules in section 4.**

---

## 13. Sources (MCSA project records)

- Decision Record, and locked decisions in the project memory
- Journey Logic (`MCSA-Journey-Logic`), parts A–C
- Claude Code Master Prompt v2, DECISIONS §L–§W
- Feature walkthrough v1 (U3 crisis spine, U4 distress pre-sort, U13 privacy rights, U17 governance)
- Invention Disclosure answers v3 (22 Sep 2026), with citations checked in `MCSA_Citation_Verification_v1.md`
- Hilda feedback requirements v1.4
- Grootman, Pro and Moderator experience specs v1
- Business Audit; Trust Optimisation and Maintenance v1; Open Questions v2
- The prototype repository (`build/st5`, last commit seen 2 Oct 2026) and its 40-screen index
