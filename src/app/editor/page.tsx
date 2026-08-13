'use client'

import { useEffect, useRef, useState, useCallback, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import type { WorkoutActivity, EditorConfig, ElementType, TemplateId } from '@/lib/types'
import Card, { CARD_SIZES } from '@/components/Card'
import FormatPicker from '@/components/editor/FormatPicker'
import BackgroundControl from '@/components/editor/BackgroundControl'
import ExportControls from '@/components/editor/ExportControls'
import PresetControls from '@/components/editor/PresetControls'
import CustomControls from '@/components/editor/CustomControls'
import CanvasEditor from '@/components/CanvasEditor'
import StickerCanvasEditor from '@/components/StickerCanvasEditor'
import { TEMPLATE_ORDER } from '@/lib/templates'
import { createDefaultLayout, ELEMENT_ORDER, getStatValue } from '@/lib/canvas-elements'
import { countUsableSplits } from '@/lib/splits-utils'

const LOADING_CONFIG: EditorConfig = {
  mode: 'custom',
  format: 'story',
  custom: { elements: [] },
  preset: { stickers: [] },
}

function getDefaultConfig(activity: WorkoutActivity): EditorConfig {
  const hasRoute = !!activity.latlng?.length
  return {
    mode: 'custom',
    format: 'story',
    custom: { elements: createDefaultLayout(hasRoute) },
    preset: { stickers: [] },
  }
}

function EditorContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const source = searchParams.get('source')
  const id = searchParams.get('id')

  const [activity, setActivity] = useState<WorkoutActivity | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [config, setConfig] = useState<EditorConfig>(LOADING_CONFIG)
  const [exporting, setExporting] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [stickerSelectedId, setStickerSelectedId] = useState<string | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!source || !id) {
      setError('Missing activity parameters.')
      setLoading(false)
      return
    }

    function applyActivity(data: WorkoutActivity) {
      setActivity(data)
      setConfig(getDefaultConfig(data))
    }

    if (source === 'garmin') {
      const stored = localStorage.getItem(`garmin_activity_${id}`)
      if (!stored) {
        setError('Activity not found. Please re-upload your FIT file.')
        setLoading(false)
        return
      }
      applyActivity(JSON.parse(stored))
      setLoading(false)
    } else if (source === 'strava-import') {
      const stored = localStorage.getItem(`strava_import_activity_${id}`)
      if (!stored) {
        setError('Activity not found. Please re-upload your TCX file.')
        setLoading(false)
        return
      }
      applyActivity(JSON.parse(stored))
      setLoading(false)
    } else if (source === 'strava') {
      fetch(`/api/strava/activity/${id}`)
        .then((r) => {
          if (r.status === 401) throw new Error('not_authenticated')
          if (!r.ok) throw new Error('fetch_failed')
          return r.json()
        })
        .then((data) => {
          if (data.error) throw new Error(data.error)
          applyActivity(data)
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false))
    } else {
      setError('Unknown source.')
      setLoading(false)
    }
  }, [source, id])

  const handleExport = useCallback(async (transparent: boolean) => {
    if (!cardRef.current || !activity) return
    setExporting(true)
    try {
      const { toPng, toJpeg } = await import('html-to-image')
      const { width, height } = CARD_SIZES[config.format]

      const dataUrl = transparent
        ? await toPng(cardRef.current, {
            pixelRatio: 3,
            width,
            height,
            backgroundColor: undefined,
          })
        : await toJpeg(cardRef.current, {
            quality: 0.96,
            pixelRatio: 3,
            width,
            height,
          })

      const link = document.createElement('a')
      link.download = `workout-${activity.id}.${transparent ? 'png' : 'jpg'}`
      link.href = dataUrl
      link.click()
    } catch (e) {
      console.error('Export error:', e)
      alert('Export failed. Please try again.')
    } finally {
      setExporting(false)
    }
  }, [activity, config.format])

  if (loading) {
    return (
      <Screen>
        <div className="flex flex-col items-center gap-3 text-white/40">
          <div className="w-8 h-8 border-2 border-white/20 border-t-orange-500 rounded-full animate-spin" />
          <span className="text-sm">Loading activity…</span>
        </div>
      </Screen>
    )
  }

  if (error === 'not_authenticated') {
    return (
      <Screen>
        <div className="text-center">
          <p className="text-white/50 mb-4">Session expired. Please reconnect Strava.</p>
          <a href="/api/strava/auth" className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-bold text-sm transition-all">
            Reconnect Strava
          </a>
        </div>
      </Screen>
    )
  }

  if (error || !activity) {
    return (
      <Screen>
        <div className="text-center text-red-400 text-sm">
          {error ?? 'Activity not found.'}{' '}
          <Link href="/" className="underline text-white/60">Go back</Link>
        </div>
      </Screen>
    )
  }

  const { width, height } = CARD_SIZES[config.format]
  const maxPreviewH = 600
  const scale = Math.min(1, maxPreviewH / height, 380 / width)

  const hasRoute = !!activity?.latlng?.length
  const usableSplitCount = countUsableSplits(activity?.splits)
  const hasSplits = usableSplitCount > 0
  const hasPaceCurveData = usableSplitCount >= 2
  const renderableTypes: Set<ElementType> = new Set(
    ELEMENT_ORDER.filter((type) => {
      if (type === 'route') return hasRoute
      if (type === 'splits') return hasSplits
      if (type === 'nameDate') return true
      return getStatValue(type, activity) !== null
    })
  )
  const stickerRenderableIds: Set<TemplateId> = new Set(
    TEMPLATE_ORDER.filter((id) => {
      if (id === 'handDrawnRoute' || id === 'airdropShareSheet') return hasRoute
      if (id === 'splitsBar' || id === 'photoBarChart') return hasSplits
      if (id === 'paceCurve' || id === 'paceCurveSmooth' || id === 'splitsBarSmooth' || id === 'squigglePaceLine') return hasPaceCurveData
      return true
    })
  )

  return (
    <main className="h-screen bg-[#0e0e0e] text-white flex flex-col">
      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-white/8 flex-shrink-0">
        <Link
          href={source === 'strava' ? '/activities' : source === 'strava-import' ? '/strava' : '/garmin'}
          className="text-white/40 hover:text-white transition-colors text-sm"
        >
          ← Back
        </Link>
        <h1 className="font-bold truncate flex-1 text-sm">{activity.name}</h1>
      </div>

      {/* Main layout */}
      <div className="flex flex-col lg:flex-row flex-1 overflow-y-auto lg:overflow-hidden">
        {/* Preview */}
        <div className="flex-1 shrink-0 lg:shrink flex items-center justify-center p-6 bg-[#0e0e0e]"
          style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, #1a1a1a 0%, #0e0e0e 70%)' }}
        >
          {!config.backgroundImage && (
            <div
              className="absolute"
              style={{
                width: width * scale,
                height: height * scale,
                backgroundImage: 'linear-gradient(45deg, #333 25%, transparent 25%), linear-gradient(-45deg, #333 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #333 75%), linear-gradient(-45deg, transparent 75%, #333 75%)',
                backgroundSize: '16px 16px',
                backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                borderRadius: 12,
              }}
            />
          )}
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: 'center center',
              position: 'relative',
              borderRadius: 16,
              overflow: 'hidden',
              boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
            }}
          >
            <Card ref={cardRef} activity={activity} config={config} stickerRenderableIds={stickerRenderableIds} />
            {config.mode === 'custom' && (
              <CanvasEditor
                format={config.format}
                elements={config.custom.elements}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onChange={(elements) => setConfig({ ...config, custom: { elements } })}
                scale={scale}
                renderableTypes={renderableTypes}
              />
            )}
            {config.mode === 'preset' && (
              <StickerCanvasEditor
                format={config.format}
                stickers={config.preset.stickers}
                selectedId={stickerSelectedId}
                onSelect={setStickerSelectedId}
                onChange={(stickers) => setConfig({ ...config, preset: { stickers } })}
                scale={scale}
                renderableIds={stickerRenderableIds}
              />
            )}
          </div>
        </div>

        {/* Controls sidebar */}
        <div className="w-full lg:w-72 xl:w-80 bg-[#161616] border-t lg:border-t-0 lg:border-l border-white/8 overflow-y-auto p-5 flex flex-col gap-5 flex-shrink-0">
          <FormatPicker format={config.format} onChange={(format) => setConfig({ ...config, format })} />

          <div className="flex gap-2 p-1 bg-white/5 rounded-xl">
            <TabButton active={config.mode === 'custom'} onClick={() => setConfig({ ...config, mode: 'custom' })}>
              Custom
            </TabButton>
            <TabButton active={config.mode === 'preset'} onClick={() => setConfig({ ...config, mode: 'preset' })}>
              Presets
            </TabButton>
          </div>

          {config.mode === 'custom' ? (
            <CustomControls
              config={config.custom}
              onChange={(custom) => setConfig({ ...config, custom })}
              hasRoute={hasRoute}
              renderableTypes={renderableTypes}
              selectedId={selectedId}
              onSelect={setSelectedId}
              format={config.format}
            />
          ) : (
            <PresetControls
              stickers={config.preset.stickers}
              onChange={(stickers) => setConfig({ ...config, preset: { stickers } })}
              hasRoute={hasRoute}
              hasSplits={hasSplits}
              hasPaceCurveData={hasPaceCurveData}
              selectedId={stickerSelectedId}
              onSelect={setStickerSelectedId}
            />
          )}

          <BackgroundControl
            backgroundImage={config.backgroundImage}
            onChange={(backgroundImage) => setConfig({ ...config, backgroundImage })}
          />

          <ExportControls onExport={handleExport} exporting={exporting} hasBackgroundImage={!!config.backgroundImage} />
        </div>
      </div>
    </main>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
        active ? 'bg-orange-500 text-white' : 'text-white/50 hover:text-white'
      }`}
    >
      {children}
    </button>
  )
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#0e0e0e] flex items-center justify-center">
      {children}
    </main>
  )
}

export default function EditorPage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen bg-[#0e0e0e] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white/20 border-t-orange-500 rounded-full animate-spin" />
      </main>
    }>
      <EditorContent />
    </Suspense>
  )
}
