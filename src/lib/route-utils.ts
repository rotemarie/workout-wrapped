export function normalizeLatlng(
  latlng: [number, number][],
  width: number,
  height: number,
  padding = 16
): { x: number; y: number }[] {
  if (!latlng || latlng.length === 0) return []

  const lats = latlng.map(([lat]) => lat)
  const lngs = latlng.map(([, lng]) => lng)

  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)

  const latRange = maxLat - minLat || 0.001
  const lngRange = maxLng - minLng || 0.001

  const usableW = width - padding * 2
  const usableH = height - padding * 2

  const scale = Math.min(usableW / lngRange, usableH / latRange)
  const scaledW = lngRange * scale
  const scaledH = latRange * scale

  const offsetX = (width - scaledW) / 2
  const offsetY = (height - scaledH) / 2

  return latlng.map(([lat, lng]) => ({
    x: (lng - minLng) * scale + offsetX,
    y: (maxLat - lat) * scale + offsetY,
  }))
}

export function pointsToSvgPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return ''
  const [first, ...rest] = points
  return [`M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`, ...rest.map(p => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)].join(' ')
}

export function samplePoints<T>(arr: T[], maxPoints: number): T[] {
  if (arr.length <= maxPoints) return arr
  const step = arr.length / maxPoints
  return Array.from({ length: maxPoints }, (_, i) => arr[Math.floor(i * step)])
}
