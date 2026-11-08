# MCSA Avatar Builder — Derived Spec v1

Phase 1 (derived spec) + Phase 1½ (calibration). No parts generated yet.
Source: the "Avatar Creator — South African Men" collage (1536×1024, identical to project file `MCSA Avatar Schem.png`).

## 0. Operator rulings in force (16 Sept 2026)

| # | Ruling |
|---|---|
| O1 | Approach: **Both**. Traced thumbnails for the picker, redrawn layers for the live avatar. *(See OPEN-1: the trace test contradicts this.)* |
| O2 | Base pose: **front-facing**. |
| O3 | Backgrounds: **Both**. The man picks one of 10 scenes, and the daily check-in sets its mood tint. *(Supersedes the Master Decision Record line "mood-coloured background set by the check-in". The .docx has not been edited.)* |
| O4 | Format: **Both**. Framework-free SVG parts + JSON manifest + demo page, **and** a React builder component. |
| O5 | Enhance: fix the design faults found in the collage while redrawing. Look-alike pairs are made distinct, not merged. |
| O6 | Picker thumbnails are **rendered from the redrawn parts**. Tracing is dropped (supersedes O1's traced half). |
| O7 | Colour-named beards (Grey, Salt & Pepper, Blonde, Ginger), No Beard, and the 4 colour-named masks stay in the picker as **shortcuts**. Each one sets shape + colour; no duplicate art. |
| O8 | React: **both**. TypeScript source plus a compiled JavaScript build. *(Interpretation of the "1+2" answer.)* |
| O9 | Size limit: **measure after the test batch, then the operator sets the number.** "Set it now" was chosen, but no number was given. |

## 1. Phase 0 diagnostic (summary)

- **Class C (mixed).** Class A treatment covers geometry, alignment, counts, colour tokens, clash rules, isolation of effects/expressions/age, and recipe determinism. Class B treatment covers style fidelity, readability, respectful representation, and whether each enhancement actually fixes its fault.
- **Grain:** one part = one unit. The base rig, manifest schema and renderer are structural units and travel alone.
- **Blind-risk:** style drift across 124 parts; layer clashes that look fine in the one combination I happen to view.

## 2. Inventory — reconstructed from collage labels

**Drawn parts: 124**

| Category | n | Items |
|---|---|---|
| Hair: very short & fade | 8 | Bald, Buzz Cut, Crew Cut, Low Fade, Mid Fade, High Fade, Skin Fade, Taper Fade |
| Hair: afro & curls | 8 | Mini Afro, Afro, High Top, Short Curls, Tight Curls, Finger Coils, Sponge Twists, Curly Top |
| Hair: braids, twists & locs | 8 | Cornrows, Zig-Zag Cornrows, Feed-In Braids, Individual Braids, Two-Strand Twist, Dreadlocks Short, Dreadlocks Medium, Locs Long |
| Hair: longer | 8 | Side Part, Curtains, Slick Back, Quiff, Pompadour, Undercut, Messy Texture, Medium Wavy |
| Headwear | 8 | Bucket Hat, Cap Forward, Cap Backward, Beanie, Durag, Bandana, Flat Cap, Hard Hat |
| Colour effects | 6 | Ombre, Frosted Tips, Dyed Tips, Highlights, Split Dye, Two-Tone |
| Facial hair | 15 | Clean Shave, Stubble, Goatee, Mustache, Chin Strap, Short Beard, Full Beard, Patchy Beard, Van Dyke, Circle Beard, Grey Beard, Salt & Pepper, Blonde Beard, Ginger Beard, No Beard |
| Eyewear | 6 | No Glasses, Clear Glasses, Round Glasses, Aviators, Sunglasses, Sports Glasses |
| Accessories | 16 | Earrings, Hoop Earring, Nose Ring, Eyebrow Slit, Scar, Freckles, Earbuds, Headphones, Necklace, Gold Chain, Dog Tags, Bandana, Mask Black, Mask Blue, Mask Green, Mask Red |
| Pose / expression | 10 | Happy, Calm, Confident, Laughing, Wink, Serious, Determined, Focused, Proud, Cool |
| Clothing | 16 | T-Shirt, Hoodie, Polo Shirt, Denim Jacket, Bomber Jacket, Tracksuit Top, Puffer Jacket, Utility Jacket, Workwear, Construction Vest, Jersey, Soccer Jersey, Rugby Jersey, Overall, Superhero Suit, Armored Suit |
| Backgrounds | 10 | Solid Color, Gradient, City Skyline, Mountains, Sunset, Abstract, Graffiti, Township Wall, Lightning, Shield |
| Age | 5 | 18–24, 25–34, 35–44, 45–54, 55–64+ |

Sum check: 32 + 8 + 6 + 15 + 6 + 16 + 10 + 16 + 10 + 5 = **124**.

**Colour tokens (not drawings): 38.** Hair natural 12 (Jet Black, Soft Black, Dark Brown, Medium Brown, Light Brown, Chestnut, Auburn, Blonde, Platinum, Grey, White, Salt & Pepper). Hair bold 12 (Copper, Ginger, Burgundy, Wine Red, Blue, Navy, Green, Purple, Pink, Silver, Teal, Orange). Facial hair 7 (Black, Brown, Blonde, Ginger, Grey, White, Salt & Pepper). Skin 7 (Light, Light Brown, Medium Brown, Tan Brown, Dark Brown, Deep Brown, Ebony). Hex values will be sampled from the swatch centres, not estimated.

**UI icons: 12.** Nav: Face, Hair, Facial Hair, Accessories, Clothing, Background. Footer: Mix & Match, Customisable, SA Inspired, Cartoon Style, Vector Assets, Profile Photos.

**Randomise presets: 6 recipe rule-sets, no art.** Everyday, Professional, Superhero, Street Style, Sports Fan, Bold & Colourful.

**Samples: 11 recipes rendered by the builder, no art.** 1 hero + 10 in the bottom strip. Sample 8 is rendered without a chest emblem.

### Structural findings in the inventory

- **F-1.** Grey Beard, Salt & Pepper, Blonde Beard and Ginger Beard are colours, not shapes. They duplicate Facial Hair Colour. Clean Shave and No Beard mean the same thing. → OPEN-2
- **F-2.** Mask Black, Blue, Green and Red are one shape in 4 colours. → OPEN-2
- **F-3.** Bandana appears in both Headwear and Accessories. Proposed fix: the accessory becomes a **neck** bandana. The headwear version stays as it is.

## 3. Enhancement log (faults found in the collage, to be fixed in the redraw)

Checked at 2–3× zoom: all 32 hairstyles, all 15 facial hair options, accessories, colour effects, eyewear, expressions, backgrounds, age, headwear, clothing. **Not yet checked at zoom:** swatches and the 11 samples (both are checked in their own units).

| ID | Where | Fault | Fix | Confidence |
|---|---|---|---|---|
| E1 | Colour effects (all 6) | Colour lands on the face and chin, not the hair | Effects are clipped to the hair shape only | High |
| E2 | Masks ×4 | Drawn as mouth/lip shapes | Superhero **eye** mask | High |
| E3 | Scar | Reads as a knee joint | Short scar line across the brow or cheek | High |
| E4 | Dog Tags | Reads as a grey vest | Two tags on a ball chain | High |
| E5 | Eyebrow Slit, Freckles | Invisible at thumbnail size | Exaggerate for avatar scale | High |
| E6 | Hoop Earring ≈ Nose Ring; Necklace ≈ Gold Chain | Look-alike pairs | Distinct size/placement; thin pendant vs thick Cuban link | High |
| E7 | Aviators ≈ Sunglasses; Clear ≈ Round | Look-alike pairs | Teardrop aviator lenses; rectangular clear frames | High |
| E8 | Sports Glasses | Distorted | Clean wraparound | High |
| E9 | Expressions | Happy/Laughing/Wink look neutral; hair and glasses change between faces | Only eyes, brows and mouth change | High |
| E10 | Age 18–24 | Lighter skin and different features from the other ages | Age changes lines and face shape only; skin is its own control | High |
| E11 | Age 35–44 ≈ 45–54 | Look-alike pair | Distinct line sets | High |
| E12 | Cap Forward ≈ Cap Backward | Look-alike pair | Brim clearly front vs back strap visible | Medium |
| E13 | Bandana & Flat Cap headwear | Beards attached | Headwear only | High |
| E14 | Hats, bomber, tracksuit, jerseys | Logos and crests | No logos, crests or badges (rugby jersey especially) | High |
| E15 | Jersey ≈ Soccer Jersey; Workwear ≈ Utility Jacket | Look-alike pairs | Distinct cuts and patterns | High |
| E16 | Clothing sleeves | Fixed-colour hands at the cuffs | Front-facing bust crops above the hands; if hands appear they use `--skin` | Medium |
| E17 | Abstract ≈ Graffiti | Look-alike pair | Geometric shapes vs spray-tag strokes (no legible words) | High |
| E18 | Township Wall | Doesn't read as a township wall | Painted corrugated/brick wall with colour blocks | Medium |
| E19 | Crew Cut ≈ Buzz Cut (seen in earlier crop) | Look-alike pair | Longer top on crew cut | Medium |
| E20 | Label "Two-Strand Twist**t**" | Typo in the collage (my §2 transcription silently corrected it; logged here) | Label reads "Two-Strand Twist" | High |
| E21 | Cornrows ≈ Zig-Zag Cornrows ≈ Feed-In Braids ≈ Individual Braids | Four near-identical heads; no zig-zag pattern is visible | Straight rows / zig-zag parting / tapered feed-in rows / loose individual braids | High |
| E22 | Dreadlocks Medium, Locs Long | Beards attached | Hair only | High |
| E23 | Sponge Twists | Brown tips baked into the style | Style drawn in `--hair`; tips are a colour effect | High |
| E24 | Short Curls ≈ Tight Curls ≈ Curly Top; Short Beard ≈ Full Beard ≈ Circle Beard | Look-alike groups | Distinct silhouettes | Medium |
| E25 | Grey / Blonde / Ginger / Salt & Pepper Beard thumbnails | Also change the head-hair colour | Shortcut sets beard colour only | High |

## 4. Architecture

- **Canvas:** square `viewBox="0 0 512 512"`, circle-cropped at display. Every part is a `<g>` fragment on this same canvas. There are no per-part transforms, so alignment comes from shared coordinates, not from positioning.
- **Anchors** (defined once in the base rig, referenced by every part): eye L/R, brow line, nose tip, mouth centre, chin, ear L/R, hairline, crown, neck base, shoulder line.
- **Colour slots** (CSS custom properties): `--skin`, `--skin-shade`, `--hair`, `--hair-2` (effects), `--beard`, `--accent`, `--mood-tint`.
- **Layer order (bottom → top):**
  1. background
  2. mood tint
  3. hair-back
  4. neck & shoulders
  5. clothing
  6. neck accessories
  7. head & ears
  8. age lines
  9. skin details (scar, freckles)
  10. mouth
  11. facial hair
  12. eyes & brows (brow slit is a mask here)
  13. ear accessories
  14. nose ring
  15. eyewear
  16. eye mask
  17. hair-front
  18. headwear
  19. headphones
- **Clash rules (in the manifest):**
  - Headwear declares a crown clip region that hides hair-front above the brim; hair-back stays visible.
  - Volume styles (Afro, High Top, Locs Long, Medium Wavy) declare what stays visible under each hat.
  - Eye mask + eyewear: sunglasses/aviators are disallowed with the mask; clear, round and sports glasses sit over it.
  - Headphones + headwear: allowed except with Hard Hat.
- **Colour effects:** gradients and clips bounded by each hairstyle's own shape. Each hairstyle exports `hair-shape` and `tips` paths.
- **Backgrounds (O3):** the scene is picked by the man. `--mood-tint` is applied as the fill for Solid/Gradient and as a tint overlay for the illustrated scenes. **The mood → colour mapping is not defined in any project doc I have read.** Only the slot is built.
- **Recipe (NODE A3):** `{v, age, skin, hair, hairColour, hairEffect, hairColour2, facialHair, beardColour, eyewear, accessories[], headwear, clothing, background, expression}`. Enumerated IDs only, rejected if unknown, no image stored.
- **Deliverables (O4):**

```
avatar/
  parts/<category>/<id>.svg
  tokens.json
  manifest.json
  render.js            — pure recipe → SVG string; shared by demo and React
  demo/index.html      — framework-free builder
  react/Avatar + AvatarBuilder
  thumbs/              — see OPEN-1
  tests/               — Chromium render → PNG → pixel checks
```

## 5. Decomposition plan

| Order | Unit(s) | Type | Local criteria |
|---|---|---|---|
| U0 | Skeleton: anchors, layer list, manifest & recipe schema, file layout | structural | Matches §4 exactly |
| U1 | Base rig (head, ears, neck, shoulders, skin slots) | structural, alone | Symmetric about x=256; anchors land on features |
| U2 | `render.js` + test harness | structural, alone | Deterministic; every rubric check below is runnable |
| U3–U5 | Skin tokens; hair tokens; beard tokens | tokens | Sampled hex matches swatch centre |
| **TEST BATCH** | Low Fade, Afro, Cornrows, Full Beard, Clear Glasses, Cap Forward, Hoodie, Happy, Solid Color, Ombre | 10 parts | Covers the hardest clashes (afro × cap, beard × mouth, glasses) and fault E1. **Stop for operator style sign-off.** |
| then | Remaining 114 parts, one per unit, in category batches | parts | Per-category criteria |
| then | 12 icons; 6 presets; 11 sample recipes | — | — |
| then | Demo page; React component; thumbnails | — | — |

**Global qualities (Phase 3 loop only):** style consistency across all parts; clash matrix clean; picker readability; enhancement log fully closed.

## 6. Rubric

### (a) Mechanical — verified by reconstruction

- **M1** Every SVG parses.
- **M2** Every part uses the 512 canvas with no root transform. Its rendered bounding box sits inside its layer's declared region.
- **M3** Manifest IDs minus the §2 label list = ∅, both directions.
- **M4** Token hex is within ΔE 5 of a fresh sample of the swatch centre.
- **M5** No skin hex is hard-coded outside the base rig (grep). Skin-coloured areas use `var(--skin)`.
- **M6** Effect pixels ⊆ hair-shape pixels, for all 6 effects × 32 hairstyles (fixes E1).
- **M7a** Across all 8 headwear × 32 hairstyles, hair-front pixels above the brim = 0.
- **M7b** Volume styles keep visible hair area ≥ their declared minimum under each hat (Probe G patch).
- **M8** Pixels that differ between expressions stay inside the face interior (Probe F relaxation).
- **M9** Skin sample points off any line are identical across the 5 ages (fixes E10).
- **M10** The same recipe renders to an identical SVG string in `render.js`, the demo and React. Unknown IDs are rejected.
- **M11** Every §3 look-alike pair differs by ≥ 15% of **alpha-silhouette** pixels at 64 px (Probe G patch: silhouette, not colour).
- **M12** No `<text>` in any part.
- **M13** Size budget per part and per composed avatar. **Not set in the project docs I've read — awaiting operator number.**

### (b) Judgment lenses

- **J1 Style:** two stroke weights only (outline, detail), one flat shade tone per fill. Anchor: the collage hero avatar's clean outline and single shadow.
- **J2 Readability:** every option is nameable unlabelled at 48 px. Run as a blind naming test on a contact sheet.
- **J3 Representation:** textured hair is drawn as its actual texture (coils, twists, locs), not a generic blob; no caricatured features. Anchor: the collage crops at the same scale.
- **J4 Enhancement:** each §3 row is visibly fixed.
- **J5 Tone for this platform:** no weapons, gang signifiers or aggressive imagery. Armored Suit and Scar read as heroic and incidental.

## 7. Judgment-risk register

| # | Risk | Where it surfaces | Detection |
|---|---|---|---|
| K1 | **Blind-risk:** style drift across 124 parts | Later batches | Parse every SVG: stroke widths ∈ {2 allowed}, fills ∈ tokens or palette. Full contact sheet each batch. *(Reconstruction.)* |
| K2 | **Blind-risk:** layer clashes in combinations never viewed | Composition | M6, M7a/b, M8 run across the full matrices, not samples. *(Reconstruction.)* |
| K3 | Textured hair reads as a blob | Hair batches | Side-by-side with the collage crop at the same scale, plus operator review. *(External anchor.)* |
| K4 | Picker thumbnails don't match the live avatar or reproduce collage faults | Picker | See OPEN-1 |
| K5 | IP resemblance (superhero suit, green mask + lightning, rugby jersey) | Clothing, masks, sample 8 | **[inspection-only]** + operator check |
| K6 | Base rig anchors wrong, cascading into every part | U1 | Anchors re-derived from rendered feature centroids and compared to declared values. *(Reconstruction.)* |

## 8. Calibration (Phase 1½)

**Probe G (Goodhart), round 1.** Every hairstyle is the same skull cap with a different edge and colour. It passes M11 by colour difference. Or: hats pass M7a by erasing the whole afro.
→ **Patch 1:** M11 measured on alpha silhouettes. **Patch 2:** added M7b minimum visible hair under hats.

**Probe F (false negative), round 1.** A good Laughing expression lifts the cheeks and fails a strict eyes/brows/mouth-only M8. A good age level with a wrinkle across the sample point fails M9. Fine locs texture needs a third stroke weight and fails J1.
→ **Relax 1:** M8 region widened to the face interior. **Relax 2:** M9 sample points placed off lines. J1 stays at two weights; locs texture uses fill shapes, not strokes.

**Re-probe (round 2).** G: an output could still pass while being ugly. That is J1/J3 territory, and the residual is accepted. F: no new false negative constructed.

## 9. Evidence: trace test (bears on O1)

Buzz Cut thumbnail (50×68 px) → vtracer, colour spline mode → **9.8 KB SVG**. Rendered result: eyes lost, facial outline broken into flat blocks, ear reduced to shapes. It is also one flattened head that can't serve as a layer. Output file: `trace_test_buzz_cut.png`.

## 10. Open decisions (block the named units only)

- ~~OPEN-1~~ → O6. ~~OPEN-2~~ → O7. ~~OPEN-3~~ → O8. ~~OPEN-4~~ → O9 (number due after test batch).
- **OPEN-5 (non-blocking):** mood → tint colour table for the check-in.
- **OPEN-6 (non-blocking until test batch):** the safe default avatar recipe (NODE A3 ELSE branch).
- **OPEN-7 (non-blocking):** which shape each colour-named beard shortcut uses. Read from the zoomed crop: Grey → Full Beard; Salt & Pepper, Blonde, Ginger → Short Beard. Medium confidence, because the thumbnails are ~45 px and Short vs Full is itself look-alike (E24).

---
State: Phase 1½ complete · units frozen 0/124 · streak 0/3 · rounds 0/10 · regen budget 3

## 11. Ledger

| Unit | Status | Verification | Notes |
|---|---|---|---|
| U0 skeleton (`manifest.json`, `schema/recipe.schema.json`, folder layout) | **FROZEN** 16 Sept | V-U0: 12/13 checks passed by reconstruction; C1 adjudicated below | 116 item records (115 collage parts + drawn `eye-mask`) + 9 shortcuts = 124 collage entries |

**V-U0 C1 adjudication (OCR of collage labels vs manifest).**
- 105/124 labels matched on a full-panel OCR pass.
- 4 more were confirmed from line-wrapped OCR fragments: Zig-Zag / Cornrows, Two-Strand / **Twistt** (independent confirmation of E20), Dreadlocks / Short, Dreadlocks / Medium.
- 9 more were confirmed exactly by targeted single-line OCR: Bald, Quiff, Pompadour, Clean Shave, Happy, Cool, Bomber Jacket, Solid Color, Scar.
- 6 were OCR-garbled at character level: Beane, Hoodse, Suneet, Frecksdes, 8ive, 48-84. Their word shapes are confirmed by OCR; exact spelling rests on 3× visual crops **[inspection-only]**. The exception is "45–54", confirmed by logic: it is the only value that makes the 18–24 … 55–64+ bands contiguous.
- **Verdict: no manifest defect.** The failure was the check's OCR noise, not a wrong label.

**Unit totals (for the state line): 154.**
- U0–U5 structural and tokens: 6
- Item records: 116 (hair 32, headwear 8, effects 6, facial hair 10, eyewear 6, accessories 13, expressions 10, clothing 16, backgrounds 10, age 5)
- Icons: 12
- Presets: 6
- Sample recipes: 11
- Demo, React and thumbnails: 3

## 12. Resolution upgrade (operator request, 16 Sept)

**Method.** Real-ESRGAN `x4plus_anime_6B`, CPU. Its network code was rewritten locally; the official weights were loaded with a strict key match.

**Outputs.**
- `reference/collage_x4.png`: 6144×4096, 12.8 MB.
- 5 thumbnails upscaled 16× and traced: Buzz Cut, Sponge Twists, Locs Long, Full Beard, Hoodie.

**V-UPSCALE (reconstruction).**
- **Fidelity:** scaling the 4× collage back down to 1536×1024 gives a mean error of 4.14/255 against the original (per-pixel p99 29.7). Per thumbnail: 3.7–6.4 at 4×, 4.1–7.8 at 16×. The upscale matches the original at its original size. Any detail finer than the original is generated, not recovered.
- **Tile seams:** 8 boundaries tested against neighbouring rows and columns. Row 1024 is elevated (6.46 vs 4.40). The flagged positions were cropped: they are letter edges in the "Short Curls / Tight Curls" labels, not seams. **Dismissed.**
- **Generated artefacts, confirmed by crop:**
  - Label text garbled ("Earringa", "Eyebrow Sfit", "Frockles", "Short Curlo", "Tight Curle"), so labels must never be read from the upscaled image. The manifest labels come from the original (V-U0).
  - Locs Long: the ear became a bright orange ring.
  - Buzz Cut trace: the fade became a hard edge.
  - Hoodie trace: drawstrings lost (dark on dark).
- **Traced SVG size at 16×:** Buzz Cut 83.0 KB, Sponge Twists 199.3 KB, Locs Long 101.1 KB, Full Beard 160.5 KB, Hoodie 24.6 KB. The mean of 113.7 KB × 124 gives about 14 MB for the whole set. **Low confidence**: this is extrapolated from 5 samples.
- **Unchanged by resolution:** traced images are still whole flattened heads at mixed angles, so they cannot stack (§9). They still carry the §3 faults.

**Ledger:** U-REF (4× reference collage) is **FROZEN** as a drawing reference only. Unit total is now 155.

## 13. Ruling O10 — high-res use: "1+2+3" (16 Sept)

| # | Use | How it's built | Carries collage faults? |
|---|---|---|---|
| O10.1 | **Drawing reference** for every redrawn part | `reference/collage_x4.png` (frozen) | n/a |
| O10.2 | **Traced SVG picker thumbnails**, all 124 collage entries | Original crop → 16× upscale → vtracer → `thumbs/traced/<category>/<id>.svg` | **Yes** (E1–E25 stay visible) |
| O10.3 | **PNG preview set** for pitch/deck use, outside the app | 16× upscale → `previews/<category>/<id>.png` | Yes |

**Interpretation of the conflict with O6** (logged, not silently resolved): O6 (thumbnails rendered from the redrawn parts) and O10.2 (traced thumbnails) are both built. The manifest gets `thumbnailSource: "rendered" | "traced"`, and **the operator picks which one the app ships**. Until then the demo page has a toggle. Size trade-off (§12): traced ≈ 14 MB estimated, vs rendered thumbnails built from shared part files.

**New units (total 158):**
1. **U-CROP:** a crop map of 124 thumbnail boxes. Verified by OCR of each label under its box against the manifest (original image only).
2. **U-TRACE:** 124 traced SVGs. Verified by rendering each back and comparing it to its crop, checking file size, and a contact sheet.
3. **U-PNG:** 124 PNG previews. Verified by shrinking back and comparing to the crop, plus a contact sheet.

**Build order:** U-CROP → U-TRACE → U-PNG. These run on the collage alone, independent of the base rig. Then U1 base rig as planned.
