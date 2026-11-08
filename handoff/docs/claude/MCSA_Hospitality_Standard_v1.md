# MCSA Hospitality Standard v1: every user enjoys it, can share it, and is always respected (17 Oct 2026; H17 added 29 Oct)

Status: STANDARD + PLAN. Nothing in it is built. It turns the operator's wish into rules a test or a person can check: *"all our users always enjoy using our app… a smooth, enjoyable, shareable experience… with their will and boundaries always respected… flawless hospitality."* It applies to everyone: men, grootmen, moderators, professionals, admins and institutions.

## 0. Limits, stated first
- **Enjoyment can't be proven by us.** Only users can show it, so §4 lists what we measure in the pilot. What we *can* guarantee is that every rule in §2 is checked by a test or an audit before the demo.
- **The anchor is a published framework.** SAMHSA's six principles of a trauma-informed approach: Safety; Trustworthiness and Transparency; Peer Support; Collaboration and Mutuality; Empowerment, Voice and Choice; Cultural, Historical and Gender Issues ([SAMHSA 2014, via NIC](https://info.nicic.gov/sites/default/files/Trauma-Informed%20Approach.pdf)). It is a care framework, not an app standard; mapping it onto screens is our own judgement.
- **"Hospitality" here means design behaviour, not hotel practice.** Hospitality books weren't used as evidence.

## 1. The five promises (what every user should feel)
1. **"I was expected."** He's welcomed in his own language and the app remembers his choices. The first useful moment comes fast.
2. **"I always know where I am and what happened."** No dead ends and no silent failures. Saved, sent and not-sent are always clear.
3. **"It's my call."** Nothing happens to him or about him without his say. Every boundary he sets is honoured everywhere, including offline.
4. **"Mistakes are on us, and they're fixed kindly."** Every error explains itself, keeps his work and offers the next step. Help is always one tap away.
5. **"I'd bring my brother here."** Easy to share, and sharing never exposes him.

