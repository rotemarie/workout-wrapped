# Custom Canvas Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a free-form "Custom" canvas tab (drag/resize/style your own stat elements) alongside a "Presets" tab (the existing 6 fixed templates, minus Minimal), across 5 card formats.

**Architecture:** `EditorConfig` splits into independent `custom`/`preset` mode configs sharing `format`/`backgroundImage`. Custom-mode elements are stored as percentage-based `CanvasElement`s and rendered by a single presentational `CanvasRenderer` (used both for the live preview and the export snapshot — always chrome-free). A separate, purely-geometric `CanvasEditor` overlay (built on `react-rnd`) sits visually on top during editing to provide drag/resize/select, but is never part of what `html-to-image` captures.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4, `next/font/google`, `html-to-image` (existing), `react-rnd` (new).

## Global Constraints

- No test runner is configured in this repo. Verification per task is: `npx tsc --noEmit` (must be clean), `npm run lint` (must show no *new* issues beyond this repo's 3 pre-existing baseline warnings — `router` unused var and `react-hooks/set-state-in-effect` in `editor/page.tsx`, `baseUrl` unused var in `lib/strava.ts`), `npm run build`, and a manual browser check described in each task's Verify step.
- All new fonts must be loaded via `next/font/google` (self-hosted at build time) — never a runtime `<link>` or CSS `@import`, since `html-to-image` captures a DOM snapshot and an unloaded web font would silently fall back.
- Canvas element positions/sizes are **percentages** of `CARD_SIZES[format]`, not fixed pixels — `xPct`/`yPct`/`widthPct`/`heightPct`, each `0-100`.
- Only move + resize — no rotation, no snapping/alignment guides.
- The background photo stays a fixed full-bleed underlay owned by `Card`/`EditorConfig.backgroundImage` — it is never a `CanvasElement` and never draggable.
- At most one `CanvasElement` per `ElementType` — a type is either on the canvas or it isn't; `CanvasElement.id` is always equal to `CanvasElement.type` (no separate id generation needed).
- `CARD_SIZES` (in `src/lib/types.ts`) is the single source of truth for card pixel dimensions and format labels; nothing redefines it elsewhere.
- Custom-tab persistence ("My Template") uses `localStorage` only (key `custom_templates`) — this app has no backend/auth, matching its existing `garmin_activity_*`/`strava_import_activity_*` storage pattern.
- `react-rnd`'s `scale` prop must always be passed the same CSS transform scale factor the editor page applies to the preview wrapper (`Math.min(1, maxPreviewH / height, 380 / width)`), or drag/resize math will be wrong whenever the preview is scaled down to fit the screen.

---

### Task 1: Data model, retire Minimal, expand formats, static Custom rendering

**Files:**
- Modify: `src/lib/types.ts`
- Create: `src/lib/fonts.ts`
- Create: `src/lib/color-utils.ts`
- Create: `src/lib/canvas-elements.ts`
- Modify: `src/lib/templates.ts`
- Modify: `src/app/layout.tsx`
- Delete: `src/components/templates/MinimalTemplate.tsx`
- Delete: `src/components/EditorControls.tsx`
- Create: `src/components/CanvasRenderer.tsx`
- Modify: `src/components/Card.tsx`
- Create: `src/components/editor/ui.tsx`
- Create: `src/components/editor/FormatPicker.tsx`
- Create: `src/components/editor/BackgroundControl.tsx`
- Create: `src/components/editor/ExportControls.tsx`
- Create: `src/components/editor/PresetControls.tsx`
- Create: `src/components/editor/CustomControls.tsx`
- Modify: `src/app/editor/page.tsx`

**Interfaces:**
- Produces (from `src/lib/types.ts`): `CardFormat` (5 members), `CARD_SIZES: Record<CardFormat, {width:number;height:number;label:string}>`, `FORMAT_ORDER: CardFormat[]`, `TemplateId` (6 members, no `'minimal'`), `TemplateProps { activity: WorkoutActivity; format: CardFormat }`, `ElementType`, `FontId`, `CanvasElement`, `CustomModeConfig { elements: CanvasElement[] }`, `PresetModeConfig { templateId: TemplateId }`, `EditorConfig { mode: 'custom'|'preset'; format: CardFormat; backgroundImage?: string; custom: CustomModeConfig; preset: PresetModeConfig }`.
- Produces (from `src/lib/canvas-elements.ts`): `ELEMENT_ORDER: ElementType[]`, `ELEMENT_LABELS: Record<ElementType,string>`, `STAT_ELEMENT_TYPES: ElementType[]`, `isStatElement(type): boolean`, `getStatValue(type, activity): {value,unit,label}|null`, `createDefaultElement(type, existingCount): CanvasElement`, `createDefaultLayout(hasRoute): CanvasElement[]`.
- Produces (from `src/lib/fonts.ts`): `FONT_ORDER: FontId[]`, `FONTS: Record<FontId,{label:string;cssVar:string}>`.
- Produces (from `src/lib/color-utils.ts`): `hexToRgba(hex, alpha): string`.
- Produces: `CanvasRenderer` (default export, props `{activity, format, elements}`), `Card` (unchanged export shape, now branches on `config.mode`).
- Produces (from `src/components/editor/*`): `FormatPicker { format, onChange }`, `BackgroundControl { backgroundImage, onChange }`, `ExportControls { onExport, exporting, hasBackgroundImage }`, `PresetControls { templateId, onChange, hasRoute }`, `CustomControls { config, onChange, hasRoute }` (this task's version — no selection yet), `ui.tsx` exports `Label`, `Toggle`.
- Consumes (later tasks build on this): all of the above, plus `TEMPLATE_ORDER` from `src/lib/templates.ts`.

- [ ] **Step 1: Rewrite `src/lib/types.ts`**

Full file:

```ts
export type SportType =
  | 'Run' | 'TrailRun' | 'Walk' | 'Hike'
  | 'Ride' | 'GravelRide' | 'MountainBikeRide' | 'VirtualRide' | 'EBikeRide'
  | 'Swim' | 'OpenWaterSwim'
  | 'Workout' | 'WeightTraining' | 'Yoga' | 'Crossfit'
  | 'Rowing' | 'Kayaking' | 'Skiing' | 'Snowboard'
  | 'Other'

export interface WorkoutActivity {
  id: string
  name: string
  sportType: SportType
  startDate: string
  distance: number // meters
  movingTime: number // seconds
  elapsedTime: number // seconds
  totalElevationGain: number // meters
  avgHeartRate?: number
  maxHeartRate?: number
  avgSpeed: number // m/s
  maxSpeed: number // m/s
  calories?: number
  avgCadence?: number
  avgWatts?: number
  source: 'strava' | 'garmin'
  latlng?: [number, number][]
  altitude?: number[]
}

export type CardFormat = 'story' | 'square' | 'post' | 'landscape' | 'pin'

export const CARD_SIZES: Record<CardFormat, { width: number; height: number; label: string }> = {
  story: { width: 390, height: 693, label: 'Story (9:16)' },
  square: { width: 400, height: 400, label: 'Square (1:1)' },
  post: { width: 400, height: 500, label: 'Post (4:5)' },
  landscape: { width: 693, height: 390, label: 'Landscape (16:9)' },
  pin: { width: 400, height: 600, label: 'Pin (2:3)' },
}

export const FORMAT_ORDER: CardFormat[] = ['story', 'square', 'post', 'landscape', 'pin']

export type TemplateId = 'boldHeadline' | 'receipt' | 'retroLcd' | 'editorialBanner' | 'iosWidget' | 'handDrawnRoute'

export interface TemplateProps {
  activity: WorkoutActivity
  format: CardFormat
}

export type ElementType =
  | 'distance' | 'time' | 'pace' | 'elevation' | 'heartRate'
  | 'calories' | 'cadence' | 'route' | 'nameDate'

export type FontId =
  | 'geistSans' | 'geistMono' | 'anton' | 'spaceMono' | 'playfair' | 'caveat' | 'bebasNeue' | 'oswald'

export interface CanvasElement {
  id: string
  type: ElementType
  xPct: number
  yPct: number
  widthPct: number
  heightPct: number
  zIndex: number
  font: FontId
  color: string
  chipColor?: string
  chipOpacity?: number
}

export interface CustomModeConfig {
  elements: CanvasElement[]
}

export interface PresetModeConfig {
  templateId: TemplateId
}

export interface EditorConfig {
  mode: 'custom' | 'preset'
  format: CardFormat
  backgroundImage?: string
  custom: CustomModeConfig
  preset: PresetModeConfig
}
```

This removes `ShowStats` entirely (only `MinimalTemplate`/`EditorControls` used it, both deleted in this task) and narrows `TemplateProps` to just `{activity, format}` (all 6 remaining preset templates already only destructure a subset of `{activity, format}`, so none of their code needs to change).

- [ ] **Step 2: Create `src/lib/fonts.ts`**

```ts
import type { FontId } from './types'

export const FONT_ORDER: FontId[] = [
  'geistSans', 'geistMono', 'anton', 'spaceMono', 'playfair', 'caveat', 'bebasNeue', 'oswald',
]

export const FONTS: Record<FontId, { label: string; cssVar: string }> = {
  geistSans: { label: 'Geist Sans', cssVar: 'var(--font-geist-sans)' },
  geistMono: { label: 'Geist Mono', cssVar: 'var(--font-geist-mono)' },
  anton: { label: 'Anton', cssVar: 'var(--font-anton)' },
  spaceMono: { label: 'Space Mono', cssVar: 'var(--font-space-mono)' },
  playfair: { label: 'Playfair Display', cssVar: 'var(--font-playfair)' },
  caveat: { label: 'Caveat', cssVar: 'var(--font-caveat)' },
  bebasNeue: { label: 'Bebas Neue', cssVar: 'var(--font-bebas-neue)' },
  oswald: { label: 'Oswald', cssVar: 'var(--font-oswald)' },
}
```

- [ ] **Step 3: Create `src/lib/color-utils.ts`**

```ts
export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const bigint = parseInt(full, 16)
  const r = (bigint >> 16) & 255
  const g = (bigint >> 8) & 255
  const b = bigint & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
```

- [ ] **Step 4: Create `src/lib/canvas-elements.ts`**

```ts
import type { CanvasElement, ElementType, FontId, WorkoutActivity } from './types'
import { formatDistance, formatTime, formatPace, getPaceLabel, getPaceUnit } from './format-stats'

export const ELEMENT_ORDER: ElementType[] = [
  'nameDate', 'distance', 'time', 'pace', 'elevation', 'heartRate', 'calories', 'cadence', 'route',
]

export const ELEMENT_LABELS: Record<ElementType, string> = {
  nameDate: 'Name & Date',
  distance: 'Distance',
  time: 'Time',
  pace: 'Pace / Speed',
  elevation: 'Elevation',
  heartRate: 'Heart Rate',
  calories: 'Calories',
  cadence: 'Cadence',
  route: 'Route Map',
}

export const STAT_ELEMENT_TYPES: ElementType[] = [
  'distance', 'time', 'pace', 'elevation', 'heartRate', 'calories', 'cadence',
]

export function isStatElement(type: ElementType): boolean {
  return (STAT_ELEMENT_TYPES as string[]).includes(type)
}

export interface StatValue {
  value: string
  unit: string
  label: string
}

export function getStatValue(type: ElementType, activity: WorkoutActivity): StatValue | null {
  switch (type) {
    case 'distance': {
      if (!activity.distance) return null
      const d = formatDistance(activity.distance)
      return { value: d.value, unit: d.unit, label: 'Distance' }
    }
    case 'time':
      return { value: formatTime(activity.movingTime), unit: '', label: 'Time' }
    case 'pace':
      if (!activity.avgSpeed) return null
      return {
        value: formatPace(activity.avgSpeed, activity.sportType),
        unit: getPaceUnit(activity.sportType),
        label: getPaceLabel(activity.sportType),
      }
    case 'elevation':
      if (!activity.totalElevationGain) return null
      return { value: `${Math.round(activity.totalElevationGain)}`, unit: 'm', label: 'Elevation' }
    case 'heartRate':
      if (!activity.avgHeartRate) return null
      return { value: String(activity.avgHeartRate), unit: 'bpm', label: 'Avg HR' }
    case 'calories':
      if (!activity.calories) return null
      return { value: String(activity.calories), unit: 'kcal', label: 'Calories' }
    case 'cadence':
      if (!activity.avgCadence) return null
      return { value: String(activity.avgCadence), unit: 'rpm', label: 'Cadence' }
    default:
      return null
  }
}

const DEFAULT_TEXT_COLOR = '#ffffff'
const DEFAULT_CHIP_COLOR = '#000000'
const DEFAULT_CHIP_OPACITY = 0.4
const DEFAULT_FONT: FontId = 'geistSans'

export function createDefaultElement(type: ElementType, existingCount: number): CanvasElement {
  const stagger = (existingCount % 5) * 3
  const base = {
    id: type,
    type,
    zIndex: existingCount + 1,
    font: DEFAULT_FONT,
    color: DEFAULT_TEXT_COLOR,
  }

  if (type === 'nameDate') {
    return { ...base, xPct: 6, yPct: 4 + stagger, widthPct: 88, heightPct: 7 }
  }
  if (type === 'route') {
    return { ...base, xPct: 6, yPct: 14 + stagger, widthPct: 88, heightPct: 26 }
  }
  return {
    ...base,
    xPct: 8 + stagger,
    yPct: 30 + stagger,
    widthPct: 42,
    heightPct: 10,
    chipColor: DEFAULT_CHIP_COLOR,
    chipOpacity: DEFAULT_CHIP_OPACITY,
  }
}

export function createDefaultLayout(hasRoute: boolean): CanvasElement[] {
  const elements: CanvasElement[] = [
    { id: 'nameDate', type: 'nameDate', xPct: 6, yPct: 4, widthPct: 88, heightPct: 7, zIndex: 1, font: DEFAULT_FONT, color: DEFAULT_TEXT_COLOR },
  ]

  let statsTop = 16
  if (hasRoute) {
    elements.push({ id: 'route', type: 'route', xPct: 6, yPct: 13, widthPct: 88, heightPct: 26, zIndex: 2, font: DEFAULT_FONT, color: '#FF6B35' })
    statsTop = 42
  }

  elements.push(
    { id: 'distance', type: 'distance', xPct: 6, yPct: statsTop, widthPct: 60, heightPct: 12, zIndex: 3, font: DEFAULT_FONT, color: DEFAULT_TEXT_COLOR, chipColor: DEFAULT_CHIP_COLOR, chipOpacity: 0 },
    { id: 'time', type: 'time', xPct: 6, yPct: statsTop + 14, widthPct: 42, heightPct: 9, zIndex: 4, font: DEFAULT_FONT, color: DEFAULT_TEXT_COLOR, chipColor: DEFAULT_CHIP_COLOR, chipOpacity: DEFAULT_CHIP_OPACITY },
    { id: 'pace', type: 'pace', xPct: 52, yPct: statsTop + 14, widthPct: 42, heightPct: 9, zIndex: 5, font: DEFAULT_FONT, color: DEFAULT_TEXT_COLOR, chipColor: DEFAULT_CHIP_COLOR, chipOpacity: DEFAULT_CHIP_OPACITY },
    { id: 'elevation', type: 'elevation', xPct: 6, yPct: statsTop + 25, widthPct: 42, heightPct: 9, zIndex: 6, font: DEFAULT_FONT, color: DEFAULT_TEXT_COLOR, chipColor: DEFAULT_CHIP_COLOR, chipOpacity: DEFAULT_CHIP_OPACITY },
    { id: 'heartRate', type: 'heartRate', xPct: 52, yPct: statsTop + 25, widthPct: 42, heightPct: 9, zIndex: 7, font: DEFAULT_FONT, color: DEFAULT_TEXT_COLOR, chipColor: DEFAULT_CHIP_COLOR, chipOpacity: DEFAULT_CHIP_OPACITY },
  )

  return elements
}
```

`distance` defaults to `chipOpacity: 0` (invisible chip background) so it reads as a bare hero number out of the box, exactly like the old Minimal template — the user can raise its opacity later via the styling panel (Task 3) if they want it boxed like the other stats.

- [ ] **Step 5: Update `src/lib/templates.ts`**

Full file:

```ts
import type { ComponentType } from 'react'
import type { TemplateId, TemplateProps } from './types'
import BoldHeadlineTemplate from '@/components/templates/BoldHeadlineTemplate'
import ReceiptTemplate from '@/components/templates/ReceiptTemplate'
import RetroLcdTemplate from '@/components/templates/RetroLcdTemplate'
import EditorialBannerTemplate from '@/components/templates/EditorialBannerTemplate'
import IosWidgetTemplate from '@/components/templates/IosWidgetTemplate'
import HandDrawnRouteTemplate from '@/components/templates/HandDrawnRouteTemplate'

export interface TemplateDefinition {
  id: TemplateId
  label: string
  previewSwatch: { background: string; color: string }
  component: ComponentType<TemplateProps>
}

export const TEMPLATES: Record<TemplateId, TemplateDefinition> = {
  boldHeadline: { id: 'boldHeadline', label: 'Bold Headline', previewSwatch: { background: '#000000', color: '#ffffff' }, component: BoldHeadlineTemplate },
  receipt: { id: 'receipt', label: 'Receipt', previewSwatch: { background: '#fdfdfa', color: '#1a1a1a' }, component: ReceiptTemplate },
  retroLcd: { id: 'retroLcd', label: 'Retro LCD', previewSwatch: { background: '#f4c430', color: '#1a1a1a' }, component: RetroLcdTemplate },
  editorialBanner: { id: 'editorialBanner', label: 'Editorial', previewSwatch: { background: '#c1440e', color: '#ffffff' }, component: EditorialBannerTemplate },
  iosWidget: { id: 'iosWidget', label: 'iOS Widget', previewSwatch: { background: '#141414', color: '#ffffff' }, component: IosWidgetTemplate },
  handDrawnRoute: { id: 'handDrawnRoute', label: 'Hand-drawn Route', previewSwatch: { background: '#2a2a2a', color: '#ffffff' }, component: HandDrawnRouteTemplate },
}

export const TEMPLATE_ORDER: TemplateId[] = ['boldHeadline', 'receipt', 'retroLcd', 'editorialBanner', 'iosWidget', 'handDrawnRoute']
```

- [ ] **Step 6: Add Bebas Neue and Oswald in `src/app/layout.tsx`**

Full file:

```tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono, Anton, Space_Mono, Playfair_Display, Caveat, Bebas_Neue, Oswald } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  weight: ["400", "700"],
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  weight: ["400", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  weight: ["400", "700"],
  subsets: ["latin"],
});

const bebasNeue = Bebas_Neue({
  variable: "--font-bebas-neue",
  weight: "400",
  subsets: ["latin"],
});

const oswald = Oswald({
  variable: "--font-oswald",
  weight: ["400", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Workout Stats",
  description: "Turn your workouts into shareable content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${anton.variable} ${spaceMono.variable} ${playfair.variable} ${caveat.variable} ${bebasNeue.variable} ${oswald.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
```

- [ ] **Step 7: Delete `src/components/templates/MinimalTemplate.tsx`**

```bash
git rm src/components/templates/MinimalTemplate.tsx
```

- [ ] **Step 8: Create `src/components/CanvasRenderer.tsx`**

```tsx
'use client'

import type { WorkoutActivity, CardFormat, CanvasElement } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import { FONTS } from '@/lib/fonts'
import { getStatValue } from '@/lib/canvas-elements'
import { getSportIcon, getSportLabel } from '@/lib/sport-utils'
import { hexToRgba } from '@/lib/color-utils'
import RouteMap from './RouteMap'

interface Props {
  activity: WorkoutActivity
  format: CardFormat
  elements: CanvasElement[]
}

export default function CanvasRenderer({ activity, format, elements }: Props) {
  const { width, height } = CARD_SIZES[format]

  return (
    <>
      {elements.map((el) => {
        const widthPx = (el.widthPct / 100) * width
        const heightPx = (el.heightPct / 100) * height
        const wrapperStyle: React.CSSProperties = {
          position: 'absolute',
          left: `${el.xPct}%`,
          top: `${el.yPct}%`,
          width: `${el.widthPct}%`,
          height: `${el.heightPct}%`,
          zIndex: el.zIndex,
          fontFamily: FONTS[el.font].cssVar,
          color: el.color,
        }

        if (el.type === 'route') {
          if (!activity.latlng || activity.latlng.length === 0) return null
          return (
            <div key={el.id} style={wrapperStyle}>
              <RouteMap latlng={activity.latlng} color={el.color} width={widthPx} height={heightPx} />
            </div>
          )
        }

        if (el.type === 'nameDate') {
          const dateLabel = new Date(activity.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
          return (
            <div
              key={el.id}
              style={{
                ...wrapperStyle,
                display: 'flex',
                alignItems: 'center',
                gap: Math.max(6, heightPx * 0.15),
                textShadow: '0 2px 10px rgba(0,0,0,0.5)',
              }}
            >
              <span style={{ fontSize: Math.max(16, heightPx * 0.55), lineHeight: 1, flexShrink: 0 }}>
                {getSportIcon(activity.sportType)}
              </span>
              <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                <div style={{ fontSize: Math.max(9, heightPx * 0.22), fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.85, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {getSportLabel(activity.sportType)}
                </div>
                <div style={{ fontSize: Math.max(11, heightPx * 0.32), fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {activity.name} · {dateLabel}
                </div>
              </div>
            </div>
          )
        }

        const stat = getStatValue(el.type, activity)
        if (!stat) return null
        const valueFontSize = Math.max(12, Math.min(heightPx * 0.4, widthPx * 0.2))
        const labelFontSize = Math.max(8, valueFontSize * 0.3)
        return (
          <div
            key={el.id}
            style={{
              ...wrapperStyle,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              padding: '4% 6%',
              boxSizing: 'border-box',
              borderRadius: 12,
              background: hexToRgba(el.chipColor ?? '#000000', el.chipOpacity ?? 0.4),
              textShadow: '0 2px 10px rgba(0,0,0,0.5)',
            }}
          >
            <div style={{ fontSize: valueFontSize, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1 }}>
              {stat.value}
              {stat.unit && <span style={{ fontSize: valueFontSize * 0.4, marginLeft: 3, opacity: 0.7, fontWeight: 500 }}>{stat.unit}</span>}
            </div>
            <div style={{ fontSize: labelFontSize, opacity: 0.75, marginTop: Math.max(2, labelFontSize * 0.3), textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
              {stat.label}
            </div>
          </div>
        )
      })}
    </>
  )
}
```

- [ ] **Step 9: Update `src/components/Card.tsx`**

Full file:

```tsx
'use client'

import { forwardRef } from 'react'
import type { WorkoutActivity, EditorConfig } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import { TEMPLATES } from '@/lib/templates'
import CanvasRenderer from './CanvasRenderer'

export { CARD_SIZES }

interface Props {
  activity: WorkoutActivity
  config: EditorConfig
}

const Card = forwardRef<HTMLDivElement, Props>(({ activity, config }, ref) => {
  const { format, backgroundImage, mode } = config
  const { width, height } = CARD_SIZES[format]
  const Template = mode === 'preset' ? TEMPLATES[config.preset.templateId].component : null

  const containerStyle: React.CSSProperties = {
    width,
    height,
    position: 'relative',
    overflow: 'hidden',
    flexShrink: 0,
  }

  if (backgroundImage) {
    containerStyle.backgroundImage = `url(${backgroundImage})`
    containerStyle.backgroundSize = 'cover'
    containerStyle.backgroundPosition = 'center'
  }

  return (
    <div ref={ref} id="stats-card" style={containerStyle}>
      {backgroundImage && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to bottom, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.65) 100%)',
          }}
        />
      )}
      <div style={{ position: 'relative', zIndex: 1, width: '100%', height: '100%' }}>
        {Template ? (
          <Template activity={activity} format={format} />
        ) : (
          <CanvasRenderer activity={activity} format={format} elements={config.custom.elements} />
        )}
      </div>
    </div>
  )
})

Card.displayName = 'Card'
export default Card
```

- [ ] **Step 10: Create `src/components/editor/ui.tsx`**

```tsx
export function Label({ children }: { children: React.ReactNode }) {
  return <div className="text-xs font-semibold text-white/40 uppercase tracking-widest">{children}</div>
}

export function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`relative w-9 h-5 rounded-full transition-colors ${checked ? 'bg-orange-500' : 'bg-white/15'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : 'translate-x-0'}`}
      />
    </button>
  )
}
```

- [ ] **Step 11: Create `src/components/editor/FormatPicker.tsx`**

```tsx
'use client'

import type { CardFormat } from '@/lib/types'
import { CARD_SIZES, FORMAT_ORDER } from '@/lib/types'
import { Label } from './ui'

interface Props {
  format: CardFormat
  onChange: (format: CardFormat) => void
}

export default function FormatPicker({ format, onChange }: Props) {
  return (
    <section>
      <Label>Format</Label>
      <div className="flex gap-2 mt-2 overflow-x-auto pb-1">
        {FORMAT_ORDER.map((f) => (
          <button
            key={f}
            onClick={() => onChange(f)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-all ${
              format === f
                ? 'bg-orange-500 border-orange-500 text-white'
                : 'border-white/10 text-white/60 hover:border-white/30'
            }`}
          >
            {CARD_SIZES[f].label}
          </button>
        ))}
      </div>
    </section>
  )
}
```

- [ ] **Step 12: Create `src/components/editor/BackgroundControl.tsx`**

```tsx
'use client'

