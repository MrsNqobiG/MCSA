# MCSA: every open question for you (v1, 3 Oct 2026)

**How to answer:** reply with the number and your answer, e.g. "Q3: b", "Q12: yes". Skip any you want to leave open.

**Limitations first:**
- **Sources:** compiled from this chat and the open-decision sections of the project docs (named after each question).
- **Section K items lost their exact wording.** The earlier part of this chat was compacted, so I can't recover the original answer options. I've described them from my notes rather than invent the options. Tell me which you want me to re-ask in full.
- **Not included:** questions only a lawyer or clinician can answer (marked ⟦LAWYER⟧/⟦CLINICIAN⟧ in the specs). Those wait for H1/H2 in the master plan.
- **Excluded as already answered:** TRL 4; AI with human sign-off on the POPIA condition; staff timeouts; passkeys; two admins with no clinical access; the clinical lead; ChatGPT Plus and Mobbin; the R1m budget; approved dev tools.

---

## A. Competition: urgent (eligibility and the demo)
1. **Who is the named Applicant on our entry?** MCSA as a company, CPUT, or another institution? *(T&Cs s4.7)*
2. **Who is the named Applicant on your partner's separate entry?** If it's the same university as ours, s4.7 may count it as one Applicant with two entries. *(T&Cs s4.7)*
3. **Which primary track did the submitted entry choose?** 1 Devices, 2 AI triage, or 3 Secure workflow and referral? *(Guidelines doc, open Q1)*
4. **Do you know the shortlist date and the presentation format?** If not, shall I draft the email to info@satechchallenge.co.za (rubric, shortlist date, format and length, live demo allowed, the s4.7 question)? You send it.
5. **Adopt the new 8-step demo** to replace the Win Plan's 7-step one? *(Strategy reply)*
6. **Freeze new features** until the demo set is built and rehearsed? *(Strategy reply; my recommendation is yes)*
7. **Update the Win Plan and master plan** in the project to match? *(Strategy reply)*

## B. Starting the build
8. **Start writing Claude Code briefs one at a time**, beginning with S1 (types) and the missing F-009 brief (lost help requests)? *(Master plan §5)*
9. **Send the staff-privilege Claude Code brief?** (Offered earlier; waiting for your go.)
10. **Run the security hardening brief** (WP-1 to WP-8, including F-010) in the master-plan order? *(Hardening brief)*
11. **Before pro records exist, what does "Request access" show?** (a) data the man created himself (check-ins, bookings), clearly labelled; or (b) build pro records first, delaying that demo. *(Master plan §5)*

## C. Crisis path and "May we help you?"
12. **Tickets he didn't ask for** (heavy check-in or moderator): wait for his "yes" before a pro contacts him? *(May-we-help reply)*
13. **After "No thanks", caring check-ins only if he agreed to them beforehand?** *(May-we-help reply)*
14. **Write the "May we help you?" spec**, add F-011 (no channel to reach the man), and draft the research protocol for the CPUT ethics application? *(May-we-help reply)*
15. **Distress-queue access for pros:** I took your "Yes" to mean "yes, as now". Did you instead mean "only on a rota"? *(Staff privilege doc §6)*

## D. Permission Layer *(spec §12)*
16. **Product name** for the white-label layer?
17. **Request expiry 72 hours, and 30 days before re-asking after a "no"?** OK, or other numbers?
18. **May pros message men** in a care relationship who allowed it? This would change the shipped rule "an expert never initiates". *(Also Pro spec decision 1)*
19. **Approve pre-agreed check-ins for the MCSA team**, subject to a clinician's wording? (Fixes F-008's "invite".)
20. **No marketing messages to men at all.** Agree?
21. **Identified pro-to-pro consults only with the man's permission**, never through the Health Act's "in his interest" route without asking? *(Pro comms reply)*

## E. AI showcase *(AI showcase reply)*
22. **Make "Verified Consult"** (AI drafts, code checks, pro signs) the AI showcase, replacing S34?
23. **Name:** keep "Verified Consult", or another name?
24. **Write its spec and first brief** (the checker on synthetic transcripts, no AI provider needed)?

