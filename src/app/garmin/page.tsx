'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import type { WorkoutActivity } from '@/lib/types'

export default function GarminPage() {
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  async function handleFile(file: File) {
    if (!file.name.toLowerCase().endsWith('.fit')) {
      setError('Please upload a .fit file exported from Garmin Connect.')
      return
    }
    setLoading(true)
    setError(null)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await fetch('/api/garmin/parse-fit', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      const activity: WorkoutActivity = data
      // Store in localStorage so the editor can read it
      localStorage.setItem(`garmin_activity_${activity.id}`, JSON.stringify(activity))
      router.push(`/editor?source=garmin&id=${activity.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to parse FIT file.')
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
          <h1 className="text-xl font-black">Upload Garmin FIT File</h1>
        </div>

        {/* Instructions */}
        <div className="mb-6 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-300 text-sm space-y-1.5">
          <p className="font-semibold text-blue-200">How to get a .fit file:</p>
          <ol className="list-decimal list-inside space-y-1 text-blue-300/80">
            <li>Easiest: from Strava, open the activity → the ••• menu → Export Original</li>
            <li>Or from Garmin Connect: open the activity and look for an export/download option</li>
            <li>Upload the downloaded .fit file here</li>
          </ol>
        </div>

        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`relative flex flex-col items-center justify-center gap-3 p-10 rounded-2xl border-2 border-dashed cursor-pointer transition-all ${
            dragging
              ? 'border-blue-500 bg-blue-500/10'
              : 'border-white/15 hover:border-white/30 bg-white/3 hover:bg-white/6'
          }`}
        >
          {loading ? (
            <>
              <div className="w-10 h-10 border-2 border-white/20 border-t-blue-500 rounded-full animate-spin" />
              <span className="text-white/60 text-sm">Parsing FIT file…</span>
            </>
          ) : (
            <>
              <div className="text-4xl">📁</div>
              <div className="text-center">
                <p className="font-semibold text-sm">Drop your .fit file here</p>
                <p className="text-white/40 text-xs mt-1">or click to browse</p>
              </div>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept=".fit"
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
