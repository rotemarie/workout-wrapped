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
}

export default function PresetControls({ stickers, onChange, hasRoute, hasSplits, hasPaceCurveData }: Props) {
  function isPlaced(id: TemplateId) {
    return stickers.some((s) => s.templateId === id)
  }

  function toggle(id: TemplateId) {
    if (isPlaced(id)) {
      onChange(stickers.filter((s) => s.templateId !== id))
    } else {
      onChange([...stickers, createDefaultSticker(id, stickers.length)])
    }
  }

  return (
    <section>
      <Label>Stickers</Label>
      <div className="grid grid-cols-2 gap-2 mt-2">
        {TEMPLATE_ORDER.map((id) => {
          const tpl = TEMPLATES[id]
          const needsRoute = id === 'handDrawnRoute' && !hasRoute
          const needsSplitsBar = id === 'splitsBar' && !hasSplits
          const needsPaceCurve = id === 'paceCurve' && !hasPaceCurveData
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
              onClick={() => !disabled && toggle(id)}
              disabled={disabled}
              title={title}
              className={`relative h-14 rounded-xl overflow-hidden border-2 flex items-center justify-center transition-all ${
                placed ? 'border-orange-500 scale-[1.02]' : 'border-transparent'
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
      <p className="mt-2 text-xs text-white/30">Tap a sticker to add it to the card.</p>
    </section>
  )
}
