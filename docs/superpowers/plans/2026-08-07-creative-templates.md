# Creative Stat-Card Templates Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the single configurable "dashboard" stats card with a gallery of 7 fixed, visually distinct templates, and make transparent background the default (and only non-photo) state.

**Architecture:** Each template is an isolated React component with the signature `{ activity, format, showStats, showRoute, showName }`, registered in a `TEMPLATES` lookup keyed by `TemplateId`. A thin `Card` wrapper owns sizing (story/square/post) and the optional photo underlay; it looks up the selected template and renders it inside. `EditorConfig` drops `theme`/`transparentBg` in favor of `templateId` (transparency becomes implicit: no `backgroundImage` = transparent).

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4, `next/font/google` (self-hosted fonts for reliable `html-to-image` export), `html-to-image` (existing).

## Global Constraints

- No test runner is configured in this repo. Verification per task is: `npx tsc --noEmit` (must be clean), `npm run lint` (must show no *new* issues beyond the 3 pre-existing ones — `router` unused var in `editor/page.tsx`, `react-hooks/set-state-in-effect` in `editor/page.tsx`, `baseUrl` unused var in `lib/strava.ts`), and a manual browser check described in each task's Verify step.
- All new fonts must be loaded via `next/font/google` (self-hosted at build time) — never a runtime `<link>` or CSS `@import`, since `html-to-image` captures a DOM snapshot and an unloaded web font would silently fall back.
- Every template ships exactly one fixed palette/font combination. No color pickers, no per-template theming.
- Only the `minimal` template reads `showStats` / `showRoute` / `showName`. Every other template ignores them and shows its own fixed, template-appropriate subset of fields, omitting anything the activity doesn't have (never a placeholder or a zero).
- `CARD_SIZES` (`story: 390×693`, `square: 400×400`, `post: 400×500`) lives in `src/lib/types.ts` and must be the single source of truth other modules import from — do not redefine it elsewhere or the `Card` ⇄ `templates.ts` ⇄ template-component import graph becomes circular.

---

### Task 1: Architecture refactor + Minimal template

**Files:**
- Modify: `src/lib/types.ts`
- Delete: `src/lib/themes.ts`
- Delete: `src/components/StatsCard.tsx`
- Create: `src/lib/templates.ts`
- Create: `src/components/Card.tsx`
- Create: `src/components/templates/MinimalTemplate.tsx`
- Modify: `src/components/EditorControls.tsx`
- Modify: `src/app/editor/page.tsx`

**Interfaces:**
- Produces: `CardFormat` (`'story'|'square'|'post'`), `CARD_SIZES: Record<CardFormat, {width:number;height:number}>`, `TemplateId` (initially `'minimal'`), `TemplateProps { activity: WorkoutActivity; format: CardFormat; showStats: ShowStats; showRoute: boolean; showName: boolean }`, `EditorConfig { templateId: TemplateId; format: CardFormat; showStats: ShowStats; showRoute: boolean; showName: boolean; backgroundImage?: string }` — all in `src/lib/types.ts`.
- Produces: `TEMPLATES: Record<TemplateId, TemplateDefinition>`, `TEMPLATE_ORDER: TemplateId[]` from `src/lib/templates.ts`, where `TemplateDefinition = { id: TemplateId; label: string; previewSwatch: {background: string; color: string}; component: ComponentType<TemplateProps> }`.
- Produces: default export `Card` (forwardRef component, props `{ activity: WorkoutActivity; config: EditorConfig }`) and re-exported `CARD_SIZES` from `src/components/Card.tsx`.
- Consumes (later tasks add entries to): `TEMPLATES`, `TEMPLATE_ORDER`, `TemplateId` union — every subsequent task appends one member/entry, never removes.

- [ ] **Step 1: Update `src/lib/types.ts`**

Remove the `EditorTheme` interface entirely. Replace the `EditorConfig` interface and add the new supporting types. The full new block (replacing everything from `export interface EditorTheme` to the end of `EditorConfig`):

```ts
export type CardFormat = 'story' | 'square' | 'post'

export const CARD_SIZES: Record<CardFormat, { width: number; height: number }> = {
  story: { width: 390, height: 693 },
  square: { width: 400, height: 400 },
  post: { width: 400, height: 500 },
}

export type TemplateId = 'minimal'

export interface ShowStats {
  distance: boolean
  time: boolean
  pace: boolean
  elevation: boolean
  heartRate: boolean
  calories: boolean
  cadence: boolean
}

export interface TemplateProps {
  activity: WorkoutActivity
  format: CardFormat
  showStats: ShowStats
  showRoute: boolean
  showName: boolean
}

export interface EditorConfig {
  templateId: TemplateId
  format: CardFormat
  showStats: ShowStats
  showRoute: boolean
  showName: boolean
  backgroundImage?: string
}
```

(In the current file, `EditorTheme`, `ShowStats`, and `EditorConfig` are three contiguous interfaces in that order — this replacement spans all three, which is why `ShowStats` reappears inside the new block above rather than as a separate edit.)

- [ ] **Step 2: Delete `src/lib/themes.ts`**

```bash
git rm src/lib/themes.ts
```

- [ ] **Step 3: Create `src/lib/templates.ts`**

