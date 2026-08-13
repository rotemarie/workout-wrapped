'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatPace, getPaceUnit } from '@/lib/format-stats'
import { getSportLabel } from '@/lib/sport-utils'

export default function CalendarDayWidgetTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const start = new Date(activity.startDate)
  const end = new Date(start.getTime() + activity.movingTime * 1000)
  const dayName = start.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()
  const dayNum = start.getDate()
  const startLabel = start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const endLabel = end.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '85%',
          background: '#ffffff',
          borderRadius: 16,
          padding: '16px 18px',
          display: 'flex',
          gap: 14,
          boxShadow: '0 12px 32px rgba(0,0,0,0.4)',
        }}
      >
        <div style={{ textAlign: 'center', flexShrink: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#E63946' }}>{dayName}</div>
          <div style={{ fontSize: format === 'story' ? 36 : 30, fontWeight: 800, color: '#111', lineHeight: 1 }}>{dayNum}</div>
        </div>
        <div style={{ width: 3, background: '#FF6B35', borderRadius: 2 }} />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 3 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#111' }}>
            {getSportLabel(activity.sportType)} {dist.value}{dist.unit}
          </div>
          <div style={{ fontSize: 13, color: '#555' }}>{pace}{paceUnit}</div>
          <div style={{ fontSize: 12, color: '#888' }}>{startLabel}–{endLabel}</div>
        </div>
      </div>
    </div>
  )
}
