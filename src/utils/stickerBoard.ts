/**
 * Pure drag-and-drop geometry, magnetic snap thresholds, and interactive service state helpers
 * for the 6-Sticker Interactive Capability Board.
 */

export type StickerCapabilityId =
  | 'product-thinking'
  | 'interaction-ux'
  | 'ai-assisted'
  | 'seo-management'
  | 'meta-google-ads'
  | 'brand-design'

export interface StickerCapabilityDef {
  id: StickerCapabilityId
  indexCode: string
  editorialTag: string
  titleTop: string
  titleBottom: string
  services: readonly [string, string, string]
  extraNote?: string
  initialRotateDeg: number
  placedRotateDeg: number
  initialOffsetX: number // % of cell width
  initialOffsetY: number // % of cell height
  snapThresholdPx: number
}

export const STICKER_CAPABILITIES: readonly StickerCapabilityDef[] = [
  {
    id: 'product-thinking',
    indexCode: '01',
    editorialTag: 'Product Architecture',
    titleTop: 'PRODUCT',
    titleBottom: 'THINKING',
    services: ['User Flows', 'MVP Scoping', 'Conversion UX'],
    initialRotateDeg: -2,
    placedRotateDeg: 1.5,
    initialOffsetX: 52,
    initialOffsetY: 68,
    snapThresholdPx: 145,
  },
  {
    id: 'interaction-ux',
    indexCode: '02',
    editorialTag: 'Interaction & Bento UX',
    titleTop: 'INTERACTION',
    titleBottom: '& UX DESIGN',
    services: ['Design Systems', 'Micro-Interactions', 'Prototyping'],
    initialRotateDeg: -4.5,
    placedRotateDeg: -3.5,
    initialOffsetX: 48,
    initialOffsetY: 70,
    snapThresholdPx: 145,
  },
  {
    id: 'ai-assisted',
    indexCode: '03',
    editorialTag: 'Human-Led AI Craft',
    titleTop: 'AI - ASSISTED',
    titleBottom: 'DESIGN',
    services: ['AI Workflows', 'Smart UI Flows', 'Rapid Prototyping'],
    initialRotateDeg: 6.5,
    placedRotateDeg: 5,
    initialOffsetX: 46,
    initialOffsetY: 66,
    snapThresholdPx: 145,
  },
  {
    id: 'seo-management',
    indexCode: '04',
    editorialTag: 'Search & Organic Growth',
    titleTop: 'SEO',
    titleBottom: 'MANAGEMENT',
    services: ['Technical Audits', 'Keyword Strategy', 'Core Web Vitals'],
    initialRotateDeg: -6.5,
    placedRotateDeg: -5.5,
    initialOffsetX: 50,
    initialOffsetY: 64,
    snapThresholdPx: 145,
  },
  {
    id: 'meta-google-ads',
    indexCode: '05',
    editorialTag: 'Paid Acquisition & ROAS',
    titleTop: 'META &',
    titleBottom: 'GOOGLE ADS',
    services: ['Meta Ad Funnels', 'Google Search & PMax', 'ROAS Tracking'],
    initialRotateDeg: 3.5,
    placedRotateDeg: 2.5,
    initialOffsetX: 50,
    initialOffsetY: 64,
    snapThresholdPx: 145,
  },
  {
    id: 'brand-design',
    indexCode: '06',
    editorialTag: 'Brand Systems · Extra',
    titleTop: 'BRAND DESIGN',
    titleBottom: 'EXTRA PACKAGE',
    services: ['Visual Identity', 'Logo & Typography', 'Brand Guidelines'],
    extraNote: 'EXTRA PACKAGE',
    initialRotateDeg: 2,
    placedRotateDeg: 1.5,
    initialOffsetX: 52,
    initialOffsetY: 64,
    snapThresholdPx: 145,
  },
] as const

export interface Point2D {
  x: number
  y: number
}

/**
 * Evaluates whether a dragged sticker's center is within the magnetic snap radius
 * of its matching DROP IT HERE target silhouette.
 */
export function evaluateStickerDrop(
  stickerCenter: Point2D,
  targetCenter: Point2D,
  thresholdPx = 145
): { snapped: boolean; distance: number; proximity: number } {
  const dist = Math.hypot(stickerCenter.x - targetCenter.x, stickerCenter.y - targetCenter.y)
  if (!Number.isFinite(dist)) {
    return { snapped: false, distance: Infinity, proximity: 0 }
  }
  const safeThreshold = Math.max(24, thresholdPx)
  const proximity = Number(Math.max(0, Math.min(1, 1 - dist / (safeThreshold * 1.45))).toFixed(3))
  return {
    snapped: dist <= safeThreshold,
    distance: Number(dist.toFixed(2)),
    proximity,
  }
}

/**
 * Computes subtle playful dynamic sticker tilt (deg) while dragging horizontally.
 */
export function computeStickerDragTilt(
  baseRotateDeg: number,
  velocityX: number,
  maxDeltaDeg = 11
): number {
  if (!Number.isFinite(velocityX)) return baseRotateDeg
  const delta = Math.max(-maxDeltaDeg, Math.min(maxDeltaDeg, velocityX * 0.42))
  return Number((baseRotateDeg + delta).toFixed(2))
}