import { useRef } from 'react'
import { Label } from './ui'

interface Props {
  backgroundImage?: string
  onChange: (backgroundImage: string | undefined) => void
}

export default function BackgroundControl({ backgroundImage, onChange }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      onChange(ev.target?.result as string)
    }
    reader.readAsDataURL(file)
  }

  return (
    <section>
      <Label>Background</Label>
      <div className="flex gap-2 mt-2">
        <button
          onClick={() => fileRef.current?.click()}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
            backgroundImage
              ? 'bg-orange-500 border-orange-500 text-white'
              : 'border-white/10 text-white/60 hover:border-white/30'
          }`}
        >
          {backgroundImage ? 'Change Photo' : 'Upload Photo'}
        </button>
      </div>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
      {backgroundImage ? (
        <button
          onClick={() => onChange(undefined)}
          className="mt-1.5 text-xs text-white/40 hover:text-white/70 transition-colors"
        >
          Remove photo (back to transparent)
        </button>
      ) : (
        <p className="mt-1.5 text-xs text-white/30">
          Transparent by default — upload a photo to preview it composited.
        </p>
      )}
    </section>
  )
}
```

- [ ] **Step 13: Create `src/components/editor/ExportControls.tsx`**

```tsx
'use client'

interface Props {
  onExport: (transparent: boolean) => void
  exporting: boolean
  hasBackgroundImage: boolean
}

export default function ExportControls({ onExport, exporting, hasBackgroundImage }: Props) {
  return (
    <section className="flex flex-col gap-2 pt-2 border-t border-white/10">
      <button
        onClick={() => onExport(false)}
        disabled={exporting || !hasBackgroundImage}
        title={!hasBackgroundImage ? 'Upload a photo first to export a composited JPG' : undefined}
        className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-bold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {exporting ? 'Exporting…' : 'Download JPG (with your photo)'}
      </button>
      <button
        onClick={() => onExport(true)}
        disabled={exporting}
        className="w-full py-2.5 rounded-xl border border-white/20 hover:border-white/40 text-white/80 hover:text-white font-semibold text-sm transition-all disabled:opacity-50"
      >
        Download Transparent PNG
      </button>
      <p className="text-xs text-white/30 text-center leading-relaxed">
        Transparent PNG = overlay on your own content in TikTok / Instagram
      </p>
    </section>
  )
}
```

