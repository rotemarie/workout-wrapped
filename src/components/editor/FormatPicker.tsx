'use client'

import type { CardFormat } from '@/lib/types'
import { CARD_SIZES, FORMAT_ORDER } from '@/lib/types'
import { Label } from './ui'

interface Props {
  format: CardFormat
  onChange: (format: CardFormat) => void
}

export default function FormatPicker({ format, onChange }: Props) {
  return (
    <section>
      <Label>Format</Label>
      <div className="flex gap-2 mt-2 overflow-x-auto pb-1">
        {FORMAT_ORDER.map((f) => (
          <button
            key={f}
            onClick={() => onChange(f)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-all ${
              format === f
                ? 'bg-orange-500 border-orange-500 text-white'
                : 'border-white/10 text-white/60 hover:border-white/30'
            }`}
          >
            {CARD_SIZES[f].label}
          </button>
        ))}
      </div>
    </section>
  )
}
