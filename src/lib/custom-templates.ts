import type { CardFormat, CanvasElement } from './types'

export interface SavedCustomTemplate {
  id: string
  name: string
  format: CardFormat
  elements: CanvasElement[]
  createdAt: string
}

const STORAGE_KEY = 'custom_templates'

export function listCustomTemplates(): SavedCustomTemplate[] {
  if (typeof window === 'undefined') return []
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed as SavedCustomTemplate[]
  } catch {
    return []
  }
}

export function getCustomTemplate(id: string): SavedCustomTemplate | undefined {
  return listCustomTemplates().find((t) => t.id === id)
}

export function saveCustomTemplate(name: string, format: CardFormat, elements: CanvasElement[]): SavedCustomTemplate {
  const templates = listCustomTemplates()
  const template: SavedCustomTemplate = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    format,
    elements,
    createdAt: new Date().toISOString(),
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...templates, template]))
  return template
}

export function deleteCustomTemplate(id: string): void {
  const templates = listCustomTemplates().filter((t) => t.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates))
}
