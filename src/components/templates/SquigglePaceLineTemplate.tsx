'use client'

import { useMemo } from 'react'
import type { TemplateProps } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import { getPaceExtremes, filterUsableSplits } from '@/lib/splits-utils'

const SCRIM = 'radial-gradient(circle at 50% 40%, rgba(30,30,30,0.55), rgba(5,5,5,0.75))'

export default function SquigglePaceLineTemplate({ activity, format }: TemplateProps) {
  const { width } = CARD_SIZES[format]
  const usable = filterUsableSplits(activity.splits ?? [])
  const extremes = getPaceExtremes(usable, activity.sportType, activity.avgSpeed)
  const chartH = format === 'story' ? 220 : 160
  const chartW = width - 48

  const path = useMemo(() => {
    if (usable.length < 2) return ''
    const speeds = usable.map((s) => s.avgSpeed)
    const minSpeed = Math.min(...speeds)
    const maxSpeed = Math.max(...speeds)
    const range = maxSpeed - minSpeed
    const stepX = chartW / (usable.length - 1)
    const padding = chartH * 0.12
    const points = usable.map((s, i) => {
      const norm = range > 0 ? (s.avgSpeed - minSpeed) / range : 0.5
      const x = i * stepX
      const y = padding + (1 - norm) * (chartH - padding * 2)
      return { x, y }
    })
    // Sharp step-line zigzag: each point connects via a mid-x vertical jump,
    // producing an exaggerated waveform distinct from PaceCurve's straight/smooth modes.
    let d = `M ${points[0].x},${points[0].y}`
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1]
      const curr = points[i]
      const midX = (prev.x + curr.x) / 2
      d += ` L ${midX},${prev.y} L ${midX},${curr.y} L ${curr.x},${curr.y}`
    }
    return d
  }, [usable, chartW, chartH])

  if (!extremes || usable.length < 2) return null

  return (
    <div style={{ height: '100%', background: SCRIM, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div style={{ width: '100%', height: chartH, position: 'relative' }}>
        <svg viewBox={`0 0 ${chartW} ${chartH}`} style={{ width: '100%', height: '100%' }}>
          <path d={path} fill="none" stroke="#ffffff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 14, color: '#fff', fontWeight: 700, textShadow: '0 2px 8px rgba(0,0,0,0.6)' }}>
        <span>min. {extremes.slowestLabel}</span>
        <span>max. {extremes.fastestLabel}</span>
      </div>
    </div>
  )
}
