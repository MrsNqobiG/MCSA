# Website design pass — 5 screens for operator approval (11 Nov 2026)

Open `index.html` in a browser (double-click works; the fonts need a connection).
A design proof in plain HTML. Nothing here is wired into the app, and nothing rolls out until the operator says yes.

## What the operator asked for (11 Nov, in chat)
- Build from the website (mcsa-preview.netlify.app, phone view) and his Manus screens (`Downloads/mcsaweb.zip`), not by darkening the old mock-up.
- **Light is the default theme; dark is complete and ready.** (Changes the 6 Nov "dark by default" line.)
- Look and feel only: every word, the order of things, the controls and the notifications come from today's app.
- Use the design repos (impeccable, ui-skills, ui-ux-pro-max). Leave no stone unturned. Look and feel cool.

## Sources
| Thing | From |
|---|---|
| Colours, type roles, 3px buttons, rounded photo cards, scrims, grain | Website source `Projects/mcsaworld/DESIGN.md` and `src/app/globals.css` |
| Cream editorial light look, large serif greeting | Manus zip `src/lib/styles/tokens.css` (look only) |
| Every word on the phones | build/showcase at e76ef06, read from the running app on 11 Nov (`?screen=home`, `rooms`, `profile`, `settings`, `learn`, `/tools`, check-in overlay) and the app's own status strings |
| Phone-mode trade-off lines | 19 Oct record (`MCSA_Research_Programme_and_AI_DDIL_v1.md` Part C), ⟦COPY-UNREVIEWED⟧ |
| Rules applied | impeccable `reference/` (craft-floor, colorize, typeset, harden), ui-skills `baseline-ui`, `fixing-accessibility`, `fixing-motion-performance`; ui-ux-pro-max `quick-reference`, `ux-guidelines.csv` |

## Images (`img/`, `ref/`)
- `img/*.avif|webp`: crops of the website's own generated photographs (`mcsaworld/public/editorial/cut/`), made with the website's `sharp` (no new dependency). No real person. AVIF q45 / WebP q62, sized per slot.
- `img/a*.webp`: the app's own avatars (`static/avatars`) at 96 px. `img/emblem64.webp`: the website emblem.
- `ref/`: screenshots for comparison: website phone view, today's app (showcase), Manus build.

## Measured
- Contrast: every text pair computed for 4.5:1 in both themes. The website's light card colour (#e6d7c4) fails for small muted and cognac text (4.33 / 4.35), so light cards sit lighter than the page (#fffaf4: 5.89 / 5.91).
- axe (4.x, from the repo's dev install): 0 violations, light and dark, at 320 px. Not measurable by axe: text over photographs (133 nodes), which sits on a dark scrim.
- 320 px: no page overflow, no clipped text inside any phone (one found and fixed: "Relationships").
- Photo bytes per screen (AVIF): Home 8.7 KB, Rooms ~55 KB lazy, Better Man 12.2 KB, Profile 13.4 KB, Settings 4.4 KB. Plain modes: 0 KB.

## Not done / not checked
- Real phone, TalkBack, large system font, slow-network feel.
- Rollout to the app (tokens module, components, 39 index screens, native pages, missing screens, image pipeline, gallery): after approval.
- Fonts on this page come from Google Fonts; the app will self-host each file after its licence is read (worklist #154).
- Tailwind: still an open question for the operator (§12.3).