```ts
import type { ComponentType } from 'react'
import type { TemplateId, TemplateProps } from './types'
import MinimalTemplate from '@/components/templates/MinimalTemplate'

export interface TemplateDefinition {
  id: TemplateId
  label: string
  previewSwatch: { background: string; color: string }
  component: ComponentType<TemplateProps>
}

export const TEMPLATES: Record<TemplateId, TemplateDefinition> = {
  minimal: {
    id: 'minimal',
    label: 'Minimal',
    previewSwatch: { background: '#1a1a1a', color: '#ffffff' },
    component: MinimalTemplate,
  },
}

export const TEMPLATE_ORDER: TemplateId[] = ['minimal']
```

- [ ] **Step 4: Delete `src/components/StatsCard.tsx` and create `src/components/Card.tsx`**

```bash
git rm src/components/StatsCard.tsx
```

`src/components/Card.tsx`:

```tsx
'use client'

import { forwardRef } from 'react'
import type { WorkoutActivity, EditorConfig } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import { TEMPLATES } from '@/lib/templates'

export { CARD_SIZES }

interface Props {
  activity: WorkoutActivity
  config: EditorConfig
}

const Card = forwardRef<HTMLDivElement, Props>(({ activity, config }, ref) => {
  const { templateId, format, backgroundImage, showStats, showRoute, showName } = config
  const { width, height } = CARD_SIZES[format]
  const Template = TEMPLATES[templateId].component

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
        <Template activity={activity} format={format} showStats={showStats} showRoute={showRoute} showName={showName} />
      </div>
    </div>
  )
})

Card.displayName = 'Card'
export default Card
```

- [ ] **Step 5: Create `src/components/templates/MinimalTemplate.tsx`**

Port the previous `StatsCard` content, with the outer sizing/background removed (now owned by `Card`) and the theme system replaced by one fixed palette:

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import RouteMap from '../RouteMap'
import { formatDistance, formatTime, formatPace, getPaceLabel, getPaceUnit } from '@/lib/format-stats'
import { getSportIcon, getSportLabel } from '@/lib/sport-utils'

const ACCENT = '#FF6B35'
const CHIP_BG = 'rgba(0,0,0,0.4)'

