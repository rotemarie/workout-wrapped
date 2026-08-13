'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatPace, getPaceUnit } from '@/lib/format-stats'
import { getSportCode } from '@/lib/sport-utils'
import { generateBarcodeStripes } from '@/lib/barcode-utils'

export default function LuggageTagTicketTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const startTime = new Date(activity.startDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  const stripes = generateBarcodeStripes(activity.id, 40)

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '65%',
          background: '#ffffff',
          borderRadius: 4,
          overflow: 'hidden',
          display: 'flex',
          boxShadow: '0 12px 32px rgba(0,0,0,0.4)',
          fontFamily: 'var(--font-space-mono)',
        }}
      >
        <div style={{ width: 6, background: '#E63946', flexShrink: 0 }} />
        <div style={{ flex: 1, padding: '16px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#555' }}>
            <span>PACE {pace}{paceUnit}</span>
            <span>{startTime}</span>
          </div>
          {activity.avgHeartRate ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#555' }}>
              <span>HEART RATE {activity.avgHeartRate}</span>
              <span>DURATION {Math.round(activity.movingTime / 60)}m</span>
            </div>
          ) : null}
          <div style={{ textAlign: 'center', padding: '10px 0' }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a' }}>{getSportCode(activity.sportType)}</div>
            <div style={{ fontSize: format === 'story' ? 30 : 24, fontWeight: 800, color: '#1a1a1a' }}>
              {dist.value}{dist.unit}
            </div>
          </div>
          <div style={{ display: 'flex', height: 20, gap: 0 }}>
            {stripes.map((w, i) => (
              <div key={i} style={{ width: w, height: '100%', background: i % 2 === 0 ? '#000000' : 'transparent' }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
