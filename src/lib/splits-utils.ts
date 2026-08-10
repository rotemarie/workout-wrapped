import type { Split, SportType } from './types'
import { formatPace, getPaceUnit } from './format-stats'

export interface SplitBar {
  index: number
  paceLabel: string
  widthPct: number
  isFastest: boolean
}

const MIN_BAR_WIDTH_PCT = 35

export function filterUsableSplits(splits: Split[]): Split[] {
  return splits.filter((s) => s.avgSpeed > 0)
}

export function countUsableSplits(splits: Split[] | undefined): number {
  return filterUsableSplits(splits ?? []).length
}

export function computeSplitBars(splits: Split[], sportType: SportType, maxCount: number): SplitBar[] {
  const usable = filterUsableSplits(splits)
  const capped = usable.slice(0, Math.max(0, maxCount))
  if (capped.length === 0) return []

  const speeds = capped.map((s) => s.avgSpeed)
  const minSpeed = Math.min(...speeds)
  const maxSpeed = Math.max(...speeds)
  const fastestIndex = speeds.indexOf(maxSpeed)
  const range = maxSpeed - minSpeed

  return capped.map((s, i) => {
    const norm = range > 0 ? (s.avgSpeed - minSpeed) / range : 1
    return {
      index: s.index,
      paceLabel: `${formatPace(s.avgSpeed, sportType)}${getPaceUnit(sportType)}`,
      widthPct: MIN_BAR_WIDTH_PCT + norm * (100 - MIN_BAR_WIDTH_PCT),
      isFastest: i === fastestIndex,
    }
  })
}

export function getPaceExtremes(
  splits: Split[],
  sportType: SportType,
  avgSpeed: number
): { slowestLabel: string; fastestLabel: string; avgLabel: string } | null {
  const usable = filterUsableSplits(splits)
  if (usable.length === 0) return null
  const speeds = usable.map((s) => s.avgSpeed)
  const minSpeed = Math.min(...speeds)
  const maxSpeed = Math.max(...speeds)
  const unit = getPaceUnit(sportType)
  return {
    slowestLabel: `${formatPace(minSpeed, sportType)}${unit}`,
    fastestLabel: `${formatPace(maxSpeed, sportType)}${unit}`,
    avgLabel: `${formatPace(avgSpeed, sportType)}${unit}`,
  }
}