export default function MinimalTemplate({ activity, format, showStats, showRoute, showName }: TemplateProps) {
  const { width } = CARD_SIZES[format]
  const hasRoute = showRoute && activity.latlng && activity.latlng.length > 0
  const dist = formatDistance(activity.distance)

  const statItems = [
    showStats.time && { value: formatTime(activity.movingTime), label: 'Time', unit: '' },
    showStats.pace && activity.avgSpeed > 0 && {
      value: formatPace(activity.avgSpeed, activity.sportType),
      label: getPaceLabel(activity.sportType),
      unit: getPaceUnit(activity.sportType),
    },
    showStats.elevation && activity.totalElevationGain > 0 && {
      value: `${Math.round(activity.totalElevationGain)}`,
      label: 'Elevation',
      unit: 'm',
    },
    showStats.heartRate && activity.avgHeartRate && { value: String(activity.avgHeartRate), label: 'Avg HR', unit: 'bpm' },
    showStats.calories && activity.calories && { value: String(activity.calories), label: 'Calories', unit: 'kcal' },
    showStats.cadence && activity.avgCadence && { value: String(activity.avgCadence), label: 'Cadence', unit: 'rpm' },
  ].filter(Boolean) as { value: string; label: string; unit: string }[]

  const routeH = format === 'story' ? 220 : format === 'post' ? 160 : 140

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        padding: '28px 24px 20px',
        boxSizing: 'border-box',
        color: '#ffffff',
        textShadow: '0 2px 10px rgba(0,0,0,0.5)',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <span style={{ fontSize: 28, lineHeight: 1 }}>{getSportIcon(activity.sportType)}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: ACCENT, fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            {getSportLabel(activity.sportType)}
          </div>
          {showName && (
            <div style={{ fontSize: 13, fontWeight: 500, opacity: 0.9, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {activity.name}
            </div>
          )}
        </div>
        <div style={{ fontSize: 11, opacity: 0.7, flexShrink: 0 }}>
          {new Date(activity.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </div>
      </div>

      {hasRoute && (
        <div style={{ height: routeH, marginBottom: 16, flexShrink: 0 }}>
          <RouteMap latlng={activity.latlng!} color={ACCENT} width={width - 48} height={routeH} />
        </div>
      )}

      {showStats.distance && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: format === 'story' ? 64 : 56, fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1 }}>
            {dist.value}
          </div>
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.7, marginTop: 4 }}>
            {dist.unit}
          </div>
        </div>
      )}

      {statItems.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, flex: 1, alignContent: 'start' }}>
          {statItems.map((item) => (
            <div key={item.label} style={{ background: CHIP_BG, borderRadius: 12, padding: '10px 12px' }}>
              <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1 }}>
                {item.value}
                {item.unit && <span style={{ fontSize: 11, marginLeft: 3, opacity: 0.7, fontWeight: 500 }}>{item.unit}</span>}
              </div>
              <div style={{ fontSize: 10, opacity: 0.7, marginTop: 3, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
                {item.label}
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 'auto', paddingTop: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 10, opacity: 0.6, fontWeight: 500 }}>
          via {activity.source === 'strava' ? 'Strava' : 'Garmin Connect'}
        </div>
        <div style={{ fontSize: 10, opacity: 0.6, fontWeight: 500 }}>Workout Stats</div>
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Rewrite `src/components/EditorControls.tsx`**

Full replacement:

```tsx
'use client'

import { useRef } from 'react'
import type { EditorConfig } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import { TEMPLATES, TEMPLATE_ORDER } from '@/lib/templates'

interface Props {
  config: EditorConfig
  onChange: (config: EditorConfig) => void
  onExport: (transparent: boolean) => void
  exporting: boolean
}

const STAT_LABELS = {
  distance: 'Distance',
  time: 'Time',
  pace: 'Pace / Speed',
  elevation: 'Elevation',
  heartRate: 'Heart Rate',
  calories: 'Calories',
  cadence: 'Cadence',
}

const FORMAT_LABELS = {
  story: 'Story (9:16)',
  square: 'Square (1:1)',
  post: 'Post (4:5)',
}

export default function EditorControls({ config, onChange, onExport, exporting }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)

  function set<K extends keyof EditorConfig>(key: K, value: EditorConfig[K]) {
    onChange({ ...config, [key]: value })
  }

  function toggleStat(key: keyof EditorConfig['showStats']) {
    onChange({ ...config, showStats: { ...config.showStats, [key]: !config.showStats[key] } })
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      onChange({ ...config, backgroundImage: ev.target?.result as string })
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="flex flex-col gap-5 text-sm">
      {/* Format */}
      <section>
        <Label>Format</Label>
        <div className="flex gap-2 mt-2">
          {(Object.keys(CARD_SIZES) as (keyof typeof CARD_SIZES)[]).map((f) => (
            <button
              key={f}
              onClick={() => set('format', f)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                config.format === f
                  ? 'bg-orange-500 border-orange-500 text-white'
                  : 'border-white/10 text-white/60 hover:border-white/30'
              }`}
            >
              {FORMAT_LABELS[f]}
            </button>
          ))}
        </div>
      </section>

      {/* Template gallery */}
      <section>
        <Label>Template</Label>
        <div className="grid grid-cols-2 gap-2 mt-2">
          {TEMPLATE_ORDER.map((id) => {
            const tpl = TEMPLATES[id]
            return (
              <button
                key={id}
                onClick={() => set('templateId', id)}
                className={`relative h-14 rounded-xl overflow-hidden border-2 flex items-center justify-center transition-all ${
                  config.templateId === id ? 'border-orange-500 scale-[1.02]' : 'border-transparent'
                }`}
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

      {/* Background */}
      <section>
        <Label>Background</Label>
        <div className="flex gap-2 mt-2">
          <button
            onClick={() => fileRef.current?.click()}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              config.backgroundImage
                ? 'bg-orange-500 border-orange-500 text-white'
                : 'border-white/10 text-white/60 hover:border-white/30'
            }`}
          >
            {config.backgroundImage ? 'Change Photo' : 'Upload Photo'}
          </button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
        {config.backgroundImage ? (
          <button
            onClick={() => set('backgroundImage', undefined)}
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

      {/* Stats (Minimal only) */}
      {config.templateId === 'minimal' && (
        <section>
          <Label>Stats to Show</Label>
          <div className="flex flex-col gap-2 mt-2">
            {(Object.keys(STAT_LABELS) as (keyof typeof STAT_LABELS)[]).map((key) => (
              <label key={key} className="flex items-center justify-between cursor-pointer group">
                <span className="text-white/70 group-hover:text-white transition-colors">{STAT_LABELS[key]}</span>
                <Toggle checked={config.showStats[key]} onChange={() => toggleStat(key)} />
              </label>
            ))}
          </div>
        </section>
      )}

      {/* Display (Minimal only) */}
      {config.templateId === 'minimal' && (
        <section>
          <Label>Display</Label>
          <div className="flex flex-col gap-2 mt-2">
            <label className="flex items-center justify-between cursor-pointer group">
              <span className="text-white/70 group-hover:text-white transition-colors">Route Map</span>
              <Toggle checked={config.showRoute} onChange={() => set('showRoute', !config.showRoute)} />
            </label>
            <label className="flex items-center justify-between cursor-pointer group">
              <span className="text-white/70 group-hover:text-white transition-colors">Activity Name</span>
              <Toggle checked={config.showName} onChange={() => set('showName', !config.showName)} />
            </label>
          </div>
        </section>
      )}

      {/* Export */}
      <section className="flex flex-col gap-2 pt-2 border-t border-white/10">
        <button
          onClick={() => onExport(false)}
          disabled={exporting || !config.backgroundImage}
          title={!config.backgroundImage ? 'Upload a photo first to export a composited JPG' : undefined}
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
    </div>
  )
}

function Label({ children }: { children: React.ReactNode }) {
  return <div className="text-xs font-semibold text-white/40 uppercase tracking-widest">{children}</div>
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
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

- [ ] **Step 7: Update `src/app/editor/page.tsx`**

Change the import block: replace

```tsx
import { DEFAULT_THEME } from '@/lib/themes'
import { CARD_SIZES } from '@/components/StatsCard'
import StatsCard from '@/components/StatsCard'
```

with

```tsx
import Card, { CARD_SIZES } from '@/components/Card'
```

Replace `DEFAULT_CONFIG`:

```tsx
const DEFAULT_CONFIG: EditorConfig = {
  templateId: 'minimal',
  format: 'story',
  showStats: {
    distance: true,
    time: true,
    pace: true,
    elevation: true,
    heartRate: true,
    calories: false,
    cadence: false,
  },
  showRoute: true,
  showName: true,
}
```

Replace the `<StatsCard ref={cardRef} activity={activity} config={config} />` render with `<Card ref={cardRef} activity={activity} config={config} />`.

- [ ] **Step 8: Verify**

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Expected: all three clean (lint shows only the 2 pre-existing issues in `editor/page.tsx` and 1 in `lib/strava.ts` — `themes.ts`'s `baseUrl` warning is gone since that file wasn't touched... confirm `lib/strava.ts` warning is still the only remaining unused-var warning). Then `npm run dev`, open an activity in the editor: confirm the card is transparent by default (checkerboard), the Template section shows one "Minimal" button already selected, uploading a photo switches the preview to that photo with the card content on top, "Download JPG" is disabled until a photo is uploaded, "Download Transparent PNG" always works, and the stat/display toggles still work exactly as before.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "Replace theme system with template registry; Minimal template first"
```

---

### Task 2: Bold Headline template

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/lib/types.ts`
- Modify: `src/lib/templates.ts`
- Create: `src/components/templates/BoldHeadlineTemplate.tsx`

**Interfaces:**
- Consumes: `TemplateProps` from `src/lib/types.ts` (Task 1); `formatDistance`, `formatTime`, `formatPace`, `getPaceUnit` from `src/lib/format-stats.ts` (pre-existing).
- Produces: adds `'boldHeadline'` to `TemplateId`; adds a `boldHeadline` entry to `TEMPLATES` and `'boldHeadline'` to `TEMPLATE_ORDER`; adds the `--font-anton` CSS variable (available to any future template).

- [ ] **Step 1: Add the Anton font in `src/app/layout.tsx`**

Change the import line to `import { Geist, Geist_Mono, Anton } from "next/font/google";` and add, alongside `geistSans`/`geistMono`:

```tsx
const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
});
```

Add `${anton.variable}` into the `className` template string on `<html>` (alongside the existing two).

- [ ] **Step 2: Add `'boldHeadline'` to `TemplateId` in `src/lib/types.ts`**

```ts
export type TemplateId = 'minimal' | 'boldHeadline'
```

- [ ] **Step 3: Create `src/components/templates/BoldHeadlineTemplate.tsx`**

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit } from '@/lib/format-stats'

export default function BoldHeadlineTemplate({ activity, format }: TemplateProps) {
  const hasDistance = activity.distance > 0
  const heroValue = hasDistance ? formatDistance(activity.distance).value : formatTime(activity.movingTime)
  const heroUnit = hasDistance ? formatDistance(activity.distance).unit : 'TIME'

  const secondary = [
    activity.avgSpeed > 0 && `${formatPace(activity.avgSpeed, activity.sportType)}${getPaceUnit(activity.sportType)}`,
    hasDistance && formatTime(activity.movingTime),
    activity.avgHeartRate && `${activity.avgHeartRate} BPM`,
  ].filter(Boolean) as string[]

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        padding: '0 28px 48px',
        boxSizing: 'border-box',
        color: '#ffffff',
        fontFamily: 'var(--font-anton)',
      }}
    >
      <div
        style={{
          fontSize: format === 'story' ? 96 : 76,
          lineHeight: 0.95,
          textTransform: 'uppercase',
          textShadow: '0 4px 24px rgba(0,0,0,0.55)',
        }}
      >
        {heroValue}
        <span style={{ fontSize: format === 'story' ? 36 : 28, marginLeft: 8 }}>{heroUnit}</span>
      </div>
      {secondary.length > 0 && (
        <div
          style={{
            display: 'flex',
            gap: 16,
            marginTop: 12,
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: '0.04em',
            textShadow: '0 2px 12px rgba(0,0,0,0.6)',
          }}
        >
          {secondary.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Register it in `src/lib/templates.ts`**

Add the import and the registry entry:

```ts
import BoldHeadlineTemplate from '@/components/templates/BoldHeadlineTemplate'
```

```ts
  boldHeadline: {
    id: 'boldHeadline',
    label: 'Bold Headline',
    previewSwatch: { background: '#000000', color: '#ffffff' },
    component: BoldHeadlineTemplate,
  },
```

Add `'boldHeadline'` to `TEMPLATE_ORDER`.

- [ ] **Step 5: Verify**

```bash
npx tsc --noEmit && npm run lint && npm run build
```

Then in the browser: select "Bold Headline" in the gallery for an activity with distance > 0 — confirm a huge distance number renders bottom-left with pace/time/HR beneath it, over the transparent/photo background, in the condensed Anton font. Try an activity with `distance === 0` (e.g. a strength workout) and confirm it falls back to showing the duration as the hero number instead of "0.00 km".

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "Add Bold Headline template"
```

---

### Task 3: Receipt template

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/lib/types.ts`
- Modify: `src/lib/templates.ts`
- Create: `src/components/templates/ReceiptTemplate.tsx`

**Interfaces:**
- Consumes: `TemplateProps`; `formatDistance`, `formatTime`, `formatPace`, `getPaceLabel`, `getPaceUnit`.
- Produces: adds `'receipt'` to `TemplateId`/`TEMPLATES`/`TEMPLATE_ORDER`; adds the `--font-space-mono` CSS variable (reused by Task 4).

- [ ] **Step 1: Add the Space Mono font in `src/app/layout.tsx`**

```tsx
import { Geist, Geist_Mono, Anton, Space_Mono } from "next/font/google";
```

```tsx
const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  weight: ["400", "700"],
  subsets: ["latin"],
});
```

Add `${spaceMono.variable}` to the `<html>` className string.

- [ ] **Step 2: Add `'receipt'` to `TemplateId`**

```ts
export type TemplateId = 'minimal' | 'boldHeadline' | 'receipt'
```

- [ ] **Step 3: Create `src/components/templates/ReceiptTemplate.tsx`**

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceLabel, getPaceUnit } from '@/lib/format-stats'

export default function ReceiptTemplate({ activity }: TemplateProps) {
  const rows: { label: string; value: string }[] = []

  if (activity.distance > 0) {
    const d = formatDistance(activity.distance)
    rows.push({ label: 'Distance', value: `${d.value} ${d.unit}` })
  }
  if (activity.avgSpeed > 0) {
    rows.push({
      label: getPaceLabel(activity.sportType),
      value: `${formatPace(activity.avgSpeed, activity.sportType)}${getPaceUnit(activity.sportType)}`,
    })
  }
  rows.push({ label: 'Time', value: formatTime(activity.movingTime) })
  if (activity.totalElevationGain > 0) {
    rows.push({ label: 'Elevation', value: `${Math.round(activity.totalElevationGain)} m` })
  }
  if (activity.avgHeartRate) {
    rows.push({ label: 'Avg HR', value: `${activity.avgHeartRate} bpm` })
  }
  if (activity.calories) {
    rows.push({ label: 'Calories', value: `${activity.calories} kcal` })
  }

  const dateLabel = new Date(activity.startDate).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: '#fdfdfa',
          color: '#1a1a1a',
          fontFamily: 'var(--font-space-mono)',
          padding: '24px 20px',
          boxShadow: '0 12px 40px rgba(0,0,0,0.35)',
        }}
      >
        <div style={{ textAlign: 'center', fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          Workout Receipt
        </div>
        <div style={{ textAlign: 'center', fontSize: 10, opacity: 0.6, marginTop: 4 }}>{dateLabel}</div>
        <div style={{ borderTop: '1px dashed #1a1a1a', margin: '14px 0' }} />
        {rows.map((row) => (
          <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '5px 0' }}>
            <span style={{ opacity: 0.7, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{row.label}</span>
            <span style={{ fontWeight: 700 }}>{row.value}</span>
          </div>
        ))}
        <div style={{ borderTop: '1px dashed #1a1a1a', margin: '14px 0' }} />
        <div style={{ textAlign: 'center', fontSize: 10, opacity: 0.6 }}>* thanks for running *</div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Register it in `src/lib/templates.ts`**

```ts
import ReceiptTemplate from '@/components/templates/ReceiptTemplate'
```

```ts
  receipt: {
    id: 'receipt',
    label: 'Receipt',
    previewSwatch: { background: '#fdfdfa', color: '#1a1a1a' },
    component: ReceiptTemplate,
  },
