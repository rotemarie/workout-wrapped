import type { ComponentType } from 'react'
import type { TemplateId, TemplateProps } from './types'
import BoldHeadlineTemplate from '@/components/templates/BoldHeadlineTemplate'
import ReceiptTemplate from '@/components/templates/ReceiptTemplate'
import RetroLcdTemplate from '@/components/templates/RetroLcdTemplate'
import EditorialBannerTemplate from '@/components/templates/EditorialBannerTemplate'
import IosWidgetTemplate from '@/components/templates/IosWidgetTemplate'
import HandDrawnRouteTemplate from '@/components/templates/HandDrawnRouteTemplate'
import SplitsBarTemplate from '@/components/templates/SplitsBarTemplate'
import PaceCurveTemplate from '@/components/templates/PaceCurveTemplate'
import StreetSignTemplate from '@/components/templates/StreetSignTemplate'
import StreetNameSignTemplate from '@/components/templates/StreetNameSignTemplate'
import SubwayLineTemplate from '@/components/templates/SubwayLineTemplate'
import DepartureBoardTemplate from '@/components/templates/DepartureBoardTemplate'
import PaceCurveSmoothTemplate from '@/components/templates/PaceCurveSmoothTemplate'
import SplitsBarSmoothTemplate from '@/components/templates/SplitsBarSmoothTemplate'
import KudosHeartPillTemplate from '@/components/templates/KudosHeartPillTemplate'
import LuggageTagTicketTemplate from '@/components/templates/LuggageTagTicketTemplate'
import StatStepperWidgetTemplate from '@/components/templates/StatStepperWidgetTemplate'
import NutritionFactsLabelTemplate from '@/components/templates/NutritionFactsLabelTemplate'
import NativeAppCardTemplate from '@/components/templates/NativeAppCardTemplate'
import PressMastheadCardTemplate from '@/components/templates/PressMastheadCardTemplate'
import CalendarDayWidgetTemplate from '@/components/templates/CalendarDayWidgetTemplate'
import NotificationBannerTemplate from '@/components/templates/NotificationBannerTemplate'
import BoardingPassTicketTemplate from '@/components/templates/BoardingPassTicketTemplate'
import DigitalTimeWidgetTemplate from '@/components/templates/DigitalTimeWidgetTemplate'
import PollCardTemplate from '@/components/templates/PollCardTemplate'
import PillToolbarPinTemplate from '@/components/templates/PillToolbarPinTemplate'
import HalftoneHeadlineTemplate from '@/components/templates/HalftoneHeadlineTemplate'
import SubwayBadgeRowTemplate from '@/components/templates/SubwayBadgeRowTemplate'
import DinoEasterEggTemplate from '@/components/templates/DinoEasterEggTemplate'
import InstagramPostCardTemplate from '@/components/templates/InstagramPostCardTemplate'
import PhotoBarChartTemplate from '@/components/templates/PhotoBarChartTemplate'
import AirdropShareSheetTemplate from '@/components/templates/AirdropShareSheetTemplate'
import SquigglePaceLineTemplate from '@/components/templates/SquigglePaceLineTemplate'

export interface TemplateDefinition {
  id: TemplateId
  label: string
  previewSwatch: { background: string; color: string }
  component: ComponentType<TemplateProps>
}

