# Sticker presets (architecture)

## Context

Presets today are single-select, full-card templates: `PresetModeConfig {
templateId: TemplateId }`, rendered by `Card.tsx` as
`TEMPLATES[templateId].component` filling the entire card. Picking a new
one replaces whatever was there. The user wants Presets to work like
stickers instead: add as many of the 8 existing designs (Bold Headline,
Receipt, Retro LCD, Editorial Banner, iOS Widget, Hand-drawn Route, Splits
Bar, Pace Curve) as they want onto one card, each independently movable and
resizable, layered on top of each other and/or a background photo.

This is the first of two sub-projects toward that:

1. **This spec** — the sticker architecture itself: multi-instance
   placement, drag/resize/layer, reusing the 8 existing designs unmodified.
2. *(later)* Sticker library expansion — new designs (street sign, subway
   sign, etc.) and style variants (e.g. a smooth-curve alternative to Pace
   Curve's jagged line), each just a new entry in the same system this
   spec builds.

## Goals

- Presets becomes a **sticker palette**: click an unplaced design to add
  it to the card at a default position/size; click a placed one again to
  remove it — same toggle interaction Custom's element list already uses.
- Placed stickers are freely draggable and resizable (uniform scale,
  aspect-ratio-locked — see Architecture), with the same bring-to-
  front/send-to-back layering Custom elements already have.
- All 8 existing preset components are reused **completely unmodified** —
  this is an architecture/wiring change, not a rewrite of the designs.
- Data-availability gating (Hand-drawn Route needs GPS, Splits Bar/Pace
  Curve need lap data) carries over from today's single-select gating,
  applied per-sticker in the palette — same `hasRoute`/`hasSplits`
  mechanism Custom already uses via `renderableTypes`.
- Presets keeps its own tab and its own independent canvas/state
  (`PresetModeConfig`), structurally mirroring Custom's `CanvasEditor`/
  `CanvasRenderer` pair but not sharing state with it — no mixing a
  sticker and a Custom stat-chip on the same canvas in this round.

## Non-goals

- Merging Custom and Presets into one canvas/tab (explicitly decided
  against — two separate tabs, two separate element lists).
- Multiple instances of the *same* sticker design (one of each design at a
  time, matching Custom's existing `id === type` invariant).
- Free (non-uniform) resize/stretch — stickers scale proportionally only.
- New sticker designs or style variants — sub-project 2, later. This round
  wires up exactly the 8 designs that already exist.
- Saving/loading sticker arrangements as reusable templates (Custom's "My
  Template" feature does not extend to Presets in this round).
- Any change to the 8 existing template components' internal code.

## Architecture

**Rendering a sticker as a scaled miniature of its full-card design.**
Every existing template component (`BoldHeadlineTemplate`, `ReceiptTemplate`,
etc.) is coded to fill `CARD_SIZES[format]` exactly — internal font sizes,
layout math, all of it. Rather than rewriting each one to be arbitrarily
resizable, a sticker renders the *unmodified* template at its natural full
size inside an inner `width: CARD_SIZES[format].width, height:
CARD_SIZES[format].height` box, then applies `transform: scale(stickerScale)`
to shrink or grow that whole box as one unit — the same technique the
editor's own preview pane already uses to fit a full card into the screen
(`transform: scale(${scale})` in `editor/page.tsx`), just applied per-sticker
instead of to the whole card. Because it's a proportional scale of the
card's own shape, **a sticker's height-as-percent-of-card-height always
equals its width-as-percent-of-card-width** — so only `widthPct` needs to
be stored; height is derived at render time. This also means a sticker's
proportions automatically follow the current format (a Story-shaped
sticker becomes Square-shaped if you switch the card to Square format),
with no special-casing needed.

**Data model** (`src/lib/types.ts`):

```ts
export interface StickerElement {
  id: string          // === templateId (one design at a time)
  templateId: TemplateId
  xPct: number
  yPct: number
  widthPct: number     // heightPct is derived: equals widthPct, by construction
  zIndex: number
}

export interface PresetModeConfig {
  stickers: StickerElement[]
}
```

(Replaces today's `PresetModeConfig { templateId: TemplateId }`.)

**Two new components, mirroring Custom's pair exactly:**
- `StickerCanvasRenderer` (plain, no interactivity) — maps `stickers`,
  renders each as `<div style={scaled-wrapper}><TEMPLATES[templateId]
  .component activity={activity} format={format} /></div>` positioned via
  `xPct`/`yPct`/`widthPct`/(derived height)/`zIndex`. Used for both the live
  base layer (under the interactive overlay) and the `html-to-image` export
  capture — same chrome-free guarantee Custom's `CanvasRenderer` already
  gives.
- `StickerCanvasEditor` (interactive overlay, react-rnd-based) — visually
  identical role to `CanvasEditor`: transparent hit-boxes with a
  selection border and a floating label, drag support, and resize locked
  to the card's own aspect ratio (`lockAspectRatio` set to
  `CARD_SIZES[format].width / CARD_SIZES[format].height`) so corner-drag
  scales uniformly rather than stretching. Never part of what gets
  exported, for the same structural reason `CanvasEditor` isn't (it's a
  DOM sibling of `Card`, not a descendant).

**`PresetControls` rewrite** — from a single-select radio-style gallery to
a toggle-to-add grid: clicking an unplaced design's swatch adds a
`StickerElement` at a default position/size (staggered per existing-sticker
count, same pattern `createDefaultElement` already uses for Custom);
clicking a placed one's swatch removes it. A design that needs data the
current activity lacks (`handDrawnRoute`/`splitsBar`/`paceCurve`) is
disabled-to-add but stays removable if already present — identical
disabled/tooltip/removability rules Custom's element list already
implements, reusing the same `hasRoute`/`hasSplits` flags.

**`Card.tsx`** changes its `mode === 'preset'` branch from rendering a
single `Template` component to rendering `<StickerCanvasRenderer activity
format stickers={config.preset.stickers} />`. This removes the
`effectiveTemplateId`/`effectiveConfig` single-template-fallback logic in
`editor/page.tsx` entirely (gating is now per-sticker in the palette, not a
whole-mode fallback) in favor of a `stickerRenderableTypes`-style filter
mirroring Custom's `renderableTypes`, applied the same way in both
`StickerCanvasRenderer` (skip an unrenderable sticker) and
`StickerCanvasEditor` (skip drawing its hit-box) — so a sticker that's
already placed but currently un-renderable (e.g. a saved arrangement
opened on a different activity, if that ever exists) degrades exactly like
Custom elements already do, rather than crashing or rendering broken.

**Selection state** (`selectedId`, for the styling/layering controls) is
lifted the same way it already is for Custom — a second `stickerSelectedId`
state in `editor/page.tsx`, independent of Custom's, since switching tabs
shouldn't lose either selection.

## Testing

No test runner in this repo (unchanged constraint). Verification is
`npx tsc --noEmit` / `npm run lint` plus a manual browser matrix: add
several different stickers to one card, drag each, resize each from a
corner and confirm the OTHER corner/dimension moves proportionally (no
stretch), select one and use bring-to-front/send-to-back with an
overlapping sticker, confirm Hand-drawn Route/Splits Bar/Pace Curve
stickers are disabled-to-add on activities lacking that data but stay
removable if already placed, switch formats and confirm sticker shapes
follow the new format's aspect ratio, and confirm an exported PNG/JPG with
multiple stickers placed shows no selection chrome and matches the live
preview.

## Open questions

None outstanding — all scope decisions were made during brainstorming.
