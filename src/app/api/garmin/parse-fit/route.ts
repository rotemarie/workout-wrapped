import { NextRequest, NextResponse } from 'next/server'
import { parseFitFile } from '@/lib/parse-fit'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    if (!file.name.toLowerCase().endsWith('.fit')) {
      return NextResponse.json({ error: 'File must be a .fit file' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const activity = await parseFitFile(buffer, 'garmin')

    return NextResponse.json(activity)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: `Failed to parse FIT file: ${message}` }, { status: 500 })
  }
}
