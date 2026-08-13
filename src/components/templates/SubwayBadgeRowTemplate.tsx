'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance } from '@/lib/format-stats'
import { getSportLabel } from '@/lib/sport-utils'

const SCRIM = 'radial-gradient(circle at 50% 40%, rgba(30,30,30,0.55), rgba(5,5,5,0.75))'
const BADGE_COLORS = ['#0039A6', '#FF6319', '#00933C', '#B933AD', '#EE352E', '#996633']

export default function SubwayBadgeRowTemplate({ activity }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const word = getSportLabel(activity.sportType).split(' ')[0].toUpperCase().slice(0, 6)
  const letters = word.split('')

  return (
    <div style={{ height: '100%', background: SCRIM, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, boxSizing: 'border-box' }}>
      <div style={{ color: '#fff', fontWeight: 700, fontSize: 14, textTransform: 'uppercase', letterSpacing: '0.04em', textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
        Today&apos;s Run · {dist.value}{dist.unit}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {letters.map((letter, i) => (
          <div
            key={i}
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: BADGE_COLORS[i % BADGE_COLORS.length],
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: 16,
              boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
            }}
          >
            {letter}
          </div>
        ))}
      </div>
    </div>
  )
}
