'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatTime, formatPace, getPaceUnit } from '@/lib/format-stats'

export default function BoldHeadlineTemplate({ activity, format }: TemplateProps) {
  const hasDistance = activity.distance > 0
  const heroValue = hasDistance ? formatDistance(activity.distance).value : formatTime(activity.movingTime)
  const heroUnit = hasDistance ? formatDistance(activity.distance).unit : 'TIME'

  const secondary = [
    activity.avgSpeed > 0 && `${formatPace(activity.avgSpeed, activity.sportType)}${getPaceUnit(activity.sportType)}`,
    hasDistance && formatTime(activity.movingTime),
    activity.avgHeartRate && `${activity.avgHeartRate} BPM`,
  ].filter(Boolean) as string[]

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        padding: '0 28px 48px',
        boxSizing: 'border-box',
        color: '#ffffff',
        fontFamily: 'var(--font-anton)',
      }}
    >
      <div
        style={{
          fontSize: format === 'story' ? 96 : 76,
          lineHeight: 0.95,
          textTransform: 'uppercase',
          textShadow: '0 4px 24px rgba(0,0,0,0.55)',
        }}
      >
        {heroValue}
        <span style={{ fontSize: format === 'story' ? 36 : 28, marginLeft: 8 }}>{heroUnit}</span>
      </div>
      {secondary.length > 0 && (
        <div
          style={{
            display: 'flex',
            gap: 16,
            marginTop: 12,
            fontFamily: "var(--font-geist-sans), -apple-system, BlinkMacSystemFont, sans-serif",
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: '0.04em',
            textShadow: '0 2px 12px rgba(0,0,0,0.6)',
          }}
        >
          {secondary.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
      )}
    </div>
  )
}
