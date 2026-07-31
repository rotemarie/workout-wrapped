import { NextRequest, NextResponse } from 'next/server'
import { stravaFetch } from '@/lib/strava'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get('strava_access_token')?.value

  if (!accessToken) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  try {
    const activities = await stravaFetch('/athlete/activities?per_page=30', accessToken)
    return NextResponse.json(activities)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch activities' }, { status: 500 })
  }
}
