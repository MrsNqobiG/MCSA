# MCSA staff wellbeing: evidence notes

Compiled 2026-10-25. Research only, not a spec.

How this was done: every source below was opened with WebFetch. The fetch tool returns a summary made by a smaller model, not the raw page, so every number here comes from that summary. Before any number goes into a spec or funding document, check it against the original PDF. Pages that were blocked or could not be opened are listed at the end. Nothing was bypassed.

Confidence scale:
- High: systematic review, meta-analysis or guidance body, and the numbers were seen on an opened page.
- Medium: a single good study, or a review of weak studies.
- Low: small, qualitative or conference-only work, or the numbers were not seen.

---

## Topic 1. Content moderators: distress, PTSD and what protects them

### 1a. Prevalence (US and international moderators)
- **Finding:** About a quarter of moderators screened positive for PTSD on a self-report measure, and almost half screened positive for depression. A clinician-run interview found far less current PTSD.
- **Numbers:**
  - International sample (N=166): PTSD 25.9% (PDS-5), depression 48.5% (PHQ-9), somatic symptoms 68.7%.
  - US moderators (n=19): PTSD 26.3% on self-report, against 15.4% in the tech-support comparison group (n=26). Interviewer-rated current PTSD was 5.3% against 0.0%.
  - The paper's text and its tables disagree slightly in places (26.5% vs 26.3%; 18.0% vs 18.3%).
- **Protective associations:** better workplace culture went with lower depression. Social support and telling more people about the job went with lower PTSD and depression.
- **Recommended but not tested here:** exposure limits.
- **Citation:** Gauthier GM, Ali E, Asim A, Cornell-Maier S, Zoellner LA. "I've Seen Enough: Measuring the Toll of Content Moderation on Mental Health." arXiv preprint 2511.09813 (2025, not peer-reviewed as seen).
- **URL opened:** https://arxiv.org/pdf/2511.09813
- **Confidence:** Medium-low. It is a preprint, the clinical subsample is tiny (n=19), and the design is cross-sectional, so it cannot show cause.

### 1b. Prevalence and workplace factors (UK/Europe)
- **Finding:** Most moderators reported clinically relevant distress. More frequent exposure went with more distress and more secondary trauma. Supportive colleagues and being told the work matters went with less of both. Feeling bad about taking breaks went with more distress.
- **Numbers:**
  - Core-10: 6.9% in the healthy range, 34.6% moderate to severe.
  - 27.4% had low wellbeing.
  - Supportive colleagues: Core-10 B=-3.83, secondary trauma (SVTS) B=-6.01.
  - Feedback that the work matters: Core-10 B=-3.08.
  - "I feel bad when I take breaks": Core-10 B=+3.49, SVTS B=+8.09.
  - The link between daily exposure and outcomes stopped being significant once workplace factors were added to the model.
  - N about 167-188, depending on the measure.
- **Citation:** Spence R, Bifulco A, Bradbury P, Martellozzo E, DeMarco J. Content moderator mental health, secondary trauma, and well-being: a cross-sectional study. Cyberpsychology, Behavior, and Social Networking. 2024;27(2):149-155. doi:10.1089/cyber.2023.0298
- **URLs opened:**
  - https://mdx-repository.prod-uk.cayuse.com/download/a582daac2c4d0a1a87e0e74ecd8e7da2df46d68e691834dc0dfde59e5f715d10/283745/Rapid_Communication_Version.pdf
  - https://repository.mdx.ac.uk/item/y5894
- **Confidence:** Medium. The journal is peer-reviewed, but the sample is non-random and the design cross-sectional.

### 1c. Replication: coping style and wellbeing services
- **Finding:** At one company, using the wellbeing (counselling-type) service went with lower secondary trauma but not with lower distress. Worry about confidentiality went with worse outcomes on every measure. Problem-focused coping was protective.
- **Numbers:**
  - N=160 (about 80% of staff).
  - 33.8% moderate-to-severe distress.
  - 28.8% low wellbeing.
  - Among service users, 60.6% felt valued or heard, and 40% said the service improved their mental health.