- [ ] **Step 14: Create `src/components/editor/PresetControls.tsx`**

```tsx
'use client'

import type { TemplateId } from '@/lib/types'
import { TEMPLATES, TEMPLATE_ORDER } from '@/lib/templates'
import { Label } from './ui'

interface Props {
  templateId: TemplateId
  onChange: (templateId: TemplateId) => void
  hasRoute: boolean
}

export default function PresetControls({ templateId, onChange, hasRoute }: Props) {
  return (
    <section>
      <Label>Template</Label>
      <div className="grid grid-cols-2 gap-2 mt-2">
        {TEMPLATE_ORDER.map((id) => {
          const tpl = TEMPLATES[id]
          const disabled = id === 'handDrawnRoute' && !hasRoute
          return (
            <button
              key={id}
              onClick={() => !disabled && onChange(id)}
              disabled={disabled}
              title={disabled ? 'This activity has no GPS route data' : undefined}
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

- [ ] **Step 15: Create `src/components/editor/CustomControls.tsx`**

```tsx
'use client'

import type { CustomModeConfig, ElementType } from '@/lib/types'
import { ELEMENT_ORDER, ELEMENT_LABELS, createDefaultElement } from '@/lib/canvas-elements'
import { Label, Toggle } from './ui'

interface Props {
  config: CustomModeConfig
  onChange: (config: CustomModeConfig) => void
  hasRoute: boolean
}

