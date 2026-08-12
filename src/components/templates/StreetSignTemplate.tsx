'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatPace, getPaceUnit } from '@/lib/format-stats'

const plateStyle = {
  width: '100%',
  background: '#1B5E20',
  border: '4px solid #ffffff',
  borderRadius: 6,
  padding: '10px 16px',
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  fontFamily: 'var(--font-anton)',
  color: '#ffffff',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.04em',
  boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
}

export default function StreetSignTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const fontSize = format === 'story' ? 26 : 20

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 14,
        padding: '0 24px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ ...plateStyle, fontSize }}>
        <span>→</span>
        <span>{dist.value} {dist.unit}</span>
      </div>
      {activity.avgSpeed > 0 && (
        <div style={{ ...plateStyle, fontSize }}>
          <span>⏱</span>
          <span>{pace}{paceUnit}</span>
        </div>
      )}
    </div>
  )
}
