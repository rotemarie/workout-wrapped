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
    h = (h + 0x9e3779b9) >>> 0
    let z = h
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0
    z = (z ^ (z >>> 16)) >>> 0
    widths.push(1 + (z % 4))
  }
  return widths
}