export default function CustomControls({ config, onChange, hasRoute }: Props) {
  function isOn(type: ElementType) {
    return config.elements.some((el) => el.type === type)
  }

  function toggle(type: ElementType) {
    if (isOn(type)) {
      onChange({ elements: config.elements.filter((el) => el.type !== type) })
    } else {
      const el = createDefaultElement(type, config.elements.length)
      onChange({ elements: [...config.elements, el] })
    }
  }

  return (
    <div className="flex flex-col gap-5 text-sm">
      <section>
        <Label>Elements</Label>
        <div className="flex flex-col gap-2 mt-2">
          {ELEMENT_ORDER.map((type) => {
            const disabled = type === 'route' && !hasRoute
            return (
              <label
                key={type}
                className={`flex items-center justify-between ${disabled ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer group'}`}
              >
                <span className="text-white/70 group-hover:text-white transition-colors">{ELEMENT_LABELS[type]}</span>
                <Toggle checked={isOn(type)} onChange={() => !disabled && toggle(type)} />
              </label>
            )
          })}
        </div>
      </section>
    </div>
  )
}
```

- [ ] **Step 16: Delete `src/components/EditorControls.tsx`**

```bash
git rm src/components/EditorControls.tsx
```

- [ ] **Step 17: Rewrite `src/app/editor/page.tsx`**

Full file:

```tsx
'use client'

