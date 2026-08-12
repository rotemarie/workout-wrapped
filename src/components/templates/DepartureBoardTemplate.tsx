'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit } from '@/lib/format-stats'

export default function DepartureBoardTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const rows: { label: string; value: string }[] = [
    { label: 'DESTINATION', value: `${dist.value} ${dist.unit}` },
    { label: 'DURATION', value: formatTime(activity.movingTime) },
    ...(activity.avgSpeed > 0
      ? [{ label: 'PACE', value: `${formatPace(activity.avgSpeed, activity.sportType)}${getPaceUnit(activity.sportType)}` }]
      : []),
    { label: 'STATUS', value: 'COMPLETE' },
  ]

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: '#0d0d14',
          border: '2px solid rgba(244,196,48,0.3)',
          borderRadius: 8,
          padding: format === 'story' ? '20px 18px' : '16px 16px',
          boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
          fontFamily: 'var(--font-space-mono)',
        }}
      >
        {rows.map((row) => (
          <div
            key={row.label}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '8px 0',
              borderBottom: '1px solid rgba(244,196,48,0.15)',
              fontSize: format === 'story' ? 14 : 12,
            }}
          >
            <span style={{ color: 'rgba(244,196,48,0.6)', letterSpacing: '0.08em' }}>{row.label}</span>
            <span style={{ color: '#f4c430', fontWeight: 700, letterSpacing: '0.04em' }}>{row.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
