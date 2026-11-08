# MCSA USSD layer: spec v1 (28 Oct 2026, DRAFT)

**Operator (27–28 Oct):** a friend in IT suggested a USSD layer so men in remote areas, without smartphones or data, can still reach MCSA. "Non-database" meant **communication without data** (no internet bundle needed). First version covers all four loop steps. A USSD user is **never linked** to an app account. Cost: **skipped for now** ("fight me if this is a bad idea").

## Limits, read first
- **Nothing here is built or tested.** No USSD provider, code or handset test exists.
- **Prices come from one provider's public page** (Panacea Mobile, last modified 8 Oct 2025). No quote has been asked for. VAT and how partial 20-second blocks are billed are not stated there.
- **We don't know how many target men have only a feature phone.** Stats SA (2025, via GroundUp, 28 Aug 2026): 93.8% of households have only a cellphone, but the data "does not differentiate" feature phones from smartphones. ICASA's last figure cited there is 91% of people with smartphones (2019).
- **We haven't asked remote men what they need.** The menu below is derived from our own loop. The Business Audit already notes the app-vs-USSD question "awaits the primary survey".
- **Every help number below is a placeholder.** Numbers come only from `crisis-lines.ts` after a human dials them (LOCKED). Never from memory.
- **Confidence:** high on the facts cited; medium on the design (judgement); low on cost at scale (one price list, usage unknown).

