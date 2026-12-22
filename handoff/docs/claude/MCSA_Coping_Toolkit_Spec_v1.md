# MCSA — Coping Toolkit: build spec (v1, 24 Oct 2026)

Status: **BUILD SPEC.** Nothing here is built. It lives in **Better Man → Tools**, beside My plans, Journal and Courses. Every evidence claim below comes from a source I opened on 24 Oct 2026. Anything I couldn't open is marked **not checked**.

## 0. Limits, stated first
- **Framing (decided 24 Oct):** tools are offered as wellbeing skills, organised by **need in plain words** ("low mood", "worry", "can't switch off"), not by diagnosis. UK MHRA guidance (rev. 29 Jul 2026) treats interactive software aimed at diagnosable conditions as likely a medical device. Condition programmes come later, guided by pros, after a regulatory adviser has looked at SAHPRA's rules.
- **Copy says "evidence-based" or "common practice", never "proven".** Each tool shows its evidence level honestly. Most effects are small to moderate, and several studies are small.
- **Content is ours**, written or reviewed by a clinician. Nothing is copied from other apps. Licences are obtained for any copyrighted material.
- **No AI.** Rules only (AI is off until legally cleared).
- No clinician has reviewed this spec yet.

## 1. The tools
Evidence levels used on each tool's info sheet:
- **Strong:** a meta-analysis of trials with a moderate-to-large effect.
- **Moderate:** a meta-analysis with a small-to-moderate effect, or a mixed-quality review.
- **Early:** small or single trials.
- **Common practice:** widely used, with no trial found.

