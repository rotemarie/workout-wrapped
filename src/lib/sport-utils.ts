import type { SportType } from './types'

export function getSportIcon(type: SportType): string {
  const map: Partial<Record<SportType, string>> = {
    Run: '🏃',
    TrailRun: '🏔️',
    Walk: '🚶',
    Hike: '🥾',
    Ride: '🚴',
    GravelRide: '🚵',
    MountainBikeRide: '🚵',
    VirtualRide: '🚴',
    EBikeRide: '⚡',
    Swim: '🏊',
    OpenWaterSwim: '🌊',
    Workout: '💪',
    WeightTraining: '🏋️',
    Yoga: '🧘',
    Crossfit: '🏅',
    Rowing: '🚣',
    Kayaking: '🛶',
    Skiing: '⛷️',
    Snowboard: '🏂',
  }
  return map[type] ?? '🏅'
}

export function getSportLabel(type: SportType): string {
  const map: Partial<Record<SportType, string>> = {
    Run: 'Running',
    TrailRun: 'Trail Run',
    Walk: 'Walking',
    Hike: 'Hiking',
    Ride: 'Cycling',
    GravelRide: 'Gravel Ride',
    MountainBikeRide: 'MTB',
    VirtualRide: 'Virtual Ride',
    EBikeRide: 'E-Bike',
    Swim: 'Swimming',
    OpenWaterSwim: 'Open Water',
    Workout: 'Workout',
    WeightTraining: 'Weights',
    Yoga: 'Yoga',
    Crossfit: 'CrossFit',
    Rowing: 'Rowing',
    Kayaking: 'Kayaking',
    Skiing: 'Skiing',
    Snowboard: 'Snowboarding',
  }
  return map[type] ?? 'Activity'
}

export function isCycling(type: SportType): boolean {
  return ['Ride', 'GravelRide', 'MountainBikeRide', 'VirtualRide', 'EBikeRide'].includes(type)
}

export function isSwimming(type: SportType): boolean {
  return ['Swim', 'OpenWaterSwim'].includes(type)
}

export function getSportCode(type: SportType): string {
  const map: Partial<Record<SportType, string>> = {
    Run: 'RUN', TrailRun: 'TRL', Walk: 'WLK', Hike: 'HIK',
    Ride: 'RID', GravelRide: 'GRV', MountainBikeRide: 'MTB', VirtualRide: 'VRD', EBikeRide: 'EBK',
    Swim: 'SWM', OpenWaterSwim: 'OWS',
    Workout: 'WRK', WeightTraining: 'WGT', Yoga: 'YOG', Crossfit: 'CRF',
    Rowing: 'ROW', Kayaking: 'KAY', Skiing: 'SKI', Snowboard: 'SNB',
  }
  return map[type] ?? 'ACT'
}