```

Add `'receipt'` to `TEMPLATE_ORDER`.

- [ ] **Step 5: Verify**

```bash
npx tsc --noEmit && npm run lint && npm run build
```

In the browser: select "Receipt" — confirm a white card with dashed dividers and monospace rows appears, showing only the fields the current activity actually has (test with an activity missing heart rate/calories and confirm those rows are absent, not blank/zero).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "Add Receipt template"
```

---

### Task 4: Retro LCD Timer template

**Files:**
- Modify: `src/lib/types.ts`
- Modify: `src/lib/templates.ts`
- Create: `src/components/templates/RetroLcdTemplate.tsx`

**Interfaces:**
- Consumes: `TemplateProps`; `formatDistance`, `formatTime`, `formatPace`, `getPaceUnit`; the `--font-space-mono` variable added in Task 3 (no new font needed).
- Produces: adds `'retroLcd'` to `TemplateId`/`TEMPLATES`/`TEMPLATE_ORDER`.

- [ ] **Step 1: Add `'retroLcd'` to `TemplateId`**

```ts
export type TemplateId = 'minimal' | 'boldHeadline' | 'receipt' | 'retroLcd'
```

- [ ] **Step 2: Create `src/components/templates/RetroLcdTemplate.tsx`**

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit } from '@/lib/format-stats'

