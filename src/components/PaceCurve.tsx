'use client'

import { useMemo } from 'react'
import type { Split } from '@/lib/types'

interface Props {
  splits: Split[]
  width: number
  height: number
  color?: string
}

export default function PaceCurve({ splits, width, height, color = '#ffffff' }: Props) {
  const path = useMemo(() => {
    if (splits.length === 0) return ''
    const speeds = splits.map((s) => s.avgSpeed)
    const minSpeed = Math.min(...speeds)
    const maxSpeed = Math.max(...speeds)
    const range = maxSpeed - minSpeed
    const stepX = splits.length > 1 ? width / (splits.length - 1) : 0
    const padding = height * 0.1
    const points = splits.map((s, i) => {
      const norm = range > 0 ? (s.avgSpeed - minSpeed) / range : 0.5
      const x = splits.length > 1 ? i * stepX : width / 2
      const y = padding + (1 - norm) * (height - padding * 2)
      return `${x},${y}`
    })
    return `M ${points.join(' L ')}`
  }, [splits, width, height])

  if (!path) return null

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '100%' }} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="pace-curve-glow">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>
      <path d={path} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" filter="url(#pace-curve-glow)" />
    </svg>
  )
}
