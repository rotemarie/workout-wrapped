'use client'

import type { SportType, TemplateProps } from '@/lib/types'
import { formatDistance, formatPace, getPaceUnit } from '@/lib/format-stats'

const RUNNING_SPORTS: SportType[] = ['Run', 'TrailRun']
const RIDING_SPORTS: SportType[] = ['Ride', 'GravelRide', 'MountainBikeRide', 'VirtualRide', 'EBikeRide']

function getStreetSuffix(sportType: SportType): string {
  if (RUNNING_SPORTS.includes(sportType)) return 'ST'
  if (RIDING_SPORTS.includes(sportType)) return 'AVE'
  return 'RD'
}

function truncateName(name: string, maxLength: number): string {
  const upper = name.toUpperCase()
  if (upper.length <= maxLength) return upper
  return `${upper.slice(0, maxLength - 1).trimEnd()}…`
}

export default function StreetNameSignTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const suffix = getStreetSuffix(activity.sportType)
  const streetName = `${truncateName(activity.name, format === 'story' ? 22 : 18)} ${suffix}`

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: '0 20px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          background: '#1B5E20',
          border: '4px solid #ffffff',
          borderRadius: 999,
          padding: '14px 24px',
          textAlign: 'center',
          fontFamily: 'var(--font-anton)',
          color: '#ffffff',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          fontSize: format === 'story' ? 24 : 18,
          boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {streetName}
      </div>
      <div
        style={{
          background: '#ffffff',
          borderRadius: 6,
          padding: '6px 14px',
          fontFamily: 'var(--font-anton)',
          color: '#1B5E20',
          fontSize: 14,
          letterSpacing: '0.03em',
        }}
      >
        {activity.avgSpeed > 0 ? `${dist.value} ${dist.unit} · ${pace}${paceUnit}` : `${dist.value} ${dist.unit}`}
      </div>
    </div>
  )
}
