'use client'

import { useRef } from 'react'
import type { EditorConfig } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import { TEMPLATES, TEMPLATE_ORDER } from '@/lib/templates'

interface Props {
  config: EditorConfig
  onChange: (config: EditorConfig) => void
  onExport: (transparent: boolean) => void
  exporting: boolean
  hasRoute: boolean
}

const STAT_LABELS = {
  distance: 'Distance',
  time: 'Time',
  pace: 'Pace / Speed',
  elevation: 'Elevation',
  heartRate: 'Heart Rate',
  calories: 'Calories',
  cadence: 'Cadence',
}

const FORMAT_LABELS = {
  story: 'Story (9:16)',
  square: 'Square (1:1)',
  post: 'Post (4:5)',
}

export default function EditorControls({ config, onChange, onExport, exporting, hasRoute }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)

  function set<K extends keyof EditorConfig>(key: K, value: EditorConfig[K]) {
    onChange({ ...config, [key]: value })
  }

  function toggleStat(key: keyof EditorConfig['showStats']) {
    onChange({ ...config, showStats: { ...config.showStats, [key]: !config.showStats[key] } })
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      onChange({ ...config, backgroundImage: ev.target?.result as string })
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="flex flex-col gap-5 text-sm">
      {/* Format */}
      <section>
        <Label>Format</Label>
        <div className="flex gap-2 mt-2">
          {(Object.keys(CARD_SIZES) as (keyof typeof CARD_SIZES)[]).map((f) => (
            <button
              key={f}
              onClick={() => set('format', f)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                config.format === f
                  ? 'bg-orange-500 border-orange-500 text-white'
                  : 'border-white/10 text-white/60 hover:border-white/30'
              }`}
            >
              {FORMAT_LABELS[f]}
            </button>
          ))}
        </div>
      </section>

      {/* Template gallery */}
      <section>
        <Label>Template</Label>
        <div className="grid grid-cols-2 gap-2 mt-2">
          {TEMPLATE_ORDER.map((id) => {
            const tpl = TEMPLATES[id]
            const disabled = id === 'handDrawnRoute' && !hasRoute
            return (
              <button
                key={id}
                onClick={() => !disabled && set('templateId', id)}
                disabled={disabled}
                title={disabled ? 'This activity has no GPS route data' : undefined}
                className={`relative h-14 rounded-xl overflow-hidden border-2 flex items-center justify-center transition-all ${
                  config.templateId === id ? 'border-orange-500 scale-[1.02]' : 'border-transparent'
                } ${disabled ? 'opacity-30 cursor-not-allowed' : ''}`}
                style={{ background: tpl.previewSwatch.background }}
              >
                <span className="text-[11px] font-bold" style={{ color: tpl.previewSwatch.color }}>
                  {tpl.label}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Background */}
      <section>
        <Label>Background</Label>
        <div className="flex gap-2 mt-2">
          <button
            onClick={() => fileRef.current?.click()}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              config.backgroundImage
                ? 'bg-orange-500 border-orange-500 text-white'
                : 'border-white/10 text-white/60 hover:border-white/30'
            }`}
          >
            {config.backgroundImage ? 'Change Photo' : 'Upload Photo'}
          </button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
        {config.backgroundImage ? (
          <button
            onClick={() => set('backgroundImage', undefined)}
            className="mt-1.5 text-xs text-white/40 hover:text-white/70 transition-colors"
          >
            Remove photo (back to transparent)
          </button>
        ) : (
          <p className="mt-1.5 text-xs text-white/30">
            Transparent by default — upload a photo to preview it composited.
          </p>
        )}
      </section>

      {/* Stats (Minimal only) */}
      {config.templateId === 'minimal' && (
        <section>
          <Label>Stats to Show</Label>
          <div className="flex flex-col gap-2 mt-2">
            {(Object.keys(STAT_LABELS) as (keyof typeof STAT_LABELS)[]).map((key) => (
              <label key={key} className="flex items-center justify-between cursor-pointer group">
                <span className="text-white/70 group-hover:text-white transition-colors">{STAT_LABELS[key]}</span>
                <Toggle checked={config.showStats[key]} onChange={() => toggleStat(key)} />
              </label>
            ))}
          </div>
        </section>
      )}

      {/* Display (Minimal only) */}
      {config.templateId === 'minimal' && (
        <section>
          <Label>Display</Label>
          <div className="flex flex-col gap-2 mt-2">
            <label className="flex items-center justify-between cursor-pointer group">
              <span className="text-white/70 group-hover:text-white transition-colors">Route Map</span>
              <Toggle checked={config.showRoute} onChange={() => set('showRoute', !config.showRoute)} />
            </label>
            <label className="flex items-center justify-between cursor-pointer group">
              <span className="text-white/70 group-hover:text-white transition-colors">Activity Name</span>
              <Toggle checked={config.showName} onChange={() => set('showName', !config.showName)} />
            </label>
          </div>
        </section>
      )}

      {/* Export */}
      <section className="flex flex-col gap-2 pt-2 border-t border-white/10">
        <button
          onClick={() => onExport(false)}
          disabled={exporting || !config.backgroundImage}
          title={!config.backgroundImage ? 'Upload a photo first to export a composited JPG' : undefined}
          className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-bold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {exporting ? 'Exporting…' : 'Download JPG (with your photo)'}
        </button>
        <button
          onClick={() => onExport(true)}
          disabled={exporting}
          className="w-full py-2.5 rounded-xl border border-white/20 hover:border-white/40 text-white/80 hover:text-white font-semibold text-sm transition-all disabled:opacity-50"
        >
          Download Transparent PNG
        </button>
        <p className="text-xs text-white/30 text-center leading-relaxed">
          Transparent PNG = overlay on your own content in TikTok / Instagram
        </p>
      </section>
    </div>
  )
}

function Label({ children }: { children: React.ReactNode }) {
  return <div className="text-xs font-semibold text-white/40 uppercase tracking-widest">{children}</div>
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`relative w-9 h-5 rounded-full transition-colors ${checked ? 'bg-orange-500' : 'bg-white/15'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : 'translate-x-0'}`}
      />
    </button>
  )
}