export default function RetroLcdTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: '#f4c430',
          borderRadius: 12,
          padding: 14,
          boxShadow: '0 12px 40px rgba(0,0,0,0.4)',
        }}
      >
        <div
          style={{
            background: '#1a1a1a',
            borderRadius: 8,
            padding: format === 'story' ? '20px 12px' : '16px 12px',
            textAlign: 'center',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-space-mono)',
              fontWeight: 700,
              fontSize: format === 'story' ? 56 : 44,
              color: '#39ff88',
              textShadow: '0 0 12px rgba(57,255,136,0.7)',
              letterSpacing: '0.02em',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {formatTime(activity.movingTime)}
          </span>
        </div>
        <div
          style={{
            textAlign: 'center',
            marginTop: 10,
            fontFamily: 'var(--font-space-mono)',
            fontWeight: 700,
            fontSize: 13,
            color: '#1a1a1a',
          }}
        >
          {dist.value} {dist.unit}
          {activity.avgSpeed > 0 && `  ·  ${formatPace(activity.avgSpeed, activity.sportType)}${getPaceUnit(activity.sportType)}`}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register it in `src/lib/templates.ts`**

```ts
import RetroLcdTemplate from '@/components/templates/RetroLcdTemplate'
```

```ts
  retroLcd: {
    id: 'retroLcd',
    label: 'Retro LCD',
    previewSwatch: { background: '#f4c430', color: '#1a1a1a' },
    component: RetroLcdTemplate,
  },
```

Add `'retroLcd'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

```bash
npx tsc --noEmit && npm run lint && npm run build
```

In the browser: select "Retro LCD" — confirm the yellow-framed dark digit display shows moving time with a green glow, and the caption line below shows distance + pace.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "Add Retro LCD Timer template"
```

---

### Task 5: Editorial Banner template

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/lib/types.ts`
- Modify: `src/lib/templates.ts`
- Create: `src/components/templates/EditorialBannerTemplate.tsx`

**Interfaces:**
- Consumes: `TemplateProps`; `formatDistance`, `formatPace`, `getPaceUnit`; `getSportLabel` from `src/lib/sport-utils.ts`.
- Produces: adds `'editorialBanner'` to `TemplateId`/`TEMPLATES`/`TEMPLATE_ORDER`; adds `--font-playfair`.

- [ ] **Step 1: Add the Playfair Display font in `src/app/layout.tsx`**

```tsx
import { Geist, Geist_Mono, Anton, Space_Mono, Playfair_Display } from "next/font/google";
```

```tsx
const playfair = Playfair_Display({
  variable: "--font-playfair",
  weight: ["400", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
});
```

Add `${playfair.variable}` to the `<html>` className string.

- [ ] **Step 2: Add `'editorialBanner'` to `TemplateId`**

```ts
export type TemplateId = 'minimal' | 'boldHeadline' | 'receipt' | 'retroLcd' | 'editorialBanner'
```

- [ ] **Step 3: Create `src/components/templates/EditorialBannerTemplate.tsx`**

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatPace, getPaceUnit } from '@/lib/format-stats'
import { getSportLabel } from '@/lib/sport-utils'

function getTimeOfDay(dateIso: string): string {
  const hour = new Date(dateIso).getHours()
  if (hour >= 5 && hour < 11) return 'Morning'
  if (hour >= 11 && hour < 17) return 'Afternoon'
  if (hour >= 17 && hour < 21) return 'Evening'
  return 'Night'
}

export default function EditorialBannerTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const headline = `${getTimeOfDay(activity.startDate)} ${getSportLabel(activity.sportType)}`

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '0 28px',
        boxSizing: 'border-box',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          background: '#c1440e',
          padding: '10px 28px',
          clipPath: 'polygon(4% 0%, 96% 0%, 100% 100%, 50% 78%, 0% 100%)',
          marginBottom: -6,
        }}
      >
        <span style={{ color: '#fff', fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
          Today&apos;s Activity
        </span>
      </div>
      <div
        style={{
          fontFamily: 'var(--font-playfair)',
          fontWeight: 700,
          fontSize: format === 'story' ? 52 : 40,
          color: '#fff',
          lineHeight: 1.05,
          textShadow: '0 4px 20px rgba(0,0,0,0.5)',
        }}
      >
        {headline}
      </div>
      <div
        style={{
          marginTop: 14,
          fontFamily: 'var(--font-playfair)',
          fontStyle: 'italic',
          fontSize: 18,
          color: '#fff',
          textShadow: '0 2px 12px rgba(0,0,0,0.6)',
        }}
      >
        {dist.value} {dist.unit}
        {activity.avgSpeed > 0 && ` · ${formatPace(activity.avgSpeed, activity.sportType)}${getPaceUnit(activity.sportType)}`}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Register it in `src/lib/templates.ts`**

```ts
import EditorialBannerTemplate from '@/components/templates/EditorialBannerTemplate'
```

```ts
  editorialBanner: {
    id: 'editorialBanner',
    label: 'Editorial',
    previewSwatch: { background: '#c1440e', color: '#ffffff' },
    component: EditorialBannerTemplate,
  },
```

Add `'editorialBanner'` to `TEMPLATE_ORDER`.

- [ ] **Step 5: Verify**

```bash
npx tsc --noEmit && npm run lint && npm run build
```

In the browser: select "Editorial" — confirm the serif "Morning/Afternoon/Evening/Night <Sport>" headline renders with the ribbon banner shape behind it, and the italic byline underneath shows distance + pace. Check an activity at a different time of day to confirm the prefix changes correctly.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "Add Editorial Banner template"
```

---

### Task 6: iOS Widget template

**Files:**
- Modify: `src/lib/types.ts`
- Modify: `src/lib/templates.ts`
- Create: `src/components/templates/IosWidgetTemplate.tsx`

**Interfaces:**
- Consumes: `TemplateProps`; `formatDistance`; `getSportLabel`.
- Produces: adds `'iosWidget'` to `TemplateId`/`TEMPLATES`/`TEMPLATE_ORDER`. No new font (uses the system font stack).

- [ ] **Step 1: Add `'iosWidget'` to `TemplateId`**

```ts
export type TemplateId = 'minimal' | 'boldHeadline' | 'receipt' | 'retroLcd' | 'editorialBanner' | 'iosWidget'
```

- [ ] **Step 2: Create `src/components/templates/IosWidgetTemplate.tsx`**

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance } from '@/lib/format-stats'
import { getSportLabel } from '@/lib/sport-utils'

export default function IosWidgetTemplate({ activity }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const dateLabel = new Date(activity.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: 'rgba(20,20,20,0.92)',
          borderRadius: 24,
          padding: '20px 22px',
          fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
          boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: '#ff9f0a', fontSize: 13, fontWeight: 600 }}>{dateLabel}</span>
          <div style={{ width: 20, height: 20, borderRadius: 10, background: '#34c759' }} />
        </div>
        <div style={{ color: '#fff', fontSize: 22, fontWeight: 700, marginTop: 12 }}>{getSportLabel(activity.sportType)}</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 6 }}>
          <span style={{ color: '#fff', fontSize: 44, fontWeight: 800 }}>{dist.value}</span>
          <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: 18, fontWeight: 600 }}>{dist.unit}</span>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Register it in `src/lib/templates.ts`**

