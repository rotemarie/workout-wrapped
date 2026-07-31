import { NextResponse } from 'next/server'
import { getStravaAuthUrl } from '@/lib/strava'

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
  const authUrl = getStravaAuthUrl(baseUrl)
  return NextResponse.redirect(authUrl)
}
