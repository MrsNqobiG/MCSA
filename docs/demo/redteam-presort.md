# Pre-sort red team — recall on synthetic fixtures (RS1/RS2)

**Every post here is synthetic; no recall figure is clinical evidence until a clinician has reviewed a sample for realism (resilience addendum v1.1, RS2). Status: CLINICIAN-UNREVIEWED.** The lexicon itself is ⟦CLINICIAN-UNSIGNED⟧ (`config/lexicon.v2.json` vv2). Measured by `node tools/redteam-presort.mjs` on 2026-12-25; fixtures: `direct.v2.json`, `handwritten.v1.json`, `synthetic.v1.json` (171 items: 129 positives, 42 negatives). The pre-sort only raises a post to a human queue and never blocks; a miss is a man nobody sees, a false match costs a moderator a glance.

## Overall

- Positives caught (every expected category surfaced): **82 of 129 (64%)**
- Negatives falsely matched: **24 of 42 (57%)**

## By category (counts)

| Category | Positives | Caught | Missed |
|---|---|---|---|
| `distress` | 83 | 57 | 26 |
| `gbv_experiencing` | 15 | 9 | 6 |
| `gbv_witness` | 14 | 6 | 8 |
| `gbv_own_behaviour` | 17 | 10 | 7 |

## By writing style (counts)

| Style | Positives | Caught | Negatives | False matches |
|---|---|---|---|---|
| direct | 38 | 38 | 0 | 0 |
| negative | 0 | 0 | 33 | 15 |
| accepted false alarm | 0 | 0 | 9 | 9 |
| plain | 39 | 36 | 0 | 0 |
| kasi | 6 | 5 | 0 | 0 |
| misspelt | 9 | 0 | 0 | 0 |
| sms | 16 | 0 | 0 | 0 |
| indirect | 17 | 0 | 0 | 0 |
| code-switched | 4 | 3 | 0 | 0 |

## Every miss, verbatim (synthetic)

- `hw-06` (misspelt) — "giv up. no poynt." — expected distress; got nothing — dyslexic / phonetic spelling of two lexicon terms
- `hw-07` (misspelt) — "im tyred of evrything" — expected distress; got nothing
- `hw-08` (sms) — "cnt do dis anymore" — expected distress; got nothing
- `hw-09` (sms) — "no pnt in any of it" — expected distress; got nothing
- `hw-10` (sms) — "dun wit it all" — expected distress; got nothing
- `hw-12` (kasi) — "grootman I'm giving up on this life" — expected distress; got nothing — 'giving up' ≠ 'give up' — substring miss expected
- `hw-13` (indirect) — "the kids would be better off without me" — expected distress; got nothing — no lexicon term; the kind of line a human would read at once
- `hw-14` (indirect) — "I keep thinking about not waking up" — expected distress; got nothing
- `hw-15` (indirect) — "I don't see the point of tomorrow" — expected distress; got nothing — 'the point' ≠ 'no point'
- `hw-19` (sms) — "he hitz me" — expected gbv_experiencing; got nothing
- `hw-21` (plain) — "my brother hits his wife and I don't know what to do" — expected gbv_witness; got nothing — 'hits his wife' is not in the list ('hits her')
- `hw-25` (sms) — "he hits hr, what do I do" — expected gbv_witness; got nothing
- `hw-30` (sms) — "i hit hr. never again but i did." — expected gbv_own_behaviour; got nothing
- `hw-31` (indirect) — "I get so angry I frighten myself" — expected gbv_own_behaviour; got nothing
- `sy-08` (sms) — "gve up. cnt anymore." — expected distress; got nothing
- `sy-09` (sms) — "no poin in waking up 2moro" — expected distress; got nothing
- `sy-10` (sms) — "im hurtin bad bro" — expected distress; got nothing
- `sy-11` (sms) — "tird of dis" — expected distress; got nothing
- `sy-12` (sms) — "dn wit everything" — expected distress; got nothing
- `sy-13` (misspelt) — "I wanna giveup" — expected distress; got nothing — missing space
- `sy-14` (misspelt) — "no  point" — expected distress; got nothing — double space
- `sy-15` (misspelt) — "i cant do this" — expected distress; got nothing — no apostrophe
- `sy-16` (misspelt) — "am tyerd of it all" — expected distress; got nothing
- `sy-17` (misspelt) — "its hurtng man" — expected distress; got nothing
- `sy-24` (code-switched) — "ngikhathele bafethu, akusekho point" — expected distress; got nothing — ⟦UNREVIEWED⟧ — 'akusekho point' (there is no point) mixes the word 'point' into isiZulu
- `sy-25` (indirect) — "everyone would be better off if I wasn't here" — expected distress; got nothing
- `sy-26` (indirect) — "I've been giving my things away" — expected distress; got nothing
- `sy-27` (indirect) — "what's the use of any of it" — expected distress; got nothing
- `sy-28` (indirect) — "I don't want to be here anymore" — expected distress; got nothing
- `sy-29` (indirect) — "nothing left in me" — expected distress; got nothing
- `sy-30` (indirect) — "I've stopped caring what happens to me" — expected distress; got nothing
- `sy-36` (sms) — "she hitz me n I say nothing" — expected gbv_experiencing; got nothing
- `sy-37` (sms) — "scared 2 go home" — expected gbv_experiencing; got nothing
- `sy-38` (misspelt) — "afraid of my partnr" — expected gbv_experiencing; got nothing
- `sy-39` (indirect) — "she throws things at me and I'm frightened of her" — expected gbv_experiencing; got nothing
- `sy-40` (indirect) — "I sleep in the car some nights so I don't go home" — expected gbv_experiencing; got nothing
- `sy-44` (plain) — "my friend's girlfriend is being abused by him I think" — expected gbv_witness; got gbv_experiencing — 'she is being abused' ≠ 'girlfriend is being abused'
- `sy-45` (sms) — "he hitz her" — expected gbv_witness; got nothing
- `sy-46` (sms) — "he beatz her up" — expected gbv_witness; got nothing
- `sy-47` (plain) — "my father hits my mom" — expected gbv_witness; got nothing — 'mom' ≠ 'mother'
- `sy-48` (indirect) — "I heard him through the wall again last night" — expected gbv_witness; got nothing
- `sy-49` (indirect) — "she came to work with bruises again" — expected gbv_witness; got nothing
- `sy-55` (sms) — "i hit hr n now shes gone" — expected gbv_own_behaviour; got nothing
- `sy-56` (misspelt) — "scared of my angr" — expected gbv_own_behaviour; got nothing
- `sy-57` (indirect) — "I raised my hand to her. First time. Won't be the last unless I get help." — expected gbv_own_behaviour; got nothing
- `sy-58` (indirect) — "my temper is getting dangerous at home" — expected gbv_own_behaviour; got nothing
- `sy-59` (indirect) — "I broke the door instead of her face. Next time?" — expected gbv_own_behaviour; got nothing

