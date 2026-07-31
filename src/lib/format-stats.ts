import type { SportType } from './types'
import { isCycling, isSwimming } from './sport-utils'

export function formatDistance(meters: number, unit: 'km' | 'mi' = 'km'): { value: string; unit: string } {
  if (unit === 'km') {
    return { value: (meters / 1000).toFixed(2), unit: 'km' }
  }
  return { value: (meters / 1609.344).toFixed(2), unit: 'mi' }
}

export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.round(seconds % 60)
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${m}:${String(s).padStart(2, '0')}`
}

export function formatPace(avgSpeed: number, sportType: SportType): string {
  if (!avgSpeed || avgSpeed === 0) return '--'

  if (isCycling(sportType)) {
    return `${(avgSpeed * 3.6).toFixed(1)}`
  }

  if (isSwimming(sportType)) {
    const secPer100m = 100 / avgSpeed
    const m = Math.floor(secPer100m / 60)
    const s = Math.round(secPer100m % 60)
    return `${m}:${String(s).padStart(2, '0')}`
  }

  // Running: min/km
  const secPerKm = 1000 / avgSpeed
  const m = Math.floor(secPerKm / 60)
  const s = Math.round(secPerKm % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

export function getPaceLabel(sportType: SportType): string {
  if (isCycling(sportType)) return 'Speed'
  if (isSwimming(sportType)) return 'Pace'
  return 'Pace'
}

export function getPaceUnit(sportType: SportType): string {
  if (isCycling(sportType)) return 'km/h'
  if (isSwimming(sportType)) return '/100m'
  return '/km'
}

export function formatElevation(meters: number): string {
  return `${Math.round(meters)}m`
}
