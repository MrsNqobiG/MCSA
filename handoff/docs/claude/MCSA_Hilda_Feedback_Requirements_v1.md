# MCSA — Hilda's feedback, turned into requirements (v1.4, 29 Sept 2026: adds §4b cohesion between screens and roles)

**Source:** Uchirai's notes from a conversation with Hilda (family medicine practitioner), clarified with Uchirai in four question rounds on 29 Sept 2026. Hilda has not reviewed this interpretation.

**Limitations first.**
- Every reading below is Uchirai's interpretation of Hilda's notes, not Hilda's own words. Items marked **ASK HILDA** need her to confirm.
- The legal points are research, not legal advice. Each one needs the attorney (TIA milestone M0) to confirm.
- I could not open HPCSA's own telehealth booklet (Booklet 10, revised Dec 2021) because the site blocks automated reading. The telehealth points come from a peer-reviewed summary of it (Rabe, SA Family Practice, June 2022). Confidence: medium until someone reads the booklet itself.

---

## 1. Who can be a moderator
- **R1.1** Four kinds of people can moderate: community health care workers (CHWs), social workers, volunteers, and existing moderators.
- **R1.2** Every moderator gives ID and is screened before getting moderator powers. They get the same limited "pending" state experts already have.
- **R1.3** Social workers are checked against the SACSSP public register. The SACSSP "Find a Professional" search takes a first name or surname.
- **ASK HILDA:** what proof a CHW carries. I have not checked whether CHWs have a statutory register.

## 2. Professionals
- **R2.1** Add **psychiatrist** as an expert type.
- **R2.2** Professionals enter their SA ID number and HPCSA number. A person checks both before approval, as already decided: no automatic approval, ever.
- **R2.3** Availability is a hybrid of two independent choices:
  - **When:** "switch on when free" (flexible), a fixed weekly schedule, or both.
  - **Price:** each slot is either free (pro bono) or paid.
- **R2.4** No-shows by practitioners have two consequences:
  - fewer bookings (they drop lower in the list, and the rule is shown to them);
  - a money penalty.
  - The money penalty stays **pending** until payments exist and the practitioner contract allows it (see §5).

## 3. Grootman (the big-brother mentors)
- **R3.1** Rename the big-brother mentor role to **Grootman** everywhere. The prototype already has a "My grootman" screen (A25), so this mostly means making the name consistent. The Dictionary of South African English defines it as slang for "a term of respect for an older man or a leader" and "an older brother".
- **R3.2** Grootmen are screened (ID and checks) and must finish training before they can be paired with a man.
- **ASK translators:** whether "Grootman" stays as-is in all five languages.

## 4. Groups → "Inner circles"
- **R4.1** Hilda's "groups" are the prototype's **Rooms**. Rename them to **Inner circles** everywhere. Support groups stay inside them.
- **R4.2** "Join an inner circle" and "Start one" sit at the top of Home.
- **R4.3** Men, moderators and experts can all request a new inner circle. **Every request needs moderator approval** before it goes live.
- **ASK translators:** "Inner circles" in all five languages.

