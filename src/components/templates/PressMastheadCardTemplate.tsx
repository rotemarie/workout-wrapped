'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatPace, getPaceUnit } from '@/lib/format-stats'
import { getSportLabel } from '@/lib/sport-utils'

export default function PressMastheadCardTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const dateLabel = new Date(activity.startDate).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' })
  const timeLabel = new Date(activity.startDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div style={{ width: '100%', borderRadius: 8, overflow: 'hidden', boxShadow: '0 12px 32px rgba(0,0,0,0.4)' }}>
        <div style={{ background: '#E63946', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px' }}>
          <span style={{ color: '#fff', fontWeight: 800, fontSize: format === 'story' ? 17 : 15 }}>RUNNING LOG</span>
          <span style={{ background: '#fff', color: '#E63946', fontWeight: 700, fontSize: 11, padding: '3px 8px', borderRadius: 2 }}>LOG</span>
        </div>
        <div style={{ background: '#f0f0f0', padding: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-space-mono)', fontSize: 11, color: '#444' }}>
            <span>{'//'} {dateLabel}</span>
            <span>{timeLabel}</span>
          </div>
          <div style={{ fontSize: format === 'story' ? 22 : 18, fontWeight: 800, color: '#111', marginTop: 8 }}>
            {activity.name}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 13, color: '#333' }}>
            <span>{getSportLabel(activity.sportType)}</span>
            <span>{dist.value}{dist.unit} · {pace}{paceUnit}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
