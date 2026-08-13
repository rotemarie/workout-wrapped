# Sticker Library Realism Pass — Design Spec

**Status:** Approved by user, ready for planning.

## Goal

Add 19 new sticker designs to the existing Presets/sticker system, modeled directly on 21 real reference screenshots the user collected (`creatives/` folder) — a mix of Instagram Story template genres (boarding pass, poll, countdown) and real OS/app UI mimicry (AirDrop share sheet, iOS Calendar notification, Instagram post). The goal is to close the "looks generated" gap identified after the first 6-sticker expansion: photo-first compositing, authentic material mimicry (barcodes, dot-matrix-style digits, distressed lettering), and asymmetric/native layouts, instead of flat centered stat cards.

Bringing the total sticker count from 14 to 33.

## Reference mapping

21 screenshots collapse to 19 distinct designs (2 pairs were the same concept at different crops): the small/large nutrition label crops are one design (**Nutrition Facts Label**), and the mid-edit/finished pill-toolbar screenshots are one design (**Pill Toolbar + Pin**).

## Architecture

Unchanged from the existing 14-sticker pattern: each design is a new `TemplateId` literal + a `TEMPLATES`/`TEMPLATE_ORDER` entry + a standalone component under `src/components/templates/` with the `TemplateProps { activity, format }` contract. No changes to `StickerCanvasEditor`, `StickerCanvasRenderer`, `PresetControls`, or the sticker data model.

## Global principles

### 1. Data-binding, not decoration

Every design keeps its "app chrome" fixed (wordmarks, icon shapes, decorative buttons) — the same convention `IosWidgetTemplate` already uses (its green status dot and app-icon corner are fixed; date/hero-value/sport-label are real data). But every number/label slot that *could* bind to real `WorkoutActivity` data must. Three designs have no natural data analog and get an explicit reinterpretation (see their entries below): **Poll Card**, **Digital Time Widget** (was "Countdown"), and the **Instagram Post Card**'s like-count slot.

### 2. Photo-first posture with fallback scrim

8 designs (Group B below) render with a transparent background, meant to sit on the card's existing `backgroundImage` (`EditorConfig.backgroundImage`, already supported by `Card.tsx`). When no background image is set, each of these 8 must render its own fallback backdrop — a fixed radial-gradient dark scrim (`radial-gradient(circle at 50% 50%, rgba(40,40,40,0.9), rgba(10,10,10,0.95))`) behind its content — so the sticker never looks broken/illegible on the default card. This scrim is per-component (each of the 8 renders it conditionally when it detects no visible backdrop is guaranteed), not a new prop on `TemplateProps` — these components have no way to know if a backgroundImage is set (that's `Card`-level state, not passed to templates), so the scrim renders unconditionally at a low opacity that reads as "subtle vignette" on top of a photo and as "the whole background" when there's no photo. Use `background: 'radial-gradient(circle at 50% 40%, rgba(30,30,30,0.55), rgba(5,5,5,0.75))'` at the outer container of each Group B component — light enough to not muddy a real photo, dark enough to keep white text legible on none.

### 3. No new npm dependencies

The two ticket/barcode designs use a **CSS-stripe fake barcode**, not a real scannable one (jsbarcode was declined). Implement as a shared helper:

```ts
// src/lib/barcode-utils.ts
export function generateBarcodeStripes(seed: string, count: number): number[] {
  // Deterministic pseudo-random stripe widths (1-4px) derived from `seed`
  // (use activity.id so it's stable per-activity but varies activity-to-activity),
  // so the barcode looks like real variable-width bars, not an obvious repeating pattern.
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

Rendered as a flex row of `<div>` bars: `widths.map((w, i) => <div key={i} style={{ width: w, height: '100%', background: i % 2 === 0 ? '#000' : 'transparent' }} />)`.

### 4. Halftone effect via CSS background-clip, not a new font

The Halftone Headline's literal striped-glyph texture (visible in the reference) is achievable with a CSS technique, not a new font or SVG rendering: a bold `Anton` (already registered) headline with a repeating horizontal-stripe gradient clipped to the text:

```css
background: repeating-linear-gradient(0deg, #fff 0px, #fff 3px, transparent 3px, transparent 6px);
-webkit-background-clip: text;
background-clip: text;
color: transparent;
```

This delivers the actual striped-glyph look from the reference (better than the "just use a rough font" fallback floated during design discussion) using only the already-registered Anton font — no new dependency, no new font import.

### 5. New shared utilities

- `src/lib/barcode-utils.ts` — `generateBarcodeStripes(seed, count)`, per principle 3 above.
- `src/lib/format-stats.ts` — add `formatTimeParts(seconds: number): { h: string; m: string; s: string }` (zero-padded 2-digit strings each) for the Digital Time Widget's boxed-digit layout, and `formatRelativeTime(dateIso: string): string` (e.g. "2 hr ago", "5 min ago", falling back to a date string beyond 24h) for the Notification Banner.
- `src/lib/sport-utils.ts` — add `getSportCode(type: SportType): string` returning a fixed 3-letter uppercase code per sport (e.g. `Run` → `'RUN'`, `Ride` → `'RID'`, `Swim` → `'SWM'`, `Hike` → `'HIK'`, default `'ACT'`) for the Boarding Pass and Luggage Tag designs.
- `src/lib/pace-tier.ts` (new file) — `getPaceTier(activity: WorkoutActivity): string` returning a single-letter grade (`'A'`/`'B'`/`'C'`) — a fun, deterministic, real-data-driven heuristic: compare `avgSpeed` against a fixed per-sport-category threshold table (running: `A` if pace ≤ 5:00/km, `B` if ≤ 6:30/km, else `C`; cycling: `A` if ≥ 25km/h, `B` if ≥ 18km/h, else `C`; default `B` for everything else). Used by the Boarding Pass's CLASS field.

## Group A — flat opaque cards (11 designs)

Self-contained, no photo dependency, render like the existing 14.

### A1. Kudos Heart Pill (`kudosHeartPill`)
Small red rounded pill (`background: '#FF3B5C'`, `border-radius: 999px`), heart glyph (`♥`) + distance, centered, drop shadow. Data: `formatDistance(activity.distance)`. Font: system sans (existing default), bold. Preview swatch: `{ background: '#FF3B5C', color: '#ffffff' }`.

### A2. Luggage Tag Ticket (`luggageTagTicket`)
Vertical ticket/tag shape (`width: ~55% of card`, red left accent strip 6px, white body, subtle perforation dots at the strip boundary via `repeating-linear-gradient` of small circles), header row: pace + start-time; sub-row: heart rate + duration; large center code block: `{getSportCode(sportType)}` + newline + `{formatDistance(distance).value}{unit}` in bold monospace (`var(--font-space-mono)`); footer: CSS-stripe barcode (principle 3) full width, ~20px tall. Data: pace, `startDate` (locale time), `avgHeartRate` (omit row if absent), `movingTime`, sport code, distance. Font: Space Mono. Preview swatch: `{ background: '#ffffff', color: '#1a1a1a' }`.

### A3. Stat Stepper Widget (`statStepperWidget`)
Rounded white/light-gray pill (`border-radius: 16px`, `background: '#f4f4f4'`), top row: big distance value + decorative up/down chevron pair (`▲▼`, fixed, non-interactive, `opacity: 0.3`), below: 3 checkmark rows (`✓ {pace}`, `✓ {formatTime(movingTime)}`, `✓ {avgHeartRate}bpm` — omit HR row if absent, falling back to a 2-row layout). Font: system sans. Preview swatch: `{ background: '#f4f4f4', color: '#1a1a1a' }`.

### A4. Nutrition Facts Label (`nutritionFactsLabel`)
White card, thick black border (`3px solid #000`), classic nutrition-label typography: bold serif/sans title (activity name, truncated), "Serving Size 1" + "Servings Per Week 1" (fixed decorative), thick black divider bar, "Distance {value}" bold row, thin divider, "% Daily Value*" right-aligned header, then Pace/Time/Elevation/Heart Rate/Top Speed rows each `label` left / `value` right, thick divider, small fixed disclaimer footer text (`"*Percent values are based on your current training block."`). Omit Heart Rate row if `avgHeartRate` absent; Top Speed uses `maxSpeed` via same `formatPace`-style conversion (reuse `formatPace(maxSpeed, sportType)`). Font: system sans/serif mix matching the reference (bold sans for numbers, regular for labels — use existing default stack, no new font). Preview swatch: `{ background: '#ffffff', color: '#1a1a1a' }`.

### A5. Native App Card (`nativeAppCard`)
White rounded card (`border-radius: 20px`), top row: `‹` back chevron (decorative, `opacity: 0.4`) left, share-arrow glyph (`⬆`) + `•••` (decorative) right, activity name as bold H1 below, subtitle line `"{distance} {sportLabel}"`, then label/value stat rows (Avg pace / Time / Elevation) each `label` left `value` right, subtle divider lines between rows. Font: system sans. Preview swatch: `{ background: '#ffffff', color: '#1a1a1a' }`.

### A6. Press Masthead Card (`pressMastheadCard`)
Red masthead banner top (`background: '#E63946'`, full width), bold white "RUNNING LOG" wordmark left, white boxed tag right showing a fixed decorative label "LOG" (no real per-user name data exists — keep fixed, do not fabricate a name). Below the masthead, light gray body: `// {startDate formatted as MM-DD-YY}` left / time right (monospace, `var(--font-space-mono)`), bold activity name, then a row: `{getSportLabel(sportType)}` left, `{distance} · {pace}` right. Font: Space Mono for the date/time row, system sans elsewhere. Preview swatch: `{ background: '#E63946', color: '#ffffff' }`.

### A7. Calendar Day Widget (`calendarDayWidget`)
Rounded white/light card, top-left: day-of-week label (small, e.g. "MON") over a large bold day-of-month number (from `startDate`), colored vertical accent bar (`background: '#FF6B35'`) to its right, then `{getSportLabel(sportType)} {formatDistance(distance).value}{unit}`, pace line, and a time-range line `"{startTime}–{endTime}"` (endTime computed as `new Date(startDate).getTime() + movingTime * 1000`, both formatted via `toLocaleTimeString` with `hour`/`minute` only). Font: system sans. Preview swatch: `{ background: '#ffffff', color: '#1a1a1a' }`.

### A8. Notification Banner (`notificationBanner`)
Rounded card mimicking an iOS notification (`background: 'rgba(60,60,70,0.85)'`, `backdrop-filter` not required — flat translucent dark is fine since this is Group A/opaque, use a fixed dark-gray gradient instead of true photo-blur), small square icon badge top-left (reuse the day-number badge look from A7 at small scale, or a simple colored square with `{getSportIcon(sportType)}` emoji), bold activity name as notification title, 2 subtitle lines (`"{distance} in {formatTime(movingTime)}"`, `"{pace}{paceUnit} avg"`), top-right small gray timestamp: `formatRelativeTime(activity.startDate)`. Font: system sans. Preview swatch: `{ background: '#3c3c46', color: '#ffffff' }`.

### A9. Boarding Pass Ticket (`boardingPassTicket`)
Horizontal blue card (`background: '#4A7FD6'`, `border-radius: 12px`), top row: small white square logo mark (decorative) + wordmark "WRAPPED" left, "DATE"/"GATE" small labels + values right (`DATE` = `startDate` formatted `D Mon`; `GATE` = `` `G${Math.round(totalElevationGain) % 10}` `` — a gate-style 1-character code, deterministic from real elevation data, not fabricated). Middle row: big `{getSportCode(sportType)}` left / plane glyph (`✈`, decorative) center / big `` `${dist.value}${dist.unit.charAt(0).toUpperCase()}` `` (e.g. "6.4K") right, small "FROM"/"TO" labels above each big code. Bottom row: FLIGHT NUMBER (`"{getSportCode(sportType)}{Math.round(distance/100)}"`, e.g. "RUN102"), BOARD (`startDate` time), DEPART (computed end time, same as A7), PASSENGER (activity name, truncated), SEAT (`"{Math.round(totalElevationGain)}m"`), CLASS (`getPaceTier(activity)`). Font: system sans, bold for the big codes. Preview swatch: `{ background: '#4A7FD6', color: '#ffffff' }`.

### A10. Digital Time Widget (`digitalTimeWidget`)
Dark rounded card (`background: '#1a1a1a'`), header: activity name (truncated) replacing "COUNTDOWN NAME", small `›` decorative chevron top-right (fixed, non-interactive — matches reference's collapse arrow, purely decorative). Below: 3 boxed digit groups (`{h}`/`{m}`/`{s}` from `formatTimeParts(movingTime)`), each a dark segment-display-style box (`background: '#0a0a0a'`, green digit color `#4ADE80` monospace `var(--font-space-mono)`, bold, large), colon-free (boxes separated by gap, not colons, matching reference), small "hours"/"minutes"/"seconds" labels beneath each box. Font: Space Mono for digits, system sans for labels/header. Preview swatch: `{ background: '#1a1a1a', color: '#4ADE80' }`.

### A11. Poll Card (`pollCard`)
Dark header bar (`background: '#0a0a0a'`) with centered white bold text "HOW WAS IT?" (fixed). Below, white body with 3 rows, each a horizontal fill-bar (light gray track, `background: '#eee'`) containing a label (`"🔥 Great"` / `"😌 Steady"` / `"😩 Easy"`) — the selected row (per the effort heuristic below) renders with a black fill (`background: '#000'`, white text) at 100% width; the other two render as thin unfilled outlined rows. Effort heuristic: if both `avgHeartRate` and `maxHeartRate` are present, compute `ratio = avgHeartRate / maxHeartRate`; `ratio >= 0.85` → Great, `ratio >= 0.7` → Steady, else → Easy. If either HR field is missing, fall back to a pace-based heuristic using the same per-sport thresholds as `getPaceTier` (`A`/`B` tier → Great/Steady, `C` → Easy — reuse `getPaceTier`, mapping `A→Great, B→Steady, C→Easy`). Font: system sans, bold for the header. Preview swatch: `{ background: '#0a0a0a', color: '#ffffff' }`.

## Group B — photo-first transparent overlays (7 designs)

Render transparent with the fallback scrim from Global Principle 2. All fonts/colors chosen for legibility over a photo (white text, strong `text-shadow`).

### B1. Pill Toolbar + Pin (`pillToolbarPin`)
Row of 4 translucent pill chips (`background: 'rgba(0,0,0,0.55)'`, `border-radius: 999px`, small padding) near the top: pace, `{avgHeartRate}bpm` (omit if absent), `{Math.round(totalElevationGain)}m`, `formatTime(movingTime)`. Below, vertically centered: a small map-pin glyph (`📍`) + big bold distance label (`formatDistance(distance)`), white text with strong shadow. Font: system sans. Preview swatch: `{ background: '#2a2a2a', color: '#ffffff' }`.

### B2. Halftone Headline (`halftoneHeadline`)
Big centered headline using the CSS background-clip stripe technique (Global Principle 4) on `formatDistance(distance).value + unit` in `var(--font-anton)`, uppercase. Below, a 3-stat row (pace, `formatTime(movingTime)`, `{avgHeartRate}bpm` — omit if absent), white bold text with shadow, no stripe effect (stripes are headline-only). Preview swatch: `{ background: '#2a2a2a', color: '#ffffff' }`.

### B3. Photo Bar Chart (`photoBarChart`)
Reuses `computeSplitBars(activity.splits ?? [], activity.sportType, 7)` (same helper as the existing `splitsBar`/`splitsBarSmooth`, capped at 7 like the original Splits Bar). Renders each split as a translucent vertical bar (`background: 'linear-gradient(to top, rgba(255,107,53,0.85), rgba(255,107,53,0.3))'`, rounded top corners) rising from the bottom, pace label above each bar, white text with shadow. Gated by `hasSplits` (same as `splitsBar` — this is a vertical-bars variant, distinct from the existing horizontal-bars `splitsBar` and the curve-based `splitsBarSmooth`). Preview swatch: `{ background: '#1a1a1a', color: '#FF6B35' }`.

### B4. Subway Badge Row (`subwayBadgeRow`)
"Today's Run" label (small, white, bold, uppercase) + distance (`formatDistance(distance)`) on one line, below a row of colored circle badges spelling `getSportLabel(sportType)`'s first word in uppercase letters (e.g. "RUN", "RIDE", "SWIM" — cap at 6 letters for long words, e.g. "WALKING" → "WALKIN"), each circle a fixed color cycling through `['#0039A6', '#FF6319', '#00933C', '#B933AD', '#EE352E', '#996633']` (NYC-subway-inspired palette) by letter index, white bold letter centered in each. Font: system sans bold for letters. Preview swatch: `{ background: '#1a1a1a', color: '#ffffff' }`.

### B5. Dino Easter Egg (`dinoEasterEgg`)
Small pixel-art T-Rex silhouette top-left, built from basic `<div>` blocks in a CSS grid (redrawn generic pixel shape, not a copied asset — the reference game itself is Google's MIT-licensed open-source Chrome Dino game, safe to reinterpret as a simple geometric silhouette), 2-3 small ground-dash marks beneath it (decorative). Below: big bold `"{formatDistance(distance).value} {unit}"` headline, "Try" label (fixed, matching reference), then a bullet list: `"Run for {formatTime(movingTime)}"`, `"Pace {pace}{paceUnit}"`, `"{Math.round(totalElevationGain)}m climbed"`. White text, shadow. Font: system sans, monospace (`var(--font-space-mono)`) for the pixel-game area only. Preview swatch: `{ background: '#2a2a2a', color: '#ffffff' }`.

### B6. AirDrop Share Sheet (`airdropShareSheet`)
White rounded sheet (opaque, floating over the transparent/photo backdrop — this one keeps a real white sheet background since it's mimicking an iOS system sheet, not blending into the photo): bold centered title "WRAPPED" (fixed wordmark, decorative), subtitle "would like to share a run." (fixed), below a small route-map thumbnail using `<RouteMap latlng={activity.latlng!} color="#4A90D9" width={...} height={120} />` (non-sketchy, blue line, mimicking a real Maps preview — reuses the exact component `HandDrawnRouteTemplate` uses, just without the `sketchy` prop), bottom row: "Decline" (gray, decorative) / "Accept" (blue, decorative) — both non-interactive text, not real buttons. Gated by `hasRoute` (same condition as `handDrawnRoute`). Font: system sans (iOS system-like). Preview swatch: `{ background: '#ffffff', color: '#1a1a1a' }`.

### B7. Squiggle Pace Line (`squigglePaceLine`)
Reuses `getPaceExtremes`/`filterUsableSplits` (same as `paceCurve`/`paceCurveSmooth`). Renders a continuous zigzag line (sharp `L`-segment zigzag, NOT the smooth Catmull-Rom path — a new sharper waveform look distinct from both existing Pace Curve variants) spanning the full width, amplitude driven by normalized per-split pace (reuse the same normalization math as `PaceCurve.tsx`'s point-generation, but with a fixed sharp zigzag pattern between points rather than a straight or smooth line — implement inline in this component rather than extending `PaceCurve.tsx` again, since the "sharp exaggerated zigzag" shape is a one-off stylistic choice, not a general-purpose chart mode worth adding as a 3rd prop to the shared component). "min. {slowestLabel}" bottom-left, "max. {fastestLabel}" bottom-right, white bold text with shadow. Gated by `hasPaceCurveData` (same as `paceCurve`/`paceCurveSmooth`/`splitsBarSmooth`). Preview swatch: `{ background: '#2a2a2a', color: '#ffffff' }`.

## Instagram Post Card (`instagramPostCard`) — hybrid, photo-in-frame

Not a full-bleed transparent overlay like Group B (it needs a bounded photo region, not the whole card) — bordered white/dark card mimicking an IG post: top row: "Instagram" wordmark (fixed, decorative) + heart/messenger/plus icons (fixed, decorative, unicode glyphs `♡ ✉ +`), a row of 4-5 decorative circular story-avatar placeholders (fixed gray circles, no real friend data — these stay purely decorative chrome per Global Principle 1), then a bounded square photo region: if `config.backgroundImage` were accessible here it would show it, but templates only receive `{ activity, format }` — so this region instead renders a solid dark placeholder (`background: '#1a1a1a'`) with a large centered `{getSportIcon(sportType)}` emoji (this is the pragmatic real-data-driven substitute; true background-image passthrough would require a `TemplateProps` interface change touching all 32 templates, out of scope for this plan). Below the photo region: a blue CTA banner bar with real text (`"{pace}{paceUnit} avg pace"` instead of "CTA copy here"), then icon row (`♡ ⤳ ⌸` decorative, fixed), likes line showing **`"{calories ?? Math.round(totalElevationGain)} calories"`** (repurposing the like-count numeric slot per Global Principle 1 — falls back to elevation gain when `calories` is absent), caption line: bold activity name + `" "` + `startDate` formatted short. Font: system sans throughout. Preview swatch: `{ background: '#ffffff', color: '#1a1a1a' }`.

**Note on scope-narrowing during spec-writing:** the original design discussion assumed this card would show the card's actual background photo inside the IG frame. On inspecting `TemplateProps`, that's not passed to template components today (only `{ activity, format }` — `backgroundImage` lives on `EditorConfig`, one level up, known only to `Card.tsx`/`editor/page.tsx`). Threading it through would mean changing the shared `TemplateProps` interface, which every one of the (eventually) 32 templates implements — a cross-cutting change out of proportion to one sticker. This spec instead uses a sport-icon placeholder in the photo region, which is real-data-driven (varies by sport) without the interface change. Flagging this explicitly since it's a deviation from the design-discussion assumption — the interface change remains a reasonable future enhancement if the user wants true photo passthrough later.

## Gating summary

| Sticker | Gate |
|---|---|
| Photo Bar Chart | `hasSplits` |
| Squiggle Pace Line | `hasPaceCurveData` |
| AirDrop Share Sheet | `hasRoute` |
| All other 15 | ungated (always renderable) |

`stickerRenderableIds` (src/app/editor/page.tsx) and `needsPaceCurve`/`needsSplitsBar`/`needsRoute` (src/components/editor/PresetControls.tsx) extend with these 3 conditions, following the exact pattern already established for the first 6-sticker batch — `photoBarChart` joins the `hasSplits` branch (same as `splitsBar`), `squigglePaceLine` joins the `hasPaceCurveData` branch (same as `paceCurve`/`paceCurveSmooth`/`splitsBarSmooth`), `airdropShareSheet` joins the `hasRoute` branch (same as `handDrawnRoute`).

## Files touched

- Modify: `src/lib/types.ts` — extend `TemplateId` union with 18 new literals.
- Modify: `src/lib/templates.ts` — 18 new `TEMPLATES`/`TEMPLATE_ORDER` entries, appended after the existing 14.
- Create: `src/lib/barcode-utils.ts` — `generateBarcodeStripes`.
- Create: `src/lib/pace-tier.ts` — `getPaceTier`.
- Modify: `src/lib/format-stats.ts` — add `formatTimeParts`, `formatRelativeTime`.
- Modify: `src/lib/sport-utils.ts` — add `getSportCode`.
- Modify: `src/app/editor/page.tsx` — extend `stickerRenderableIds` with the 3 gated new stickers.
- Modify: `src/components/editor/PresetControls.tsx` — extend `needsSplitsBar`/`needsPaceCurve`/`needsRoute` with the 3 gated new stickers.
- Create: 18 new files under `src/components/templates/`.

## Testing

Same convention as the existing 32-sticker (14+18) suite — no test framework exists in this repo. Verification is `npx tsc --noEmit -p .` + `npx eslint <files>` per task, plus manual verification: place each of the 18 against a real activity, confirm the 3 gated ones (Photo Bar Chart, Squiggle Pace Line, AirDrop Share Sheet) are correctly disabled on activities lacking splits/route data, and confirm the photo-first Group B stickers render legibly both with and without a card background image set.
