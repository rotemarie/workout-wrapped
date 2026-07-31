import type { EditorTheme } from './types'

export const THEMES: Record<string, EditorTheme> = {
  darkCarbon: {
    id: 'darkCarbon',
    name: 'Dark Carbon',
    background: 'linear-gradient(145deg, #1a1a1a 0%, #2a2a2a 100%)',
    primaryText: '#ffffff',
    secondaryText: 'rgba(255,255,255,0.55)',
    accent: '#FF6B35',
    cardBg: 'rgba(255,255,255,0.07)',
  },
  nightSky: {
    id: 'nightSky',
    name: 'Night Sky',
    background: 'linear-gradient(145deg, #0f0c29 0%, #302b63 60%, #24243e 100%)',
    primaryText: '#ffffff',
    secondaryText: 'rgba(255,255,255,0.55)',
    accent: '#8B78FF',
    cardBg: 'rgba(255,255,255,0.09)',
  },
  sunrise: {
    id: 'sunrise',
    name: 'Sunrise',
    background: 'linear-gradient(145deg, #e85d04 0%, #f48c06 100%)',
    primaryText: '#ffffff',
    secondaryText: 'rgba(255,255,255,0.75)',
    accent: '#ffffff',
    cardBg: 'rgba(0,0,0,0.18)',
  },
  forest: {
    id: 'forest',
    name: 'Forest',
    background: 'linear-gradient(145deg, #1b4332 0%, #2d6a4f 100%)',
    primaryText: '#ffffff',
    secondaryText: 'rgba(255,255,255,0.6)',
    accent: '#52b788',
    cardBg: 'rgba(255,255,255,0.09)',
  },
  ocean: {
    id: 'ocean',
    name: 'Ocean',
    background: 'linear-gradient(145deg, #03045e 0%, #0077b6 60%, #00b4d8 100%)',
    primaryText: '#ffffff',
    secondaryText: 'rgba(255,255,255,0.6)',
    accent: '#90e0ef',
    cardBg: 'rgba(255,255,255,0.1)',
  },
  minimal: {
    id: 'minimal',
    name: 'Minimal Light',
    background: '#f8f8f8',
    primaryText: '#111111',
    secondaryText: '#888888',
    accent: '#FF6B35',
    cardBg: '#eeeeee',
  },
}

export const DEFAULT_THEME = THEMES.darkCarbon
