'use client'

import { useRef } from 'react'
import type { EditorConfig } from '@/lib/types'
import { THEMES } from '@/lib/themes'
import { CARD_SIZES } from './StatsCard'

interface Props {
  config: EditorConfig
  onChange: (config: EditorConfig) => void
  onExport: (transparent: boolean) => void
  exporting: boolean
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

export default function EditorControls({ config, onChange, onExport, exporting }: Props) {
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
      onChange({ ...config, backgroundImage: ev.target?.result as string, transparentBg: false })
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

      {/* Theme */}
      <section>
        <Label>Theme</Label>
        <div className="grid grid-cols-3 gap-2 mt-2">
          {Object.values(THEMES).map((theme) => (
            <button
              key={theme.id}
              onClick={() => set('theme', theme)}
              className={`relative h-10 rounded-xl overflow-hidden border-2 transition-all ${
                config.theme.id === theme.id ? 'border-orange-500 scale-105' : 'border-transparent'
              }`}
              style={{ background: theme.background }}
              title={theme.name}
            >
              <span className="text-[9px] font-bold" style={{ color: theme.primaryText, textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}>
                {theme.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Background */}
      <section>
        <Label>Background</Label>
        <div className="flex gap-2 mt-2">
          <button
            onClick={() => onChange({ ...config, backgroundImage: undefined, transparentBg: false })}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              !config.backgroundImage && !config.transparentBg
                ? 'bg-orange-500 border-orange-500 text-white'
                : 'border-white/10 text-white/60 hover:border-white/30'
            }`}
          >
            Theme
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              config.backgroundImage
                ? 'bg-orange-500 border-orange-500 text-white'
                : 'border-white/10 text-white/60 hover:border-white/30'
            }`}
          >
            {config.backgroundImage ? 'Change Image' : 'Upload Image'}
          </button>
          <button
            onClick={() => onChange({ ...config, backgroundImage: undefined, transparentBg: true })}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              config.transparentBg
                ? 'bg-orange-500 border-orange-500 text-white'
                : 'border-white/10 text-white/60 hover:border-white/30'
            }`}
          >
            Transparent
          </button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
        {config.backgroundImage && (
          <button
            onClick={() => set('backgroundImage', undefined)}
            className="mt-1.5 text-xs text-white/40 hover:text-white/70 transition-colors"
          >
            Remove image
          </button>
        )}
      </section>

      {/* Stats */}
      <section>
        <Label>Stats to Show</Label>
        <div className="flex flex-col gap-2 mt-2">
          {(Object.keys(STAT_LABELS) as (keyof typeof STAT_LABELS)[]).map((key) => (
            <label key={key} className="flex items-center justify-between cursor-pointer group">
              <span className="text-white/70 group-hover:text-white transition-colors">
                {STAT_LABELS[key]}
              </span>
              <Toggle
                checked={config.showStats[key]}
                onChange={() => toggleStat(key)}
              />
            </label>
          ))}
        </div>
      </section>

      {/* Display */}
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

      {/* Export */}
      <section className="flex flex-col gap-2 pt-2 border-t border-white/10">
        <button
          onClick={() => onExport(false)}
          disabled={exporting}
          className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-bold text-sm transition-all disabled:opacity-50"
        >
          {exporting ? 'Exporting…' : config.backgroundImage ? 'Download with Background (JPG)' : 'Download JPG'}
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
