# Creative stat-card templates

## Context

The editor currently renders one configurable "dashboard" card (`StatsCard`):
a theme picker (6 flat-color/gradient swatches), a stat checkbox grid, and a
background mode switch (theme fill / uploaded photo / transparent). It works,
but it looks like an analytics widget, not something fun to post.

Reference material: `creatives/` (screenshots of the Relay running app) shows
a different product shape entirely — a gallery of fixed, opinionated overlay
designs (a receipt-style stat list, a retro LCD timer, an iOS-widget
lookalike, an editorial serif banner, a hand-drawn route doodle, etc.), each
rendered on top of the user's own photo, exported either composited or as a
transparent sticker.

Decisions made during brainstorming:
- **Composition model**: one fixed template at a time, chosen from a gallery
  (not Relay's freeform drag/resize multi-sticker composer — too large a
  build for this app).
- **Template count**: 6 new creative templates + the existing card kept as
  a 7th ("Minimal") option.
- **Background**: always transparent by default. The flat theme-color-fill
  mode is removed entirely. An uploaded photo is an underlay for
  preview/compositing, not a required input.
- **Color**: each template ships one fixed palette/font. No per-template
  color picker.

## Goals

- Replace the single generic card with a gallery of 7 selectable templates,
  each visually distinct and each addressing a different aesthetic from the
  reference material.
- Make transparent-background the default and only non-photo state; remove
  flat color-fill backgrounds.
- Keep the existing export flow (JPG composited with photo / transparent
  PNG) working for every template.
