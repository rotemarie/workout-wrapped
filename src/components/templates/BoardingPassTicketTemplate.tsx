'use client'

import type { TemplateProps } from '@/lib/types'
import { formatDistance } from '@/lib/format-stats'
import { getSportCode } from '@/lib/sport-utils'
import { getPaceTier } from '@/lib/pace-tier'

export default function BoardingPassTicketTemplate({ activity, format }: TemplateProps) {
  const dist = formatDistance(activity.distance)
  const start = new Date(activity.startDate)
  const end = new Date(start.getTime() + activity.movingTime * 1000)
  const dateLabel = start.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })
  const gate = `G${Math.round(activity.totalElevationGain) % 10}`
  const boardLabel = start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  const departLabel = end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  const flightNumber = `${getSportCode(activity.sportType)}${Math.round(activity.distance / 100)}`
  const seat = `${Math.round(activity.totalElevationGain)}m`
  const cls = getPaceTier(activity)
  const distCode = `${dist.value}${dist.unit.charAt(0).toUpperCase()}`

  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div
        style={{
          width: '100%',
          background: '#4A7FD6',
          borderRadius: 12,
          padding: '16px 18px',
          color: '#fff',
          boxShadow: '0 14px 36px rgba(0,0,0,0.4)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 12, height: 12, background: '#fff' }} />
            <span style={{ fontWeight: 800, fontSize: 13, letterSpacing: '0.06em' }}>WRAPPED</span>
          </div>
          <div style={{ textAlign: 'right', fontSize: 10 }}>
            <div style={{ opacity: 0.75 }}>DATE <b>{dateLabel}</b></div>
            <div style={{ opacity: 0.75 }}>GATE <b>{gate}</b></div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 }}>
          <div>
            <div style={{ fontSize: 9, opacity: 0.7 }}>FROM</div>
            <div style={{ fontSize: format === 'story' ? 26 : 22, fontWeight: 800 }}>{getSportCode(activity.sportType)}</div>
          </div>
          <span style={{ fontSize: 18, opacity: 0.8 }}>✈</span>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 9, opacity: 0.7 }}>TO</div>
            <div style={{ fontSize: format === 'story' ? 26 : 22, fontWeight: 800 }}>{distCode}</div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, fontSize: 9, opacity: 0.85 }}>
          <div>
            <div style={{ opacity: 0.6 }}>FLIGHT NUMBER</div>
            <div style={{ fontWeight: 700, fontSize: 11 }}>{flightNumber}</div>
          </div>
          <div>
            <div style={{ opacity: 0.6 }}>BOARD</div>
            <div style={{ fontWeight: 700, fontSize: 11 }}>{boardLabel}</div>
          </div>
          <div>
            <div style={{ opacity: 0.6 }}>DEPART</div>
            <div style={{ fontWeight: 700, fontSize: 11 }}>{departLabel}</div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 9, opacity: 0.85 }}>
          <div>
            <div style={{ opacity: 0.6 }}>PASSENGER</div>
            <div style={{ fontWeight: 700, fontSize: 11 }}>
              {activity.name.length > 16 ? `${activity.name.slice(0, 15)}…` : activity.name}
            </div>
          </div>
          <div>
            <div style={{ opacity: 0.6 }}>SEAT</div>
            <div style={{ fontWeight: 700, fontSize: 11 }}>{seat}</div>
          </div>
          <div>
            <div style={{ opacity: 0.6 }}>CLASS</div>
            <div style={{ fontWeight: 700, fontSize: 11 }}>{cls}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
