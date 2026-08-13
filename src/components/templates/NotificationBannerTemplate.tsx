'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit, formatRelativeTime } from '@/lib/format-stats'
import { getSportIcon } from '@/lib/sport-utils'

export default function NotificationBannerTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const time = formatTime(activity.movingTime)
  const relative = formatRelativeTime(activity.startDate)

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: '#3c3c46',
          borderRadius: 18,
          padding: '14px 16px',
          display: 'flex',
          gap: 10,
          boxShadow: '0 12px 32px rgba(0,0,0,0.45)',
        }}
      >
        <div style={{ width: 36, height: 36, borderRadius: 8, background: '#FF6B35', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
          {getSportIcon(activity.sportType)}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: format === 'story' ? 15 : 13, fontWeight: 700, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {activity.name}
            </span>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', flexShrink: 0, marginLeft: 8 }}>{relative}</span>
          </div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 3 }}>
            {dist.value}{dist.unit} in {time}
          </div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>
            {pace}{paceUnit} avg
          </div>
        </div>
      </div>
    </div>
  )
}
