'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceLabel, getPaceUnit } from '@/lib/format-stats'

export default function ReceiptTemplate({ activity }: TemplateProps) {
  const rows: { label: string; value: string }[] = []

  if (activity.distance > 0) {
    const d = formatDistance(activity.distance)
    rows.push({ label: 'Distance', value: `${d.value} ${d.unit}` })
  }
  if (activity.avgSpeed > 0) {
    rows.push({
      label: getPaceLabel(activity.sportType),
      value: `${formatPace(activity.avgSpeed, activity.sportType)}${getPaceUnit(activity.sportType)}`,
    })
  }
  rows.push({ label: 'Time', value: formatTime(activity.movingTime) })
  if (activity.totalElevationGain > 0) {
    rows.push({ label: 'Elevation', value: `${Math.round(activity.totalElevationGain)} m` })
  }
  if (activity.avgHeartRate) {
    rows.push({ label: 'Avg HR', value: `${activity.avgHeartRate} bpm` })
  }
  if (activity.calories) {
    rows.push({ label: 'Calories', value: `${activity.calories} kcal` })
  }

  const dateLabel = new Date(activity.startDate).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: '#fdfdfa',
          color: '#1a1a1a',
          fontFamily: 'var(--font-space-mono)',
          padding: '24px 20px',
          boxShadow: '0 12px 40px rgba(0,0,0,0.35)',
        }}
      >
        <div style={{ textAlign: 'center', fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          Workout Receipt
        </div>
        <div style={{ textAlign: 'center', fontSize: 10, opacity: 0.6, marginTop: 4 }}>{dateLabel}</div>
        <div style={{ borderTop: '1px dashed #1a1a1a', margin: '14px 0' }} />
        {rows.map((row) => (
          <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '5px 0' }}>
            <span style={{ opacity: 0.7, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{row.label}</span>
            <span style={{ fontWeight: 700 }}>{row.value}</span>
          </div>
        ))}
        <div style={{ borderTop: '1px dashed #1a1a1a', margin: '14px 0' }} />
        <div style={{ textAlign: 'center', fontSize: 10, opacity: 0.6 }}>* thanks for running *</div>
      </div>
    </div>
  )
}
