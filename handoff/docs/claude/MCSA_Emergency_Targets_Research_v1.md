# MCSA emergency-path targets: research and proposal (7 Nov 2026)

**Status:** PROPOSAL. Nothing here is decided. The operator picks the targets. Staffing targets also need the clinical lead.

## Limits (read first)
- **Sources not read:**
  - Alex Russell's "Performance Inequality Gap 2026": the site blocks automated reading (robots.txt), so I didn't use it.
  - Opensignal's South Africa report (Nov 2026): the fetch failed.
  - SAMHSA's full 2025 crisis guidelines: the summaries I read give no timeframes.
- **Sources read only in part:**
  - NENA STA-020.2-2026: §1–§5.6 verbatim; the rest only as a summary.
  - GAO-26-108114: the first third verbatim; the rest as a summary. Figures marked (summary) are not quotes.
- **Standards I didn't search for:** South African emergency-centre answering standards, and app uptime standards. For uptime I found no single industry standard, so the uptime row is my proposal with no source.
- **Different kinds of target:** the human targets (how fast a person answers) depend on staffing MCSA doesn't have yet. The tech targets depend on code. These are kept apart below.
- **Nothing measured yet:** none of these targets has been measured on the current build.

## What the standards say

| Area | Standard or benchmark | Source |
|---|---|---|
| Emergency call answering (US 911) | 90% of calls answered within 15 s (SHALL); 95% within 20 s (SHOULD). Covers text messages too. Timed from call arrival until two-way communication can begin. Measured monthly. | NENA STA-020.2-2026 §4.1 |
| Emergency call processing | Imminent threat: dispatchable within 60 s; other emergencies: within 90 s (SHOULD) | NENA STA-020.2-2026 §5.1 |
| Crisis line answer rate (US 988) | Calls about 83% (Jul 2022) rising to about 90% (Sep 2025) overall. In-state median for calls about 88%; texts about 60%; chats about 55% (Sep 2025). (summary) | GAO-26-108114 (1 Jul 2026) |
| Crisis line goal | SAMHSA goal: local centres to "answer more than 90 percent of the texts and chats" by Sep 2026 | GAO-26-108114 |
| Crisis line time to answer | Calls 31–39 s overall; texts 44 s to over 12 min; chats 27 s to over 4 min (Jul 2022–Sep 2025, summary). In-state medians, Sep 2025: calls 22 s, texts 28 s, chats 28.5 s. | GAO-26-108114 |
| Crisis line rerouting | Unanswered contacts go to national backup after "generally 2 minutes for calls and 5 minutes for texts and chats" | GAO-26-108114 |
| Follow-up after a mental-health crisis visit | HEDIS FUM: follow-up within 7 days (and within 30 days) of an emergency-department visit for mental illness or self-harm | Johns Hopkins Health Plans summary of HEDIS FUM |
| Web speed (Google Core Web Vitals) | Good at the 75th percentile: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1. Poor: > 4 s, > 500 ms, > 0.25. Same thresholds on mobile and desktop. | web.dev "Web Vitals"; "Defining the thresholds" |
| Why those numbers | Research points to 100 ms as good for interactions. Google chose 200 ms because "achievable by existing web content" was a criterion. 1.5–2 s LCP was "not consistently achievable" for typical sites. | web.dev "Defining the thresholds" |
| Accessibility | WCAG AA contrast 4.5:1; AAA (criterion 1.4.6) 7:1 | WCAG 2.x (from knowledge; not re-fetched today) |

## Proposed MCSA targets (above the standards)

### Tech targets (code; Claude/Manus can build and test these)

