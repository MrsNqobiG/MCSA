# For the lawyer: when a man has asked us to delete his account: words we keep, and what the data copies say (30 Dec 2026)

*Nothing here is signed. Each item says what the build does today, where, and the question. A reasoned engineering reading, not legal advice.*

| # | What the build does | Where | Question for you |
|---|---|---|---|
| 1 | While his deletion is planned, a new post is refused and he reads "Not posted". If he agreed to crisis features and the words match the crisis word list, they are kept for one reason: a person reads them. They are never published. They are wiped after that review, and his account deletion takes the rest. Operator, 26 Dec 2026: "Keep heavy words". | `holdForReview` in `src/lib/server/posts.ts` | May they be kept for this, on that consent, after he asked for deletion? He is not told that they are kept: must he be? |
| 2 | The copy of his data (s23) includes those words, but lists them as an ordinary deleted post. It does not say that they were never published or that they were kept for a person to read. | `src/lib/server/rights.ts` | Must the copy say what happened? If so, how, without alarming a man who is in danger? |
| 3 | A grootman's copy of his data (s23) lists every man he has walked with only as "Man 1", "Man 2". It leaves out the usernames and the status that we hold, so that it can't tell him that one of them is leaving. A man's copy leaves out his grootman's name while that grootman's deletion is planned. Neither copy says that something was left out. Operator, 30 Dec 2026: "let's use aliases maybe?" | `grootmanExport` in `src/lib/server/grootman.ts` (L1001) | May we leave these out to protect the other man? Must the copy say that something was left out, and why? If it must, how, without telling him what we are protecting? |

The operator decides who to ask; the build will change whatever you say, test first.
