import type { WorkoutActivity, SportType, Split } from '@/lib/types'

const SPORT_MAP: Record<string, SportType> = {
  running: 'Run',
  cycling: 'Ride',
  swimming: 'Swim',
  walking: 'Walk',
  hiking: 'Hike',
  generic: 'Workout',
  training: 'Workout',
  fitness_equipment: 'Workout',
  rowing: 'Rowing',
  kayaking: 'Kayaking',
  alpine_skiing: 'Skiing',
  snowboarding: 'Snowboard',
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FitData = Record<string, any>

export async function parseFitFile(buffer: Buffer<ArrayBuffer>, source: 'garmin' | 'strava'): Promise<WorkoutActivity> {
  const FitParser = (await import('fit-file-parser')).default

  return new Promise((resolve, reject) => {
    const parser = new FitParser({ force: true, speedUnit: 'm/s', lengthUnit: 'm' })

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    parser.parse(buffer, (error: any, data: any) => {
      if (error) {
        reject(typeof error === 'string' ? new Error(error) : error)
        return
      }

      // fit-file-parser's "cascade" mode nests session→laps→records, but some
      // FIT encoders (e.g. Strava's FIT export pipeline) produce files where
      // the parser can't build that nesting and instead returns sessions,
      // laps, and records as separate flat top-level arrays. Fall back to the
      // flat shape whenever the nested one is empty/missing.
      const session = data?.activity?.sessions?.[0] ?? data?.sessions?.[0]
      if (!session) {
        reject(new Error('No session data found in FIT file'))
        return
      }

      const laps: FitData[] = session.laps ?? data?.laps ?? []
      const nestedRecords: FitData[] = laps.flatMap((l: FitData) => l.records ?? [])
      const records: FitData[] = nestedRecords.length > 0 ? nestedRecords : (data?.records ?? [])

      // Some devices/encoders only populate the "enhanced_*" variant of a
      // field (higher-precision replacements for speed/altitude introduced
      // in later FIT profiles) rather than the plain one.
      const avgSpeed = (l: FitData) => (l.avg_speed ?? l.enhanced_avg_speed) as number | undefined
      const maxSpeed = (l: FitData) => (l.max_speed ?? l.enhanced_max_speed) as number | undefined
      const altitudeOf = (r: FitData) => (r.altitude ?? r.enhanced_altitude) as number | undefined

      const splits: Split[] = laps.map((l: FitData, i: number) => ({
        index: i + 1,
        distanceMeters: (l.total_distance as number) ?? 0,
        movingTimeSeconds: (l.total_timer_time as number) ?? (l.total_elapsed_time as number) ?? 0,
        avgSpeed: avgSpeed(l) ?? 0,
      }))

      const latlng: [number, number][] = records
        .filter((r) => r.position_lat != null && r.position_long != null)
        .map((r) => [r.position_lat as number, r.position_long as number])

      const altitude: number[] = records
        .filter((r) => altitudeOf(r) != null)
        .map((r) => altitudeOf(r) as number)

      const sport = session.sport as string
      const sportType: SportType = SPORT_MAP[sport] ?? 'Other'

      const startTime = session.start_time
        ? new Date(session.start_time).toISOString()
        : new Date().toISOString()

      const workout: WorkoutActivity = {
        id: `${source}-${Date.now()}`,
        name: `${sportType} — ${new Date(startTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
        sportType,
        startDate: startTime,
        distance: session.total_distance ?? 0,
        movingTime: session.total_timer_time ?? 0,
        elapsedTime: session.total_elapsed_time ?? 0,
        totalElevationGain: session.total_ascent ?? 0,
        avgHeartRate: session.avg_heart_rate ?? undefined,
        maxHeartRate: session.max_heart_rate ?? undefined,
        avgSpeed: avgSpeed(session) ?? 0,
        maxSpeed: maxSpeed(session) ?? 0,
        calories: session.total_calories ?? undefined,
        avgCadence: session.avg_cadence ?? undefined,
        avgWatts: session.avg_power ?? undefined,
        source,
        latlng: latlng.length > 0 ? latlng : undefined,
        altitude: altitude.length > 0 ? altitude : undefined,
        splits: splits.length > 0 ? splits : undefined,
      }

      resolve(workout)
    })
  })
}
