'use client'

import { forwardRef } from 'react'
import type { WorkoutActivity, EditorConfig } from '@/lib/types'
import { CARD_SIZES } from '@/lib/types'
import { TEMPLATES } from '@/lib/templates'

export { CARD_SIZES }

interface Props {
  activity: WorkoutActivity
  config: EditorConfig
}

const Card = forwardRef<HTMLDivElement, Props>(({ activity, config }, ref) => {
  const { templateId, format, backgroundImage, showStats, showRoute, showName } = config
  const { width, height } = CARD_SIZES[format]
  const Template = TEMPLATES[templateId].component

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
        <Template activity={activity} format={format} showStats={showStats} showRoute={showRoute} showName={showName} />
      </div>
    </div>
  )
})

Card.displayName = 'Card'
export default Card