import { useEffect, useRef, useState, useCallback, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import type { WorkoutActivity, EditorConfig } from '@/lib/types'
import Card, { CARD_SIZES } from '@/components/Card'
import FormatPicker from '@/components/editor/FormatPicker'
import BackgroundControl from '@/components/editor/BackgroundControl'
import ExportControls from '@/components/editor/ExportControls'
import PresetControls from '@/components/editor/PresetControls'
import CustomControls from '@/components/editor/CustomControls'
import { TEMPLATE_ORDER } from '@/lib/templates'
import { createDefaultLayout } from '@/lib/canvas-elements'

const LOADING_CONFIG: EditorConfig = {
  mode: 'custom',
  format: 'story',
  custom: { elements: [] },
  preset: { templateId: TEMPLATE_ORDER[0] },
}

function getDefaultConfig(activity: WorkoutActivity): EditorConfig {
  const hasRoute = !!activity.latlng?.length
  return {
    mode: 'custom',
    format: 'story',
    custom: { elements: createDefaultLayout(hasRoute) },
    preset: { templateId: TEMPLATE_ORDER[0] },
  }
}

function EditorContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const source = searchParams.get('source')
  const id = searchParams.get('id')

  const [activity, setActivity] = useState<WorkoutActivity | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [config, setConfig] = useState<EditorConfig>(LOADING_CONFIG)
  const [exporting, setExporting] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!source || !id) {
      setError('Missing activity parameters.')
      setLoading(false)
      return
    }

    function applyActivity(data: WorkoutActivity) {
      setActivity(data)
      setConfig(getDefaultConfig(data))
    }

    if (source === 'garmin') {
      const stored = localStorage.getItem(`garmin_activity_${id}`)
      if (!stored) {
        setError('Activity not found. Please re-upload your FIT file.')
        setLoading(false)
        return
      }
      applyActivity(JSON.parse(stored))
      setLoading(false)
    } else if (source === 'strava-import') {
      const stored = localStorage.getItem(`strava_import_activity_${id}`)
      if (!stored) {
        setError('Activity not found. Please re-upload your TCX file.')
        setLoading(false)
        return
      }
      applyActivity(JSON.parse(stored))
      setLoading(false)
    } else if (source === 'strava') {
      fetch(`/api/strava/activity/${id}`)
        .then((r) => {
          if (r.status === 401) throw new Error('not_authenticated')
          if (!r.ok) throw new Error('fetch_failed')
          return r.json()
        })
        .then((data) => {
          if (data.error) throw new Error(data.error)
          applyActivity(data)
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false))
    } else {
      setError('Unknown source.')
      setLoading(false)
    }
  }, [source, id])

  const handleExport = useCallback(async (transparent: boolean) => {
    if (!cardRef.current || !activity) return
    setExporting(true)
    try {
      const { toPng, toJpeg } = await import('html-to-image')
      const { width, height } = CARD_SIZES[config.format]

      const dataUrl = transparent
        ? await toPng(cardRef.current, {
            pixelRatio: 3,
            width,
            height,
            backgroundColor: undefined,
          })
        : await toJpeg(cardRef.current, {
            quality: 0.96,
            pixelRatio: 3,
            width,
            height,
          })

      const link = document.createElement('a')
      link.download = `workout-${activity.id}.${transparent ? 'png' : 'jpg'}`
      link.href = dataUrl
      link.click()
    } catch (e) {
      console.error('Export error:', e)
      alert('Export failed. Please try again.')
    } finally {
      setExporting(false)
    }
  }, [activity, config.format])

  if (loading) {
    return (
      <Screen>
        <div className="flex flex-col items-center gap-3 text-white/40">
          <div className="w-8 h-8 border-2 border-white/20 border-t-orange-500 rounded-full animate-spin" />
          <span className="text-sm">Loading activity…</span>
        </div>
      </Screen>
    )
  }

  if (error === 'not_authenticated') {
    return (
      <Screen>
        <div className="text-center">
          <p className="text-white/50 mb-4">Session expired. Please reconnect Strava.</p>
          <a href="/api/strava/auth" className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-bold text-sm transition-all">
            Reconnect Strava
          </a>
        </div>
      </Screen>
    )
  }

  if (error || !activity) {
    return (
      <Screen>
        <div className="text-center text-red-400 text-sm">
          {error ?? 'Activity not found.'}{' '}
          <Link href="/" className="underline text-white/60">Go back</Link>
        </div>
      </Screen>
    )
  }

  const { width, height } = CARD_SIZES[config.format]
  const maxPreviewH = 600
  const scale = Math.min(1, maxPreviewH / height, 380 / width)

  const hasRoute = !!activity?.latlng?.length
  const effectiveTemplateId =
    !hasRoute && config.preset.templateId === 'handDrawnRoute' ? TEMPLATE_ORDER[0] : config.preset.templateId
  const effectiveConfig: EditorConfig =
    config.mode === 'preset' ? { ...config, preset: { templateId: effectiveTemplateId } } : config

  return (
    <main className="min-h-screen bg-[#0e0e0e] text-white flex flex-col">
      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-white/8 flex-shrink-0">
        <Link
          href={source === 'strava' ? '/activities' : source === 'strava-import' ? '/strava' : '/garmin'}
          className="text-white/40 hover:text-white transition-colors text-sm"
        >
          ← Back
        </Link>
        <h1 className="font-bold truncate flex-1 text-sm">{activity.name}</h1>
      </div>

      {/* Main layout */}
      <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
        {/* Preview */}
        <div className="flex-1 flex items-center justify-center p-6 bg-[#0e0e0e]"
          style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, #1a1a1a 0%, #0e0e0e 70%)' }}
        >
          {!config.backgroundImage && (
            <div
              className="absolute"
              style={{
                width: width * scale,
                height: height * scale,
                backgroundImage: 'linear-gradient(45deg, #333 25%, transparent 25%), linear-gradient(-45deg, #333 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #333 75%), linear-gradient(-45deg, transparent 75%, #333 75%)',
                backgroundSize: '16px 16px',
                backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                borderRadius: 12,
              }}
            />
          )}
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: 'center center',
              position: 'relative',
              borderRadius: 16,
              overflow: 'hidden',
              boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
            }}
          >
            <Card ref={cardRef} activity={activity} config={effectiveConfig} />
          </div>
        </div>

        {/* Controls sidebar */}
        <div className="w-full lg:w-72 xl:w-80 bg-[#161616] border-t lg:border-t-0 lg:border-l border-white/8 overflow-y-auto p-5 flex flex-col gap-5 flex-shrink-0">
          <FormatPicker format={config.format} onChange={(format) => setConfig({ ...config, format })} />

          <div className="flex gap-2 p-1 bg-white/5 rounded-xl">
            <TabButton active={config.mode === 'custom'} onClick={() => setConfig({ ...config, mode: 'custom' })}>
              Custom
            </TabButton>
            <TabButton active={config.mode === 'preset'} onClick={() => setConfig({ ...config, mode: 'preset' })}>
              Presets
            </TabButton>
          </div>

          {config.mode === 'custom' ? (
            <CustomControls
              config={config.custom}
              onChange={(custom) => setConfig({ ...config, custom })}
              hasRoute={hasRoute}
            />
          ) : (
            <PresetControls
              templateId={effectiveTemplateId}
              onChange={(templateId) => setConfig({ ...config, preset: { templateId } })}
              hasRoute={hasRoute}
            />
          )}

          <BackgroundControl
            backgroundImage={config.backgroundImage}
            onChange={(backgroundImage) => setConfig({ ...config, backgroundImage })}
          />

          <ExportControls onExport={handleExport} exporting={exporting} hasBackgroundImage={!!config.backgroundImage} />
        </div>
      </div>
    </main>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
        active ? 'bg-orange-500 text-white' : 'text-white/50 hover:text-white'
      }`}
    >
      {children}
    </button>
  )
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#0e0e0e] flex items-center justify-center">
      {children}
    </main>
  )
}

export default function EditorPage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen bg-[#0e0e0e] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white/20 border-t-orange-500 rounded-full animate-spin" />
      </main>
    }>
      <EditorContent />
    </Suspense>
  )
}
```

