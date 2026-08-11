import type { StickerElement, TemplateId } from './types'

const DEFAULT_WIDTH_PCT = 55

export function createDefaultSticker(templateId: TemplateId, existingCount: number): StickerElement {
  const stagger = (existingCount % 5) * 4
  return {
    id: templateId,
    templateId,
    xPct: 10 + stagger,
    yPct: 10 + stagger,
    widthPct: DEFAULT_WIDTH_PCT,
    zIndex: existingCount + 1,
  }
}