## F. Billing and admin
25. **Payments for the pilot:** turn on, or design now and keep off? *(Pro comms reply)*
26. **Add the billing track to the master plan** after the competition: checker, then switching-house partner, then AI rejection desk? *(NAPPI reply)*
27. **For the competition, billing as a roadmap slide only?** *(NAPPI reply)*
28. **Shall I draft questions for the switching houses** (Healthbridge, MediSwitch) for you to send? *(NAPPI reply)*
29. **Fold the admin-convenience features into the master plan**, and draft questions for a 20-minute walk-through with Hilda? *(Admin reply)*
30. **Language of the pro interface:** English only, or all five? *(Pro spec decision 2)*
31. **How often to re-check pros' registration:** yearly, or on another schedule? *(Pro spec decision 7)*
32. **Can the man read, correct or refuse his transcript and summary?** My recommendation: yes, with correction requests logged. *(Pro spec decision 12)*
33. **Discard consultation audio straight after transcription?** My recommendation: yes. *(Pro spec decision 13)*
34. **Call relay (TURN) server for consultations:** self-host in Johannesburg, or use a vendor? *(Pro spec decision 4; §12.2/§12.3)*
35. **Live captions during consultations:** on-device only, an in-country provider, or none? Also needs the lawyer. *(Pro spec decision 5)*

## G. Moderators *(Moderator spec)*
36. **Sanction ladder** (warn, mute, suspend, remove) and how long each lasts?
37. **Approve the staff-trust screens ST1–ST7?**
38. **Publish moderation numbers** publicly, or only to funders?
39. **Paid or volunteer moderators?** (Still undecided.)

## H. Grootman *(Grootman spec)*
40. **Keep the grootman AI to metadata only** (Decision Record line 507: "No AI processing of any of it")? My recommendation: keep it.
41. **Approve the bigbro proposal** (CLAUDE.md §12.6), with coordinator matching, voice calls, group sessions and no in-person meetups?
42. **Who is the mentor team:** the moderators, or a separate coordinator role?
43. **Mentees per grootman** (proposed 3), and the supervisor ratio?
44. **May a grootman message first** inside an active pairing?

## I. Long-term strategy
45. **Accept "Bloomberg-style intelligence, without the ad-tech"** as the vision? *(Intelligence strategy §9)*
46. **A separate entity or data trust** to hold the future intelligence business? *(§9)*
47. **First intelligence product:** sponsor dashboards, or the public "State of SA Men" report? *(§9)*
48. **Fold the future-proofing items (§6) into backend spec B12** now? *(§9)*
49. **Keep pharma out as a buyer** until legal and ethics review? *(§9)*
50. **Open-source the non-secret core** (the Health Kit), Android-style? *(Brainstorm §4)*
51. **First Care Circle use case:** GP plus psychologist, social worker plus grootman coordinator, or other? *(Brainstorm §4)*
52. **What's shareable by default:** summaries only, or full notes if he agrees? And should "private process notes" be locked for good? *(Brainstorm §4)*
53. **Alliance partners** you'd want (e.g. CPUT, SADAG, SAMA, NGOs, a scheme)? *(Brainstorm §4)*

## J. Tech, security and funding
54. **Upgrade TypeScript 6 to 7** now, or later? *(Backend spec)*
55. **Pooler and key-management choices** (kept portable between hosts)? *(Backend spec)*
56. **Pen test budget:** any reply to your form yet? *(Backend spec, pending)*
57. **Adopt a vulnerability disclosure policy** and patch timelines? *(Backend spec)*
58. **TIA pre-seed (closed 1 Oct):** did Halimah confirm whether the revised budget was accepted, and whether personnel costs are eligible? *(TIA draft v4)*
59. **Invention disclosure facts only you hold:** your city, the "reduced to practice" date, and everyone you've told about the innovation. *(Invention disclosure doc)*

## K. Earlier questions whose exact wording was lost (please confirm or ask me to re-pose)
60. **SAHPRA wording fixes:** you were offered options A, B and C for rewording "triage" and "decision support" so the app stays outside the medical-device rules. Which did you choose?
61. **Linux accessibility tools:** adopt Orca and TalkBack testing, and eSpeak NG voices?
62. **API pricing decisions:** the WhatsApp bot, payments, and the phone-line (PSTN) fallback for failed calls. Go ahead with any?
