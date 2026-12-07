export type RevealVariant = 'fadeUp' | 'fadeIn' | 'slideLeft' | 'slideRight' | 'scaleUp'

export interface RevealConfigOptions {
  variant?: RevealVariant
  delay?: number
  duration?: number
  distance?: number
  amount?: 'some' | 'all' | number
  once?: boolean
  reducedMotion?: boolean
}

export interface RevealStateValues {
  opacity: number
  x?: number
  y?: number
  scale?: number
}

export interface ResolvedRevealMotion {
  initial: RevealStateValues
  whileInView: RevealStateValues
  transition: {
    duration: number
    delay: number
    ease: [number, number, number, number]
  }
  viewport: {
    once: boolean
    amount: 'some' | 'all' | number
    margin: string
  }
}

export const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

/**
 * Computes a bounded editorial stagger delay in seconds for sibling elements.
 */
export function computeStaggerDelay(
  index: number,
  stepSeconds = 0.08,
  baseDelay = 0,
  maxDelay = 0.48
): number {
  const safeIndex = Math.max(0, Math.floor(index))
  const safeStep = Math.max(0, stepSeconds)
  const raw = Math.max(0, baseDelay) + safeIndex * safeStep
  return Number(Math.min(maxDelay, raw).toFixed(3))
}

/**
 * Resolves subtle Framer Motion initial/whileInView/transition/viewport settings
 * with full reduced-motion support.
 */
export function resolveRevealMotion(options: RevealConfigOptions = {}): ResolvedRevealMotion {
  const {
    variant = 'fadeUp',
    delay = 0,
    duration = 0.65,
    distance = 20,
    amount = 0.12,
    once = true,
    reducedMotion = false,
  } = options

  const safeDistance = Math.max(0, Math.min(48, distance))
  const safeDuration = Math.max(0.15, Math.min(1.2, duration))
  const safeDelay = Math.max(0, Math.min(0.8, delay))

  if (reducedMotion) {
    return {
      initial: { opacity: 1, x: 0, y: 0, scale: 1 },
      whileInView: { opacity: 1, x: 0, y: 0, scale: 1 },
      transition: { duration: 0.01, delay: 0, ease: EDITORIAL_EASE },
      viewport: { once, amount: 'some', margin: '0px' },
    }
  }

  let initial: RevealStateValues
  switch (variant) {
    case 'fadeIn':
      initial = { opacity: 0 }
      break
    case 'slideLeft':
      initial = { opacity: 0, x: safeDistance }
      break
    case 'slideRight':
      initial = { opacity: 0, x: -safeDistance }
      break
    case 'scaleUp':
      initial = { opacity: 0, y: Math.round(safeDistance * 0.6), scale: 0.98 }
      break
    case 'fadeUp':
    default:
      initial = { opacity: 0, y: safeDistance }
      break
  }

  const whileInView: RevealStateValues = {
    opacity: 1,
    ...(initial.x !== undefined ? { x: 0 } : {}),
    ...(initial.y !== undefined ? { y: 0 } : {}),
    ...(initial.scale !== undefined ? { scale: 1 } : {}),
  }

  return {
    initial,
    whileInView,
    transition: {
      duration: safeDuration,
      delay: safeDelay,
      ease: EDITORIAL_EASE,
    },
    viewport: {
      once,
      amount,
      margin: '0px 0px -36px 0px',
    },
  }
}
