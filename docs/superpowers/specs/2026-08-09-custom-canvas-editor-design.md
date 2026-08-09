# Custom canvas editor

## Context

The editor currently offers one flat gallery of 7 fixed templates (see
`2026-08-07-creative-templates-design.md`); only "Minimal" exposes any
per-stat control (a checkbox grid), and no template supports repositioning,
resizing, or restyling anything. The user wants a CapCut-style build-your-own
mode: freely place, resize, and style individual stat elements on the card,
alongside the existing curated designs.

This is the first of several planned sub-projects toward that larger goal:

1. **This spec** — canvas engine (drag + resize) + a new Custom tab.
2. *(later)* Migrate the 6 remaining Presets onto the same canvas model, so
   their elements become movable/resizable too, not just Custom's.
3. *(later)* Splits/laps support — new data plumbing (no source currently
   parses lap boundaries: Strava's activity fetch, the FIT parser, and the
   GPX parser all discard or never request them) plus a new element type.

## Goals

- A new **Custom** tab where the user builds their own layout: toggle which
  stats/elements appear, then freely drag and resize each one on the card.
- Per-element styling: font (curated set) and color; stat chips additionally
  get a background color + opacity control.
- Elements can overlap, with simple bring-to-front/send-to-back layering.
- Custom layouts can be saved ("My Template") and reapplied to other
  activities later.
- The existing 7-template gallery becomes the **Presets** tab, minus
  Minimal (retired — Custom's default starting layout covers and exceeds
  what Minimal did, so keeping both would be redundant).
- Card formats expand from 3 to 5 (see Formats below), available to both
  tabs.
- Touch and mouse both work for drag/resize.
- Export (`html-to-image` JPG/PNG) keeps working unchanged for both tabs,
  and never includes editor chrome (selection handles, borders) in the
  output image.

## Non-goals (this sub-project)

- Rotation or snapping/alignment guides — only move + resize.
- Making the 6 Presets individually movable/resizable — they stay fixed
  layouts for now (sub-project 2, later).
- Splits/laps data or a splits element (sub-project 3, later).
- A native mobile app — the current web/React/`localStorage`/
  `html-to-image` stack is compatible with a later Capacitor wrap without
  rework; no changes needed now to keep that door open.
- Multiple photo elements, or making the background photo itself
  draggable/resizable — it stays a fixed full-bleed underlay, exactly as
  today.

## Formats

`CARD_SIZES` grows from 3 fixed entries to an open, extensible set. Five
for now, keeping the existing ~400px baseline scale:

| Format | Ratio | Size (px) | Use case |
|---|---|---|---|
| Story | 9:16 | 390×693 | *(existing)* IG/TikTok story |
| Square | 1:1 | 400×400 | *(existing)* IG feed square |
| Post | 4:5 | 400×500 | *(existing)* IG feed portrait |
| Landscape | 16:9 | 693×390 | YouTube thumbnail, Twitter/X card |
| Pin | 2:3 | 400×600 | Pinterest-style tall portrait |

The format picker UI must handle N formats (horizontally scrollable chip
row), not assume exactly 3, so more can be added later without UI rework.

## Custom tab

**Elements** (toggle-to-add, each independently movable/resizable once
added): Distance, Time, Pace/Speed, Elevation, Heart Rate, Calories,
Cadence, Route Map, and one combined **Name & Date** text block (activity
name + date + sport icon/label grouped as a single draggable unit, matching
how Minimal grouped them). Checking a toggle drops that element onto the
canvas at a sensible default position/size; unchecking removes it. The
background photo is not in this list — it's the fixed underlay, set via the
existing Upload Photo control.

**First-time canvas is not blank** — before any manual edits, it's
pre-populated with a default arrangement approximating the old Minimal
layout (hero distance number, 2×2 stat grid, Name & Date header, route map
when present), so there's an immediately-usable starting point to drag from
rather than an empty page.

**Styling panel** (shown for the currently-selected element):
- **Font** — curated set of 8, all already-self-hosted or newly added via
  `next/font/google` (same reliability requirement as the Presets spec: no
  runtime `<link>`/`@import`, since `html-to-image` needs fonts loaded
  before it snapshots the DOM): Geist Sans, Geist Mono, Anton, Space Mono,
  Playfair Display, Caveat, **Bebas Neue** *(new)*, **Oswald** *(new)*.
- **Text color** — color picker, applies to every element type.
- **Chip background color + opacity** — stat chips only (replaces the
  fixed `rgba(0,0,0,0.4)` chip background every template currently hard-codes).
