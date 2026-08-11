import type { StickerElement, TemplateId } from './types'
import { TEMPLATE_ORDER } from './templates'

const DEFAULT_WIDTH_PCT = 55
const STAGGER_STEP = 4

export function createDefaultSticker(templateId: TemplateId, stickers: StickerElement[]): StickerElement {
  const templateIndex = TEMPLATE_ORDER.indexOf(templateId)
  const stagger = templateIndex * STAGGER_STEP
  const maxZ = Math.max(0, ...stickers.map((s) => s.zIndex))
  return {
    id: templateId,
    templateId,
    xPct: 10 + stagger,
    yPct: 10 + stagger,
    widthPct: DEFAULT_WIDTH_PCT,
    zIndex: maxZ + 1,
  }
}
