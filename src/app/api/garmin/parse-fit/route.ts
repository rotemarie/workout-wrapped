import { NextRequest, NextResponse } from 'next/server'
import type { WorkoutActivity, SportType } from '@/lib/types'

export const dynamic = 'force-dynamic'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FitData = Record<string, any>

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

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    if (!file.name.toLowerCase().endsWith('.fit')) {
      return NextResponse.json({ error: 'File must be a .fit file' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())

    // Dynamic import to keep it server-side only
    const FitParser = (await import('fit-file-parser')).default

    const activity = await new Promise<WorkoutActivity>((resolve, reject) => {
      const parser = new FitParser({ force: true, speedUnit: 'm/s', lengthUnit: 'm' })

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      parser.parse(buffer, (error: any, data: any) => {
        if (error) {
          reject(typeof error === 'string' ? new Error(error) : error)
          return
        }

        const session = data?.activity?.sessions?.[0]
        if (!session) {
          reject(new Error('No session data found in FIT file'))
          return
        }

        const laps = session.laps ?? []
        const records: FitData[] = laps.flatMap((l: FitData) => l.records ?? [])

        const latlng: [number, number][] = records
          .filter((r) => r.position_lat != null && r.position_long != null)
          .map((r) => [r.position_lat as number, r.position_long as number])

        const altitude: number[] = records
          .filter((r) => r.altitude != null)
          .map((r) => r.altitude as number)

        const sport = session.sport as string
        const sportType: SportType = SPORT_MAP[sport] ?? 'Other'

        const startTime = session.start_time
          ? new Date(session.start_time).toISOString()
          : new Date().toISOString()

        const workout: WorkoutActivity = {
          id: `garmin-${Date.now()}`,
          name: `${sportType} — ${new Date(startTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
          sportType,
          startDate: startTime,
          distance: session.total_distance ?? 0,
          movingTime: session.total_timer_time ?? 0,
          elapsedTime: session.total_elapsed_time ?? 0,
          totalElevationGain: session.total_ascent ?? 0,
          avgHeartRate: session.avg_heart_rate ?? undefined,
          maxHeartRate: session.max_heart_rate ?? undefined,
          avgSpeed: session.avg_speed ?? 0,
          maxSpeed: session.max_speed ?? 0,
          calories: session.total_calories ?? undefined,
          avgCadence: session.avg_cadence ?? undefined,
          avgWatts: session.avg_power ?? undefined,
          source: 'garmin',
          latlng: latlng.length > 0 ? latlng : undefined,
          altitude: altitude.length > 0 ? altitude : undefined,
        }

        resolve(workout)
      })
    })

    return NextResponse.json(activity)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: `Failed to parse FIT file: ${message}` }, { status: 500 })
  }
}