## 2. The hospitality rules (each mapped to a SAMHSA principle; ✔ = mechanically checkable)
| # | Rule | Principle | Check |
|---|---|---|---|
| H1 | Every screen has a way back **and** a route to help, and never a dead end | Safety | ✔ crisis-path + scan-steps tests (exist); add a dead-end audit |
| H2 | Every error message says **what happened, that his work is safe (or what was lost), and what to do next**, in plain language | Trustworthiness & Transparency | ✔ audit: every error string has 3 parts; no "Something went wrong" |
| H3 | **Nothing typed is ever lost.** Drafts survive no signal, a timeout and a crash. Text is never cleared before the server confirms | Safety | ✔ e2e (fixes F9) |
| H4 | **Saved / sent / not sent is always visible** (the status line) | Transparency | ✔ e2e under the four network conditions |
| H5 | **Every action that affects him is either undoable or confirmed first.** Destructive actions say exactly what goes | Empowerment, Voice & Choice | ✔ audit list of destructive actions |
| H6 | **Boundaries he sets are honoured everywhere and offline.** Quiet hours, mute, block, leave a room, leave a Net, notification limits, language, read-aloud, reduced motion | Empowerment, Voice & Choice | ✔ per-boundary e2e: set once, honoured on every surface |
| H7 | **No dark patterns.** No streak guilt, no fake urgency, no nagging, no pre-ticked sharing, leaving is as easy as joining (FTC dark-pattern list) | Trustworthiness | ✔ checklist audit + a no-streak test |
| H8 | **His own words in his own language.** The language is remembered; incomplete translations are marked honestly; kasi voice in the community, plain voice in a crisis | Cultural, Historical & Gender | ✔ i18n audit (exists) + language persistence (decided) |
| H9 | **Peers are welcomed as peers.** A gentle first-post moment, Respect/Solidarity reactions, firesides with a ritual | Peer Support | judgement (pilot) |
| H10 | **Staff are hosted too.** Moderators get breaks, collapsed distress content and supervision; professionals get light notes and alerts they can trust; admins get honest hours | Safety; Collaboration | ✔ break prompt and claim-lock tests; supervision is ops |
| H11 | **Fast and light.** First useful moment in under 2 min. Every tap answers within 200 ms (INP "good"; L87 measures the crisis path). Data per session is shown on request | Safety (access) | ✔ latency tests (exist for crisis); extend |
| H12 | **Accessible by default.** WCAG 2.2 AA, a screen-reader run, read-aloud, SASL clips, 24 px targets | Cultural & access | ✔ axe on all 49 targets (exists); add the 2.2 checks |
| H13 | **Sharing that protects.** Share cards and webinar links carry no sender data, no handle and no tracking; the preview text is neutral on a shared phone | Safety; Trust | ✔ test: the share URL holds no identifier |
| H14 | **Graceful goodbyes.** Log-out, leaving a room, leaving a Net and deleting an account are all respectful. He's told what stays and what goes, and the help card stays unless he deletes everything | Choice; Transparency | ✔ e2e (fixes F4, F12) |
| H15 | **Delight that doesn't manipulate.** Warm micro-copy, the avatar he made, a "days you showed up" history, celebrating his choices (not his usage) | Peer Support | judgement (pilot) |
| H16 | **The help path is the most hospitable part of the app.** Instant, plain, offline and never gated | Safety | ✔ existing crisis suite |
| H17 | **Courteous by default** (operator, 29 Oct: "the app must be courteous inherently when interacting directly with our users"). Every line the app says to a person asks rather than orders ("Would you like to…?"), says please when we ask him to do something, thanks him when he gives his time or an answer, and says a plain sorry when we fail, never blaming him. **On the help path, short and plain is the courtesy:** no extra words or taps ("Call now" stands). Applies to men, grootmen, pros, moderators and admins, and to the USSD layer and the tour | Trustworthiness; Empowerment, Voice & Choice | ✔ copy audit on every string: no bare orders outside the help path; every error carries a sorry when the fault is ours; no line blames him. Native review checks it holds in all 5 languages |

## 3. Boundaries register (every boundary a user can set, and where it must be honoured)
| Boundary | Who | Honoured in |
|---|---|---|
| Quiet hours / notification limit | all | push, SMS, in-app badges, Net alerts (except crisis alerts *to on-call staff*, who opted in) |
| Mute / block a member | men | feed, rooms, DMs, rally, Net invites, search |
| Leave a room / a Net | men | feed, notifications, Net alerts; leaving is silent |
| Consent switches (4) | men | server + offline queue (ordering rule: an older change never wins) |
| Language, read-aloud, reduced motion, text size | all | every screen, remembered on the phone |
| PIN, quick exit | men | every screen except the help card |
| Research opt-in (offline data) | men | telemetry only; nothing collected when off |
| Break prompt threshold, shift length | moderators | moderator console |
| On-call availability | professionals | roster, alerts, fallback |
| Data release approvals | admins | every institutional output |

## 4. How we'll know they enjoy it (pilot measures, never faked)
- A **one-tap "Did that help?"** after key moments (a lesson, a fireside, a booking, a Net call). Optional; never shown in a crisis.
- **Return after a helpful moment** within 7 days, reported against the 3.3% day-30 median for mental-health apps ([Baumel 2019](https://www.jmir.org/2019/9/E14567/)).
- **"Would you bring a brother here?"** asked once a month, opt-in.
- **Boundary respect:** zero notifications sent inside quiet hours, measured from logs.
- **Staff:** moderator ProQOL every quarter; professional 30/90-day retention; admin response-time against our published hours.
- Every measure follows the k ≥ 10 rule before any number is shown outside the team.

## 5. Next build placement
- **Showcase visuals first.**
- **Then the hospitality audits:** H2 (error strings), H5 (destructive actions), H6 (boundaries), H13 (share links). Each is a loop with its test written first.
- **The remaining rules ride with the units they belong to** (offline, Net, moderators, professionals).