- Route Map reuses its existing line-`color` prop as its color control (no
  chip background — it's not a chip).

**Layering:** elements may overlap freely. Selecting an element shows a
small bring-to-front / send-to-back control. No full layers-list panel for
this pass.

**Touch support:** drag and resize must work with both mouse and touch
from the start (not a later pass), since the rest of the app is already
responsive.

## Presets tab

Unchanged from the existing 7-template gallery, minus **Minimal**, which is
retired: Bold Headline, Receipt, Retro LCD Timer, Editorial Banner, iOS
Widget, Hand-drawn Route. These stay fixed, non-draggable layouts in this
sub-project (see Non-goals). The format picker above the tabs now offers
all 5 formats to Presets too, not just the original 3 — every existing
template component must render sensibly at Landscape and Pin sizes, not
just Story/Square/Post (same "omit what doesn't fit, never clip" bar the
original template spec already holds them to).

## Persistence — "My Template"

Saved to `localStorage` (matching the app's existing storage pattern —
`garmin_activity_*`, `strava_import_activity_*` — no backend/auth exists in
this app, and none is introduced here). Save action prompts for a name and
stores `{ id, name, format, elements[] }` under a `custom_templates` key
(an array, supporting multiple saved templates). A "Load Template" picker
in the Custom tab reapplies a saved layout's positions/sizes/styles/chosen
elements to whatever activity is currently open — stat *values* always
recompute live from that activity's data; only structure and styling are
persisted.

## Architecture

**`EditorConfig` restructures** to carry both modes independently, so
switching tabs to peek at the other doesn't discard in-progress edits:

```ts
type ElementType =
  | 'distance' | 'time' | 'pace' | 'elevation' | 'heartRate'
  | 'calories' | 'cadence' | 'route' | 'nameDate'

interface CanvasElement {
  id: string
  type: ElementType
  xPct: number       // 0-100, left edge as % of card width
  yPct: number        // 0-100, top edge as % of card height
  widthPct: number
  heightPct: number
  zIndex: number
  font: FontId
  color: string
  chipColor?: string   // stat-chip types only
  chipOpacity?: number // stat-chip types only
}

interface CustomModeConfig {
  elements: CanvasElement[]
}

interface PresetModeConfig {
  templateId: TemplateId  // 'minimal' removed from TemplateId
  showStats: ShowStats
  showRoute: boolean
  showName: boolean
}

interface EditorConfig {
  mode: 'custom' | 'preset'
  format: CardFormat
  backgroundImage?: string
  custom: CustomModeConfig
  preset: PresetModeConfig
}
```

Positions/sizes are **percentages** of card width/height, not fixed pixels,
so a layout built on one format roughly carries over when switching formats
instead of breaking outright (large aspect-ratio jumps, e.g. Story →
Landscape, will still usually need manual nudging).

**Interaction library:** `react-rnd` for drag + resize. Rejected
alternatives: hand-rolled pointer-event handling (all the touch/resize/
clamping edge cases would be built and debugged from scratch for no
benefit over an existing library) and `react-moveable` (adds rotation,
snap-guides, and grouping — none requested, not worth the larger API
surface and bundle size). `react-rnd` doesn't provide layer ordering, so
the bring-to-front/send-to-back control is custom, operating on each
element's `zIndex`.

**Edit vs. export rendering split:** the Custom canvas has two render
modes sharing one element-layout core:
- *Editable* — each element wrapped in `react-rnd`, with selection
  handles, resize grips, and the layering control visible.
- *Export* — same elements rendered as plain positioned `<div>`s, zero
  editor chrome. This is the mode always used for the `html-to-image`
  capture, regardless of what's currently selected/being-dragged in the
  live editor, so exported images never show handles or borders.

**Components:**
- `src/components/CanvasEditor.tsx` *(new)* — renders `CustomModeConfig`
  in editable mode: toggle list, `react-rnd`-wrapped elements, styling
  panel for the selection, layering control.
- `src/components/CanvasRenderer.tsx` *(new)* — renders `CustomModeConfig`
  in plain/export mode; used both for the live Custom-tab preview
  underneath the editable overlay and for the export snapshot.
- `src/components/Card.tsx` — gains a mode branch: `preset` renders
  `TEMPLATES[templateId].component` as today; `custom` renders
  `CanvasRenderer`.
- `src/app/editor/page.tsx` — sidebar becomes a Custom/Presets tab switch;
  format picker moves above both tabs and grows to 5 options.
- `src/lib/types.ts` — the `EditorConfig`/`CanvasElement` types above;
  `TemplateId` drops `'minimal'`.
- `src/lib/templates.ts` — drop the `minimal` entry and its import;
  `MinimalTemplate.tsx` is deleted (its layout lives on only as the
  Custom tab's default starting arrangement, ported into
  `CanvasEditor.tsx`'s default-elements logic).
- `src/app/layout.tsx` — add `Bebas_Neue` and `Oswald` via
  `next/font/google`, following the existing pattern.
- `src/lib/custom-templates.ts` *(new)* — `localStorage` read/write helpers
  for the `custom_templates` key (save, load, list, delete).

## Testing

No test runner in this repo (unchanged constraint). Verification is
`npx tsc --noEmit` / `npm run lint` / `npm run build` (clean, no new
issues beyond this repo's existing 3 baseline lint warnings) plus a manual
browser matrix: drag and resize every element type; switch formats and
confirm the layout carries over reasonably; save a Custom template, reload
the page, and load it back onto a different activity; confirm Minimal no
longer appears in Presets; confirm an exported PNG/JPG shows no selection
handles/borders; confirm drag/resize works under touch emulation (Chrome
DevTools device toolbar) as well as mouse; confirm all 6 remaining Presets
render without clipping at the two new formats (Landscape, Pin).

## Open questions

None outstanding — all scope decisions were made during brainstorming.