| # | What | Proposed target | Standard it beats | How measured |
|---|---|---|---|---|
| T1 | Help reachable | 3 taps or fewer, offline, every screen, 100% (already LOCKED) | no standard | e2e test on every route |
| T2 | Help card shows | Under 1 s at the 95th percentile from the phone's cache (offline); under 2.5 s at p95 on a throttled slow network with nothing cached; under 50 KB, no JavaScript needed | Google's 2.5 s at p75 for ordinary pages | Playwright with network throttling; offline reload test |
| T3 | Dialling | One tap from the help card opens the dialler; works with the server down and with no data | NENA counts from call arrival; this happens before that | e2e test with the server stopped |
| T4 | App screens | LCP ≤ 2.0 s, INP ≤ 100 ms, CLS ≤ 0.05, at p90 on a throttled mid-range phone profile | Google: 2.5 s / 200 ms / 0.1 at p75 | lab runs per route (field data needs a privacy-safe method, OPEN) |
| T5 | Help request confirmed | Tap to "Sent to the on-call team" in 2 s or less, 99% of the time with signal; with no signal, the clock state shows at once and the request sends within 10 s of signal returning | no standard found | `tools/load.mjs` plus gameday and Playwright fault specs (already in the repo) |
| T6 | Nothing lost, nothing doubled | 0 lost queued help requests, 0 duplicate crisis tickets, under fault injection (lost replies, two tabs, flaky network) | no standard found; this is finding C8 | chaos tests on DG1, queue order, F-009 |
| T7 | Help-request service uptime | 99.95% a month (about 22 min of downtime); the help card and dialler are 100% because they don't need the server | no single standard found (Claude's proposal) | synthetic checks every minute |
| T8 | Help screen contrast | AAA (7:1) on help and crisis screens; AA (4.5:1) everywhere else | WCAG AA | computed contrast table |

### Human targets (staffing; operator and clinical lead)

| # | What | Proposed target | Standard it beats | Notes |
|---|---|---|---|---|
| H1 | "I'm not safe" claimed by a person | median 30 s or less; 90% within 60 s; 100% escalated (push, then SMS, then clinical lead) by 2 min | 988 in-state texts and chats: median about 28 s, overall up to 12 min; 988 reroutes at 5 min for texts. NENA's 15 s is for live voice calls. | Needs real on-call staffing. The numbers show first, whatever happens. |
| H2 | Answer rate | 95% or more of help requests claimed by a person before escalation ends; 100% see the numbers immediately | SAMHSA goal: over 90% of texts and chats | "No counsellor free → numbers" stays |
| H3 | Overnight or unanswered follow-up | 100% followed up by the first on-duty counsellor within 12 h (the care thread is already decided, 19 Oct) | HEDIS FUM: 7 days after an emergency-department visit | Timing is for the clinical lead |
| H4 | Follow-up after a crisis contact | A check-in within 24 h, 100% (if he agreed to contact) | HEDIS FUM: 7 days | Clinician to confirm |

## For the operator to decide
1. **Tech targets:** accept T1–T8 as written, or change the numbers?
2. **Human targets:** are H1–H4 right as aims? They can only be promised once a named on-call rota exists.
3. **Spike size:** how many help requests at once should the system handle? No figure was found to base this on. A proposal is 10× the pilot's busiest hour, set after the pilot.
4. **Tools (corrected 7 Nov):** the repo already has a zero-dependency `tools/load.mjs`, `tools/gameday.mjs` and Playwright fault specs, so measure with those first. Add the database "stall" scenario as a ~30-line Node proxy (no package). A new load-testing or fault tool is a §12.3 ask only if those can't do a named job. Toxiproxy is not installed (operator, 31 Oct).

## Sources
- [NENA STA-020.2-2026, 9-1-1 Call Processing Standard](https://cdn.ymaws.com/www.nena.org/resource/resmgr/standards/standards1/NENA-STA-020.2-2026_911CallP.pdf)
- [GAO-26-108114, Capacity and Federal Assessment of the 988 Lifeline](https://files.gao.gov/reports/GAO-26-108114/index.html)
- [988 In-State KPI Report, May 2024](https://988lifeline.org/wp-content/uploads/2024/06/988-In-State-KPI-Report_2024-05-01_to_2024-05-31.pdf)
- [web.dev: Web Vitals](https://web.dev/articles/vitals)
- [web.dev: How the Core Web Vitals thresholds were defined](https://web.dev/articles/defining-core-web-vitals-thresholds)
- [Johns Hopkins Health Plans: HEDIS FUM](https://www.hopkinsmedicine.org/johns-hopkins-health-plans/providers-physicians/health-care-performance-measures/hedis/follow-up-after-emergency-department-visit-for-mental-illness)
