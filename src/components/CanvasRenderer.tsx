'use client'

import type { WorkoutActivity, CardFormat, CanvasElement } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import { FONTS } from '@/lib/fonts'
import { getStatValue } from '@/lib/canvas-elements'
import { getSportIcon, getSportLabel } from '@/lib/sport-utils'
import { hexToRgba } from '@/lib/color-utils'
import { computeSplitBars } from '@/lib/splits-utils'
import RouteMap from './RouteMap'

interface Props {
  activity: WorkoutActivity
  format: CardFormat
  elements: CanvasElement[]
}

export default function CanvasRenderer({ activity, format, elements }: Props) {
  const { width, height } = CARD_SIZES[format]

  return (
    <>
      {elements.map((el) => {
        const widthPx = (el.widthPct / 100) * width
        const heightPx = (el.heightPct / 100) * height
        const wrapperStyle: React.CSSProperties = {
          position: 'absolute',
          left: `${el.xPct}%`,
          top: `${el.yPct}%`,
          width: `${el.widthPct}%`,
          height: `${el.heightPct}%`,
          zIndex: el.zIndex,
          fontFamily: (FONTS[el.font] ?? FONTS.geistSans).cssVar,
          color: el.color,
        }

        if (el.type === 'route') {
          if (!activity.latlng || activity.latlng.length === 0) return null
          return (
            <div key={el.id} style={wrapperStyle}>
              <RouteMap latlng={activity.latlng} color={el.color} width={widthPx} height={heightPx} />
            </div>
          )
        }

        if (el.type === 'nameDate') {
          const dateLabel = new Date(activity.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
          return (
            <div
              key={el.id}
              style={{
                ...wrapperStyle,
                display: 'flex',
                alignItems: 'center',
                gap: Math.max(6, heightPx * 0.15),
                textShadow: '0 2px 10px rgba(0,0,0,0.5)',
              }}
            >
              <span style={{ fontSize: Math.max(16, heightPx * 0.55), lineHeight: 1, flexShrink: 0 }}>
                {getSportIcon(activity.sportType)}
              </span>
              <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                <div style={{ fontSize: Math.max(9, heightPx * 0.22), fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.85, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {getSportLabel(activity.sportType)}
                </div>
                <div style={{ fontSize: Math.max(11, heightPx * 0.32), fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {activity.name} · {dateLabel}
                </div>
              </div>
            </div>
          )
        }

        if (el.type === 'splits') {
          const splits = activity.splits ?? []
          if (splits.length === 0) return null
          const maxCount = Math.max(1, Math.floor(heightPx / 14))
          const bars = computeSplitBars(splits, activity.sportType, maxCount)
          const rowHeight = heightPx / bars.length
          const fontSize = Math.max(9, Math.min(rowHeight * 0.45, 15))
          return (
            <div key={el.id} style={{ ...wrapperStyle, display: 'flex', flexDirection: 'column' }}>
              {bars.map((bar) => (
                <div key={bar.index} style={{ display: 'flex', alignItems: 'center', gap: '4%', height: rowHeight, flexShrink: 0 }}>
                  <span style={{ fontSize, fontWeight: 700, flexShrink: 0, width: '10%' }}>{bar.index}</span>
                  <span style={{ fontSize, fontWeight: 600, flexShrink: 0, width: '26%' }}>{bar.paceLabel}</span>
                  <div style={{ flex: 1, height: Math.max(4, rowHeight * 0.35), borderRadius: 4, background: 'rgba(255,255,255,0.15)', overflow: 'hidden' }}>
                    <div style={{ width: `${bar.widthPct}%`, height: '100%', borderRadius: 4, background: bar.isFastest ? '#FF6B35' : el.color }} />
                  </div>
                </div>
              ))}
            </div>
          )
        }

        const stat = getStatValue(el.type, activity)
        if (!stat) return null
        const valueFontSize = Math.max(12, Math.min(heightPx * 0.4, widthPx * 0.2))
        const labelFontSize = Math.max(8, valueFontSize * 0.3)
        return (
          <div
            key={el.id}
            style={{
              ...wrapperStyle,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              padding: '4% 6%',
              boxSizing: 'border-box',
              borderRadius: 12,
              background: hexToRgba(el.chipColor ?? '#000000', el.chipOpacity ?? 0.4),
              textShadow: '0 2px 10px rgba(0,0,0,0.5)',
            }}
          >
            <div style={{ fontSize: valueFontSize, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1 }}>
              {stat.value}
              {stat.unit && <span style={{ fontSize: valueFontSize * 0.4, marginLeft: 3, opacity: 0.7, fontWeight: 500 }}>{stat.unit}</span>}
            </div>
            <div style={{ fontSize: labelFontSize, opacity: 0.75, marginTop: Math.max(2, labelFontSize * 0.3), textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
              {stat.label}
            </div>
          </div>
        )
      })}
    </>
  )
}
