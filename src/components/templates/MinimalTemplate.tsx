'use client'

import type { TemplateProps } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import RouteMap from '../RouteMap'
import { formatDistance, formatTime, formatPace, getPaceLabel, getPaceUnit } from '@/lib/format-stats'
import { getSportIcon, getSportLabel } from '@/lib/sport-utils'

const ACCENT = '#FF6B35'
const CHIP_BG = 'rgba(0,0,0,0.4)'

export default function MinimalTemplate({ activity, format, showStats, showRoute, showName }: TemplateProps) {
  const { width } = CARD_SIZES[format]
  const hasRoute = showRoute && activity.latlng && activity.latlng.length > 0
  const dist = formatDistance(activity.distance)

  const statItems = [
    showStats.time && { value: formatTime(activity.movingTime), label: 'Time', unit: '' },
    showStats.pace && activity.avgSpeed > 0 && {
      value: formatPace(activity.avgSpeed, activity.sportType),
      label: getPaceLabel(activity.sportType),
      unit: getPaceUnit(activity.sportType),
    },
    showStats.elevation && activity.totalElevationGain > 0 && {
      value: `${Math.round(activity.totalElevationGain)}`,
      label: 'Elevation',
      unit: 'm',
    },
    showStats.heartRate && activity.avgHeartRate && { value: String(activity.avgHeartRate), label: 'Avg HR', unit: 'bpm' },
    showStats.calories && activity.calories && { value: String(activity.calories), label: 'Calories', unit: 'kcal' },
    showStats.cadence && activity.avgCadence && { value: String(activity.avgCadence), label: 'Cadence', unit: 'rpm' },
  ].filter(Boolean) as { value: string; label: string; unit: string }[]

  const routeH = format === 'story' ? 220 : format === 'post' ? 160 : 140

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        padding: '28px 24px 20px',
        boxSizing: 'border-box',
        color: '#ffffff',
        textShadow: '0 2px 10px rgba(0,0,0,0.5)',
        fontFamily: "var(--font-geist-sans), -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <span style={{ fontSize: 28, lineHeight: 1 }}>{getSportIcon(activity.sportType)}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: ACCENT, fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            {getSportLabel(activity.sportType)}
          </div>
          {showName && (
            <div style={{ fontSize: 13, fontWeight: 500, opacity: 0.9, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {activity.name}
            </div>
          )}
        </div>
        <div style={{ fontSize: 11, opacity: 0.7, flexShrink: 0 }}>
          {new Date(activity.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </div>
      </div>

      {hasRoute && (
        <div style={{ height: routeH, marginBottom: 16, flexShrink: 0 }}>
          <RouteMap latlng={activity.latlng!} color={ACCENT} width={width - 48} height={routeH} />
        </div>
      )}

      {showStats.distance && activity.distance > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: format === 'story' ? 64 : 56, fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1 }}>
            {dist.value}
          </div>
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.7, marginTop: 4 }}>
            {dist.unit}
          </div>
        </div>
      )}

      {statItems.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, flex: 1, alignContent: 'start' }}>
          {statItems.map((item) => (
            <div key={item.label} style={{ background: CHIP_BG, borderRadius: 12, padding: '10px 12px' }}>
              <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1 }}>
                {item.value}
                {item.unit && <span style={{ fontSize: 11, marginLeft: 3, opacity: 0.7, fontWeight: 500 }}>{item.unit}</span>}
              </div>
              <div style={{ fontSize: 10, opacity: 0.7, marginTop: 3, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
                {item.label}
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 'auto', paddingTop: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 10, opacity: 0.6, fontWeight: 500 }}>
          via {activity.source === 'strava' ? 'Strava' : 'Garmin Connect'}
        </div>
        <div style={{ fontSize: 10, opacity: 0.6, fontWeight: 500 }}>Workout Stats</div>
      </div>
    </div>
  )
}
