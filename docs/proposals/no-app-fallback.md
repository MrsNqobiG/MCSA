# Proposal: help that survives Safari clearing the app (worklist #35, S-578)

**Status:** proposal only, 8 Nov 2026. **Nothing is built.** The plan says propose first; no build until the operator says yes.

## The problem
The help card works with no signal because the service worker keeps it on the phone. On an iPhone, that copy can disappear:

- WebKit's cap on script-writable storage covers "Service Worker registrations and cache", among others, after seven days of Safari use without the person interacting with the site ([WebKit, 24 Mar 2020](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)). MDN describes the same seven-day rule ([MDN, storage quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)).
- A man who has not opened the app for a week, then needs it with no signal, may therefore find nothing.
- Web apps on the Home Screen keep their own count of days of use, which is reset by using the app (WebKit). That lowers the risk but does not remove it.

**Not confirmed:** whether WebKit's 2020 wording still holds today. iPhone offline behaviour is also unproven in this build (L130), so this has never been measured here. Android Chrome is outside this rule.

## Options

| Option | How it helps | Against it |
|---|---|---|
| **A. "Save these numbers to your phone"** (recommended, once allowed): a contact file generated at build time from `docs/extracted/crisis-lines.json`, never typed | Needs no app, no data and no storage we control; it lives in his own contacts | A saved contact cannot be corrected or withdrawn by us (see below); a contact can be seen on a shared phone |
| B. Encourage adding to the Home Screen | Own day count, as above | Not a guarantee; does nothing for a man who skips it |
| C. A short line telling him to write the numbers down or screenshot them | No build, works on anything | Easily skipped; a photo has the same staleness problem as A |

A and B do not exclude each other. C costs one line.

## Two risks that decide when A can be built
1. **The numbers are not yet checked by a person (§12.4).** A saved contact puts them on his phone for years. **So A must not be offered until §12.4 is done.**
2. **We cannot reach a saved contact.** The withdrawal procedure (L132, `docs/runbooks/crisis-number-change.md`) can take a wrong row off the card, but never out of his contacts. Mitigation: the contact's note carries the date and says to check the card when he has signal. It reduces the risk and does not remove it.

## If yes, how it would be built
- **Source:** generated from `crisis-lines.json` by a build step, so the no-typed-numbers rule holds, with the withdrawn rows left out.
- **Where:** on A8 and `/help` as a plain link. It never gets in front of the numbers, and the help card stays under 50 KB with no JavaScript.
- **Name:** neutral, because a shared phone may be seen by the person he fears (accessibility addendum E8). The exact name is a question for the clinician and the GBV-sector reviewer.
- **Privacy:** a static file. No account, no beacon, nothing recorded about who saved it.
- **Tests:** the file holds exactly the current non-withdrawn lines; it is not offered before §12.4 is recorded; it opens on a real iPhone and Android phone (a human check).

## Questions
1. **Operator:** build A after §12.4? Recommended: yes, with B and C as well.
2. **Clinician and GBV-sector reviewer:** is a saved contact on a shared phone acceptable at all, and under what name?
