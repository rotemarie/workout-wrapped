# Sticker Presets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Presets from a single-select full-card template into a sticker palette — add any number of the 8 existing designs to one card, each independently draggable and resizable (uniform scale), layered, and removable.

**Architecture:** Every existing preset component keeps rendering at its natural `CARD_SIZES[format]` size, completely unmodified; a sticker wraps it in a `transform: scale()` container to shrink/grow it as one unit. A new `StickerCanvasEditor`/`StickerCanvasRenderer` pair mirrors Custom's proven `CanvasEditor`/`CanvasRenderer` pair exactly (react-rnd overlay + plain export-safe renderer), operating on a new `PresetModeConfig.stickers: StickerElement[]` instead of `CustomModeConfig.elements`.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4, `react-rnd` (already a dependency, no new install needed).

## Global Constraints

- No test runner is configured in this repo. Verification per task is: `npx tsc --noEmit` (must be clean), `npm run lint` (must show no *new* issues beyond this repo's 3 pre-existing baseline warnings — `router` unused var and `react-hooks/set-state-in-effect` in `editor/page.tsx`, `baseUrl` unused var in `lib/strava.ts`), `npm run build`, and the manual browser check described in each task's Verify step.
- Stickers resize by **uniform scale only** — `lockAspectRatio` on every `Rnd`, matching the card's own current-format aspect ratio. No free stretch.
- At most one sticker per design — `StickerElement.id` always equals `StickerElement.templateId`, mirroring `CanvasElement.id === type`'s existing invariant.
- `StickerElement.heightPct` does not exist as a stored field — a sticker preserves the card's own aspect ratio, so its height-as-percent-of-card-height is always numerically equal to its `widthPct`. Only `widthPct` is stored; height is derived at every render/interaction site.
- None of the 8 existing template components (`BoldHeadlineTemplate`, `ReceiptTemplate`, `RetroLcdTemplate`, `EditorialBannerTemplate`, `IosWidgetTemplate`, `HandDrawnRouteTemplate`, `SplitsBarTemplate`, `PaceCurveTemplate`) are modified by this plan.
- Stickers get no font/color styling panel — they keep each design's fixed built-in look. Layering (bring-to-front/send-to-back) and removal are the only per-sticker controls.
- `StickerCanvasEditor` is a DOM sibling of `Card`, never a descendant — the same structural guarantee `CanvasEditor` already relies on to keep exported images free of selection chrome.

---

### Task 1: Data model, static sticker rendering, add/remove

**Files:**
- Modify: `src/lib/types.ts`
- Create: `src/lib/sticker-utils.ts`
- Create: `src/components/StickerCanvasRenderer.tsx`
- Modify: `src/components/Card.tsx`
- Modify: `src/components/editor/PresetControls.tsx`
- Modify: `src/app/editor/page.tsx`

**Interfaces:**
- Produces: `StickerElement { id: string; templateId: TemplateId; xPct: number; yPct: number; widthPct: number; zIndex: number }`; `PresetModeConfig { stickers: StickerElement[] }` (replaces the old `{ templateId: TemplateId }` shape).
- Produces (from `src/lib/sticker-utils.ts`): `createDefaultSticker(templateId: TemplateId, existingCount: number): StickerElement`.
- Produces: `StickerCanvasRenderer` (default export, props `{ activity, format, stickers, renderableIds: Set<TemplateId> }`).
- Consumes: `TEMPLATES`, `TEMPLATE_ORDER` from `src/lib/templates.ts` (pre-existing, unchanged).

- [ ] **Step 1: Replace `PresetModeConfig` and add `StickerElement` in `src/lib/types.ts`**

Replace:

```ts
export interface PresetModeConfig {
  templateId: TemplateId
}
```

with:

```ts
export interface StickerElement {
  id: string
  templateId: TemplateId
  xPct: number
  yPct: number
  widthPct: number
  zIndex: number
}

export interface PresetModeConfig {
  stickers: StickerElement[]
}
```

- [ ] **Step 2: Create `src/lib/sticker-utils.ts`**

```ts
import type { StickerElement, TemplateId } from './types'

const DEFAULT_WIDTH_PCT = 55

export function createDefaultSticker(templateId: TemplateId, existingCount: number): StickerElement {
  const stagger = (existingCount % 5) * 4
  return {
    id: templateId,
    templateId,
    xPct: 10 + stagger,
    yPct: 10 + stagger,
    widthPct: DEFAULT_WIDTH_PCT,
    zIndex: existingCount + 1,
  }
}
```

- [ ] **Step 3: Create `src/components/StickerCanvasRenderer.tsx`**

```tsx
'use client'

import type { WorkoutActivity, CardFormat, StickerElement, TemplateId } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import { TEMPLATES } from '@/lib/templates'

interface Props {
  activity: WorkoutActivity
  format: CardFormat
  stickers: StickerElement[]
  renderableIds: Set<TemplateId>
}

export default function StickerCanvasRenderer({ activity, format, stickers, renderableIds }: Props) {
  const { width, height } = CARD_SIZES[format]

  return (
    <>
      {stickers.map((s) => {
        if (!renderableIds.has(s.templateId)) return null
        const Template = TEMPLATES[s.templateId].component
        const stickerScale = s.widthPct / 100
        return (
          <div
            key={s.id}
            style={{
              position: 'absolute',
              left: `${s.xPct}%`,
              top: `${s.yPct}%`,
              width: `${s.widthPct}%`,
              height: `${s.widthPct}%`, // heightPct === widthPct: uniform scale of the card's own shape
              zIndex: s.zIndex,
              overflow: 'hidden',
              borderRadius: 8,
              boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
            }}
          >
            <div
              style={{
                width,
                height,
                transform: `scale(${stickerScale})`,
                transformOrigin: 'top left',
              }}
            >
              <Template activity={activity} format={format} />
            </div>
          </div>
        )
      })}
    </>
  )
}
```

- [ ] **Step 4: Update `src/components/Card.tsx`**

Full file:

```tsx
'use client'

import { forwardRef } from 'react'
import type { WorkoutActivity, EditorConfig, TemplateId } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import CanvasRenderer from './CanvasRenderer'
import StickerCanvasRenderer from './StickerCanvasRenderer'

export { CARD_SIZES }

interface Props {
  activity: WorkoutActivity
  config: EditorConfig
  stickerRenderableIds: Set<TemplateId>
}

const Card = forwardRef<HTMLDivElement, Props>(({ activity, config, stickerRenderableIds }, ref) => {
  const { format, backgroundImage, mode } = config
  const { width, height } = CARD_SIZES[format]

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
        {mode === 'preset' ? (
          <StickerCanvasRenderer
            activity={activity}
            format={format}
            stickers={config.preset.stickers}
            renderableIds={stickerRenderableIds}
          />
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

This drops the `TEMPLATES` import (no longer needed here — `StickerCanvasRenderer` owns template lookup) and the old single-template branch.

- [ ] **Step 5: Rewrite `src/components/editor/PresetControls.tsx`**

Full file (add/remove only in this task — selection, layering, and a dedicated remove button come in Task 2):

```tsx
'use client'

import type { StickerElement, TemplateId } from '@/lib/types'
import { TEMPLATES, TEMPLATE_ORDER } from '@/lib/templates'
import { createDefaultSticker } from '@/lib/sticker-utils'
import { Label } from './ui'

interface Props {
  stickers: StickerElement[]
  onChange: (stickers: StickerElement[]) => void
  hasRoute: boolean
  hasSplits: boolean
  hasPaceCurveData: boolean
}

export default function PresetControls({ stickers, onChange, hasRoute, hasSplits, hasPaceCurveData }: Props) {
  function isPlaced(id: TemplateId) {
    return stickers.some((s) => s.templateId === id)
  }

  function toggle(id: TemplateId) {
    if (isPlaced(id)) {
      onChange(stickers.filter((s) => s.templateId !== id))
    } else {
      onChange([...stickers, createDefaultSticker(id, stickers.length)])
    }
  }

  return (
    <section>
      <Label>Stickers</Label>
      <div className="grid grid-cols-2 gap-2 mt-2">
        {TEMPLATE_ORDER.map((id) => {
          const tpl = TEMPLATES[id]
          const needsRoute = id === 'handDrawnRoute' && !hasRoute
          const needsSplitsBar = id === 'splitsBar' && !hasSplits
          const needsPaceCurve = id === 'paceCurve' && !hasPaceCurveData
          const disabled = needsRoute || needsSplitsBar || needsPaceCurve
          const placed = isPlaced(id)
          const title = needsRoute
            ? 'This activity has no GPS route data'
            : needsSplitsBar || needsPaceCurve
              ? 'This activity has no lap/split data'
              : undefined
          return (
            <button
              key={id}
              onClick={() => !disabled && toggle(id)}
              disabled={disabled}
              title={title}
              className={`relative h-14 rounded-xl overflow-hidden border-2 flex items-center justify-center transition-all ${
                placed ? 'border-orange-500 scale-[1.02]' : 'border-transparent'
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
      <p className="mt-2 text-xs text-white/30">Tap a sticker to add it to the card.</p>
    </section>
  )
}
```

- [ ] **Step 6: Wire it all up in `src/app/editor/page.tsx`**

Update `LOADING_CONFIG` and `getDefaultConfig`'s `preset` field:

```ts
const LOADING_CONFIG: EditorConfig = {
  mode: 'custom',
  format: 'story',
  custom: { elements: [] },
  preset: { stickers: [] },
}

function getDefaultConfig(activity: WorkoutActivity): EditorConfig {
  const hasRoute = !!activity.latlng?.length
  return {
    mode: 'custom',
    format: 'story',
    custom: { elements: createDefaultLayout(hasRoute) },
    preset: { stickers: [] },
  }
}
```

Add `TemplateId` to the type import and `TEMPLATE_ORDER` stays imported (already is):

```ts
import type { WorkoutActivity, EditorConfig, ElementType, TemplateId } from '@/lib/types'
```

Replace the `effectiveTemplateId`/`effectiveConfig` block:

```ts
  const effectiveTemplateId =
    !hasRoute && config.preset.templateId === 'handDrawnRoute' ? TEMPLATE_ORDER[0] : config.preset.templateId
  const effectiveConfig: EditorConfig =
    config.mode === 'preset' ? { ...config, preset: { templateId: effectiveTemplateId } } : config
```

with:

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

Update the `<Card>` call — pass `config` directly (no more `effectiveConfig`) plus the new prop:

```tsx
            <Card ref={cardRef} activity={activity} config={config} stickerRenderableIds={stickerRenderableIds} />
```

Update the `<PresetControls>` call:

```tsx
            <PresetControls
              stickers={config.preset.stickers}
              onChange={(stickers) => setConfig({ ...config, preset: { stickers } })}
              hasRoute={hasRoute}
              hasSplits={hasSplits}
              hasPaceCurveData={hasPaceCurveData}
            />
```

- [ ] **Step 7: Verify**

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Expected: all clean (lint shows only the 3 pre-existing baseline issues). Then `npm run dev`: switch to the Presets tab, tap a few different stickers — confirm each appears on the card at a staggered default position (not draggable yet, that's Task 2), tap a placed one again to confirm it's removed. Confirm Hand-drawn Route/Splits Bar/Pace Curve stay disabled with the correct tooltip on activities lacking that data. Confirm the Custom tab is completely unaffected. Confirm export still produces a correct image with whatever stickers are placed.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "Add sticker data model, static rendering, and add/remove to Presets"
```

---

### Task 2: Drag, resize, select, layer, and remove

**Files:**
- Create: `src/components/StickerCanvasEditor.tsx`
- Modify: `src/components/editor/PresetControls.tsx`
- Modify: `src/app/editor/page.tsx`

**Interfaces:**
- Consumes: `StickerElement`, `TemplateId`, `CardFormat`, `CARD_SIZES` (Task 1); `TEMPLATES` (pre-existing).
- Produces: `StickerCanvasEditor` (default export, props `{format, stickers, selectedId, onSelect, onChange, scale, renderableIds}`); `PresetControls` gains `selectedId: string | null` and `onSelect: (id: string | null) => void` props, and its swatch click behavior changes from toggle-remove to select-if-placed (removal moves to a dedicated button).

- [ ] **Step 1: Create `src/components/StickerCanvasEditor.tsx`**

```tsx
'use client'

import { Rnd } from 'react-rnd'
import type { StickerElement, CardFormat, TemplateId } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import { TEMPLATES } from '@/lib/templates'

interface Props {
  format: CardFormat
  stickers: StickerElement[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onChange: (stickers: StickerElement[]) => void
  scale: number
  renderableIds: Set<TemplateId>
}

export default function StickerCanvasEditor({ format, stickers, selectedId, onSelect, onChange, scale, renderableIds }: Props) {
  const { width, height } = CARD_SIZES[format]
  const aspectRatio = width / height

  function updateSticker(id: string, patch: Partial<StickerElement>) {
    onChange(stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  return (
    <div
      style={{ position: 'absolute', top: 0, left: 0, width, height, zIndex: 2, isolation: 'isolate' as const }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onSelect(null)
      }}
    >
      {stickers.map((s) => {
        if (!renderableIds.has(s.templateId)) return null
        const isSelected = s.id === selectedId
        const boxWidth = (s.widthPct / 100) * width
        const boxHeight = boxWidth / aspectRatio
        return (
          <Rnd
            key={s.id}
            scale={scale}
            bounds="parent"
            lockAspectRatio={aspectRatio}
            size={{ width: boxWidth, height: boxHeight }}
            position={{ x: (s.xPct / 100) * width, y: (s.yPct / 100) * height }}
            style={{ zIndex: s.zIndex }}
            onDragStart={() => onSelect(s.id)}
            onResizeStart={() => onSelect(s.id)}
            onDragStop={(_e, d) => {
              updateSticker(s.id, {
                xPct: (d.x / width) * 100,
                yPct: (d.y / height) * 100,
              })
            }}
            onResizeStop={(_e, _dir, ref, _delta, position) => {
              updateSticker(s.id, {
                widthPct: (ref.offsetWidth / width) * 100,
                xPct: (position.x / width) * 100,
                yPct: (position.y / height) * 100,
              })
            }}
          >
            <div
              onClick={(e) => {
                e.stopPropagation()
                onSelect(s.id)
              }}
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                boxSizing: 'border-box',
                border: isSelected ? '2px solid #FF6B35' : '1px dashed rgba(255,255,255,0.35)',
                borderRadius: 8,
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
                  {TEMPLATES[s.templateId].label}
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

`lockAspectRatio={aspectRatio}` (a number, not `true`) is what forces every resize to scale uniformly rather than stretch — react-rnd interprets a numeric `lockAspectRatio` as the enforced width/height ratio for that instance regardless of its starting size.

- [ ] **Step 2: Rewrite `src/components/editor/PresetControls.tsx`**

Full file:

```tsx
'use client'

import type { StickerElement, TemplateId } from '@/lib/types'
import { TEMPLATES, TEMPLATE_ORDER } from '@/lib/templates'
import { createDefaultSticker } from '@/lib/sticker-utils'
import { Label } from './ui'

interface Props {
  stickers: StickerElement[]
  onChange: (stickers: StickerElement[]) => void
  hasRoute: boolean
  hasSplits: boolean
  hasPaceCurveData: boolean
  selectedId: string | null
  onSelect: (id: string | null) => void
}

export default function PresetControls({
  stickers,
  onChange,
  hasRoute,
  hasSplits,
  hasPaceCurveData,
  selectedId,
  onSelect,
}: Props) {
  const selected = stickers.find((s) => s.id === selectedId) ?? null

  function isPlaced(id: TemplateId) {
    return stickers.some((s) => s.templateId === id)
  }

  function handleSwatchClick(id: TemplateId, disabled: boolean) {
    if (disabled) return
    if (isPlaced(id)) {
      onSelect(id)
    } else {
      const sticker = createDefaultSticker(id, stickers.length)
      onChange([...stickers, sticker])
      onSelect(sticker.id)
    }
  }

  function removeSelected() {
    if (!selected) return
    onChange(stickers.filter((s) => s.id !== selected.id))
    onSelect(null)
  }

  function updateSelected(patch: Partial<StickerElement>) {
    if (!selected) return
    onChange(stickers.map((s) => (s.id === selected.id ? { ...s, ...patch } : s)))
  }

  function bringToFront() {
    if (!selected) return
    const maxZ = Math.max(0, ...stickers.map((s) => s.zIndex))
    updateSelected({ zIndex: maxZ + 1 })
  }

  function sendToBack() {
    if (!selected) return
    const minZ = Math.min(0, ...stickers.map((s) => s.zIndex))
    updateSelected({ zIndex: minZ - 1 })
  }

  return (
    <div className="flex flex-col gap-5 text-sm">
      <section>
        <Label>Stickers</Label>
        <div className="grid grid-cols-2 gap-2 mt-2">
          {TEMPLATE_ORDER.map((id) => {
            const tpl = TEMPLATES[id]
            const needsRoute = id === 'handDrawnRoute' && !hasRoute
            const needsSplitsBar = id === 'splitsBar' && !hasSplits
            const needsPaceCurve = id === 'paceCurve' && !hasPaceCurveData
            const disabled = needsRoute || needsSplitsBar || needsPaceCurve
            const placed = isPlaced(id)
            const title = needsRoute
              ? 'This activity has no GPS route data'
              : needsSplitsBar || needsPaceCurve
                ? 'This activity has no lap/split data'
                : undefined
            return (
              <button
                key={id}
                onClick={() => handleSwatchClick(id, disabled)}
                disabled={disabled}
                title={title}
                className={`relative h-14 rounded-xl overflow-hidden border-2 flex items-center justify-center transition-all ${
                  placed && selectedId === id
                    ? 'border-orange-500 scale-[1.02]'
                    : placed
                      ? 'border-orange-500/50'
                      : 'border-transparent'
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
        <p className="mt-2 text-xs text-white/30">Tap a sticker to add it, drag it into place. Tap a placed one to select it.</p>
      </section>

      {selected && (
        <section className="flex flex-col gap-2 pt-3 border-t border-white/10">
          <Label>Selected: {TEMPLATES[selected.templateId].label}</Label>
          <div className="flex gap-2">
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
          <button
            onClick={removeSelected}
            className="w-full py-1.5 rounded-lg text-xs font-semibold border border-red-500/30 text-red-400 hover:border-red-500/60 transition-all"
          >
            Remove sticker
          </button>
        </section>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Wire selection into `src/app/editor/page.tsx`**

Add state, alongside the existing `selectedId` (Custom's):

```ts
  const [stickerSelectedId, setStickerSelectedId] = useState<string | null>(null)
```

Add the import:

```ts
import StickerCanvasEditor from '@/components/StickerCanvasEditor'
```

Render `StickerCanvasEditor` as a sibling of the existing `CanvasEditor` conditional, inside the same scaled preview wrapper:

```tsx
            <Card ref={cardRef} activity={activity} config={config} stickerRenderableIds={stickerRenderableIds} />
            {config.mode === 'custom' && (
              <CanvasEditor
                format={config.format}
                elements={config.custom.elements}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onChange={(elements) => setConfig({ ...config, custom: { elements } })}
                scale={scale}
                renderableTypes={renderableTypes}
              />
            )}
            {config.mode === 'preset' && (
              <StickerCanvasEditor
                format={config.format}
                stickers={config.preset.stickers}
                selectedId={stickerSelectedId}
                onSelect={setStickerSelectedId}
                onChange={(stickers) => setConfig({ ...config, preset: { stickers } })}
                scale={scale}
                renderableIds={stickerRenderableIds}
              />
            )}
```

Update the `<PresetControls>` call to pass selection through:

```tsx
            <PresetControls
              stickers={config.preset.stickers}
              onChange={(stickers) => setConfig({ ...config, preset: { stickers } })}
              hasRoute={hasRoute}
              hasSplits={hasSplits}
              hasPaceCurveData={hasPaceCurveData}
              selectedId={stickerSelectedId}
              onSelect={setStickerSelectedId}
            />
```

- [ ] **Step 4: Verify**

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Then in the browser: on the Presets tab, add 3-4 different stickers — confirm each is draggable, and resizing from a corner scales it proportionally (grab an edge handle too, if react-rnd exposes one, and confirm it still can't stretch out of proportion since `lockAspectRatio` is set). Click a placed sticker's swatch in the sidebar and confirm it selects the same sticker highlighted on canvas (and vice versa — clicking on canvas updates the sidebar's "Selected:" section). Overlap two stickers, use Bring to front/Send to back, confirm the visual stacking changes. Click "Remove sticker" and confirm it disappears from the canvas and its swatch returns to the unplaced state. Confirm export still shows no selection borders/handles regardless of what's selected when you export.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "Add drag, resize, selection, layering, and removal for stickers"
```

---

### Task 3: Final verification pass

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

- **Multiple stickers at once:** place all 8 designs (on an activity with GPS + lap data so none are gated) onto one card, confirm all render correctly as miniatures and none of the 8 template components show any layout breakage at the default 55% width — if any design is illegibly small or clipped at the default size, note it (this is the one place a template-level fix might be warranted despite the "don't touch template internals" constraint — flag it for a follow-up rather than silently patching, since it's outside this plan's stated scope).
- **Format switch:** with several stickers placed, switch through all 5 formats and confirm each sticker's shape (aspect ratio) updates to match the new format, without needing to re-add them.
- **Gating:** on a routeless activity, confirm Hand-drawn Route stays disabled-to-add; on a splitless activity, confirm Splits Bar/Pace Curve do too — and if a template with data-dependent content (e.g. Hand-drawn Route) is somehow already placed and then becomes ungated (shouldn't happen via normal UI since there's no cross-activity persistence yet, but verify `StickerCanvasRenderer`/`StickerCanvasEditor`'s `renderableIds` check degrades it silently rather than crashing, consistent with Custom's equivalent behavior).
- **Layering + removal:** overlap 3+ stickers, confirm z-order controls work predictably across repeated bring-to-front/send-to-back presses, confirm removal via the sidebar button and reconfirm the swatch grid reflects it immediately.
- **Export:** download both a transparent PNG and (with a background photo) a composited JPG with several stickers placed and one selected — confirm the exported image matches the live (unselected-chrome) appearance exactly.
- **Regression check:** confirm the Custom tab (all 10 elements, drag/resize/style/save-load) is completely unaffected, and confirm switching between Custom and Presets tabs preserves each tab's own selection/arrangement independently.

- [ ] **Step 3: Commit any fixes found during verification**

If Step 2 surfaces a bug, fix it, re-run Step 1, and commit:

```bash
git add -A
git commit -m "Fix issues found in final verification pass"
```

If nothing needed fixing, skip this step (no empty commit).
