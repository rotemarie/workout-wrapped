# Sticker Library Realism Pass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add 19 new sticker designs (bringing the total from 14 to 33), modeled on real reference screenshots, closing the "looks generated" gap via photo-first compositing and authentic material mimicry.

**Architecture:** Each design is a new `TemplateId` literal + a `TEMPLATES`/`TEMPLATE_ORDER` entry + a standalone component under `src/components/templates/`, following the exact `{ activity, format }` pattern of the existing 14. No changes to the sticker drag/resize/select/delete system.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, existing `src/lib/format-stats.ts`/`sport-utils.ts`/`splits-utils.ts` helpers, existing font CSS vars.

## Global Constraints

- **Never run `npm run dev`, `npm run build`, `rm -rf .next`, or reinstall node_modules.** Verification is `npx tsc --noEmit -p .` and `npx eslint <changed files>` only — both must pass with zero errors/warnings.
- No new npm dependencies. The barcode effect is CSS stripes (`src/lib/barcode-utils.ts`), not a real barcode library.
- No test framework exists in this repo — do not add one.
- Preserve the `id === templateId` invariant: exactly one `TEMPLATES` entry and one `TEMPLATE_ORDER` entry per new `TemplateId`, appended after the existing 14 — never reorder or remove existing entries.
- Reuse existing helpers (`formatDistance`, `formatTime`, `formatPace`, `getPaceUnit`, `formatElevation`, `getSportLabel`, `getSportIcon`, `computeSplitBars`, `filterUsableSplits`, `getPaceExtremes`) — do not reimplement them.
- Reuse existing font CSS vars (`--font-anton`, `--font-space-mono`, `--font-playfair`) — no new font imports.
- If `npx tsc` flags the `backgroundClip`/`WebkitBackgroundClip` CSS-in-JS properties used by the Halftone Headline template (Task 14), cast that specific style object as `React.CSSProperties` rather than restructuring the component.
- 3 of the 19 stickers are gated (must be disabled when the activity lacks the required data), reusing the exact gating pattern already established for the first 6-sticker batch:
  - `photoBarChart` (Task 18) → gated by `hasSplits` (same as existing `splitsBar`)
  - `squigglePaceLine` (Task 20) → gated by `hasPaceCurveData` (same as existing `paceCurve`/`paceCurveSmooth`/`splitsBarSmooth`)
  - `airdropShareSheet` (Task 19) → gated by `hasRoute` (same as existing `handDrawnRoute`)
  - The other 16 are never gated/disabled.