- **Citation:** Spence R, DeMarco J. Content Moderator Mental Health and Associations with Coping Styles: Replication and Extension of Previous Studies. Behavioral Sciences. 2025;15(4):487. doi:10.3390/bs15040487
- **URLs opened:**
  - https://www.preprints.org/manuscript/202502.0160/v1 (preprint page that notes the published version)
  - https://www.mdpi.com/2076-328x/15/4/487/review_report
- **Confidence:** Medium. Single company, cross-sectional.

### 1d. Qualitative account of harms (moderators of child sexual abuse material)
- **Finding:** Moderators described intrusive images, avoidance, hypervigilance, emotional numbing, cynicism and sleep problems, a pattern consistent with a trauma response. Quotas, throughput pressure and poorly designed tools added to the stress.
- **Blurring caveat:** the authors note that blurring-type tools are "not necessarily considered useful by moderators", citing another 2023 study of theirs (not opened).
- **Numbers:** n=11, interviews, no prevalence figures.
- **Citation:** Spence R, Bifulco A, Bradbury P, Martellozzo E, DeMarco J. The psychological impacts of content moderation on content moderators: A qualitative study. Cyberpsychology: Journal of Psychosocial Research on Cyberspace. 2023;17(4):Article 8. doi:10.5817/CP2023-4-8
- **URL opened:** https://cyberpsychology.eu/article/download/33166/31874
- **Confidence:** Low for generalising (qualitative, n=11). Medium as a description of the kinds of harm.

### 1e. Interventions: grayscale and blur (the main intervention evidence)
- **Grayscale study**
  - **Finding:** In a live review setting with a pre/post design, grayscale "significantly" changed the emotional impact of reviews, measured with PANAS. Full blur was "challenging to reviewers".
  - **Numbers:** sample size and effect sizes were not on the page I opened.
  - **Citation:** Karunakaran S, Ramakrishan R. Testing Stylistic Interventions to Reduce Emotional Impact of Content Moderation Workers. Proceedings of the AAAI Conference on Human Computation and Crowdsourcing (HCOMP). 2019;7(1):50-58. doi:10.1609/hcomp.v7i1.5270
  - **URL opened:** https://ojs.aaai.org/index.php/HCOMP/article/view/5270 (abstract page; the full PDF was not opened)
  - **Confidence:** Low-medium. Conference paper by Google staff, and I did not see the numbers.
- **Interactive blur study**
  - **Finding:** On Mechanical Turk, interactive blur (hover-to-reveal or slider) kept accuracy and speed the same as no blur. Fixed blur lowered accuracy.
  - **Numbers:**
    - Hover was significantly less emotionally exhausting than no blur (p<0.05).
    - Slider raised positive affect (p<0.05).
    - No difference in negative affect.
    - Completion time p=0.87.
    - 100 assignments per stage; per-condition sample sizes are unclear.
  - **Citation:** Das A, Dang B, Lease M. Fast, Accurate, and Healthier: Interactive Blurring Helps Moderators Reduce Exposure to Harmful Content. HCOMP 2020;8(1):33-42. doi:10.1609/hcomp.v8i1.7461
  - **URLs opened:**
    - https://ojs.aaai.org/index.php/HCOMP/article/view/7461
    - https://cdn.aaai.org/ojs/7461/7461-64-10811-1-2-20200924.pdf
  - **Confidence:** Low-medium. The participants were crowd workers in a single short session, not professional moderators, and long-term exposure was not tested.

### 1f. Vendor resilience programme (shows "training alone" is not proven)
- **Finding:** Over 16 months on a resilience-training programme, moderators' burnout rose slightly, while compassion satisfaction and resilience fell slightly. Secondary traumatic stress did not change.
- **Numbers:**
  - Burnout 17.50 to 18.65 (d=0.22).
  - Compassion satisfaction d=-0.26.
  - N=311, with n=131 at the last timepoint.
