import type { ComponentType } from 'react'
import type { TemplateId, TemplateProps } from './types'
import MinimalTemplate from '@/components/templates/MinimalTemplate'
import BoldHeadlineTemplate from '@/components/templates/BoldHeadlineTemplate'
import ReceiptTemplate from '@/components/templates/ReceiptTemplate'
import RetroLcdTemplate from '@/components/templates/RetroLcdTemplate'
import EditorialBannerTemplate from '@/components/templates/EditorialBannerTemplate'
import IosWidgetTemplate from '@/components/templates/IosWidgetTemplate'
import HandDrawnRouteTemplate from '@/components/templates/HandDrawnRouteTemplate'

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
  receipt: {
    id: 'receipt',
    label: 'Receipt',
    previewSwatch: { background: '#fdfdfa', color: '#1a1a1a' },
    component: ReceiptTemplate,
  },
  retroLcd: {
    id: 'retroLcd',
    label: 'Retro LCD',
    previewSwatch: { background: '#f4c430', color: '#1a1a1a' },
    component: RetroLcdTemplate,
  },
  editorialBanner: {
    id: 'editorialBanner',
    label: 'Editorial',
    previewSwatch: { background: '#c1440e', color: '#ffffff' },
    component: EditorialBannerTemplate,
  },
  iosWidget: {
    id: 'iosWidget',
    label: 'iOS Widget',
    previewSwatch: { background: '#141414', color: '#ffffff' },
    component: IosWidgetTemplate,
  },
  handDrawnRoute: {
    id: 'handDrawnRoute',
    label: 'Hand-drawn Route',
    previewSwatch: { background: '#2a2a2a', color: '#ffffff' },
    component: HandDrawnRouteTemplate,
  },
}

export const TEMPLATE_ORDER: TemplateId[] = ['minimal', 'boldHeadline', 'receipt', 'retroLcd', 'editorialBanner', 'iosWidget', 'handDrawnRoute']
