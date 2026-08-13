'use client'

import type { TemplateProps } from '@/lib/types'
import { formatTimeParts } from '@/lib/format-stats'

export default function DigitalTimeWidgetTemplate({ activity, format }: TemplateProps) {
  const { h, m, s } = formatTimeParts(activity.movingTime)
  const boxes = [
    { value: h, label: 'hours' },
    { value: m, label: 'minutes' },
    { value: s, label: 'seconds' },
  ]

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div style={{ width: '100%', background: '#1a1a1a', borderRadius: 16, padding: '16px 18px', boxShadow: '0 12px 32px rgba(0,0,0,0.45)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: format === 'story' ? 13 : 11, fontWeight: 700, color: 'rgba(255,255,255,0.7)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            {activity.name.length > 20 ? `${activity.name.slice(0, 19)}…` : activity.name}
          </span>
          <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: 14 }}>›</span>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 12, justifyContent: 'center' }}>
          {boxes.map((box) => (
            <div key={box.label} style={{ textAlign: 'center' }}>
              <div
                style={{
                  background: '#0a0a0a',
                  borderRadius: 8,
                  padding: format === 'story' ? '14px 10px' : '10px 8px',
                  fontFamily: 'var(--font-space-mono)',
                  fontSize: format === 'story' ? 30 : 24,
                  fontWeight: 700,
                  color: '#4ADE80',
                  minWidth: 50,
                }}
              >
                {box.value}
              </div>
              <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.4)', marginTop: 4, textTransform: 'uppercase' }}>{box.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
