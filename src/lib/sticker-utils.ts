import type { StickerElement, TemplateId } from './types'
import { TEMPLATE_ORDER } from './templates'

const DEFAULT_WIDTH_PCT = 55
const STAGGER_STEP = 4
const STAGGER_CYCLE = 8

export function createDefaultSticker(templateId: TemplateId, stickers: StickerElement[]): StickerElement {
  const templateIndex = TEMPLATE_ORDER.indexOf(templateId)
  const stagger = (templateIndex % STAGGER_CYCLE) * STAGGER_STEP
  const maxZ = Math.max(0, ...stickers.map((s) => s.zIndex))
  const maxOffset = 100 - DEFAULT_WIDTH_PCT
  return {
    id: templateId,
    templateId,
    xPct: Math.min(10 + stagger, maxOffset),
    yPct: Math.min(10 + stagger, maxOffset),
    widthPct: DEFAULT_WIDTH_PCT,
    zIndex: maxZ + 1,
  }
}
