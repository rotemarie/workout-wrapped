'use client'

import type { TemplateProps } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import PaceCurve from '../PaceCurve'
import { getPaceExtremes, filterUsableSplits } from '@/lib/splits-utils'

export default function PaceCurveSmoothTemplate({ activity, format }: TemplateProps) {
  const { width } = CARD_SIZES[format]
  const usable = filterUsableSplits(activity.splits ?? [])
  const extremes = getPaceExtremes(usable, activity.sportType, activity.avgSpeed)
  const curveH = format === 'story' ? 260 : 180

  if (!extremes || usable.length < 2) return null

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 24px',
        boxSizing: 'border-box',
        fontFamily: 'var(--font-caveat)',
        color: '#ffffff',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: format === 'story' ? 32 : 26, fontWeight: 700, textShadow: '0 3px 12px rgba(0,0,0,0.6)', marginBottom: 12 }}>
        Pace {extremes.avgLabel}
      </div>
      <div style={{ width: '100%', height: curveH, position: 'relative' }}>
        <PaceCurve splits={usable} width={width - 48} height={curveH} color="#ffffff" smooth />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginTop: 12, fontSize: 18 }}>
        <span style={{ textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>min. {extremes.slowestLabel}</span>
        <span style={{ textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>max. {extremes.fastestLabel}</span>
      </div>
    </div>
  )
}
