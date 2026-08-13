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
    h = (Math.imul(h, 1103515245) + 12345) >>> 0
    widths.push(1 + (h % 4))
  }
  return widths
}
