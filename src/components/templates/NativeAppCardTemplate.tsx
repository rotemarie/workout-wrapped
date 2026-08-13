'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit, formatElevation } from '@/lib/format-stats'
import { getSportLabel } from '@/lib/sport-utils'

export default function NativeAppCardTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)

  const rows: { label: string; value: string }[] = [
    { label: 'Avg pace', value: `${pace}${paceUnit}` },
    { label: 'Time', value: formatTime(activity.movingTime) },
    { label: 'Elevation', value: formatElevation(activity.totalElevationGain) },
  ]

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: '#ffffff',
          borderRadius: 20,
          padding: '18px 20px',
          boxShadow: '0 14px 36px rgba(0,0,0,0.4)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: '#000', opacity: 0.4, fontSize: 18 }}>‹</span>
          <div style={{ display: 'flex', gap: 12, color: '#000', opacity: 0.4, fontSize: 15 }}>
            <span>⬆</span>
            <span>•••</span>
          </div>
        </div>
        <div style={{ fontSize: format === 'story' ? 24 : 20, fontWeight: 800, color: '#000', marginTop: 14 }}>
          {activity.name}
        </div>
        <div style={{ fontSize: 13, color: '#666', marginTop: 4 }}>
          {dist.value}{dist.unit} {getSportLabel(activity.sportType)}
        </div>
        <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column' }}>
          {rows.map((row) => (
            <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid #eee', fontSize: 14, color: '#000' }}>
              <span style={{ opacity: 0.6 }}>{row.label}</span>
              <span style={{ fontWeight: 700 }}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
