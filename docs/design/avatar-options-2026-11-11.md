# The avatar: what it does today, and the ways to real generation (session B, 11 Nov 2026)

The operator, 10 Nov: *"I'm glad we have an avatar generator instead of a builder but bruh"*.

## What it does today, plainly

"Describe your avatar" matches his words (hair, beard, glasses, skin words) against **40 pre-made pictures** (10 originals
and three recoloured skin tones of each) and offers the closest ones. **It does not generate a picture.** Nothing he types
leaves the phone (`src/lib/avatar-describe.js`, L150, L183).

## Question for the operator

What falls short: the pictures themselves (style, range of faces), how close the match is, or that it isn't made for
him? The answer decides which option below is worth doing.

## Options

| Option | What it is | Cost type | Privacy and consent | Fits the rules? |
|---|---|---|---|---|
| A. More and better pre-made pictures | Commission or license a larger set (more ages, hair, skin tones, clothes) and keep the matching | One-off art cost; no running cost; a bigger download only when a face is shown | Nothing new: nothing leaves the phone | Yes. No new dependency |
| B. Parts, put together on the phone | Layered art (face, hair, beard, glasses) combined by the app from his words | One-off art cost (the layered set); no running cost | Nothing leaves the phone | Yes. Needs layered art (Appendix #7: placeholders today) |
| C. A paid image model (cloud) | His words sent to an image service that draws a face | A fee per picture from the provider, plus an account | His words leave the phone, to a provider likely outside South Africa (POPIA s72: a lawyer item), with its own consent; the result must be checked before he sees it | §12 stop: paid service and new dependency |
| D. An image model on the phone | A small model downloaded to the phone | No fee; a large download (prepaid data) and slow on a 3-year-old Android | Nothing leaves the phone | §12 stop: new dependency; likely too heavy for the target phones |

**Recommendation:** B, then A. They give "made for him" without sending anything about him anywhere, without a running
cost, and without a new dependency. C and D each need the operator's yes under §12, and C also needs the lawyer.
