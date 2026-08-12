'use client'

import { useMemo } from 'react'
import type { Split } from '@/lib/types'

interface Props {
  splits: Split[]
  width: number
  height: number
  color?: string
  smooth?: boolean
  filled?: boolean
}

interface Point {
  x: number
  y: number
}

function buildStraightPath(points: Point[]): string {
  return `M ${points.map((p) => `${p.x},${p.y}`).join(' L ')}`
}

// Catmull-Rom to cubic-bezier conversion (uniform parameterization, tension 1/6).
// Endpoints are clamped by reusing the nearest interior point as the missing neighbor.
function buildSmoothPath(points: Point[]): string {
  if (points.length < 2) return ''
  if (points.length === 2) {
    return `M ${points[0].x},${points[0].y} L ${points[1].x},${points[1].y}`
  }
  let d = `M ${points[0].x},${points[0].y}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2 < points.length ? i + 2 : points.length - 1]
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`
  }
  return d
}

export default function PaceCurve({ splits, width, height, color = '#ffffff', smooth = false, filled = false }: Props) {
  const points = useMemo<Point[]>(() => {
    if (splits.length === 0) return []
    const speeds = splits.map((s) => s.avgSpeed)
    const minSpeed = Math.min(...speeds)
    const maxSpeed = Math.max(...speeds)
    const range = maxSpeed - minSpeed
    const stepX = splits.length > 1 ? width / (splits.length - 1) : 0
    const padding = height * 0.1
    return splits.map((s, i) => {
      const norm = range > 0 ? (s.avgSpeed - minSpeed) / range : 0.5
      const x = splits.length > 1 ? i * stepX : width / 2
      const y = padding + (1 - norm) * (height - padding * 2)
      return { x, y }
    })
  }, [splits, width, height])

  const linePath = useMemo(() => {
    if (points.length === 0) return ''
    return smooth ? buildSmoothPath(points) : buildStraightPath(points)
  }, [points, smooth])

  const fillPath = useMemo(() => {
    if (!filled || points.length === 0 || !linePath) return ''
    const first = points[0]
    const last = points[points.length - 1]
    return `${linePath} L ${last.x},${height} L ${first.x},${height} Z`
  }, [linePath, filled, points, height])

  if (!linePath) return null

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '100%' }} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="pace-curve-glow">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>
      {filled && fillPath && <path d={fillPath} fill={color} fillOpacity={0.15} stroke="none" />}
      <path d={linePath} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" filter="url(#pace-curve-glow)" />
    </svg>
  )
}
