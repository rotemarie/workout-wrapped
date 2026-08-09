'use client'

import type { CustomModeConfig, ElementType, CanvasElement, FontId } from '@/lib/types'
import { ELEMENT_ORDER, ELEMENT_LABELS, createDefaultElement, isStatElement } from '@/lib/canvas-elements'
import { FONT_ORDER, FONTS } from '@/lib/fonts'
import { Label, Toggle } from './ui'

interface Props {
  config: CustomModeConfig
  onChange: (config: CustomModeConfig) => void
  hasRoute: boolean
  selectedId: string | null
  onSelect: (id: string | null) => void
}

export default function CustomControls({ config, onChange, hasRoute, selectedId, onSelect }: Props) {
  const selected = config.elements.find((el) => el.id === selectedId) ?? null

  function isOn(type: ElementType) {
    return config.elements.some((el) => el.type === type)
  }

  function toggle(type: ElementType) {
    if (isOn(type)) {
      onChange({ elements: config.elements.filter((el) => el.type !== type) })
      if (selectedId === type) onSelect(null)
    } else {
      const el = createDefaultElement(type, config.elements.length)
      onChange({ elements: [...config.elements, el] })
      onSelect(el.id)
    }
  }

  function updateSelected(patch: Partial<CanvasElement>) {
    if (!selected) return
    onChange({
      elements: config.elements.map((el) => (el.id === selected.id ? { ...el, ...patch } : el)),
    })
  }

  function bringToFront() {
    if (!selected) return
    const maxZ = Math.max(0, ...config.elements.map((el) => el.zIndex))
    updateSelected({ zIndex: maxZ + 1 })
  }

  function sendToBack() {
    if (!selected) return
    const minZ = Math.min(0, ...config.elements.map((el) => el.zIndex))
    updateSelected({ zIndex: minZ - 1 })
  }

  return (
    <div className="flex flex-col gap-5 text-sm">
      <section>
        <Label>Elements</Label>
        <div className="flex flex-col gap-2 mt-2">
          {ELEMENT_ORDER.map((type) => {
            const disabled = type === 'route' && !hasRoute
            const active = isOn(type)
            return (
              <div key={type} className="flex items-center justify-between">
                <button
                  onClick={() => active && onSelect(type)}
                  disabled={!active}
                  className={`text-left flex-1 text-sm ${disabled ? 'opacity-30 cursor-not-allowed' : ''} ${
                    !active ? 'text-white/40' : selectedId === type ? 'text-orange-400' : 'text-white/70 hover:text-white cursor-pointer'
                  }`}
                >
                  {ELEMENT_LABELS[type]}
                </button>
                <Toggle checked={active} onChange={() => !disabled && toggle(type)} />
              </div>
            )
          })}
        </div>
      </section>

      {selected && (
        <section className="flex flex-col gap-3 pt-3 border-t border-white/10">
          <Label>Style: {ELEMENT_LABELS[selected.type]}</Label>

          <div>
            <span className="text-xs text-white/50">Font</span>
            <select
              value={selected.font}
              onChange={(e) => updateSelected({ font: e.target.value as FontId })}
              className="w-full mt-1 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white"
            >
              {FONT_ORDER.map((id) => (
                <option key={id} value={id} className="bg-[#161616]">
                  {FONTS[id].label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-white/50">Text color</span>
            <input
              type="color"
              value={selected.color}
              onChange={(e) => updateSelected({ color: e.target.value })}
              className="w-8 h-8 rounded border border-white/10 bg-transparent cursor-pointer"
            />
          </div>

          {isStatElement(selected.type) && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs text-white/50">Chip color</span>
                <input
                  type="color"
                  value={selected.chipColor ?? '#000000'}
                  onChange={(e) => updateSelected({ chipColor: e.target.value })}
                  className="w-8 h-8 rounded border border-white/10 bg-transparent cursor-pointer"
                />
              </div>
              <div>
                <span className="text-xs text-white/50">Chip opacity</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={selected.chipOpacity ?? 0.4}
                  onChange={(e) => updateSelected({ chipOpacity: Number(e.target.value) })}
                  className="w-full mt-1"
                />
              </div>
            </>
          )}

          <div className="flex gap-2 pt-1">
            <button
              onClick={bringToFront}
              className="flex-1 py-1.5 rounded-lg text-xs font-semibold border border-white/10 text-white/60 hover:border-white/30 transition-all"
            >
              Bring to front
            </button>
            <button
              onClick={sendToBack}
              className="flex-1 py-1.5 rounded-lg text-xs font-semibold border border-white/10 text-white/60 hover:border-white/30 transition-all"
            >
              Send to back
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
