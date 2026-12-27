# What `helper/moderator-area` carries that main does not (27 Dec 2026)

**Read this before anybody merges the branch.** It stands on top of 81 other branches. Merging it brings all of them in. This list does not say which ones the operator has said yes to: that is not recorded in one place here, so each row must be checked first.

- Compared with main at `62171293`. The branch at `27d7e891a` has 329 commits that main lacks, join commits not counted. 27 of them are the moderator work itself (L970 to L983). 302 belong to the branches below.
- The branches stand on each other, in this order. The number is what each adds on top of the ones above it.
- 18 have an open pull request and 63 have none.
- A commit that reached main under a new hash can still be counted here. Git finds 2 whose change is already in main word for word. There can be more that were changed on the way.
- None of the prepared batch branches (`gemini/parked-batch-2`, `-3`, `-4`, `-4b`) holds the last commit of any of these branches.

| | Branch | Last commit | Adds | Pull request number |
|---|---|---|---|---|
| 1 | `build/men-plans-offline` | `50e70abed` | 65 | 43 |
| 2 | `build/men-course-votes` | `6c319994f` | 1 | 46 |
| 3 | `build/men-sponsor-code` | `b03c5e4e8` | 5 | 47 |
| 4 | `build/men-dead-zone` | `39eeb2efa` | 2 | 57 |
| 5 | `build/men-free-sessions` | `0931a8dd2` | 1 | 58 |
| 6 | `build/men-plans-export` | `c6f0f8b66` | 1 | 59 |
| 7 | `build/men-early-pick` | `eea739476` | 11 | 60 |
| 8 | `build/men-ask-expert` | `c19a50f5d` | 2 | 64 |
| 9 | `build/men-my-grootman` | `5e542f462` | 2 | 65 |
| 10 | `build/men-journal-card` | `9df365c9f` | 1 | 67 |
| 11 | `build/men-journal-aloud` | `64807de4a` | 1 | 68 |
| 12 | `build/men-talk-grootman` | `81c448c59` | 1 | 69 |
| 13 | `build/men-majita-map` | `921f6336b` | 2 | 71 |
| 14 | `build/men-share-card` | `7c86404b2` | 5 | 73 |
| 15 | `build/men-spare-keys` | `e7fff59b7` | 3 | 75 |
| 16 | `build/men-signed-out` | `c48c0d367` | 2 | 80 |
| 17 | `build/men-kept-words` | `3fbbc740c` | 5 | 81 |
| 18 | `build/men-profile-picks` | `23737c6d4` | 1 | 83 |
| 19 | `build/men-grootman-asks` | `2ccb52cec` | 11 | none open |
| 20 | `build/men-share-in` | `e4281ccaa` | 2 | none open |
| 21 | `build/men-read-aloud` | `58ff2d30f` | 1 | none open |
| 22 | `build/men-grootman-break` | `30a45c70a` | 2 | none open |
| 23 | `build/men-ask-grootman` | `00e4f81f1` | 2 | none open |
| 24 | `build/men-step-back` | `f88704fb9` | 1 | none open |
| 25 | `build/men-safety-plan` | `a0a1ecf62` | 2 | none open |
| 26 | `build/men-check-in` | `c59bf860d` | 1 | none open |
| 27 | `build/men-share-details` | `9858cfbac` | 9 | none open |
| 28 | `build/men-grootman-task` | `d57b13dea` | 46 | none open |
| 29 | `build/men-bans` | `a5c7700ae` | 4 | none open |
| 30 | `build/men-crews-guide` | `ccf50f856` | 7 | none open |
| 31 | `build/pro-breaks` | `ac1bcb00e` | 7 | none open |
| 32 | `build/men-states` | `5288afd81` | 4 | none open |
| 33 | `build/men-fireside-changes` | `d3271df13` | 3 | none open |
| 34 | `build/pro-report` | `dbba36a64` | 2 | none open |
| 35 | `build/staff-invites` | `e2501b7be` | 1 | none open |
| 36 | `build/staff-status` | `ba045f519` | 1 | none open |
| 37 | `build/men-undo-more` | `ba4bbf21f` | 1 | none open |
| 38 | `build/pro-refer` | `792e1cc50` | 1 | none open |
| 39 | `build/staff-choices` | `3e71d2afe` | 1 | none open |
| 40 | `build/staff-comfort` | `7389ea02c` | 1 | none open |
| 41 | `build/admin-health` | `8e75a9ac9` | 4 | none open |
| 42 | `build/clinical-status` | `2c4026a0e` | 1 | none open |
| 43 | `build/transparency-report` | `13c1f1937` | 2 | none open |
| 44 | `build/pro-notice` | `a23cc195b` | 4 | none open |
| 45 | `build/pro-agreement` | `170773046` | 4 | none open |
| 46 | `build/admin-cockpit` | `2514652a2` | 1 | none open |
| 47 | `build/applicant-waiting` | `55b6a818f` | 1 | none open |
| 48 | `build/incidents` | `edbd69159` | 2 | none open |
| 49 | `build/staff-rota` | `eb5cdb354` | 1 | none open |
| 50 | `build/rights-requests` | `5343fce42` | 1 | none open |
| 51 | `build/breach-steps` | `1d88e6726` | 1 | none open |
| 52 | `build/grootman-heavy` | `ff7239fdb` | 2 | none open |
| 53 | `build/numbers-page` | `7acbea15e` | 1 | none open |
| 54 | `build/power-cuts` | `37b21ce07` | 1 | none open |
| 55 | `build/demo-controls` | `35e5f3d63` | 1 | none open |
| 56 | `build/pro-lessons` | `d0d004fef` | 1 | none open |
| 57 | `build/pro-talks` | `f145f5f61` | 3 | none open |
| 58 | `build/pro-thanks` | `32ac6ae20` | 2 | none open |
| 59 | `build/power-cut-note` | `943a24386` | 1 | none open |
| 60 | `build/paper-outline` | `487cce048` | 1 | none open |
| 61 | `build/pro-practice` | `2987696c3` | 2 | none open |
| 62 | `build/partner-lessons` | `308aaeca1` | 2 | none open |
| 63 | `build/grootman-awards` | `48e637ed5` | 1 | none open |
| 64 | `build/unchecked-entries` | `cc5934e31` | 1 | none open |
| 65 | `build/search-talks` | `a9d951728` | 1 | none open |
| 66 | `build/rules-order` | `070c31ec8` | 1 | none open |
| 67 | `build/task-man-power` | `2e45e8a9e` | 1 | none open |
| 68 | `build/staff-strip` | `2d25aba2e` | 1 | none open |
| 69 | `build/slow-lines` | `2e2b04047` | 1 | none open |
| 70 | `build/front-door-proof` | `2fb394d35` | 1 | none open |
| 71 | `build/two-phones` | `71dfcd876` | 1 | none open |
| 72 | `build/public-report` | `0fa1aaf81` | 1 | none open |
| 73 | `build/review-fixes` | `898b8ea39` | 2 | none open |
| 74 | `helper/one-moderator-holds-a-report` | `02e91353c` | 6 | none open |
| 75 | `build/pro-supervision` | `31d388158` | 2 | none open |
| 76 | `helper/pro-fixes` | `48e5020ef` | 6 | none open |
| 77 | `helper/steady-partner-tests` | `fbe73b4cc` | 1 | none open |
| 78 | `helper/second-step-fixes` | `042c36db0` | 7 | none open |
| 79 | `helper/notices-in-one-step` | `51b327373` | 5 | none open |
| 80 | `helper/power-cut-no-signal` | `5b9395f80` | 2 | none open |
| 81 | `helper/pro-deletion-ends-sessions` | `2da01ff81` | 1 | none open |
