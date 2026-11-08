# Men's Conference SA — Visual System

**Version 1 · 3 September 2026**
White and brown. Premium, clean, intentional. Excludes avatar and avatar background, which keep their own colour logic.

---

## Limitations first

- **This reverses your existing mockup.** The rendered home feed is dark — near-black surface, amber self-accent, blue expert badge. This system is light. Confirm the mockup is superseded.
- **"Apple 2026" is interpreted, not known.** I've read it as the current Apple direction — translucency, depth, generous type, heavy restraint. I have a specific recommendation to *not* copy part of it, below. If you meant something narrower, say so.
- **Contrast ratios are computed, not estimated** (WCAG 2.1 relative luminance). Everything else here is design judgment.
- **Not tested on target hardware.** Cheap LCD panels are the risk this system is designed around, but nobody has looked at it on one.

---

## Core tokens

| Token | Hex | Contrast on white | Use |
|---|---|---|---|
| `ink` | `#2B1D14` | **16.30** | Primary text, crisis text, icons |
| `ink-2` | `#3E2C1F` | 13.25 | Headings on tinted surfaces |
| `body` | `#4A3527` | 11.48 | Body copy alternative |
| `muted` | `#6F5340` | **7.03** | Secondary text, metadata, timestamps |
| `line` | `#8A6A50` | 4.93 | Borders, dividers, disabled text (**never body copy**) |
| `accent` | `#A67C52` | 3.73 | Accent fills, active states — **surface only** |
| `tint` | `#C4A484` | 2.34 | Self-post tint, selected states — **surface only** |
| `wash` | `#DCC9B2` | 1.61 | Section backgrounds — **surface only** |
| `paper` | `#F0E8DE` | 1.21 | Card surfaces, subtle depth |
| `white` | `#FFFFFF` | — | Base canvas |

**The hard rule:** nothing below `line` (4.93) ever carries text. `accent`, `tint`, `wash` and `paper` are surfaces. If you find yourself setting a label in caramel because it looks warmer, it has failed AA and a man reading in sunlight will lose it.

---

## Why white is right here (and it isn't obvious)

White backgrounds usually cost battery — but only on OLED. **Your target device is a three-year-old budget Android, which is LCD**, where the backlight is on regardless. So white costs you nothing on the phones that matter, and it wins outdoors: a white canvas at the same brightness is far more legible in direct sunlight than a dark one. For men using this in a taxi rank at midday, that's a real gain.

The dark mockup was optimising for a condition your users aren't in.

---

## The Apple thing — take the restraint, skip the glass

Apple's current language leans on translucency, backdrop blur, layered depth and specular highlights. **Do not implement the blur.** `backdrop-filter` is GPU-expensive; on a budget Mali-class GPU it drops frames, heats the phone and drains battery. It is the single most expensive visual effect you could choose for the hardware you've targeted.

What to take instead — this is where the premium feeling actually comes from:

- **Space over lines.** Separate with whitespace, not borders. Use `line` sparingly and only where grouping genuinely needs it.
- **Hierarchy through weight and scale**, not colour. Two weights (regular, semibold), four sizes. Nothing else.
- **One accent.** `accent` is the only non-neutral in the interface. The moment there are two, it stops reading as intentional.
- **Generous tap targets.** 48px minimum. Premium reads as unhurried.
- **Depth through flat tonal steps** — `white` → `paper` → `wash` — not shadows and not blur.
- **Motion under 200ms, or none.** Slow animation on a slow phone reads as lag, not polish.

---

## The cheap-panel constraint

Budget LCDs have poor colour accuracy and low native contrast. Subtle gradations between adjacent warm tones — `wash` against `paper`, for instance — will band, muddy, or vanish entirely.

**Skip a step whenever two surfaces must be distinguishable.** `white` against `wash` reads; `paper` against `wash` may not. Where a distinction carries meaning, never let colour alone carry it — pair it with an icon, a label, or position.

---

## Semantic states without breaking the palette

A pure brown system has no red, green or amber. That's a feature for calm, and a problem for status. Resolve it with **shape and label, not hue**:

- **Verified expert** — outlined badge in `ink` with the word *verified*. Not a colour.
- **Pending** — dotted outline, `muted` text, word *pending*.
- **Error** — `ink` text, left rule in `line`, icon. Not red.
- **Success** — a mark, not a colour shift.

This also fixes colour-blindness accessibility for free, which is worth a line in your submission.

---

## The crisis exception — the one decision I'm putting to you

The help screen is your sacred screen and it must be the highest-contrast surface in the app: `ink` on pure `white` at 16.30, largest type in the system, biggest targets. No tint, no card, no decoration.

**Open question:** should the click-to-call action carry a single semantic red?

- **Deep red `#8C1D18`** — 9.11 on white, passes AAA, unmistakably an action.
- **Against it:** red signals alarm to a man who is already alarmed, and it's the one break in an otherwise disciplined palette.
- **My lean:** no red. Distinguish the crisis action by **size and position** — full-width, thumb-height, always in the same place — rather than by alarm. Your whole design philosophy is calm rather than urgent, and a red button contradicts it. But this is a clinical-feel judgment and I'd rather your clinical advisor called it than me.

---

## Screen-level application

- **Landing / A0** — `white`, `ink` type, crisis block in `paper`. No imagery. Under 50KB total.
- **Help screen / A6** — `white` only. Maximum contrast. Nothing decorative.
- **Home feed / A3** — `white` canvas, posts on `paper` cards, own post tinted `tint`, expert marked by outlined badge in `ink` (replacing the mockup's blue).
- **Resource directory / A15** — `white` rows, verified-on date in `muted` at the same size as the number, never smaller.
- **Expert & privileged surfaces** — `wash` canvas to separate them from member space at a glance.

---

## Type

One family, system stack for weight and zero download cost: `-apple-system, "Segoe UI", Roboto, sans-serif`. Roboto is already resident on every Android in your target market — a webfont would cost prepaid data for no gain.

Four sizes: 28 / 20 / 16 / 13. Two weights: 400, 600. Line height 1.5 body, 1.2 headings. Nothing else, on any screen.

---

## Decisions required

1. Confirm the dark mockup is superseded.
2. Crisis button — semantic red, or size-and-position only?
3. Confirm no translucency or backdrop blur anywhere.
4. Avatar and avatar background keep their own colour logic — confirm they may sit against `white` and `paper` without a defined boundary treatment.

---

*Certificate strength: contrast ratios verified by computation against WCAG 2.1. Hardware performance claims are reasoned from device class, not measured. Everything else is design judgment, unreviewed.*