The `position: 'relative'` on the scaled preview wrapper is added now (unused until Task 2) so Task 2's diff is small.

- [ ] **Step 18: Verify**

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Expected: all clean (lint shows only the 3 pre-existing baseline issues). Then `npm run dev`, open an activity: confirm it lands on the Custom tab with a pre-populated layout (name/date header, distance, time, pace, elevation, heart rate — route too if the activity has GPS) rendered at fixed default positions (not yet draggable — that's Task 2). Toggle elements on/off in the sidebar and confirm they appear/disappear. Switch to Presets and confirm the gallery shows exactly 6 templates (no Minimal) and still works as before. Switch through all 5 formats on both tabs and confirm nothing crashes. Confirm Background upload/remove and both export buttons still work.

- [ ] **Step 19: Commit**

```bash
git add -A
git commit -m "Add Custom canvas data model, retire Minimal, expand to 5 formats"
```

---

### Task 2: Drag, resize, and select on the Custom canvas

**Files:**
- Modify: `package.json` (add `react-rnd`)
- Create: `src/components/CanvasEditor.tsx`
- Modify: `src/app/editor/page.tsx`
- Modify: `src/components/editor/CustomControls.tsx`

**Interfaces:**
- Consumes: `CanvasElement`, `CardFormat`, `CARD_SIZES` (Task 1); `ELEMENT_LABELS` (Task 1).
- Produces: `CanvasEditor` (default export, props `{format, elements, selectedId, onSelect, onChange, scale}`); `CustomControls` gains `selectedId: string | null` and `onSelect: (id: string | null) => void` props (element rows become clickable to select when on).

- [ ] **Step 1: Install `react-rnd`**

```bash
npm install react-rnd --legacy-peer-deps
```

`react-rnd`'s published peer-dependency range predates React 19, so `npm install` without `--legacy-peer-deps` will likely fail with an `ERESOLVE` conflict on this repo's React 19.2.4 — that's expected, not a sign anything is wrong. Confirm afterward that `"react-rnd"` appears under `dependencies` in `package.json` and `node_modules/react-rnd` exists.

- [ ] **Step 2: Create `src/components/CanvasEditor.tsx`**

```tsx
'use client'

import { Rnd } from 'react-rnd'
import type { CanvasElement, CardFormat } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import { ELEMENT_LABELS } from '@/lib/canvas-elements'

interface Props {
  format: CardFormat
  elements: CanvasElement[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onChange: (elements: CanvasElement[]) => void
  scale: number
}

export default function CanvasEditor({ format, elements, selectedId, onSelect, onChange, scale }: Props) {
  const { width, height } = CARD_SIZES[format]

  function updateElement(id: string, patch: Partial<CanvasElement>) {
    onChange(elements.map((el) => (el.id === id ? { ...el, ...patch } : el)))
  }

  return (
    <div
      style={{ position: 'absolute', top: 0, left: 0, width, height }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onSelect(null)
      }}
    >
      {elements.map((el) => {
        const isSelected = el.id === selectedId
        return (
          <Rnd
            key={el.id}
            scale={scale}
            bounds="parent"
            size={{ width: (el.widthPct / 100) * width, height: (el.heightPct / 100) * height }}
            position={{ x: (el.xPct / 100) * width, y: (el.yPct / 100) * height }}
            style={{ zIndex: el.zIndex }}
            onDragStart={() => onSelect(el.id)}
            onResizeStart={() => onSelect(el.id)}
            onDragStop={(_e, d) => {
              updateElement(el.id, {
                xPct: (d.x / width) * 100,
                yPct: (d.y / height) * 100,
              })
            }}
            onResizeStop={(_e, _dir, ref, _delta, position) => {
              updateElement(el.id, {
                widthPct: (ref.offsetWidth / width) * 100,
                heightPct: (ref.offsetHeight / height) * 100,
                xPct: (position.x / width) * 100,
                yPct: (position.y / height) * 100,
              })
            }}
          >
            <div
              onClick={(e) => {
                e.stopPropagation()
                onSelect(el.id)
              }}
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                boxSizing: 'border-box',
                border: isSelected ? '2px solid #FF6B35' : '1px dashed rgba(255,255,255,0.35)',
                borderRadius: 4,
                cursor: 'move',
              }}
            >
              {isSelected && (
                <span
                  style={{
                    position: 'absolute',
                    top: -20,
                    left: 0,
                    fontSize: 10,
                    fontWeight: 700,
                    color: '#FF6B35',
                    background: '#0e0e0e',
                    padding: '2px 6px',
                    borderRadius: 4,
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                  }}
                >
                  {ELEMENT_LABELS[el.type]}
                </span>
              )}
            </div>
          </Rnd>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 3: Wire selection state and the overlay into `src/app/editor/page.tsx`**

Add the import and state, near the other imports/state in `EditorContent`:

```tsx
import CanvasEditor from '@/components/CanvasEditor'
```

```tsx
  const [selectedId, setSelectedId] = useState<string | null>(null)
```

Replace the preview's scaled wrapper `<div>` contents — change:

```tsx
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: 'center center',
              position: 'relative',
              borderRadius: 16,
              overflow: 'hidden',
              boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
            }}
          >
            <Card ref={cardRef} activity={activity} config={effectiveConfig} />
          </div>
```

to:

```tsx
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: 'center center',
              position: 'relative',
              borderRadius: 16,
              overflow: 'hidden',
              boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
            }}
          >
            <Card ref={cardRef} activity={activity} config={effectiveConfig} />
            {config.mode === 'custom' && (
              <CanvasEditor
                format={config.format}
                elements={config.custom.elements}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onChange={(elements) => setConfig({ ...config, custom: { elements } })}
                scale={scale}
              />
            )}
          </div>
```

Update the `<CustomControls>` call to pass selection through:

```tsx
            <CustomControls
              config={config.custom}
              onChange={(custom) => setConfig({ ...config, custom })}
              hasRoute={hasRoute}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
```

- [ ] **Step 4: Add selection wiring to `src/components/editor/CustomControls.tsx`**

Replace the `Props` interface and function signature:

```tsx
interface Props {
  config: CustomModeConfig
  onChange: (config: CustomModeConfig) => void
  hasRoute: boolean
  selectedId: string | null
  onSelect: (id: string | null) => void
}