- Tasks 18-20 all touch `src/app/editor/page.tsx` and `src/components/editor/PresetControls.tsx`. Run them strictly sequentially (never dispatch implementers in parallel — this applies to the whole plan regardless, per the subagent-driven-development skill, but is called out here because these 3 specifically build on each other's edits to the same lines).

---

### Task 1: Shared utilities

**Files:**
- Create: `src/lib/barcode-utils.ts`
- Create: `src/lib/pace-tier.ts`
- Modify: `src/lib/format-stats.ts`
- Modify: `src/lib/sport-utils.ts`

**Interfaces:**
- Produces: `generateBarcodeStripes(seed: string, count: number): number[]` (barcode-utils.ts), `getPaceTier(activity: WorkoutActivity): string` (pace-tier.ts, returns `'A'|'B'|'C'`), `formatTimeParts(seconds: number): { h: string; m: string; s: string }` and `formatRelativeTime(dateIso: string): string` (both added to format-stats.ts), `getSportCode(type: SportType): string` (added to sport-utils.ts).
- Every later task in this plan consumes one or more of these — this task must land and pass review before any other task starts.

- [ ] **Step 1: Create the barcode utility**

Create `src/lib/barcode-utils.ts`:

```ts
// Deterministic pseudo-random barcode stripe widths — no real barcode encoding,
// purely decorative (per project decision: no new npm dependency for a real
// barcode library). Seeded by `seed` (typically activity.id) so it's stable
// per-activity but varies activity-to-activity, avoiding an obviously
// repeating pattern.
export function generateBarcodeStripes(seed: string, count: number): number[] {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  const widths: number[] = []
  for (let i = 0; i < count; i++) {
    h = (h * 1103515245 + 12345) >>> 0
    widths.push(1 + (h % 4))
  }
  return widths
}
```

- [ ] **Step 2: Create the pace-tier utility**

Create `src/lib/pace-tier.ts`:

```ts
import type { WorkoutActivity } from './types'
import { isCycling } from './sport-utils'

// A fun, deterministic, real-data-driven grade used by the Boarding Pass
// ticket's CLASS field and the Poll Card's mood-selection heuristic.
export function getPaceTier(activity: WorkoutActivity): string {
  const { avgSpeed, sportType } = activity
  if (avgSpeed <= 0) return 'B'

  if (isCycling(sportType)) {
    const kmh = avgSpeed * 3.6
    if (kmh >= 25) return 'A'
    if (kmh >= 18) return 'B'
    return 'C'
  }

  if (sportType === 'Run' || sportType === 'TrailRun') {
    // avgSpeed in m/s; A: pace <= 5:00/km, B: pace <= 6:30/km
    if (avgSpeed >= 1000 / 300) return 'A'
    if (avgSpeed >= 1000 / 390) return 'B'
    return 'C'
  }

  return 'B'
}
```

- [ ] **Step 3: Add formatTimeParts and formatRelativeTime**

In `src/lib/format-stats.ts`, add these two functions (append after the existing `formatElevation` function, don't modify anything above it):

```ts
export function formatTimeParts(seconds: number): { h: string; m: string; s: string } {
  const total = Math.max(0, Math.round(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return { h: String(h).padStart(2, '0'), m: String(m).padStart(2, '0'), s: String(s).padStart(2, '0') }
}

export function formatRelativeTime(dateIso: string): string {
  const then = new Date(dateIso).getTime()
  const now = Date.now()
  const diffMs = Math.max(0, now - then)
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return 'just now'
  if (diffMin < 60) return `${diffMin} min ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr} hr ago`
  return new Date(dateIso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
```

- [ ] **Step 4: Add getSportCode**

In `src/lib/sport-utils.ts`, add this function (append after the existing `isSwimming` function):

```ts
export function getSportCode(type: SportType): string {
  const map: Partial<Record<SportType, string>> = {
    Run: 'RUN', TrailRun: 'TRL', Walk: 'WLK', Hike: 'HIK',
    Ride: 'RID', GravelRide: 'GRV', MountainBikeRide: 'MTB', VirtualRide: 'VRD', EBikeRide: 'EBK',
    Swim: 'SWM', OpenWaterSwim: 'OWS',
    Workout: 'WRK', WeightTraining: 'WGT', Yoga: 'YOG', Crossfit: 'CRF',
    Rowing: 'ROW', Kayaking: 'KAY', Skiing: 'SKI', Snowboard: 'SNB',
  }
  return map[type] ?? 'ACT'
}
```

- [ ] **Step 5: Verify**

Run: `npx tsc --noEmit -p .` — expect no errors.
Run: `npx eslint src/lib/barcode-utils.ts src/lib/pace-tier.ts src/lib/format-stats.ts src/lib/sport-utils.ts` — expect no errors/warnings.

- [ ] **Step 6: Commit**

```bash
git add src/lib/barcode-utils.ts src/lib/pace-tier.ts src/lib/format-stats.ts src/lib/sport-utils.ts
git commit -m "feat: add shared utilities for realism-pass stickers (barcode stripes, pace tier, time formatting, sport codes)"
```

---

### Task 2: Kudos Heart Pill

**Files:**
- Modify: `src/lib/types.ts` — add `'kudosHeartPill'` to `TemplateId`
- Modify: `src/lib/templates.ts` — register `KudosHeartPillTemplate`
- Create: `src/components/templates/KudosHeartPillTemplate.tsx`

**Depends on:** Task 1 (must be merged first, though this task doesn't consume any of Task 1's new utilities directly — it only needs to run after Task 1 for `TemplateId`/`TEMPLATE_ORDER` append-ordering).

- [ ] **Step 1: Extend TemplateId**

Append `| 'kudosHeartPill'` to the `TemplateId` union in `src/lib/types.ts`.

- [ ] **Step 2: Create the component**

Create `src/components/templates/KudosHeartPillTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance } from '@/lib/format-stats'

export default function KudosHeartPillTemplate({ activity }: TemplateProps) {
  const dist = formatDistance(activity.distance)

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          background: '#FF3B5C',
          borderRadius: 999,
          padding: '12px 22px',
          boxShadow: '0 8px 24px rgba(255,59,92,0.4)',
        }}
      >
        <span style={{ color: '#ffffff', fontSize: 20 }}>♥</span>
        <span style={{ color: '#ffffff', fontSize: 22, fontWeight: 800 }}>
          {dist.value}{dist.unit}
        </span>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

In `src/lib/templates.ts`, add the import and entry:

```ts
import KudosHeartPillTemplate from '@/components/templates/KudosHeartPillTemplate'
```

```ts
  kudosHeartPill: { id: 'kudosHeartPill', label: 'Kudos Heart', previewSwatch: { background: '#FF3B5C', color: '#ffffff' }, component: KudosHeartPillTemplate },
```

Append `'kudosHeartPill'` to the end of `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` — expect no errors.
Run: `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/KudosHeartPillTemplate.tsx` — expect no errors/warnings.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/KudosHeartPillTemplate.tsx
git commit -m "feat: add Kudos Heart Pill sticker"
```

---

### Task 3: Luggage Tag Ticket

**Files:**
- Modify: `src/lib/types.ts` — add `'luggageTagTicket'`
- Modify: `src/lib/templates.ts` — register `LuggageTagTicketTemplate`
- Create: `src/components/templates/LuggageTagTicketTemplate.tsx`

**Depends on:** Task 1 (`generateBarcodeStripes`, `getSportCode`).

- [ ] **Step 1: Extend TemplateId**

Append `| 'luggageTagTicket'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/LuggageTagTicketTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatPace, getPaceUnit } from '@/lib/format-stats'
import { getSportCode } from '@/lib/sport-utils'
import { generateBarcodeStripes } from '@/lib/barcode-utils'

export default function LuggageTagTicketTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const startTime = new Date(activity.startDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  const stripes = generateBarcodeStripes(activity.id, 40)

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '65%',
          background: '#ffffff',
          borderRadius: 4,
          overflow: 'hidden',
          display: 'flex',
          boxShadow: '0 12px 32px rgba(0,0,0,0.4)',
          fontFamily: 'var(--font-space-mono)',
        }}
      >
        <div style={{ width: 6, background: '#E63946', flexShrink: 0 }} />
        <div style={{ flex: 1, padding: '16px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#555' }}>
            <span>PACE {pace}{paceUnit}</span>
            <span>{startTime}</span>
          </div>
          {activity.avgHeartRate && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#555' }}>
              <span>HEART RATE {activity.avgHeartRate}</span>
              <span>DURATION {Math.round(activity.movingTime / 60)}m</span>
            </div>
          )}
          <div style={{ textAlign: 'center', padding: '10px 0' }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a' }}>{getSportCode(activity.sportType)}</div>
            <div style={{ fontSize: format === 'story' ? 30 : 24, fontWeight: 800, color: '#1a1a1a' }}>
              {dist.value}{dist.unit}
            </div>
          </div>
          <div style={{ display: 'flex', height: 20, gap: 0 }}>
            {stripes.map((w, i) => (
              <div key={i} style={{ width: w, height: '100%', background: i % 2 === 0 ? '#000000' : 'transparent' }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

In `src/lib/templates.ts`:

```ts
import LuggageTagTicketTemplate from '@/components/templates/LuggageTagTicketTemplate'
```

```ts
  luggageTagTicket: { id: 'luggageTagTicket', label: 'Luggage Tag', previewSwatch: { background: '#ffffff', color: '#1a1a1a' }, component: LuggageTagTicketTemplate },
```

Append `'luggageTagTicket'` to the end of `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` — expect no errors.
Run: `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/LuggageTagTicketTemplate.tsx` — expect no errors/warnings.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/LuggageTagTicketTemplate.tsx
git commit -m "feat: add Luggage Tag Ticket sticker"
```

---

### Task 4: Stat Stepper Widget

**Files:**
- Modify: `src/lib/types.ts` — add `'statStepperWidget'`
- Modify: `src/lib/templates.ts` — register `StatStepperWidgetTemplate`
- Create: `src/components/templates/StatStepperWidgetTemplate.tsx`

**Depends on:** Task 1 (ordering only, no direct utility use).

- [ ] **Step 1: Extend TemplateId**

Append `| 'statStepperWidget'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/StatStepperWidgetTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit } from '@/lib/format-stats'

export default function StatStepperWidgetTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const time = formatTime(activity.movingTime)

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '80%',
          background: '#f4f4f4',
          borderRadius: 16,
          padding: '16px 18px',
          boxShadow: '0 10px 28px rgba(0,0,0,0.35)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: format === 'story' ? 28 : 22, fontWeight: 800, color: '#1a1a1a' }}>
            {dist.value}{dist.unit}
          </span>
          <span style={{ fontSize: 14, opacity: 0.3, color: '#1a1a1a', lineHeight: 1 }}>▲<br />▼</span>
        </div>
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 14, color: '#333' }}>✓ {pace}{paceUnit}</div>
          <div style={{ fontSize: 14, color: '#333' }}>✓ {time}</div>
          {activity.avgHeartRate && <div style={{ fontSize: 14, color: '#333' }}>✓ {activity.avgHeartRate}bpm</div>}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import StatStepperWidgetTemplate from '@/components/templates/StatStepperWidgetTemplate'
```

```ts
  statStepperWidget: { id: 'statStepperWidget', label: 'Stat Stepper', previewSwatch: { background: '#f4f4f4', color: '#1a1a1a' }, component: StatStepperWidgetTemplate },
```

Append `'statStepperWidget'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` and `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/StatStepperWidgetTemplate.tsx` — both clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/StatStepperWidgetTemplate.tsx
git commit -m "feat: add Stat Stepper Widget sticker"
```

---

### Task 5: Nutrition Facts Label

**Files:**
- Modify: `src/lib/types.ts` — add `'nutritionFactsLabel'`
- Modify: `src/lib/templates.ts` — register `NutritionFactsLabelTemplate`
- Create: `src/components/templates/NutritionFactsLabelTemplate.tsx`

**Depends on:** Task 1 (ordering only).

- [ ] **Step 1: Extend TemplateId**

Append `| 'nutritionFactsLabel'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/NutritionFactsLabelTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit, formatElevation } from '@/lib/format-stats'

