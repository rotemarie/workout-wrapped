'use client'

import type { TemplateProps } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import PaceCurve from '../PaceCurve'
import { filterUsableSplits } from '@/lib/splits-utils'

export default function SplitsBarSmoothTemplate({ activity, format }: TemplateProps) {
  const { width } = CARD_SIZES[format]
  const usable = filterUsableSplits(activity.splits ?? [])
  const curveH = format === 'story' ? 200 : 140

  if (usable.length < 2) return null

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
      <div style={{ width: '100%', height: curveH, position: 'relative' }}>
        <PaceCurve splits={usable} width={width - 56} height={curveH} color="#FF6B35" smooth filled />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginTop: 10, fontSize: 12, opacity: 0.6 }}>
        {usable.map((s) => (
          <span key={s.index}>{s.index}</span>
        ))}
      </div>
    </div>
  )
}
