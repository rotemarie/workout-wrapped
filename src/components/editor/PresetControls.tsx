'use client'

import type { StickerElement, TemplateId } from '@/lib/types'
import { TEMPLATES, TEMPLATE_ORDER } from '@/lib/templates'
import { createDefaultSticker } from '@/lib/sticker-utils'
import { Label } from './ui'

interface Props {
  stickers: StickerElement[]
  onChange: (stickers: StickerElement[]) => void
  hasRoute: boolean
  hasSplits: boolean
  hasPaceCurveData: boolean
  selectedId: string | null
  onSelect: (id: string | null) => void
}

export default function PresetControls({
  stickers,
  onChange,
  hasRoute,
  hasSplits,
  hasPaceCurveData,
  selectedId,
  onSelect,
}: Props) {
  const selected = stickers.find((s) => s.id === selectedId) ?? null

  function isPlaced(id: TemplateId) {
    return stickers.some((s) => s.templateId === id)
  }

  function handleSwatchClick(id: TemplateId, disabled: boolean) {
    if (isPlaced(id)) {
      onSelect(id)
      return
    }
    if (disabled) return
    const sticker = createDefaultSticker(id, stickers)
    onChange([...stickers, sticker])
    onSelect(sticker.id)
  }

  function removeSelected() {
    if (!selected) return
    onChange(stickers.filter((s) => s.id !== selected.id))
    onSelect(null)
  }

  function updateSelected(patch: Partial<StickerElement>) {
    if (!selected) return
    onChange(stickers.map((s) => (s.id === selected.id ? { ...s, ...patch } : s)))
  }

  function bringToFront() {
    if (!selected) return
    const maxZ = Math.max(0, ...stickers.map((s) => s.zIndex))
    updateSelected({ zIndex: maxZ + 1 })
  }

  function sendToBack() {
    if (!selected) return
    const minZ = Math.min(0, ...stickers.map((s) => s.zIndex))
    updateSelected({ zIndex: minZ - 1 })
  }

  return (
    <div className="flex flex-col gap-5 text-sm">
      <section>
        <Label>Stickers</Label>
        <div className="grid grid-cols-2 gap-2 mt-2">
          {TEMPLATE_ORDER.map((id) => {
            const tpl = TEMPLATES[id]
            const needsRoute = (id === 'handDrawnRoute' || id === 'airdropShareSheet') && !hasRoute
            const needsSplitsBar = (id === 'splitsBar' || id === 'photoBarChart') && !hasSplits
            const needsPaceCurve = (id === 'paceCurve' || id === 'paceCurveSmooth' || id === 'splitsBarSmooth' || id === 'squigglePaceLine') && !hasPaceCurveData
            const disabled = needsRoute || needsSplitsBar || needsPaceCurve
            const placed = isPlaced(id)
            const title = needsRoute
              ? 'This activity has no GPS route data'
              : needsSplitsBar || needsPaceCurve
                ? 'This activity has no lap/split data'
                : undefined
            return (
              <button
                key={id}
                onClick={() => handleSwatchClick(id, disabled)}
                disabled={disabled && !placed}
                title={title}
                className={`relative h-14 rounded-xl overflow-hidden border-2 flex items-center justify-center transition-all ${
                  placed && selectedId === id
                    ? 'border-orange-500 scale-[1.02]'
                    : placed
                      ? 'border-orange-500/50'
                      : 'border-transparent'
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
        <p className="mt-2 text-xs text-white/30">Tap a sticker to add it, drag it into place. Tap a placed one to select it.</p>
      </section>

      {selected && (
        <section className="flex flex-col gap-2 pt-3 border-t border-white/10">
          <Label>Selected: {TEMPLATES[selected.templateId].label}</Label>
          <div className="flex gap-2">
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
          <button
            onClick={removeSelected}
            className="w-full py-1.5 rounded-lg text-xs font-semibold border border-red-500/30 text-red-400 hover:border-red-500/60 transition-all"
          >
            Remove sticker
          </button>
        </section>
      )}
    </div>
  )
}
