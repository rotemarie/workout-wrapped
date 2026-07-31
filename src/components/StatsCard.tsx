'use client'

import { forwardRef } from 'react'
import type { WorkoutActivity, EditorConfig } from '@/lib/types'
import RouteMap from './RouteMap'
import { formatDistance, formatTime, formatPace, getPaceLabel, getPaceUnit } from '@/lib/format-stats'
import { getSportIcon, getSportLabel } from '@/lib/sport-utils'

interface Props {
  activity: WorkoutActivity
  config: EditorConfig
}

export const CARD_SIZES = {
  story: { width: 390, height: 693 },   // 9:16
  square: { width: 400, height: 400 },  // 1:1
  post: { width: 400, height: 500 },    // 4:5
}

const StatsCard = forwardRef<HTMLDivElement, Props>(({ activity, config }, ref) => {
  const { theme, format, showStats, showRoute, showName, backgroundImage, transparentBg } = config
  const { width, height } = CARD_SIZES[format]

  const hasRoute = showRoute && activity.latlng && activity.latlng.length > 0
  const dist = formatDistance(activity.distance)

  const bgStyle = transparentBg
    ? 'transparent'
    : backgroundImage
    ? undefined
    : theme.background

  const containerStyle: React.CSSProperties = {
    width,
    height,
    background: bgStyle,
    color: theme.primaryText,
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    position: 'relative',
    overflow: 'hidden',
    flexShrink: 0,
  }

  if (backgroundImage && !transparentBg) {
    containerStyle.backgroundImage = `url(${backgroundImage})`
    containerStyle.backgroundSize = 'cover'
    containerStyle.backgroundPosition = 'center'
  }

  const statItems = [
    showStats.time && {
      value: formatTime(activity.movingTime),
      label: 'Time',
      unit: '',
    },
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
    showStats.heartRate && activity.avgHeartRate && {
      value: String(activity.avgHeartRate),
      label: 'Avg HR',
      unit: 'bpm',
    },
    showStats.calories && activity.calories && {
      value: String(activity.calories),
      label: 'Calories',
      unit: 'kcal',
    },
    showStats.cadence && activity.avgCadence && {
      value: String(activity.avgCadence),
      label: 'Cadence',
      unit: 'rpm',
    },
  ].filter(Boolean) as { value: string; label: string; unit: string }[]

  const routeH = format === 'story' ? 220 : format === 'post' ? 160 : 140

  return (
    <div ref={ref} id="stats-card" style={containerStyle}>
      {/* Overlay for background images */}
      {backgroundImage && !transparentBg && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to bottom, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.65) 100%)',
          }}
        />
      )}

      {/* Content */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          padding: '28px 24px 20px',
          boxSizing: 'border-box',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <span style={{ fontSize: 28, lineHeight: 1 }}>{getSportIcon(activity.sportType)}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: theme.accent, fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              {getSportLabel(activity.sportType)}
            </div>
            {showName && (
              <div style={{ fontSize: 13, fontWeight: 500, opacity: 0.9, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activity.name}
              </div>
            )}
          </div>
          <div style={{ fontSize: 11, opacity: 0.5, flexShrink: 0 }}>
            {new Date(activity.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </div>
        </div>

        {/* Route Map */}
        {hasRoute && (
          <div style={{ height: routeH, marginBottom: 16, flexShrink: 0 }}>
            <RouteMap
              latlng={activity.latlng!}
              color={theme.accent}
              width={width - 48}
              height={routeH}
            />
          </div>
        )}

        {/* Primary Stat */}
        {showStats.distance && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: format === 'story' ? 64 : 56, fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1 }}>
              {dist.value}
            </div>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.5, marginTop: 4 }}>
              {dist.unit}
            </div>
          </div>
        )}

        {/* Stats Grid */}
        {statItems.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, flex: 1, alignContent: 'start' }}>
            {statItems.map((item) => (
              <div
                key={item.label}
                style={{
                  background: theme.cardBg,
                  borderRadius: 12,
                  padding: '10px 12px',
                }}
              >
                <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1 }}>
                  {item.value}
                  {item.unit && (
                    <span style={{ fontSize: 11, marginLeft: 3, opacity: 0.55, fontWeight: 500 }}>
                      {item.unit}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 10, opacity: 0.5, marginTop: 3, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div style={{ marginTop: 'auto', paddingTop: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 10, opacity: 0.35, fontWeight: 500 }}>
            via {activity.source === 'strava' ? 'Strava' : 'Garmin Connect'}
          </div>
          <div style={{ fontSize: 10, opacity: 0.35, fontWeight: 500 }}>
            Workout Stats
          </div>
        </div>
      </div>
    </div>
  )
})

StatsCard.displayName = 'StatsCard'
export default StatsCard
