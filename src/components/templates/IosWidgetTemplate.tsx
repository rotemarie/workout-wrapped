'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime } from '@/lib/format-stats'
import { getSportLabel } from '@/lib/sport-utils'

export default function IosWidgetTemplate({ activity }: TemplateProps) {
  const hasDistance = activity.distance > 0
  const dist = formatDistance(activity.distance)
  const heroValue = hasDistance ? dist.value : formatTime(activity.movingTime)
  const heroUnit = hasDistance ? dist.unit : 'time'
  const dateLabel = new Date(activity.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: 'rgba(20,20,20,0.92)',
          borderRadius: 24,
          padding: '20px 22px',
          fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
          boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: '#ff9f0a', fontSize: 13, fontWeight: 600 }}>{dateLabel}</span>
          <div style={{ width: 20, height: 20, borderRadius: 10, background: '#34c759' }} />
        </div>
        <div style={{ color: '#fff', fontSize: 22, fontWeight: 700, marginTop: 12 }}>{getSportLabel(activity.sportType)}</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 6 }}>
          <span style={{ color: '#fff', fontSize: 44, fontWeight: 800 }}>{heroValue}</span>
          <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: 18, fontWeight: 600 }}>{heroUnit}</span>
        </div>
      </div>
    </div>
  )
}