## 4a. Navigation (decided 29 Sept, after Hilda's comment that "the way everything integrated did not make sense")
**What the prototype does today** (checked in the Netlify prototype's code, `index.html`):
- **Tabs:** Majita · Rooms · Inbox · You · Help.
- **Find an expert, My grootman, the map, Saved and Settings** can only be reached from the **You** tab.
- **Learn** can be reached from Home and You, but it has no tab.
- **There are no webinar screens at all.**
- So the main services are hidden inside a personal profile. That is the most likely reason the whole didn't make sense to her. *Inference, not confirmed by Hilda.*

**The new footer (5 tabs, Uchirai's final choice, 29 Sept):** Majita · Better Man · Indaba · You · Help.
- **Tab count:** Google's Material Components docs say "Navigation bars can have three to five destinations", and Android's own bottom bar "does not support more than 5 menu items". 5 is the maximum.
- **Majita** (home):
  - "Join an inner circle / Start one" at the top.
  - Feed below.
  - Header: search, notifications, and an **Inbox** envelope with an unread dot.
- **Better Man:** courses and lessons. The existing Learn and Lesson screens move here.
- **Indaba:** the new live and recorded audio webinar hub, with optional video.
  - "Indaba" is a common South African word for a gathering or discussion. Translators must confirm it works in all five languages; the same goes for "Better Man".
- **You:** profile, map, Saved, Settings, Privacy centre, plus a link to **Inbox**, so Inbox can be reached from both Majita and You.
- **Help** stays the fixed fifth tab, with the crisis numbers first and one tap away. Below them:
  - **Talk to a professional:** find an expert, book, or join the online queue.
  - **My grootman.**
  - The crisis card file itself is not touched, and "help in ≤3 taps" must still pass.

## 4b. Cohesion between screens and roles (Hilda's main critique)
**What the prototype does today** (checked in the Netlify prototype's code, 29 Sept; high confidence on each point):
1. **Booking is a dead end.** "Confirm session" on *Book a session* (A24) has no action. A booked session never shows up anywhere, on the expert's side or the man's.
2. **The crisis route never reaches a person.** Crisis routing from the composer and from a DM only opens the Help screen. No crisis ticket reaches the expert or moderator queue, and the prototype has no claim logic. The Master Decision Record specifies that tickets are broadcast to on-call experts, first to claim.
3. **The moderator side can't be reached from inside the app.** The *Moderator queue* (D2) only opens through the screen index. *Room health* (D1) has a link handler, but no button uses it.
4. **Grootman exists only from the man's side.** *My grootman* opens a DM. There is no grootman role, onboarding or dashboard.
5. **No screens exist for CHWs, social workers or volunteers.**
6. **Services are hidden under You** (see §4a).

**Requirement R4b.1:**
- Every hand-off between roles is designed end to end:
  - who starts it;
  - what the other role sees, and where;
  - what the man is told;
  - what data moves, and under which consent.
- Every screen shows where the man came from and what happens next.

**Next deliverable:** the role-and-hand-off blueprint (the ecosystem map). It comes before the UI redesign.

## 5. Consultations (new feature)
**Decision (Uchirai, 29 Sept):** build it now. Consent and rules that are waiting for clinical or legal sign-off are shown as **pending**, to show the thinking behind them. It runs on made-up data only.

- **R5.1** Men can book a consultation, or join an **online queue** (a virtual walk-in) and see the next free practitioner.
- **R5.2** Calls are audio first, with video optional because of data costs.
  - This **unlocks a locked decision** (media is stickers and emoji only), but **only inside a consultation**.
  - Feed, chat and DMs stay stickers and emoji only.
- **R5.3** MCSA handles the practitioner's admin:
  - scheduling and reminders;
  - intake forms (reason for the visit);
  - consent and records;
  - payments. **Who pays is not decided**, so payments are built but switched off.
- **R5.4** Consent signing:
  - **The practitioner** signs once, when joining, to the MCSA consultation terms and confidentiality.
  - **The man** signs consent at the start of each consultation, and at every other point South African law requires. The attorney and Hilda list those points; until then each one shows as a **pending** consent.
- **R5.5** Identity:
  - The app stays usable **anonymously**.
  - A man gives ID **only for his first consultation**.
  - With his permission, the ID is kept for future consultations. He can opt out and upload it again each time instead.
- **R5.6** A plain "what we collect and who can see it" screen, shown before the first consultation and always reachable afterwards.
- **R5.7** The queue screen keeps the crisis card one tap away and says plainly that a queue is not for emergencies. The crisis path does not change.

**Known conflicts and legal gates:**
- **Records must be kept, even on opt-out.** HPCSA's record-keeping guideline (updated 10 Nov 2022) says a patient's health record is kept for **at least 6 years after it goes dormant**. For patients who are mentally incapacitated, it is kept for their **lifetime**.
  - So opting out can delete the **stored copy of his ID document**.
  - It cannot delete his identity details in the **consultation record** while that retention period runs.
  - The collection screen (R5.6) must say this honestly.
- **Telehealth rules (medium confidence):**
  - A prior doctor-patient relationship is "desirable" but "not a compulsory prerequisite". The relationship starts when the practitioner agrees to treat and the patient consents.
  - The patient's identity is confirmed (name, address, date of birth).
  - The Medical Protection Society recommends practitioners **do not record** consultations. **MCSA will not record calls.**
- **Health information is special personal information under POPIA** (s26–27). This needs the lawful basis confirmed by the attorney before any real use.
- **New dependencies need operator approval (CLAUDE.md §12.3):**
  - a call provider;
  - a payment provider.
  - Claude Code must stop and ask before adding either.
- **Weakening a locked decision needs an operator addendum (CLAUDE.md §12.5).** This applies to R5.2.

## 6. SAMA and SAMATU
- **R6.1** Approach both for three things:
  - recruiting doctors;
  - partnership or endorsement;
  - guidance on contracts.
- **Limit on rates:** the Competition Tribunal found in 2004 that SAMA broke competition law by publishing tariffs, and ordered it to stop. So SAMA **cannot give us a fee list**. Ask instead about contract terms and working conditions.
- **SAMATU** is a separate trade union. The two organisations have been in court against each other (Supreme Court of Appeal, 2023), so approach each one on its own.

## 7. UI ("not fancy enough; not everything made sense")
- **Seen:** the Netlify prototype (39 screens).
- **Goal:** premium and professional, while staying light on data and storage.
- **Stays locked unless Uchirai says otherwise:** white and brown only, flat, no blur, no dark surfaces.
- **ASK HILDA:** which screens or words didn't make sense to her. Without that, the audit below guesses at what confused her.
- **Next step:** a screen-by-screen audit of the 39 screens, then a redesign direction.

## Open questions for Hilda
1. What proof of training or registration does a CHW carry?
2. Besides the start of each consultation, at which points should a man sign consent? (The attorney also checks this against the law.)
3. How big should the no-show money penalty be, and after how many missed sessions?
4. Besides the way the parts connect (fixed by the new navigation in §4a), were there specific screens or words that didn't make sense?
5. Will she introduce us to SAMA or SAMATU, or should we approach them cold?

## Research answers to the open questions (29 Sept 2026)
Research, not legal advice. Questions 4 and 5 can only be answered by Hilda.

**Q1 — What proof does a CHW carry?** *(medium confidence)*
- **No statutory council found.** None of the sources I read shows CHWs registering with a statutory council, the way doctors register with the HPCSA or social workers with the SACSSP. That is not proof no register exists.
- **Qualifications I found on SAQA's register:**
  - "National Certificate: Community Health Work", SAQA ID 64749, NQF 2, HWSETA. Registration period ended 30 June 2023.
  - "Occupational Certificate: Health Promotion Officer", SAQA ID 94597, NQF 3, QCTO. Registration period ended 30 Dec 2025.
- **National training:** CHW Central says the national outreach-team curriculum is 12 months of classroom and practical training.
- **Proposal:** ask CHW moderators for three things, and have a person check them:
  - SA ID;
  - their CHW training certificate;
  - a letter from their employer (provincial health department or NGO).
- How to confirm a certificate with its issuer: **not researched yet**.

**Q2 — When must a man consent?** *(medium-high confidence on the sources; the attorney confirms the final list)*
1. **Start of every consultation:**
   - consent to a telehealth consultation (HPCSA Booklet 10, via Rabe 2022);
   - informed consent to what is proposed (National Health Act s6–7).
   - HPCSA Booklet 4 (Dec 2021) says consent is sought separately for each intervention.
2. **Again when things change.** Booklet 4 says consent is reviewed when:
   - time has passed;
   - his condition changes;
   - the treatment plan changes;
   - new information comes up.
3. **In writing** for:
   - complex procedures with significant risks;
   - investigations where clinical care isn't the main purpose;
   - treatment with consequences for his employment or personal life;
   - **research**. The M3 pilot is research, so it needs written consent.
4. **Before his information goes to anyone else.**
   - NHA s14: disclosure needs his written consent, a court order, a law, or a threat to public health.
   - NHA s15 lets practitioners share information when it is in his interest.
   - Booklet 4 also covers consent to share with another practitioner, and consent to send ICD-10 codes to a medical scheme.
   - **Proposal:** ask every time for referrals, and always ask before anything goes to a sponsor or employer.
5. **Keeping his ID for future consultations.** Optional and withdrawable, as already designed.
6. **Withdrawal:** Booklet 4 says a patient "can change his/her mind about a decision at any time". The consent screens must say so.
7. **Students:** if students are ever present, he must be told and may refuse.
8. **POPIA and MCSA itself:**
   - POPIA s32(1)(a) lets health professionals process health information for treatment and practice admin (Werksmans, 2023).
   - Whether MCSA, as the platform, needs his explicit consent under s27 is for the **attorney**.
   - New POPIA health-information regulations were gazetted 6 March 2026 (Gazette 54268). They list insurers, medical schemes, administrators and similar bodies. I have not checked whether they apply to MCSA.

**Q3 — How big should the no-show penalty be?** *(low confidence on amounts: no South African norm found)*
- **Evidence found:**
  - **Patient side:** the HPCSA lets a doctor charge a patient for a missed appointment only under set conditions. These include cancellation less than 2 hours before a GP appointment, or less than 24 hours before a specialist appointment, and patients must be told at booking.
  - **Provider side:** Rula, a US therapy platform, investigates after **3** provider no-shows. It does not fine providers, but they are not paid for the missed session.
- **Law:**
  - **If practitioners are contractors,** a penalty clause is enforceable, but a court may reduce it if it is "out of proportion to the prejudice suffered" (Conventional Penalties Act 15 of 1962, s3).
  - **If they are employees,** a deduction from pay needs a written agreement. For loss or damage, the employee must be at fault, there must be a fair hearing, the deduction can't exceed the loss, and it can't exceed a quarter of pay (BCEA s34, per Labour Guide).
- **Proposal** (my judgment; Hilda and the attorney decide):
  - Use the HPCSA's 2-hour and 24-hour windows for practitioners too.
  - **1st miss:** warning, and lower in the list for 30 days.
  - **2nd miss within 90 days:** no pay for that session, and the man gets a free rebook.
  - **3rd miss:** booking paused while a person reviews it.
  - No fines beyond the lost fee.

**Q4 — What didn't make sense?** Answered by Uchirai (29 Sept): Hilda felt the whole app ecosystem wasn't thought through enough. She wants more cohesion and integration from screen to screen and from role to role. See §4b.

**Q5 — SAMA and SAMATU introduction.** Only Hilda can say whether she will introduce us. Contact routes if we approach them directly:
- **SAMA:** 012 481 2000, online@samedical.org, Pretoria. The contact form has only member, general and compliment categories, so use "General enquiries".
- **SAMATU:** a trade union for medical practitioners, formed in 1996 under the Labour Relations Act. 012 072 1999, info@samatu.org.za.
- If Hilda is a member of either, an introduction from her will be stronger than a cold email.

**Extra sources for this section:**
- HPCSA Booklet 4, Informed Consent (Dec 2021). https://www.sada.co.za/sites/default/files/content-files/HPCSA/HPCSA%20Ethical%20Guidelines/Booklet_4_Informed_Consent_vDec_2021.pdf
- National Health Act 61 of 2003. https://www.health.gov.za/wp-content/uploads/2021/10/nhrec-train_NationalHealthAct.pdf
- Werksmans, "The legal and ethical processing of healthcare information" (7 June 2023). https://www.werksmans.com/legal-updates-and-opinions/the-legal-and-ethical-processing-of-healthcare-information/
- Labour Guide on the 2026 POPIA health regulations (10 Mar 2026). https://labourguide.co.za/general/new-popia-regulations-on-the-processing-of-health-information-what-employers-must-know
- HPCSA, "Cancellations and no-shows" (2 Oct 2018). https://www.hpcsa-blogs.co.za/cancellations-and-no-shows/
- Rula provider no-show policy. https://therapistsupport.rula.com/hc/en-us/articles/22347633267867-Appointment-No-Shows-and-Late-Cancellations-Policy
- Conventional Penalties Act 15 of 1962. https://www.justice.gov.za/legislation/acts/1962-015.pdf
- Labour Guide on BCEA s34 deductions. https://labourguide.co.za/general/employer-deductions-from-employee-remuneration
- SAQA IDs 64749 and 94597. https://regqs.saqa.org.za/viewQualification.php?id=64749 · https://regqs.saqa.org.za/viewQualification.php?id=94597
- CHW Central, WBPHCOT. https://chwcentral.org/ward-based-primary-health-care-outreach-teams-in-south-africa/
- SAMA contact. https://samedical.org/contact-us/ · SAMATU. https://samatu.org.za/

## Sources
- Rabe M. "Telehealth in South Africa: A guide for healthcare practitioners in primary care." SA Family Practice, 28 June 2022. https://safpj.co.za/index.php/safpj/article/view/5533/7413
- HPCSA, "Guidelines on patient recordkeeping" (updated 10 Nov 2022). https://www.hpcsa-blogs.co.za/guidelines-on-patient-recordkeeping/
- SACSSP "Find a Professional". https://www.sacssp.co.za/find-professional
- Competition Commission v SAMA (2004), summary. https://www.globalhealthrights.org/competition-commission-v-south-african-medical-association/
- SAMATU v SAMA (SCA 2023). https://www.saflii.org/za/cases/ZASCA/2023/71.html
- Dictionary of South African English, "grootman". https://dsae.co.za/entry/grootman/e02823
- Material Components for Android, BottomNavigation docs. https://github.com/material-components/material-components-android/blob/master/docs/components/BottomNavigation.md
