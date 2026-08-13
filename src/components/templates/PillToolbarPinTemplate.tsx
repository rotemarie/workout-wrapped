'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatElevation, formatPace, getPaceUnit } from '@/lib/format-stats'

const SCRIM = 'radial-gradient(circle at 50% 40%, rgba(30,30,30,0.55), rgba(5,5,5,0.75))'

export default function PillToolbarPinTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)

  const chips: string[] = [`${pace}${paceUnit}`]
  if (activity.avgHeartRate) chips.push(`${activity.avgHeartRate}bpm`)
  chips.push(formatElevation(activity.totalElevationGain))
  chips.push(formatTime(activity.movingTime))

  return (
    <div style={{ height: '100%', position: 'relative', background: SCRIM, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: '24px 16px', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
        {chips.map((chip) => (
          <span
            key={chip}
            style={{
              background: 'rgba(0,0,0,0.55)',
              color: '#fff',
              borderRadius: 999,
              padding: '6px 12px',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {chip}
          </span>
        ))}
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 28 }}>📍</div>
        <div style={{ color: '#fff', fontSize: format === 'story' ? 30 : 24, fontWeight: 800, textShadow: '0 3px 12px rgba(0,0,0,0.6)' }}>
          {dist.value} {dist.unit}
        </div>
      </div>
    </div>
  )
}