export default function NutritionFactsLabelTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const topSpeed = formatPace(activity.maxSpeed, activity.sportType)

  const rows: { label: string; value: string }[] = [
    { label: 'Pace', value: `${pace}${paceUnit}` },
    { label: 'Time', value: formatTime(activity.movingTime) },
    { label: 'Elevation', value: formatElevation(activity.totalElevationGain) },
  ]
  if (activity.avgHeartRate) rows.push({ label: 'Heart Rate', value: `${activity.avgHeartRate}` })
  if (activity.maxSpeed > 0) rows.push({ label: 'Top Speed', value: `${topSpeed}${paceUnit}` })

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '85%',
          background: '#ffffff',
          border: '3px solid #000000',
          borderRadius: 4,
          padding: '14px 16px',
          boxShadow: '0 12px 32px rgba(0,0,0,0.4)',
        }}
      >
        <div style={{ fontSize: format === 'story' ? 20 : 17, fontWeight: 800, color: '#000' }}>
          {activity.name.length > 24 ? `${activity.name.slice(0, 23)}…` : activity.name}
        </div>
        <div style={{ fontSize: 11, color: '#000', marginTop: 4 }}>Serving Size 1</div>
        <div style={{ fontSize: 11, color: '#000' }}>Servings Per Week 1</div>
        <div style={{ height: 8, background: '#000', margin: '8px 0' }} />
        <div style={{ fontSize: 15, fontWeight: 700, color: '#000' }}>
          Distance <span>{dist.value}{dist.unit}</span>
        </div>
        <div style={{ height: 2, background: '#000', margin: '6px 0' }} />
        <div style={{ display: 'flex', justifyContent: 'flex-end', fontSize: 10, fontWeight: 700, color: '#000' }}>% Daily Value*</div>
        {rows.map((row) => (
          <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#000', padding: '3px 0', borderBottom: '1px solid #ccc' }}>
            <span>{row.label}</span>
            <span>{row.value}</span>
          </div>
        ))}
        <div style={{ height: 8, background: '#000', margin: '8px 0' }} />
        <div style={{ fontSize: 8, color: '#333' }}>
          *Percent values are based on your current training block.
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import NutritionFactsLabelTemplate from '@/components/templates/NutritionFactsLabelTemplate'
```

```ts
  nutritionFactsLabel: { id: 'nutritionFactsLabel', label: 'Nutrition Facts', previewSwatch: { background: '#ffffff', color: '#1a1a1a' }, component: NutritionFactsLabelTemplate },
```

Append `'nutritionFactsLabel'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` and `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/NutritionFactsLabelTemplate.tsx` — both clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/NutritionFactsLabelTemplate.tsx
git commit -m "feat: add Nutrition Facts Label sticker"
```

---

### Task 6: Native App Card

**Files:**
- Modify: `src/lib/types.ts` — add `'nativeAppCard'`
- Modify: `src/lib/templates.ts` — register `NativeAppCardTemplate`
- Create: `src/components/templates/NativeAppCardTemplate.tsx`

**Depends on:** Task 1 (ordering only).

- [ ] **Step 1: Extend TemplateId**

Append `| 'nativeAppCard'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/NativeAppCardTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit, formatElevation } from '@/lib/format-stats'
import { getSportLabel } from '@/lib/sport-utils'

export default function NativeAppCardTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)

  const rows: { label: string; value: string }[] = [
    { label: 'Avg pace', value: `${pace}${paceUnit}` },
    { label: 'Time', value: formatTime(activity.movingTime) },
    { label: 'Elevation', value: formatElevation(activity.totalElevationGain) },
  ]

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: '#ffffff',
          borderRadius: 20,
          padding: '18px 20px',
          boxShadow: '0 14px 36px rgba(0,0,0,0.4)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: '#000', opacity: 0.4, fontSize: 18 }}>‹</span>
          <div style={{ display: 'flex', gap: 12, color: '#000', opacity: 0.4, fontSize: 15 }}>
            <span>⬆</span>
            <span>•••</span>
          </div>
        </div>
        <div style={{ fontSize: format === 'story' ? 24 : 20, fontWeight: 800, color: '#000', marginTop: 14 }}>
          {activity.name}
        </div>
        <div style={{ fontSize: 13, color: '#666', marginTop: 4 }}>
          {dist.value}{dist.unit} {getSportLabel(activity.sportType)}
        </div>
        <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column' }}>
          {rows.map((row) => (
            <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid #eee', fontSize: 14, color: '#000' }}>
              <span style={{ opacity: 0.6 }}>{row.label}</span>
              <span style={{ fontWeight: 700 }}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import NativeAppCardTemplate from '@/components/templates/NativeAppCardTemplate'
```

```ts
  nativeAppCard: { id: 'nativeAppCard', label: 'Native App Card', previewSwatch: { background: '#ffffff', color: '#1a1a1a' }, component: NativeAppCardTemplate },
```

Append `'nativeAppCard'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` and `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/NativeAppCardTemplate.tsx` — both clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/NativeAppCardTemplate.tsx
git commit -m "feat: add Native App Card sticker"
```

---

### Task 7: Press Masthead Card

**Files:**
- Modify: `src/lib/types.ts` — add `'pressMastheadCard'`
- Modify: `src/lib/templates.ts` — register `PressMastheadCardTemplate`
- Create: `src/components/templates/PressMastheadCardTemplate.tsx`

**Depends on:** Task 1 (ordering only).

- [ ] **Step 1: Extend TemplateId**

Append `| 'pressMastheadCard'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/PressMastheadCardTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatPace, getPaceUnit } from '@/lib/format-stats'
import { getSportLabel } from '@/lib/sport-utils'

export default function PressMastheadCardTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const dateLabel = new Date(activity.startDate).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' })
  const timeLabel = new Date(activity.startDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div style={{ width: '100%', borderRadius: 8, overflow: 'hidden', boxShadow: '0 12px 32px rgba(0,0,0,0.4)' }}>
        <div style={{ background: '#E63946', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px' }}>
          <span style={{ color: '#fff', fontWeight: 800, fontSize: format === 'story' ? 17 : 15 }}>RUNNING LOG</span>
          <span style={{ background: '#fff', color: '#E63946', fontWeight: 700, fontSize: 11, padding: '3px 8px', borderRadius: 2 }}>LOG</span>
        </div>
        <div style={{ background: '#f0f0f0', padding: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-space-mono)', fontSize: 11, color: '#444' }}>
            <span>// {dateLabel}</span>
            <span>{timeLabel}</span>
          </div>
          <div style={{ fontSize: format === 'story' ? 22 : 18, fontWeight: 800, color: '#111', marginTop: 8 }}>
            {activity.name}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 13, color: '#333' }}>
            <span>{getSportLabel(activity.sportType)}</span>
            <span>{dist.value}{dist.unit} · {pace}{paceUnit}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import PressMastheadCardTemplate from '@/components/templates/PressMastheadCardTemplate'
```

```ts
  pressMastheadCard: { id: 'pressMastheadCard', label: 'Press Masthead', previewSwatch: { background: '#E63946', color: '#ffffff' }, component: PressMastheadCardTemplate },
```

Append `'pressMastheadCard'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` and `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/PressMastheadCardTemplate.tsx` — both clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/PressMastheadCardTemplate.tsx
git commit -m "feat: add Press Masthead Card sticker"
```

---

### Task 8: Calendar Day Widget

**Files:**
- Modify: `src/lib/types.ts` — add `'calendarDayWidget'`
- Modify: `src/lib/templates.ts` — register `CalendarDayWidgetTemplate`
- Create: `src/components/templates/CalendarDayWidgetTemplate.tsx`

**Depends on:** Task 1 (ordering only).

- [ ] **Step 1: Extend TemplateId**

Append `| 'calendarDayWidget'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/CalendarDayWidgetTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatPace, getPaceUnit } from '@/lib/format-stats'
import { getSportLabel } from '@/lib/sport-utils'

export default function CalendarDayWidgetTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const start = new Date(activity.startDate)
  const end = new Date(start.getTime() + activity.movingTime * 1000)
  const dayName = start.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()
  const dayNum = start.getDate()
  const startLabel = start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const endLabel = end.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '85%',
          background: '#ffffff',
          borderRadius: 16,
          padding: '16px 18px',
          display: 'flex',
          gap: 14,
          boxShadow: '0 12px 32px rgba(0,0,0,0.4)',
        }}
      >
        <div style={{ textAlign: 'center', flexShrink: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#E63946' }}>{dayName}</div>
          <div style={{ fontSize: format === 'story' ? 36 : 30, fontWeight: 800, color: '#111', lineHeight: 1 }}>{dayNum}</div>
        </div>
        <div style={{ width: 3, background: '#FF6B35', borderRadius: 2 }} />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 3 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#111' }}>
            {getSportLabel(activity.sportType)} {dist.value}{dist.unit}
          </div>
          <div style={{ fontSize: 13, color: '#555' }}>{pace}{paceUnit}</div>
          <div style={{ fontSize: 12, color: '#888' }}>{startLabel}–{endLabel}</div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import CalendarDayWidgetTemplate from '@/components/templates/CalendarDayWidgetTemplate'
```

```ts
  calendarDayWidget: { id: 'calendarDayWidget', label: 'Calendar Day', previewSwatch: { background: '#ffffff', color: '#1a1a1a' }, component: CalendarDayWidgetTemplate },
```

Append `'calendarDayWidget'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` and `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/CalendarDayWidgetTemplate.tsx` — both clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/CalendarDayWidgetTemplate.tsx
git commit -m "feat: add Calendar Day Widget sticker"
```

---

### Task 9: Notification Banner

**Files:**
- Modify: `src/lib/types.ts` — add `'notificationBanner'`
- Modify: `src/lib/templates.ts` — register `NotificationBannerTemplate`
- Create: `src/components/templates/NotificationBannerTemplate.tsx`

**Depends on:** Task 1 (`formatRelativeTime`, `getSportIcon` already exists pre-plan).

- [ ] **Step 1: Extend TemplateId**

Append `| 'notificationBanner'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/NotificationBannerTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit, formatRelativeTime } from '@/lib/format-stats'
import { getSportIcon } from '@/lib/sport-utils'

export default function NotificationBannerTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const time = formatTime(activity.movingTime)
  const relative = formatRelativeTime(activity.startDate)

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: '#3c3c46',
          borderRadius: 18,
          padding: '14px 16px',
          display: 'flex',
          gap: 10,
          boxShadow: '0 12px 32px rgba(0,0,0,0.45)',
        }}
      >
        <div style={{ width: 36, height: 36, borderRadius: 8, background: '#FF6B35', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
          {getSportIcon(activity.sportType)}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: format === 'story' ? 15 : 13, fontWeight: 700, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {activity.name}
            </span>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', flexShrink: 0, marginLeft: 8 }}>{relative}</span>
          </div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 3 }}>
            {dist.value}{dist.unit} in {time}
          </div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>
            {pace}{paceUnit} avg
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import NotificationBannerTemplate from '@/components/templates/NotificationBannerTemplate'
```

```ts
  notificationBanner: { id: 'notificationBanner', label: 'Notification', previewSwatch: { background: '#3c3c46', color: '#ffffff' }, component: NotificationBannerTemplate },
