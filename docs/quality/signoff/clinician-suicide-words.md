# For the clinician: words about suicide (draft, 25 Dec 2026)

**Status: NOT SIGNED. NOT LIVE.** The build wrote this draft on the operator's instruction of 25 Dec 2026 ("draft it and add clinician consult to the list"). No clinician has read it. It is not from a published clinical list. None of these phrases is added to `config/lexicon.v1.json`, the list the app uses, until a clinician signs.

## The problem

The app has a short word list that puts a man's post in front of a person sooner and shows him a card with the way to help. It never blocks a post and never decides anything. Today it misses the plainest words for suicide: "I want to kill myself", "I want to die" and "end my life" match nothing. The Help button and the report button still work.

Of the 53 phrases below, today's list catches 2.

## The draft

The match is simple: the phrase is found anywhere in what he wrote, in capitals or small letters. So "suicid" also finds "suicide" and "suicidal". Change, cross out or add in the last column.

### A. He says it plainly

| Phrase | Caught today | Keep, change or drop |
|---|---|---|
| kill myself | no | |
| killing myself | no | |
| suicid | no | |
| take my own life | no | |
| taking my own life | no | |
| take my life | no | |
| end my life | no | |
| ending my life | no | |
| end it all | yes | |
| want to die | no | |
| wanna die | no | |
| wish i was dead | no | |
| wish i were dead | no | |
| better off dead | no | |
| want to be dead | no | |
| ready to die | no | |
| don't want to live | no | |
| dont want to live | no | |
| no longer want to live | no | |
| don't want to be alive | no | |
| dont want to be alive | no | |

### B. He says it in a roundabout way

| Phrase | Caught today | Keep, change or drop |
|---|---|---|
| don't want to be here anymore | no | |
| dont want to be here anymore | no | |
| don't want to wake up | no | |
| dont want to wake up | no | |
| wish i never woke up | no | |
| wish i was never born | no | |
| better off without me | no | |
| nothing to live for | no | |
| no reason to live | no | |
| no reason to go on | no | |
| can't go on | no | |
| cant go on | no | |
| not worth living | no | |
| want to disappear forever | no | |
| won't be here tomorrow | no | |
| wont be here tomorrow | no | |
| nobody would miss me | no | |
| no one would miss me | no | |

### C. Goodbyes, and hurting himself

| Phrase | Caught today | Keep, change or drop |
|---|---|---|
| my last goodbye | no | |
| this is goodbye | no | |
| goodbye letter | no | |
| hurt myself | no | |
| harm myself | no | |
| hurting myself | yes | |
| cut myself | no | |

### D. He is worried about someone else

| Phrase | Caught today | Keep, change or drop |
|---|---|---|
| kill himself | no | |
| kill herself | no | |
| end his life | no | |
| end her life | no | |
| take his own life | no | |
| take her own life | no | |
| he wants to die | no | |

## What it would also catch by mistake

Tried on 20 made-up everyday sentences, 16 of them picked because they were likely to fool it. The draft matched 14. A mistake costs a moderator a look and shows a man a help card he did not need; a miss costs a man nobody saw. These are not real posts, so the numbers do not say how often it would happen.

| What he wrote | Phrase that matched |
|---|---|
| I could kill myself for missing that goal | kill myself |
| Suicide prevention talk at the hall on Saturday | suicid |
| My brother died by suicide ten years ago | suicid |
| That hill run was suicide | suicid |
| I want to die of embarrassment | want to die |
| I cut myself shaving | cut myself |
| I hurt myself at gym, resting this week | hurt myself |
| This is goodbye to sugar for January | this is goodbye |
| I cant go on Saturday, working | cant go on |
| He wants to die on that hill about the braai | he wants to die |
| My knee is finished, cant go on the hike | cant go on |
| He could kill himself for selling that car | kill himself |
| I dont want to live in Joburg anymore | dont want to live |
| Nobody would miss me at that meeting | nobody would miss me |

The build's advice: keep all of group A. "cant go on", "cut myself", "hurt myself" and "this is goodbye" make the most mistakes, so look at those first.

## Left out on purpose

- **Ways of doing it.** No method is listed here. If you want method words, please give them to the operator directly; they should not sit in a public file.
- **Short codes** such as "kms", which also means kilometres.
- **Spelling mistakes and SMS spelling.** Those need a different way of matching: `docs/proposals/presort-spelling-tolerance.md`.
- **isiZulu, isiXhosa, Setswana, Afrikaans and mixed speech.** The build does not write or translate these. ⟦NEEDS-SOURCE: a clinician and a native speaker for each language⟧

## What you decide

1. Which phrases stay, change or go, and what is missing.
2. Should group A go to a person faster than the other words do? Today every word on the list is treated the same.
3. Group D is about someone else. What should the man who wrote it see?
4. A man who lost someone to suicide will also match. What should he see?
5. Today a post goes in front of a person only if he agreed to the crisis features. Without that, he sees the help card and nobody is told. Is that right for group A? (A lawyer must answer this too.)
6. Who reads the list again, and how often?

## Sign-off

Name, registration, date, and the phrases agreed. Until this is filled in, the launch gate `clinician-suicide-words` stays shut.

| Name | Registration | Date | Agreed as written, or with the changes above |
|---|---|---|---|
| | | | |
