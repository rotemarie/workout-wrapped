'use client'

import { Rnd } from 'react-rnd'
import type { StickerElement, CardFormat, TemplateId } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import { TEMPLATES } from '@/lib/templates'

interface Props {
  format: CardFormat
  stickers: StickerElement[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onChange: (stickers: StickerElement[]) => void
  scale: number
  renderableIds: Set<TemplateId>
}

export default function StickerCanvasEditor({ format, stickers, selectedId, onSelect, onChange, scale, renderableIds }: Props) {
  const { width, height } = CARD_SIZES[format]
  const aspectRatio = width / height

  function updateSticker(id: string, patch: Partial<StickerElement>) {
    onChange(stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  return (
    <div
      style={{ position: 'absolute', top: 0, left: 0, width, height, zIndex: 2, isolation: 'isolate' as const }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onSelect(null)
      }}
    >
      {stickers.map((s) => {
        if (!renderableIds.has(s.templateId)) return null
        const isSelected = s.id === selectedId
        const boxWidth = (s.widthPct / 100) * width
        const boxHeight = boxWidth / aspectRatio
        return (
          <Rnd
            key={s.id}
            scale={scale}
            bounds="parent"
            cancel=".sticker-remove-btn"
            lockAspectRatio={aspectRatio}
            size={{ width: boxWidth, height: boxHeight }}
            position={{ x: (s.xPct / 100) * width, y: (s.yPct / 100) * height }}
            style={{ zIndex: s.zIndex }}
            onDragStart={() => onSelect(s.id)}
            onResizeStart={() => onSelect(s.id)}
            onDragStop={(_e, d) => {
              updateSticker(s.id, {
                xPct: (d.x / width) * 100,
                yPct: (d.y / height) * 100,
              })
            }}
            onResizeStop={(_e, _dir, ref, _delta, position) => {
              updateSticker(s.id, {
                widthPct: (ref.offsetWidth / width) * 100,
                xPct: (position.x / width) * 100,
                yPct: (position.y / height) * 100,
              })
            }}
          >
            <div
              onClick={(e) => {
                e.stopPropagation()
                onSelect(s.id)
              }}
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                boxSizing: 'border-box',
                border: isSelected ? '2px solid #FF6B35' : '1px dashed rgba(255,255,255,0.35)',
                borderRadius: 8,
                cursor: 'move',
              }}
            >
              {isSelected && (
                <>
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
                    {TEMPLATES[s.templateId].label}
                  </span>
                  <button
                    type="button"
                    className="sticker-remove-btn"
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation()
                      onChange(stickers.filter((st) => st.id !== s.id))
                      onSelect(null)
                    }}
                    aria-label="Remove sticker"
                    style={{
                      position: 'absolute',
                      top: -10,
                      right: -10,
                      zIndex: 2, // must beat re-resizable's topRight handle (zIndex: 1), which occupies this exact spot
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: '#FF6B35',
                      color: '#ffffff',
                      border: '2px solid #0e0e0e',
                      fontSize: 13,
                      fontWeight: 700,
                      lineHeight: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    ×
                  </button>
                </>
              )}
            </div>
          </Rnd>
        )
      })}
    </div>
  )
}
