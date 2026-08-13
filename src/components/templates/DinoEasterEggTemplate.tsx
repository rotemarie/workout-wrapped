'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit, formatElevation } from '@/lib/format-stats'
import { getSportLabel } from '@/lib/sport-utils'

const SCRIM = 'radial-gradient(circle at 50% 40%, rgba(30,30,30,0.55), rgba(5,5,5,0.75))'

// Side-profile silhouette, head at the right, fully contained within the grid
// (earlier version's head touched the top edge and read as cropped).
const DINO_PIXELS = [
  '00000000000110',
  '00000000001111',
  '00000000111111',
  '00000001111111',
  '11111111111111',
  '11111111111110',
  '00110000001100',
  '00110000001100',
]

export default function DinoEasterEggTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const pace = formatPace(activity.avgSpeed, activity.sportType)
  const paceUnit = getPaceUnit(activity.sportType)

  return (
    <div style={{ height: '100%', background: SCRIM, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 24px', boxSizing: 'border-box' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(14, 4px)', gridTemplateRows: 'repeat(8, 4px)', marginBottom: 16 }}>
        {DINO_PIXELS.flatMap((row, y) =>
          row.split('').map((cell, x) => (
            <div key={`${x}-${y}`} style={{ gridColumn: x + 1, gridRow: y + 1, background: cell === '1' ? '#fff' : 'transparent' }} />
          ))
        )}
      </div>
      <div style={{ color: '#fff', fontWeight: 800, fontSize: format === 'story' ? 30 : 24, textShadow: '0 3px 12px rgba(0,0,0,0.6)' }}>
        {dist.value} {dist.unit}
      </div>
      <div style={{ color: '#fff', fontSize: 14, marginTop: 10, opacity: 0.85 }}>Try</div>
      <ul style={{ color: '#fff', fontSize: 14, marginTop: 6, paddingLeft: 18, lineHeight: 1.7, textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
        <li>{getSportLabel(activity.sportType)} for {formatTime(activity.movingTime)}</li>
        <li>Pace {pace}{paceUnit}</li>
        <li>{formatElevation(activity.totalElevationGain)} climbed</li>
      </ul>
    </div>
  )
}
