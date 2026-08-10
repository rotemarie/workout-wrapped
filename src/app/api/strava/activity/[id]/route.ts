import { NextRequest, NextResponse } from 'next/server'
import { stravaFetch } from '@/lib/strava'
import type { WorkoutActivity } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const accessToken = request.cookies.get('strava_access_token')?.value
  const { id } = await params

  if (!accessToken) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  try {
    const [activity, streams] = await Promise.all([
      stravaFetch(`/activities/${id}`, accessToken),
      stravaFetch(
        `/activities/${id}/streams?keys=latlng,altitude&key_by_type=true`,
        accessToken
      ).catch(() => null),
    ])

    const workout: WorkoutActivity = {
      id: String(activity.id),
      name: activity.name,
      sportType: activity.sport_type,
      startDate: activity.start_date,
      distance: activity.distance ?? 0,
      movingTime: activity.moving_time ?? 0,
      elapsedTime: activity.elapsed_time ?? 0,
      totalElevationGain: activity.total_elevation_gain ?? 0,
      avgHeartRate: activity.average_heartrate ?? undefined,
      maxHeartRate: activity.max_heartrate ?? undefined,
      avgSpeed: activity.average_speed ?? 0,
      maxSpeed: activity.max_speed ?? 0,
      calories: activity.calories ?? undefined,
      avgCadence: activity.average_cadence ?? undefined,
      avgWatts: activity.average_watts ?? undefined,
      source: 'strava',
      latlng: streams?.latlng?.data ?? undefined,
      altitude: streams?.altitude?.data ?? undefined,
      splits: (activity.splits_metric ?? []).map((s: { split: number; distance: number; moving_time: number; average_speed: number }) => ({
        index: s.split,
        distanceMeters: s.distance,
        movingTimeSeconds: s.moving_time,
        avgSpeed: s.average_speed,
      })),
    }

    return NextResponse.json(workout)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch activity' }, { status: 500 })
  }
}
