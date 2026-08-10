'use client'

import { useState } from 'react'
import type { CustomModeConfig, ElementType, CanvasElement, FontId, CardFormat } from '@/lib/types'
import { ELEMENT_ORDER, ELEMENT_LABELS, createDefaultElement, isStatElement } from '@/lib/canvas-elements'
import { FONT_ORDER, FONTS } from '@/lib/fonts'
import { Label, Toggle } from './ui'
import {
  listCustomTemplates,
  saveCustomTemplate,
  deleteCustomTemplate,
  getCustomTemplate,
  type SavedCustomTemplate,
} from '@/lib/custom-templates'

interface Props {
  config: CustomModeConfig
  onChange: (config: CustomModeConfig) => void
  hasRoute: boolean
  renderableTypes: Set<ElementType>
  selectedId: string | null
  onSelect: (id: string | null) => void
  format: CardFormat
}

export default function CustomControls({ config, onChange, renderableTypes, selectedId, onSelect, format }: Props) {
  const selected = config.elements.find((el) => el.id === selectedId) ?? null

  const [templates, setTemplates] = useState<SavedCustomTemplate[]>(() => listCustomTemplates())

  function handleSave() {
    const name = window.prompt('Name this template:')
    if (!name) return
    saveCustomTemplate(name, format, config.elements)
    setTemplates(listCustomTemplates())
  }

  function handleLoad(id: string) {
    const tpl = getCustomTemplate(id)
    if (!tpl) return
    onChange({ elements: tpl.elements })
    onSelect(null)
  }

  function handleDelete(id: string) {
    deleteCustomTemplate(id)
    setTemplates(listCustomTemplates())
  }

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
            const active = isOn(type)
            const noData = !renderableTypes.has(type)
            // Only block *adding* a type with no data; an already-present element must stay removable.
            const disabled = noData && !active
            const title = disabled
              ? type === 'route'
                ? 'This activity has no GPS route data'
                : type === 'splits'
                  ? 'This activity has no lap/split data'
                  : 'This activity has no data for this stat'
              : undefined
            return (
              <div key={type} className="flex items-center justify-between" title={title}>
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

      <section className="flex flex-col gap-2 pt-3 border-t border-white/10">
        <Label>My Templates</Label>
        <button
          onClick={handleSave}
          className="w-full py-1.5 rounded-lg text-xs font-semibold border border-white/10 text-white/60 hover:border-white/30 transition-all"
        >
          Save current layout as template
        </button>
        {templates.length > 0 && (
          <div className="flex flex-col gap-1.5 mt-1">
            {templates.map((t) => (
              <div key={t.id} className="flex items-center gap-2">
                <button
                  onClick={() => handleLoad(t.id)}
                  className="flex-1 text-left text-xs text-white/70 hover:text-white truncate"
                >
                  {t.name}
                </button>
                <button
                  onClick={() => handleDelete(t.id)}
                  className="text-xs text-white/30 hover:text-red-400"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