- Keep the "Minimal" template as the one place per-stat toggles still make
  sense; the other 6 templates are fixed layouts (they show a
  template-appropriate fixed subset of stats, omitting any field the
  activity doesn't have).

## Non-goals

- Freeform multi-sticker placement/dragging/resizing.
- Per-template color customization.
- Cloning Relay's meme templates (fake captcha, fake Getty caption, etc.) or
  its "100+ designs" scale — this is a curated set of 7, designed to be easy
  to extend later (each template is an isolated component + registry entry).
- Any change to the Strava/Garmin upload or parsing flow.

## Template gallery

Each template is a self-contained component that receives `{ activity,
format }` and renders only its own foreground content — sizing, optional
photo underlay, and the legibility gradient are handled once by a shared
wrapper (see Architecture).

1. **Minimal** (existing card, restyled)
   - Clean white text, subtle drop shadow for legibility over any photo.
   - The only template with the existing stat-toggle grid (distance, time,
     pace, elevation, heart rate, calories, cadence) and the activity-name /
     sport-icon header.
   - Background is now always transparent-or-photo (no flat color fill).

2. **Bold Headline**
   - Huge condensed sans (Anton) distance number floating directly over the
     photo/transparency, drop shadow for legibility, no card/box.
   - Secondary row underneath: pace · time · avg HR (only the ones present).
   - Hero stat is always distance; if distance is 0 (e.g. a gym workout),
     fall back to duration as the hero number.

3. **Receipt**
   - White rounded card, dashed divider, monospace (Space Mono) stat rows:
     Distance, Pace, Time, Elevation, Avg HR, Calories — one row per field
     that exists on the activity, in that order.
   - Small "thank you for running" / activity date footer line for the
     receipt joke.

4. **Retro LCD Timer**
   - Dark bordered frame containing a large tabular-numeral (Space Mono)
     readout of moving time, styled with a subtle glow to read as a digital
     display.
   - Small caption below the frame: distance + pace.

5. **Editorial Banner**
   - Serif (Playfair Display) masthead-style headline using the sport label
     (e.g. "Morning Run", "Evening Ride" — time-of-day prefix derived from
     the local hour of `startDate`: 5–11 "Morning", 11–17 "Afternoon",
     17–21 "Evening", else "Night"; combined with the sport label from
     `getSportLabel`), with a ribbon/banner accent shape behind it.
   - Byline underneath: distance + pace.

6. **iOS Widget**
   - Black rounded-rect mimicking a native system widget (system font
     stack), showing the activity date, a label (sport type), and the
     distance as the big widget number — modeled on the "Mileage" widget
     screenshot in `creatives/`.

7. **Hand-drawn Route**
   - The activity's real GPS route (existing `RouteMap` path data) rendered
     with a sketchy/wobbly SVG filter instead of a clean line.
   - If the activity has no `latlng` data, this template is disabled/hidden
     in the gallery for that activity (falls back to showing Minimal
     selected instead).
   - A couple of small floating stat chips (distance, pace) near the route,
     plus a handwritten-style (Caveat) accent label.

Every template must degrade gracefully when a field is missing (no heart
rate from a plain GPX import, no route from a manual FIT without GPS,
etc.) — omit the row/element rather than showing a placeholder or zero.

## Background & export behavior

- `EditorConfig.transparentBg` is removed. Transparency is implicit:
  whenever `backgroundImage` is unset, the card is transparent (checkerboard
  in the editor preview, real alpha on export).
- Uploading a photo sets `backgroundImage`; removing it returns to
  transparent. No separate "Transparent" button is needed since it's the
  default state.
- Export stays two buttons:
  - **Download JPG** — composited with the uploaded photo. Disabled/hidden
    when no photo is uploaded (nothing to composite).
  - **Download Transparent PNG** — graphics only, always available
    regardless of whether a preview photo is loaded, for dropping onto
    anything in Instagram/TikTok.

## Architecture

- `src/components/templates/` — one component per template
  (`MinimalTemplate.tsx`, `BoldHeadlineTemplate.tsx`, `ReceiptTemplate.tsx`,
  `RetroLcdTemplate.tsx`, `EditorialBannerTemplate.tsx`,
  `IosWidgetTemplate.tsx`, `HandDrawnRouteTemplate.tsx`). Each exports a
  component with signature `{ activity: WorkoutActivity; format:
  CardFormat }`.
- `src/lib/templates.ts` — a `TEMPLATES` registry: id, label, a small
  preview swatch (static style object used for the gallery thumbnail, not a
  live render), and the component reference. Adding a template later means
  one new component file + one registry entry.
- `EditorConfig` (in `src/lib/types.ts`):
  - Replace `theme: EditorTheme` with `templateId: TemplateId`.
  - Remove `transparentBg`.
  - Keep `showStats` (used only by Minimal), `showRoute`/`showName` (used
    only by Minimal), `format`, `backgroundImage`.
- `StatsCard.tsx` is replaced by a thin `Card` wrapper: owns `CARD_SIZES`
  sizing, the optional photo `backgroundImage` + legibility gradient, and
  renders `TEMPLATES[templateId].component({ activity, format })` inside.
- `RouteMap.tsx` gains an optional `sketchy?: boolean` prop that applies an
  SVG `feTurbulence`/`feDisplacementMap` filter to the same computed path,
  instead of a second route-drawing component — the hand-drawn template
  reuses the real GPS-derived line.
- `EditorControls.tsx`: the Theme-swatch grid is replaced by a template
  gallery grid (7 thumbnails using the registry's preview swatches); the
  stat-toggle section only renders when `templateId === 'minimal'`; the
  Background section drops the "Theme" button, keeping "Upload Photo" /
  "Remove photo".
- New fonts via `next/font/google` in `src/app/layout.tsx`, following the
  existing Geist Sans/Mono pattern: `Anton`, `Space_Mono`, `Playfair_Display`,
  `Caveat`. Self-hosted so they're guaranteed loaded before `html-to-image`
  captures the export (no FOUT risk).

## Testing

- No existing automated tests in this repo (confirmed: no test runner
  configured). Verification is manual: `npm run build` for a clean
  compile, then exercise each of the 7 templates in the browser against at
  least one Garmin-FIT-imported activity and one Strava-GPX-imported
  activity (to cover the "missing heart rate", "missing route" degradation
  paths), for all 3 formats (story/square/post), for both transparent and
  photo-uploaded backgrounds.

## Open questions

None outstanding — all scope decisions were made during brainstorming.
