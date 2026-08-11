'use client'

import type { WorkoutActivity, CardFormat, StickerElement, TemplateId } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import { TEMPLATES } from '@/lib/templates'

interface Props {
  activity: WorkoutActivity
  format: CardFormat
  stickers: StickerElement[]
  renderableIds: Set<TemplateId>
}

export default function StickerCanvasRenderer({ activity, format, stickers, renderableIds }: Props) {
  const { width, height } = CARD_SIZES[format]

  return (
    <>
      {stickers.map((s) => {
        if (!renderableIds.has(s.templateId)) return null
        const Template = TEMPLATES[s.templateId].component
        const stickerScale = s.widthPct / 100
        return (
          <div
            key={s.id}
            style={{
              position: 'absolute',
              left: `${s.xPct}%`,
              top: `${s.yPct}%`,
              width: `${s.widthPct}%`,
              height: `${s.widthPct}%`, // heightPct === widthPct: uniform scale of the card's own shape
              zIndex: s.zIndex,
              overflow: 'hidden',
              borderRadius: 8,
              boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
            }}
          >
            <div
              style={{
                width,
                height,
                transform: `scale(${stickerScale})`,
                transformOrigin: 'top left',
              }}
            >
              <Template activity={activity} format={format} />
            </div>
          </div>
        )
      })}
    </>
  )
}
