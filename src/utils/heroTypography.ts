export type HeroVisualMode = 'editorial' | 'kinetic-outline' | 'serif-contrast'

export interface HeroWordSlot {
  id: string
  options: readonly string[]
  role: 'sans' | 'serif' | 'accent' | 'outline'
}

export interface HeroMantraPreset {
  id: string
  label: string
  tagline: string
  indices: Record<string, number>
}

export const HERO_WORD_SLOTS: readonly HeroWordSlot[] = [
  {
    id: 'verb',
    role: 'sans',
    options: ['Design', 'Craft', 'Shape', 'Direct'],
  },
  {
    id: 'bridge1',
    role: 'serif',
    options: ['that', 'made to', 'built to', 'born to'],
  },
  {
    id: 'impact',
    role: 'accent',
    options: ['Moves.', 'Breathes.', 'Resonates.', 'Commands.'],
  },
  {
    id: 'subject',
    role: 'serif',
    options: ['Code', 'Motion', 'Systems', 'Interfaces'],
  },
  {
    id: 'bridge2',
    role: 'sans',
    options: ['that feels', 'crafted to stay', 'tuned to feel', 'engineered to feel'],
  },
  {
    id: 'climax',
    role: 'outline',
    options: ['Alive.', 'Tactile.', 'Human.', 'Timeless.'],
  },
] as const

export const HERO_MANTRAS: readonly HeroMantraPreset[] = [
  {
    id: 'kinetic',
    label: 'Kinetic Craft',
    tagline:
      'Brinta Deb — Creative Developer & UI/UX Designer in Kolkata crafting tactile websites, motion systems, and expressive digital flagships.',
    indices: { verb: 0, bridge1: 0, impact: 0, subject: 0, bridge2: 0, climax: 0 },
  },
  {
    id: 'editorial',
    label: 'Editorial Precision',
    tagline:
      'Pairing typographic discipline with fluid 60fps interaction engineering for ambitious founders, studios, and culture-led brands.',
    indices: { verb: 1, bridge1: 2, impact: 2, subject: 2, bridge2: 1, climax: 3 },
  },
  {
    id: 'tactile',
    label: 'Tactile Motion',
    tagline:
      'Every hover, scroll plane, and micro-transition is choreographed like physical print and cinema — fast, calm, and unmistakably human.',
    indices: { verb: 2, bridge1: 1, impact: 1, subject: 1, bridge2: 2, climax: 1 },
  },
] as const

export const HERO_VISUAL_MODES: readonly HeroVisualMode[] = [
  'editorial',
  'kinetic-outline',
  'serif-contrast',
] as const

export function cycleWordIndex(currentIndex: number, optionCount: number): number {
  if (optionCount <= 0) return 0
  return ((currentIndex + 1) % optionCount + optionCount) % optionCount
}

export function cycleVisualMode(current: HeroVisualMode): HeroVisualMode {
  const idx = HERO_VISUAL_MODES.indexOf(current)
  if (idx === -1) return HERO_VISUAL_MODES[0]
  return HERO_VISUAL_MODES[(idx + 1) % HERO_VISUAL_MODES.length]
}

export function resolveMantraWords(
  slotIndices: Record<string, number>
): Record<string, string> {
  const result: Record<string, string> = {}
  for (const slot of HERO_WORD_SLOTS) {
    const rawIdx = slotIndices[slot.id] ?? 0
    const safeIdx = ((rawIdx % slot.options.length) + slot.options.length) % slot.options.length
    result[slot.id] = slot.options[safeIdx]
  }
  return result
}

export interface MagneticTransform {
  tx: number
  ty: number
  scale: number
  rotate: number
  intensity: number
}

/**
 * Computes smooth magnetic attraction/lift displacement for a glyph relative to pointer.
 */
export function computeGlyphMagnet(
  pointerX: number,
  pointerY: number,
  glyphCenterX: number,
  glyphCenterY: number,
  radius = 170
): MagneticTransform {
  const dx = pointerX - glyphCenterX
  const dy = pointerY - glyphCenterY
  const dist = Math.hypot(dx, dy)

  if (dist >= radius || radius <= 0) {
    return { tx: 0, ty: 0, scale: 1, rotate: 0, intensity: 0 }
  }

  const raw = 1 - dist / radius
  // Smooth cubic ease-out falloff
  const ease = raw * raw * (3 - 2 * raw)
  const tx = Number((dx * 0.08 * ease).toFixed(2))
  const ty = Number((dy * 0.06 * ease - ease * 10).toFixed(2))
  const scale = Number((1 + ease * 0.085).toFixed(4))
  const rotate = Number(((dx / radius) * 6.5 * ease).toFixed(2))

  return { tx, ty, scale, rotate, intensity: Number(ease.toFixed(3)) }
}
