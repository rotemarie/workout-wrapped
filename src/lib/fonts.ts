import type { FontId } from './types'

export const FONT_ORDER: FontId[] = [
  'geistSans', 'geistMono', 'anton', 'spaceMono', 'playfair', 'caveat', 'bebasNeue', 'oswald',
]

export const FONTS: Record<FontId, { label: string; cssVar: string }> = {
  geistSans: { label: 'Geist Sans', cssVar: 'var(--font-geist-sans)' },
  geistMono: { label: 'Geist Mono', cssVar: 'var(--font-geist-mono)' },
  anton: { label: 'Anton', cssVar: 'var(--font-anton)' },
  spaceMono: { label: 'Space Mono', cssVar: 'var(--font-space-mono)' },
  playfair: { label: 'Playfair Display', cssVar: 'var(--font-playfair)' },
  caveat: { label: 'Caveat', cssVar: 'var(--font-caveat)' },
  bebasNeue: { label: 'Bebas Neue', cssVar: 'var(--font-bebas-neue)' },
  oswald: { label: 'Oswald', cssVar: 'var(--font-oswald)' },
}
