'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import type { WorkoutActivity } from '@/lib/types'

export default function StravaPage() {
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  async function handleFile(file: File) {
    const name = file.name.toLowerCase()
    if (!name.endsWith('.fit') && !name.endsWith('.gpx')) {
      setError('Please upload a .fit or .gpx file exported from Strava.')
      return
    }
    setLoading(true)
    setError(null)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await fetch('/api/strava/parse-export', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      const activity: WorkoutActivity = data
      // Store in localStorage so the editor can read it
      localStorage.setItem(`strava_import_activity_${activity.id}`, JSON.stringify(activity))
      router.push(`/editor?source=strava-import&id=${activity.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to parse file.')
    } finally {
      setLoading(false)
    }
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  return (
    <main className="min-h-screen bg-[#111] text-white flex flex-col items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="flex items-center gap-3 mb-8">
          <Link href="/" className="text-white/40 hover:text-white transition-colors text-sm">← Back</Link>
          <h1 className="text-xl font-black">Upload Strava Export</h1>
        </div>

        {/* Instructions */}
        <div className="mb-6 p-4 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-300 text-sm space-y-1.5">
          <p className="font-semibold text-orange-200">How to export from Strava:</p>
          <ol className="list-decimal list-inside space-y-1 text-orange-300/80">
            <li>Open the activity on strava.com</li>
            <li>Click the “···” menu → Export GPX (or Export Original for the raw .fit)</li>
            <li>Upload the downloaded file here</li>
          </ol>
          <p className="text-orange-300/60 pt-1">
            Want your whole history? Go to Settings → My Account → “Download or Delete Your Account” to get a free bulk export, then upload activities one at a time here.
          </p>
        </div>

        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`relative flex flex-col items-center justify-center gap-3 p-10 rounded-2xl border-2 border-dashed cursor-pointer transition-all ${
            dragging
              ? 'border-orange-500 bg-orange-500/10'
              : 'border-white/15 hover:border-white/30 bg-white/3 hover:bg-white/6'
          }`}
        >
          {loading ? (
            <>
              <div className="w-10 h-10 border-2 border-white/20 border-t-orange-500 rounded-full animate-spin" />
              <span className="text-white/60 text-sm">Parsing file…</span>
            </>
          ) : (
            <>
              <div className="text-4xl">📁</div>
              <div className="text-center">
                <p className="font-semibold text-sm">Drop your .fit or .gpx file here</p>
                <p className="text-white/40 text-xs mt-1">or click to browse</p>
              </div>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept=".fit,.gpx"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
            {error}
          </div>
        )}
      </div>
    </main>
  )
}