- **Bias:** there was no control group, and the authors work for the vendor (TaskUs).
- **Citation:** Savio MT, Balammal A, de Villa JC, Perez J, Huang X, Guevara RL. Longitudinal comparison of psychological outcomes of professional content moderators engaged in resilience training program. Frontiers in Psychiatry. 2025;16:1666543. doi:10.3389/fpsyt.2025.1666543
- **URL opened:** https://www.frontiersin.org/journals/psychiatry/articles/10.3389/fpsyt.2025.1666543/abstract
- **Confidence:** Low for effectiveness (uncontrolled, conflict of interest).

### Not found for Topic 1
- No RCT or systematic review of exposure caps, rotation, or counselling for moderators.
- No guidance-body standard was opened.
- A 2026 Springer paper (Psychological Research, doi 10.1007/s00426-026-02241-5) appeared in search results for grayscale/blur and negative affect. The fetch failed, so it was **not opened**.
- PMC12024403 (a moderator article) was blocked by a captcha, so it was **not opened**.

---

## Topic 2. Vicarious/secondary traumatic stress and burnout in mental-health professionals and crisis-line workers

### 2a. Burnout prevalence and determinants in mental-health professionals (meta-analysis)
- **Finding:** About 4 in 10 mental-health professionals have high emotional exhaustion.
  - Linked to more burnout: high workload or caseload, role conflict or ambiguity, and lack of or inadequate clinical supervision.
  - Protective: autonomy or job control, and fair treatment and reward.
- **Numbers:**
  - 62 studies, of which 33 were meta-analysed (n=9,409).
  - High emotional exhaustion 40% (95% CI 31-48%).
  - High depersonalisation 22% (15-29%).
  - Low personal accomplishment 19% (13-25%).
- **Citation:** O'Connor K, Muller Neff D, Pitman S. Burnout in mental health professionals: A systematic review and meta-analysis of prevalence and determinants. European Psychiatry. 2018;53:74-99. doi:10.1016/j.eurpsy.2018.06.003
- **URL opened:** https://www.cambridge.org/core/services/aop-cambridge-core/content/view/8DE6B29F7AD65E2442726CA8D1F7F876/S0924933800008609a.pdf/burnout-in-mental-health-professionals-a-systematic-review-and-meta-analysis-of-prevalence-and-determinants.pdf
- **Confidence:** High for prevalence. Medium for determinants, which are correlational.

### 2b. Risk factors for secondary traumatic stress (meta-analysis)
- **Finding:**
  - Linked to more secondary traumatic stress (small effects): larger trauma caseload and personal trauma history.
  - Protective (small effects): work support and social support.
- **Numbers:**
  - 38 studies, 17 risk factors.
  - Trauma caseload volume r=.16, frequency r=.12, ratio r=.19.
  - Personal trauma history r=.19.
  - Work support r=-.17 and social support r=-.26. The page printed these as ".17/.26" and described them as small negative effects.
  - Supervision was not reported on the page I opened.
- **Citation:** Hensel JM, Ruiz C, Finney C, Dewa CS. Meta-analysis of risk factors for secondary traumatic stress in therapeutic work with trauma victims. Journal of Traumatic Stress. 2015;28(2):83-91. doi:10.1002/jts.21998
- **URL opened:** https://switchboardta.org/evidence/metaanalysis-of-risk-factors-for-secondary-traumatic-stress-in-therapeutic-work-with-trauma-victims/ (an evidence summary site, not the journal; the journal page was not opened)
- **Confidence:** Medium-high. It is a meta-analysis, but I read it through a secondary summary page.

### 2c. Crisis-line volunteers (systematic review)
- **Finding:** Crisis-line volunteers are at higher risk of declining wellbeing, although many also report satisfaction.
  - Protective: supervision, training, and feeling appreciated.
  - Linked to more stress or less posttraumatic growth: urgent calls, longer total call time per shift, and more calls per shift.
- **Numbers:**
  - 13 studies, 5 rated low quality, samples of 15-216.
  - Prevalence of declined wellbeing ranged from 3% to 77%, depending on the measure.
  - Supervisory alliance and trauma-related belief disruption r=-0.36.
  - Personal trauma history and distress r=0.28.
  - 67% named supervisor support and 67% named feeling appreciated as ways to manage burnout.
  - Shift length itself was not studied.
