/**
 * Pure interaction math & physics helpers for the Rainbow "Colourful"
 * realistic powder-splash/smear animation and the Creative Interactive Footer.
 */

export interface PigmentSwatch {
  id: string
  name: string
  hex: string
  rgb: string
}

export const RAINBOW_SPECTRUM: readonly PigmentSwatch[] = [
  { id: 'vermilion', name: 'Vermilion', hex: '#E03E2D', rgb: '224, 62, 45' },
  { id: 'tangerine', name: 'Tangerine', hex: '#F97316', rgb: '249, 115, 22' },
  { id: 'marigold', name: 'Marigold', hex: '#D99B00', rgb: '217, 155, 0' },
  { id: 'emerald', name: 'Emerald', hex: '#059669', rgb: '5, 150, 105' },
  { id: 'cerulean', name: 'Cerulean', hex: '#0284C7', rgb: '2, 132, 199' },
  { id: 'indigo', name: 'Indigo', hex: '#4F46E5', rgb: '79, 70, 229' },
  { id: 'violet', name: 'Violet', hex: '#9333EA', rgb: '147, 51, 234' },
  { id: 'crimson', name: 'Rose', hex: '#E11D48', rgb: '225, 29, 72' },
] as const

export interface LetterWaveTransform {
  liftY: number
  scale: number
  rotateDeg: number
  hueShift: number
}

/**
 * Computes a smooth bell-curve magnetic wave across letters in a word
 * based on which letter index is currently hovered/focused.
 */
export function computeLetterWave(
  activeIndex: number,
  letterIndex: number,
  letterCount: number
): LetterWaveTransform {
  if (activeIndex < 0 || letterCount <= 0) {
    return { liftY: 0, scale: 1, rotateDeg: 0, hueShift: 0 }
  }

  const dist = Math.abs(letterIndex - activeIndex)
  const influence = Math.max(0, 1 - dist / 3.2)
  const eased = influence * influence * (3 - 2 * influence) // smoothstep

  const direction = letterIndex === activeIndex ? 0 : letterIndex < activeIndex ? -1 : 1
  const liftY = Number((-11 * eased).toFixed(2))
  const scale = Number((1 + 0.13 * eased).toFixed(3))
  const rotateDeg = Number((direction * 4.2 * eased).toFixed(2))
  const hueShift = Math.round(eased * 22)

  return { liftY, scale, rotateDeg, hueShift }
}

/**
 * Realistic dry-pigment powder particle (Holi gulal / pastel chalk physics).
 * - 'plume': soft billowing volumetric cloud that expands rapidly and slows via strong air drag.
 * - 'smear': anisotropic paper-grain smudge anchored along cursor drag direction.
 * - 'speck': ultra-fine airborne chalk dust grain with flutter and slow settling.
 */
export type PowderKind = 'plume' | 'smear' | 'speck'

export interface PowderParticle {
  kind: PowderKind
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  maxRadius: number
  growRate: number
  drag: number
  gravity: number
  rgb: string
  alpha: number
  decay: number
  angle: number
  stretch: number
  flutterPhase: number
  flutterAmp: number
  age: number
}

export interface PowderBurstPacket {
  plumes: PowderParticle[]
  smears: PowderParticle[]
  specks: PowderParticle[]
}

/**
 * Generates realistic multi-layered dry colour powder splash + smeared paper grains
 * emitted on hover/motion across the word "Colourful.".
 */
