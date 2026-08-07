'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance, formatPace, getPaceUnit } from '@/lib/format-stats'
import { getSportLabel } from '@/lib/sport-utils'

function getTimeOfDay(dateIso: string): string {
  const hour = new Date(dateIso).getHours()
  if (hour >= 5 && hour < 11) return 'Morning'
  if (hour >= 11 && hour < 17) return 'Afternoon'
  if (hour >= 17 && hour < 21) return 'Evening'
  return 'Night'
}

export default function EditorialBannerTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const headline = `${getTimeOfDay(activity.startDate)} ${getSportLabel(activity.sportType)}`
  const subtitle = [
    activity.distance > 0 && `${dist.value} ${dist.unit}`,
    activity.avgSpeed > 0 && `${formatPace(activity.avgSpeed, activity.sportType)}${getPaceUnit(activity.sportType)}`,
  ].filter(Boolean).join(' · ')

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '0 28px',
        boxSizing: 'border-box',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          background: '#c1440e',
          padding: '10px 28px',
          clipPath: 'polygon(4% 0%, 96% 0%, 100% 100%, 50% 78%, 0% 100%)',
          marginBottom: -6,
        }}
      >
        <span style={{ color: '#fff', fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
          Today&apos;s Activity
        </span>
      </div>
      <div
        style={{
          fontFamily: 'var(--font-playfair)',
          fontWeight: 700,
          fontSize: format === 'story' ? 52 : 40,
          color: '#fff',
          lineHeight: 1.05,
          textShadow: '0 4px 20px rgba(0,0,0,0.5)',
        }}
      >
        {headline}
      </div>
      {subtitle && (
        <div
          style={{
            marginTop: 14,
            fontFamily: 'var(--font-playfair)',
            fontStyle: 'italic',
            fontSize: 18,
            color: '#fff',
            textShadow: '0 2px 12px rgba(0,0,0,0.6)',
          }}
        >
          {subtitle}
        </div>
      )}
    </div>
  )
}
