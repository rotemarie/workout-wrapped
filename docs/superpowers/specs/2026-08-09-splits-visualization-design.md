# Splits visualization

## Context

This was flagged as a deferred sub-project during the original canvas-editor
brainstorm ("Splits/laps support — new data plumbing... plus a new element
type"). No source currently parses lap/split data into `WorkoutActivity`:
the Strava live-fetch route doesn't read the `splits_metric` field Strava
already returns, `parse-fit.ts` discards `session.laps` after flattening it
into flat records, and GPX has no native lap concept at all.

Reference material (`creatives/`, screenshots of the Relay running app)
shows two relevant visual patterns: a horizontal bar-per-split list with the
fastest split called out (`IMG_3061.PNG`), and a jagged pace-over-splits
outline with min/max pace labeled at the bottom corners
(`IMG_3068.PNG`). Both inform the two new preset designs below.

Decisions made during brainstorming:
- **Split source**: each source's native laps/splits, as recorded — not
  computed even-km segments. Strava's `splits_metric` (already present on
  the activity-detail response, unused today), FIT's `session.laps`. GPX
  stays unavailable, the same way Route is unavailable for activities with
  no GPS.
- **Custom tab**: one `'splits'` element, bar style only (no bar/curve
  toggle there) — kept for consistency with every other element being
  available in both Custom and Presets, since the core computation is
  shared with the Presets work regardless.
- **Presets**: two new templates, not one — a bar-style ("Splits Bar") and
  a curve-style ("Pace Curve"), both gated on split-data availability the
  same way Hand-drawn Route is gated on GPS availability.

## Goals

- `WorkoutActivity` gains an optional `splits: Split[]`, populated from
  each source's native lap/split data where available.
- A `hasSplits` flag (`!!activity?.splits?.length`) gates Splits the same
  way `hasRoute` already gates Route, reusing the existing
  `renderableTypes` machinery in the Custom tab and the existing
  disabled-gallery-button pattern in Presets.
- Custom tab: a `'splits'` element (horizontal bar list, fastest split
  highlighted) that can be toggled on, moved, resized, and styled (font +
  color) like every other element.
- Presets: two new fixed templates, **Splits Bar** and **Pace Curve**,
  each degrading gracefully (disabled in the gallery) when
  `!hasSplits`.
- The bar-width/fastest-split computation is written once and shared
  between the Custom element and the Splits Bar preset.

## Non-goals

- Computing our own even-distance splits when a source has no native laps
  (e.g. GPX). If it's not natively there, Splits is simply unavailable for
  that activity, matching Route's existing behavior.
- A bar/curve style toggle inside the Custom element — Custom gets bar
  only; curve is a Presets-only look for this round.
- Per-split labels beyond a numeric index (no "warm-up"/"rest"/"cooldown"
  semantic labeling, even though some devices' laps could theoretically
  support it — out of scope, adds parsing complexity for a nice-to-have).
- Any change to the Strava OAuth/streams flow beyond reading a field
  that's already present on the response being fetched.
- Any change to Custom persistence, layering, or styling mechanics beyond
  what's needed to add one more element type — that machinery is
  unchanged and already generic (`ELEMENT_ORDER`, `renderableTypes`,
  `createDefaultElement`).

## Data model

```ts
export interface Split {
  index: number            // 1-based split/lap number, as recorded by the source
  distanceMeters: number
  movingTimeSeconds: number
  avgSpeed: number          // m/s — reuses the existing formatPace/getPaceUnit helpers
}
```

`WorkoutActivity.splits?: Split[]`.

**Strava** (`src/app/api/strava/activity/[id]/route.ts`): the detailed
activity response already fetched via `stravaFetch('/activities/${id}', ...)`
includes `splits_metric` — map it directly, no extra request:
```ts
splits: (activity.splits_metric ?? []).map((s) => ({
  index: s.split,
  distanceMeters: s.distance,
  movingTimeSeconds: s.moving_time,
  avgSpeed: s.average_speed,
}))
```

**FIT** (`src/lib/parse-fit.ts`): `session.laps` is already extracted into
a local `laps` variable and then discarded (only `records` survives).
Map it alongside:
```ts
splits: laps.length > 0
  ? laps.map((l, i) => ({
      index: i + 1,
      distanceMeters: l.total_distance ?? 0,
      movingTimeSeconds: l.total_timer_time ?? l.total_elapsed_time ?? 0,
      avgSpeed: l.avg_speed ?? 0,
    }))
  : undefined
```

**GPX** (`src/lib/parse-gpx.ts`): no change. GPX-sourced activities never
get a `splits` field, same as they may lack `latlng`-derived Route data
today for other reasons.

## Bar computation (shared)

