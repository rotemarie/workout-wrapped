'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit } from '@/lib/format-stats'
import { getSportLabel } from '@/lib/sport-utils'

export default function PollCardTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)

  const rows: { label: string; value: string; selected: boolean }[] = [
    { label: 'Distance', value: `${dist.value}${dist.unit}`, selected: true },
    { label: 'Pace', value: `${pace}${paceUnit}`, selected: false },
    { label: 'Time', value: formatTime(activity.movingTime), selected: false },
  ]

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div style={{ width: '100%', borderRadius: 12, overflow: 'hidden', boxShadow: '0 14px 36px rgba(0,0,0,0.4)' }}>
        <div style={{ background: '#0a0a0a', padding: '12px 16px', textAlign: 'center' }}>
          <span style={{ color: '#fff', fontWeight: 800, fontSize: format === 'story' ? 14 : 12, letterSpacing: '0.04em' }}>
            {getSportLabel(activity.sportType).toUpperCase()}
          </span>
        </div>
        <div style={{ background: '#fff', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rows.map((row) => (
            <div
              key={row.label}
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                background: row.selected ? '#000' : '#fff',
                border: row.selected ? 'none' : '1px solid #ddd',
                color: row.selected ? '#fff' : '#333',
                fontSize: 14,
                fontWeight: row.selected ? 700 : 500,
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span>{row.label}</span>
              <span>{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
