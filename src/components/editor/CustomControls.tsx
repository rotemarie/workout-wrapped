'use client'

import type { CustomModeConfig, ElementType } from '@/lib/types'
import { ELEMENT_ORDER, ELEMENT_LABELS, createDefaultElement } from '@/lib/canvas-elements'
import { Label, Toggle } from './ui'

interface Props {
  config: CustomModeConfig
  onChange: (config: CustomModeConfig) => void
  hasRoute: boolean
}

export default function CustomControls({ config, onChange, hasRoute }: Props) {
  function isOn(type: ElementType) {
    return config.elements.some((el) => el.type === type)
  }

  function toggle(type: ElementType) {
    if (isOn(type)) {
      onChange({ elements: config.elements.filter((el) => el.type !== type) })
    } else {
      const el = createDefaultElement(type, config.elements.length)
      onChange({ elements: [...config.elements, el] })
    }
  }

  return (
    <div className="flex flex-col gap-5 text-sm">
      <section>
        <Label>Elements</Label>
        <div className="flex flex-col gap-2 mt-2">
          {ELEMENT_ORDER.map((type) => {
            const disabled = type === 'route' && !hasRoute
            return (
              <label
                key={type}
                className={`flex items-center justify-between ${disabled ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer group'}`}
              >
                <span className="text-white/70 group-hover:text-white transition-colors">{ELEMENT_LABELS[type]}</span>
                <Toggle checked={isOn(type)} onChange={() => !disabled && toggle(type)} />
              </label>
            )
          })}
        </div>
      </section>
    </div>
  )
}
