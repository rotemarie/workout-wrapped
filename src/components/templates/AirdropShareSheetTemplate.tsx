'use client'

import type { TemplateProps } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import RouteMap from '../RouteMap'

const SCRIM = 'radial-gradient(circle at 50% 40%, rgba(30,30,30,0.55), rgba(5,5,5,0.75))'

export default function AirdropShareSheetTemplate({ activity, format }: TemplateProps) {
  const { width } = CARD_SIZES[format]
  const hasRoute = activity.latlng && activity.latlng.length > 0

  if (!hasRoute) return null

  const mapWidth = width - 80
  const mapHeight = 120

  return (
    <div style={{ height: '100%', background: SCRIM, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: '#ffffff',
          borderRadius: 16,
          padding: '18px 20px',
          boxShadow: '0 16px 40px rgba(0,0,0,0.45)',
        }}
      >
        <div style={{ textAlign: 'center', fontWeight: 800, fontSize: format === 'story' ? 18 : 16, color: '#000' }}>WRAPPED</div>
        <div style={{ textAlign: 'center', fontSize: 13, color: '#555', marginTop: 4 }}>would like to share a run.</div>
        <div style={{ marginTop: 14, borderRadius: 10, overflow: 'hidden' }}>
          <RouteMap latlng={activity.latlng!} color="#4A90D9" width={mapWidth} height={mapHeight} />
        </div>
        <div style={{ display: 'flex', marginTop: 14, borderTop: '1px solid #eee' }}>
          <div style={{ flex: 1, textAlign: 'center', padding: '10px 0', color: '#666', fontSize: 15, borderRight: '1px solid #eee' }}>Decline</div>
          <div style={{ flex: 1, textAlign: 'center', padding: '10px 0', color: '#3897F0', fontWeight: 700, fontSize: 15 }}>Accept</div>
        </div>
      </div>
    </div>
  )
}