export default function CustomControls({ config, onChange, hasRoute, selectedId, onSelect }: Props) {
```

Replace the `toggle` function so switching an element off clears the selection, and switching one on selects it:

```tsx
  function toggle(type: ElementType) {
    if (isOn(type)) {
      onChange({ elements: config.elements.filter((el) => el.type !== type) })
      if (selectedId === type) onSelect(null)
    } else {
      const el = createDefaultElement(type, config.elements.length)
      onChange({ elements: [...config.elements, el] })
      onSelect(el.id)
    }
  }
```

Replace the element row markup so an active element's label is clickable to select it, and highlights when selected:

```tsx
          {ELEMENT_ORDER.map((type) => {
            const disabled = type === 'route' && !hasRoute
            const active = isOn(type)
            return (
              <div key={type} className="flex items-center justify-between">
                <button
                  onClick={() => active && onSelect(type)}
                  disabled={!active}
                  className={`text-left flex-1 text-sm ${disabled ? 'opacity-30 cursor-not-allowed' : ''} ${
                    !active ? 'text-white/40' : selectedId === type ? 'text-orange-400' : 'text-white/70 hover:text-white cursor-pointer'
                  }`}
                >
                  {ELEMENT_LABELS[type]}
                </button>
                <Toggle checked={active} onChange={() => !disabled && toggle(type)} />
              </div>
            )
          })}
```

(This replaces the previous `<label>`-wrapped row; the `<section>`/`<Label>Elements</Label>`/wrapping `<div>` around the `.map()` stay as they were.)

- [ ] **Step 5: Verify**

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Then `npm run dev`: on the Custom tab, drag each element type to a new spot and confirm the real content underneath (the base `Card`/`CanvasRenderer` layer) visually moves with it — not just an empty outline. Resize an element from a corner and an edge handle and confirm it scales. Click an element to select it (orange border + floating label) and click empty canvas space to deselect. Confirm dragging/resizing still works correctly after switching to a smaller-scaled preview (e.g. shrink the browser window so `scale < 1`) — this exercises the `scale` prop compensation. Confirm exporting (both buttons) still produces a clean image with no drag handles/borders baked in — the overlay is a separate DOM layer never passed to `cardRef`.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "Add react-rnd drag/resize/select overlay for Custom canvas"
```

---

### Task 3: Styling panel (font, color, chip) and layering

**Files:**
- Modify: `src/components/editor/CustomControls.tsx`

**Interfaces:**
- Consumes: `FONT_ORDER`, `FONTS` (Task 1); `isStatElement` (Task 1); `FontId`, `CanvasElement` (Task 1).
- Produces: no new exports — `CustomControls`'s props are unchanged from Task 2; this task only adds UI/behavior inside it.

- [ ] **Step 1: Add the styling panel and layering controls**

Replace the full contents of `src/components/editor/CustomControls.tsx`:

```tsx
'use client'

import type { CustomModeConfig, ElementType, CanvasElement, FontId } from '@/lib/types'
import { ELEMENT_ORDER, ELEMENT_LABELS, createDefaultElement, isStatElement } from '@/lib/canvas-elements'
import { FONT_ORDER, FONTS } from '@/lib/fonts'
import { Label, Toggle } from './ui'

interface Props {
  config: CustomModeConfig
  onChange: (config: CustomModeConfig) => void
  hasRoute: boolean
  selectedId: string | null
  onSelect: (id: string | null) => void
}

export default function CustomControls({ config, onChange, hasRoute, selectedId, onSelect }: Props) {
  const selected = config.elements.find((el) => el.id === selectedId) ?? null

  function isOn(type: ElementType) {
    return config.elements.some((el) => el.type === type)
  }

  function toggle(type: ElementType) {
    if (isOn(type)) {
      onChange({ elements: config.elements.filter((el) => el.type !== type) })
      if (selectedId === type) onSelect(null)
    } else {
      const el = createDefaultElement(type, config.elements.length)
      onChange({ elements: [...config.elements, el] })
      onSelect(el.id)
    }
  }

  function updateSelected(patch: Partial<CanvasElement>) {
    if (!selected) return
    onChange({
      elements: config.elements.map((el) => (el.id === selected.id ? { ...el, ...patch } : el)),
    })
  }

  function bringToFront() {
    if (!selected) return
    const maxZ = Math.max(0, ...config.elements.map((el) => el.zIndex))
    updateSelected({ zIndex: maxZ + 1 })
  }

  function sendToBack() {
    if (!selected) return
    const minZ = Math.min(0, ...config.elements.map((el) => el.zIndex))
    updateSelected({ zIndex: minZ - 1 })
  }

  return (
    <div className="flex flex-col gap-5 text-sm">
      <section>
        <Label>Elements</Label>
        <div className="flex flex-col gap-2 mt-2">
          {ELEMENT_ORDER.map((type) => {
            const disabled = type === 'route' && !hasRoute
            const active = isOn(type)
            return (
              <div key={type} className="flex items-center justify-between">
                <button
                  onClick={() => active && onSelect(type)}
                  disabled={!active}
                  className={`text-left flex-1 text-sm ${disabled ? 'opacity-30 cursor-not-allowed' : ''} ${
                    !active ? 'text-white/40' : selectedId === type ? 'text-orange-400' : 'text-white/70 hover:text-white cursor-pointer'
                  }`}
                >
                  {ELEMENT_LABELS[type]}
                </button>
                <Toggle checked={active} onChange={() => !disabled && toggle(type)} />
              </div>
            )
          })}
        </div>
      </section>

      {selected && (
        <section className="flex flex-col gap-3 pt-3 border-t border-white/10">
          <Label>Style: {ELEMENT_LABELS[selected.type]}</Label>

          <div>
            <span className="text-xs text-white/50">Font</span>
            <select
              value={selected.font}
              onChange={(e) => updateSelected({ font: e.target.value as FontId })}
              className="w-full mt-1 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white"
            >
              {FONT_ORDER.map((id) => (
                <option key={id} value={id} className="bg-[#161616]">
                  {FONTS[id].label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-white/50">Text color</span>
            <input
              type="color"
              value={selected.color}
              onChange={(e) => updateSelected({ color: e.target.value })}
              className="w-8 h-8 rounded border border-white/10 bg-transparent cursor-pointer"
            />
          </div>

          {isStatElement(selected.type) && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs text-white/50">Chip color</span>
                <input
                  type="color"
                  value={selected.chipColor ?? '#000000'}
                  onChange={(e) => updateSelected({ chipColor: e.target.value })}
                  className="w-8 h-8 rounded border border-white/10 bg-transparent cursor-pointer"
                />
              </div>
              <div>
                <span className="text-xs text-white/50">Chip opacity</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={selected.chipOpacity ?? 0.4}
                  onChange={(e) => updateSelected({ chipOpacity: Number(e.target.value) })}
                  className="w-full mt-1"
                />
              </div>
            </>
          )}

          <div className="flex gap-2 pt-1">
            <button
              onClick={bringToFront}
              className="flex-1 py-1.5 rounded-lg text-xs font-semibold border border-white/10 text-white/60 hover:border-white/30 transition-all"
            >
              Bring to front
            </button>
            <button
              onClick={sendToBack}
              className="flex-1 py-1.5 rounded-lg text-xs font-semibold border border-white/10 text-white/60 hover:border-white/30 transition-all"
            >
              Send to back
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Verify**

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Then in the browser: select an element and confirm the styling section appears below the toggle list. Change its font and confirm the on-canvas text switches typeface immediately. Change its text color via the color swatch. For a stat chip (not Name & Date, not Route), confirm the chip color + opacity controls appear and visibly change the chip's background; confirm they're absent for Name & Date and Route. Overlap two elements, select the one underneath, click "Bring to front," and confirm it now renders above the other (and "Send to back" reverses it).

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "Add font/color styling panel and layer ordering to Custom tab"
```

---

### Task 4: "My Template" persistence

**Files:**
- Create: `src/lib/custom-templates.ts`
- Modify: `src/components/editor/CustomControls.tsx`
- Modify: `src/app/editor/page.tsx`

**Interfaces:**
- Produces: `SavedCustomTemplate { id, name, format, elements, createdAt }`, `listCustomTemplates(): SavedCustomTemplate[]`, `getCustomTemplate(id): SavedCustomTemplate | undefined`, `saveCustomTemplate(name, format, elements): SavedCustomTemplate`, `deleteCustomTemplate(id): void`.
- Consumes: `CardFormat`, `CanvasElement` (Task 1).

- [ ] **Step 1: Create `src/lib/custom-templates.ts`**

```ts
import type { CardFormat, CanvasElement } from './types'

export interface SavedCustomTemplate {
  id: string
  name: string
  format: CardFormat
  elements: CanvasElement[]
  createdAt: string
}

const STORAGE_KEY = 'custom_templates'

export function listCustomTemplates(): SavedCustomTemplate[] {
  if (typeof window === 'undefined') return []
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return []
  try {
    return JSON.parse(raw) as SavedCustomTemplate[]
  } catch {
    return []
  }
}

export function getCustomTemplate(id: string): SavedCustomTemplate | undefined {
  return listCustomTemplates().find((t) => t.id === id)
}

export function saveCustomTemplate(name: string, format: CardFormat, elements: CanvasElement[]): SavedCustomTemplate {
  const templates = listCustomTemplates()
  const template: SavedCustomTemplate = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    format,
    elements,
    createdAt: new Date().toISOString(),
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...templates, template]))
  return template
}

export function deleteCustomTemplate(id: string): void {
  const templates = listCustomTemplates().filter((t) => t.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates))
}
```

- [ ] **Step 2: Add Save/Load UI to `src/components/editor/CustomControls.tsx`**

Add the imports (alongside the existing ones):

```tsx
import { useState } from 'react'
import type { CardFormat } from '@/lib/types'
import {
  listCustomTemplates,
  saveCustomTemplate,
  deleteCustomTemplate,
  getCustomTemplate,
  type SavedCustomTemplate,
} from '@/lib/custom-templates'
```

Add `format: CardFormat` to `Props`, and update the function signature:

```tsx
interface Props {
  config: CustomModeConfig
  onChange: (config: CustomModeConfig) => void
  hasRoute: boolean
  selectedId: string | null
  onSelect: (id: string | null) => void
  format: CardFormat
}

export default function CustomControls({ config, onChange, hasRoute, selectedId, onSelect, format }: Props) {
```

Add state and handlers, right after the `const selected = ...` line:

```tsx
  const [templates, setTemplates] = useState<SavedCustomTemplate[]>(() => listCustomTemplates())

  function handleSave() {
    const name = window.prompt('Name this template:')
    if (!name) return
    saveCustomTemplate(name, format, config.elements)
    setTemplates(listCustomTemplates())
  }

  function handleLoad(id: string) {
    const tpl = getCustomTemplate(id)
    if (!tpl) return
    onChange({ elements: tpl.elements })
    onSelect(null)
  }

  function handleDelete(id: string) {
    deleteCustomTemplate(id)
    setTemplates(listCustomTemplates())
  }
```

Add a new section right after the closing `</section>` of the styling section (i.e. as the last thing inside the outer `<div className="flex flex-col gap-5 text-sm">`):

```tsx
      <section className="flex flex-col gap-2 pt-3 border-t border-white/10">
        <Label>My Templates</Label>
        <button
          onClick={handleSave}
          className="w-full py-1.5 rounded-lg text-xs font-semibold border border-white/10 text-white/60 hover:border-white/30 transition-all"
        >
          Save current layout as template
        </button>
        {templates.length > 0 && (
          <div className="flex flex-col gap-1.5 mt-1">
            {templates.map((t) => (
              <div key={t.id} className="flex items-center gap-2">
                <button
                  onClick={() => handleLoad(t.id)}
                  className="flex-1 text-left text-xs text-white/70 hover:text-white truncate"
                >
                  {t.name}
                </button>
                <button
                  onClick={() => handleDelete(t.id)}
                  className="text-xs text-white/30 hover:text-red-400"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
```

- [ ] **Step 3: Pass `format` through in `src/app/editor/page.tsx`**

Update the `<CustomControls>` call:

```tsx
            <CustomControls
              config={config.custom}
              onChange={(custom) => setConfig({ ...config, custom })}
              hasRoute={hasRoute}
              selectedId={selectedId}
              onSelect={setSelectedId}
              format={config.format}
            />
```

- [ ] **Step 4: Verify**

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Then in the browser: build a custom layout, click "Save current layout as template," give it a name, and confirm it appears in the list below. Reload the page (full browser refresh) and open the editor again — confirm the saved template is still listed (proves `localStorage` persistence survives a reload). Open a *different* activity, click the saved template's name, and confirm its element positions/styles apply while the stat values shown reflect the new activity's real data. Click "Delete" on a saved template and confirm it disappears from the list and from a fresh page load.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "Add save/load persistence for Custom canvas templates"
```

---

### Task 5: Final verification pass

**Files:** none (verification only, plus any fixes it surfaces).

**Interfaces:** none.

- [ ] **Step 1: Full static check**

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Expected: all clean, lint showing only the 3 pre-existing baseline issues noted in Global Constraints.

- [ ] **Step 2: Manual test matrix**

Using `npm run dev`, exercise the full matrix at least once each:

- **Custom tab, all element types:** toggle each of the 9 elements on, drag it, resize it from at least two different handles, confirm the underlying rendered content (not just an outline) moves/scales with it.
- **Formats:** switch between all 5 formats (Story, Square, Post, Landscape, Pin) on both a Custom layout and each of the 6 Presets. Confirm no preset clips or overflows at Landscape (693×390) or Pin (400×600) — these are the two new, more extreme aspect ratios. If any preset template clips (e.g. `BoldHeadlineTemplate`'s large fixed font sizes, `ReceiptTemplate`'s padding), add a format-conditional size adjustment in that template file, following the existing `format === 'story' ? X : Y` pattern already used in these components, then re-run Step 1.
- **Data-presence degradation:** open a GPX-imported Strava activity (no cadence/calories) and a Garmin FIT activity (has cadence/calories), and confirm Custom-tab stat chips for missing fields simply don't render (not a placeholder/zero) even when toggled on.
- **Minimal retirement:** confirm the Presets gallery shows exactly 6 templates, no "Minimal."
- **Styling:** confirm font/color/chip changes from Task 3 persist correctly when switching formats and when reopening the same activity later in the same session.
- **Persistence:** repeat Task 4's save/load/delete matrix once more end-to-end.
- **Export cleanliness:** for a Custom layout with several overlapping, differently-styled elements, download both the transparent PNG and (after uploading a background photo) the composited JPG; open each file directly and confirm neither shows any selection border, resize handle, or floating type-label — only the real content.
- **Touch:** using Chrome DevTools' device toolbar (or an actual touch device), confirm dragging and resizing a Custom element works via touch, not just mouse.
- **Hand-drawn Route gating still works:** on a routeless activity, confirm both the Presets "Hand-drawn Route" button and the Custom "Route Map" toggle are disabled.

- [ ] **Step 3: Commit any fixes found during verification**

If Step 2 surfaces a bug, fix it, re-run Step 1, and commit:

```bash
git add -A
git commit -m "Fix issues found in final verification pass"
```

If nothing needed fixing, skip this step (no empty commit).
