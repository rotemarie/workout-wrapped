'use client'

import type { TemplateProps } from '@/lib/types'
import { computeSplitBars } from '@/lib/splits-utils'

const SCRIM = 'radial-gradient(circle at 50% 40%, rgba(30,30,30,0.55), rgba(5,5,5,0.75))'
const MAX_BARS = 7

export default function PhotoBarChartTemplate({ activity, format }: TemplateProps) {
  const bars = computeSplitBars(activity.splits ?? [], activity.sportType, MAX_BARS)

  if (bars.length === 0) return null

  return (
    <div style={{ height: '100%', background: SCRIM, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: format === 'story' ? 10 : 8, padding: '24px 20px', boxSizing: 'border-box' }}>
      {bars.map((bar) => (
        <div key={bar.index} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, height: '100%', justifyContent: 'flex-end' }}>
          <span style={{ color: '#fff', fontSize: 11, fontWeight: 700, marginBottom: 6, textShadow: '0 2px 6px rgba(0,0,0,0.6)', whiteSpace: 'nowrap' }}>
            {bar.paceLabel}
          </span>
          <div
            style={{
              width: '100%',
              height: `${bar.widthPct}%`,
              borderRadius: '6px 6px 0 0',
              background: 'linear-gradient(to top, rgba(255,107,53,0.85), rgba(255,107,53,0.3))',
            }}
          />
        </div>
      ))}
    </div>
  )
}
