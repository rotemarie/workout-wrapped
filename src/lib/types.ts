export type SportType =
  | 'Run' | 'TrailRun' | 'Walk' | 'Hike'
  | 'Ride' | 'GravelRide' | 'MountainBikeRide' | 'VirtualRide' | 'EBikeRide'
  | 'Swim' | 'OpenWaterSwim'
  | 'Workout' | 'WeightTraining' | 'Yoga' | 'Crossfit'
  | 'Rowing' | 'Kayaking' | 'Skiing' | 'Snowboard'
  | 'Other'

export interface Split {
  index: number
  distanceMeters: number
  movingTimeSeconds: number
  avgSpeed: number
}

export interface WorkoutActivity {
  id: string
  name: string
  sportType: SportType
  startDate: string
  distance: number // meters
  movingTime: number // seconds
  elapsedTime: number // seconds
  totalElevationGain: number // meters
  avgHeartRate?: number
  maxHeartRate?: number
  avgSpeed: number // m/s
  maxSpeed: number // m/s
  calories?: number
  avgCadence?: number
  avgWatts?: number
  source: 'strava' | 'garmin'
  latlng?: [number, number][]
  altitude?: number[]
  splits?: Split[]
}

export type CardFormat = 'story' | 'square' | 'post' | 'landscape' | 'pin'

export const CARD_SIZES: Record<CardFormat, { width: number; height: number; label: string }> = {
  story: { width: 390, height: 693, label: 'Story (9:16)' },
  square: { width: 400, height: 400, label: 'Square (1:1)' },
  post: { width: 400, height: 500, label: 'Post (4:5)' },
  landscape: { width: 693, height: 390, label: 'Landscape (16:9)' },
  pin: { width: 400, height: 600, label: 'Pin (2:3)' },
}

export const FORMAT_ORDER: CardFormat[] = ['story', 'square', 'post', 'landscape', 'pin']

export type TemplateId = 'boldHeadline' | 'receipt' | 'retroLcd' | 'editorialBanner' | 'iosWidget' | 'handDrawnRoute' | 'splitsBar' | 'paceCurve' | 'streetSign' | 'streetNameSign' | 'subwayLine' | 'departureBoard' | 'paceCurveSmooth' | 'splitsBarSmooth' | 'kudosHeartPill' | 'luggageTagTicket' | 'statStepperWidget' | 'nutritionFactsLabel' | 'nativeAppCard' | 'pressMastheadCard' | 'calendarDayWidget' | 'notificationBanner' | 'boardingPassTicket' | 'digitalTimeWidget' | 'pollCard' | 'pillToolbarPin' | 'halftoneHeadline' | 'subwayBadgeRow' | 'dinoEasterEgg' | 'instagramPostCard' | 'photoBarChart' | 'airdropShareSheet' | 'squigglePaceLine'

export interface TemplateProps {
  activity: WorkoutActivity
  format: CardFormat
}

export type ElementType =
  | 'distance' | 'time' | 'pace' | 'elevation' | 'heartRate'
  | 'calories' | 'cadence' | 'route' | 'nameDate' | 'splits'

export type FontId =
  | 'geistSans' | 'robotoSlab' | 'merriweather' | 'shadowsIntoLight' | 'indieFlower' | 'oswald'

export interface CanvasElement {
  id: string
  type: ElementType
  xPct: number
  yPct: number
  widthPct: number
  heightPct: number
  zIndex: number
  font: FontId
  color: string
  chipColor?: string
  chipOpacity?: number
}

export interface CustomModeConfig {
  elements: CanvasElement[]
}

export interface StickerElement {
  id: string
  templateId: TemplateId
  xPct: number
  yPct: number
  widthPct: number
  zIndex: number
}

export interface PresetModeConfig {
  stickers: StickerElement[]
}

export interface EditorConfig {
  mode: 'custom' | 'preset'
  format: CardFormat
  backgroundImage?: string
  custom: CustomModeConfig
  preset: PresetModeConfig
}
