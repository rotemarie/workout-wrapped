# Sticker Library Expansion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add 6 new sticker designs (Street Sign, Street Name Sign, Subway Line, Departure Board, Pace Curve Smooth, Splits Bar Smooth) to the existing sticker/Presets system, plus a shared smoothing/fill capability on the `PaceCurve` chart component.

**Architecture:** Each design is a new `TemplateId` literal + a `TEMPLATES`/`TEMPLATE_ORDER` entry + a standalone template component (`{ activity, format } → JSX`), following the exact pattern of the 8 existing designs. No changes to the sticker drag/resize/select/delete system itself.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, existing `src/lib/format-stats.ts` helpers, existing font CSS vars from `src/app/layout.tsx`.

## Global Constraints

- **Never run `npm run dev`, `npm run build`, `rm -rf .next`, or reinstall `node_modules`.** The user's own dev server may be live against this exact checkout; those commands have repeatedly corrupted its Turbopack cache in this project. Verification is `npx tsc --noEmit -p .` and `npx eslint <changed files>` only.
- Preserve the `id === templateId` invariant: exactly one `TEMPLATES` entry and one `TEMPLATE_ORDER` entry per new `TemplateId`, no duplicate IDs.
- Append new `TEMPLATE_ORDER` entries after the existing 8 — do not reorder or remove existing entries.
- Reuse existing formatting helpers from `src/lib/format-stats.ts` (`formatDistance`, `formatTime`, `formatPace`, `getPaceUnit`) — do not reimplement number/time formatting.
- Reuse existing font CSS vars already registered in `src/app/layout.tsx` (`--font-anton`, `--font-oswald`, `--font-space-mono`, `--font-caveat`) — do not add new fonts.
- No automated test framework exists in this repo (`package.json` has no `test` script). Verification per task is `npx tsc --noEmit -p .` (must pass with zero errors) + `npx eslint <changed files>` (must pass with zero warnings/errors) — this is a hard requirement, not optional.
- The 2 curve-based smooth stickers (Pace Curve Smooth, Splits Bar Smooth) are BOTH gated by `hasPaceCurveData` (`usableSplitCount >= 2`), not `hasSplits` — see Task 6/7 for why (a curve chart needs ≥2 points; gating by `hasSplits` would let a 1-split activity place a sticker that renders nothing).
- The other 4 new stickers (Street Sign, Street Name Sign, Subway Line, Departure Board) use only fields always present on `WorkoutActivity` (`name`, `distance`, `movingTime`, `avgSpeed`, `sportType`) and are never gated/disabled.

---

### Task 1: Add smooth/filled rendering to PaceCurve

**Files:**
- Modify: `src/components/PaceCurve.tsx`

**Interfaces:**
- Produces: `PaceCurve` gains two new optional props, `smooth?: boolean` (default `false`) and `filled?: boolean` (default `false`). Existing callers (`PaceCurveTemplate`) pass neither and get byte-for-byte the same rendered path as before.
- Consumes: nothing new — same `Split[]` shape already in use.

- [ ] **Step 1: Replace the file contents**

Replace the full contents of `src/components/PaceCurve.tsx` with:

```tsx
'use client'

import { useMemo } from 'react'
import type { Split } from '@/lib/types'

interface Props {
  splits: Split[]
  width: number
  height: number
  color?: string
  smooth?: boolean
  filled?: boolean
}

interface Point {
  x: number
  y: number
}

function buildStraightPath(points: Point[]): string {
  return `M ${points.map((p) => `${p.x},${p.y}`).join(' L ')}`
}

// Catmull-Rom to cubic-bezier conversion (uniform parameterization, tension 1/6).
// Endpoints are clamped by reusing the nearest interior point as the missing neighbor.
function buildSmoothPath(points: Point[]): string {
  if (points.length < 2) return ''
  if (points.length === 2) {
    return `M ${points[0].x},${points[0].y} L ${points[1].x},${points[1].y}`
  }
  let d = `M ${points[0].x},${points[0].y}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2 < points.length ? i + 2 : points.length - 1]
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`
  }
  return d
}

export default function PaceCurve({ splits, width, height, color = '#ffffff', smooth = false, filled = false }: Props) {
  const points = useMemo<Point[]>(() => {
    if (splits.length === 0) return []
    const speeds = splits.map((s) => s.avgSpeed)
    const minSpeed = Math.min(...speeds)
    const maxSpeed = Math.max(...speeds)
    const range = maxSpeed - minSpeed
    const stepX = splits.length > 1 ? width / (splits.length - 1) : 0
    const padding = height * 0.1
    return splits.map((s, i) => {
      const norm = range > 0 ? (s.avgSpeed - minSpeed) / range : 0.5
      const x = splits.length > 1 ? i * stepX : width / 2
      const y = padding + (1 - norm) * (height - padding * 2)
      return { x, y }
    })
  }, [splits, width, height])

  const linePath = useMemo(() => {
    if (points.length === 0) return ''
    return smooth ? buildSmoothPath(points) : buildStraightPath(points)
  }, [points, smooth])

  const fillPath = useMemo(() => {
    if (!filled || points.length === 0 || !linePath) return ''
    const first = points[0]
    const last = points[points.length - 1]
    return `${linePath} L ${last.x},${height} L ${first.x},${height} Z`
  }, [linePath, filled, points, height])

  if (!linePath) return null

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '100%' }} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="pace-curve-glow">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>
      {filled && fillPath && <path d={fillPath} fill={color} fillOpacity={0.15} stroke="none" />}
      <path d={linePath} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" filter="url(#pace-curve-glow)" />
    </svg>
  )
}
```

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit -p .`
Expected: no errors.

Run: `npx eslint src/components/PaceCurve.tsx`
Expected: no errors/warnings.

Read `src/components/templates/PaceCurveTemplate.tsx` and confirm its call site (`<PaceCurve splits={usable} width={width - 48} height={curveH} color="#ffffff" />`) still type-checks unchanged — it passes neither `smooth` nor `filled`, so it gets the exact same straight-line, unfilled output as before.

- [ ] **Step 3: Commit**

```bash
git add src/components/PaceCurve.tsx
git commit -m "feat: add smooth and filled rendering modes to PaceCurve"
```

---

### Task 2: Street Sign template

**Files:**
- Modify: `src/lib/types.ts` — add `'streetSign'` to the `TemplateId` union
- Modify: `src/lib/templates.ts` — import and register `StreetSignTemplate`
- Create: `src/components/templates/StreetSignTemplate.tsx`

**Interfaces:**
- Consumes: `TemplateProps { activity: WorkoutActivity; format: CardFormat }` (src/lib/types.ts), `formatDistance`, `formatPace`, `getPaceUnit` (src/lib/format-stats.ts).
- Produces: `TemplateId` gains `'streetSign'`. `TEMPLATES.streetSign` and `TEMPLATE_ORDER` (appended at the end) both reference it.

- [ ] **Step 1: Extend the TemplateId union**

In `src/lib/types.ts`, find this line:

```ts
export type TemplateId = 'boldHeadline' | 'receipt' | 'retroLcd' | 'editorialBanner' | 'iosWidget' | 'handDrawnRoute' | 'splitsBar' | 'paceCurve'
```

Replace it with:

```ts
export type TemplateId = 'boldHeadline' | 'receipt' | 'retroLcd' | 'editorialBanner' | 'iosWidget' | 'handDrawnRoute' | 'splitsBar' | 'paceCurve' | 'streetSign'
```

(Later tasks append further IDs to this same line — expect merge/edit conflicts with sibling tasks if run out of order; that's fine, each task's diff is additive.)

- [ ] **Step 2: Create the component**

Create `src/components/templates/StreetSignTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatPace, getPaceUnit } from '@/lib/format-stats'

const plateStyle = {
  width: '100%',
  background: '#1B5E20',
  border: '4px solid #ffffff',
  borderRadius: 6,
  padding: '10px 16px',
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  fontFamily: 'var(--font-anton)',
  color: '#ffffff',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.04em',
  boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
}

