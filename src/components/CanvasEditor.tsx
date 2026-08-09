'use client'

import { Rnd } from 'react-rnd'
import type { CanvasElement, CardFormat, ElementType } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import { ELEMENT_LABELS } from '@/lib/canvas-elements'

interface Props {
  format: CardFormat
  elements: CanvasElement[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onChange: (elements: CanvasElement[]) => void
  scale: number
  renderableTypes: Set<ElementType>
}

export default function CanvasEditor({ format, elements, selectedId, onSelect, onChange, scale, renderableTypes }: Props) {
  const { width, height } = CARD_SIZES[format]

  function updateElement(id: string, patch: Partial<CanvasElement>) {
    onChange(elements.map((el) => (el.id === id ? { ...el, ...patch } : el)))
  }

  return (
    <div
      style={{ position: 'absolute', top: 0, left: 0, width, height, zIndex: 2, isolation: 'isolate' as const }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onSelect(null)
      }}
    >
      {elements.map((el) => {
        if (!renderableTypes.has(el.type)) return null
        const isSelected = el.id === selectedId
        return (
          <Rnd
            key={el.id}
            scale={scale}
            bounds="parent"
            size={{ width: (el.widthPct / 100) * width, height: (el.heightPct / 100) * height }}
            position={{ x: (el.xPct / 100) * width, y: (el.yPct / 100) * height }}
            style={{ zIndex: el.zIndex }}
            onDragStart={() => onSelect(el.id)}
            onResizeStart={() => onSelect(el.id)}
            onDragStop={(_e, d) => {
              updateElement(el.id, {
                xPct: (d.x / width) * 100,
                yPct: (d.y / height) * 100,
              })
            }}
            onResizeStop={(_e, _dir, ref, _delta, position) => {
              updateElement(el.id, {
                widthPct: (ref.offsetWidth / width) * 100,
                heightPct: (ref.offsetHeight / height) * 100,
                xPct: (position.x / width) * 100,
                yPct: (position.y / height) * 100,
              })
            }}
          >
            <div
              onClick={(e) => {
                e.stopPropagation()
                onSelect(el.id)
              }}
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                boxSizing: 'border-box',
                border: isSelected ? '2px solid #FF6B35' : '1px dashed rgba(255,255,255,0.35)',
                borderRadius: 4,
                cursor: 'move',
              }}
            >
              {isSelected && (
                <span
                  style={{
                    position: 'absolute',
                    top: -20,
                    left: 0,
                    fontSize: 10,
                    fontWeight: 700,
                    color: '#FF6B35',
                    background: '#0e0e0e',
                    padding: '2px 6px',
                    borderRadius: 4,
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                  }}
                >
                  {ELEMENT_LABELS[el.type]}
                </span>
              )}
            </div>
          </Rnd>
        )
      })}
    </div>
  )
}
