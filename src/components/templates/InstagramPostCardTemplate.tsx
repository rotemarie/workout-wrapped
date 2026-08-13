'use client'

import type { TemplateProps } from '@/lib/types'
import { formatPace, getPaceUnit } from '@/lib/format-stats'
import { getSportIcon } from '@/lib/sport-utils'

export default function InstagramPostCardTemplate({ activity, format }: TemplateProps) {
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)
  const hasCalories = activity.calories !== undefined
  const likeCount = hasCalories ? activity.calories : Math.round(activity.totalElevationGain)
  const likeLabel = hasCalories ? 'calories' : 'm elevation'
  const dateLabel = new Date(activity.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: '#ffffff', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px' }}>
        <span style={{ fontFamily: 'var(--font-playfair)', fontStyle: 'italic', fontWeight: 700, fontSize: 18, color: '#000' }}>Instagram</span>
        <div style={{ display: 'flex', gap: 10, fontSize: 15, color: '#000' }}>
          <span>♡</span>
          <span>✉</span>
          <span>+</span>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, padding: '0 14px 8px', overflow: 'hidden' }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ width: 34, height: 34, borderRadius: '50%', background: '#ddd', flexShrink: 0 }} />
        ))}
      </div>
      <div style={{ flex: 1, background: '#1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: format === 'story' ? 64 : 48 }}>{getSportIcon(activity.sportType)}</span>
      </div>
      <div style={{ background: '#3897F0', color: '#fff', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, fontWeight: 600 }}>
        <span>{pace}{paceUnit} avg pace</span>
        <span>›</span>
      </div>
      <div style={{ padding: '10px 14px' }}>
        <div style={{ display: 'flex', gap: 12, fontSize: 18, color: '#000' }}>
          <span>♡</span>
          <span>⤳</span>
          <span>⌸</span>
        </div>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#000', marginTop: 6 }}>
          {likeCount} {likeLabel}
        </div>
        <div style={{ fontSize: 13, color: '#000', marginTop: 2 }}>
          <b>{activity.name}</b> {dateLabel}
        </div>
      </div>
    </div>
  )
}
