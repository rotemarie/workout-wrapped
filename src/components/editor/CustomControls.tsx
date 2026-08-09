'use client'

import type { CustomModeConfig, ElementType } from '@/lib/types'
import { ELEMENT_ORDER, ELEMENT_LABELS, createDefaultElement } from '@/lib/canvas-elements'
import { Label, Toggle } from './ui'

interface Props {
  config: CustomModeConfig
  onChange: (config: CustomModeConfig) => void
  hasRoute: boolean
  selectedId: string | null
  onSelect: (id: string | null) => void
}

export default function CustomControls({ config, onChange, hasRoute, selectedId, onSelect }: Props) {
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
    </div>
  )
}