| # | Tool | Need it serves | How it works in the app | Evidence (opened 24 Oct) | Level |
|---|---|---|---|---|---|
| T1 | **Box breathing** (4-4-4-4) | A stressful moment | A square traced slowly: in 4, hold 4, out 4, hold 4. Choice of 1, 3 or 5 minutes | Breathwork meta-analysis, 12 RCTs, 785 people: stress g = −0.35, anxiety g = −0.32, mood g = −0.40; most studies at moderate risk of bias ([Fincham 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC9828383/)). Box breathing was one arm of a 108-person, 28-day RCT where all arms lowered anxiety ([Balban 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947)) | Moderate |
| T2 | **Cyclic sighing** (two inhales, long exhale) | Lifting mood, settling quickly | Two short rising cues, one long falling cue; 5 minutes is the dose that was studied | The best mood result in Balban 2023 (exploratory, small arms) | Early |
| T3 | **Plan one thing that matters** (behavioural activation) | Low mood, low energy | Pick one small valued activity, schedule it, tick it off. Becomes a Plan step (links to Plans and reminders) | 26 RCTs, 1,524 people: SMD −0.74 vs controls for depression ([Ekers 2014](https://pubmed.ncbi.nlm.nih.gov/24936656/)) | Strong |
| T4 | **Move** (walk or jog logger) | Low mood, stress | A walk or jog as a Plan step or crew challenge; distance optional, no location stored | Network meta-analysis, 218 studies, 14,170 people: walking or jogging g ≈ −0.62 for depression, **low certainty** ([Noetel 2024, BMJ](https://fisiologiadelejercicio.com/wp-content/uploads/2024/06/Effect-of-exercise-for-depression.pdf)) | Moderate |
| T5 | **Worry time** (postponement) | Worry that won't stop | Park a worry in one tap and get a set "worry time" later (his choice of time); at worry time, review the parked worries | RCT, 82 adults: lower worry in people with generalised anxiety vs waitlist; gains held at 4 weeks ([Krzikalla 2024](https://cpe.psychopen.eu/index.php/cpe/article/view/12741)) | Early |
| T6 | **Muscle relaxation** (progressive) | Tension, can't switch off | Guided audio, tense and release by body area; read-aloud text version | Systematic review, 46 studies, >3,402 adults: effective for stress, anxiety and depression; less consistent in general populations ([Khir 2024](https://dovepress.com/efficacy-of-progressive-muscle-relaxation-in-adults-for-stress-anxiety-peer-reviewed-fulltext-article-PRBM)) | Moderate |
| T7 | **Problem-solving steps** | Stuck, overwhelmed by a problem | Define it → options → pick one → first step → becomes a Plan | Meta-analysis, 13 studies, 1,133 people: ES 0.34 (fixed) / 0.83 (random) for depression ([Cuijpers 2007](https://research.vu.nl/en/publications/problem-solving-therapies-for-depression-a-meta-analysis/)) | Moderate |
| T8 | **Grounding** (5-4-3-2-1 senses) | Overwhelm in the moment | Name 5 things you see, 4 you feel … in five calm steps | **No trial found** in my search (only practice articles) | Common practice |
| T9 | **WOOP + if–then** (guided goal journal) | Reaching a goal | Wish → Outcome → Obstacle → Plan → "If ___, then I ___" (decided 24 Oct) | MCII g = 0.34, with publication bias ([Wang 2021](https://www.frontiersin.org/articles/10.3389/fpsyg.2021.565202/full)); if–then plans d = .65, 94 studies (Gollwitzer & Sheeran 2006, [NCI](https://cancercontrol.cancer.gov/brp/constructs/implementation_intentions/goal_intent_attain.pdf)) | Moderate |
| T10 | **Weekly gratitude prompt** (optional, in the guided journal) | Wellbeing | One line a week | One RCT (217 people): improved wellbeing, but **not** depression or anxiety vs an active control ([Springer RCT](https://link.springer.com/article/10.1007/s10902-020-00261-5)). The meta-analyses were not opened | Early (wellbeing only) |
| T11 | **Sleep wind-down** | Can't sleep | **Not specified yet**: digital CBT for insomnia sources didn't load | **Not checked** | — |

**Left out on purpose:**
- **Fast or forced breathing** (cyclic hyperventilation with retention, also a Balban arm): dizziness risk, and not suited to men with epilepsy.
- **Coping by physical discomfort** (ice, cold water, snapping bands): these can reinforce self-harm patterns.
- **Long breath-holds.**

## 2. How every tool behaves (the shared shell)
- **Calm by default:** the white + brown tokens, slow motion. With reduced motion or battery saver, a static count and words replace the animation. **Nothing ever flashes** (WCAG 2.3.1).
- **Senses:** optional soft sound and haptic cues, off on calm screen. Read-aloud in all five languages.
- **Always an exit and Help:** "Stop" is always visible. Help is always one tap away. Breathing tools say "If you feel dizzy, stop and breathe normally."
- **Works offline;** the audio is cached in Offline-ready mode.
- **Short:** 1 to 5 minutes. He picks the length.
- **Afterwards:** an optional "How do you feel now?" (1–5) saved on his phone. It feeds his own insights (intelligence layer), and his pro sees it only with his consent (decided 24 Oct).
- **Info sheet:** what it is, how to do it, the evidence level with its source, and "not a replacement for help".

## 2b. After a tool: follow-up and a route to a pro (operator, 24 Oct)
- **Three short questions, one at a time** (each appears after the last is answered; Skip is always one tap):
  1. "Did that help?": Yes · A bit · Not really;
  2. "How do you feel now?" (1–5);
  3. an optional short note.
- **Offer to book a pro only when it would help.** Rules from his own answers and actions, worked out on his phone:
  - when he says "Not really", rates himself low (threshold OPEN), or has used tools often this week (count OPEN);
  - at most once a day;
  - "Not now" is as prominent as "Book";
  - a free session says "Free to you";
  - the booking is pre-filled, one tap.
- **After "Breathe with me" on the heaviest-face help card, he is offered Help, not a booking:** "Want to talk to someone now?" → an on-call counsellor request, his Net, the verified numbers. A booking is offered later, never in that moment.
- **How the answers are used:**
  - his own insights, on his phone;
  - **his pro**, in his record, **only with his consent**;
  - **group totals per tool** (cells under 10 hidden) to improve or drop tools, under the research consent tiers.

## 3. Where tools appear (good host)
- **Better Man → Tools:** all tools, grouped by need.
- **After a check-in:** "Want to talk about it?" also offers one tool that matches the need he tapped. On the heaviest face, Help comes first.
- **Plans:** T3, T4, T7 and T9 create or feed Plans. Pros and grootmen can add a tool as a task step (grootmen: non-clinical tools only).
- **The Today card** can show "your 2-minute reset" if he set one as a daily step.

## 4. For judges
- **Every tool is labelled with its evidence level and source.** That's an honest claim judges can check for themselves.
- **The demo:** on the offline phone, open a check-in → "Want to talk about it?" → box breathing with no signal → "How do you feel now?" → it is saved on the phone.

## 5. Operator decisions (24 Oct)
- **Coping tools earn no Man Power**, because help is never a game. A confirmed **Plan step** that uses a tool (e.g. "walk 3 times this week") earns as usual.
- **The heaviest-face help card gets "Breathe with me (2 min)"**, below the numbers and his Net, never in front of them. One tap; works offline.
- **Grounding (T8) is included**, labelled "common practice", with clinician sign-off before release.
- **Next needs to research:** sleep, anger and frustration, loneliness, focus (ADHD/ADD-friendly), more for low mood, autism support, and body image (body dysmorphia). In progress.

## 6. Earlier open questions (now answered above)
1. **Do coping tools earn Man Power?** My view: no, because doing a breathing exercise isn't a verified real-life action, and rewarding coping in distress makes help a game. A **Plan step** that uses a tool (e.g. "walk 3 times this week", confirmed) earns as usual.
2. **Should the help card for the heaviest face also offer "Breathe with me (2 min)"?** It would sit below the numbers and his Net, never in front of them.
3. **Grounding (T8):** include it as "common practice" with clinician sign-off, or wait for evidence?
4. **Sleep (T11):** I'll check the digital CBT for insomnia evidence before specifying it.
5. **More needs to research:** anger and frustration, loneliness, focus (ADHD-friendly), urges. **Not checked yet.**

## 7. More needs, researched 24 Oct (summary)
**Limits:**
- Three research helpers did this work. Their full evidence notes, with sources, are in Appendices A–C.
- They opened every source they cite, but several pages came through a summarising tool, and PubMed Central blocked direct reading. **Check each figure against its source before it appears in public or funding copy.**
- None of the studies were run in South Africa or with men only.

| Need | Tool (plain name) | Level | Key safety or framing note |
|---|---|---|---|
| Sleep | Full sleep course (digital CBT for insomnia) | Strong | Unguided apps may work less well than guided ones |
| Sleep | Sleep window (sleep restriction) | Moderate | **Pro-guided only, after screening.** Sources exclude or caution epilepsy, bipolar disorder, psychosis, shift work, untreated sleep apnoea, pregnancy, fall risk, professional drivers and safety-critical jobs |
| Sleep | Bed-is-for-sleep rules (stimulus control) | Moderate | |
| Sleep | Sleep hygiene tips | Common practice | Guidelines advise against offering them **alone** |
| Anger | Cool-down breathing and relaxation; rethinking the trigger; mindfulness | Moderate | |
| Anger | Short online anger course | Early | |
| Anger | Time-out | Common practice | **One study documents men misusing time-out to control partners.** Needs GBV-aware wording and clinician sign-off |
| Anger | Myth-buster: venting doesn't reduce anger | Evidence card | |
| Loneliness | Lonely-thinking traps (CBT self-help) | Moderate (small self-guided effect) | |
| Loneliness | Crew group programme (social-identity style) | Moderate for group formats | Fits crews and huddles |
| Loneliness | Peer check-in calls | Early | Fits grootmen and crews |
| Loneliness | AI companions | Not established | **Not offered** |
| Focus | Organisation and planning skills (CBT-based) | Moderate (mostly therapist-led) | Self-guided version Early |
| Focus | If–then plans | Moderate in general; Early for ADHD traits | Already in Plans |
| Focus | SMS reminders alone | Didn't help in one trial | Reminders support plans; they aren't the tool |
| Low mood | Self-guided CBT course with reminders | Strong (small effects) | |
| Low mood | Thought records; self-compassion; short mindfulness audio | Moderate | About 8% report adverse effects from mindfulness; say so |
| Low mood | Relaxation as the main low-mood tool | **Caution** | One large analysis suggests it may slightly worsen depression; keep it for stress and tension |
| Autistic adults | Sensory overload plan; routine and visual planner; burnout-aware pacing | Common practice (autistic-led research) | Accommodation, not treatment; fits the neurodiversity settings |
| Autistic adults | Adapted CBT or mindfulness; body-signal training | Moderate or Early | **Pro-guided only** |
| Body image | Writing about what your body can do; media literacy | Early for men | |
| Body image | CBT for body dysmorphia or muscle dysmorphia | Moderate (mostly women) | **Pro-guided only.** The app informs and refers |
| Body image | Steroid information and referral | Safety | Non-judgemental; a Danish study found 2.81 times the death rate in steroid users |

**Adopted by the operator, 24 Oct (all four):**
- add the sleep course without the sleep window, with the sleep window available only through a pro;
- add the anger tools, with time-out written GBV-aware;
- loneliness and focus tools plug into crews, grootmen and Plans;
- autism supports join the neurodiversity settings;
- body-image work is mostly inform and refer, plus two light self-help tools.


---

## Appendix A (research helper notes, unedited: `evidence_sleep_anger.md`)

# Evidence: self-help coping tools for sleep and for anger (MCSA)

Compiled 2026-10-24. Framing: these are wellbeing skills offered by need, not treatment for a diagnosis.

## Read this first: limitations

- **Pages were read through a fetch tool that summarises them.** Each figure below comes from a page I opened, not from a search snippet. But a small model extracted the text, so I did not read the raw text myself. Check any figure that will go into public copy or a funding document against the original paper.
- **Blocked pages.** PubMed, PMC and NCBI Bookshelf returned a captcha every time. ScienceDirect, nature.com and link.springer.com also failed. Where I could, I used another copy of the same paper: an institutional repository, a journal-hosted supplement, or the author's PDF. The "Not checked" list is at the end.
- **Fit to the population is uncertain.** None of the sources below was run in South Africa. Some samples are mostly women (HABIT: 76.2% female) or students (OASIS). The authors of the anger meta-analysis say its samples were mostly from WEIRD (Western, educated, industrialised, rich, democratic) societies. How well the results carry over to South African men is **unknown**.
- **These are not certainty ratings.** The evidence levels below are my reading of the sources. Only the CBT-I component network meta-analysis (Furukawa 2024) and the guidelines give certainty statements. The anger meta-analyses report no GRADE rating.

---

## PART 1: SLEEP

### S1. Full digital CBT-I programme (structured multi-week course)
**In the app:** a guided course of about 6 weekly sessions. It combines a sleep diary, a sleep schedule, stimulus control, work on unhelpful sleep thoughts, and wind-down. Each component is a skill (S2 to S6), packaged as one course.

**Evidence**
- **Lee S, Oh JW, Park KM, Lee S, Lee E (2023).** *Digital cognitive behavioral therapy for insomnia on depression and anxiety: a systematic review and meta-analysis.* npj Digital Medicine 6. https://doaj.org/article/3799fbd4355743ee86834558021ab652
  - 22 RCTs of adults with insomnia. Effect on sleep: SMD = −0.76 (95% CI −0.95 to −0.57), k = 22. Depression: SMD = −0.42 (−0.56 to −0.28), k = 21. Anxiety: SMD = −0.29 (−0.40 to −0.19), k = 18.
  - Higher adherence was linked to larger effects. Fully automated versions (no human therapist) also had significant effects.
- **Freeman D et al. (2017).** *The effects of improving sleep on mental health (OASIS): a randomised controlled trial with mediation analysis.* Lancet Psychiatry 4(10):749–758. doi:10.1016/S2215-0366(17)30328-0. https://eprints.gla.ac.uk/148519
  - 3,755 students at 26 UK universities, randomised to digital CBT-I or usual care.
  - Insomnia at 10 weeks: adjusted difference 4.78 (95% CI 4.29 to 5.26), Cohen's d = 1.11.
  - Paranoia d = 0.19. Hallucinations d = 0.24.
  - "No adverse events were reported."
- **Espie CA et al. (2019).** *Effect of digital CBT for insomnia on health, psychological well-being, and sleep-related quality of life: a randomized clinical trial.* JAMA Psychiatry 76(1):21–30. https://eprints.lse.ac.uk/90278/
  - 1,711 participants, dCBT vs sleep hygiene education.
  - Week 24 adjusted differences: functional health 1.76 (1.22 to 2.30); psychological well-being 2.95 (2.13 to 3.76); sleep-related quality of life −18.72 (−22.04 to −15.41).
  - Better insomnia mediated 45.5% to 84.0% of these effects.
- **Seyffert M et al. (2016).** *Internet-delivered cognitive behavioral therapy to treat insomnia: a systematic review and meta-analysis.* PLoS ONE. https://research-repository.griffith.edu.au/items/2b19a21a-767d-48df-98cd-ca0df9de15fc
  - Insomnia Severity Index (ISI) −4.3 points (95% CI −7.1 to −1.5) vs control.
  - Sleep efficiency +7.2% (5.1% to 9.3%). Total sleep time +20 minutes.
  - No significant difference between internet-delivered and in-person CBT-I.
- **Guidelines**
  - **AASM 2021** (J Clin Sleep Med, https://read.qxmd.com/doi/10.5664/jcsm.8986): multicomponent CBT-I is a **STRONG** recommendation.
  - **European Insomnia Guideline 2023** (Riemann et al., J Sleep Res, https://pure.uva.nl/ws/files/260029353/Journal_of_Sleep_Research_-_2023_-_Riemann_-_The_European_Insomnia_Guideline.pdf): CBT-I is first-line, "either applied in-person or digitally (A)". The guideline says digital delivery should "preferably" be guided.
  - **NICE HTG624** (20 May 2022), on one specific product (Sleepio): recommended in primary care as a cost-saving option. 12 RCTs among 28 studies. Drop-out ranged from 11.2% to 61.6%. "Very few adverse events and no serious adverse events." https://www.nice.org.uk/guidance/htg624/resources/sleepio-to-treat-insomnia-and-insomnia-symptoms-pdf-1809598465604293
- **Caveat on unguided apps.** Hwang et al. (2025, npj Digital Medicine; 29 RCTs, 9,475 participants) report that fully automated dCBT-I was "less effective than therapist-assisted CBT-I". The authors favour a hybrid model. I read only the abstract (DOAJ: https://doaj.org/article/dbfe6bf435d7445faee348235881cbea); the effect sizes are **not checked**.

**Evidence level:** **Strong** (several meta-analyses, very large RCTs, top guideline grades).

**Safety notes**
- The package includes sleep restriction, so the S2 safety gate applies to the whole course.
- The NICE guidance on Sleepio says to do a medical assessment first for higher-risk groups, such as pregnancy or comorbidities. It also notes that Sleepio may delay more appropriate treatment for someone whose sleep problem has an underlying cause.
- The Sleepstation instructions for use (UK NHS, v2.2) say the programme is "not intended for use in individuals with active suicidal thoughts or behaviour" and that it "does not include crisis or emergency support". For MCSA, the sleep course therefore needs a clear hand-off to the crisis path. https://www.sleepstation.org.uk/wp-content/uploads/2026/02/Sleepstation_CBTi_UK_NHS_Instructions_for_use_v2.2.pdf

---

### S2. Sleep scheduling / sleep restriction ("sleep window")
**In the app:** the user logs a sleep diary for about a week. The app sets a fixed wake time and a shorter time in bed based on the diary. It widens the window each week when sleep efficiency improves.

**Evidence**
- **Furukawa Y et al. (2024).** *Components of CBT-I: a systematic review and component network meta-analysis.* JAMA Psychiatry. https://boris.unibe.ch/191753/8/Furukawa_JAMAPsychiatry_2024.pdf
  - 241 trials, 31,452 adults. Outcome: remission.
  - Sleep restriction: incremental odds ratio (iOR) 1.49 (95% CI 1.04 to 2.13).
  - Certainty: "moderate to low overall".
  - Risk of bias: 9% of trials low, 56% some concerns, 35% high.
- **Kyle SD et al. (2023), HABIT trial.** Lancet 402:975–987. doi:10.1016/S0140-6736(23)00683-9. Pages: https://ora.ox.ac.uk/objects/uuid:6d4e612c-eb30-43cc-b652-68b3126a8d40 and the full PDF at https://www.binasss.sa.cr/set23/50.pdf
  - 642 adults from 35 English general practices. Sleep restriction was delivered by a **nurse** in four brief weekly sessions, compared with sleep hygiene.
  - ISI adjusted differences: −3.88 (−4.66 to −3.10) at 3 months, d = −0.95; −3.05 (−3.83 to −2.28) at 6 months, d = −0.74; −2.96 (−3.75 to −2.16) at 12 months, d = −0.72.
  - Serious adverse events: 8 in each group, none judged related to the intervention. There was "no evidence of differences" in predefined adverse events (falls, accidents, near-miss driving incidents, falling asleep while driving).
  - Participants were 76.2% female, mean age 55.4.
- **AASM 2021:** sleep restriction as a single component is **CONDITIONAL**. The AAFP summary (Arnold 2022) calls the evidence for sleep restriction alone "low-quality". https://www.aafp.org/pubs/afp/issues/2022/0100/p97.html

**Evidence level:** **Moderate** for efficacy. The evidence that it is safe to self-administer without screening is **weaker**: the largest trial used nurse delivery and screened people out.

**Safety notes (from the sources)**
- **HABIT exclusions:** "dementia or mild cognitive impairment; epilepsy, schizophrenia, or bipolar disorder"; "night, evening, early morning, or rotating shift work"; pregnancy or planning pregnancy; other sleep disorders such as sleep apnoea or narcolepsy. Session 1 "advised on management of daytime sleepiness (including implications for driving)."
- **AAFP/AASM summary:** sleep restriction "should be avoided in patients with high-risk occupations or with increased risk of mania or seizures." Harms include "transient increased daytime sleepiness and reduced concentration."
- **European guideline 2023:** contraindications include "any kind of epilepsy and conditions that might be aggravated by sleep loss". It calls for "initial assessment for suitability and ongoing reviews of sleepiness", and says to review the effect on driving. It does **not** list bipolar disorder as a contraindication. It says the evidence for CBT-I in comorbid bipolar disorder is insufficient.
- **Kyle SD et al. (2014), Sleep 37(2):229–237.** https://eprints.gla.ac.uk/93153
  - 16 adults, no control group.
  - In the first weeks of sleep restriction, measured total sleep time fell by 91, 78 and 69 minutes on nights 1, 8 and 22.
  - Vigilance lapses and Epworth sleepiness rose in the acute phase and returned to baseline by 3 months.
- **Sleepio suitability page** (https://info.sleepio.com/suitability):
  - Do not use sleep restriction if daytime sleepiness puts others at risk: "Delivery vehicle or bus drivers", "Operators of heavy machinery", and others.
  - Consult a doctor first if you have "bipolar disorder, schizophrenia, or other psychotic spectrum disorders", "epilepsy or a history of seizures", untreated sleep apnoea, high fall risk, pregnancy, or shift work.
- **Sleepstation instructions for use:**
  - Excludes "Bipolar disorder with previous manic episode", epilepsy or seizures, psychosis, active suicidality, and detox from drugs or alcohol.
  - Advises clinical advice first for PTSD ("symptoms may temporarily worsen during early sleep scheduling") and for safety-critical roles.
  - "Do not drive, operate machinery, or undertake safety-critical work if you feel too sleepy to do so safely."
- **For MCSA:** many South African men drive for work or do shift and safety-critical jobs. Show this skill only behind a screening step, and include a sleepiness and driving warning. A gentler option for unscreened users is a **fixed wake time only**, with no shortened time in bed. This is my suggestion, not a tested intervention.

---

### S3. Stimulus control ("bed is for sleep")
**In the app:** a short set of rules. Go to bed only when sleepy. If you are not asleep after about 15 to 20 minutes, get up and do something calm, then come back. Get up at the same time every day. No screens or work in bed.

**Evidence**
- **Furukawa 2024:** stimulus control iOR 1.43 (95% CI 1.00 to 2.05). The lower bound touches 1.00.
- **AASM 2021:** **CONDITIONAL** as a single component. The AAFP summary says it has "low-quality evidence of increasing remission … without evidence of improving sleep quality".

**Evidence level:** **Moderate**, as part of a package. Weaker on its own.

**Safety notes**
- The European guideline lists stimulus control alongside sleep restriction for the epilepsy contraindication: "any kind of epilepsy and conditions that might be aggravated by sleep loss".
- Fall risk from getting up at night: the Sleepstation instructions say "do not follow this instruction until you have discussed safer alternatives" for at-risk users. Sleepio lists fall-risk factors: age over 65, sleep medications, and physical limitations.

---

### S4. Rethinking sleep worries (cognitive restructuring)
**In the app:** a prompt card. The user catches a thought such as "If I don't sleep tonight, tomorrow is ruined", checks the evidence for it, and writes a more balanced version.

**Evidence**
- **Furukawa 2024:** cognitive restructuring iOR 1.68 (95% CI 1.28 to 2.20), the largest effect of any component.
- **AAFP/AASM:** "The evidence is insufficient for the use of cognitive therapy" **on its own**.

**Evidence level:** **Moderate**, as part of the S1 package. The sources do not support it as a standalone skill.

**Safety notes:** none reported in the sources.

---

### S5. Mindfulness / acceptance for sleep ("third-wave")
**In the app:** a guided audio practice that teaches noticing thoughts without fighting sleep, as part of the course.

**Evidence**
- **Furukawa 2024:** third-wave components iOR 1.49 (95% CI 1.10 to 2.03). They "may be associated with increased dropout".
- **AASM:** mindfulness as a single intervention is listed under "insufficient" evidence.

**Evidence level:** **Moderate**, as part of a package.

**Safety notes:** the sources report no adverse events. The possible higher dropout matters for app engagement.

---

### S6. Wind-down / relaxation before bed (progressive muscle relaxation, breathing, imagery)
**In the app:** 10 to 15 minutes of audio before bed, such as progressive muscle relaxation or slow breathing.

**Evidence (mixed)**
- **AASM 2021:** relaxation as a single component is **CONDITIONAL**. The AAFP summary calls the evidence "low-quality … of increasing sleep quality".
- **European guideline 2023:** "no evidence that one or the other method is superior" across progressive muscle relaxation, autogenic training and imagery.
- **Furukawa 2024:** adding relaxation to a CBT-I package gave iOR 0.81 (95% CI 0.64 to 1.02). The authors call it "potentially counterproductive" for remission. The CI includes 1, and this is an efficacy finding, not a safety one.

**Evidence level:** **Early / mixed.** It is reasonable as an optional comfort skill. The evidence does not support it as a core part of the sleep course.

**Safety notes:** none reported.

---

### S7. Sleep hygiene tips (caffeine, alcohol, light, room)
**In the app:** a short information card that supports the other skills.

**Evidence**
- **Furukawa 2024:** iOR 1.01 (95% CI 0.77 to 1.32), "not essential".
- **AASM 2021:** clinicians should "not use sleep hygiene as a single-component therapy" (**CONDITIONAL**).
- **European guideline 2023:** on its own it "does not constitute an evidence-based treatment".
- In both HABIT and Espie 2019, sleep hygiene was the **control** condition, and the active treatment beat it.

**Evidence level:** **Common practice.** Guidelines advise against offering it alone. Do not present it as the sleep fix.

**Safety notes:** none. The risk is low benefit: users who get only tips may conclude that "sleep help doesn't work".

---

## PART 2: ANGER AND FRUSTRATION

### Main source for A1 to A2 and A6
**Kjærvik SL, Bushman BJ (2024).** *A meta-analytic review of anger management activities that increase or decrease arousal: What fuels or douses rage?* Clinical Psychology Review 109:102414. doi:10.1016/j.cpr.2024.102414. I read the author PDF: https://todayspractitioner.com/wp-content/uploads/2025/03/Kjaervik-Anger.pdf

- 154 reports, 184 independent samples, 10,189 participants.
- Heterogeneity was high: I² = 91.05% for arousal-decreasing studies and 88.62% for arousal-increasing studies.
- Few studies were preregistered: 7 arousal-decreasing and 4 arousal-increasing.
- Only English-language studies, mostly from the USA and Europe. 99.8% of the arousal-increasing studies came from WEIRD samples.
- No GRADE rating.

### A1. "Cool down" skill: slow breathing and muscle relaxation
**In the app:** a 2 to 5 minute guided audio the user can open quickly when angry, such as slow-paced breathing or a short muscle-relaxation script. It can also be scheduled for daily practice.

**Evidence**
- **Kjærvik and Bushman 2024**
  - Arousal-decreasing activities overall: g = −0.63 (95% CI −0.82 to −0.43), 114 studies.
  - On anger: g = −0.55 (−0.74 to −0.36), k = 166. On aggression: g = −0.74 (−1.07 to −0.41), k = 102.
  - Relaxation subgroup, on anger: g = −0.45 (−0.65 to −0.26), k = 75.
  - Breathing has **no separate estimate** in the paper.
  - Delivered by a digital device: g = −0.40 (−0.50 to −0.30), k = 36. Online setting: only 6 studies, g = −0.36 (−0.98 to 0.25), not significant.
- **Saini M (2009).** *A meta-analysis of the psychological treatment of anger.* J Am Acad Psychiatry Law 37(4):473–488. https://jaapl.org/node/7480
  - 96 studies, 139 treatment effects. Overall weighted SMD 0.76 (95% CI 0.67 to 0.85), I² = 65.76.
  - Relaxation-based treatments: state anger 0.97, trait anger 0.65.
  - The fetch tool noted that some statistics in the article appear internally inconsistent.

**Evidence level:** **Moderate.** The effects are consistent across many studies, but heterogeneity is high and preregistration rare. The digital-device estimate is smaller than the in-person one.

**Safety notes**
- The sources report no adverse events for relaxation.
- The meta-analysis included offenders and people with intellectual disabilities, but was not run in a crisis setting. If anger comes with a risk of harming someone, the human-gated path should take over rather than a breathing exercise. That is MCSA design logic, not a source finding.

### A2. Mindfulness / meditation for anger
**In the app:** short daily guided practices, plus an "urge-surfing" practice: notice the anger, name it, and let it peak and pass without acting.

**Evidence**
- **Kjærvik and Bushman 2024**, on anger:
  - Mindfulness g = −0.53 (−0.70 to −0.36), k = 152.
  - Meditation g = −1.55 (−2.22 to −0.87), k = 38.
  - Yoga g = −0.41 (−0.63 to −0.19), k = 28.
- The meditation effect is unusually large and comes with high overall heterogeneity. I would not quote it as the expected effect.

**Evidence level:** **Moderate.**

**Safety notes:** the sources report no adverse events.

### A3. Rethinking the trigger (cognitive reappraisal / restructuring)
**In the app:** a guided worksheet after an angry moment. The user records what happened, what he told himself ("he's disrespecting me"), other ways to read it, and what he wants to do next.

**Evidence**
- **Saini 2009:** cognitive therapy produced larger effects than CBT (U = 66.00, p < .05). Cognitive therapy, trait anger: 0.98. State anger: 0.83.
- **Bjureberg J et al. (2022).** *Targeting maladaptive anger with brief therapist-supported internet-delivered emotion regulation treatments: a randomized controlled trial.* J Consult Clin Psychol. doi:10.1037/ccp0000769. Sources: https://news.ki.se/internet-treatment-for-anger-works and the supplement https://supp.apa.org/psycarticles/supplemental/ccp0000769/ccp0000769_Supplement_ER_Anger.pdf
  - 234 adults with significant anger problems. Four weeks online, minimal therapist support.
  - Three **active** arms: mindful emotion awareness, cognitive reappraisal, or both. There was **no waitlist or no-treatment arm**.
  - All arms reduced self-reported anger and aggressiveness. The combination produced significantly lower outward anger expression, aggression and anger rumination than either strategy alone.
  - The supplement's pooled interrupted time series (all arms vs a 4-week baseline): Anger Expression-Out d = 0.91 (0.66 to 1.16); Anger Expression-In d = 0.74 (0.49 to 1.00).
  - The between-arm effect sizes in the main paper are **not checked** (PubMed and the journal site were blocked).
- **Howie A, Malouff JM (2014).** *Effects of online cognitive treatment for problematic anger: a randomized controlled trial.* Cognitive Behaviour Therapy 43(4):310–318. https://rune.une.edu.au/web/handle/1959.11/16170?mode=full
  - 75 adults, brief online cognitive treatment vs waiting list. 59 completed the 4-week post-assessment.
  - The treatment group reported significantly lower anger than the control group.
  - The effect size is not given on the page I opened.

**Evidence level:** **Moderate.** Meta-analysis plus two online RCTs, but the online trials are small or have no inactive control.

**Safety notes:** see A4 for adverse events in Bjureberg.

### A4. Short guided anger course (4 modules)
**In the app:** four short weekly modules modelled on the Bjureberg programme.
1. How anger works, a short relaxation exercise, and time-out.
2. Naming emotions, acceptance, and alternative readings of the situation.
3. Thinking traps and reappraisal.
4. Communication, problem solving, and a relapse-prevention plan.

**Evidence:** Bjureberg 2022 and Howie and Malouff 2014, as in A3.
- **Fernandez E, Malvaso C, Day A, Guharajan D (2018).** *21st century CBT for anger: a systematic review.* Behav Cogn Psychother 46(4):385–404. https://www.cambridge.org/core/journals/behavioural-and-cognitive-psychotherapy/article/21st-century-cognitive-behavioural-therapy-for-anger-a-systematic-review-of-research-design-methodology-and-outcome/B50841332C2F33B666BA18A53DF11892
  - 42 studies, 60% RCTs. All but one reported significant results.
  - The only study that assessed and corrected for social-desirability bias found neither statistical nor clinical significance. The authors say the favourable picture "may need closer scrutiny".
- **Henwood KS, Chou S, Browne K (2015).** *A systematic review and meta-analysis on the effectiveness of CBT informed anger management.* Aggression and Violent Behavior 25:280–292. https://ojp.gov/library/publications/systematic-review-and-meta-analysis-effectiveness-cbt-informed-anger
  - Offender samples. Risk ratio 0.72 for violent recidivism with any exposure to CBT-based treatment. These are offenders, not app users, so treat it as context only.

**Evidence level:** **Early** for app or online self-help delivery: two RCTs, one small, one without an inactive control. In-person anger CBT more broadly is **Moderate**.

**Safety notes**
- **Adverse events in Bjureberg (supplement):** "stress, sadness, and/or irritability because of the study (n = 18) and relational problems (n = 3)". Three events had the highest severity rating, including one of increased sadness after analysing anger-triggering situations.
- The trial's exclusion criteria are **not checked**. The supplement does not report them.

### A5. Time-out ("step away, cool down, come back")
**In the app:** a pre-agreed plan. Notice early warning signs, say a set phrase, leave for a fixed time (for example, an hour) to do something calming rather than drink or drive, then return to the conversation.

**Evidence**
- Time-out is one element of Module 1 in the Bjureberg 2022 programme (supplement), so it was part of a trial package. It was not tested on its own.
- **Wistow R, Kelly L, Westmarland N (2016).** *"Time out": a strategy for reducing men's violence against women in relationships?* Violence Against Women 23(6):730–748. https://repository.londonmet.ac.uk/1486/
  - Qualitative: 71 interviews (44 men in domestic violence perpetrator programmes and 27 female partners or ex-partners).
  - They found three patterns of use: as intended, to interrupt potential violence; adapted effectively by victim-survivors; and "misappropriation by some men to continue and extend their controlling behaviors."
- I found no RCT or meta-analysis of time-out as a standalone technique.

**Evidence level:** **Common practice** (widely taught; tested only as part of packages).

**Safety notes**
- Misuse as a control tactic is documented (Wistow 2016). Frame time-out as agreed with the other person and time-limited, with a commitment to return, never as walking out or stonewalling. That framing is my inference from the study.
- Where partner violence is a possibility, the app should route to the human-gated path and not rely on a self-help card.

### A6. What NOT to recommend: "blowing off steam"
**In the app:** a myth-buster card. Venting, hitting a punching bag or pillow, rage rooms, or a hard run to "get it out" do not reliably reduce anger.

**Evidence (Kjærvik and Bushman 2024)**
- Arousal-increasing activities overall: g = −0.02 (−0.13 to 0.09). On anger: g = −0.07 (−0.20 to 0.06). Neither is significant.
- Jogging *increased* anger: g = 0.71 (0.07 to 1.42), k = 17.
- Ball sports (g = −0.36, k = 7, fewer than 10 effects), physical education classes (g = −0.30, k = 13) and aerobic exercise (g = −0.29, k = 22) were associated with reductions.
- Walking, martial arts, weight training, swimming and punching or kicking were not significant.
- The authors: "These findings do not support the ideas that venting anger or going for a run are effective anger management activities."
- They also report "considerable publication bias and outliers" for the arousal-increasing studies.

**Evidence level:** **Moderate** that venting and arousal-increasing activities do not reduce anger. **Early and mixed** for specific sports.

**Safety notes:** do not tell users to exercise *instead of* calming down when acutely angry. Exercise is still fine as a general wellbeing habit; this is my reading, and the paper did not test that framing.

---

## Not checked (could not open, or numbers not obtained)
- Hwang et al. 2025, npj Digital Medicine: effect sizes against each control type. nature.com and PMC failed; I read the abstract only.
- Bjureberg 2022: main-paper between-arm effect sizes and exclusion criteria (PubMed captcha; journal not reached).
- Beck and Fernandez 1998, *Cognitive-behavioral therapy in the treatment of anger: a meta-analysis*: no abstract on the page I reached (ScienceOpen). Not used.
- Del Vecchio and O'Leary 2004 (anger treatments meta-analysis): not opened.
- *Anger and emotion regulation strategies: a meta-analysis* (Scientific Reports 2025): nature.com and ResearchGate failed. Not used.
- Emotion regulation and aggression meta-analysis (PMC12720225): PMC captcha. Not used.
- RACGP HANDI brief behavioural therapy page: the body text did not load.
- Nazari et al. 2025 (Iran J Psychiatry; 49 RCTs, 20,118 participants; ISI weighted mean difference −3.42, 95% CI −4.35 to −2.48): opened, but the fetch flagged several internal inconsistencies (effect measure, Egger's test p, subgroup counts). Not relied on.

## Overall confidence
- **Sleep:** **high** that a full digital CBT-I course works. **Moderate** on the size of each component's contribution, which comes from one component network meta-analysis rated moderate-to-low certainty. **Moderate** on how to make sleep restriction safe without a clinician: no source tests an unscreened, fully self-administered sleep-restriction app against safety outcomes.
- **Anger:** **moderate** that calming (arousal-reducing) skills and reappraisal help. **Low to moderate** on how large the effect would be in an app for South African men, because of high heterogeneity, WEIRD samples, few online trials and possible social-desirability bias.

---

## Appendix B (research helper notes, unedited: `evidence_loneliness_focus.md`)

# MCSA evidence scan: self-help tools for (1) loneliness and connection and (2) focus and organisation (ADHD/ADD traits)

Compiled 2026-10-24. These tools are framed as wellbeing and focus skills offered by need. They are not ADHD treatment, and medication is out of scope.

## How to read this

- **Every source cited below was opened.** All figures come from the opened page. Where a page gave no figure, this file says so. Several PMC pages returned a reCAPTCHA wall. Where no alternative copy could be found, they are listed under "Not checked" at the end.
- **Evidence levels** are my grading of what I opened:
  - **Strong:** consistent meta-analytic evidence from RCTs, with moderate-or-better certainty.
  - **Moderate:** meta-analytic or several-RCT support, but with low certainty, high heterogeneity or risk of bias, or only passive controls.
  - **Early:** single or small RCTs, mixed results, or evidence drawn from a different population.
  - **Common practice:** widely used, with little or no direct trial evidence.
- **Confidence in the grading: medium.** The figures are quoted from source pages. The levels are judgement calls. Many sources were read through a page-summarising fetch tool, so a re-check of the original PDFs before any external use is advisable.
- **Generalisability caveat for all items:** none of the trials found were run in South Africa or in men-only samples. For example, the Cochrane ADHD review's 14 trials were 13 northern-hemisphere and 1 Australian, and the Käll and Haslam samples were about 64–71% women.

---

## Part 1: Loneliness and social connection

### L1. "Rethink the Room": CBT modules targeting maladaptive social cognition
**In the app:** short self-guided modules that teach the user to notice lonely-thinking traps (mind-reading rejection, threat-scanning), test them with small behavioural experiments, and schedule social contact (behavioural activation). A crew mentor can review progress.

**Evidence:**
- Masi, Chen, Hawkley & Cacioppo, *A Meta-Analysis of Interventions to Reduce Loneliness*, Personality and Social Psychology Review 15(3), DOI 10.1177/1088868310377394.
  - Copies opened: https://pmc.ncbi.nlm.nih.gov/articles/PMC3865701 (metadata and methods) and https://www.psychalive.org/wp-content/uploads/2018/01/Lonliness-Supplementary-CE-Reading.pdf (results).
  - 50 studies.
  - Mean effect of randomized group comparison studies (k = 20): −0.198 (95% CI −0.32, −0.08; p < .01).
  - Within the RCTs:
    - social cognitive training (k = 4): mean effect −0.598, p = 0.001
    - social support (k = 12): −0.162, p = 0.003
    - social skills (k = 2): 0.017, p = 0.90
    - social access (k = 2): −0.062, p = 0.67
  - Non-randomized designs gave larger effects: pre-post −0.367 and non-randomized comparison −0.459.
- Hickin, Shafran, Käll et al., *The Effectiveness of Psychological Interventions for Loneliness: A Systematic Review and Meta-Analysis*, Clinical Psychology Review.
  - Accepted manuscript CPREV-D-20-00450R1, opened at https://discovery.ucl.ac.uk/id/eprint/10135088/1/CPREV-D-20-00450_R1%20(1).pdf. The year is not printed on the manuscript; its cover letter is dated December 2020.
  - 31 RCTs (3,959 participants) were reviewed, and 28 studies (N = 3,039) were meta-analysed.
  - g = 0.43 (95% CI 0.18 to 0.68), p < 0.001. I² = 89.55%.
  - Intervention type differed only borderline (p = 0.06). CBT and non-CBT did not differ (p = 0.60).
  - Risk of bias: the manuscript gives two inconsistent tallies: 9 low / 12 some concerns / 10 high, and 10 low / 10 medium / 8 high.
  - 7 of the interventions were delivered by phone or internet, but digital format was not tested as a moderator.
- Hansen et al., *Digital bridges to social connection: A systematic review and meta-analysis of digital interventions for loneliness and social isolation*, Internet Interventions 41:100856 (2025). Opened at https://pmc.ncbi.nlm.nih.gov/articles/PMC12281013.
  - 40 RCTs (6,062 participants), published 2022 onward.
  - Self-guided psychological interventions (13 studies): d = −0.19 (−0.31 to −0.07).
  - Risk of bias: 2 low, 17 unclear, 21 high.
- Käll et al., *Internet-based Cognitive Behavior Therapy for Loneliness: A Pilot Randomized Controlled Trial*. Opened at https://discovery-pp.ucl.ac.uk/10078542/1/solus%20final.pdf; the journal is not stated on the opened copy.
  - 73 randomized, Sweden.
  - 8 modules: cognitive restructuring, behavioural experiments, behavioural activation, exposure. Guided by text messages, about 12.5 min of therapist time per participant per week.
  - UCLA-LS-3 post-treatment d = 0.77 (95% CI 0.22 to 1.33) vs wait-list. No follow-up.
- Supporting: Lasgaard et al. (2022), Eur J Public Health 32 Suppl 3, conference abstract. Opened at https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9593938/ via redirect.
  - 128 studies, including 54 RCTs (n = 6,379). RCT SMD = −0.47; no CI given on the page.
  - GRADE confidence "low or very low".
  - "no strong reason to prefer one intervention strategy over another."

**Evidence level: Moderate.**
- Psychological approaches beat controls consistently across several meta-analyses.
- Masi singles out social-cognition work, but that rests on only 4 RCTs.
- Later reviews find no clear superiority of one type.
- Self-guided digital effects are small (d about −0.19), and heterogeneity and risk of bias are high.

**Safety and framing:**
- Present this as a skill, not therapy.
- Exclusion criteria in Käll included suicidal plans, which shows these programmes were not tested on men in crisis. Keep the MCSA human-gated crisis path visible from every module.
- Guided support (a mentor check-in) may matter. The Käll trial was guided, and the self-guided pooled effect is smaller.

### L2. Crew-based group connection programme (Groups 4 Health style)
**In the app:** a structured 4–5 session crew programme with these steps:
1. map your current groups
2. strengthen existing ties
3. make a "social plan" to join one new compatible group
4. a booster session a month later.

It runs inside a peer crew with a trained facilitator.

**Evidence:**
- Hansen et al. 2025 (above): group-based psychological digital interventions (6 studies) d = −0.34 (−0.52 to −0.15). The authors conclude that psychological interventions "were effective in reducing loneliness" when they had group or social components.
- Haslam, Cruwys, Chang, Bentley, Haslam, Dingle & Jetten, *GROUPS 4 HEALTH reduces loneliness and social anxiety in adults with psychological distress: Findings from a randomized controlled trial*. Provisionally accepted manuscript (June 2019), Journal of Consulting and Clinical Psychology, opened at https://ore.exeter.ac.uk/repository/bitstream/10871/39045/2/G4H%20RCT_Provisionally%20accepted_12%20June%202019.pdf.
  - n = 120 (G4H 66, treatment as usual 54). Mean age about 31, about 64% female.
  - Loneliness (RULS-8): G4H −3.83 points (d = −1.16) vs TAU −1.23 (d = −0.36). Interaction β = −.74, p < .001.
  - Social anxiety interaction p = .003. Depression was not significant (p = .108).
  - Unblinded. Attrition 36% vs 24%. Delivered face to face by psychologists in training.

**Evidence level: Moderate** for group-based psychological formats. **Early** for G4H-specific content: one RCT, unblinded, face to face, not app-delivered.

**Safety and framing:**
- Facilitator training is needed. The trial used supervised provisional psychologists, not lay peers.
- Adapting the content to lay crew leaders would be untested.

### L3. Empathy-focused check-in calls by trained peers ("Crew Call")
**In the app:** a matched crew member or mentor makes short, scheduled check-in calls. Daily calls in week 1, then 2–5 per week, chosen by the user, for about 4 weeks. Callers get brief training in empathetic listening.

**Evidence:**
- Kahlon et al., *Effect of Layperson-Delivered, Empathy-Focused Program of Telephone Calls on Loneliness, Depression, and Anxiety Among Adults During the COVID-19 Pandemic*, JAMA Psychiatry 2021. Opened at https://jamanetwork.com/journals/jamapsychiatry/fullarticle/2776786.
  - RCT, n = 240 (120/120). Meals on Wheels clients, mean age about 69, 56% living alone.
  - 16 callers aged 17–23, with 1 hour of training.
  - 3-item UCLA loneliness: improvement of 1.1 (95% CI 0.5–1.7; P < .001; d = 0.48).
  - De Jong Gierveld loneliness: 0.32 (95% CI −0.20 to 0.81; P = .06), not significant.
  - PHQ-8 depression 1.5 (d = 0.31). GAD-7 anxiety 1.8 (d = 0.35).
  - Authors' limitations: unclear whether benefits last beyond 4 weeks; they cannot separate being called from the empathetic content; dropout was higher in the intervention arm (13 vs 1).
- Against: Siette, Cassidy & Priebe, *Effectiveness of befriending interventions: a systematic review and meta-analysis*, BMJ Open 7(4):e014304. Opened at https://bmjopen.bmj.com/content/7/4/e014304.
  - 14 trials, 2,411 participants.
  - Loneliness (5 comparisons): SMD −0.03, not significant, I² = 0%. The page prints the CI as "0.12 to −0.18".
  - The authors find "moderate quality evidence" for a small overall benefit, but no firm conclusions on specific outcomes.
- Hansen et al. 2025: digital social support or contact (3 studies) d = −0.20 (−0.80 to 0.40), not significant. I² = 78%.

**Evidence level: Early.** One good RCT is positive on one of two loneliness scales. Meta-analyses of befriending or social-contact approaches do not show a loneliness effect. The trial population was older homebound adults, not young or middle-aged men.

**Safety and framing:**
- Peer callers need a clear escalation route into the crisis path, plus boundaries training.
- Callers will hear distress. In the Kahlon trial the content was empathy-only, not CBT.

### L4. Social skills practice
**In the app:** short practice drills for starting conversations, listening, and following up. These could be rehearsed in crews.

**Evidence:**
- Masi 2011 (above): RCTs of social skills, k = 2, mean effect 0.017, p = 0.90.
- Eccles & Qualter, *Alleviating loneliness in young people – a meta-analysis of interventions*, Child and Adolescent Mental Health, doi:10.1111/camh.12389. Opened at https://knowledge.lancashire.ac.uk/id/eprint/32607/3/32607%20camh.12389.pdf. The year is not given on the copy; it is cited internally as 2020.
  - 39 studies, ages 3–25.
  - RCTs overall: g = .316 (0.19–0.44).
  - Social skills training RCTs (n = 5): g = .441.
  - Types did not differ (p = .857).
  - 11 of 25 RCTs were rated poor quality.
- Hickin (above): social skills and CBT had similar effect sizes. The per-category figures are not in the manuscript text.

**Evidence level: Early.** Results are mixed: null in Masi's small adult set, positive in youth samples. Adult evidence is thin.

**Safety and framing:** low risk. Avoid implying the user is "socially deficient", because skills deficits are not the usual driver of loneliness in the data above.

### L5. Group activities and "opportunities to connect" (events, hobby crews, shared activity)
**In the app:** the crew calendar, local meet-ups, and hobby or skill groups.

**Evidence:**
- Masi 2011: social access RCTs, k = 2, −0.062, p = 0.67.
- Eccles & Qualter: "learning a hobby or skill" RCTs (n = 2), g = .471. Types did not differ.
- Hansen et al. 2025: digital "individual activities" d = −0.09 (−0.50 to 0.32), not significant.

**Evidence level: Common practice / Early.** It is widely done and plausible as the vehicle for connection. On its own, access to contact did not reduce loneliness in the RCT sets above. Pair it with L1 or L2 rather than relying on it alone.

**Safety and framing:** in-person meet-ups need venue and safeguarding rules.

### L6. Mindfulness for loneliness
**In the app:** short guided practices.

**Evidence:**
- Hansen et al. 2025: self-guided mindfulness (5 studies) d = −0.12 (−0.28 to 0.04), not significant.
- Umbrella review, *Interventions for reducing loneliness: An umbrella review of intervention studies*, Health Soc Care Community 2021. Opened at https://pubmed.ncbi.nlm.nih.gov/33278311/.
  - 7 meta-analyses.
  - Meditation/mindfulness, social cognitive training and social support were significant.
  - GRADE was very low for mindfulness and social cognitive training, and low for social support.

**Evidence level: Early.** It is not supported for loneliness when self-guided and digital.

### L7. Reduce social media use (a "less scroll, more crew" challenge)
**Evidence:** Hansen et al. 2025: reduced social media use (5 studies) d = −0.24 (−0.50 to 0.02), not significant.

**Evidence level: Early.**

### L8. AI companion or chatbot as a "friend" (flag: do NOT position this as a loneliness tool)
**Evidence:**
- Hansen et al. 2025: conversational robots d = −0.08 (−0.64 to 0.48), not significant.
- The authors note that humanlike AI social chatbots "had not been tested in RCTs".

**Evidence level: Not established.** Any MCSA AI feature should route users to humans (crew, mentor), not stand in for them.

---

## Part 2: Focus and organisation for adults with ADHD/ADD traits

### F1. "Get It Together": a CBT-based organisation, planning and time-management skills track
**In the app:** a weekly skill each week:
1. one capture inbox and calendar
2. task breakdown into steps
3. prioritising
4. time estimating and scheduling
5. problem-solving stuck tasks
6. challenging "I'll do it later" thoughts

Tracked with a weekly review. This follows the content of Safren- or Solanto-style programmes.

**Evidence:**
- Lopez, Torrente, Ciapponi et al., *Cognitive-behavioural interventions for ADHD in adults*, Cochrane Database Syst Rev 2018, Issue 3, CD010840 (search to June 2017). Opened at https://www.cochrane.org/evidence/CD010840_cognitive-behavioural-therapy-attention-deficit-hyperactivity-disorder-adhd-adults and https://www.kaypahoito.fi/evd07687.
  - 14 RCTs, 700 adults.
  - CBT vs wait-list:
    - self-reported symptoms: SMD −0.84 (−1.18 to −0.50), 5 studies, 251 participants. **Moderate certainty.**
    - clinician-rated: −1.22 (−2.03 to −0.41), very low certainty.
  - CBT vs supportive therapy, self-reported: −0.16 (−0.52 to 0.19), not significant, low certainty.
  - CBT vs other ADHD-specific interventions, self-reported: −0.44 (−0.88 to −0.01), low certainty.
  - Authors' conclusion: "low-quality evidence that cognitive-behavioural-based treatments may be beneficial", short term.
  - No severe adverse events. 5 participants reported distress or anxiety.
- Hamatani, Matsumoto, Kunisato & Mizuno, *Components of cognitive–behavioural therapy for mitigating core symptoms in ADHD: a systematic review and network meta-analysis*, BMJ Mental Health 2024, DOI 10.1136/bmjment-2024-301303. Opened at https://doaj.org/article/62adc8d73fba45dbaab8385301515e5c.
  - 43 RCTs, 3,817 participants.
  - Component results:
    - **organisational strategies:** incremental OR 2.03 (95% CI 1.27 to 3.24) for treatment response
    - third-wave components: OR 1.95 (1.30 to 2.93)
    - problem-solving techniques: SMD 0.42 (0.01 to 0.83) on inattention
  - The certainty rating was not on the opened page. Population: "adolescents and adults" per https://www.psychiatrist.com/news/tailored-cbt-treatment-show-promise-in-adhd-patients/. I could not open the full text to see an adult-only breakdown.
- Solanto et al., *Efficacy of meta-cognitive therapy for adult ADHD*, Am J Psychiatry 2010;167(8):958–68. Opened at https://pubmed.ncbi.nlm.nih.gov/20231319/.
  - RCT, n = 88.
  - A 12-week group programme "designed to enhance time management, organization, and planning", compared with supportive therapy.
  - Response OR = 5.41 (95% CI 1.77–16.55).
- Supporting: Liu, Hua, Lu & Goh, Psychology and Psychotherapy 2023;96(3):543–559, DOI 10.1111/papt.12455. Opened at https://hub.tmu.edu.tw/en/publications/effectiveness-of-cognitive-behavioural-based-interventions-for-ad/.
  - 28 studies. Effective on core and emotional symptoms. "cautiously optimistic". Pooled figures were not on the opened page.
- Supporting, with a caution: Yang, Zhang, Yu & Wang, network meta-analysis, Front Psychiatry 2025;16:1516878. Opened at https://www.frontiersin.org/journals/psychiatry/articles/10.3389/fpsyt.2025.1516878/pdf.
  - 37 RCTs, 2,289 adults.
  - CBT short-term core symptoms reported as "SMD" −4.43 (−5.50 to −3.37).
  - Risk of bias was high in 48.6% of studies, and CINeMA confidence was "very low" or "low".
  - **Flag:** SMDs of this size are implausible for standardised differences and may be a reporting or labelling issue. Do not quote these numbers externally.

**Evidence level: Moderate.**
- This is the best-supported focus tool.
- The advantage over supportive or other active therapies is smaller and lower-certainty.
- Nearly all trials were therapist-delivered, with most of the evidence from groups or individual sessions. A self-guided app version is a step away from the trial evidence (see F2).

**Safety and framing:**
- Offer it as "organisation and focus skills", with no diagnosis implied.
- Include a non-judgemental line: if these difficulties are long-standing and affecting work or relationships, a professional assessment may help.
- Effects in trials were short-term. Long-term follow-up is limited (Cochrane).

### F2. Self-guided or lightly guided internet delivery of F1
**In the app:** the F1 content as weekly modules, optionally with a mentor or crew check-in.

**Evidence:**
- Shou et al., *Efficacy of Online Intervention for ADHD: A Meta-Analysis and Systematic Review*, Front Psychol 2022;13:854810. Opened at https://pmc.ncbi.nlm.nih.gov/articles/PMC9274127.
  - 6 RCTs, "261 patients"; the table sums to 256.
  - Children and adults pooled.
  - Attention SMD −0.73 (−1.01 to −0.44). Social function −0.59 (−0.85 to −0.33).
  - No adult-only pooled estimate.
- *Internet delivered cognitive behavioral therapy for adults with ADHD – A randomized controlled trial*, Internet Interventions (Sep 2023). Opened at https://doaj.org/article/b1c6dd15ec6e4d66bc1decf26141d5b6; the authors are not shown on that page.
  - n = 104 outpatients, 67% on medication.
  - iCBT vs TAU: ASRS d = 0.42 post, 0.67 at 3 months.
  - Internet applied relaxation vs TAU: d = 0.57 post.
  - **iCBT did not differ from relaxation (p = .53).** Responders: 25% in both active arms vs 3% TAU. Effects were sustained at 12 months.
- *Internet-Based Cognitive Behavioral Therapy for Adults With ADHD in Outpatient Psychiatric Care: A Randomized Trial*, Journal of Attention Disorders. Opened at https://metatoc.com/papers/52986-internet-based-cognitive-behavioral-therapy-for-adults-with-adhd-in-outpatient-psychiatric-care-a-randomized-trial; the authors and year are not on the page.
  - n = 45.
  - Self-help iCBT vs wait-list: d = 1.07, maintained at 6 months.
  - Self-help did not differ from self-help plus weekly groups.

**Evidence level: Early.** Small trials point the same way. One trial found an active relaxation control equally effective, which suggests non-specific effects.

**Safety and framing:** the same as F1. All of these samples were diagnosed patients, so effects in people with ADHD-like traits only are untested.

### F3. Smartphone "daily routine" set-up with coaching (calendar, task list, reminders)
**In the app:** a guided set-up that builds a daily routine with phone tools: a calendar, a to-do list, and recurring reminders. A coach or mentor nudges the user weekly.

**Evidence:**
- Moëll, Kollberg, Nasri, Lindefors & Kaldo, *Living SMART: A randomized controlled trial of a guided online course teaching adults with ADHD or sub-clinical ADHD to use smartphones to structure their everyday life*, Internet Interventions 2015;2(1):24–31. Opened at https://doaj.org/article/1b7369c5f7174fb7a75c47bdf1fceb47.
  - RCT, n = 57, 6 weeks.
  - ASRS inattention in the intervention arm: 28.1 → 22.9. The reduction was significantly larger than in controls; control figures were not on the page.
  - Blind evaluator: 33% clinically significantly improved vs 0% of controls.
  - The sample included some sub-clinical participants: 12% did not meet full criteria.

**Evidence level: Early.** It is one small wait-list RCT, but it is highly app-native and closely matches MCSA's delivery model.

**Safety and framing:** low risk.

### F4. If-then plans (implementation intentions)
**In the app:** when the user sets a goal or task, the app prompts "If [situation/time/place], then I will [action]", and a separate distraction-shield plan: "If I get the urge to check my phone, then I will…". The plan is shown again at the moment it applies.

**Evidence:**
- Gollwitzer & Sheeran, *Implementation intentions and goal achievement: a meta-analysis of effects and processes*, Advances in Experimental Social Psychology 2006;38:69–119. Opened at https://kops.uni-konstanz.de/entities/publication/2e749bfb-8533-437c-8203-7e788c910c5f.
  - 94 independent tests. d = .65 on goal attainment, general population.
- Toli, Webb & Hardy, *Does Forming Implementation Intentions Help People with Mental Health Problems to Achieve Goals?*, British Journal of Clinical Psychology (2015 per the opened copy), doi 10.1111/bjc.12086. Opened at https://eprints.whiterose.ac.uk/id/eprint/94825/3/WRRO_94825.pdf.
  - k = 28, N = 1,636. d+ = 0.99 (95% CI 0.40 to 1.60).
  - About 12 of 29 study rows involved ADHD or at-risk samples. **No ADHD-only pooled effect is reported.**
  - Egger's test was significant (p = .01).
- Gawrilow, Gollwitzer & Oettingen, *If-then plans benefit executive functions in children with ADHD*, J Soc Clin Psychol 2011;30(6):616–646. Opened at https://www.socmot.uni-konstanz.de/sites/default/files/Gawrilow_Gollwitzer_Oettingen_Executive_Function_JSCP_2011.pdf.
  - Two lab studies with boys aged about 8–11.
  - If-then plans reduced perseverative errors and distraction effects in the ADHD group.

**Evidence level:**
- **Moderate** for goal attainment generally.
- **Early** for adults with ADHD traits: the ADHD evidence is mostly short lab tasks in children, and there is no adult-ADHD-specific pooled estimate.

**Safety and framing:** low risk. It is cheap and simple to build in.

### F5. Third-wave and mindfulness practice for attention
**In the app:** short guided attention or mindfulness practices, framed as "focus training".

**Evidence:**
- Hamatani et al. 2024 (above): third-wave components, incremental OR 1.95 (1.30 to 2.93).
- *The Effectiveness of Mindfulness-Based Therapies for ADHD: A Meta-Analytic Review*, Journal of Attention Disorders. Opened at https://www.metatoc.com/papers/53200-the-effectiveness-of-mindfulness-based-therapies-for-adhd-a-meta-analytic-review; the authors and year are not on the page.
  - Inattention d = −.66 (10 studies). Hyperactivity/impulsivity d = −.53 (9 studies).
  - No CI, and ages not broken out.
- Oliva et al., J Affect Disord 2021;292:475–486, via a summary at https://www.adhdevidence.org/blog/meta-analysis-finds-mindfulness-based-interventions-reduce-adhd-symptoms-in-adults-but-no-better-than-active-psychological-controls.
  - 10 studies in the meta-analysis, 596 participants.
  - Large effects vs passive controls, **no significant difference vs active controls**.
  - "low general methodological quality". Numerical effect sizes were not on the opened page.
- Poissant et al., Behav Neurol 2019, systematic review. Opened at https://pubmed.ncbi.nlm.nih.gov/31093302/.
  - 13 studies, 753 adults. Limitations included absent randomisation or control groups in some studies, and high attrition.

**Evidence level: Moderate vs no-treatment controls. Not better than other active skills training.**

**Safety and framing:** low risk. Present it as one option, not as superior to F1.

### F6. Reminder nudges (SMS or push) to keep users engaged with modules
**Evidence:**
- Nordby, Gjestad, Kenter et al., *The Effect of SMS Reminders on Adherence in a Self-Guided Internet-Delivered Intervention for Adults With ADHD*, Front Digit Health 2022;4. Opened at https://www.frontiersin.org/journals/digital-health/articles/10.3389/fdgth.2022.821031/full.
  - n = 109, 80.7% female.
  - Authors' conclusion: "SMS reminders do not have an effect on module completion, login rates, or practice of coping strategies".
  - The only significant effect was login within 48 h for module 2: 40.0% vs 18.4%, p = 0.049.
  - 56% completed at least 5 of 7 modules.

**Evidence level: Common practice / Early.** Extra reminders are cheap but did not improve completion in the one trial found. Don't rely on push nudges alone for adherence. Human or crew check-ins are the more plausible lever, but that is untested here.

---

## Not checked (could not open, or not opened)

- Hoang et al., *Interventions Associated With Reduced Loneliness and Social Isolation in Older Adults: A Systematic Review and Meta-analysis* (JAMA Netw Open; PMC9577679): PMC captcha. **Not checked.**
- Campbell systematic review, *Friendly visiting by a volunteer for reducing loneliness or social isolation in older adults* (PMC10688573): the fetch was refused. **Not checked.**
- Hamatani et al. 2024, full text (age breakdown, certainty rating): DOI link refused, PMC11683884 captcha. **Not checked** beyond the DOAJ abstract and the news summary.
- *Digital CBT Apps for ADHD: A Systematic Review of Recent Evidence* (PMC12436941): captcha. **Not checked.**
- Mindfulness for adult ADHD meta-analysis (PMC12440486): captcha. **Not checked.**
- Oliva et al. 2021 numerical effect sizes: only the blog summary was opened. **Not checked.**
- Men's Sheds and other gendered group interventions: search results only, no source opened. **Not checked.**
- Safren et al. 2010 (JAMA, CBT for medicated adults) is not opened separately; it is covered only via the Cochrane review. **Not checked** individually.

---

## Appendix C (research helper notes, unedited: `evidence_mood_autism_body.md`)

# MCSA evidence scan: self-help tools for low mood, autistic adults, and male body image

Compiled 2026-10-24. Wellbeing-skills framing: tools are offered by need, not as diagnosis-targeted treatment.

## Read this first: limits

- **Abstract-level only, for most sources.** Most figures come from abstracts or repository pages. I did not read most full texts. Where a figure was missing from the page I opened, it is marked "not on page". I did not fill it in.
- **PubMed Central was blocked.** pmc.ncbi.nlm.nih.gov returned a reCAPTCHA page on every attempt, and several PubMed pages returned empty. I used other repositories for the same paper where I could. Anything I still couldn't open is marked **not checked**.
- **One figure is from a secondary summary.** The BDD-NET mean difference and responder rates come from 2 Minute Medicine, not the BMJ paper (blocked). They are labelled as such.
- **Two sources have internal inconsistencies.** Ding et al. 2025 (autism network meta-analysis) and Çınaroğlu and Yılmazer 2025 (muscle dysmorphia and steroids) both report figures that don't match between abstract, text and tables. Treat their numbers as low-trust.
- **South Africa.** None of these studies were done in South Africa. Most samples are from high-income countries and are mostly women (low mood, body image) or mostly "high-functioning" autistic people. Whether they transfer to MCSA's users is **not established**.
- **Confidence: moderate overall.** Each figure below was read on the page cited. Synthesis judgements (the evidence levels) are mine, and the reasoning is given next to each one.

### Evidence-level key (used below)

- **Strong:** several meta-analyses or large IPD analyses of RCTs agree, and the evidence applies to self-help delivery.
- **Moderate:** a meta-analysis or large RCT exists, but with caveats (risk of bias, not self-help, or a population mismatch).
- **Early:** a single small RCT, a pilot, or a non-randomised study.
- **Common practice:** guideline recommendation or expert or community consensus, with no efficacy trials found.
- **Not checked:** I could not open the source.

---

## 1. Low mood (beyond behavioural activation, problem-solving and exercise)

### 1.1 Self-guided CBT programme shell: structured, sequenced modules with reminders

- **How it works in the app:** a short sequenced course (lessons, then practice, then review) with automated nudges. Optional human encouragement, such as a peer-support check-in.
- **Evidence:**
  - **Karyotaki et al. 2017**, *JAMA Psychiatry* 74(4):351-359, doi:10.1001/jamapsychiatry.2017.0044 ([link](https://research.vu.nl/en/publications/efficacy-of-self-guided-internet-based-cognitive-behavioral-thera/)). IPD meta-analysis of 13 RCTs, N = 3,876 (66.0% female).
    - Symptom severity: g = 0.27.
    - Response: OR 1.95 (95% CI 1.52-2.50), NNT 8.
    - Greater adherence was linked to better outcomes.
    - No participant- or study-level moderators.
  - **Tong et al. 2024**, *eBioMedicine* 105:105208, doi:10.1016/j.ebiom.2024.105208 ([link](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11226978/), read via the pmc. redirect). 92 RCTs, 111 comparisons, N = 16,706.
    - Post-treatment: g = 0.53 (95% CI 0.45-0.61), I² = 79.17%, prediction interval -0.16 to 1.22, NNT 5.61.
    - Low risk-of-bias trials only: g = 0.43 (0.24-0.63).
    - Publication-bias-adjusted: g = 0.29 to 0.52.
    - 6-12 month follow-up: g = 0.32 (0.16-0.48).
    - Mobile delivery: g = 0.73.
    - Initial human screening helped: g = 0.59 with screening vs 0.41 without (p = 0.007).
    - No GRADE rating. Risk of bias: 41.3% of trials high.
    - Acceptability was lower than controls: RR 0.92 (0.87-0.96). Dropout 23.9% vs 17.9%.
  - **Linardon et al. 2024**, *World Psychiatry* 23(1):139-149, doi:10.1002/wps.21183 ([link](https://research.vu.nl/en/publications/current-evidence-on-the-efficacy-of-mental-health-smartphoneapps-/)). 176 RCTs of apps.
    - Depression: N = 33,567, g = 0.28, NNT 11.5.
    - Anxiety: N = 22,394, g = 0.26.
    - 95% CIs for the pooled g: not on page.
    - Larger depression effects when apps included CBT features or chatbot technology.
  - **Furukawa et al. 2021**, *Lancet Psychiatry* 8:500-511, doi:10.1016/S2215-0366(21)00077-8 ([link](https://ora.ox.ac.uk/objects/uuid:95195e9c-2c4b-4883-95c7-d9557aad0dd8)). Component network meta-analysis of 76 RCTs: 48 with IPD (n = 11,704) and 28 with aggregate data (n = 6,474).
    - Combining human and automated encouragement reduced dropout: iOR 0.32 (95% CrI 0.13-0.93).
- **Evidence level: Strong** for self-guided CBT packages overall. Effects are small (about g 0.27-0.28 in the IPD and app meta-analyses). The larger g = 0.53 comes with high heterogeneity and shrinks after bias adjustment.
- **Safety and mode:**
  - Self-help suitable.
  - Initial screening improves outcomes (Tong 2024), so put the app's existing triage gate in front of it.
  - Dropout is the main failure mode.

### 1.2 Thought records / cognitive restructuring

- **How it works in the app:** a guided journal. The user notes the situation, the automatic thought, and the evidence for and against it, then writes a balanced thought and re-rates their mood. Short, one-screen-at-a-time steps.
- **Evidence:**
  - **Furukawa et al. 2025 (RESiLIENT)**, *Nature Medicine* 31:1830-1839, doi:10.1038/s41591-025-03639-1 ([Newcastle repository record](https://apps-eprint4-l.ncl.ac.uk/304896); [Kyoto press release](https://www.kyoto-u.ac.jp/en/research-news/2025-04-25)).
    - Design: master RCT with four 2×2 factorial trials, N = 3,936 Japanese adults with subthreshold depression. 6-week follow-up 97%, app adherence 84%.
    - The app taught five CBT skills, including cognitive restructuring.
    - PHQ-9 effects at week 6, across skills and combinations: -0.67 (95% CI -0.81 to -0.53) to -0.16 (-0.30 to -0.02).
    - Abstract: "all included CBT skills and their combinations differentially beat all three control conditions."
    - Press release: benefit lasted to 26 weeks; no serious adverse effects.
    - **Not checked:** the effect for cognitive restructuring alone. The per-component figures are in the full text, and nature.com was blocked.
  - **Furukawa et al. 2021** component NMA (above): the abstract does not report a cognitive restructuring estimate (**not checked** in full text). For contrast, behavioural activation iMD -1.83 (95% CrI -2.90 to -0.80).
- **Evidence level: Moderate.** One very large, well-run RCT supports cognitive restructuring as an app skill. It was tested in subthreshold depression in Japan, and I could not read the component-specific estimate.
- **Safety and mode:** self-help suitable for low mood. In RESiLIENT, people with clinical-level depression were outside the population (subthreshold only), so effects there are not established for this format.

### 1.3 Self-compassion exercises

- **How it works in the app:** short audio or written practices, such as a self-compassion break, a compassionate letter to oneself, or reframing a self-critical thought as advice to a friend.
- **Evidence:**
  - **Ferrari et al. 2019**, *Mindfulness* 10:1455-1473, doi:10.1007/s12671-019-01134-6 ([link](https://acuresearchbank.acu.edu.au/item/87545/self-compassion-interventions-and-psychosocial-outcomes-a-meta-analysis-of-rcts)). 27 RCTs. Effects in Hedges' g:

    | Outcome | g |
    |---|---|
    | Depression | 0.66 |
    | Anxiety | 0.57 |
    | Rumination | 1.37 |
    | Self-criticism | 0.56 |
    | Stress | 0.67 |

    - Total participants and CIs: not on page.
    - Effects were stronger for **group** than individual delivery.
    - Possible publication bias.
  - **Not checked:** a meta-analysis specific to online or self-guided self-compassion. A bsl.nl record was blocked (client challenge), and PMC10239723 was blocked by reCAPTCHA.
- **Evidence level: Moderate** for self-compassion interventions in general. **Early / not established** for unguided app-only delivery. The meta-analysis isn't specific to self-help, and the group format did better.
- **Safety and mode:**
  - Self-help suitable as a wellbeing skill.
  - I did not check evidence on adverse reactions (for example, distress when people first try self-kindness), so none is claimed.

### 1.4 Mindfulness-based self-help (app audio)

- **How it works in the app:** brief guided practices (3-10 minutes), such as breath, body scan or noting thoughts, with an opt-out for body-focused practices.
- **Evidence:**
  - **Linardon et al., *Clin Psychol Rev* 2024**, 107:102370, doi:10.1016/j.cpr.2023.102370 ([link](https://pubmed.ncbi.nlm.nih.gov/38056219/)). Author list not on the fetched page; "Linardon et al." comes from the publisher PDF filename. 45 RCTs of mindfulness apps.
    - Depression: 46 comparisons, N = 5,852, g = 0.24 (95% CI 0.17-0.31), NNT 13.57.
    - Anxiety: N = 6,082, g = 0.28 (0.21-0.35).
    - Against active comparators: non-significant (depression g = -0.15).
  - **Gál, Ștefan and Cristea 2020**, *J Affect Disord* 279:131-142, doi:10.1016/j.jad.2020.09.134 ([link](https://qigonginstitute.org/abstract-print/16090)). 34 RCTs, N = 7,566. Depression g = 0.33 (0.24-0.43); anxiety g = 0.28 (0.16-0.40).
  - **Sommers-Spijkerman et al. 2016**, *Clin Psychol Rev* 45:102-114, doi:10.1016/j.cpr.2016.03.009 ([link](https://research.utwente.nl/en/publications/effectiveness-of-online-mindfulness-based-interventions-in-improv/)). 15 RCTs of online mindfulness. Depression g = 0.29. Guided versions did better for stress and mindfulness outcomes.
- **Evidence level: Moderate.** The effects over inactive controls are consistent but small. They are no better than active alternatives.
- **Safety and mode:**
  - Self-help suitable, but not risk-free.
  - **Farias et al. 2020**, *Acta Psychiatr Scand* 142(5):374-393, doi:10.1111/acps.13225 ([link](https://pureportal.coventry.ac.uk/en/publications/adverse-events-in-meditation-practices-and-meditation-based-thera/)). 83 studies, N = 6,703.
    - Pooled adverse-event prevalence 8.3% (95% CI 5-12%). Experimental studies 3.7%; observational studies 33.2%.
    - Most common: anxiety, depression, cognitive anomalies. Adverse events occurred in people with no psychiatric history.
  - Build in "stop if this makes you feel worse" guidance and a route to a person.

### 1.5 Design caution: standalone relaxation for low mood

- **Evidence:** Furukawa et al. 2021 (above) found suggestive evidence that a relaxation component in iCBT **might be harmful** for depression: iMD +1.20 (95% CrI 0.17 to 2.27).
- **Implication:** don't offer relaxation as the main low-mood tool. It may still have a place for stress or sleep, which I didn't assess here.
- **Evidence level:** Moderate, for the caution.

---

## 2. Support for autistic adults (accommodation and wellbeing)

Overall, the RCT base for autistic adults is thin and at high risk of bias. Linden et al. 2023, *Autism* 27(1):7-30, doi:10.1177/13623613221117931 ([link](https://research.birmingham.ac.uk/en/publications/benefits-and-harms-of-interventions-to-improve-anxiety-depression)), is a network meta-analysis of 71 RCTs (N = 3,630) whose authors include autistic researchers and advocates. It reports that "all trials had high risk of bias" and that "evidence indicates uncertainty". The numerical estimates were not on the page; the full text on PMC was **not checked** because it was blocked.

### 2.1 Sensory overload / regulation plan

- **How it works in the app:** the user builds a personal sensory profile (triggers, early warning signs, what helps). This produces a one-screen "overload plan": exit script, headphones or earplugs, low-light space, a "need a break" card to show others. There are also prompts to adjust their own environment.
- **Evidence:**
  - **NICE CG142** (autism in adults) ([link](https://www.nice.org.uk/guidance/CG142/chapter/Recommendations)), recommendation 1.1.8: take into account lighting ("reduce fluorescent lighting… or advise use of dark glasses"), noise ("advise use of earplugs or ear defenders"), colour and personal space. Recommendation 1.3.2 says to assess "hyper- and/or hypo-sensory sensitivities". Publication and update dates: not on page (one recommendation is marked "[amended 2021]").
  - No efficacy trial of sensory plans in autistic adults was found.
  - **Yuan et al. 2022**, *Children* 9(10):1584, doi:10.3390/children9101584 ([link](https://repository.eduhk.hk/en/publications/interventions-for-sensory-over-responsivity-in-individuals-with-a/)). Narrative review; its conclusions are framed around children.
  - **Pfeiffer et al. 2019**, *Front Integr Neurosci* 13:65 ([link](https://www.frontiersin.org/articles/10.3389/fnint.2019.00065/pdf)). Noise-attenuating headphones, single-subject design, **6 children** aged 8-16. The adult qualitative studies it cites report earplugs and leaving the situation as common coping strategies.
- **Evidence level: Common practice** (guideline-endorsed accommodation). Efficacy evidence for adults: not found.
- **Safety and mode:** self-help, low risk. Frame it as accommodation, not as "fixing" sensitivities.

### 2.2 Routine, predictability and visual schedules

- **How it works in the app:**
  - A visual day planner with icons.
  - Advance notice of changes ("what to expect" cards for MCSA events: venue photos, timings, who will be there).
  - Gentle transition reminders.
  - Literal, plain-language copy.
- **Evidence:**
  - **NICE CG142**: 1.3.2 says to consider the "importance of predictability, clarity, structure and routine for autistic people". 1.6.3 says to use "a more concrete and structured approach with a greater use of written and visual information" and "plain English… avoiding excessive use of metaphor, ambiguity and hypothetical situations".
  - **Knight, Sartini and Spriggs 2015**, *J Autism Dev Disord* 45:157-178, doi:10.1007/s10803-014-2201-z ([link](https://cbmt.franciscan.edu/wp-content/uploads/sites/32/2021/07/Knight-et-al.-2015_Visual-Schedules.pdf)).
    - 31 studies included; 16 met quality criteria. All single-subject designs, 56 participants.
    - "VAS can be considered an EBP for individuals with ASD", especially with systematic instruction.
    - Most studies were in elementary-school children. Only about 3 participants appear to be adults (ages 19-22).
  - **Syriopoulou-Delli and Sarri** (journal not on page) ([link](https://ruomo.lib.uom.gr/bitstream/7000/1317/1/ASD%20independent%20Revis2AUTHORS.pdf)). Video-based instruction for ages 12-32: 19 studies, 76 participants, 18 single-subject designs. "Shows promise", but limited by small samples and mixed packages.
- **Evidence level: Common practice** for independent adults (guideline-endorsed). Early for adults on schedules specifically: the evidence-based-practice status rests mainly on children, with instructor support.
- **Safety and mode:** self-help, low risk. Make every feature optional and user-configured, not imposed.

### 2.3 Autism-adapted anxiety self-help app (Molehill Mountain-style)

- **How it works in the app:** daily anxiety-management tips, a "like" list to save what works, psychoeducation about anxiety in autistic people, and self-tracking.
- **Evidence:**
  - **Molehill Mountain Advisory Group 2026**, *Autism Research* 19(1):e70153, doi:10.1002/aur.70153 ([link](https://kclpure.kcl.ac.uk/portal/en/publications/feasibility-study-of-a-novel-app-based-anxiety-intervention-for-a/)).
    - **Single-arm (non-randomised) feasibility study**, N = 100, ages 16-74.
    - GAD-7 fell by a mean of 2.88 (95% CI 1.88-3.89), d = 0.45. With no control group, this change can't be attributed to the app.
    - 65% completed the 13 weeks; 73% found it easy to use.
    - The app was "developed with, and adapted for, autistic people".
  - **Autistica** (autism charity) ([link](https://www.autistica.org.uk/our-research/research-projects/anxiety-tools-for-autistic-people)): the app is free and the underlying toolkit was RCT-tested. The RCT results were not on the page (**not checked**).
- **Evidence level: Early.**
- **Safety and mode:** self-help. Adverse events were not on page. Possible partnership or signposting target rather than something to rebuild.

### 2.4 Adapted CBT for anxiety and depression

- **How it works in the app:** only as structured, concrete, visual CBT content with a human coach or clinician, following the NICE 1.6.3 adaptations.
- **Evidence:**
  - **Linden et al. 2023** (above): "some forms of CBT may decrease anxiety and depression scores" in autistic children and adults. All trials were at high risk of bias.
  - **Ding et al. 2025**, *Front Psychiatry* 16:1660412, doi:10.3389/fpsyt.2025.1660412 ([link](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12706584/), read via the pmc. redirect). 67 RCTs, N = 3,604, mean age 17.8, 7.1% female.
    - CBT for anxiety: SMD -0.65 (-0.93 to -0.36), GRADE moderate.
    - CBT for depression: SMD -0.33 (-0.64 to -0.03), GRADE moderate.
    - Anxiety effects were larger in adults.
    - **Caution:** the abstract and the results section report different values (for example, CBT for depression is -0.77 in the abstract and -0.33 in the text).
  - **Russell et al. 2019 (ADEPT)**, *Health Technol Assess* 23(68), doi:10.3310/hta23680 ([link](https://researchportal.bath.ac.uk/en/publications/guided-self-help-for-depression-in-autistic-adults-the-adept-feas/)).
    - Coach-guided self-help adapted for autism (9 sessions, behavioural-activation based) vs treatment as usual, N = 70.
    - Feasible and well received. Retention at 24 weeks: 86% vs 54%.
    - "Some evidence" of reduced symptoms, but not powered. PHQ-9 figures were not on page.
- **Evidence level: Moderate** for therapist-delivered adapted CBT, with high risk of bias. Early for guided self-help. **Not established** for unguided self-help.
- **Safety and mode: pro-guided only.**

### 2.5 Mindfulness adapted for autistic adults

- **How it works in the app:** literal, non-metaphorical audio. Eyes-open options. No forced body focus.
- **Evidence:**
  - **Spek, van Ham and Nyklíček 2013**, *Res Dev Disabil* 34(1):246-253, doi:10.1016/j.ridd.2012.08.009 ([link](https://research.tilburguniversity.edu/en/publications/mindfulness-based-therapy-in-adults-with-an-autism-spectrum-disor/)). RCT, N = 42, 9-week MBT-AS vs waitlist. Depression, anxiety and rumination all fell significantly. Statistics: not on page.
  - **Linden 2023**: mindfulness "may decrease anxiety and depression" in autistic adults with previous mental health conditions.
  - **Ding 2025**: mindfulness for anxiety, GRADE low (with the inconsistencies noted above).
- **Evidence level: Early.** The trials used therapist-led programmes; app self-help versions have not been tested in autistic adults.
- **Safety and mode:**
  - Self-help as general wellbeing. Clinical use should be pro-guided.
  - The Farias 2020 adverse-event caveats apply.
  - Interoceptive or body-scan focus may be distressing for some users (see 2.6).

### 2.6 Interoceptive training (body-signal awareness)

- **How it works in the app:** heartbeat-detection exercises with feedback. A future option only.
- **Evidence:**
  - **Quadt, Garfinkel, Mulcahy et al. 2021 (ADIE)**, *EClinicalMedicine* 39:101042 ([doaj](https://doaj.org/article/4e3e668627b14a58b84028c527b5141c); [Sussex figshare](https://sussex.figshare.com/articles/journal_contribution/Interoceptive_training_to_target_anxiety_in_autistic_adults_ADIE_a_single-center_superiority_randomized_controlled_trial/23482994)).
    - RCT, N = 121 autistic adults, 6 sessions vs an active control.
    - Trait anxiety (STAI-T) at 3 months: mean difference 3.23 (95% CI 1.13-5.29), d = 0.30 (0.09-0.51).
    - 31% vs 16% no longer met anxiety criteria.
    - Only 50% were retained at 3 months.
    - One adverse event: **cardiac anxiety**.
- **Evidence level: Early.**
- **Safety and mode: pro-guided only.** It was delivered in a lab, and whether it works on a phone is not established. A registered digital-accessibility study (ISRCTN11108223) exists, but the page was blocked (**not checked**).

### 2.7 Burnout-aware pacing and unmasking (autistic-led evidence)

- **How it works in the app:**
  - Energy or "spoons" check-in.
  - Prompts to reduce load and schedule recovery.
  - Permission-giving content about doing things "in an autistic way".
  - Low-demand participation modes in the community (read-only, text-only, no camera).
- **Evidence:**
  - **Raymaker et al. 2020**, *Autism in Adulthood* 2(2), doi:10.1089/aut.2019.0079 ([link](https://pdxscholar.library.pdx.edu/socwork_fac/378)). Community-based participatory research (AASPIRE, an academic-autistic partnership): 19 interviews plus 19 public internet sources.
    - Defines autistic burnout as chronic exhaustion, loss of skills and reduced tolerance to stimulus, distinct from depression.
    - Recovery factors: acceptance and social support, time off and reduced expectations, unmasking.
  - **NICE CG142** 1.1.7 (self-help or support groups) and 1.4.5 (structured leisure programmes) back this as common practice.
- **Evidence level: Common practice / Early.** This is qualitative, participatory evidence on what helps, not an efficacy trial.
- **Safety and mode:**
  - Self-help.
  - Burnout can resemble depression, so the app's crisis and triage gate should still apply.
  - Don't present burnout as a diagnosis.

---

## 3. Body image and body dysmorphia concerns in men

### Clinician-involvement flags (read first)

- **Clinician required:** suspected body dysmorphic disorder, muscle dysmorphia, eating-disorder behaviour (restriction, purging, compulsive exercise despite injury), or anabolic-androgenic steroid (AAS) use or withdrawal. The app's role is psychoeducation, a validated screen if one is adopted, and referral. The app should **not** self-treat these.
- **Muscle dysmorphia:** **Cunningham et al. 2017**, *J Cogn Psychother* 31(4):255-271, doi:10.1891/0889-8391.31.4.255 ([link](https://researchers.mq.edu.au/en/publications/muscle-dysmorphia-an-overview-of-clinical-features-and-treatment-/)): "evidence to inform treatment approaches is sorely lacking". Approaches are borrowed from BDD and eating-disorder treatment.
- **Eating-disorder link:** **Lavender, Brown and Murray 2017**, *Curr Psychiatry Rep* 19(6):32, doi:10.1007/s11920-017-0787-5 ([link](https://scholar.usuhs.edu/en/publications/men-muscles-and-eating-disorders-an-overview-of-traditional-and-m/)). Eating-disorder symptoms occur in "a substantial minority of men", including muscularity-oriented disordered eating. Treatment research is preliminary.
- **Steroid safety:**
  - **Windfeld-Mathiasen et al. 2024**, *JAMA* 331(14):1229-1230, doi:10.1001/jama.2024.3180 ([link](https://jamanetwork.com/journals/jama/article-abstract/2816584)). 1,189 Danish men sanctioned for AAS doping vs 59,450 matched controls.
    - All-cause mortality HR 2.81 (1.98-3.99).
    - Unnatural deaths HR 3.64 (2.22-5.96).
    - Natural deaths HR 2.24 (1.36-3.70).
    - Observational and unadjusted for confounders.
  - **Pope et al. 2014**, *Endocr Rev* 35(3), doi:10.1210/er.2013-1058 ([link](https://www.endocrine.org/publications/scientific-statements/adverse-health-consequences-of-performance-enhancing-drugs)). Endocrine Society statement:
    - Use is linked to increased mortality and to cardiovascular, psychiatric, endocrine, hepatic and other disorders.
    - "The vast majority of PED users are not athletes but rather nonathlete weightlifters."
- **Muscle dysmorphia and steroids:** **Çınaroğlu and Yılmazer 2025**, *Behav Sci* 15(9):1206, doi:10.3390/bs15091206 ([link](https://pmc.ncbi.nlm.nih.gov/articles/PMC12466485)).
  - Muscle dysmorphia severity correlates with obsessive-compulsive traits (r ≈ 0.24).
  - AAS users have higher muscle dysmorphia scores (d ≈ 0.45, no CI).
  - Recommends a non-judgmental harm-reduction approach, because users often don't disclose steroid use.
  - **Caution:** the figures are inconsistent across the paper and rest on few studies.
- **App implication:** content must never promote supplements, cutting or bulking extremes, or "natty or not" comparisons. Add a non-judgmental steroid-information and referral path.

### 3.1 Guided internet or app CBT for BDD-level concerns

- **How it works in the app:** modular CBT (psychoeducation, cognitive restructuring, exposure and response prevention for mirror-checking and camouflaging, relapse prevention) with a trained coach or therapist messaging. Partnership model only.
- **Evidence:**
  - **Harrison et al. 2016**, *Clin Psychol Rev* 48:43-51, doi:10.1016/j.cpr.2016.05.007 ([link](https://discovery.ucl.ac.uk/id/eprint/10057565/)). Meta-analysis of CBT for BDD (all formats), 7 RCTs, N = 299.
    - BDD symptoms: delta = -1.22 (95% CI -1.66 to -0.79).
    - Depression: delta = -0.49 (-0.76 to -0.22).
    - Effects maintained at 2-4 months: delta = -0.89 (-1.24 to -0.54).
  - **Enander et al. 2016 (BDD-NET)**, *BMJ* 352:i241, doi:10.1136/bmj.i241 ([Karolinska news](https://news.ki.se/imagined-ugliness-can-be-treated-with-internet-based-cbt); [thesis record](https://openarchive.ki.se/xmlui/handle/10616/45562)).
    - Therapist-guided iCBT, 12 weeks, N = 94, vs online supportive therapy.
    - Remission: 39% vs 9%. Remission at 2 years: 56%.
    - From 2 Minute Medicine, a secondary summary ([link](https://www.2minutemedicine.com/internet-based-cognitive-behavioral-therapy-effective-for-body-dysmorphic-disorder)): BDD-YBOCS mean difference -7.1 (95% CI -9.8 to -4.4); responders 56% vs 13%. Not verified against the BMJ paper, which was blocked.
  - **Wilhelm et al. 2022 (Perspectives app)**, *Psychother Psychosom* 91(4):277-285, doi:10.1159/000524628 ([link](https://www.ovid.com/journals/pspsbf/pdf/10.1159/000524628~efficacy-of-app-based-cognitive-behavioral-therapy-for-body)).
    - App CBT with a bachelor's-level coach supervised by a clinician, vs waitlist. N = 80, **84% female**.
    - Cohen's d = 1.44. Response 68% vs 14%.
    - No serious adverse events.
- **Evidence level: Moderate.** Large effects, but from small trials with mainly female samples. All tested versions were guided.
- **Safety and mode: pro-guided only.** There is no evidence for an unguided version, and BDD carries elevated suicide risk (not checked here; no figure claimed). Men with muscle dysmorphia were barely represented.

### 3.2 Body functionality appreciation writing ("Expand Your Horizon"-style)

- **How it works in the app:** three short writing prompts over a week about what the body *does*: strength, senses, carrying your kids, playing soccer. Not about how it looks.
- **Evidence:**
  - **Alleva et al. 2018**, *Body Image* 25:85-96, doi:10.1016/j.bodyim.2018.02.009 ([link](https://uwe-repository.worktribe.com/OutputFile/872974)). RCT, **261 women** aged 18-30, online and unguided, vs an active writing control.
    - Appearance satisfaction: B = 0.19 (95% CI 0.06-0.32).
    - Body appreciation: B = 0.16 (0.02-0.30).
    - Effects held at 1 month.
  - **Guest et al. 2024**, *Health Psychol Behav Med* 12(1):2349004, doi:10.1080/21642850.2024.2349004 ([link](https://uwe-repository.worktribe.com/OutputFile/12014358)). Pilot RCT for adults with visible differences; 44 completers, 27% male.
    - Functionality appreciation: group effect F = 4.53, p < .05.
    - Body appreciation: not significant.
- **Evidence level: Early for men.** The RCT evidence is in women.
- **Safety and mode:** self-help, low risk. Its non-appearance focus suits men's muscularity concerns, but that suitability is my inference and untested.

### 3.3 Digital body-image / media-literacy modules (appearance comparison, social media)

- **How it works in the app:**
  - Short lessons on edited and enhanced bodies in fitness media (including undisclosed steroid use).
  - A comparison-tracking exercise.
  - A "curate your feed" challenge.
- **Evidence:**
  - **Liu et al. 2025**, *Interact J Med Res* 14:e72231, doi:10.2196/72231 ([link](https://i-jmr.org/2025/1/e72231)). Digital interventions for children and emerging adults.
    - Body dissatisfaction: SMD -0.38 (95% CI -0.63 to -0.13), 10 RCTs, n = 594.
    - About 80% female; no gender subgroup analysis.
    - 65% of studies at high risk of bias.
  - **Ahuja et al. 2025**, *Adolesc Res Rev* 10:97-143, doi:10.1007/s40894-024-00246-y ([link](https://link.springer.com/article/10.1007/s40894-024-00246-y)). 41 studies, N = 21,707.
    - In boys, effectiveness was "inconclusive", with "no single approach proving universally effective".
    - Some promise for positive body image and embodiment approaches.
  - **Alleva et al. 2015**, *PLoS ONE* 10(9):e0139177, doi:10.1371/journal.pone.0139177 ([link](https://doaj.org/article/3060125db07b4247a7a2480b10d73bc5)). 62 tests, N = 3,846. Body image d+ = 0.38, which shrank to "reliable but of small magnitude" after bias correction.
  - **Liang and Arikkatt 2025**, *J Innov Manag* 10(1):121-132 ([link](https://so03.tci-thaijo.org/index.php/journalcim/article/view/286684)). RCT, 107 Chinese men, online gratitude and body-appreciation group counselling. Improvement reported, but statistics not on page.
- **Evidence level: Early for adult men.** It is Moderate for mixed or female youth samples, and inconclusive in boys.
- **Safety and mode:** self-help. Avoid showing "ideal" bodies, even as counter-examples.

### Not found or not checked (body image)

- Unguided self-help CBT for body image in men: no trial found.
- Self-compassion for male body image: not searched to completion.
- The 2024 meta-analysis of psychological treatments for BDD (PMC11650169): blocked, **not checked**.

---

## 4. Sources I could not open (not checked)

| Source | What I needed | Status |
|---|---|---|
| Furukawa 2021 full text | Cognitive restructuring and therapeutic-relationship components | Abstract only |
| RESiLIENT full text (nature.com) | Cognitive restructuring component estimate | Blocked |
| Ferrari 2019 full text | Total N and CIs | Not on page |
| Cavanagh 2014 self-help mindfulness/ACT meta-analysis (contextualscience.org) | Effect sizes | Page gave none |
| Linden 2023 full text (PMC9806485) | Effect estimates | reCAPTCHA |
| ADEPT full report | PHQ-9 results and adverse events | Not on page |
| NICE CG142 overview | Publication and update dates | Site error |
| BDD-NET BMJ paper | Effect sizes | Secondary summary used instead |
| Narrative review of eating-disorder epidemiology in males (PMC4940910; authors and year not verified) | Prevalence figures | reCAPTCHA |
| AAS adverse-effects review (PMC7832337) | Harm details | reCAPTCHA |
| Ahuja 2025 | Full author list | Truncated on page |
| ISRCTN11108223 (digital interoceptive therapy) | Study details | Blocked |
