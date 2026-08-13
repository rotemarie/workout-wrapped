'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit, formatElevation } from '@/lib/format-stats'

export default function NutritionFactsLabelTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const topSpeed = formatPace(activity.maxSpeed, activity.sportType)

  const rows: { label: string; value: string }[] = [
    { label: 'Pace', value: `${pace}${paceUnit}` },
    { label: 'Time', value: formatTime(activity.movingTime) },
    { label: 'Elevation', value: formatElevation(activity.totalElevationGain) },
  ]
  if (activity.avgHeartRate) rows.push({ label: 'Heart Rate', value: `${activity.avgHeartRate}` })
  if (activity.maxSpeed > 0) rows.push({ label: 'Top Speed', value: `${topSpeed}${paceUnit}` })

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '85%',
          background: '#ffffff',
          border: '3px solid #000000',
          borderRadius: 4,
          padding: '14px 16px',
          boxShadow: '0 12px 32px rgba(0,0,0,0.4)',
        }}
      >
        <div style={{ fontSize: format === 'story' ? 20 : 17, fontWeight: 800, color: '#000' }}>
          {activity.name.length > 24 ? `${activity.name.slice(0, 23)}…` : activity.name}
        </div>
        <div style={{ fontSize: 11, color: '#000', marginTop: 4 }}>Serving Size 1</div>
        <div style={{ fontSize: 11, color: '#000' }}>Servings Per Week 1</div>
        <div style={{ height: 8, background: '#000', margin: '8px 0' }} />
        <div style={{ fontSize: 15, fontWeight: 700, color: '#000' }}>
          Distance <span>{dist.value}{dist.unit}</span>
        </div>
        <div style={{ height: 2, background: '#000', margin: '6px 0' }} />
        <div style={{ display: 'flex', justifyContent: 'flex-end', fontSize: 10, fontWeight: 700, color: '#000' }}>% Daily Value*</div>
        {rows.map((row) => (
          <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#000', padding: '3px 0', borderBottom: '1px solid #ccc' }}>
            <span>{row.label}</span>
            <span>{row.value}</span>
          </div>
        ))}
        <div style={{ height: 8, background: '#000', margin: '8px 0' }} />
        <div style={{ fontSize: 8, color: '#333' }}>
          *Percent values are based on your current training block.
        </div>
      </div>
    </div>
  )
}
