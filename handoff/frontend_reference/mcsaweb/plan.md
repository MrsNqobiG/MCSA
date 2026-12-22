# MCSA App UI/UX Plan

## Scope

Build a polished, mobile-first MCSA frontend prototype with synthetic data only. The first delivery covers the core member experience and representative staff/pro placeholders, without backend integration. The project will be structured so a typed adapter can replace the fixtures later without changing the screens.

The full 612-entry screen list, component list, canonical decisions, spacing file, crisis-lines.json, and source repository referenced in the supplied brief were not attached. This plan therefore implements the clearly defined core journeys and records any missing screen-level decisions as gaps rather than inventing them.

## Product flows

1. **First visit**: welcome, pseudonymous handle, language-ready setup, safety/help access, and entry into the app.
2. **Home / Show up**: greeting, today’s check-in, quick mood selection, next move, demo-data notice, and offline-save state.
3. **Majita / Back-up**: brotherhood feed, circles, handle-based member cards, check-in prompts, and empty/error states.
4. **Better Man / Grow**: growth themes, small-step cards, progress states, and reflection prompts.
5. **Messages / Step up**: inbox, message thread, composed reply state, and honest queued/offline status.
6. **Profile and Settings**: handle, privacy, theme switch, language placeholder, notification preference, and sign-out placeholder.
7. **Help / Crisis**: plain high-contrast help route, numbers-first layout sourced from a local crisis-lines fixture, unsigned copy marker, and no decorative imagery.
8. **Staff / Pro placeholders**: a restrained directory and referral snapshot to demonstrate role-aware information architecture without claiming a complete workflow.

## Implementation approach

- Use SvelteKit + Svelte 5 + TypeScript with a small, readable source tree.
- Build a tokenized CSS system based on the supplied reference website: ink `#0c0806`, ink-2 `#140e0a`, ink-3 `#1d1510`, ink-4 `#2a1f17`, paper `#f3eadf`, sand `#d8c8b4`, muted `#a8988a`, copper `#8a5b3b`, copper-deep `#66412a`, ember `#a6724e`, glow `#cf9c74`, on-ember `#0c0806`.
- Use Cormorant Garamond for display type, DM Sans for body copy, Montserrat for compact labels, and Caveat for handwritten accents. Load remote reference fonts only as a temporary visual fallback; document that self-hosted licensed font files remain a follow-up.
- Use a responsive app shell with Help first in focus order, a thumb-reachable bottom navigation, persistent status line, theme toggle, and route-level views.
- Use fixture-backed adapters in `src/lib/adapters/` with typed result envelopes and explicit loading, empty, error, offline/queued, demo, and success states where relevant.
- Keep all product copy in a small i18n-ready dictionary. English is the implemented language; other language options are marked incomplete and fall back to English.
- Use inline SVG icons and CSS only. No UI framework or icon dependency.
- Use a local tonal visual treatment in the first pass. No AI-generated imagery is required for the core app prototype, and Help/Crisis remains image-free.

## Design direction

**Design movement:** warm editorial digital clubhouse, directly derived from the MCSA reference site.

**Core principles:** make the app feel human before it feels busy; use typography and spacing as the primary hierarchy; keep actions calm and explicit; keep safety information plain and immediate.

**Color philosophy:** deep brown-black surfaces create a fireside atmosphere, cream text preserves editorial warmth, and copper/ember accents signal action without looking transactional.

**Layout paradigm:** a single-column mobile narrative with inset cards, occasional full-bleed tonal panels, and bottom navigation rather than dashboard grids. Staff views may widen into a two-column layout.

**Signature elements:** oversized serif headlines; compact uppercase metadata labels with copper rules; warm gradient glows behind selected cards; the script accent used sparingly for invitations.

**Interaction philosophy:** every action asks rather than orders, never implies urgency around care, and confirms whether something is saved locally or sent. Pressed states are tactile; motion is short and respects reduced-motion preferences.

**Animation:** use opacity/translate transitions under 300ms for route and card entry; avoid flashing, parallax, and motion on the crisis path; disable non-essential motion with `prefers-reduced-motion`.

**Typography system:** Cormorant Garamond for display headlines and emotional moments; DM Sans for readable body text; Montserrat for labels, metadata, and navigation; Caveat only for short handwritten invitations.

**Brand essence:** a private-feeling digital clubhouse where South African men can show up, back each other, and grow together. Personality: grounded, warm, direct.

**Brand voice:** conversational, respectful, and specific. Example lines: “You don’t have to carry today alone.” “One small move counts.”

**Wordmark / mark:** compact MCSA wordmark with a simple ember-line motif that can become a route accent, not a separate decorative logo system.

**Signature brand color:** ember `#a6724e`.

## Project structure

- `src/routes/`: SvelteKit route entry points for the app screens.
- `src/lib/components/`: shared shell, cards, navigation, status, help, and form components.
- `src/lib/contracts/`: TypeScript data contracts grouped by journey.
- `src/lib/adapters/`: adapter interfaces and mock fixture implementation.
- `src/lib/i18n/`: English copy and language metadata.
- `src/lib/styles/`: token variables, typography, layout, and global accessibility styles.
- `static/`: route manifest, icons, and crisis-line fixture.
- `tests/`: lightweight contract and rendering checks where the available toolchain supports them.

## Delivery workflow

1. Scaffold the SvelteKit app and route manifest.
2. Add tokens, typography, theme persistence, and accessible app shell.
3. Add mock adapter contracts and synthetic fixtures.
4. Build the Help/Crisis route first, then onboarding, home, brotherhood, growth, messages, profile/settings, and representative staff/pro views.
5. Add responsive states at 320, 360, and 390px; verify no horizontal overflow.
6. Run type checks, build checks, route-manifest checks, and an automated smoke pass against the representative routes.
7. Capture screenshots for visual inspection and fix confirmed layout issues.
8. Commit a checkpoint and leave publication separate unless explicitly requested.

## Known gaps

- The full screen-list and component files are unavailable, so exact screen counts, names, and per-screen contracts cannot be claimed.
- The verified `crisis-lines.json` file was not provided; the prototype will use clearly labeled synthetic fixture entries and will not present them as verified.
- Self-hosted font licensing records and the final font subsets remain follow-up work until font files are supplied or approved for inclusion.
- No real backend, authentication, referral submission, or care-provider integration will be implemented in this pass.
