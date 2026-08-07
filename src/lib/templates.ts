import type { ComponentType } from 'react'
import type { TemplateId, TemplateProps } from './types'
import MinimalTemplate from '@/components/templates/MinimalTemplate'

export interface TemplateDefinition {
  id: TemplateId
  label: string
  previewSwatch: { background: string; color: string }
  component: ComponentType<TemplateProps>
}

export const TEMPLATES: Record<TemplateId, TemplateDefinition> = {
  minimal: {
    id: 'minimal',
    label: 'Minimal',
    previewSwatch: { background: '#1a1a1a', color: '#ffffff' },
    component: MinimalTemplate,
  },
}

export const TEMPLATE_ORDER: TemplateId[] = ['minimal']
