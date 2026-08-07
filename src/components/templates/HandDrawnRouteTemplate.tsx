'use client'

import type { TemplateProps } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import RouteMap from '../RouteMap'
import { formatDistance, formatPace, getPaceUnit } from '@/lib/format-stats'

export default function HandDrawnRouteTemplate({ activity, format }: TemplateProps) {
  const { width, height } = CARD_SIZES[format]
  const dist = formatDistance(activity.distance)
  const hasRoute = activity.latlng && activity.latlng.length > 0

  if (!hasRoute) {
    return (
      <div
        style={{
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          fontFamily: 'var(--font-caveat)',
          fontSize: 24,
          textAlign: 'center',
          padding: 24,
        }}
      >
        No route data for this activity
      </div>
    )
  }

  return (
    <div style={{ height: '100%', position: 'relative' }}>
      <div style={{ position: 'absolute', inset: 24 }}>
        <RouteMap latlng={activity.latlng!} color="#ffffff" width={width - 48} height={height - 48} sketchy />
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: 32,
          left: 28,
          color: '#fff',
          fontFamily: 'var(--font-caveat)',
          fontSize: 34,
          textShadow: '0 3px 10px rgba(0,0,0,0.6)',
        }}
      >
        {dist.value} {dist.unit}
        {activity.avgSpeed > 0 && ` at ${formatPace(activity.avgSpeed, activity.sportType)}${getPaceUnit(activity.sportType)}`}
      </div>
    </div>
  )
}
