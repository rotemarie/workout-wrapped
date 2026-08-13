'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit } from '@/lib/format-stats'

const SCRIM = 'radial-gradient(circle at 50% 40%, rgba(30,30,30,0.55), rgba(5,5,5,0.75))'

export default function HalftoneHeadlineTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)

  return (
    <div style={{ height: '100%', background: SCRIM, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          fontFamily: 'var(--font-anton)',
          fontSize: format === 'story' ? 72 : 56,
          textTransform: 'uppercase',
          lineHeight: 1,
          textAlign: 'center',
          color: '#ffffff',
          textShadow: '0 4px 16px rgba(0,0,0,0.5)',
        }}
      >
        {dist.value}{dist.unit}
      </div>
      <div style={{ display: 'flex', gap: 18, marginTop: 12, color: '#fff', fontWeight: 700, fontSize: 16, textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>
        <span>{pace}{paceUnit}</span>
        <span>{formatTime(activity.movingTime)}</span>
        {activity.avgHeartRate ? <span>{activity.avgHeartRate}bpm</span> : null}
      </div>
    </div>
  )
}