export function generatePowderSplash(
  originX: number,
  originY: number,
  velocityX: number,
  velocityY: number,
  primaryRgb: string,
  paletteRgbs: readonly string[],
  intensity: 'entry' | 'trail' = 'trail',
  seed = 1
): PowderBurstPacket {
  const colors = paletteRgbs.length > 0 ? paletteRgbs : [primaryRgb]
  let state = Math.abs(Math.floor(seed * 7919)) || 2027
  const rand = () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }

  const pickRgb = (biasPrimary: number) =>
    rand() < biasPrimary ? primaryRgb : colors[Math.floor(rand() * colors.length)]

  const speedMag = Math.hypot(velocityX, velocityY)
  const dirAngle = speedMag > 0.4 ? Math.atan2(velocityY, velocityX) : (rand() - 0.5) * Math.PI * 2
  const clampedVelX = Math.max(-7, Math.min(7, velocityX * 0.28))
  const clampedVelY = Math.max(-6, Math.min(6, velocityY * 0.28))

  const plumeCount = intensity === 'entry' ? 12 : 4
  const smearCount = intensity === 'entry' ? 16 : 9
  const speckCount = intensity === 'entry' ? 42 : 16

  const plumes: PowderParticle[] = []
  for (let i = 0; i < plumeCount; i++) {
    const angle = (i / Math.max(1, plumeCount)) * Math.PI * 2 + (rand() - 0.5) * 0.75
    const burst = (intensity === 'entry' ? 1.8 : 0.85) + rand() * (intensity === 'entry' ? 4.2 : 2.1)
    const startR = (intensity === 'entry' ? 9 : 7) + rand() * 10

    plumes.push({
      kind: 'plume',
      x: originX + (rand() - 0.5) * 18,
      y: originY + (rand() - 0.5) * 12,
      vx: Number((Math.cos(angle) * burst + clampedVelX * 0.6).toFixed(3)),
      vy: Number((Math.sin(angle) * burst + clampedVelY * 0.6 - 0.25).toFixed(3)),
      radius: Number(startR.toFixed(2)),
      maxRadius: Number((startR + 18 + rand() * 28).toFixed(2)),
      growRate: Number((0.45 + rand() * 0.65).toFixed(3)),
      drag: Number((0.89 + rand() * 0.04).toFixed(3)),
      gravity: Number((0.008 + rand() * 0.012).toFixed(4)),
      rgb: pickRgb(0.68),
      alpha: Number((0.28 + rand() * 0.16).toFixed(3)),
      decay: Number((0.0045 + rand() * 0.0038).toFixed(4)),
      angle: Number((rand() * Math.PI * 2).toFixed(3)),
      stretch: Number((1.15 + rand() * 0.55).toFixed(2)),
      flutterPhase: Number((rand() * Math.PI * 2).toFixed(3)),
      flutterAmp: Number((0.12 + rand() * 0.22).toFixed(3)),
      age: 0,
    })
  }

  const smears: PowderParticle[] = []
  for (let i = 0; i < smearCount; i++) {
    // Scatter along and slightly perpendicular to hover drag vector like a finger smearing chalk
    const along = (rand() - 0.5) * (intensity === 'entry' ? 48 : 34)
    const perp = (rand() - 0.5) * (intensity === 'entry' ? 28 : 22)
    const cosA = Math.cos(dirAngle)
    const sinA = Math.sin(dirAngle)
    const sx = originX + cosA * along - sinA * perp
    const sy = originY + sinA * along + cosA * perp
    const smearR = 2.8 + rand() * 7.5

    smears.push({
      kind: 'smear',
      x: Number(sx.toFixed(2)),
      y: Number(sy.toFixed(2)),
      vx: Number((clampedVelX * (0.22 + rand() * 0.32) + (rand() - 0.5) * 0.65).toFixed(3)),
      vy: Number((clampedVelY * (0.22 + rand() * 0.32) + (rand() - 0.5) * 0.65).toFixed(3)),
      radius: Number(smearR.toFixed(2)),
      maxRadius: Number((smearR + 4 + rand() * 6).toFixed(2)),
      growRate: Number((0.08 + rand() * 0.14).toFixed(3)),
      drag: 0.82,
      gravity: 0,
      rgb: pickRgb(0.75),
      alpha: Number((0.24 + rand() * 0.22).toFixed(3)),
      decay: Number((0.0032 + rand() * 0.0026).toFixed(4)),
      angle: Number((dirAngle + (rand() - 0.5) * 0.38).toFixed(3)),
      stretch: Number((1.7 + rand() * 1.45).toFixed(2)),
      flutterPhase: 0,
      flutterAmp: 0,
      age: 0,
    })
  }

  const specks: PowderParticle[] = []
  for (let i = 0; i < speckCount; i++) {
    const angle = rand() * Math.PI * 2
    const speed = (intensity === 'entry' ? 2.4 : 1.1) + rand() * (intensity === 'entry' ? 6.4 : 3.8)
    const speckR = 0.75 + rand() * 2.1

    specks.push({
      kind: 'speck',
      x: originX + (rand() - 0.5) * 26,
      y: originY + (rand() - 0.5) * 16,
      vx: Number((Math.cos(angle) * speed + clampedVelX * 0.75).toFixed(3)),
      vy: Number((Math.sin(angle) * speed + clampedVelY * 0.75 - 0.45).toFixed(3)),
      radius: Number(speckR.toFixed(2)),
      maxRadius: Number(speckR.toFixed(2)),
      growRate: 0,
      drag: Number((0.91 + rand() * 0.045).toFixed(3)),
      gravity: Number((0.022 + rand() * 0.028).toFixed(4)),
      rgb: pickRgb(0.62),
      alpha: Number((0.68 + rand() * 0.28).toFixed(3)),
      decay: Number((0.0075 + rand() * 0.0065).toFixed(4)),
      angle: Number((rand() * Math.PI * 2).toFixed(3)),
      stretch: Number((1.0 + rand() * 0.65).toFixed(2)),
      flutterPhase: Number((rand() * Math.PI * 2).toFixed(3)),
      flutterAmp: Number((0.18 + rand() * 0.32).toFixed(3)),
      age: 0,
    })
  }

  return { plumes, smears, specks }
}