/**
 * Computes clamped vinyl foil specular glare coordinates (%) and tilt angles (deg)
 * from normalized local pointer coordinates in [0, 1].
 */
export function computeStickerSheen(
  normX: number,
  normY: number
): { sheenX: number; sheenY: number; tiltX: number; tiltY: number } {
  const cx = Number.isFinite(normX) ? Math.max(0, Math.min(1, normX)) : 0.5
  const cy = Number.isFinite(normY) ? Math.max(0, Math.min(1, normY)) : 0.5
  return {
    sheenX: Number((cx * 100).toFixed(1)),
    sheenY: Number((cy * 100).toFixed(1)),
    tiltX: Number(((0.5 - cy) * 10).toFixed(2)),
    tiltY: Number(((cx - 0.5) * 12).toFixed(2)),
  }
}

/**
 * Cycles witty responses for the interactive "AI - ASSISTED DESIGN" chat card.
 */
export const AI_CHAT_RESPONSES: readonly { status: string; placeholder: string }[] = [
  { status: 'AI has left the chat.', placeholder: 'But it looks so empty?' },
  { status: 'Human taste entered the chat.', placeholder: 'Ask it to add 14 gradients?' },
  { status: 'Craft > prompts. Always.', placeholder: 'Try sending another prompt...' },
  { status: 'Zero generic templates found.', placeholder: 'But it looks so empty?' },
] as const

export function nextAiChatStep(currentIndex: number): {
  index: number
  status: string
  placeholder: string
} {
  const safe = Number.isFinite(currentIndex) ? Math.floor(currentIndex) : 0
  const next = ((safe + 1) % AI_CHAT_RESPONSES.length + AI_CHAT_RESPONSES.length) % AI_CHAT_RESPONSES.length
  return {
    index: next,
    ...AI_CHAT_RESPONSES[next],
  }
}

export interface SeoAuditPreset {
  query: string
  rankBadge: string
  focusLabel: string
  score: string
  growth: string
  detail: string
  bars: readonly [number, number, number, number, number]
}

export const SEO_AUDIT_PRESETS: readonly SeoAuditPreset[] = [
  {
    query: 'creative web studio kolkata',
    rankBadge: '#1 SERP',
    focusLabel: 'Technical SEO',
    score: '99/100',
    growth: '+310%',
    detail: 'Schema · Crawl · Speed',
    bars: [28, 44, 58, 79, 96],
  },
  {
    query: 'high converting ecommerce ui',
    rankBadge: 'TOP 3',
    focusLabel: 'Keyword Clusters',
    score: '96/100',
    growth: '+245%',
    detail: 'Intent · On-Page · Links',
    bars: [32, 50, 66, 82, 92],
  },
  {
    query: 'local brand agency near me',
    rankBadge: '#1 MAPS',
    focusLabel: 'Local & Schema',
    score: '98/100',
    growth: '+188%',
    detail: 'GBP · JSON-LD · Citations',
    bars: [24, 48, 70, 86, 98],
  },
] as const

export function nextSeoAuditPreset(currentIndex: number): { index: number } & SeoAuditPreset {
  const safe = Number.isFinite(currentIndex) ? Math.floor(currentIndex) : 0
  const next = ((safe + 1) % SEO_AUDIT_PRESETS.length + SEO_AUDIT_PRESETS.length) % SEO_AUDIT_PRESETS.length
  return { index: next, ...SEO_AUDIT_PRESETS[next] }
}

export interface AdsChannelPreset {
  id: 'meta' | 'google' | 'funnel'
  label: string
  campaign: string
  roas: string
  ctr: string
  cpaDelta: string
  summary: string
  split: readonly [number, number, number]
}

export const ADS_CHANNEL_PRESETS: readonly AdsChannelPreset[] = [
  {
    id: 'meta',
    label: 'Meta Ads',
    campaign: 'IG Reels · Retargeting',
    roas: '4.8x',
    ctr: '3.9%',
    cpaDelta: '-36%',
    summary: 'Creative Hooks · Lookalikes · Pixel CAPI',
    split: [84, 68, 92],
  },
  {
    id: 'google',
    label: 'Google Ads',
    campaign: 'Search · PMax · Shopping',
    roas: '5.4x',
    ctr: '6.2%',
    cpaDelta: '-41%',
    summary: 'High-Intent Search · Quality Score · Negatives',
    split: [92, 76, 88],
  },
  {
    id: 'funnel',
    label: 'Full Funnel',
    campaign: 'Meta + Google Sync',
    roas: '6.1x',
    ctr: '4.7%',
    cpaDelta: '-44%',
    summary: 'Landing CRO · GA4 Attribution · Scaling',
    split: [96, 88, 94],
  },
] as const

export function getAdsChannelPreset(id: string): AdsChannelPreset {
  return ADS_CHANNEL_PRESETS.find((item) => item.id === id) || ADS_CHANNEL_PRESETS[0]
}
