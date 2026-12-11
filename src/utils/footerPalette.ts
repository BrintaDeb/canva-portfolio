export interface FooterColorTheme {
  id: string
  name: string
  bg: string
  ink: string
  smearColors: readonly [string, string, string]
}

export const FOOTER_COLOR_THEMES: readonly FooterColorTheme[] = [
  {
    id: 'acid-lime',
    name: 'Acid Lime',
    bg: '#E3FF7A',
    ink: '#121212',
    smearColors: ['#FF7B54', '#7DE8FF', '#FFD166'],
  },
  {
    id: 'solar-coral',
    name: 'Solar Coral',
    bg: '#FF8A6B',
    ink: '#121212',
    smearColors: ['#E3FF7A', '#FFE66D', '#8CE8FF'],
  },
  {
    id: 'studio-sky',
    name: 'Studio Sky',
    bg: '#8AE4FF',
    ink: '#121212',
    smearColors: ['#E3FF7A', '#FF8A6B', '#D9B8FF'],
  },
  {
    id: 'marigold-sun',
    name: 'Marigold Sun',
    bg: '#FFD65C',
    ink: '#121212',
    smearColors: ['#FF7B54', '#9BF0B4', '#8AE4FF'],
  },
  {
    id: 'lilac-bloom',
    name: 'Lilac Bloom',
    bg: '#D9B8FF',
    ink: '#121212',
    smearColors: ['#E3FF7A', '#8AE4FF', '#FF8A6B'],
  },
] as const

export interface RgbColor {
  r: number
  g: number
  b: number
}

export function hexToRgb(hex: string): RgbColor {
  const cleaned = hex.trim().replace(/^#/, '')
  const normalized =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : cleaned
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return { r: 227, g: 255, b: 122 }
  }
  return {
    r: parseInt(normalized.slice(0, 2), 16),
    g: parseInt(normalized.slice(2, 4), 16),
    b: parseInt(normalized.slice(4, 6), 16),
  }
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const clampByte = (n: number) => Math.max(0, Math.min(255, Math.round(n)))
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  )
}

export function interpolateHexColor(fromHex: string, toHex: string, t: number): string {
  const clamped = Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 0
  const a = hexToRgb(fromHex)
  const b = hexToRgb(toHex)
  return rgbToHex({
    r: a.r + (b.r - a.r) * clamped,
    g: a.g + (b.g - a.g) * clamped,
    b: a.b + (b.b - a.b) * clamped,
  })
}

export function stepFooterThemeIndex(currentIndex: number, delta = 1): number {
  const len = FOOTER_COLOR_THEMES.length
  if (len === 0) return 0
  return (((Math.floor(currentIndex) + Math.floor(delta)) % len) + len) % len
}

/**
 * Computes relative luminance and WCAG contrast ratio against dark ink
 * so every curated footer surface stays crisply legible.
 */
export function computeContrastRatio(bgHex: string, inkHex = '#121212'): number {
  const luminance = (hex: string) => {
    const { r, g, b } = hexToRgb(hex)
    const toLinear = (channel: number) => {
      const s = channel / 255
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
    }
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
  }
  const l1 = luminance(bgHex)
  const l2 = luminance(inkHex)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2))
}

export interface GlyphWaveTransform {
  translateY: number
  rotateDeg: number
  scaleY: number
}

/**
 * Computes a smooth elastic harmonic wave across the giant BRINTA letters
 * when the pointer sweeps over glyph index `activeIndex`.
 */
export function computeGlyphWave(
  glyphIndex: number,
  activeIndex: number | null
): GlyphWaveTransform {
  if (activeIndex === null || activeIndex < 0) {
    return { translateY: 0, rotateDeg: 0, scaleY: 1 }
  }
  const dist = Math.abs(glyphIndex - activeIndex)
  if (dist === 0) {
    return { translateY: -12, rotateDeg: -1.4, scaleY: 1.045 }
  }
  if (dist === 1) {
    const dir = glyphIndex < activeIndex ? -1 : 1
    return { translateY: -5.5, rotateDeg: dir * 1.1, scaleY: 1.018 }
  }
  if (dist === 2) {
    return { translateY: -2, rotateDeg: 0, scaleY: 1.005 }
  }
  return { translateY: 0, rotateDeg: 0, scaleY: 1 }
}

/**
 * Formats live Kolkata (IST, UTC+5:30) studio time cleanly for the editorial footer bar.
 */
export function formatKolkataStudioTime(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
      .format(date)
      .toUpperCase()
  } catch {
    return 'IST'
  }
}
