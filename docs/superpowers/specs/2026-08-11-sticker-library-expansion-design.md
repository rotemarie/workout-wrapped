# Sticker Library Expansion — Design Spec

**Status:** Approved by user, ready for planning.

## Goal

Add 6 new sticker designs to the existing Presets/sticker system: 4 brand-new
"creative" designs (street sign, street name sign, subway line, departure
board) and 2 smooth-curve style alternatives to existing splits/pace
stickers (Pace Curve Smooth, Splits Bar Smooth).

## Architecture

No changes to the sticker system itself. Each design is one more entry in
the existing flat registry:

- `TemplateId` (src/lib/types.ts) gains 6 new string literals.
- `TEMPLATES` and `TEMPLATE_ORDER` (src/lib/templates.ts) each gain 6 new
  entries — `{ id, label, previewSwatch, component }`.
- Each new design is its own component under `src/components/templates/`,
  following the existing `TemplateProps { activity, format }` contract.

`StickerCanvasEditor`, `StickerCanvasRenderer`, `PresetControls`, and the
sticker data model (`StickerElement`) are untouched — they already operate
generically over `TemplateId`/`TEMPLATE_ORDER`, per the `id === templateId`
invariant established in the sticker-presets feature.

## Data gating

4 of the 6 designs (Street Sign, Street Name Sign, Subway Line, Departure
Board) use only fields always present on `WorkoutActivity` — `name`,
`distance`, `movingTime`, `avgSpeed`, `sportType` — via the existing
`formatDistance`, `formatTime`, `formatPace`, `getPaceLabel` helpers
(`src/lib/format-stats.ts`). **These 4 are never gated/disabled.**

The 2 smooth-curve designs are both built on the `PaceCurve` chart
component, which structurally needs ≥2 data points to draw a line — the
same requirement Pace Curve already has. **Both are gated by
`hasPaceCurveData` (`usableSplitCount >= 2`)**, not `hasSplits`
(`usableSplitCount >= 1`), even though Splits Bar (Smooth) is a sibling of
the bar-list Splits Bar (which only needs 1 split and is correctly gated
by `hasSplits`). Gating Splits Bar (Smooth) by `hasSplits` would
reintroduce the exact "enabled but renders nothing" bug already fixed
once for Pace Curve during the splits-visualization plan — a single
split lets the sticker be placed but the curve component still returns
`null`.

`src/app/editor/page.tsx`'s existing `stickerRenderableIds` construction
needs the 2 new IDs added to the same conditional blocks that already add
`paceCurve`/`splitsBar`.

## Shared smoothing utility

`src/components/PaceCurve.tsx` currently builds a straight-segment SVG path
(`M x0,y0 L x1,y1 L x2,y2 ...`). Add two new optional props:

```ts
interface Props {
  splits: Split[]
  width: number
  height: number
  color?: string
  smooth?: boolean   // NEW — default false, preserves existing jagged look
  filled?: boolean   // NEW — default false, adds an area fill under the curve
}
```

When `smooth` is true, build the path with Catmull-Rom-to-Bezier
interpolation instead of straight `L` segments, producing `M x0,y0 C ...`
cubic bezier segments through the same normalized points used today. When
`filled` is true, close the path down to the chart's baseline (`height`)
and back to `x0`, and render an additional `<path>` with a low-opacity
fill using `color`, beneath the stroked line.

This one component change serves both new smooth-curve templates — no
duplicated chart-drawing code. Existing usage (`PaceCurveTemplate`) passes
neither prop and is visually unchanged.

## The 6 new templates

### 1. Street Sign (`streetSign`)
Green highway guide-sign plate (`background: '#1B5E20'`, white border
~4px, rounded corners ~6px), two stacked white "destination plate" rows,
each with an arrow glyph (`→`):
- Row 1: `→ {formatDistance(activity.distance).value} {unit}`
- Row 2: `⏱ {formatPace(activity.avgSpeed, activity.sportType)} {getPaceLabel(...)}`

Font: Anton (`var(--font-anton)`), uppercase, letter-spacing for the
road-sign feel. Preview swatch: `{ background: '#1B5E20', color: '#ffffff' }`.

### 2. Street Name Sign (`streetNameSign`)
Classic green street-name blade: rounded-end rectangle
(`border-radius: 999px` on a wide flat bar), white uppercase text.
Content: `{activity.name.toUpperCase()}` truncated with ellipsis if it
overflows the card width, suffixed by a word chosen from `activity.sportType`
(`SportType`, src/lib/types.ts) via a small lookup table — running sports
(`Run`, `TrailRun`) → `ST`; riding sports (`Ride`, `GravelRide`,
`MountainBikeRide`, `VirtualRide`, `EBikeRide`) → `AVE`; everything else →
`RD`. Below the blade, a smaller plate shows distance + pace using the same
formatters as Street Sign.