export default function StreetSignTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const fontSize = format === 'story' ? 26 : 20

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 14,
        padding: '0 24px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ ...plateStyle, fontSize }}>
        <span>→</span>
        <span>{dist.value} {dist.unit}</span>
      </div>
      <div style={{ ...plateStyle, fontSize }}>
        <span>⏱</span>
        <span>{pace}{paceUnit}</span>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

In `src/lib/templates.ts`, add the import alongside the existing ones:

```ts
import StreetSignTemplate from '@/components/templates/StreetSignTemplate'
```

Add an entry to `TEMPLATES` (inside the existing object, order doesn't matter for the object itself):

```ts
  streetSign: { id: 'streetSign', label: 'Street Sign', previewSwatch: { background: '#1B5E20', color: '#ffffff' }, component: StreetSignTemplate },
```

Append `'streetSign'` to the end of `TEMPLATE_ORDER`:

```ts
export const TEMPLATE_ORDER: TemplateId[] = ['boldHeadline', 'receipt', 'retroLcd', 'editorialBanner', 'iosWidget', 'handDrawnRoute', 'splitsBar', 'paceCurve', 'streetSign']
```

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .`
Expected: no errors.

Run: `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/StreetSignTemplate.tsx`
Expected: no errors/warnings.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/StreetSignTemplate.tsx
git commit -m "feat: add Street Sign sticker"
```

---

### Task 3: Street Name Sign template

**Files:**
- Modify: `src/lib/types.ts` — add `'streetNameSign'` to the `TemplateId` union
- Modify: `src/lib/templates.ts` — import and register `StreetNameSignTemplate`
- Create: `src/components/templates/StreetNameSignTemplate.tsx`

**Interfaces:**
- Consumes: `TemplateProps`, `SportType` (src/lib/types.ts), `formatDistance`, `formatPace`, `getPaceUnit` (src/lib/format-stats.ts).
- Produces: `TemplateId` gains `'streetNameSign'`; `TEMPLATES.streetNameSign` + `TEMPLATE_ORDER` entry.

- [ ] **Step 1: Extend the TemplateId union**

Append `| 'streetNameSign'` to the `TemplateId` union in `src/lib/types.ts` (same line touched in Task 2).

- [ ] **Step 2: Create the component**

Create `src/components/templates/StreetNameSignTemplate.tsx`:

```tsx
'use client'

import type { SportType, TemplateProps } from '@/lib/types'
import { formatDistance, formatPace, getPaceUnit } from '@/lib/format-stats'

const RUNNING_SPORTS: SportType[] = ['Run', 'TrailRun']
const RIDING_SPORTS: SportType[] = ['Ride', 'GravelRide', 'MountainBikeRide', 'VirtualRide', 'EBikeRide']

function getStreetSuffix(sportType: SportType): string {
  if (RUNNING_SPORTS.includes(sportType)) return 'ST'
  if (RIDING_SPORTS.includes(sportType)) return 'AVE'
  return 'RD'
}

function truncateName(name: string, maxLength: number): string {
  const upper = name.toUpperCase()
  if (upper.length <= maxLength) return upper
  return `${upper.slice(0, maxLength - 1).trimEnd()}…`
}

export default function StreetNameSignTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const suffix = getStreetSuffix(activity.sportType)
  const streetName = `${truncateName(activity.name, format === 'story' ? 22 : 18)} ${suffix}`

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: '0 20px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          background: '#1B5E20',
          border: '4px solid #ffffff',
          borderRadius: 999,
          padding: '14px 24px',
          textAlign: 'center',
          fontFamily: 'var(--font-anton)',
          color: '#ffffff',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          fontSize: format === 'story' ? 24 : 18,
          boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {streetName}
      </div>
      <div
        style={{
          background: '#ffffff',
          borderRadius: 6,
          padding: '6px 14px',
          fontFamily: 'var(--font-anton)',
          color: '#1B5E20',
          fontSize: 14,
          letterSpacing: '0.03em',
        }}
      >
        {dist.value} {dist.unit} · {pace}{paceUnit}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

In `src/lib/templates.ts`, add:

```ts
import StreetNameSignTemplate from '@/components/templates/StreetNameSignTemplate'
```

```ts
  streetNameSign: { id: 'streetNameSign', label: 'Street Name Sign', previewSwatch: { background: '#1B5E20', color: '#ffffff' }, component: StreetNameSignTemplate },
```

Append `'streetNameSign'` to the end of `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` — expect no errors.
Run: `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/StreetNameSignTemplate.tsx` — expect no errors/warnings.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/StreetNameSignTemplate.tsx
git commit -m "feat: add Street Name Sign sticker"
```

---

### Task 4: Subway Line template

**Files:**
- Modify: `src/lib/types.ts` — add `'subwayLine'` to the `TemplateId` union
- Modify: `src/lib/templates.ts` — import and register `SubwayLineTemplate`
- Create: `src/components/templates/SubwayLineTemplate.tsx`

**Interfaces:**
- Consumes: `TemplateProps`, `formatDistance`, `formatTime` (src/lib/format-stats.ts).
- Produces: `TemplateId` gains `'subwayLine'`; `TEMPLATES.subwayLine` + `TEMPLATE_ORDER` entry.

- [ ] **Step 1: Extend the TemplateId union**

Append `| 'subwayLine'` to the `TemplateId` union in `src/lib/types.ts`.

- [ ] **Step 2: Create the component**

Create `src/components/templates/SubwayLineTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime } from '@/lib/format-stats'

const ACCENT = '#FF6B35'

export default function SubwayLineTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const time = formatTime(activity.movingTime)
  const nodeSize = format === 'story' ? 20 : 16

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 20,
        padding: '0 32px',
        boxSizing: 'border-box',
        fontFamily: 'var(--font-oswald)',
        color: '#ffffff',
      }}
    >
      <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', opacity: 0.8 }}>
        <span>Start</span>
        <span>Finish</span>
      </div>
      <div style={{ width: '100%', position: 'relative', height: nodeSize, display: 'flex', alignItems: 'center' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, height: 6, background: ACCENT, borderRadius: 3, top: '50%', transform: 'translateY(-50%)' }} />
        <div style={{ position: 'absolute', left: 0, width: nodeSize, height: nodeSize, borderRadius: '50%', background: '#ffffff', border: `4px solid ${ACCENT}`, top: '50%', transform: 'translate(0, -50%)' }} />
        <div style={{ position: 'absolute', right: 0, width: nodeSize, height: nodeSize, borderRadius: '50%', background: '#ffffff', border: `4px solid ${ACCENT}`, top: '50%', transform: 'translate(0, -50%)' }} />
      </div>
      <div style={{ display: 'flex', gap: 24, fontSize: format === 'story' ? 22 : 18, fontWeight: 700, textShadow: '0 2px 10px rgba(0,0,0,0.5)' }}>
        <span>{dist.value} {dist.unit}</span>
        <span>·</span>
        <span>{time}</span>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

In `src/lib/templates.ts`, add:

```ts
import SubwayLineTemplate from '@/components/templates/SubwayLineTemplate'
```

```ts
  subwayLine: { id: 'subwayLine', label: 'Subway Line', previewSwatch: { background: '#1a1a1a', color: '#FF6B35' }, component: SubwayLineTemplate },
```

Append `'subwayLine'` to the end of `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` — expect no errors.
Run: `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/SubwayLineTemplate.tsx` — expect no errors/warnings.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/SubwayLineTemplate.tsx
git commit -m "feat: add Subway Line sticker"
```

---

### Task 5: Departure Board template

**Files:**
- Modify: `src/lib/types.ts` — add `'departureBoard'` to the `TemplateId` union
- Modify: `src/lib/templates.ts` — import and register `DepartureBoardTemplate`
- Create: `src/components/templates/DepartureBoardTemplate.tsx`

**Interfaces:**
- Consumes: `TemplateProps`, `formatDistance`, `formatTime`, `formatPace`, `getPaceUnit` (src/lib/format-stats.ts).
- Produces: `TemplateId` gains `'departureBoard'`; `TEMPLATES.departureBoard` + `TEMPLATE_ORDER` entry.

- [ ] **Step 1: Extend the TemplateId union**

Append `| 'departureBoard'` to the `TemplateId` union in `src/lib/types.ts`.

- [ ] **Step 2: Create the component**

Create `src/components/templates/DepartureBoardTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit } from '@/lib/format-stats'

export default function DepartureBoardTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const rows: { label: string; value: string }[] = [
    { label: 'DESTINATION', value: `${dist.value} ${dist.unit}` },
    { label: 'DURATION', value: formatTime(activity.movingTime) },
    { label: 'PACE', value: `${formatPace(activity.avgSpeed, activity.sportType)}${getPaceUnit(activity.sportType)}` },
    { label: 'STATUS', value: 'COMPLETE' },
  ]

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: '#0d0d14',
          border: '2px solid rgba(244,196,48,0.3)',
          borderRadius: 8,
          padding: format === 'story' ? '20px 18px' : '16px 16px',
          boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
          fontFamily: 'var(--font-space-mono)',
        }}
      >
        {rows.map((row) => (
          <div
            key={row.label}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '8px 0',
              borderBottom: '1px solid rgba(244,196,48,0.15)',
              fontSize: format === 'story' ? 14 : 12,
            }}
          >
            <span style={{ color: 'rgba(244,196,48,0.6)', letterSpacing: '0.08em' }}>{row.label}</span>
            <span style={{ color: '#f4c430', fontWeight: 700, letterSpacing: '0.04em' }}>{row.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

In `src/lib/templates.ts`, add:

```ts
import DepartureBoardTemplate from '@/components/templates/DepartureBoardTemplate'
```

```ts
  departureBoard: { id: 'departureBoard', label: 'Departure Board', previewSwatch: { background: '#0d0d14', color: '#f4c430' }, component: DepartureBoardTemplate },
```

Append `'departureBoard'` to the end of `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit -p .` — expect no errors.
Run: `npx eslint src/lib/types.ts src/lib/templates.ts src/components/templates/DepartureBoardTemplate.tsx` — expect no errors/warnings.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/components/templates/DepartureBoardTemplate.tsx
git commit -m "feat: add Departure Board sticker"
```

---

### Task 6: Pace Curve (Smooth) template + gating

**Files:**
- Modify: `src/lib/types.ts` — add `'paceCurveSmooth'` to the `TemplateId` union
- Modify: `src/lib/templates.ts` — import and register `PaceCurveSmoothTemplate`
- Modify: `src/app/editor/page.tsx` — gate `paceCurveSmooth` by `hasPaceCurveData` in `stickerRenderableIds`
- Modify: `src/components/editor/PresetControls.tsx` — extend `needsPaceCurve` to also cover `paceCurveSmooth`
- Create: `src/components/templates/PaceCurveSmoothTemplate.tsx`

**Interfaces:**
- Consumes: `TemplateProps`, `CARD_SIZES` (src/lib/types.ts), `PaceCurve` with its new `smooth` prop (Task 1), `getPaceExtremes`, `filterUsableSplits` (src/lib/splits-utils.ts).
- Produces: `TemplateId` gains `'paceCurveSmooth'`; `TEMPLATES.paceCurveSmooth` + `TEMPLATE_ORDER` entry; `stickerRenderableIds` and `PresetControls`'s disabled-state gate `paceCurveSmooth` the same way `paceCurve` is already gated.

**Depends on Task 1** (needs the `smooth` prop on `PaceCurve`) — if Task 1 isn't complete yet, do it first or coordinate with whoever has it in flight.

- [ ] **Step 1: Extend the TemplateId union**

Append `| 'paceCurveSmooth'` to the `TemplateId` union in `src/lib/types.ts`.

- [ ] **Step 2: Create the component**

Create `src/components/templates/PaceCurveSmoothTemplate.tsx` — identical to `src/components/templates/PaceCurveTemplate.tsx` except the component name and passing `smooth` to `PaceCurve`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import PaceCurve from '../PaceCurve'
import { getPaceExtremes, filterUsableSplits } from '@/lib/splits-utils'

export default function PaceCurveSmoothTemplate({ activity, format }: TemplateProps) {
  const { width } = CARD_SIZES[format]
  const usable = filterUsableSplits(activity.splits ?? [])
  const extremes = getPaceExtremes(usable, activity.sportType, activity.avgSpeed)
  const curveH = format === 'story' ? 260 : 180

  if (!extremes || usable.length < 2) return null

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
        <PaceCurve splits={usable} width={width - 48} height={curveH} color="#ffffff" smooth />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginTop: 12, fontSize: 18 }}>
        <span style={{ textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>min. {extremes.slowestLabel}</span>
        <span style={{ textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>max. {extremes.fastestLabel}</span>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

In `src/lib/templates.ts`, add:

```ts
import PaceCurveSmoothTemplate from '@/components/templates/PaceCurveSmoothTemplate'
```

```ts
  paceCurveSmooth: { id: 'paceCurveSmooth', label: 'Pace Curve (Smooth)', previewSwatch: { background: '#2a2a2a', color: '#ffffff' }, component: PaceCurveSmoothTemplate },
```

Append `'paceCurveSmooth'` to the end of `TEMPLATE_ORDER`.

- [ ] **Step 4: Wire gating in the editor page**

In `src/app/editor/page.tsx`, find:

```ts
  const stickerRenderableIds: Set<TemplateId> = new Set(
    TEMPLATE_ORDER.filter((id) => {
      if (id === 'handDrawnRoute') return hasRoute
      if (id === 'splitsBar') return hasSplits
      if (id === 'paceCurve') return hasPaceCurveData
      return true
    })
  )
```

Replace it with:

```ts
  const stickerRenderableIds: Set<TemplateId> = new Set(
    TEMPLATE_ORDER.filter((id) => {
      if (id === 'handDrawnRoute') return hasRoute
      if (id === 'splitsBar') return hasSplits
      if (id === 'paceCurve' || id === 'paceCurveSmooth') return hasPaceCurveData
      return true
    })
  )
```

(This same edit also covers `splitsBarSmooth`, added in Task 7 — if Task 7 runs after this one, its own Step 4 extends this same condition further. If Task 7 runs first, adapt this condition to match what's already there instead of overwriting it.)

- [ ] **Step 5: Extend PresetControls gating**

In `src/components/editor/PresetControls.tsx`, find:

```ts
    const needsRoute = id === 'handDrawnRoute' && !hasRoute
    const needsSplitsBar = id === 'splitsBar' && !hasSplits
    const needsPaceCurve = id === 'paceCurve' && !hasPaceCurveData
```

Replace the `needsPaceCurve` line with:

```ts
    const needsPaceCurve = (id === 'paceCurve' || id === 'paceCurveSmooth') && !hasPaceCurveData
```

Leave `needsSplitsBar` as-is in this task — Task 7 extends it for `splitsBarSmooth`.

- [ ] **Step 6: Verify**

Run: `npx tsc --noEmit -p .` — expect no errors.
Run: `npx eslint src/lib/types.ts src/lib/templates.ts src/app/editor/page.tsx src/components/editor/PresetControls.tsx src/components/templates/PaceCurveSmoothTemplate.tsx` — expect no errors/warnings.

- [ ] **Step 7: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/app/editor/page.tsx src/components/editor/PresetControls.tsx src/components/templates/PaceCurveSmoothTemplate.tsx
git commit -m "feat: add Pace Curve (Smooth) sticker, gated by hasPaceCurveData"
```

---

### Task 7: Splits Bar (Smooth) template + gating

**Files:**
- Modify: `src/lib/types.ts` — add `'splitsBarSmooth'` to the `TemplateId` union
- Modify: `src/lib/templates.ts` — import and register `SplitsBarSmoothTemplate`
- Modify: `src/app/editor/page.tsx` — gate `splitsBarSmooth` by `hasPaceCurveData` in `stickerRenderableIds`
- Modify: `src/components/editor/PresetControls.tsx` — extend `needsPaceCurve` to also cover `splitsBarSmooth`
- Create: `src/components/templates/SplitsBarSmoothTemplate.tsx`

**Interfaces:**
- Consumes: `TemplateProps`, `CARD_SIZES` (src/lib/types.ts), `PaceCurve` with its new `smooth`/`filled` props (Task 1), `filterUsableSplits` (src/lib/splits-utils.ts).
- Produces: `TemplateId` gains `'splitsBarSmooth'`; `TEMPLATES.splitsBarSmooth` + `TEMPLATE_ORDER` entry; `stickerRenderableIds` and `PresetControls` gate `splitsBarSmooth` by `hasPaceCurveData` (NOT `hasSplits` — see Global Constraints).

**Depends on Task 1** (needs `smooth`/`filled` props on `PaceCurve`). **Touches the same lines in `src/app/editor/page.tsx` and `PresetControls.tsx` as Task 6** — if both tasks are dispatched to different subagents concurrently, run them sequentially instead (Task 6 then Task 7, or vice versa) to avoid a merge conflict on the same `if` statement. If run after Task 6, this task's Step 4/5 edits build on Task 6's already-modified line (matching `paceCurveSmooth`); if run first, use `paceCurve`/`splitsBarSmooth` and let Task 6 extend it further.

- [ ] **Step 1: Extend the TemplateId union**

Append `| 'splitsBarSmooth'` to the `TemplateId` union in `src/lib/types.ts`.

- [ ] **Step 2: Create the component**

Create `src/components/templates/SplitsBarSmoothTemplate.tsx`:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import PaceCurve from '../PaceCurve'
import { filterUsableSplits } from '@/lib/splits-utils'

export default function SplitsBarSmoothTemplate({ activity, format }: TemplateProps) {
  const { width } = CARD_SIZES[format]
  const usable = filterUsableSplits(activity.splits ?? [])
  const curveH = format === 'story' ? 200 : 140

  if (usable.length < 2) return null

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
      <div style={{ width: '100%', height: curveH, position: 'relative' }}>
        <PaceCurve splits={usable} width={width - 56} height={curveH} color="#FF6B35" smooth filled />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginTop: 10, fontSize: 12, opacity: 0.6 }}>
        {usable.map((s) => (
          <span key={s.index}>{s.index}</span>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register in the template registry**

In `src/lib/templates.ts`, add:

```ts
import SplitsBarSmoothTemplate from '@/components/templates/SplitsBarSmoothTemplate'
```

```ts
  splitsBarSmooth: { id: 'splitsBarSmooth', label: 'Splits Bar (Smooth)', previewSwatch: { background: '#1a1a1a', color: '#FF6B35' }, component: SplitsBarSmoothTemplate },
```

Append `'splitsBarSmooth'` to the end of `TEMPLATE_ORDER`.

- [ ] **Step 4: Wire gating in the editor page**

In `src/app/editor/page.tsx`, the `stickerRenderableIds` filter (already showing `paceCurveSmooth` if Task 6 ran first — adapt accordingly):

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

Ensure the final state of this filter matches exactly: `splitsBar` alone still gates on `hasSplits`; `paceCurve`, `paceCurveSmooth`, AND `splitsBarSmooth` all gate on `hasPaceCurveData`.

- [ ] **Step 5: Extend PresetControls gating**

In `src/components/editor/PresetControls.tsx`, the `needsPaceCurve` line (already showing `paceCurveSmooth` if Task 6 ran first):

```ts
    const needsPaceCurve = (id === 'paceCurve' || id === 'paceCurveSmooth' || id === 'splitsBarSmooth') && !hasPaceCurveData
```

`needsSplitsBar` stays exactly as originally written (`id === 'splitsBar' && !hasSplits`) — `splitsBarSmooth` is deliberately NOT part of it.

- [ ] **Step 6: Verify**

Run: `npx tsc --noEmit -p .` — expect no errors.
Run: `npx eslint src/lib/types.ts src/lib/templates.ts src/app/editor/page.tsx src/components/editor/PresetControls.tsx src/components/templates/SplitsBarSmoothTemplate.tsx` — expect no errors/warnings.

- [ ] **Step 7: Commit**

```bash
git add src/lib/types.ts src/lib/templates.ts src/app/editor/page.tsx src/components/editor/PresetControls.tsx src/components/templates/SplitsBarSmoothTemplate.tsx
git commit -m "feat: add Splits Bar (Smooth) sticker, gated by hasPaceCurveData"
```
