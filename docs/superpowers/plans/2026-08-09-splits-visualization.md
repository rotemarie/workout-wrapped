# Splits Visualization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add native lap/split data (Strava `splits_metric`, FIT `session.laps`) to `WorkoutActivity`, a bar-style `'splits'` Custom-tab element, and two new Presets (Splits Bar, Pace Curve).

**Architecture:** Splits are read as-recorded from each source (no computed even-km segments; GPX stays unavailable, like Route). A shared `src/lib/splits-utils.ts` computes bar widths/fastest-split once, reused by the Custom element (`CanvasRenderer`) and the Splits Bar preset. A new `PaceCurve.tsx` (sibling to `RouteMap.tsx`) draws the jagged pace outline for the Pace Curve preset.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4 (existing stack, no new dependencies).

## Global Constraints

- No test runner is configured in this repo. Verification per task is: `npx tsc --noEmit` (must be clean), `npm run lint` (must show no *new* issues beyond this repo's 3 pre-existing baseline warnings — `router` unused var and `react-hooks/set-state-in-effect` in `editor/page.tsx`, `baseUrl` unused var in `lib/strava.ts`), `npm run build`, and the manual browser check described in each task's Verify step.
- Splits come only from each source's native lap/split data, as recorded — never computed even-distance segments. GPX-sourced activities never get a `splits` field.
- `Split { index, distanceMeters, movingTimeSeconds, avgSpeed }` is the single shared shape across all three sources.
- Bar width is 35–100%, proportional to `avgSpeed`, normalized within whatever set is being rendered (never a sliver, per the reference material).
- The Custom `'splits'` element is bar-style only — no bar/curve toggle in Custom. It is not a "stat chip" (`isStatElement` stays false for it) — font + color only, no chip background controls.
- The Splits Bar preset caps at 7 rows (first 7 splits, chronological). The Custom element's row count is instead derived from its own resized height (`Math.max(1, Math.floor(heightPx / 14))`), no fixed cap. Pace Curve has no cap at all (an SVG polyline handles any split count).
- Both new presets and the Custom element degrade the same way Route/Hand-drawn Route already do: disabled-to-add when data is absent, and (for Custom) removable/skip-rendered if already present but the current activity lacks data — reusing the existing `renderableTypes` mechanism, not a new one.

---

### Task 1: Data model + native split extraction

**Files:**
- Modify: `src/lib/types.ts`
- Modify: `src/lib/parse-fit.ts`
- Modify: `src/app/api/strava/activity/[id]/route.ts`
- Create: `src/lib/splits-utils.ts`

**Interfaces:**
- Produces: `Split { index: number; distanceMeters: number; movingTimeSeconds: number; avgSpeed: number }` in `src/lib/types.ts`; `WorkoutActivity.splits?: Split[]`.
- Produces: `computeSplitBars(splits: Split[], sportType: SportType, maxCount: number): SplitBar[]` and `getPaceExtremes(splits: Split[], sportType: SportType): {slowestLabel, fastestLabel, avgLabel} | null` from `src/lib/splits-utils.ts`, where `SplitBar { index: number; paceLabel: string; widthPct: number; isFastest: boolean }`.
- Consumes: `formatPace`, `getPaceUnit` from `src/lib/format-stats.ts` (pre-existing).

- [ ] **Step 1: Add `Split` and the `splits` field in `src/lib/types.ts`**

Insert right after the `SportType` export (before `WorkoutActivity`):

```ts
export interface Split {
  index: number
  distanceMeters: number
  movingTimeSeconds: number
  avgSpeed: number
}
```

Add one field to `WorkoutActivity`, after `altitude?: number[]`:

```ts
  altitude?: number[]
  splits?: Split[]
```

- [ ] **Step 2: Extract laps in `src/lib/parse-fit.ts`**

Change the import line:

```ts
import type { WorkoutActivity, SportType, Split } from '@/lib/types'
```

Add, right after the existing `const records: FitData[] = laps.flatMap((l: FitData) => l.records ?? [])` line:

```ts
    const splits: Split[] = laps.map((l: FitData, i: number) => ({
      index: i + 1,
      distanceMeters: (l.total_distance as number) ?? 0,
      movingTimeSeconds: (l.total_timer_time as number) ?? (l.total_elapsed_time as number) ?? 0,
      avgSpeed: (l.avg_speed as number) ?? 0,
    }))
```

Add one field to the returned `workout` object, after `altitude: altitude.length > 0 ? altitude : undefined,`:

```ts
        altitude: altitude.length > 0 ? altitude : undefined,
        splits: splits.length > 0 ? splits : undefined,
```

- [ ] **Step 3: Extract `splits_metric` in `src/app/api/strava/activity/[id]/route.ts`**

Add one field to the `workout` object, after `altitude: streams?.altitude?.data ?? undefined,`:

```ts
      altitude: streams?.altitude?.data ?? undefined,
      splits: (activity.splits_metric ?? []).map((s: { split: number; distance: number; moving_time: number; average_speed: number }) => ({
        index: s.split,
        distanceMeters: s.distance,
        movingTimeSeconds: s.moving_time,
        avgSpeed: s.average_speed,
      })),
```

- [ ] **Step 4: Create `src/lib/splits-utils.ts`**

```ts
import type { Split, SportType } from './types'
import { formatPace, getPaceUnit } from './format-stats'

export interface SplitBar {
  index: number
  paceLabel: string
  widthPct: number
  isFastest: boolean
}

const MIN_BAR_WIDTH_PCT = 35

export function computeSplitBars(splits: Split[], sportType: SportType, maxCount: number): SplitBar[] {
  const capped = splits.slice(0, Math.max(0, maxCount))
  if (capped.length === 0) return []

  const speeds = capped.map((s) => s.avgSpeed)
  const minSpeed = Math.min(...speeds)
  const maxSpeed = Math.max(...speeds)
  const fastestIndex = speeds.indexOf(maxSpeed)
  const range = maxSpeed - minSpeed

  return capped.map((s, i) => {
    const norm = range > 0 ? (s.avgSpeed - minSpeed) / range : 1
    return {
      index: s.index,
      paceLabel: `${formatPace(s.avgSpeed, sportType)}${getPaceUnit(sportType)}`,
      widthPct: MIN_BAR_WIDTH_PCT + norm * (100 - MIN_BAR_WIDTH_PCT),
      isFastest: i === fastestIndex,
    }
  })
}

export function getPaceExtremes(
  splits: Split[],
  sportType: SportType
): { slowestLabel: string; fastestLabel: string; avgLabel: string } | null {
  if (splits.length === 0) return null
  const speeds = splits.map((s) => s.avgSpeed)
  const minSpeed = Math.min(...speeds)
  const maxSpeed = Math.max(...speeds)
  const avgSpeed = speeds.reduce((a, b) => a + b, 0) / speeds.length
  const unit = getPaceUnit(sportType)
  return {
    slowestLabel: `${formatPace(minSpeed, sportType)}${unit}`,
    fastestLabel: `${formatPace(maxSpeed, sportType)}${unit}`,
    avgLabel: `${formatPace(avgSpeed, sportType)}${unit}`,
  }
}
```

- [ ] **Step 5: Verify**

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Expected: all clean (lint shows only the 3 pre-existing baseline issues). This task adds no UI, so there's nothing to click through yet — Task 2/3 wire it up. If you want to sanity-check the data itself now, temporarily add a `console.log(workout.splits)` in `parse-fit.ts` or the Strava route, upload/connect a real multi-lap activity, check the browser/server console output looks right, then remove the log before committing.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "Add native split/lap extraction from Strava and FIT sources"
```

---

### Task 2: Custom tab — `'splits'` element

**Files:**
- Modify: `src/lib/types.ts`
- Modify: `src/lib/canvas-elements.ts`
- Modify: `src/components/CanvasRenderer.tsx`
- Modify: `src/app/editor/page.tsx`
- Modify: `src/components/editor/CustomControls.tsx`

**Interfaces:**
- Consumes: `Split`, `computeSplitBars` (Task 1).
- Produces: adds `'splits'` to `ElementType`; adds a `splits` entry to `ELEMENT_ORDER`/`ELEMENT_LABELS`; `createDefaultElement('splits', ...)` returns a roomy non-chip box.

- [ ] **Step 1: Add `'splits'` to `ElementType` in `src/lib/types.ts`**

```ts
export type ElementType =
  | 'distance' | 'time' | 'pace' | 'elevation' | 'heartRate'
  | 'calories' | 'cadence' | 'route' | 'nameDate' | 'splits'
```

- [ ] **Step 2: Register it in `src/lib/canvas-elements.ts`**

Add to `ELEMENT_ORDER` (append at the end):

```ts
export const ELEMENT_ORDER: ElementType[] = [
  'nameDate', 'distance', 'time', 'pace', 'elevation', 'heartRate', 'calories', 'cadence', 'route', 'splits',
]
```

Add to `ELEMENT_LABELS`:

```ts
  route: 'Route Map',
  splits: 'Splits',
```

Add a `'splits'` branch in `createDefaultElement`, alongside the existing `nameDate`/`route` checks (before the generic stat-chip fallback):

```ts
  if (type === 'route') {
    return { ...base, xPct: 6, yPct: 14 + stagger, widthPct: 88, heightPct: 26 }
  }
  if (type === 'splits') {
    return { ...base, xPct: 6, yPct: 60 + stagger, widthPct: 88, heightPct: 32 }
  }
```

(`'splits'` is deliberately not added to `STAT_ELEMENT_TYPES` or `createDefaultLayout` — it stays out of the chip-styling set and out of the initial default layout, same treatment as `calories`/`cadence` today: available to toggle on, not auto-added.)

- [ ] **Step 3: Render it in `src/components/CanvasRenderer.tsx`**

Add the import:

```ts
import { computeSplitBars } from '@/lib/splits-utils'
```

Add a new branch, after the existing `nameDate` block and before the generic stat-chip `const stat = getStatValue(...)` block:

```tsx
        if (el.type === 'splits') {
          const splits = activity.splits ?? []
          if (splits.length === 0) return null
          const maxCount = Math.max(1, Math.floor(heightPx / 14))
          const bars = computeSplitBars(splits, activity.sportType, maxCount)
          const rowHeight = heightPx / bars.length
          const fontSize = Math.max(9, Math.min(rowHeight * 0.45, 15))
          return (
            <div key={el.id} style={{ ...wrapperStyle, display: 'flex', flexDirection: 'column' }}>
              {bars.map((bar) => (
                <div key={bar.index} style={{ display: 'flex', alignItems: 'center', gap: '4%', height: rowHeight, flexShrink: 0 }}>
                  <span style={{ fontSize, fontWeight: 700, flexShrink: 0, width: '10%' }}>{bar.index}</span>
                  <span style={{ fontSize, fontWeight: 600, flexShrink: 0, width: '26%' }}>{bar.paceLabel}</span>
                  <div style={{ flex: 1, height: Math.max(4, rowHeight * 0.35), borderRadius: 4, background: 'rgba(255,255,255,0.15)', overflow: 'hidden' }}>
                    <div style={{ width: `${bar.widthPct}%`, height: '100%', borderRadius: 4, background: bar.isFastest ? '#FF6B35' : el.color }} />
                  </div>
                </div>
              ))}
            </div>
          )
        }
```

- [ ] **Step 4: Gate it in `src/app/editor/page.tsx`**

Add, right next to the existing `const hasRoute = ...` line:

```ts
  const hasRoute = !!activity?.latlng?.length
  const hasSplits = !!activity?.splits?.length
```

Update the `renderableTypes` computation to also gate `'splits'`:

```ts
  const renderableTypes: Set<ElementType> = new Set(
    ELEMENT_ORDER.filter((type) => {
      if (type === 'route') return hasRoute
      if (type === 'splits') return hasSplits
      if (type === 'nameDate') return true
      return getStatValue(type, activity) !== null
    })
  )
```

- [ ] **Step 5: Add a splits-specific tooltip in `src/components/editor/CustomControls.tsx`**

Replace the `title` computation:

```tsx
            const title = disabled
              ? type === 'route'
                ? 'This activity has no GPS route data'
                : 'This activity has no data for this stat'
              : undefined
```

with:

```tsx
            const title = disabled
              ? type === 'route'
                ? 'This activity has no GPS route data'
                : type === 'splits'
                  ? 'This activity has no lap/split data'
                  : 'This activity has no data for this stat'
              : undefined
```

- [ ] **Step 6: Verify**

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Then `npm run dev`: on an activity with real splits (a FIT upload with multiple laps, or a live-connected Strava activity), open the Custom tab, toggle "Splits" on — confirm a horizontal bar per lap appears (number, pace, proportional bar, fastest one in orange), drag/resize it and confirm row count adjusts as the box gets taller/shorter. On an activity without splits (a GPX upload), confirm the "Splits" toggle is disabled with the correct tooltip. If you load a saved template that included Splits onto a no-splits activity, confirm the toggle stays removable (not stuck).

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "Add Splits element to the Custom canvas tab"
```

---

### Task 3: Presets — Splits Bar and Pace Curve

**Files:**
- Modify: `src/lib/types.ts`
- Create: `src/components/PaceCurve.tsx`
- Create: `src/components/templates/SplitsBarTemplate.tsx`
- Create: `src/components/templates/PaceCurveTemplate.tsx`
- Modify: `src/lib/templates.ts`
- Modify: `src/components/editor/PresetControls.tsx`
- Modify: `src/app/editor/page.tsx`

**Interfaces:**
- Consumes: `TemplateProps`, `Split`, `CARD_SIZES` (existing/Task 1); `computeSplitBars`, `getPaceExtremes` (Task 1); `hasSplits` (Task 2's `editor/page.tsx` addition).
- Produces: adds `'splitsBar'` and `'paceCurve'` to `TemplateId`/`TEMPLATES`/`TEMPLATE_ORDER`; `PaceCurve` component (props `{splits, width, height, color?}`); `PresetControls` gains a required `hasSplits: boolean` prop.

- [ ] **Step 1: Add the two new template IDs in `src/lib/types.ts`**

```ts
export type TemplateId = 'boldHeadline' | 'receipt' | 'retroLcd' | 'editorialBanner' | 'iosWidget' | 'handDrawnRoute' | 'splitsBar' | 'paceCurve'
```

- [ ] **Step 2: Create `src/components/PaceCurve.tsx`**

```tsx
'use client'

import { useMemo } from 'react'
import type { Split } from '@/lib/types'

interface Props {
  splits: Split[]
  width: number
  height: number
  color?: string
}

export default function PaceCurve({ splits, width, height, color = '#ffffff' }: Props) {
  const path = useMemo(() => {
    if (splits.length === 0) return ''
    const speeds = splits.map((s) => s.avgSpeed)
    const minSpeed = Math.min(...speeds)
    const maxSpeed = Math.max(...speeds)
    const range = maxSpeed - minSpeed
    const stepX = splits.length > 1 ? width / (splits.length - 1) : 0
    const padding = height * 0.1
    const points = splits.map((s, i) => {
      const norm = range > 0 ? (s.avgSpeed - minSpeed) / range : 0.5
      const x = splits.length > 1 ? i * stepX : width / 2
      const y = padding + (1 - norm) * (height - padding * 2)
      return `${x},${y}`
    })
    return `M ${points.join(' L ')}`
  }, [splits, width, height])

  if (!path) return null

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '100%' }} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="pace-curve-glow">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>
      <path d={path} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" filter="url(#pace-curve-glow)" />
    </svg>
  )
}
```

- [ ] **Step 3: Create `src/components/templates/SplitsBarTemplate.tsx`**

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { computeSplitBars } from '@/lib/splits-utils'

const MAX_ROWS = 7

export default function SplitsBarTemplate({ activity, format }: TemplateProps) {
  const splits = activity.splits ?? []
  const bars = computeSplitBars(splits, activity.sportType, MAX_ROWS)

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '0 28px',
        boxSizing: 'border-box',
        fontFamily: 'var(--font-oswald)',
        color: '#ffffff',
      }}
    >
      <div
        style={{
          fontSize: format === 'story' ? 14 : 12,
          fontWeight: 700,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          opacity: 0.75,
          marginBottom: 14,
          textShadow: '0 2px 10px rgba(0,0,0,0.5)',
        }}
      >
        Splits
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {bars.map((bar) => (
          <div key={bar.index} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 15, fontWeight: 700, width: 20, flexShrink: 0, textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
              {bar.index}
            </span>
            <span style={{ fontSize: 15, fontWeight: 600, width: 66, flexShrink: 0, textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
              {bar.paceLabel}
            </span>
            <div style={{ flex: 1, height: 10, borderRadius: 6, background: 'rgba(255,255,255,0.15)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${bar.widthPct}%`,
                  height: '100%',
                  borderRadius: 6,
                  background: bar.isFastest ? '#FF6B35' : '#ffffff',
                }}
              />
            </div>
            {bar.isFastest && (
              <span style={{ fontSize: 10, fontWeight: 700, color: '#FF6B35', letterSpacing: '0.06em', flexShrink: 0 }}>
                FASTEST
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Create `src/components/templates/PaceCurveTemplate.tsx`**

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import PaceCurve from '../PaceCurve'
import { getPaceExtremes } from '@/lib/splits-utils'

export default function PaceCurveTemplate({ activity, format }: TemplateProps) {
  const { width } = CARD_SIZES[format]
  const splits = activity.splits ?? []
  const extremes = getPaceExtremes(splits, activity.sportType)
  const curveH = format === 'story' ? 260 : 180

  if (!extremes) return null

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 24px',
        boxSizing: 'border-box',
        fontFamily: 'var(--font-caveat)',
        color: '#ffffff',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: format === 'story' ? 32 : 26, fontWeight: 700, textShadow: '0 3px 12px rgba(0,0,0,0.6)', marginBottom: 12 }}>
        Pace {extremes.avgLabel}
      </div>
      <div style={{ width: '100%', height: curveH, position: 'relative' }}>
        <PaceCurve splits={splits} width={width - 48} height={curveH} color="#ffffff" />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginTop: 12, fontSize: 18 }}>
        <span style={{ textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>min. {extremes.slowestLabel}</span>
        <span style={{ textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>max. {extremes.fastestLabel}</span>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Register both in `src/lib/templates.ts`**

Add the imports:

```ts
import SplitsBarTemplate from '@/components/templates/SplitsBarTemplate'
import PaceCurveTemplate from '@/components/templates/PaceCurveTemplate'
```

Add two entries to `TEMPLATES`:

```ts
  splitsBar: { id: 'splitsBar', label: 'Splits Bar', previewSwatch: { background: '#1a1a1a', color: '#FF6B35' }, component: SplitsBarTemplate },
  paceCurve: { id: 'paceCurve', label: 'Pace Curve', previewSwatch: { background: '#2a2a2a', color: '#ffffff' }, component: PaceCurveTemplate },
```

Append to `TEMPLATE_ORDER`:

```ts
export const TEMPLATE_ORDER: TemplateId[] = ['boldHeadline', 'receipt', 'retroLcd', 'editorialBanner', 'iosWidget', 'handDrawnRoute', 'splitsBar', 'paceCurve']
```

- [ ] **Step 6: Gate both in `src/components/editor/PresetControls.tsx`**

Full file replacement:

```tsx
'use client'

import type { TemplateId } from '@/lib/types'
import { TEMPLATES, TEMPLATE_ORDER } from '@/lib/templates'
import { Label } from './ui'

interface Props {
  templateId: TemplateId
  onChange: (templateId: TemplateId) => void
  hasRoute: boolean
  hasSplits: boolean
}

export default function PresetControls({ templateId, onChange, hasRoute, hasSplits }: Props) {
  return (
    <section>
      <Label>Template</Label>
      <div className="grid grid-cols-2 gap-2 mt-2">
        {TEMPLATE_ORDER.map((id) => {
          const tpl = TEMPLATES[id]
          const needsRoute = id === 'handDrawnRoute' && !hasRoute
          const needsSplits = (id === 'splitsBar' || id === 'paceCurve') && !hasSplits
          const disabled = needsRoute || needsSplits
          const title = needsRoute
            ? 'This activity has no GPS route data'
            : needsSplits
              ? 'This activity has no lap/split data'
              : undefined
          return (
            <button
              key={id}
              onClick={() => !disabled && onChange(id)}
              disabled={disabled}
              title={title}
              className={`relative h-14 rounded-xl overflow-hidden border-2 flex items-center justify-center transition-all ${
                templateId === id ? 'border-orange-500 scale-[1.02]' : 'border-transparent'
              } ${disabled ? 'opacity-30 cursor-not-allowed' : ''}`}
              style={{ background: tpl.previewSwatch.background }}
            >
              <span className="text-[11px] font-bold" style={{ color: tpl.previewSwatch.color }}>
                {tpl.label}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
```

- [ ] **Step 7: Pass `hasSplits` through in `src/app/editor/page.tsx`**

Update the `<PresetControls>` call:

```tsx
            <PresetControls
              templateId={effectiveTemplateId}
              onChange={(templateId) => setConfig({ ...config, preset: { templateId } })}
              hasRoute={hasRoute}
              hasSplits={hasSplits}
            />
```

- [ ] **Step 8: Verify**

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Then in the browser: on an activity with splits, select "Splits Bar" in Presets — confirm up to 7 rows render with the fastest split highlighted in orange and labeled "FASTEST". Select "Pace Curve" — confirm the jagged white outline renders (peaks for faster splits), with "Pace X:XX/km" header and correct min/max pace at the bottom corners. On an activity without splits (GPX upload), confirm both buttons are disabled with the correct tooltip, matching Hand-drawn Route's existing behavior. Test a long activity (many laps) and confirm Splits Bar truncates cleanly to 7 rows with no overflow, while Pace Curve renders its full point count without clipping.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "Add Splits Bar and Pace Curve presets"
```

---

### Task 4: Final verification pass

**Files:** none (verification only, plus any fixes it surfaces).

**Interfaces:** none.

- [ ] **Step 1: Full static check**

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Expected: all clean, lint showing only the 3 pre-existing baseline issues.

- [ ] **Step 2: Manual test matrix**

Using `npm run dev`, exercise the full matrix at least once each:

- **Strava live activity** with real `splits_metric`: confirm Custom's Splits element, Splits Bar, and Pace Curve all render correctly from the API-provided splits.
- **Garmin/Strava FIT upload** with multiple laps: same three surfaces, confirm `session.laps`-derived splits render correctly.
- **GPX upload** (manual import): confirm Splits is unavailable everywhere — disabled Custom toggle with tooltip, both new Presets disabled in the gallery with tooltip — exactly like Route's existing routeless behavior.
- **Long activity** (many laps, e.g. a marathon or a long ride with auto-lap): Splits Bar truncates to 7 rows without overflow; Pace Curve renders its full point count without clipping; Custom's Splits element shows more/fewer rows as it's resized taller/shorter.
- **Custom styling**: change the Splits element's font and color, confirm both apply (color should tint the number/pace text and the non-fastest bar fills).
- **Export**: download a transparent PNG and a composited JPG with Splits Bar or Pace Curve active (Presets) and with the Custom Splits element on-canvas — confirm neither shows editor chrome and both look correct.
- **Regression check**: confirm the 6 pre-existing presets, the other 9 Custom elements, and format switching all still work exactly as before — this task only adds, it shouldn't change any existing behavior.

- [ ] **Step 3: Commit any fixes found during verification**

If Step 2 surfaces a bug, fix it, re-run Step 1, and commit:

```bash
git add -A
git commit -m "Fix issues found in final verification pass"
```

If nothing needed fixing, skip this step (no empty commit).