/**
 * Advances a single dry-powder particle by one frame using air drag,
 * plume expansion, subtle flutter turbulence, and matte settling.
 */
export function stepPowderParticle(p: PowderParticle): boolean {
  p.age += 1
  const flutter = p.flutterAmp > 0 ? Math.sin(p.age * 0.14 + p.flutterPhase) * p.flutterAmp : 0

  p.x += p.vx + flutter
  p.y += p.vy
  p.vx *= p.drag
  p.vy = p.vy * p.drag + p.gravity

  if (p.radius < p.maxRadius && p.growRate > 0) {
    p.radius = Math.min(p.maxRadius, p.radius + p.growRate * (p.kind === 'plume' ? 0.92 : 0.6))
    p.growRate *= 0.96
  }

  p.alpha -= p.decay
  return p.alpha > 0.012
}

export interface SplashParticle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  color: string
  alpha: number
  decay: number
}

/**
 * Generates deterministic radial pigment droplets for footer bursts.
 */
export function generateSplashParticles(
  originX: number,
  originY: number,
  count: number,
  palette: readonly string[],
  seed = 1
): SplashParticle[] {
  const safeCount = Math.max(0, Math.min(60, Math.floor(count)))
  const colors = palette.length > 0 ? palette : ['#E03E2D']
  const particles: SplashParticle[] = []

  let state = Math.abs(Math.floor(seed * 9973)) || 1337
  const nextRand = () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }

  for (let i = 0; i < safeCount; i++) {
    const baseAngle = (i / Math.max(1, safeCount)) * Math.PI * 2
    const jitter = (nextRand() - 0.5) * 0.45
    const angle = baseAngle + jitter
    const speed = 2.2 + nextRand() * 4.8

    particles.push({
      x: originX,
      y: originY,
      vx: Number((Math.cos(angle) * speed).toFixed(3)),
      vy: Number((Math.sin(angle) * speed - 1.4).toFixed(3)),
      radius: Number((2.5 + nextRand() * 4.5).toFixed(2)),
      color: colors[i % colors.length],
      alpha: 0.92,
      decay: Number((0.014 + nextRand() * 0.012).toFixed(4)),
    })
  }

  return particles
}