Font: Anton. Preview swatch: `{ background: '#1B5E20', color: '#ffffff' }`.

### 3. Subway Line (`subwayLine`)
A thick horizontal colored line (`height: 6px`, color: fixed accent
`#FF6B35`, matching the app's existing accent color) spanning the card
width, with a white ring "station" node (circle, colored border) at each
end:
- Left node label (above): `START`
- Right node label (above): `FINISH`
- Below the line, centered: `{formatDistance(activity.distance)}` and
  `{formatTime(activity.movingTime)}` as two labels

Font: Oswald (already used by Splits Bar). Preview swatch:
`{ background: '#1a1a1a', color: '#FF6B35' }`.

### 4. Departure Board (`departureBoard`)
Split-flap board look: dark navy/black background (`#0d0d14`), amber/white
monospace text, 4 rows each `LABEL` (left, dim) / `VALUE` (right, bright):
- `DESTINATION` → `{formatDistance(activity.distance).value} {unit}`
- `DURATION` → `{formatTime(activity.movingTime)}`
- `PACE` → `{formatPace(activity.avgSpeed, activity.sportType)}`
- `STATUS` → `COMPLETE`

Font: Space Mono (`var(--font-space-mono)`). Preview swatch:
`{ background: '#0d0d14', color: '#f4c430' }`.

### 5. Pace Curve (Smooth) (`paceCurveSmooth`)
Identical to `PaceCurveTemplate` (same layout, same
`getPaceExtremes`/`filterUsableSplits` data, same min/max footer labels),
but renders `<PaceCurve smooth />` instead of `<PaceCurve />`. Gated by
`hasPaceCurveData`, same as Pace Curve. Preview swatch identical to Pace
Curve's: `{ background: '#2a2a2a', color: '#ffffff' }`.

### 6. Splits Bar (Smooth) (`splitsBarSmooth`)
Visually distinct from both Splits Bar and Pace Curve (Smooth): a filled
smooth area chart (`<PaceCurve smooth filled />`) built from the same
`filterUsableSplits(activity.splits ?? [])` data as Pace Curve, with a row
of small per-lap index ticks (`1 2 3 4 ...`) beneath the chart — replacing
Splits Bar's discrete horizontal bar rows with one continuous curve while
keeping the per-lap-index framing that makes it a "splits" view, not a
"pace" view. Gated by `hasPaceCurveData` (see Data gating section above —
not `hasSplits`, despite being a Splits Bar sibling). Preview swatch:
`{ background: '#1a1a1a', color: '#FF6B35' }` (same as Splits Bar).

## Files touched

- Modify: `src/lib/types.ts` — extend `TemplateId` union with 6 new
  literals.
- Modify: `src/lib/templates.ts` — 6 new `TEMPLATES` entries, 6 new
  `TEMPLATE_ORDER` entries (appended at the end, preserving existing 8).
- Modify: `src/components/PaceCurve.tsx` — add `smooth`/`filled` props.
- Create: `src/components/templates/StreetSignTemplate.tsx`
- Create: `src/components/templates/StreetNameSignTemplate.tsx`
- Create: `src/components/templates/SubwayLineTemplate.tsx`
- Create: `src/components/templates/DepartureBoardTemplate.tsx`
- Create: `src/components/templates/PaceCurveSmoothTemplate.tsx`
- Create: `src/components/templates/SplitsBarSmoothTemplate.tsx`
- Modify: `src/app/editor/page.tsx` — add both `paceCurveSmooth` and
  `splitsBarSmooth` to the `hasPaceCurveData`-gated set in
  `stickerRenderableIds`.
- Modify: `src/components/editor/PresetControls.tsx` — extend
  `needsPaceCurve` to also cover `paceCurveSmooth` AND `splitsBarSmooth`
  (both gated by `hasPaceCurveData`, per the correction above).
  `needsSplitsBar` is unchanged — it still covers only the original
  bar-list `splitsBar`, gated by `hasSplits`. This keeps the palette
  swatch/tooltip disabled state consistent with `stickerRenderableIds`.

## Testing

Each new template is a pure function of `WorkoutActivity`/`format` — no
new state, no new interaction logic. Manual verification (per project
convention — this app has no template-level test suite today): place each
new sticker via the Presets tab against a real Strava activity (with and
without splits, per the existing 3-source test matrix), verify it renders,
resizes, and deletes like the existing 8, and verify gating disables
`paceCurveSmooth`/`splitsBarSmooth` correctly on a GPX-only import (no
splits) same as their non-smooth counterparts.
