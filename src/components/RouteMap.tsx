'use client'

import { useMemo } from 'react'
import { normalizeLatlng, pointsToSvgPath, samplePoints } from '@/lib/route-utils'

interface Props {
  latlng: [number, number][]
  color?: string
  width?: number
  height?: number
}

export default function RouteMap({ latlng, color = '#FF6B35', width = 300, height = 180 }: Props) {
  const { path, startPt, endPt } = useMemo(() => {
    const sampled = samplePoints(latlng, 600)
    const points = normalizeLatlng(sampled, width, height)
    return {
      path: pointsToSvgPath(points),
      startPt: points[0],
      endPt: points[points.length - 1],
    }
  }, [latlng, width, height])

  if (!path) return null

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: '100%' }}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Glow effect */}
      <defs>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Shadow path */}
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.15}
      />

      {/* Main route */}
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.95}
      />

      {/* Start marker */}
      {startPt && (
        <circle cx={startPt.x} cy={startPt.y} r={5} fill={color} opacity={0.9} />
      )}

      {/* End marker */}
      {endPt && endPt !== startPt && (
        <>
          <circle cx={endPt.x} cy={endPt.y} r={5} fill="white" opacity={0.9} />
          <circle cx={endPt.x} cy={endPt.y} r={3} fill={color} opacity={0.9} />
        </>
      )}
    </svg>
  )
}