export type FooterInkMode = 'rainbow' | 'vermilion' | 'cerulean' | 'emerald' | 'marigold'

export interface FooterInkOption {
  id: FooterInkMode
  label: string
  swatch: string
  colors: readonly string[]
}

export const FOOTER_INK_OPTIONS: readonly FooterInkOption[] = [
  {
    id: 'rainbow',
    label: 'Rainbow Prism',
    swatch:
      'conic-gradient(from 0deg, #E03E2D, #F97316, #EAB308, #10B981, #0284C7, #4F46E5, #9333EA, #E11D48, #E03E2D)',
    colors: RAINBOW_SPECTRUM.map((s) => s.hex),
  },
  {
    id: 'vermilion',
    label: 'Cinnabar Ink',
    swatch: '#E03E2D',
    colors: ['#E03E2D', '#F97316', '#E11D48'],
  },
  {
    id: 'cerulean',
    label: 'Cobalt Ink',
    swatch: '#0284C7',
    colors: ['#0284C7', '#4F46E5', '#38BDF8'],
  },
  {
    id: 'emerald',
    label: 'Emerald Ink',
    swatch: '#059669',
    colors: ['#059669', '#10B981', '#0D9488'],
  },
  {
    id: 'marigold',
    label: 'Marigold Ink',
    swatch: '#D99B00',
    colors: ['#D99B00', '#F59E0B', '#F97316'],
  },
] as const

export function getFooterInkColors(mode: FooterInkMode): readonly string[] {
  const found = FOOTER_INK_OPTIONS.find((opt) => opt.id === mode)
  return found ? found.colors : FOOTER_INK_OPTIONS[0].colors
}

/**
 * Formats the real local studio time in Kolkata (Asia/Kolkata, IST).
 */
export function formatKolkataTime(date: Date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date)
    return `${formatted.toUpperCase()} IST`
  } catch {
    return 'KOLKATA, IST'
  }
}

/**
 * Computes SVG stroke-dashoffset for the circular scroll-progress elevator ring.
 */
export function computeScrollRingOffset(scrollProgress: number, circumference: number): number {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(scrollProgress) ? scrollProgress : 0))
  return Number((circumference * (1 - clamped)).toFixed(2))
}

export interface FooterSocialHandle {
  id: 'instagram' | 'linkedin' | 'youtube' | 'whatsapp' | 'email'
  platform: string
  handle: string
  href: string
  ctaLabel: string
  external: boolean
  accentHex: string
}

export const FOOTER_SOCIAL_HANDLES: readonly FooterSocialHandle[] = [
  {
    id: 'instagram',
    platform: 'Instagram',
    handle: '@http.shreyam.adhd',
    href: 'https://instagram.com/http.shreyam.adhd',
    ctaLabel: 'Visit',
    external: true,
    accentHex: '#E1306C',
  },
  {
    id: 'linkedin',
    platform: 'LinkedIn',
    handle: 'in/brinta-deb',
    href: 'https://www.linkedin.com/in/brinta-deb-413656220',
    ctaLabel: 'Connect',
    external: true,
    accentHex: '#0A66C2',
  },
  {
    id: 'youtube',
    platform: 'YouTube',
    handle: 'Website · 35 Tracks',
    href: 'https://youtube.com/playlist?list=PLAZBcMMkgx1s&si=Ra5MZKGA-wJfjAL4',
    ctaLabel: 'Listen',
    external: true,
    accentHex: '#E03E2D',
  },
  {
    id: 'whatsapp',
    platform: 'WhatsApp',
    handle: '+91 70055 81453',
    href: 'https://wa.me/917005581453',
    ctaLabel: 'Message',
    external: true,
    accentHex: '#16A34A',
  },
  {
    id: 'email',
    platform: 'Email',
    handle: 'brintadeb15@gmail.com',
    href: 'mailto:brintadeb15@gmail.com',
    ctaLabel: 'Write',
    external: false,
    accentHex: '#12110F',
  },
] as const

