import type { WorkoutActivity } from './types'
import { isCycling } from './sport-utils'

// A fun, deterministic, real-data-driven grade used by the Boarding Pass
// ticket's CLASS field and the Poll Card's mood-selection heuristic.
export function getPaceTier(activity: WorkoutActivity): string {
  const { avgSpeed, sportType } = activity
  if (avgSpeed <= 0) return 'B'

  if (isCycling(sportType)) {
    const kmh = avgSpeed * 3.6
    if (kmh >= 25) return 'A'
    if (kmh >= 18) return 'B'
    return 'C'
  }

  if (sportType === 'Run' || sportType === 'TrailRun') {
    // avgSpeed in m/s; A: pace <= 5:00/km, B: pace <= 6:30/km
    if (avgSpeed >= 1000 / 300) return 'A'
    if (avgSpeed >= 1000 / 390) return 'B'
    return 'C'
  }

  return 'B'
}
