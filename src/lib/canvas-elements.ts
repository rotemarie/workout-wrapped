import type { CanvasElement, ElementType, FontId, WorkoutActivity } from './types'
import { formatDistance, formatTime, formatPace, getPaceLabel, getPaceUnit } from './format-stats'

export const ELEMENT_ORDER: ElementType[] = [
  'nameDate', 'distance', 'time', 'pace', 'elevation', 'heartRate', 'calories', 'cadence', 'route', 'splits',
]

export const ELEMENT_LABELS: Record<ElementType, string> = {
  nameDate: 'Name & Date',
  distance: 'Distance',
  time: 'Time',
  pace: 'Pace / Speed',
  elevation: 'Elevation',
  heartRate: 'Heart Rate',
  calories: 'Calories',
  cadence: 'Cadence',
  route: 'Route Map',
  splits: 'Splits',
}

export const STAT_ELEMENT_TYPES: ElementType[] = [
  'distance', 'time', 'pace', 'elevation', 'heartRate', 'calories', 'cadence',
]

export function isStatElement(type: ElementType): boolean {
  return (STAT_ELEMENT_TYPES as string[]).includes(type)
}

export interface StatValue {
  value: string
  unit: string
  label: string
}

export function getStatValue(type: ElementType, activity: WorkoutActivity): StatValue | null {
  switch (type) {
    case 'distance': {
      if (!activity.distance) return null
      const d = formatDistance(activity.distance)
      return { value: d.value, unit: d.unit, label: 'Distance' }
    }
    case 'time':
      return { value: formatTime(activity.movingTime), unit: '', label: 'Time' }
    case 'pace':
      if (!activity.avgSpeed) return null
      return {
        value: formatPace(activity.avgSpeed, activity.sportType),
        unit: getPaceUnit(activity.sportType),
        label: getPaceLabel(activity.sportType),
      }
    case 'elevation':
      if (!activity.totalElevationGain) return null
      return { value: `${Math.round(activity.totalElevationGain)}`, unit: 'm', label: 'Elevation' }
    case 'heartRate':
      if (!activity.avgHeartRate) return null
      return { value: String(activity.avgHeartRate), unit: 'bpm', label: 'Avg HR' }
    case 'calories':
      if (!activity.calories) return null
      return { value: String(activity.calories), unit: 'kcal', label: 'Calories' }
    case 'cadence':
      if (!activity.avgCadence) return null
      return { value: String(activity.avgCadence), unit: 'rpm', label: 'Cadence' }
    default:
      return null
  }
}

const DEFAULT_TEXT_COLOR = '#ffffff'
const DEFAULT_CHIP_COLOR = '#000000'
const DEFAULT_CHIP_OPACITY = 0.4
const DEFAULT_FONT: FontId = 'geistSans'

export function createDefaultElement(type: ElementType, existingCount: number): CanvasElement {
  const stagger = (existingCount % 5) * 3
  const base = {
    id: type,
    type,
    zIndex: existingCount + 1,
    font: DEFAULT_FONT,
    color: DEFAULT_TEXT_COLOR,
  }

  if (type === 'nameDate') {
    return { ...base, xPct: 6, yPct: 4 + stagger, widthPct: 88, heightPct: 7 }
  }
  if (type === 'route') {
    return { ...base, xPct: 6, yPct: 14 + stagger, widthPct: 88, heightPct: 26 }
  }
  if (type === 'splits') {
    return { ...base, xPct: 6, yPct: 60 + stagger, widthPct: 88, heightPct: 32 }
  }
  return {
    ...base,
    xPct: 8 + stagger,
    yPct: 30 + stagger,
    widthPct: 42,
    heightPct: 10,
    chipColor: DEFAULT_CHIP_COLOR,
    chipOpacity: DEFAULT_CHIP_OPACITY,
  }
}

export function createDefaultLayout(hasRoute: boolean): CanvasElement[] {
  const elements: CanvasElement[] = [
    { id: 'nameDate', type: 'nameDate', xPct: 6, yPct: 4, widthPct: 88, heightPct: 7, zIndex: 1, font: DEFAULT_FONT, color: DEFAULT_TEXT_COLOR },
  ]

  let statsTop = 16
  if (hasRoute) {
    elements.push({ id: 'route', type: 'route', xPct: 6, yPct: 13, widthPct: 88, heightPct: 26, zIndex: 2, font: DEFAULT_FONT, color: '#FF6B35' })
    statsTop = 42
  }

  elements.push(
    { id: 'distance', type: 'distance', xPct: 6, yPct: statsTop, widthPct: 60, heightPct: 12, zIndex: 3, font: DEFAULT_FONT, color: DEFAULT_TEXT_COLOR, chipColor: DEFAULT_CHIP_COLOR, chipOpacity: 0 },
    { id: 'time', type: 'time', xPct: 6, yPct: statsTop + 14, widthPct: 42, heightPct: 9, zIndex: 4, font: DEFAULT_FONT, color: DEFAULT_TEXT_COLOR, chipColor: DEFAULT_CHIP_COLOR, chipOpacity: DEFAULT_CHIP_OPACITY },
    { id: 'pace', type: 'pace', xPct: 52, yPct: statsTop + 14, widthPct: 42, heightPct: 9, zIndex: 5, font: DEFAULT_FONT, color: DEFAULT_TEXT_COLOR, chipColor: DEFAULT_CHIP_COLOR, chipOpacity: DEFAULT_CHIP_OPACITY },
    { id: 'elevation', type: 'elevation', xPct: 6, yPct: statsTop + 25, widthPct: 42, heightPct: 9, zIndex: 6, font: DEFAULT_FONT, color: DEFAULT_TEXT_COLOR, chipColor: DEFAULT_CHIP_COLOR, chipOpacity: DEFAULT_CHIP_OPACITY },
    { id: 'heartRate', type: 'heartRate', xPct: 52, yPct: statsTop + 25, widthPct: 42, heightPct: 9, zIndex: 7, font: DEFAULT_FONT, color: DEFAULT_TEXT_COLOR, chipColor: DEFAULT_CHIP_COLOR, chipOpacity: DEFAULT_CHIP_OPACITY },
  )

  return elements
}
