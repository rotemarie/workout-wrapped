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

export interface EditorTheme {
  id: string
  name: string
  background: string
  primaryText: string
  secondaryText: string
  accent: string
  cardBg: string
}

export interface ShowStats {
  distance: boolean
  time: boolean
  pace: boolean
  elevation: boolean
  heartRate: boolean
  calories: boolean
  cadence: boolean
}

export interface EditorConfig {
  theme: EditorTheme
  format: 'story' | 'square' | 'post'
  showStats: ShowStats
  showRoute: boolean
  showName: boolean
  backgroundImage?: string
  transparentBg: boolean
}
