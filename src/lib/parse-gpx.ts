import type { WorkoutActivity, SportType } from '@/lib/types'

const NAME_SPORT_PATTERNS: [RegExp, SportType][] = [
  [/trail run/i, 'TrailRun'],
  [/run/i, 'Run'],
  [/walk/i, 'Walk'],
  [/hik/i, 'Hike'],
  [/mountain bik/i, 'MountainBikeRide'],
  [/gravel/i, 'GravelRide'],
  [/e-?bike/i, 'EBikeRide'],
  [/ride|bik|cycl/i, 'Ride'],
  [/open water/i, 'OpenWaterSwim'],
  [/swim/i, 'Swim'],
  [/row/i, 'Rowing'],
  [/kayak/i, 'Kayaking'],
  [/snowboard/i, 'Snowboard'],
  [/ski/i, 'Skiing'],
]

function guessSportType(name?: string): SportType {
  if (!name) return 'Workout'
  for (const [pattern, sport] of NAME_SPORT_PATTERNS) {
    if (pattern.test(name)) return sport
  }
  return 'Workout'
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

interface GpxTrkpt {
  ['@_lat']?: string | number
  ['@_lon']?: string | number
  ele?: number
  time?: string
  extensions?: { TrackPointExtension?: { hr?: number; cad?: number } }
}

interface GpxTrk {
  name?: string
  trkseg?: { trkpt?: GpxTrkpt[] }[]
}

export async function parseGpxFile(xml: string, source: 'garmin' | 'strava'): Promise<WorkoutActivity> {
  const { XMLParser } = await import('fast-xml-parser')
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    removeNSPrefix: true,
    isArray: (name) => name === 'trk' || name === 'trkseg' || name === 'trkpt',
  })
  const doc = parser.parse(xml)

  const trk: GpxTrk | undefined = doc?.gpx?.trk?.[0]
  const trackpoints: GpxTrkpt[] = (trk?.trkseg ?? []).flatMap((seg) => seg.trkpt ?? [])

  if (!trk || trackpoints.length === 0) {
    throw new Error('No track points found in GPX file')
  }

  const points = trackpoints
    .map((t) => ({
      lat: Number(t['@_lat']),
      lon: Number(t['@_lon']),
      ele: t.ele != null ? Number(t.ele) : undefined,
      time: t.time ? new Date(t.time).getTime() : undefined,
      hr: t.extensions?.TrackPointExtension?.hr,
      cad: t.extensions?.TrackPointExtension?.cad,
    }))
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon))

  if (points.length === 0) {
    throw new Error('No valid coordinates found in GPX file')
  }

  const sportType = guessSportType(trk.name)
  const startTime = points[0].time ? new Date(points[0].time).toISOString() : new Date().toISOString()
  const endTime = points[points.length - 1].time

  let totalDistance = 0
  let maxSpeed = 0
  for (let i = 1; i < points.length; i++) {
    const dist = haversineMeters(points[i - 1].lat, points[i - 1].lon, points[i].lat, points[i].lon)
    totalDistance += dist
    if (points[i - 1].time != null && points[i].time != null) {
      const dt = (points[i].time! - points[i - 1].time!) / 1000
      if (dt > 0) maxSpeed = Math.max(maxSpeed, dist / dt)
    }
  }

  const elapsedTime =
    points[0].time != null && endTime != null ? (endTime - points[0].time) / 1000 : 0

  const heartRates = points.map((p) => p.hr).filter((v): v is number => v != null)
  const avgHeartRate = heartRates.length
    ? Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length)
    : undefined
  const maxHeartRate = heartRates.length ? Math.max(...heartRates) : undefined

  const cadences = points.map((p) => p.cad).filter((v): v is number => v != null)
  const avgCadence = cadences.length
    ? Math.round(cadences.reduce((a, b) => a + b, 0) / cadences.length)
    : undefined

  const altitudes = points.map((p) => p.ele).filter((v): v is number => v != null)
  let totalElevationGain = 0
  for (let i = 1; i < altitudes.length; i++) {
    const diff = altitudes[i] - altitudes[i - 1]
    if (diff > 0) totalElevationGain += diff
  }

  const latlng: [number, number][] = points.map((p) => [p.lat, p.lon])

  return {
    id: `${source}-${Date.now()}`,
    name:
      trk.name ||
      `${sportType} — ${new Date(startTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
    sportType,
    startDate: startTime,
    distance: totalDistance,
    movingTime: elapsedTime,
    elapsedTime,
    totalElevationGain,
    avgHeartRate,
    maxHeartRate,
    avgSpeed: elapsedTime > 0 ? totalDistance / elapsedTime : 0,
    maxSpeed,
    avgCadence,
    source,
    latlng: latlng.length > 0 ? latlng : undefined,
    altitude: altitudes.length > 0 ? altitudes : undefined,
  }
}
