'use client'

import type { TemplateProps } from '@/lib/types'
import { computeSplitBars } from '@/lib/splits-utils'

const MAX_ROWS = 7

export default function SplitsBarTemplate({ activity, format }: TemplateProps) {
  const splits = activity.splits ?? []
  const bars = computeSplitBars(splits, activity.sportType, MAX_ROWS)

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '0 28px',
        boxSizing: 'border-box',
        fontFamily: 'var(--font-oswald)',
        color: '#ffffff',
      }}
    >
      <div
        style={{
          fontSize: format === 'story' ? 14 : 12,
          fontWeight: 700,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          opacity: 0.75,
          marginBottom: 14,
          textShadow: '0 2px 10px rgba(0,0,0,0.5)',
        }}
      >
        Splits
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {bars.map((bar) => (
          <div key={bar.index} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 15, fontWeight: 700, width: 20, flexShrink: 0, textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
              {bar.index}
            </span>
            <span style={{ fontSize: 15, fontWeight: 600, width: 66, flexShrink: 0, textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
              {bar.paceLabel}
            </span>
            <div style={{ flex: 1, height: 10, borderRadius: 6, background: 'rgba(255,255,255,0.15)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${bar.widthPct}%`,
                  height: '100%',
                  borderRadius: 6,
                  background: bar.isFastest ? '#FF6B35' : '#ffffff',
                }}
              />
            </div>
            {bar.isFastest && (
              <span style={{ fontSize: 10, fontWeight: 700, color: '#FF6B35', letterSpacing: '0.06em', flexShrink: 0 }}>
                FASTEST
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
