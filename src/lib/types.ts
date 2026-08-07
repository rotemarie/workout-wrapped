export type SportType =
  | 'Run' | 'TrailRun' | 'Walk' | 'Hike'
  | 'Ride' | 'GravelRide' | 'MountainBikeRide' | 'VirtualRide' | 'EBikeRide'
  | 'Swim' | 'OpenWaterSwim'
  | 'Workout' | 'WeightTraining' | 'Yoga' | 'Crossfit'
  | 'Rowing' | 'Kayaking' | 'Skiing' | 'Snowboard'
  | 'Other'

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
}

export type CardFormat = 'story' | 'square' | 'post'

export const CARD_SIZES: Record<CardFormat, { width: number; height: number }> = {
  story: { width: 390, height: 693 },
  square: { width: 400, height: 400 },
  post: { width: 400, height: 500 },
}

export type TemplateId = 'minimal' | 'boldHeadline' | 'receipt' | 'retroLcd' | 'editorialBanner' | 'iosWidget' | 'handDrawnRoute'

export interface ShowStats {
  distance: boolean
  time: boolean
  pace: boolean
  elevation: boolean
  heartRate: boolean
  calories: boolean
  cadence: boolean
}

export interface TemplateProps {
  activity: WorkoutActivity
  format: CardFormat
  showStats: ShowStats
  showRoute: boolean
  showName: boolean
}

export interface EditorConfig {
  templateId: TemplateId
  format: CardFormat
  showStats: ShowStats
  showRoute: boolean
  showName: boolean
  backgroundImage?: string
}