```ts
import IosWidgetTemplate from '@/components/templates/IosWidgetTemplate'
```

```ts
  iosWidget: {
    id: 'iosWidget',
    label: 'iOS Widget',
    previewSwatch: { background: '#141414', color: '#ffffff' },
    component: IosWidgetTemplate,
  },
```

Add `'iosWidget'` to `TEMPLATE_ORDER`.

- [ ] **Step 4: Verify**

```bash
npx tsc --noEmit && npm run lint && npm run build
```

In the browser: select "iOS Widget" — confirm the black rounded-rect widget renders with date, sport label, and the big distance number, matching the native-widget look.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "Add iOS Widget template"
```

---

### Task 7: Hand-drawn Route template

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/lib/types.ts`
- Modify: `src/lib/templates.ts`
- Modify: `src/components/RouteMap.tsx`
- Modify: `src/components/EditorControls.tsx`
- Modify: `src/app/editor/page.tsx`
- Create: `src/components/templates/HandDrawnRouteTemplate.tsx`

**Interfaces:**
- Consumes: `TemplateProps`; `CARD_SIZES`; `formatDistance`, `formatPace`, `getPaceUnit`; `RouteMap` (existing, gains a `sketchy?: boolean` prop).
- Produces: adds `'handDrawnRoute'` to `TemplateId`/`TEMPLATES`/`TEMPLATE_ORDER`; adds `--font-caveat`; `EditorControls` gains a required `hasRoute: boolean` prop and disables the Hand-drawn Route gallery button when false.

