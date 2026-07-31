'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getSportIcon, getSportLabel } from '@/lib/sport-utils'
import { formatDistance, formatTime } from '@/lib/format-stats'
import type { SportType } from '@/lib/types'

interface StravaActivity {
  id: number
  name: string
  sport_type: SportType
  start_date: string
  distance: number
  moving_time: number
  total_elevation_gain: number
  average_speed: number
}

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<StravaActivity[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/strava/activities')
      .then((r) => {
        if (r.status === 401) throw new Error('not_authenticated')
        if (!r.ok) throw new Error('fetch_failed')
        return r.json()
      })
      .then(setActivities)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <Screen>
        <div className="flex flex-col items-center gap-3 text-white/40">
          <div className="w-8 h-8 border-2 border-white/20 border-t-orange-500 rounded-full animate-spin" />
          <span className="text-sm">Loading activities…</span>
        </div>
      </Screen>
    )
  }

  if (error === 'not_authenticated') {
    return (
      <Screen>
        <div className="text-center">
          <p className="text-white/50 mb-4">Not connected to Strava.</p>
          <a href="/api/strava/auth" className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-bold text-sm transition-all">
            Connect Strava
          </a>
        </div>
      </Screen>
    )
  }

  if (error) {
    return (
      <Screen>
        <div className="text-center text-red-400">Failed to load activities. <Link href="/" className="underline">Go back</Link></div>
      </Screen>
    )
  }

  return (
    <main className="min-h-screen bg-[#111] text-white">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Link href="/" className="text-white/40 hover:text-white transition-colors text-sm">← Back</Link>
          <h1 className="text-xl font-black">Recent Activities</h1>
        </div>

        {activities.length === 0 && (
          <div className="text-center text-white/40 py-16">No activities found.</div>
        )}

        <div className="flex flex-col gap-3">
          {activities.map((a) => {
            const dist = formatDistance(a.distance)
            return (
              <Link
                key={a.id}
                href={`/editor?source=strava&id=${a.id}`}
                className="flex items-center gap-4 p-4 rounded-2xl border border-white/8 bg-white/4 hover:bg-white/8 hover:border-orange-500/40 transition-all group"
              >
                <div className="text-2xl w-10 text-center flex-shrink-0">
                  {getSportIcon(a.sport_type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate group-hover:text-orange-400 transition-colors">
                    {a.name}
                  </div>
                  <div className="text-white/40 text-xs mt-0.5">
                    {getSportLabel(a.sport_type)} ·{' '}
                    {new Date(a.start_date).toLocaleDateString('en-US', {
                      weekday: 'short', month: 'short', day: 'numeric',
                    })}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="font-bold text-sm">
                    {dist.value} <span className="text-white/40 font-normal">{dist.unit}</span>
                  </div>
                  <div className="text-white/40 text-xs mt-0.5">
                    {formatTime(a.moving_time)}
                  </div>
                </div>
                <span className="text-white/20 group-hover:text-orange-500 transition-colors ml-1">→</span>
              </Link>
            )
          })}
        </div>
      </div>
    </main>
  )
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#111] flex items-center justify-center">
      {children}
    </main>
  )
}
