'use client'

import { forwardRef } from 'react'
import type { WorkoutActivity, EditorConfig, TemplateId } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import CanvasRenderer from './CanvasRenderer'
import StickerCanvasRenderer from './StickerCanvasRenderer'

export { CARD_SIZES }

interface Props {
  activity: WorkoutActivity
  config: EditorConfig
  stickerRenderableIds: Set<TemplateId>
}

const Card = forwardRef<HTMLDivElement, Props>(({ activity, config, stickerRenderableIds }, ref) => {
  const { format, backgroundImage, mode } = config
  const { width, height } = CARD_SIZES[format]

  const containerStyle: React.CSSProperties = {
    width,
    height,
    position: 'relative',
    overflow: 'hidden',
    flexShrink: 0,
  }

  if (backgroundImage) {
    containerStyle.backgroundImage = `url(${backgroundImage})`
    containerStyle.backgroundSize = 'cover'
    containerStyle.backgroundPosition = 'center'
  }

  return (
    <div ref={ref} id="stats-card" style={containerStyle}>
      {backgroundImage && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to bottom, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.65) 100%)',
          }}
        />
      )}
      <div style={{ position: 'relative', zIndex: 1, width: '100%', height: '100%' }}>
        {mode === 'preset' ? (
          <StickerCanvasRenderer
            activity={activity}
            format={format}
            stickers={config.preset.stickers}
            renderableIds={stickerRenderableIds}
          />
        ) : (
          <CanvasRenderer activity={activity} format={format} elements={config.custom.elements} />
        )}
      </div>
    </div>
  )
})

Card.displayName = 'Card'
export default Card
