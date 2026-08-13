'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit } from '@/lib/format-stats'

export default function StatStepperWidgetTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const time = formatTime(activity.movingTime)

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '80%',
          background: '#f4f4f4',
          borderRadius: 16,
          padding: '16px 18px',
          boxShadow: '0 10px 28px rgba(0,0,0,0.35)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: format === 'story' ? 28 : 22, fontWeight: 800, color: '#1a1a1a' }}>
            {dist.value}{dist.unit}
          </span>
          <span style={{ fontSize: 14, opacity: 0.3, color: '#1a1a1a', lineHeight: 1 }}>▲<br />▼</span>
        </div>
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 14, color: '#333' }}>✓ {pace}{paceUnit}</div>
          <div style={{ fontSize: 14, color: '#333' }}>✓ {time}</div>
          {activity.avgHeartRate ? <div style={{ fontSize: 14, color: '#333' }}>✓ {activity.avgHeartRate}bpm</div> : null}
        </div>
      </div>
    </div>
  )
}
