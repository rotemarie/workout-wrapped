'use client'

import type { TemplateProps, WorkoutActivity } from '@/lib/types'
import { getPaceTier } from '@/lib/pace-tier'

type Mood = 'Great' | 'Steady' | 'Easy'

function getMood(activity: WorkoutActivity): Mood {
  const { avgHeartRate, maxHeartRate } = activity
  if (avgHeartRate && maxHeartRate && maxHeartRate > 0) {
    const ratio = avgHeartRate / maxHeartRate
    if (ratio >= 0.85) return 'Great'
    if (ratio >= 0.7) return 'Steady'
    return 'Easy'
  }
  const tier = getPaceTier(activity)
  if (tier === 'A') return 'Great'
  if (tier === 'B') return 'Steady'
  return 'Easy'
}

export default function PollCardTemplate({ activity, format }: TemplateProps) {
  const mood = getMood(activity)
  const rows: { mood: Mood; label: string }[] = [
    { mood: 'Great', label: '🔥 Great' },
    { mood: 'Steady', label: '😌 Steady' },
    { mood: 'Easy', label: '😩 Easy' },
  ]

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div style={{ width: '100%', borderRadius: 12, overflow: 'hidden', boxShadow: '0 14px 36px rgba(0,0,0,0.4)' }}>
        <div style={{ background: '#0a0a0a', padding: '12px 16px', textAlign: 'center' }}>
          <span style={{ color: '#fff', fontWeight: 800, fontSize: format === 'story' ? 14 : 12, letterSpacing: '0.04em' }}>HOW WAS IT?</span>
        </div>
        <div style={{ background: '#fff', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rows.map((row) => {
            const selected = row.mood === mood
            return (
              <div
                key={row.mood}
                style={{
                  padding: '10px 14px',
                  borderRadius: 8,
                  background: selected ? '#000' : '#fff',
                  border: selected ? 'none' : '1px solid #ddd',
                  color: selected ? '#fff' : '#333',
                  fontSize: 14,
                  fontWeight: selected ? 700 : 500,
                }}
              >
                {row.label}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