export const TEMPLATES: Record<TemplateId, TemplateDefinition> = {
  boldHeadline: { id: 'boldHeadline', label: 'Bold Headline', previewSwatch: { background: '#000000', color: '#ffffff' }, component: BoldHeadlineTemplate },
  receipt: { id: 'receipt', label: 'Receipt', previewSwatch: { background: '#fdfdfa', color: '#1a1a1a' }, component: ReceiptTemplate },
  retroLcd: { id: 'retroLcd', label: 'Retro LCD', previewSwatch: { background: '#f4c430', color: '#1a1a1a' }, component: RetroLcdTemplate },
  editorialBanner: { id: 'editorialBanner', label: 'Editorial', previewSwatch: { background: '#c1440e', color: '#ffffff' }, component: EditorialBannerTemplate },
  iosWidget: { id: 'iosWidget', label: 'iOS Widget', previewSwatch: { background: '#141414', color: '#ffffff' }, component: IosWidgetTemplate },
  handDrawnRoute: { id: 'handDrawnRoute', label: 'Hand-drawn Route', previewSwatch: { background: '#2a2a2a', color: '#ffffff' }, component: HandDrawnRouteTemplate },
  splitsBar: { id: 'splitsBar', label: 'Splits Bar', previewSwatch: { background: '#1a1a1a', color: '#FF6B35' }, component: SplitsBarTemplate },
  paceCurve: { id: 'paceCurve', label: 'Pace Curve', previewSwatch: { background: '#2a2a2a', color: '#ffffff' }, component: PaceCurveTemplate },
  streetSign: { id: 'streetSign', label: 'Street Sign', previewSwatch: { background: '#1B5E20', color: '#ffffff' }, component: StreetSignTemplate },
  streetNameSign: { id: 'streetNameSign', label: 'Street Name Sign', previewSwatch: { background: '#1B5E20', color: '#ffffff' }, component: StreetNameSignTemplate },
  subwayLine: { id: 'subwayLine', label: 'Subway Line', previewSwatch: { background: '#1a1a1a', color: '#FF6B35' }, component: SubwayLineTemplate },
  departureBoard: { id: 'departureBoard', label: 'Departure Board', previewSwatch: { background: '#0d0d14', color: '#f4c430' }, component: DepartureBoardTemplate },
  paceCurveSmooth: { id: 'paceCurveSmooth', label: 'Pace Curve (Smooth)', previewSwatch: { background: '#2a2a2a', color: '#ffffff' }, component: PaceCurveSmoothTemplate },
  splitsBarSmooth: { id: 'splitsBarSmooth', label: 'Splits Bar (Smooth)', previewSwatch: { background: '#1a1a1a', color: '#FF6B35' }, component: SplitsBarSmoothTemplate },
  kudosHeartPill: { id: 'kudosHeartPill', label: 'Kudos Heart', previewSwatch: { background: '#FF3B5C', color: '#ffffff' }, component: KudosHeartPillTemplate },
  luggageTagTicket: { id: 'luggageTagTicket', label: 'Luggage Tag', previewSwatch: { background: '#ffffff', color: '#1a1a1a' }, component: LuggageTagTicketTemplate },
  statStepperWidget: { id: 'statStepperWidget', label: 'Stat Stepper', previewSwatch: { background: '#f4f4f4', color: '#1a1a1a' }, component: StatStepperWidgetTemplate },
  nutritionFactsLabel: { id: 'nutritionFactsLabel', label: 'Nutrition Facts', previewSwatch: { background: '#ffffff', color: '#1a1a1a' }, component: NutritionFactsLabelTemplate },
  nativeAppCard: { id: 'nativeAppCard', label: 'Native App Card', previewSwatch: { background: '#ffffff', color: '#1a1a1a' }, component: NativeAppCardTemplate },
  pressMastheadCard: { id: 'pressMastheadCard', label: 'Press Masthead', previewSwatch: { background: '#E63946', color: '#ffffff' }, component: PressMastheadCardTemplate },
  calendarDayWidget: { id: 'calendarDayWidget', label: 'Calendar Day', previewSwatch: { background: '#ffffff', color: '#1a1a1a' }, component: CalendarDayWidgetTemplate },
  notificationBanner: { id: 'notificationBanner', label: 'Notification', previewSwatch: { background: '#3c3c46', color: '#ffffff' }, component: NotificationBannerTemplate },
  boardingPassTicket: { id: 'boardingPassTicket', label: 'Boarding Pass', previewSwatch: { background: '#4A7FD6', color: '#ffffff' }, component: BoardingPassTicketTemplate },
  digitalTimeWidget: { id: 'digitalTimeWidget', label: 'Digital Time', previewSwatch: { background: '#1a1a1a', color: '#4ADE80' }, component: DigitalTimeWidgetTemplate },
  pollCard: { id: 'pollCard', label: 'Poll Card', previewSwatch: { background: '#0a0a0a', color: '#ffffff' }, component: PollCardTemplate },
  pillToolbarPin: { id: 'pillToolbarPin', label: 'Pill Toolbar', previewSwatch: { background: '#2a2a2a', color: '#ffffff' }, component: PillToolbarPinTemplate },
  halftoneHeadline: { id: 'halftoneHeadline', label: 'Halftone Headline', previewSwatch: { background: '#2a2a2a', color: '#ffffff' }, component: HalftoneHeadlineTemplate },
  subwayBadgeRow: { id: 'subwayBadgeRow', label: 'Subway Badges', previewSwatch: { background: '#1a1a1a', color: '#ffffff' }, component: SubwayBadgeRowTemplate },
  dinoEasterEgg: { id: 'dinoEasterEgg', label: 'Dino Easter Egg', previewSwatch: { background: '#2a2a2a', color: '#ffffff' }, component: DinoEasterEggTemplate },
  instagramPostCard: { id: 'instagramPostCard', label: 'Instagram Post', previewSwatch: { background: '#ffffff', color: '#1a1a1a' }, component: InstagramPostCardTemplate },
  photoBarChart: { id: 'photoBarChart', label: 'Photo Bar Chart', previewSwatch: { background: '#1a1a1a', color: '#FF6B35' }, component: PhotoBarChartTemplate },
  airdropShareSheet: { id: 'airdropShareSheet', label: 'AirDrop Sheet', previewSwatch: { background: '#ffffff', color: '#1a1a1a' }, component: AirdropShareSheetTemplate },
  squigglePaceLine: { id: 'squigglePaceLine', label: 'Squiggle Pace Line', previewSwatch: { background: '#2a2a2a', color: '#ffffff' }, component: SquigglePaceLineTemplate },
}

export const TEMPLATE_ORDER: TemplateId[] = ['boldHeadline', 'receipt', 'retroLcd', 'editorialBanner', 'iosWidget', 'handDrawnRoute', 'splitsBar', 'paceCurve', 'streetSign', 'streetNameSign', 'subwayLine', 'departureBoard', 'paceCurveSmooth', 'splitsBarSmooth', 'kudosHeartPill', 'luggageTagTicket', 'statStepperWidget', 'nutritionFactsLabel', 'nativeAppCard', 'pressMastheadCard', 'calendarDayWidget', 'notificationBanner', 'boardingPassTicket', 'digitalTimeWidget', 'pollCard', 'pillToolbarPin', 'halftoneHeadline', 'subwayBadgeRow', 'dinoEasterEgg', 'instagramPostCard', 'photoBarChart', 'airdropShareSheet', 'squigglePaceLine']