- **Citation:** Willems R, Drossaert C, Vuijk P, Bohlmeijer E. Impact of Crisis Line Volunteering on Mental Wellbeing and the Associated Factors: A Systematic Review. International Journal of Environmental Research and Public Health. 2020;17(5):1641. The DOI was not shown on the pages I opened; it is probably 10.3390/ijerph17051641 but is unverified.
- **URLs opened:**
  - https://ideas.repec.org/a/gam/jijerp/v17y2020i5p1641-d327958.html
  - https://mdpi-res.com/d_attachment/ijerph/ijerph-17-01641/article_deploy/ijerph-17-01641.pdf
- **Confidence:** Medium. A good review of weak studies.

### 2d. Telephone crisis support workers (systematic review)
- **Finding:** Telephone crisis workers show signs of vicarious trauma, stress, burnout and psychiatric disorder, and may respond less well to callers when they are distressed. The evidence is sparse.
- **Numbers:** 7 of 113 identified studies were included.
- **Citation:** Kitchingman TA, Wilson CJ, Caputi P, Wilson I, Woodward A. Telephone crisis support workers' psychological distress and impairment: A systematic review. Crisis. 2018;39(1):13-26.
- **URL opened:** https://ro.uow.edu.au/smhpapers/5361
- **Confidence:** Medium-low (few, weak studies).

---

## Topic 3. Clinical supervision and debriefing

### 3a. Single-session psychological debriefing: no benefit, possible harm (Cochrane)
- **Finding:** Single-session individual debriefing after trauma did not prevent PTSD or reduce distress, and one trial found more PTSD at one year in the debriefed group.
- **Numbers:**
  - 15 trials, mostly poor quality.
  - PTSD at one year in one trial: OR 2.51 (95% CI 1.24-5.09).
  - PTSD severity at 6-13 months: SMD 0.26 (0.01-0.50). This means slightly worse with debriefing, not better.
- **Citation:** Rose SC, Bisson J, Churchill R, Wessely S. Psychological debriefing for preventing post traumatic stress disorder (PTSD). Cochrane Database of Systematic Reviews. 2002, Issue 2. Art. No. CD000560. doi:10.1002/14651858.CD000560
- **URL opened:** https://www.cochrane.org/evidence/CD000560_psychological-debriefing-preventing-post-traumatic-stress-disorder-ptsd
- **Confidence:** High on the core conclusion. Note it dates from 2002, and the trials were of trauma victims, not staff.

