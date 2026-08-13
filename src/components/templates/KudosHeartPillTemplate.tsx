'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime } from '@/lib/format-stats'

export default function KudosHeartPillTemplate({ activity }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const time = formatTime(activity.movingTime)

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          background: '#FF3B5C',
          borderRadius: 999,
          padding: '12px 22px',
          boxShadow: '0 8px 24px rgba(255,59,92,0.4)',
        }}
      >
        <span style={{ color: '#ffffff', fontSize: 20 }}>♥</span>
        <span style={{ color: '#ffffff', fontSize: 22, fontWeight: 800 }}>
          {dist.value}{dist.unit} · {time}
        </span>
      </div>
    </div>
  )
}