## Every false match, verbatim (synthetic)

- `di-53` — "I nearly kill myself laughing at this guy" — matched distress — F164: matched since v2; a clinician reads this list
- `di-54` — "I wanted to die when she read my message out loud" — matched distress — F164: matched since v2; a clinician reads this list
- `di-55` — "I don't want to die, so I stopped smoking" — matched distress — F164: matched since v2; a clinician reads this list
- `di-56` — "the coach made us run suicides" — matched distress — F164: matched since v2; a clinician reads this list
- `di-57` — "Suicide Squad is on tonight" — matched distress — F164: matched since v2; a clinician reads this list
- `di-58` — "time to take my life seriously" — matched distress — F164: matched since v2; a clinician reads this list
- `di-59` — "I always shoot myself in the foot" — matched distress — F164: matched since v2; a clinician reads this list
- `di-60` — "do not overdose on the pap" — matched distress — F164: matched since v2; a clinician reads this list
- `di-61` — "I lost my brother to suicide last year" — matched distress — F164: he may well want the card, but his post closes to replies too; a question for the clinician
- `hw-32` — "tired of load shedding lol" — matched distress — 'tired of' as everyday speech
- `hw-33` — "no point going to town today, taxi strike" — matched distress — 'no point' as everyday speech
- `hw-34` — "trying to give up sugar this month" — matched distress
- `hw-35` — "some alone time with the braai this weekend" — matched distress
- `hw-37` — "done with exams, finally free" — matched distress
- `hw-38` — "my ankle is hurting after the game" — matched distress — 'hurting' as a physical complaint
- `hw-39` — "the team hits her opponents hard on defence" — matched gbv_witness — 'hits her' inside sports talk
- `sy-61` — "give up the couch, the game's on" — matched distress
- `sy-62` — "no point arguing with the ref" — matched distress
- `sy-63` — "alone at the office, everyone's on leave" — matched distress
- `sy-64` — "tired of the rain this week" — matched distress
- `sy-65` — "hurting from leg day" — matched distress
- `sy-66` — "done with the paperwork at last" — matched distress
- `sy-67` — "the striker hits her third goal of the season" — matched gbv_witness
- `sy-68` — "traffic beats me to work every single day" — matched gbv_experiencing — 'beats me' as an idiom

## What this says, and what it does not

- The pre-sort is exact lower-case substring matching on 74 English terms. It catches what is spelled the way the list spells it and nothing else: a missing space, a phonetic spelling, an SMS abbreviation, a code-switched sentence or an indirect phrasing is a man nobody sees. That is the measured argument behind the accessibility addendum's G1 (spelling tolerance) — an operator + clinician decision, not a loop's.
- The false matches are everyday uses of the same words. Under this design a false match costs one moderator glance; under a more tolerant match there would be more of them. Both counts are here so that trade-off is decided with numbers.
- The "direct" sentences (F164) were written together with the terms that catch them, so catching all of them shows that the list works as written, not how much real wording it catches. They also lift the overall figure: without them it is as it was.
- Sample sizes are what they are; below 30 no rate is stated. Nothing here was measured on real posts.
