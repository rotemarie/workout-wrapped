'use client'

import type { TemplateId } from '@/lib/types'
import { TEMPLATES, TEMPLATE_ORDER } from '@/lib/templates'
import { Label } from './ui'

interface Props {
  templateId: TemplateId
  onChange: (templateId: TemplateId) => void
  hasRoute: boolean
  hasSplits: boolean
  hasPaceCurveData: boolean
}

export default function PresetControls({ templateId, onChange, hasRoute, hasSplits, hasPaceCurveData }: Props) {
  return (
    <section>
      <Label>Template</Label>
      <div className="grid grid-cols-2 gap-2 mt-2">
        {TEMPLATE_ORDER.map((id) => {
          const tpl = TEMPLATES[id]
          const needsRoute = id === 'handDrawnRoute' && !hasRoute
          const needsSplitsBar = id === 'splitsBar' && !hasSplits
          const needsPaceCurve = id === 'paceCurve' && !hasPaceCurveData
          const disabled = needsRoute || needsSplitsBar || needsPaceCurve
          const title = needsRoute
            ? 'This activity has no GPS route data'
            : needsSplitsBar || needsPaceCurve
              ? 'This activity has no lap/split data'
              : undefined
          return (
            <button
              key={id}
              onClick={() => !disabled && onChange(id)}
              disabled={disabled}
              title={title}
              className={`relative h-14 rounded-xl overflow-hidden border-2 flex items-center justify-center transition-all ${
                templateId === id ? 'border-orange-500 scale-[1.02]' : 'border-transparent'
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
  )
}