/**
 * Parses an `"r, g, b"` string into clamped 0..255 numeric channels.
 */
function parseRgbString(rgb: string): [number, number, number] {
  const parts = rgb.split(',').map((part) => Number(part.trim()))
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return [224, 62, 45]
  }
  return [
    Math.max(0, Math.min(255, Math.round(parts[0]))),
    Math.max(0, Math.min(255, Math.round(parts[1]))),
    Math.max(0, Math.min(255, Math.round(parts[2]))),
  ]
}

/**
 * Smoothly blends two `"r, g, b"` pigments for realistic wet/dry colour carry-over
 * when smearing one hue across another on frosted paper or glass.
 */
export function blendRgbStrings(rgbA: string, rgbB: string, ratio: number): string {
  const t = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0))
  const [r1, g1, b1] = parseRgbString(rgbA)
  const [r2, g2, b2] = parseRgbString(rgbB)
  const r = Math.round(r1 + (r2 - r1) * t)
  const g = Math.round(g1 + (g2 - g1) * t)
  const b = Math.round(b1 + (b2 - b1) * t)
  return `${r}, ${g}, ${b}`
}

/**
 * Samples a continuous smooth colour along RAINBOW_SPECTRUM for any phase value.
 */
export function sampleSpectrumRgb(phase: number): string {
  const len = RAINBOW_SPECTRUM.length
  const safePhase = Number.isFinite(phase) ? ((phase % len) + len) % len : 0
  const idxA = Math.floor(safePhase) % len
  const idxB = (idxA + 1) % len
  const frac = safePhase - Math.floor(safePhase)
  return blendRgbStrings(RAINBOW_SPECTRUM[idxA].rgb, RAINBOW_SPECTRUM[idxB].rgb, frac)
}

export interface SmearDab {
  x: number
  y: number
  radiusX: number
  radiusY: number
  angle: number
  rgb: string
  alpha: number
}

export interface SmearFilament {
  x0: number
  y0: number
  x1: number
  y1: number
  width: number
  rgb: string
  alpha: number
}

export interface SmearGrain {
  x: number
  y: number
  radius: number
  stretch: number
  angle: number
  rgb: string
  alpha: number
}

export interface SmearStrokePacket {
  dabs: SmearDab[]
  filaments: SmearFilament[]
  grains: SmearGrain[]
  carriedRgb: string
  speed: number
  angle: number
}

/**
 * Generates a realistic multi-layered pigment smear stroke between two pointer points:
 * - Anisotropic soft pastel/paint base dabs (wider & richer at slower drag, stretched & feathered when fast)
 * - Parallel dry-brush / finger-ridge filaments with subtle perpendicular offset & pigment carry-over
 * - Matte paper-tooth pigment granules scattered along the smeared trail edges
 */
