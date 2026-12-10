/**
 * Pure drag-and-drop geometry, magnetic snap thresholds, and state helpers
 * for the 6-Sticker Interactive Capability Board.
 */

export type StickerCapabilityId =
  | 'product-thinking'
  | 'interaction-ux'
  | 'ai-assisted'
  | 'purpose-3d'
  | 'motion-design'
  | 'brand-design'

export interface StickerCapabilityDef {
  id: StickerCapabilityId
  indexCode: string
  editorialTag: string
  titleTop: string
  titleBottom: string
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
    initialRotateDeg: 6.5,
    placedRotateDeg: 5,
    initialOffsetX: 46,
    initialOffsetY: 66,
    snapThresholdPx: 145,
  },
  {
    id: 'purpose-3d',
    indexCode: '04',
    editorialTag: 'Spatial 3D Systems',
    titleTop: 'PURPOSE',
    titleBottom: 'DRIVEN 3D',
    initialRotateDeg: -7,
    placedRotateDeg: -6,
    initialOffsetX: 50,
    initialOffsetY: 64,
    snapThresholdPx: 145,
  },
  {
    id: 'motion-design',
    indexCode: '05',
    editorialTag: 'Expressive Motion',
    titleTop: 'MOTION',
    titleBottom: 'DESIGN',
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
