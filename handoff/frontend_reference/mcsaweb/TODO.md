# MCSA App UI/UX TODO

## 6 Nov pack follow-up

- [x] Keep the current mobile layout from forcing horizontal overflow: list rows now allow content to shrink and wrap, bottom-nav clearance is increased, and icon controls retain a 44px minimum.
- [x] Remove the unsupported “OFFLINE READY” Help claim; provide the generated 5.7 KB zero-JavaScript `help-card.html` fallback with operator-supplied crisis lines, label provenance, and every line marked “not yet checked.”
- [x] Keep Help plain and reduce the font payload: system fonts on Help, only the body font preloaded, Caveat subset to its used phrase, unused Montserrat 500 removed, and the full SIL OFL text bundled.
- [x] Use the canonical men’s menu: Majita · Better Man · Help · Settings · Profile, including the explicit `/settings` route.
- [x] Implement the delivered five-face check-in scale—Heavy, Low, Okay, Sharp, Strong—with no default selection; Heavy shows numbers first, then a clearly marked Net placeholder, then “Breathe with me (2 min).”
- [x] Mark the Grootman thread as a design-stop placeholder and materialize the supplied local emblem for project logo metadata.
- [ ] Add a service worker if `/help` must reload successfully with no connection; the current UI makes no offline-ready claim and exposes the static fallback directly.
- [ ] Build the complete 612-entry screen registry and remaining screen scope; the supplied ZIP contains the current extracted 40-screen mock-up source, not the referenced 612-entry screen-list pack.

## Performance and motion pass

- [x] Keep media payloads lean: there are currently no raster images or videos; any future media must use responsive sizing, `loading="lazy"` when below the fold, and an explicit aspect ratio to prevent layout shift.
- [x] Remove code and font declarations that are not used by any implemented route, without changing the current UI.
- [x] Add short, subtle page-section and control motion that never exceeds 300ms and is disabled for users who prefer reduced motion.

## App shell and foundations

- [ ] Scaffold SvelteKit + Svelte 5 + TypeScript and install only the minimum required dependencies.
- [ ] Add `public/manus-routes.json` with the complete implemented route set and keep it synchronized with source.
- [ ] Add the warm editorial token system, responsive type scale, spacing scale, radii, shadows, motion rules, and dark/light theme persistence.
- [ ] Ensure the Help route is the first focusable element on every screen and remains reachable offline in three taps or fewer.
- [ ] Add a mobile-first shell with a 44px minimum tap target, thumb-reachable bottom navigation, skip/focus behavior, and no horizontal overflow at 320px.

## Data and contracts

- [ ] Add typed contracts for onboarding, home/check-in, brotherhood, growth, messages, profile/settings, help/crisis, and staff/pro placeholder views.
- [ ] Add a single adapter interface with mock fixtures only; no screen may call `fetch` directly.
- [ ] Add result envelopes for success, error, and queued/offline writes.
- [ ] Add demo-data labels wherever synthetic seeded data appears.
- [ ] Add English copy keys and incomplete language metadata for isiZulu, isiXhosa, Setswana, and Afrikaans; fall back to English with `· EN`.

## Core member journeys

- [ ] Build first-visit onboarding with pseudonymous handle setup, safety/help access, and entry into the app.
- [ ] Build Home / Show up with check-in prompt, mood selection, next move, and saved-on-phone state.
- [ ] Build Majita / Back-up with feed, circles, handle cards, and empty/error states.
- [ ] Build Better Man / Grow with themes, small-step cards, reflection prompts, and progress states.
- [ ] Build Messages / Step up with inbox, thread view, compose flow, and offline queued state.
- [ ] Build Profile and Settings with handle, privacy, theme, language placeholder, notifications, and sign-out placeholder.
- [ ] Build plain Help/Crisis with numbers first, synthetic entries explicitly labeled not yet checked, unsigned copy marker, and JavaScript-independent fallback markup where feasible.
- [ ] Add representative Pro and Staff views with clear placeholder/draft labels and no invented operational rules.

## Validation and delivery

- [ ] Run type checks and production build.
- [ ] Confirm the route manifest returns HTTP 200 and valid JSON.
- [ ] Smoke-test all implemented routes at 320px, 360px, and 390px in dark and light themes.
- [ ] Check keyboard focus order, visible focus states, reduced-motion behavior, and key tap-target sizes.
- [ ] Capture representative screenshots and fix confirmed layout problems.
- [ ] Document gaps, missing inputs, untested areas, and synthetic/unsigned content honestly.
- [ ] Add project logo metadata before checkpointing.
- [ ] Commit the implementation to the managed project checkpoint; do not publish without explicit request.