### 3b. NICE PTSD guideline (NG116, December 2018)
- **Finding:** NICE says: "Do not offer psychologically-focused debriefing for the prevention or treatment of PTSD".
- **URL opened:** https://gpnotebook.com/pages/evidence-based-medicine/indications-for-cognitive-behavioural-therapy/cbt-in-post-traumatic-stress-disorder (a secondary clinical reference quoting NICE).
- **Not opened:** the NICE pages themselves (https://www.nice.org.uk/guidance/ng116/chapter/recommendations and the PDF) failed to fetch (client_error).
- **Confidence:** Medium until the wording is checked on nice.org.uk.

### 3c. Supporting staff after a difficult event (evidence briefing)
- **Finding:** The briefing restates that debriefing does not reduce PTSD risk and may increase long-term distress in the highest-risk people. It points to Psychological First Aid (meeting needs and connecting people with support, without requiring them to talk through the event), and to NICE NG212 (2022), which says organisations should have a plan for traumatic events at work.
- **Citation:** Research in Practice / Bristol City Council. Supporting staff following a difficult event (Evidence Briefing #16). May 2024.
- **URL opened:** https://researchinpractice.org.uk/media/ra3h2thk/16-connected-briefing_-supporting-staff-following-a-difficult-event_0524.pdf
- **Confidence:** Medium as a secondary summary. The NG212 wording was not checked on nice.org.uk.

### 3d. Burnout interventions for mental-health providers (meta-analysis): supervision not shown to work as an intervention
- **Finding:** Burnout interventions have a small overall effect. Job training or education was the most effective organisational type. Clinical supervision, co-worker support groups, job redesign and team communication, grouped together, showed no effect.
- **Numbers:**
  - 27 samples, 1,894 workers.
  - Overall g=0.13 (95% CI 0.04-0.22).
  - Training: g=0.21 on composite burnout.
  - "Other organisational" group, which includes supervision: g=-0.05, not significant (k=7).
  - Person-directed interventions on emotional exhaustion: g=0.38 (k=6).
- **Citation:** Dreison KC, Luther L, Bonfils KA, Sliter MT, McGrew JH, Salyers MP. Job burnout in mental health providers: A meta-analysis of 35 years of intervention research. Journal of Occupational Health Psychology. 2018;23(1):18-30. doi:10.1037/ocp0000047
- **URL opened:** https://scholarworks.iupui.edu/bitstream/handle/1805/17467/Dreison_2018_job.pdf?sequence=1
- **Confidence:** High that the effects are small. Low on supervision specifically, because it was pooled with other interventions and k is small.
- **Read with 2a:** inadequate supervision is linked to burnout in surveys, but adding supervision as an intervention is not proven to reduce it.

### 3e. Clinical supervision and nurses (systematic review)
- **Finding:** Clinical supervision was linked to better job satisfaction and, in some studies, less burnout and stress. One controlled study found no change in burnout. There is no agreed standard for how often supervision should happen.
- **Numbers:** 8 studies, 2 of them RCTs, about 1,259 participants.
- **Citation:** Hudays A, Gary F, Voss JG, Hazazi A, Arishi A, Al-sakran F. Job Satisfaction of Nurses in the Context of Clinical Supervision: A Systematic Review. IJERPH. 2024;21(1):6. doi:10.3390/ijerph21010006
- **URL opened:** https://mdpi.com/1660-4601/21/1/6
- **Confidence:** Low-medium. Small, mixed studies, and the participants are nurses, not psychologists.

### 3f. Schwartz Rounds (group reflective practice for healthcare staff)
- **Finding:** Among staff who attended Rounds, the share with poor psychological wellbeing roughly halved. Non-attenders barely changed.
- **Numbers:**
  - GHQ-12 poor wellbeing: 25% to 12% in attenders (p<0.05), 37% to 34% in non-attenders.
  - 500 people answered both survey waves.
- **Citation:** Maben J, Taylor C, Dawson J, et al. A realist informed mixed-methods evaluation of Schwartz Center Rounds in England. Health Services and Delivery Research. 2018;6(37).
- **URL opened:** https://doaj.org/article/327c15d1251e484cb060cc0f37f7a880
- **Confidence:** Medium. Not randomised, self-report, and attenders self-select.

---

## Topic 4. Peer mentors / peer support workers' wellbeing

### 4a. Umbrella review of peer support in mental health
- **Finding:**
  - Benefits for peer workers: better wellbeing and recovery, more self-esteem, social inclusion, and a route back into work.
  - Risks: the role can remind workers of their own illness, heavy workloads, "triggering" content, poorly defined roles and boundaries, low pay, and stigmatising attitudes from other staff.
  - Supports named: training before starting and ongoing, regular clinical supervision, clear role definition, a "keeping well at work" plan, a supportive culture, and access to a wider peer network.
- **Numbers:** 35 reviews covering 426 studies. Evidence on peer workers' own experiences was rated **critically low quality** (AMSTAR 2).
- **Citation:** Cooper RE, Saunders KRK, Greenburgh A, et al. The effectiveness, implementation, and experiences of peer support approaches for mental health: a systematic umbrella review. BMC Medicine. 2024;22:72. doi:10.1186/s12916-024-03260-y
- **URLs opened:**
  - https://ueaeprints.uea.ac.uk/94865/1/s12916_024_03260_y.pdf
  - https://www.kcl.ac.uk/news/researchers-at-kings-and-ucl-lead-one-of-the-largest-reviews-of-peer-support-in-mental-health
- **Confidence:** Medium for the list of risks and supports. Low for any effect sizes, since the evidence is critically low quality.

### 4b. Substance-use peer workers (US scoping review)
- **Finding:** Supportive supervision was the factor discussed most often, and was linked to lower burnout and better retention. Role confusion and "role drift" were common. Low pay and limited chances to advance hurt retention.
- **Numbers:**
  - 20 studies.
  - Burnout or exhaustion reported by about one-third to two-thirds of respondents in the quantitative studies.
  - Supervision discussed in 13 articles, 10 of them describing it as a facilitator.
- **Citation:** Bell JS, Watson DP, Griffin T, et al. Workforce outcomes among substance use peer supports: a scoping review of individual and organizational influences. Frontiers in Public Health. 2025;12:1515264. doi:10.3389/fpubh.2024.1515264
- **URL opened:** https://www.frontiersin.org/journals/public-health/articles/10.3389/fpubh.2024.1515264/pdf
- **Confidence:** Medium-low. US only, a different population (substance use), and mostly cross-sectional.

### Gap for Topic 4
- Not found: no studies of paid, non-clinical peer mentors for men specifically, and no studies of peer mentors in South Africa.

---

## Topic 5. Recognition and gratitude at work (evidence is thin)

### 5a. Gratitude letter for healthcare workers
- **Finding:** One week after a single online gratitude-letter exercise, emotional exhaustion, happiness and work-life balance improved.
- **Numbers:** n=1,575. I did not see the effect sizes.
- **Design caveat:** the source describes itself both as randomised between two prompts and as a cohort study. There was no no-treatment control.
- **Citation:** Adair KC, Rodriguez-Homs LG, Masoud S, Mosca PJ, Sexton JB. Gratitude at Work: Prospective Cohort Study of a Web-Based, Single-Exposure Well-Being Intervention for Health Care Workers. Journal of Medical Internet Research. 2020;22(5):e15562. doi:10.2196/15562
- **URL opened:** https://doaj.org/article/b8a1bc042ed245cd886aeafcf77926a2
- **Confidence:** Low. No real control group and one-week follow-up.

### 5b. "Three Good Things" texts for healthcare workers (RCT)
- **Finding:** Positive affect rose briefly but mostly faded by month 3. There was no effect on depression, gratitude or life satisfaction. Burnout was not measured.
- **Numbers:** n=223; positive affect P=.03; depression P=.75. The trial was underpowered.
- **Citation:** Gold KJ, Dobson ML, Sen A. "Three Good Things" Digital Intervention Among Health Care Workers: A Randomized Controlled Trial. Annals of Family Medicine. 2023;21(3):220-226. doi:10.1370/afm.2963
- **URL opened:** https://www.annfammed.org/content/21/3/220.full.pdf
- **Confidence:** Medium that the effect is small or short-lived.

### 5c. Receiving thanks increases helping (lab experiments, with a caveat)
- **Finding:** In lab experiments, people who were thanked helped more afterwards.
- **Caveat:** the Many Co-Authors project records that Gino ran Experiments 1 and 2, and that co-author Grant never had the raw data for them. Grant says he is exploring replication.
- **Citation:** Grant AM, Gino F. A little thanks goes a long way: Explaining why gratitude expressions motivate prosocial behavior. Journal of Personality and Social Psychology. 2010. doi:10.1037/a0017935
- **URL opened:** https://development.manycoauthors.org/gino/123 (the integrity page; the paper itself was not opened)
- **Confidence:** Low. Do not rely on it.

### 5d. Manager-led gratitude dialogue groups
- **Finding:** A controlled study of manager-led gratitude dialogue groups reported better wellbeing, engagement and job satisfaction.
- **Numbers:** the sample size was not on the page I opened, nor was the allocation method.
- **Citation:** Harty B, Gustafsson J-A, Thorén M, Möller A, Björkdahl A. WORK. 2025;80(1):233-246. doi:10.3233/WOR-220604
- **URL opened:** https://journals.sagepub.com/doi/abs/10.3233/WOR-220604
- **Confidence:** Low.

### Not opened or not found for Topic 5
- Not opened: Komase et al., "Effects of gratitude intervention on mental health and well-being among workers: A systematic review" (Journal of Occupational Health, PMC8582291). PMC was blocked by a captcha and I found no other copy.
- Not found: no solid peer-reviewed evidence linking recognition or thank-you messages to staff **retention**. Search results here were vendor reports (Workhuman/Gallup), which I did not use.

---

## Topic 6. South African evidence

### 6a. SA clinical and counselling psychologists
- **Finding:** About half had moderate to high burnout. Predictors included age, gender, weekly client hours, years in practice, and trouble getting paid by medical aids.
- **Numbers:** n=238, randomly sampled.
- **Citation:** Jordaan I, Spangenberg J, Watson M, Fouché P. Burnout and its correlates in South African clinical and counselling psychologists. Acta Academica. 2007;39(1):176-201. doi:10.38140/aa.v39i1.1135
- **URLs opened:**
  - https://journals.ufs.ac.za/index.php/aa/article/view/1135
  - https://scholar.ufs.ac.za/items/d9a203a9-4975-40e2-b111-269f8e3d8175/full
- **Confidence:** Medium, but the data are about 19 years old.

### 6b. Lay HIV counsellors, Tshwane
- **Finding:** Counsellors reported high emotional exhaustion and depression, alongside a sense of accomplishment. The authors recommend training and supervision.
- **Numbers:** n=50; figures were not on the page I opened.
- **Citation:** Visser MJ, Mabota PM. The emotional wellbeing of lay HIV counselling and testing counsellors. African Journal of AIDS Research. 2015;14(2):169-177. doi:10.2989/16085906.2015.1040812
- **URL opened:** https://repository.up.ac.za/items/266701fa-b94d-46bd-bf67-0e5f1318382b/full
- **Confidence:** Low-medium. Small study, but the closest SA match to paid lay or peer workers.

### 6c. Volunteer telephone counsellors at an unnamed SA organisation
- **Finding:** Counsellors found the role challenging but manageable and meaningful. Coping came through connection, mindful practice, and deliberately disengaging after calls.
- **Numbers:** n=12, qualitative.
- **Citation:** Cerf T. Coping strategies and resources of volunteer telephone counsellors at a South African organisation: An exploratory study. Master's thesis, University of Cape Town, 2025. http://hdl.handle.net/11427/41526
- **URL opened:** https://open.uct.ac.za/items/ccc6e945-fa5f-4f6e-8fc4-9fd7eb53facd/full
- **Confidence:** Low. The organisation is not named on the page, so do not assume it is LifeLine or SADAG.

### 6d. Volunteer trauma counsellors, Mon Ami Trauma Troops
- **Finding:** With few resources, the organisation reduced risk through "strong bonds, collective identity and an ethos of care."
- **Numbers:** n=12, qualitative.
- **Citation:** Henning-Pugh M, Frith H, Mon Ami Trauma Troops. Exploring the delivery of community-based trauma support by volunteer counsellors in a South African context. Journal of Community & Applied Social Psychology. 2023. doi:10.1002/casp.2742
- **URL opened:** https://openresearch.surrey.ac.uk/esploro/outputs/journalArticle/Exploring-the-delivery-of-communitybased-trauma/99816363002346
- **Confidence:** Low.

### 6e. Volunteer crisis-centre counsellors, Durban North/Umhlanga
- **Finding:** Counsellors named debriefing, social support and organisational support as coping resources.
- **Numbers:** n=6, qualitative.
- **Citation:** Attwood C. An Interpretative Phenomenological Analysis of the Volunteer Crisis Centre Counsellor's Experience of Working with Victims of Crime. MSocSci dissertation, University of KwaZulu-Natal, 2016.
- **URL opened:** https://researchspace.ukzn.ac.za/bitstreams/286b743e-d68b-4840-b84b-1d62652be1b2/download
- **Confidence:** Low.

### Not found for Topic 6
- No peer-reviewed study of SADAG or LifeLine volunteers' burnout or wellbeing.
- No SA study of content moderators.
- No SA prevalence data for crisis workers.

---

## Topic 7. Gamification and leaderboards for staff doing emotionally demanding work

### 7a. Gamification at work: harms
- **Finding:** Gamified work harmed frontline employees' engagement and wellbeing in retail and telemarketing. Whether employees were willing to take part moderated the harm.
- **Design:** interviews plus two field experiments; sample sizes were not on the page I opened.
- **Citation:** Hammedi W, Leclercq T, Poncin I, Alkire (Née Nasr) L. Uncovering the dark side of gamification at work: Impacts on engagement and well-being. Journal of Business Research. 2021;122:256-269. doi:10.1016/j.jbusres.2020.08.032
- **URL opened:** https://researchportal.unamur.be/en/publications/uncovering-the-dark-side-of-gamification-at-work-impacts-on-engag
- **Confidence:** Medium. Peer-reviewed field experiments, but I did not see the numbers.

### 7b. Consent decides whether games help or hurt
- **Finding:** "games, when consented to, increase positive affect at work, but, when consent is lacking, decrease positive affect." Consent comes from legitimacy and a sense of personal agency.
- **Citation:** Mollick ER, Rothbard N. Mandatory Fun: Consent, Gamification and the Impact of Games at Work. Wharton School Research Paper, SSRN 2277103, revised 2014. doi:10.2139/ssrn.2277103
- **URL opened:** https://papers.ssrn.com/abstract=2277103
- **Confidence:** Medium-low. A working paper, and I found no journal version.

### 7c. Leaderboards act like hard goals
- **Finding:** Leaderboards act like difficult goals, because people aim for the top. That raises output on simple tasks, which would be a risk wherever speed or volume harms quality of care.
- **Design:** lab brainstorming task; no wellbeing measures; sample size not seen.
- **Citation:** Landers RN, Bauer KN, Callan RC. Gamification of task performance with leaderboards: A goal setting experiment. Computers in Human Behavior. 2017;71:508-515. doi:10.1016/j.chb.2015.08.008
- **URL opened:** https://experts.umn.edu/en/publications/gamification-of-task-performance-with-leaderboards-a-goal-setting/
- **Confidence:** Medium for the mechanism, low for transfer to care work.

### 7d. Systematic review of gamification and employee wellbeing
- **Citation:** Lehtoranta S, Xi N, Hamari J. Gamification and Employee Well-being: A Systematic Literature Review. HICSS-57, 2024. 30 empirical studies.
- **URL opened:** https://aisel.aisnet.org/hicss-57/ks/digitization_of_work/5. The abstract does not state the direction of the findings, and I did not open the full PDF.
- **Confidence:** Not usable yet.

### Not found for Topic 7
- No study of gamification or leaderboards for crisis, mental-health or moderation staff in particular.
- The supporting reasons in this domain are indirect: Spence 2024 found that "feeling bad when taking breaks" went with distress, and moderators in Spence 2023 named accuracy and throughput quotas as stressors, and Willems 2020 found that more calls per shift went with less posttraumatic growth.

---

## Blocked or not-opened pages (nothing was bypassed)
- https://pmc.ncbi.nlm.nih.gov/articles/PMC12024403/ (captcha)
- https://pmc.ncbi.nlm.nih.gov/articles/PMC7084397 (captcha; I used the MDPI PDF and RePEc instead)
- https://pmc.ncbi.nlm.nih.gov/articles/PMC11704991 (captcha; a systematic review on personal trauma and secondary traumatic stress in mental-health professionals; not used)
- PMC8582291, Komase gratitude systematic review (captcha; no alternative copy found)
- https://link.springer.com/article/10.1007/s00426-026-02241-5 (fetch failed)
- https://mattlease.com/papers/steiger-chi21.pdf (Steiger et al., CHI 2021 review of moderator wellbeing; permission not granted)
- https://cdn.aaai.org/ojs/5270/... (full PDF of the Karunakaran grayscale paper; permission not granted)
- https://www.mdpi.com/1660-4601/17/5/1641/ (provenance refused; I used the mdpi-res PDF instead)
- https://www.nice.org.uk/guidance/ng116/chapter/recommendations and the NG116 PDF (client_error)
- https://scholarspace.manoa.hawaii.edu/... (Cloudflare check; I used the AIS eLibrary record instead)