export function generateRealisticSmearStroke(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  prevRgb: string,
  targetRgb: string,
  seed = 1
): SmearStrokePacket {
  const dx = x1 - x0
  const dy = y1 - y0
  const dist = Math.hypot(dx, dy)
  const angle = dist > 0.001 ? Math.atan2(dy, dx) : 0

  if (!Number.isFinite(dist) || dist < 1.5) {
    return {
      dabs: [],
      filaments: [],
      grains: [],
      carriedRgb: prevRgb,
      speed: 0,
      angle,
    }
  }

  let state = Math.abs(Math.floor(seed * 6971)) || 4099
  const rand = () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }

  // Normalized drag speed: slow drag (~4px) = heavy buttery smear; fast swipe (~70px+) = streaky dry drag
  const speedNorm = Math.max(0, Math.min(1, (dist - 4) / 68))
  const mixFactor = 0.22 + speedNorm * 0.28
  const carriedRgb = blendRgbStrings(prevRgb, targetRgb, mixFactor)

  const baseHalfWidth = 30 - speedNorm * 11 // 30px slow down to 19px fast
  const stretchRatio = 1.38 + speedNorm * 1.15 // stretches along drag direction with velocity
  const steps = Math.max(2, Math.min(14, Math.ceil(dist / 8)))

  const perpX = -Math.sin(angle)
  const perpY = Math.cos(angle)

  const dabs: SmearDab[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const stepRgb = blendRgbStrings(prevRgb, carriedRgb, t)
    const jitterPerp = (rand() - 0.5) * (5.5 + speedNorm * 4)
    const radiusY = baseHalfWidth * (0.82 + rand() * 0.34)
    const radiusX = radiusY * stretchRatio * (0.9 + rand() * 0.22)
    const alpha = (0.068 - speedNorm * 0.024) * (0.8 + rand() * 0.35)

    dabs.push({
      x: Number((x0 + dx * t + perpX * jitterPerp).toFixed(2)),
      y: Number((y0 + dy * t + perpY * jitterPerp).toFixed(2)),
      radiusX: Number(radiusX.toFixed(2)),
      radiusY: Number(radiusY.toFixed(2)),
      angle: Number((angle + (rand() - 0.5) * 0.14).toFixed(3)),
      rgb: stepRgb,
      alpha: Number(Math.max(0.02, Math.min(0.16, alpha)).toFixed(4)),
    })
  }

  // Parallel finger-ridge / bristle filaments create authentic textured colour smearing
  const filamentCount = 6
  const filaments: SmearFilament[] = []
  for (let f = 0; f < filamentCount; f++) {
    const band = (f / (filamentCount - 1) - 0.5) * 2 // -1..1
    const offsetStart = band * baseHalfWidth * 0.78 + (rand() - 0.5) * 3.5
    const offsetEnd = offsetStart + (rand() - 0.5) * (3 + speedNorm * 5)
    const ridgeWeight = 1 - Math.abs(band) * 0.45
    const filamentRgb = blendRgbStrings(
      prevRgb,
      targetRgb,
      Math.max(0.08, Math.min(0.95, 0.35 + band * 0.25 + (rand() - 0.5) * 0.2))
    )

    filaments.push({
      x0: Number((x0 + perpX * offsetStart).toFixed(2)),
      y0: Number((y0 + perpY * offsetStart).toFixed(2)),
      x1: Number((x1 + perpX * offsetEnd).toFixed(2)),
      y1: Number((y1 + perpY * offsetEnd).toFixed(2)),
      width: Number((1.6 + ridgeWeight * (4.6 - speedNorm * 1.4) + rand() * 1.8).toFixed(2)),
      rgb: filamentRgb,
      alpha: Number(
        Math.max(0.04, Math.min(0.24, (0.14 - speedNorm * 0.04) * ridgeWeight * (0.75 + rand() * 0.45))).toFixed(4)
      ),
    })
  }

  // Matte pigment paper-tooth grains scattered along smear body and edges
  const grainCount = Math.max(6, Math.min(20, Math.round(dist * 0.28) + 4))
  const grains: SmearGrain[] = []
  for (let g = 0; g < grainCount; g++) {
    const t = rand()
    const spread = (rand() - 0.5) * baseHalfWidth * 2.25
    const grainRgb = rand() < 0.65 ? carriedRgb : targetRgb
    grains.push({
      x: Number((x0 + dx * t + perpX * spread).toFixed(2)),
      y: Number((y0 + dy * t + perpY * spread).toFixed(2)),
      radius: Number((0.75 + rand() * 2.35).toFixed(2)),
      stretch: Number((1.15 + rand() * 1.85).toFixed(2)),
      angle: Number((angle + (rand() - 0.5) * 0.45).toFixed(3)),
      rgb: grainRgb,
      alpha: Number((0.12 + rand() * 0.24).toFixed(3)),
    })
  }

  return {
    dabs,
    filaments,
    grains,
    carriedRgb,
    speed: Number(dist.toFixed(2)),
    angle: Number(angle.toFixed(3)),
  }
}


