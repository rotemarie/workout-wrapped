import { NextRequest, NextResponse } from 'next/server'
import { parseFitFile } from '@/lib/parse-fit'
import { parseGpxFile } from '@/lib/parse-gpx'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    const name = file.name.toLowerCase()

    if (name.endsWith('.fit')) {
      const buffer = Buffer.from(await file.arrayBuffer())
      const activity = await parseFitFile(buffer, 'strava')
      return NextResponse.json(activity)
    }

    if (name.endsWith('.gpx')) {
      const xml = await file.text()
      const activity = await parseGpxFile(xml, 'strava')
      return NextResponse.json(activity)
    }

    return NextResponse.json({ error: 'File must be a .fit or .gpx file' }, { status: 400 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: `Failed to parse file: ${message}` }, { status: 500 })
  }
}
