'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime } from '@/lib/format-stats'

const ACCENT = '#FF6B35'

export default function SubwayLineTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const time = formatTime(activity.movingTime)
  const nodeSize = format === 'story' ? 20 : 16

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 20,
        padding: '0 32px',
        boxSizing: 'border-box',
        fontFamily: 'var(--font-oswald)',
        color: '#ffffff',
      }}
    >
      <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', opacity: 0.8 }}>
        <span>Start</span>
        <span>Finish</span>
      </div>
      <div style={{ width: '100%', position: 'relative', height: nodeSize, display: 'flex', alignItems: 'center' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, height: 6, background: ACCENT, borderRadius: 3, top: '50%', transform: 'translateY(-50%)' }} />
        <div style={{ position: 'absolute', left: 0, width: nodeSize, height: nodeSize, borderRadius: '50%', background: '#ffffff', border: `4px solid ${ACCENT}`, top: '50%', transform: 'translate(0, -50%)' }} />
        <div style={{ position: 'absolute', right: 0, width: nodeSize, height: nodeSize, borderRadius: '50%', background: '#ffffff', border: `4px solid ${ACCENT}`, top: '50%', transform: 'translate(0, -50%)' }} />
      </div>
      <div style={{ display: 'flex', gap: 24, fontSize: format === 'story' ? 22 : 18, fontWeight: 700, textShadow: '0 2px 10px rgba(0,0,0,0.5)' }}>
        <span>{dist.value} {dist.unit}</span>
        <span>·</span>
        <span>{time}</span>
      </div>
    </div>
  )
}