```

Append `'notificationBanner'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` and `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/NotificationBannerTemplate.tsx` — both clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/NotificationBannerTemplate.tsx
git commit -m "feat: add Notification Banner sticker"
```

---

### Task 10: Boarding Pass Ticket

**Files:**
- Modify: `src/lib/types.ts` — add `'boardingPassTicket'`
- Modify: `src/lib/templates.ts` — register `BoardingPassTicketTemplate`
- Create: `src/components/templates/BoardingPassTicketTemplate.tsx`

**Depends on:** Task 1 (`getSportCode`, `getPaceTier`).

- [ ] **Step 1: Extend TemplateId**

Append `| 'boardingPassTicket'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/BoardingPassTicketTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance } from '@/lib/format-stats'
import { getSportCode } from '@/lib/sport-utils'
import { getPaceTier } from '@/lib/pace-tier'

export default function BoardingPassTicketTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const start = new Date(activity.startDate)
  const end = new Date(start.getTime() + activity.movingTime * 1000)
  const dateLabel = start.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })
  const gate = `G${Math.round(activity.totalElevationGain) % 10}`
  const boardLabel = start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  const departLabel = end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  const flightNumber = `${getSportCode(activity.sportType)}${Math.round(activity.distance / 100)}`
  const seat = `${Math.round(activity.totalElevationGain)}m`
  const cls = getPaceTier(activity)
  const distCode = `${dist.value}${dist.unit.charAt(0).toUpperCase()}`

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: '#4A7FD6',
          borderRadius: 12,
          padding: '16px 18px',
          color: '#fff',
          boxShadow: '0 14px 36px rgba(0,0,0,0.4)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 12, height: 12, background: '#fff' }} />
            <span style={{ fontWeight: 800, fontSize: 13, letterSpacing: '0.06em' }}>WRAPPED</span>
          </div>
          <div style={{ textAlign: 'right', fontSize: 10 }}>
            <div style={{ opacity: 0.75 }}>DATE <b>{dateLabel}</b></div>
            <div style={{ opacity: 0.75 }}>GATE <b>{gate}</b></div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
          <div>
            <div style={{ fontSize: 9, opacity: 0.7 }}>FROM</div>
            <div style={{ fontSize: format === 'story' ? 26 : 22, fontWeight: 800 }}>{getSportCode(activity.sportType)}</div>
          </div>
          <span style={{ fontSize: 18, opacity: 0.8 }}>✈</span>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 9, opacity: 0.7 }}>TO</div>
            <div style={{ fontSize: format === 'story' ? 26 : 22, fontWeight: 800 }}>{distCode}</div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, fontSize: 9, opacity: 0.85 }}>
          <div>
            <div style={{ opacity: 0.6 }}>FLIGHT NUMBER</div>
            <div style={{ fontWeight: 700, fontSize: 11 }}>{flightNumber}</div>
          </div>
          <div>
            <div style={{ opacity: 0.6 }}>BOARD</div>
            <div style={{ fontWeight: 700, fontSize: 11 }}>{boardLabel}</div>
          </div>
          <div>
            <div style={{ opacity: 0.6 }}>DEPART</div>
            <div style={{ fontWeight: 700, fontSize: 11 }}>{departLabel}</div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 9, opacity: 0.85 }}>
          <div>
            <div style={{ opacity: 0.6 }}>PASSENGER</div>
            <div style={{ fontWeight: 700, fontSize: 11 }}>
              {activity.name.length > 16 ? `${activity.name.slice(0, 15)}…` : activity.name}
            </div>
          </div>
          <div>
            <div style={{ opacity: 0.6 }}>SEAT</div>
            <div style={{ fontWeight: 700, fontSize: 11 }}>{seat}</div>
          </div>
          <div>
            <div style={{ opacity: 0.6 }}>CLASS</div>
            <div style={{ fontWeight: 700, fontSize: 11 }}>{cls}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import BoardingPassTicketTemplate from '@/components/templates/BoardingPassTicketTemplate'
```

```ts
  boardingPassTicket: { id: 'boardingPassTicket', label: 'Boarding Pass', previewSwatch: { background: '#4A7FD6', color: '#ffffff' }, component: BoardingPassTicketTemplate },
```

Append `'boardingPassTicket'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` and `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/BoardingPassTicketTemplate.tsx` — both clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/BoardingPassTicketTemplate.tsx
git commit -m "feat: add Boarding Pass Ticket sticker"
```

---

### Task 11: Digital Time Widget

**Files:**
- Modify: `src/lib/types.ts` — add `'digitalTimeWidget'`
- Modify: `src/lib/templates.ts` — register `DigitalTimeWidgetTemplate`
- Create: `src/components/templates/DigitalTimeWidgetTemplate.tsx`

**Depends on:** Task 1 (`formatTimeParts`).

- [ ] **Step 1: Extend TemplateId**

Append `| 'digitalTimeWidget'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/DigitalTimeWidgetTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatTimeParts } from '@/lib/format-stats'

