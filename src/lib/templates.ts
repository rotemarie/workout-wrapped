import type { ComponentType } from 'react'
import type { TemplateId, TemplateProps } from './types'
import MinimalTemplate from '@/components/templates/MinimalTemplate'
import BoldHeadlineTemplate from '@/components/templates/BoldHeadlineTemplate'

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
  boldHeadline: {
    id: 'boldHeadline',
    label: 'Bold Headline',
    previewSwatch: { background: '#000000', color: '#ffffff' },
    component: BoldHeadlineTemplate,
  },
}

export const TEMPLATE_ORDER: TemplateId[] = ['minimal', 'boldHeadline']