## What USSD is (checked)
- Works on almost any phone, with **no internet or data** needed; nothing to install ([Infobip](https://cdn-web.infobip.com/uploads/markdown-exports/www.infobip.com/glossary/ussd.md)).
- **Session-based**, not stored and forwarded: a live back-and-forth while the session is open (Infobip).
- **182 characters a screen at most; keep to 160** because networks differ ([Clickatell](https://help.clickatell.com/ussd-user-guide/getting-started/ussd-features)).
- **Sessions last at most 3 minutes** (Panacea Mobile).
- **Not private:** USSD travels in clear text over the network ([ITU FIGI security framework](https://www.itu.int/en/publications/Documents/tsb/2021-FIGI-Digital-Financial-Services-security-assurance-framework/files/basic-html/page30.html)). Assume the network operator and the USSD provider can see every screen and his phone number.
- **A web link can't reliably dial a USSD code**; it varies by handset (repo proposal `docs/proposals/help-without-speech.md`).

## Design rules
1. **A doorway to people, not a place.** USSD can't carry a conversation. Every branch ends with a person (a counsellor, a grootman, a meet-up) or a verified number.
2. **He never types anything about how he feels.** Menus only. The network can read every screen.
3. **Help first.** "Help now" is option 1 on the first screen, and verified numbers show within 2 screens, well inside the 3-minute limit.
4. **Store only what a person needs to reach him, and delete it when done:** his number for a callback until the call is closed; his number for SMS reminders until he stops them. Everything else stores nothing.
5. **Never linked to an app account** (operator, 28 Oct; same as WhatsApp, LOCKED). Stored in the separate channel store, never joined to the PWA identity.
6. **No AI anywhere.** Fixed menus; the callback is a human, as on the crisis path (LOCKED).
7. **Neutral on a shared phone.** Screen titles say "MCSA" only, never "mental health" or "crisis". Whether the dialled code stays in a phone's call history must be **tested on real handsets**.
8. **Five languages**, each screen native-reviewed and re-counted (some languages need more characters).
9. **No learning curve (R17):** numbered choices, "0 Back" everywhere, at most 5 options a screen.

## The menu (English draft; every screen ≤ 160 characters)
`[N]` = a verified number from `crisis-lines.ts`, shown as "not yet checked" until a human dials it.

**Start**
```
MCSA. Free & private.
1 Help now
2 Meet-ups near me
3 A small step today
4 Talk to a grootman
5 Language
```

**1 Help now**
```
Help now
1 Show help numbers
2 A counsellor calls me
3 Someone else is in danger
4 Things are hard at home
0 Back
```
- **1.1 Show help numbers:** the verified lines for his language, e.g. `Suicide crisis line: [N]`, `Police: [N]`, `Ambulance: [N]`. Ends with `0 Back`.
- **1.2 A counsellor calls me:**
  ```
  A counsellor will call this number. We keep it only until they call.
  1 Yes, call me
  2 Show numbers instead
  ```
  On "Yes": a content-free request goes to the **on-call rota**, the same human queue as the app (source "ussd"). No one free: he's told plainly and shown the numbers ("no counsellor free → numbers", decided). Final screen: `Done. If you're in danger now, call [N].`
- **1.3 Someone else is in danger:** numbers for police and ambulance, plus `1 A counsellor calls me` for advice.
- **1.4 Things are hard at home:** help-first, never perpetrator-framed (decided 19 Oct). The GBV lines `[N]` plus `1 A counsellor calls me`. Wording needs clinician sign-off.

**2 Meet-ups near me**
```
Pick your province:
1 EC 2 FS 3 GP 4 KZN 5 LP
6 MP 7 NC 8 NW 9 WC
```
Then the town, then the next public huddles, link-ups and conferences, with date and place (staff-entered, public events only). Then:
```
1 I'm coming: SMS me a reminder
0 Back
```
The reminder needs his number until the event (opt-in, SMS).

**3 A small step today**
```
Today: [one small step, e.g. a 2-minute pause, from the hand-written library]
1 Another one
2 A step by SMS each week
0 Back
```
Each step's text must fit in **106 characters** (counted: the rest of the screen uses 54). Steps come from the clinician-reviewed library (no condition claims, "a 2-minute pause" framing, decided 25 Oct). The weekly SMS is opt-in, stops with one reply, and respects quiet hours.

**4 Talk to a grootman**
```
A grootman is a trained mentor, not a counsellor.
1 Ask a grootman to call me
2 Find a crew that meets near me
0 Back
```
- **4.1:** a request to the grootman coordinator (the founders, for now), who matches and assigns. **Grootman rules are still a §12.6 design stop.** If he's in crisis, he's offered "Help now" first.
- **4.2:** crews that meet in person, by area, from staff-entered listings; else "We'll SMS you when one starts near you" (opt-in).

## Data: what is stored, where, for how long
| Item | Stored? | Where | Deleted when |
|---|---|---|---|
| Menu taps | Counts only, no number | analytics (groups of 10 or more) | Per research rules |
| Callback request (counsellor) | His number, request type, time | clinical store, as a content-free ticket | Ticket closed (retention set with the lawyer) |
| Grootman call request | His number, area, language | channel store | Request closed |
| SMS reminders and weekly steps | His number, what he opted into | channel store (`channel.optins`) | He stops, or the event passes |
| Anything he types about himself | **Never asked** | — | — |

## Risks
- **Calling him back exposes him on a shared phone.** The counsellor's first line must be neutral ("Hi, it's MCSA returning your call. Is now a good time?"). Clinician to sign.
- **Grootmen calling from their own phones would expose the grootman's number.** That needs a masked-calling provider (paid, §12 stop) or calls from an MCSA line.
- **Callback demand needs staff.** Every "call me" is a person's time (the staffing maths is still OPEN).
- **Plain-text network:** acceptable only because nothing he reveals goes through it; the request type ("counsellor call") itself is visible to the network and provider.
- **No live demo** without a paid provider and a code. With the no-simulation rule, the competition shows this as a labelled design (screens as text), not as working USSD.

## Cost (skipped by operator; recorded so it isn't lost)
One provider's public prices: a dedicated code R850/month, sessions R0.10 each (up to 10,000/month), and either the man pays 20c per 20 seconds or MCSA pays it (zero-rated). **Claude's view, asked for ("fight me"):** if men pay, "Help now" stops working for a man with no airtime, which breaks "Any man, any phone". At minimum the help branch should be free to him. A §12 paid-service decision is needed before anything goes live.

## Before it's built
1. A short survey or interviews with men in remote areas: do they want this, and which parts?
2. Provider quotes (at least two), including zero-rated pricing and how partial blocks are billed.
3. Handset tests: dial history, screen length in all 5 languages, behaviour at the 3-minute limit.
4. Clinician sign-off on all help wording and the callback opening line; lawyer on storing numbers for callbacks.
5. §12 decisions: paid provider, masked calling.
6. Build the callback path test-first and alone (it's the crisis path).