export default function DigitalTimeWidgetTemplate({ activity, format }: TemplateProps) {
  const { h, m, s } = formatTimeParts(activity.movingTime)
  const boxes = [
    { value: h, label: 'hours' },
    { value: m, label: 'minutes' },
    { value: s, label: 'seconds' },
  ]

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div style={{ width: '100%', background: '#1a1a1a', borderRadius: 16, padding: '16px 18px', boxShadow: '0 12px 32px rgba(0,0,0,0.45)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: format === 'story' ? 13 : 11, fontWeight: 700, color: 'rgba(255,255,255,0.7)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            {activity.name.length > 20 ? `${activity.name.slice(0, 19)}…` : activity.name}
          </span>
          <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: 14 }}>›</span>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 12, justifyContent: 'center' }}>
          {boxes.map((box) => (
            <div key={box.label} style={{ textAlign: 'center' }}>
              <div
                style={{
                  background: '#0a0a0a',
                  borderRadius: 8,
                  padding: format === 'story' ? '14px 10px' : '10px 8px',
                  fontFamily: 'var(--font-space-mono)',
                  fontSize: format === 'story' ? 30 : 24,
                  fontWeight: 700,
                  color: '#4ADE80',
                  minWidth: 50,
                }}
              >
                {box.value}
              </div>
              <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.4)', marginTop: 4, textTransform: 'uppercase' }}>{box.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import DigitalTimeWidgetTemplate from '@/components/templates/DigitalTimeWidgetTemplate'
```

```ts
  digitalTimeWidget: { id: 'digitalTimeWidget', label: 'Digital Time', previewSwatch: { background: '#1a1a1a', color: '#4ADE80' }, component: DigitalTimeWidgetTemplate },
```

Append `'digitalTimeWidget'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` and `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/DigitalTimeWidgetTemplate.tsx` — both clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/DigitalTimeWidgetTemplate.tsx
git commit -m "feat: add Digital Time Widget sticker"
```

---

### Task 12: Poll Card

**Files:**
- Modify: `src/lib/types.ts` — add `'pollCard'`
- Modify: `src/lib/templates.ts` — register `PollCardTemplate`
- Create: `src/components/templates/PollCardTemplate.tsx`

**Depends on:** Task 1 (`getPaceTier`).

- [ ] **Step 1: Extend TemplateId**

Append `| 'pollCard'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/PollCardTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps, WorkoutActivity } from '@/lib/types'
import { getPaceTier } from '@/lib/pace-tier'

type Mood = 'Great' | 'Steady' | 'Easy'

function getMood(activity: WorkoutActivity): Mood {
  const { avgHeartRate, maxHeartRate } = activity
  if (avgHeartRate && maxHeartRate && maxHeartRate > 0) {
    const ratio = avgHeartRate / maxHeartRate
    if (ratio >= 0.85) return 'Great'
    if (ratio >= 0.7) return 'Steady'
    return 'Easy'
  }
  const tier = getPaceTier(activity)
  if (tier === 'A') return 'Great'
  if (tier === 'B') return 'Steady'
  return 'Easy'
}

export default function PollCardTemplate({ activity, format }: TemplateProps) {
  const mood = getMood(activity)
  const rows: { mood: Mood; label: string }[] = [
    { mood: 'Great', label: '🔥 Great' },
    { mood: 'Steady', label: '😌 Steady' },
    { mood: 'Easy', label: '😩 Easy' },
  ]

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div style={{ width: '100%', borderRadius: 12, overflow: 'hidden', boxShadow: '0 14px 36px rgba(0,0,0,0.4)' }}>
        <div style={{ background: '#0a0a0a', padding: '12px 16px', textAlign: 'center' }}>
          <span style={{ color: '#fff', fontWeight: 800, fontSize: format === 'story' ? 14 : 12, letterSpacing: '0.04em' }}>HOW WAS IT?</span>
        </div>
        <div style={{ background: '#fff', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rows.map((row) => {
            const selected = row.mood === mood
            return (
              <div
                key={row.mood}
                style={{
                  padding: '10px 14px',
                  borderRadius: 8,
                  background: selected ? '#000' : '#fff',
                  border: selected ? 'none' : '1px solid #ddd',
                  color: selected ? '#fff' : '#333',
                  fontSize: 14,
                  fontWeight: selected ? 700 : 500,
                }}
              >
                {row.label}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import PollCardTemplate from '@/components/templates/PollCardTemplate'
```

```ts
  pollCard: { id: 'pollCard', label: 'Poll Card', previewSwatch: { background: '#0a0a0a', color: '#ffffff' }, component: PollCardTemplate },
```

Append `'pollCard'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` and `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/PollCardTemplate.tsx` — both clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/PollCardTemplate.tsx
git commit -m "feat: add Poll Card sticker"
```

---

### Task 13: Pill Toolbar + Pin

**Files:**
- Modify: `src/lib/types.ts` — add `'pillToolbarPin'`
- Modify: `src/lib/templates.ts` — register `PillToolbarPinTemplate`
- Create: `src/components/templates/PillToolbarPinTemplate.tsx`

**Depends on:** Task 1 (ordering only). This is the first of the photo-first Group B stickers — renders transparent with a fallback scrim (Global Constraints / spec principle 2).

- [ ] **Step 1: Extend TemplateId**

Append `| 'pillToolbarPin'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/PillToolbarPinTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatElevation, formatPace, getPaceUnit } from '@/lib/format-stats'

const SCRIM = 'radial-gradient(circle at 50% 40%, rgba(30,30,30,0.55), rgba(5,5,5,0.75))'

export default function PillToolbarPinTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)

  const chips: string[] = [`${pace}${paceUnit}`]
  if (activity.avgHeartRate) chips.push(`${activity.avgHeartRate}bpm`)
  chips.push(formatElevation(activity.totalElevationGain))
  chips.push(formatTime(activity.movingTime))

  return (
    <div style={{ height: '100%', position: 'relative', background: SCRIM, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: '24px 16px', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
        {chips.map((chip) => (
          <span
            key={chip}
            style={{
              background: 'rgba(0,0,0,0.55)',
              color: '#fff',
              borderRadius: 999,
              padding: '6px 12px',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {chip}
          </span>
        ))}
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 28 }}>📍</div>
        <div style={{ color: '#fff', fontSize: format === 'story' ? 30 : 24, fontWeight: 800, textShadow: '0 3px 12px rgba(0,0,0,0.6)' }}>
          {dist.value} {dist.unit}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import PillToolbarPinTemplate from '@/components/templates/PillToolbarPinTemplate'
```

```ts
  pillToolbarPin: { id: 'pillToolbarPin', label: 'Pill Toolbar', previewSwatch: { background: '#2a2a2a', color: '#ffffff' }, component: PillToolbarPinTemplate },
```

Append `'pillToolbarPin'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` and `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/PillToolbarPinTemplate.tsx` — both clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/PillToolbarPinTemplate.tsx
git commit -m "feat: add Pill Toolbar + Pin sticker"
```

---

### Task 14: Halftone Headline

**Files:**
- Modify: `src/lib/types.ts` — add `'halftoneHeadline'`
- Modify: `src/lib/templates.ts` — register `HalftoneHeadlineTemplate`
- Create: `src/components/templates/HalftoneHeadlineTemplate.tsx`

**Depends on:** Task 1 (ordering only).

- [ ] **Step 1: Extend TemplateId**

Append `| 'halftoneHeadline'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/HalftoneHeadlineTemplate.tsx`. Note the `backgroundClip`/`WebkitBackgroundClip` properties used for the striped-text effect — if `tsc` flags them, cast that style object as `React.CSSProperties` (per Global Constraints) rather than restructuring:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit } from '@/lib/format-stats'

const SCRIM = 'radial-gradient(circle at 50% 40%, rgba(30,30,30,0.55), rgba(5,5,5,0.75))'

export default function HalftoneHeadlineTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)

  return (
    <div style={{ height: '100%', background: SCRIM, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          fontFamily: 'var(--font-anton)',
          fontSize: format === 'story' ? 72 : 56,
          textTransform: 'uppercase',
          lineHeight: 1,
          textAlign: 'center',
          backgroundImage: 'repeating-linear-gradient(0deg, #fff 0px, #fff 3px, transparent 3px, transparent 6px)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
        }}
      >
        {dist.value}{dist.unit}
      </div>
      <div style={{ display: 'flex', gap: 18, marginTop: 12, color: '#fff', fontWeight: 700, fontSize: 16, textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>
        <span>{pace}{paceUnit}</span>
        <span>{formatTime(activity.movingTime)}</span>
        {activity.avgHeartRate && <span>{activity.avgHeartRate}bpm</span>}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import HalftoneHeadlineTemplate from '@/components/templates/HalftoneHeadlineTemplate'
```

```ts
  halftoneHeadline: { id: 'halftoneHeadline', label: 'Halftone Headline', previewSwatch: { background: '#2a2a2a', color: '#ffffff' }, component: HalftoneHeadlineTemplate },
```

Append `'halftoneHeadline'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` and `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/HalftoneHeadlineTemplate.tsx` — both clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/HalftoneHeadlineTemplate.tsx
git commit -m "feat: add Halftone Headline sticker"
```

---

### Task 15: Subway Badge Row

**Files:**
- Modify: `src/lib/types.ts` — add `'subwayBadgeRow'`
- Modify: `src/lib/templates.ts` — register `SubwayBadgeRowTemplate`
- Create: `src/components/templates/SubwayBadgeRowTemplate.tsx`

**Depends on:** Task 1 (ordering only). This is distinct from the existing `subwayLine` sticker (start/finish line-and-node design) — this one is colored letter-badges spelling the sport word.

- [ ] **Step 1: Extend TemplateId**

Append `| 'subwayBadgeRow'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/SubwayBadgeRowTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance } from '@/lib/format-stats'
import { getSportLabel } from '@/lib/sport-utils'

const SCRIM = 'radial-gradient(circle at 50% 40%, rgba(30,30,30,0.55), rgba(5,5,5,0.75))'
const BADGE_COLORS = ['#0039A6', '#FF6319', '#00933C', '#B933AD', '#EE352E', '#996633']

export default function SubwayBadgeRowTemplate({ activity }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const word = getSportLabel(activity.sportType).split(' ')[0].toUpperCase().slice(0, 6)
  const letters = word.split('')

  return (
    <div style={{ height: '100%', background: SCRIM, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, boxSizing: 'border-box' }}>
      <div style={{ color: '#fff', fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: '0.04em', textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
        Today&apos;s Run · {dist.value}{dist.unit}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {letters.map((letter, i) => (
          <div
            key={i}
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: BADGE_COLORS[i % BADGE_COLORS.length],
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: 16,
              boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
            }}
          >
            {letter}
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import SubwayBadgeRowTemplate from '@/components/templates/SubwayBadgeRowTemplate'
```

```ts
  subwayBadgeRow: { id: 'subwayBadgeRow', label: 'Subway Badges', previewSwatch: { background: '#1a1a1a', color: '#ffffff' }, component: SubwayBadgeRowTemplate },
```

Append `'subwayBadgeRow'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` and `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/SubwayBadgeRowTemplate.tsx` — both clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/SubwayBadgeRowTemplate.tsx
git commit -m "feat: add Subway Badge Row sticker"
```

---

### Task 16: Dino Easter Egg

**Files:**
- Modify: `src/lib/types.ts` — add `'dinoEasterEgg'`
- Modify: `src/lib/templates.ts` — register `DinoEasterEggTemplate`
- Create: `src/components/templates/DinoEasterEggTemplate.tsx`

**Depends on:** Task 1 (ordering only).

- [ ] **Step 1: Extend TemplateId**

Append `| 'dinoEasterEgg'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/DinoEasterEggTemplate.tsx`. The pixel grid is a generic geometric silhouette redrawn from scratch (not a copied game asset — the reference game itself is Google's MIT-licensed open-source Chrome Dino game):

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit, formatElevation } from '@/lib/format-stats'

const SCRIM = 'radial-gradient(circle at 50% 40%, rgba(30,30,30,0.55), rgba(5,5,5,0.75))'

const DINO_PIXELS = [
  '00111100',
  '00111111',
  '00111110',
  '01111100',
  '11111100',
  '11111000',
  '00110000',
  '00110000',
]

export default function DinoEasterEggTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)

  return (
    <div style={{ height: '100%', background: SCRIM, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 24px', boxSizing: 'border-box' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 4px)', gridTemplateRows: 'repeat(8, 4px)', marginBottom: 16 }}>
        {DINO_PIXELS.flatMap((row, y) =>
          row.split('').map((cell, x) => (
            <div key={`${x}-${y}`} style={{ gridColumn: x + 1, gridRow: y + 1, background: cell === '1' ? '#fff' : 'transparent' }} />
          ))
        )}
      </div>
      <div style={{ color: '#fff', fontWeight: 800, fontSize: format === 'story' ? 30 : 24, textShadow: '0 3px 12px rgba(0,0,0,0.6)' }}>
        {dist.value} {dist.unit}
      </div>
      <div style={{ color: '#fff', fontSize: 14, marginTop: 10, opacity: 0.85 }}>Try</div>
      <ul style={{ color: '#fff', fontSize: 14, marginTop: 6, paddingLeft: 18, lineHeight: 1.7, textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
        <li>Run for {formatTime(activity.movingTime)}</li>
        <li>Pace {pace}{paceUnit}</li>
        <li>{formatElevation(activity.totalElevationGain)} climbed</li>
      </ul>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import DinoEasterEggTemplate from '@/components/templates/DinoEasterEggTemplate'
```

```ts
  dinoEasterEgg: { id: 'dinoEasterEgg', label: 'Dino Easter Egg', previewSwatch: { background: '#2a2a2a', color: '#ffffff' }, component: DinoEasterEggTemplate },
```

Append `'dinoEasterEgg'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` and `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/DinoEasterEggTemplate.tsx` — both clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/DinoEasterEggTemplate.tsx
git commit -m "feat: add Dino Easter Egg sticker"
```

---

### Task 17: Instagram Post Card

**Files:**
- Modify: `src/lib/types.ts` — add `'instagramPostCard'`
- Modify: `src/lib/templates.ts` — register `InstagramPostCardTemplate`
- Create: `src/components/templates/InstagramPostCardTemplate.tsx`

**Depends on:** Task 1 (ordering only). Per spec, this does NOT show the card's real background photo (would require a `TemplateProps` interface change out of scope for this plan) — the photo region shows a sport-icon placeholder instead.

- [ ] **Step 1: Extend TemplateId**

Append `| 'instagramPostCard'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/InstagramPostCardTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatPace, getPaceUnit } from '@/lib/format-stats'
import { getSportIcon } from '@/lib/sport-utils'

export default function InstagramPostCardTemplate({ activity, format }: TemplateProps) {
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const likeCount = activity.calories ?? Math.round(activity.totalElevationGain)
  const likeLabel = activity.calories ? 'calories' : 'm elevation'
  const dateLabel = new Date(activity.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: '#ffffff', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px' }}>
        <span style={{ fontFamily: 'var(--font-playfair)', fontStyle: 'italic', fontWeight: 700, fontSize: 18, color: '#000' }}>Instagram</span>
        <div style={{ display: 'flex', gap: 10, fontSize: 15, color: '#000' }}>
          <span>♡</span>
          <span>✉</span>
          <span>+</span>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, padding: '0 14px 8px', overflow: 'hidden' }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ width: 34, height: 34, borderRadius: '50%', background: '#ddd', flexShrink: 0 }} />
        ))}
      </div>
      <div style={{ flex: 1, background: '#1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: format === 'story' ? 64 : 48 }}>{getSportIcon(activity.sportType)}</span>
      </div>
      <div style={{ background: '#3897F0', color: '#fff', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, fontWeight: 600 }}>
        <span>{pace}{paceUnit} avg pace</span>
        <span>›</span>
      </div>
      <div style={{ padding: '10px 14px' }}>
        <div style={{ display: 'flex', gap: 12, fontSize: 18, color: '#000' }}>
          <span>♡</span>
          <span>⤳</span>
          <span>⌸</span>
        </div>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#000', marginTop: 6 }}>
          {likeCount} {likeLabel}
        </div>
        <div style={{ fontSize: 13, color: '#000', marginTop: 2 }}>
          <b>{activity.name}</b> {dateLabel}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import InstagramPostCardTemplate from '@/components/templates/InstagramPostCardTemplate'
```

```ts
  instagramPostCard: { id: 'instagramPostCard', label: 'Instagram Post', previewSwatch: { background: '#ffffff', color: '#1a1a1a' }, component: InstagramPostCardTemplate },
```

Append `'instagramPostCard'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` and `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/InstagramPostCardTemplate.tsx` — both clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/InstagramPostCardTemplate.tsx
git commit -m "feat: add Instagram Post Card sticker"
```

---

### Task 18: Photo Bar Chart (gated by hasSplits)

**Files:**
- Modify: `src/lib/types.ts` — add `'photoBarChart'`
- Modify: `src/lib/templates.ts` — register `PhotoBarChartTemplate`
- Modify: `src/app/editor/page.tsx` — gate `photoBarChart` by `hasSplits`
- Modify: `src/components/editor/PresetControls.tsx` — extend `needsSplitsBar` to also cover `photoBarChart`
- Create: `src/components/templates/PhotoBarChartTemplate.tsx`

**Depends on:** Task 1 (ordering only). Reuses `computeSplitBars` (src/lib/splits-utils.ts, unchanged) — same helper as the existing `splitsBar`.

**This is the first of 3 gated tasks (18, 19, 20) that touch `page.tsx`/`PresetControls.tsx`. Run these 3 strictly sequentially** — never dispatch their implementers in parallel.

- [ ] **Step 1: Extend TemplateId**

Append `| 'photoBarChart'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/PhotoBarChartTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { computeSplitBars } from '@/lib/splits-utils'

const SCRIM = 'radial-gradient(circle at 50% 40%, rgba(30,30,30,0.55), rgba(5,5,5,0.75))'
const MAX_BARS = 7

export default function PhotoBarChartTemplate({ activity, format }: TemplateProps) {
  const bars = computeSplitBars(activity.splits ?? [], activity.sportType, MAX_BARS)

  if (bars.length === 0) return null

  return (
    <div style={{ height: '100%', background: SCRIM, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: format === 'story' ? 10 : 8, padding: '24px 20px', boxSizing: 'border-box' }}>
      {bars.map((bar) => (
        <div key={bar.index} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, height: '100%', justifyContent: 'flex-end' }}>
          <span style={{ color: '#fff', fontSize: 11, fontWeight: 700, marginBottom: 6, textShadow: '0 2px 6px rgba(0,0,0,0.6)', whiteSpace: 'nowrap' }}>
            {bar.paceLabel}
          </span>
          <div
            style={{
              width: '100%',
              height: `${bar.widthPct}%`,
              borderRadius: '6px 6px 0 0',
              background: 'linear-gradient(to top, rgba(255,107,53,0.85), rgba(255,107,53,0.3))',
            }}
          />
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import PhotoBarChartTemplate from '@/components/templates/PhotoBarChartTemplate'
```

```ts
  photoBarChart: { id: 'photoBarChart', label: 'Photo Bar Chart', previewSwatch: { background: '#1a1a1a', color: '#FF6B35' }, component: PhotoBarChartTemplate },
```

Append `'photoBarChart'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Wire gating in the editor page**

In `src/app/editor/page.tsx`, find the `stickerRenderableIds` filter (currently, after the previous plan's work):

```ts
  const stickerRenderableIds: Set<TemplateId> = new Set(
    TEMPLATE_ORDER.filter((id) => {
      if (id === 'handDrawnRoute') return hasRoute
      if (id === 'splitsBar') return hasSplits
      if (id === 'paceCurve' || id === 'paceCurveSmooth' || id === 'splitsBarSmooth') return hasPaceCurveData
      return true
    })
  )
```

Change the `splitsBar` line to also cover `photoBarChart`:

```ts
      if (id === 'splitsBar' || id === 'photoBarChart') return hasSplits
```

- [ ] **Step 5: Extend PresetControls gating**

In `src/components/editor/PresetControls.tsx`, find:

```ts
    const needsSplitsBar = id === 'splitsBar' && !hasSplits
```

Change to:

```ts
    const needsSplitsBar = (id === 'splitsBar' || id === 'photoBarChart') && !hasSplits
```

- [ ] **Step 6: Verify**

Run: `npx tsc --noEmit -p .` — expect no errors.
Run: `npx eslint src/lib/types.ts src/lib/templates.ts src/app/editor/page.tsx src/components/editor/PresetControls.tsx src/components/templates/PhotoBarChartTemplate.tsx` — expect no new errors/warnings (note: `page.tsx` has 2 pre-existing, unrelated lint issues — an unused `router` var and a `react-hooks/set-state-in-effect` error — that predate this plan; do not fix them, do not let them block this task).

- [ ] **Step 7: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/app/editor/page.tsx src/components/editor/PresetControls.tsx src/components/templates/PhotoBarChartTemplate.tsx
git commit -m "feat: add Photo Bar Chart sticker, gated by hasSplits"
```

---

### Task 19: AirDrop Share Sheet (gated by hasRoute)

**Files:**
- Modify: `src/lib/types.ts` — add `'airdropShareSheet'`
- Modify: `src/lib/templates.ts` — register `AirdropShareSheetTemplate`
- Modify: `src/app/editor/page.tsx` — gate `airdropShareSheet` by `hasRoute`
- Modify: `src/components/editor/PresetControls.tsx` — extend the route-gating condition to also cover `airdropShareSheet`
- Create: `src/components/templates/AirdropShareSheetTemplate.tsx`

**Depends on:** Task 1 (ordering only). Reuses `RouteMap` (src/components/RouteMap.tsx, unchanged) — same component `HandDrawnRouteTemplate` uses, called without the `sketchy` prop for a clean Maps-style line.

**Run this task after Task 18 has completed and been reviewed** (both touch the same block in `page.tsx`/`PresetControls.tsx`).

- [ ] **Step 1: Extend TemplateId**

Append `| 'airdropShareSheet'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/AirdropShareSheetTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import RouteMap from '../RouteMap'

const SCRIM = 'radial-gradient(circle at 50% 40%, rgba(30,30,30,0.55), rgba(5,5,5,0.75))'

export default function AirdropShareSheetTemplate({ activity, format }: TemplateProps) {
  const { width } = CARD_SIZES[format]
  const hasRoute = activity.latlng && activity.latlng.length > 0

  if (!hasRoute) return null

  const mapWidth = width - 80
  const mapHeight = 120

  return (
    <div style={{ height: '100%', background: SCRIM, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: '#ffffff',
          borderRadius: 16,
          padding: '18px 20px',
          boxShadow: '0 16px 40px rgba(0,0,0,0.45)',
        }}
      >
        <div style={{ textAlign: 'center', fontWeight: 800, fontSize: format === 'story' ? 18 : 16, color: '#000' }}>WRAPPED</div>
        <div style={{ textAlign: 'center', fontSize: 13, color: '#555', marginTop: 4 }}>would like to share a run.</div>
        <div style={{ marginTop: 14, borderRadius: 10, overflow: 'hidden' }}>
          <RouteMap latlng={activity.latlng!} color="#4A90D9" width={mapWidth} height={mapHeight} />
        </div>
        <div style={{ display: 'flex', marginTop: 14, borderTop: '1px solid #eee' }}>
          <div style={{ flex: 1, textAlign: 'center', padding: '10px 0', color: '#666', fontSize: 15, borderRight: '1px solid #eee' }}>Decline</div>
          <div style={{ flex: 1, textAlign: 'center', padding: '10px 0', color: '#3897F0', fontWeight: 700, fontSize: 15 }}>Accept</div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import AirdropShareSheetTemplate from '@/components/templates/AirdropShareSheetTemplate'
```

```ts
  airdropShareSheet: { id: 'airdropShareSheet', label: 'AirDrop Sheet', previewSwatch: { background: '#ffffff', color: '#1a1a1a' }, component: AirdropShareSheetTemplate },
```

Append `'airdropShareSheet'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Wire gating in the editor page**

In `src/app/editor/page.tsx`, the `stickerRenderableIds` filter (already showing `photoBarChart` from Task 18):

```ts
  const stickerRenderableIds: Set<TemplateId> = new Set(
    TEMPLATE_ORDER.filter((id) => {
      if (id === 'handDrawnRoute') return hasRoute
      if (id === 'splitsBar' || id === 'photoBarChart') return hasSplits
      if (id === 'paceCurve' || id === 'paceCurveSmooth' || id === 'splitsBarSmooth') return hasPaceCurveData
      return true
    })
  )
```

Change the `handDrawnRoute` line to also cover `airdropShareSheet`:

```ts
      if (id === 'handDrawnRoute' || id === 'airdropShareSheet') return hasRoute
```

- [ ] **Step 5: Extend PresetControls gating**

In `src/components/editor/PresetControls.tsx`, find:

```ts
    const needsRoute = id === 'handDrawnRoute' && !hasRoute
```

Change to:

```ts
    const needsRoute = (id === 'handDrawnRoute' || id === 'airdropShareSheet') && !hasRoute
```

- [ ] **Step 6: Verify**

Run: `npx tsc --noEmit -p .` — expect no errors.
Run: `npx eslint src/lib/types.ts src/lib/templates.ts src/app/editor/page.tsx src/components/editor/PresetControls.tsx src/components/templates/AirdropShareSheetTemplate.tsx` — expect no new errors/warnings (same 2 pre-existing `page.tsx` issues as Task 18, out of scope).

- [ ] **Step 7: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/app/editor/page.tsx src/components/editor/PresetControls.tsx src/components/templates/AirdropShareSheetTemplate.tsx
git commit -m "feat: add AirDrop Share Sheet sticker, gated by hasRoute"
```

---

### Task 20: Squiggle Pace Line (gated by hasPaceCurveData)

**Files:**
- Modify: `src/lib/types.ts` — add `'squigglePaceLine'`
- Modify: `src/lib/templates.ts` — register `SquigglePaceLineTemplate`
- Modify: `src/app/editor/page.tsx` — gate `squigglePaceLine` by `hasPaceCurveData`
- Modify: `src/components/editor/PresetControls.tsx` — extend `needsPaceCurve` to also cover `squigglePaceLine`
- Create: `src/components/templates/SquigglePaceLineTemplate.tsx`

**Depends on:** Task 1 (ordering only). Reuses `getPaceExtremes`/`filterUsableSplits` (src/lib/splits-utils.ts, unchanged) — same helpers as `paceCurve`/`paceCurveSmooth`. This component builds its own sharp-zigzag SVG path inline (a one-off stylistic waveform distinct from `PaceCurve.tsx`'s straight/smooth modes) rather than extending the shared `PaceCurve` component with a 3rd mode.

**Run this task after Task 19 has completed and been reviewed** (both touch the same block in `page.tsx`/`PresetControls.tsx`).

- [ ] **Step 1: Extend TemplateId**

Append `| 'squigglePaceLine'` to the `TemplateId` union.

- [ ] **Step 2: Create the component**

Create `src/components/templates/SquigglePaceLineTemplate.tsx`:

```tsx
'use client'

import { useMemo } from 'react'
import type { TemplateProps } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import { getPaceExtremes, filterUsableSplits } from '@/lib/splits-utils'

const SCRIM = 'radial-gradient(circle at 50% 40%, rgba(30,30,30,0.55), rgba(5,5,5,0.75))'

export default function SquigglePaceLineTemplate({ activity, format }: TemplateProps) {
  const { width } = CARD_SIZES[format]
  const usable = filterUsableSplits(activity.splits ?? [])
  const extremes = getPaceExtremes(usable, activity.sportType, activity.avgSpeed)
  const chartH = format === 'story' ? 220 : 160
  const chartW = width - 48

  const path = useMemo(() => {
    if (usable.length < 2) return ''
    const speeds = usable.map((s) => s.avgSpeed)
    const minSpeed = Math.min(...speeds)
    const maxSpeed = Math.max(...speeds)
    const range = maxSpeed - minSpeed
    const stepX = chartW / (usable.length - 1)
    const padding = chartH * 0.12
    const points = usable.map((s, i) => {
      const norm = range > 0 ? (s.avgSpeed - minSpeed) / range : 0.5
      const x = i * stepX
      const y = padding + (1 - norm) * (chartH - padding * 2)
      return { x, y }
    })
    // Sharp step-line zigzag: each point connects via a mid-x vertical jump,
    // producing an exaggerated waveform distinct from PaceCurve's straight/smooth modes.
    let d = `M ${points[0].x},${points[0].y}`
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1]
      const curr = points[i]
      const midX = (prev.x + curr.x) / 2
      d += ` L ${midX},${prev.y} L ${midX},${curr.y} L ${curr.x},${curr.y}`
    }
    return d
  }, [usable, chartW, chartH])

  if (!extremes || usable.length < 2) return null

  return (
    <div style={{ height: '100%', background: SCRIM, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div style={{ width: '100%', height: chartH, position: 'relative' }}>
        <svg viewBox={`0 0 ${chartW} ${chartH}`} style={{ width: '100%', height: '100%' }}>
          <path d={path} fill="none" stroke="#ffffff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 14, color: '#fff', fontWeight: 700, textShadow: '0 2px 8px rgba(0,0,0,0.6)' }}>
        <span>min. {extremes.slowestLabel}</span>
        <span>max. {extremes.fastestLabel}</span>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

```ts
import SquigglePaceLineTemplate from '@/components/templates/SquigglePaceLineTemplate'
```

```ts
  squigglePaceLine: { id: 'squigglePaceLine', label: 'Squiggle Pace Line', previewSwatch: { background: '#2a2a2a', color: '#ffffff' }, component: SquigglePaceLineTemplate },
```

Append `'squigglePaceLine'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Wire gating in the editor page**

In `src/app/editor/page.tsx`, the `stickerRenderableIds` filter (already showing `photoBarChart`/`airdropShareSheet` from Tasks 18-19):

```ts
  const stickerRenderableIds: Set<TemplateId> = new Set(
    TEMPLATE_ORDER.filter((id) => {
      if (id === 'handDrawnRoute' || id === 'airdropShareSheet') return hasRoute
      if (id === 'splitsBar' || id === 'photoBarChart') return hasSplits
      if (id === 'paceCurve' || id === 'paceCurveSmooth' || id === 'splitsBarSmooth') return hasPaceCurveData
      return true
    })
  )
```

Change the `hasPaceCurveData` line to also cover `squigglePaceLine`:

```ts
      if (id === 'paceCurve' || id === 'paceCurveSmooth' || id === 'splitsBarSmooth' || id === 'squigglePaceLine') return hasPaceCurveData
```

- [ ] **Step 5: Extend PresetControls gating**

In `src/components/editor/PresetControls.tsx`, find:

```ts
    const needsPaceCurve = (id === 'paceCurve' || id === 'paceCurveSmooth' || id === 'splitsBarSmooth') && !hasPaceCurveData
```

Change to:

```ts
    const needsPaceCurve = (id === 'paceCurve' || id === 'paceCurveSmooth' || id === 'splitsBarSmooth' || id === 'squigglePaceLine') && !hasPaceCurveData
```

- [ ] **Step 6: Verify**

Run: `npx tsc --noEmit -p .` — expect no errors.
Run: `npx eslint src/lib/types.ts src/lib/templates.ts src/app/editor/page.tsx src/components/editor/PresetControls.tsx src/components/templates/SquigglePaceLineTemplate.tsx` — expect no new errors/warnings (same 2 pre-existing `page.tsx` issues, out of scope).

- [ ] **Step 7: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/app/editor/page.tsx src/components/editor/PresetControls.tsx src/components/templates/SquigglePaceLineTemplate.tsx
git commit -m "feat: add Squiggle Pace Line sticker, gated by hasPaceCurveData"
```
