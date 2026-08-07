'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit } from '@/lib/format-stats'

export default function RetroLcdTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const subtitle = [
    activity.distance > 0 && `${dist.value} ${dist.unit}`,
    activity.avgSpeed > 0 && `${formatPace(activity.avgSpeed, activity.sportType)}${getPaceUnit(activity.sportType)}`,
  ].filter(Boolean).join('  ·  ')

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: '#f4c430',
          borderRadius: 12,
          padding: 14,
          boxShadow: '0 12px 40px rgba(0,0,0,0.4)',
        }}
      >
        <div
          style={{
            background: '#1a1a1a',
            borderRadius: 8,
            padding: format === 'story' ? '20px 12px' : '16px 12px',
            textAlign: 'center',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-space-mono)',
              fontWeight: 700,
              fontSize: format === 'story' ? 56 : 44,
              color: '#39ff88',
              textShadow: '0 0 12px rgba(57,255,136,0.7)',
              letterSpacing: '0.02em',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {formatTime(activity.movingTime)}
          </span>
        </div>
        {subtitle && (
          <div
            style={{
              textAlign: 'center',
              marginTop: 10,
              fontFamily: 'var(--font-space-mono)',
              fontWeight: 700,
              fontSize: 13,
              color: '#1a1a1a',
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  )
}
