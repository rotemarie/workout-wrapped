import type { FontId } from './types'

export const FONT_ORDER: FontId[] = [
  'geistSans', 'robotoSlab', 'merriweather', 'shadowsIntoLight', 'indieFlower', 'oswald',
]

export const FONTS: Record<FontId, { label: string; cssVar: string }> = {
  geistSans: { label: 'Geist Sans', cssVar: 'var(--font-geist-sans)' },
  robotoSlab: { label: 'Roboto Slab', cssVar: 'var(--font-roboto-slab)' },
  merriweather: { label: 'Merriweather', cssVar: 'var(--font-merriweather)' },
  shadowsIntoLight: { label: 'Shadows Into Light', cssVar: 'var(--font-shadows-into-light)' },
  indieFlower: { label: 'Indie Flower', cssVar: 'var(--font-indie-flower)' },
  oswald: { label: 'Oswald', cssVar: 'var(--font-oswald)' },
}