- [ ] **Step 1: Add the Caveat font in `src/app/layout.tsx`**

```tsx
import { Geist, Geist_Mono, Anton, Space_Mono, Playfair_Display, Caveat } from "next/font/google";
```

```tsx
const caveat = Caveat({
  variable: "--font-caveat",
  weight: ["400", "700"],
  subsets: ["latin"],
});
```

Add `${caveat.variable}` to the `<html>` className string.

- [ ] **Step 2: Add `'handDrawnRoute'` to `TemplateId`**

```ts
export type TemplateId =
  | 'minimal'
  | 'boldHeadline'
  | 'receipt'
  | 'retroLcd'
  | 'editorialBanner'
  | 'iosWidget'
  | 'handDrawnRoute'
```

- [ ] **Step 3: Add a `sketchy` prop to `src/components/RouteMap.tsx`**

Change the `Props` interface and function signature:

```tsx
interface Props {
  latlng: [number, number][]
  color?: string
  width?: number
  height?: number
  sketchy?: boolean
}

export default function RouteMap({ latlng, color = '#FF6B35', width = 300, height = 180, sketchy = false }: Props) {
```

Inside the `<defs>` block, after the existing `<filter id="glow">`, add a second filter (only meaningful when `sketchy` is true, but always defined is harmless):

```tsx
        <filter id="sketchy">
          <feTurbulence type="fractalNoise" baseFrequency="0.02 0.06" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="6" xChannelSelector="R" yChannelSelector="G" />
        </filter>
```

On both the "Shadow path" and "Main route" `<path>` elements, add:

```tsx
        filter={sketchy ? 'url(#sketchy)' : undefined}
```

- [ ] **Step 4: Create `src/components/templates/HandDrawnRouteTemplate.tsx`**

```tsx
'use client'

import type { TemplateProps } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import RouteMap from '../RouteMap'
import { formatDistance, formatPace, getPaceUnit } from '@/lib/format-stats'

export default function HandDrawnRouteTemplate({ activity, format }: TemplateProps) {
  const { width, height } = CARD_SIZES[format]
  const dist = formatDistance(activity.distance)
  const hasRoute = activity.latlng && activity.latlng.length > 0

  if (!hasRoute) {
    return (
      <div
        style={{
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          fontFamily: 'var(--font-caveat)',
          fontSize: 24,
          textAlign: 'center',
          padding: 24,
        }}
      >
        No route data for this activity
      </div>
    )
  }

  return (
    <div style={{ height: '100%', position: 'relative' }}>
      <div style={{ position: 'absolute', inset: 24 }}>
        <RouteMap latlng={activity.latlng!} color="#ffffff" width={width - 48} height={height - 48} sketchy />
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: 32,
          left: 28,
          color: '#fff',
          fontFamily: 'var(--font-caveat)',
          fontSize: 34,
          textShadow: '0 3px 10px rgba(0,0,0,0.6)',
        }}
      >
        {dist.value} {dist.unit}
        {activity.avgSpeed > 0 && ` at ${formatPace(activity.avgSpeed, activity.sportType)}${getPaceUnit(activity.sportType)}`}
      </div>
    </div>
  )
}
```

(The `!hasRoute` branch is a defensive fallback only — Step 6/7 below prevent this template from being reachable for a routeless activity in the first place.)

