import { NextRequest, NextResponse } from 'next/server'
import { exchangeStravaCode } from '@/lib/strava'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const error = searchParams.get('error')

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'

  if (error || !code) {
    return NextResponse.redirect(`${baseUrl}/?error=strava_denied`)
  }

  try {
    const tokenData = await exchangeStravaCode(code, baseUrl)

    const response = NextResponse.redirect(`${baseUrl}/activities`)

    const secure = process.env.NODE_ENV === 'production'

    response.cookies.set('strava_access_token', tokenData.access_token, {
      httpOnly: true,
      secure,
      maxAge: tokenData.expires_in,
      path: '/',
      sameSite: 'lax',
    })
    response.cookies.set('strava_refresh_token', tokenData.refresh_token, {
      httpOnly: true,
      secure,
      maxAge: 60 * 60 * 24 * 365,
      path: '/',
      sameSite: 'lax',
    })
    // Non-httpOnly so the client can read athlete name/photo
    response.cookies.set('strava_athlete', JSON.stringify({
      id: tokenData.athlete?.id,
      name: tokenData.athlete?.firstname,
      photo: tokenData.athlete?.profile_medium,
    }), {
      httpOnly: false,
      secure,
      maxAge: 60 * 60 * 24 * 365,
      path: '/',
      sameSite: 'lax',
    })

    return response
  } catch {
    return NextResponse.redirect(`${baseUrl}/?error=strava_error`)
  }
}