`src/lib/splits-utils.ts`:
```ts
export interface SplitBar {
  index: number
  paceLabel: string   // e.g. "5:32/km" via formatPace + getPaceUnit
  widthPct: number    // 35-100, proportional to speed
  isFastest: boolean
}

export function computeSplitBars(
  splits: Split[],
  sportType: SportType,
  maxCount: number
): SplitBar[]
```
Takes the first `maxCount` splits (chronological order — no evenly-sampled
subset, keep it predictable), normalizes `avgSpeed` across that set to a
35–100% bar-width range (floor of 35% keeps even the slowest split's bar
visibly present, matching the reference image where no bar disappears to a
sliver), and flags whichever split has the highest `avgSpeed` in the
(possibly-truncated) set as fastest.

- **Custom `'splits'` element**: `maxCount` is derived from the element's
  own resized height (`Math.max(1, Math.floor(heightPx / 14))` — 14px is
  the minimum readable row height) — no separate arbitrary cap, since the
  user can resize the box to show more.
- **Splits Bar preset**: fixed `maxCount = 7` (matches the reference
  image's row count) regardless of format, truncating longer activities
  (e.g. a marathon's 42 splits) to the first 7.

## Pace Curve rendering

`src/components/PaceCurve.tsx` (new, sibling to the existing
`RouteMap.tsx`, same isolated-SVG-component pattern): takes
`{ splits: Split[]; width: number; height: number; color: string }`,
plots `avgSpeed` normalized to the box height (faster = smaller SVG
y-value = visually higher, matching the reference's "peaks are fast"
reading) at evenly-spaced x-positions (one per split, not
distance-weighted), and connects them with straight SVG line segments —
this is what produces the reference's jagged/spiky look, no smoothing
needed. No row-count cap is needed here (an SVG polyline handles 40+
points fine, unlike stacked text rows), so long activities render their
full split count.

## New Presets

1. **Splits Bar**
   - Transparent-over-photo (no card/box), matching `IMG_3061.PNG`.
   - `Oswald` font (condensed, currently unused by any of the other 6
     presets), the app's existing `#FF6B35` accent highlighting the
     fastest split's row (same accent `RouteMap`/`MinimalTemplate`
     already used).
   - Up to 7 rows via `computeSplitBars`, each showing split number, pace,
     and its proportional bar.

2. **Pace Curve**
   - Transparent-over-photo, `Caveat` font (handwritten — thematically
     paired with Hand-drawn Route, which already uses Caveat + a sketchy
     line treatment), matching `IMG_3068.PNG`.
   - Header: average pace across all splits ("Pace 6:21/km" style).
   - The jagged `PaceCurve` outline (white, with a subtle glow, echoing
     `RouteMap`'s existing glow filter).
   - Bottom-corner labels: slowest split's pace ("min.") bottom-left,
     fastest split's pace ("max.") bottom-right — matches the reference's
     convention of labeling by speed extremum while displaying pace units.

Both templates follow the existing disabled-when-unavailable gallery
pattern (`PresetControls.tsx`'s existing `id === 'handDrawnRoute' &&
!hasRoute` check extends to also cover these two against `hasSplits`).

## Custom tab element

- `'splits'` joins `ElementType` and `ELEMENT_ORDER`/`ELEMENT_LABELS`
  (label: "Splits"), gated via the existing `renderableTypes` computation
  in `editor/page.tsx` (`if (type === 'splits') return hasSplits`) —
  the same generic disable/remove/skip-render behavior every other
  data-gated element already has, no new mechanism.
- Not a "stat chip" (`isStatElement` stays false for it, like `nameDate`
  and `route`) — no chip-color/opacity controls, just font + color, since
  it's a list of bars rather than a single boxed value.
- `createDefaultElement('splits', ...)` gets a default box roomy enough
  for several rows (e.g. `widthPct: 88, heightPct: 32`).
- Not part of the initial default Custom layout (`createDefaultLayout`) —
  same treatment as `calories`/`cadence` today, available but not
  auto-added, since it depends on data that not every activity has.

## Testing

No test runner in this repo (unchanged constraint). Verification is
`npx tsc --noEmit` / `npm run lint` / `npm run build` plus a manual
browser matrix: a Strava-connected activity with real `splits_metric`, a
Garmin FIT upload with multiple laps, and a GPX upload (confirming Splits
stays disabled/unavailable there, same as Route does today) — for each,
confirm the Custom Splits element toggles on/off correctly, resizes to
show more/fewer rows, and both new Presets render with the fastest split
correctly highlighted (Bar) and correct min/max corner labels (Curve).
Also confirm a long activity (many laps/splits) truncates cleanly in the
Splits Bar preset (7 rows, no overflow) and renders its full curve in Pace
Curve without clipping.

## Open questions

None outstanding — all scope decisions were made during brainstorming.