- [ ] **Step 5: Register it in `src/lib/templates.ts`**

```ts
import HandDrawnRouteTemplate from '@/components/templates/HandDrawnRouteTemplate'
```

```ts
  handDrawnRoute: {
    id: 'handDrawnRoute',
    label: 'Hand-drawn Route',
    previewSwatch: { background: '#2a2a2a', color: '#ffffff' },
    component: HandDrawnRouteTemplate,
  },
```

Add `'handDrawnRoute'` to `TEMPLATE_ORDER`.

- [ ] **Step 6: Add `hasRoute` to `EditorControls` and disable the button when false**

In `src/components/EditorControls.tsx`, update the `Props` interface:

```tsx
interface Props {
  config: EditorConfig
  onChange: (config: EditorConfig) => void
  onExport: (transparent: boolean) => void
  exporting: boolean
  hasRoute: boolean
}
```

Update the function signature: `export default function EditorControls({ config, onChange, onExport, exporting, hasRoute }: Props) {`

Replace the Template gallery `.map` body with:

```tsx
          {TEMPLATE_ORDER.map((id) => {
            const tpl = TEMPLATES[id]
            const disabled = id === 'handDrawnRoute' && !hasRoute
            return (
              <button
                key={id}
                onClick={() => !disabled && set('templateId', id)}
                disabled={disabled}
                title={disabled ? 'This activity has no GPS route data' : undefined}
                className={`relative h-14 rounded-xl overflow-hidden border-2 flex items-center justify-center transition-all ${
                  config.templateId === id ? 'border-orange-500 scale-[1.02]' : 'border-transparent'
                } ${disabled ? 'opacity-30 cursor-not-allowed' : ''}`}
                style={{ background: tpl.previewSwatch.background }}
              >
                <span className="text-[11px] font-bold" style={{ color: tpl.previewSwatch.color }}>
                  {tpl.label}
                </span>
              </button>
            )
          })}
```

- [ ] **Step 7: Wire `hasRoute` through in `src/app/editor/page.tsx` and guard against a stale selection**

Compute, right before the `return` in `EditorContent`:

```tsx
  const hasRoute = !!activity?.latlng?.length
  const effectiveTemplateId = !hasRoute && config.templateId === 'handDrawnRoute' ? 'minimal' : config.templateId
  const effectiveConfig = { ...config, templateId: effectiveTemplateId }
```

Use `effectiveConfig` (not `config`) when rendering `<Card>`, and pass both `effectiveConfig` and `hasRoute` into `<EditorControls>`:

```tsx
<Card ref={cardRef} activity={activity} config={effectiveConfig} />
```

```tsx
<EditorControls
  config={effectiveConfig}
  onChange={setConfig}
  onExport={handleExport}
  exporting={exporting}
  hasRoute={hasRoute}
/>
```

This derives the fallback at render time (no extra `useEffect`/`setState`, so it can't trigger the `react-hooks/set-state-in-effect` lint rule) — if the user later opens an activity that does have a route, `config.templateId` (their real, un-derived choice) is still `'handDrawnRoute'` and it becomes selectable/selected again automatically.

- [ ] **Step 8: Verify**

```bash
npx tsc --noEmit && npm run lint && npm run build
```

In the browser: on an activity with GPS data, select "Hand-drawn Route" — confirm the real route renders as a wobbly/sketchy line (not the clean line from Minimal) with the distance/pace caption near the bottom in the handwritten Caveat font. Then open an activity with no `latlng` (e.g. a manually-uploaded FIT with no GPS, or check `/garmin` upload of an indoor workout) and confirm the "Hand-drawn Route" button is visibly disabled/dimmed and unclickable in the gallery. If you can, also verify the fallback: while Hand-drawn Route is selected, switch to a routeless activity via the back button and a different activity, and confirm the card falls back to rendering Minimal without crashing.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "Add Hand-drawn Route template with sketchy RouteMap filter"
```

---

### Task 8: Final verification pass

**Files:** none (verification only).

**Interfaces:** none.

- [ ] **Step 1: Full static check**

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Expected: all clean, lint showing only the 3 pre-existing issues noted in Global Constraints (none of which this project introduced or touched).

- [ ] **Step 2: Manual test matrix**

Using `npm run dev`, exercise the full matrix at least once each:

- All 7 templates, on both a Garmin-FIT-imported activity (has route + HR + cadence) and a Strava-GPX-imported activity (has route + HR, no cadence/calories) — confirm every template gracefully omits fields the GPX activity lacks rather than showing a blank/zero.
- All 3 formats (story/square/post) on at least the Minimal, Bold Headline, and Receipt templates — confirm no clipped/overflowing text.
- Background: confirm transparent-by-default (checkerboard) on load, photo upload switches every template's preview to sit on top of that photo, "Remove photo" returns to transparent.
- Export: with no photo uploaded, confirm "Download JPG" is disabled and "Download Transparent PNG" produces a real alpha-transparent PNG (open it afterward and confirm the corners are transparent, not black/white). With a photo uploaded, confirm "Download JPG" produces a composited image.
- Hand-drawn Route disablement on a routeless activity, as described in Task 7 Step 8.

- [ ] **Step 3: Commit any fixes found during verification**

If Step 2 surfaces a bug, fix it, re-run Step 1, and commit:

```bash
git add -A
git commit -m "Fix issues found in final verification pass"
```

If nothing needed fixing, skip this step (no empty commit).
