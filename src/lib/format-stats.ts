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

export function formatTimeParts(seconds: number): { h: string; m: string; s: string } {
  const total = Math.max(0, Math.round(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return { h: String(h).padStart(2, '0'), m: String(m).padStart(2, '0'), s: String(s).padStart(2, '0') }
}

export function formatRelativeTime(dateIso: string): string {
  const then = new Date(dateIso).getTime()
  const now = Date.now()
  const diffMs = Math.max(0, now - then)
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return 'just now'
  if (diffMin < 60) return `${diffMin} min ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr} hr ago`
  return new Date(dateIso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
