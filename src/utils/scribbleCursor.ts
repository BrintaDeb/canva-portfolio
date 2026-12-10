/**
 * Exact morphing cubic-Bezier scribble cursor geometry, organic harmonic breathing,
 * velocity-reactive kinematics, and smooth follower physics inspired by https://quang.studio/.
 *
 * Each keyframe encodes [M x, y] followed by 17 cubic-Bezier [c1x, c1y, c2x, c2y, x, y] segments
 * pre-shifted into the 96x96 viewport coordinate space (offset +450.036, +90.92).
 */

export const SCRIBBLE_CURSOR_VIEWBOX = 96
export const SCRIBBLE_CURSOR_SIZE_PX = 42

const OX = 450.036
const OY = 90.92
const CENTER = SCRIBBLE_CURSOR_VIEWBOX / 2

// Helper to shift raw Lottie coordinates into centered 96x96 SVG space
function shiftFrame(raw: readonly number[]): number[] {
  const out = new Array<number>(raw.length)
  for (let i = 0; i < raw.length; i += 2) {
    out[i] = Number((raw[i] + OX).toFixed(2))
    out[i + 1] = Number((raw[i + 1] + OY).toFixed(2))
  }
  return out
}

// Keyframe A (captured directly from Quang Studio live Lottie frame 0 / 4)
const RAW_FRAME_A = [
  -390.96, -38.35,
  -390.96, -38.35, -404.9, -12.88, -415.55, -20.55,
  -428.51, -29.87, -433.59, -36.17, -418.37, -40.98,
  -403.64, -45.63, -372.19, -27.33, -382.24, -15.6,
  -391.98, -4.24, -403.0, -29.98, -400.73, -44.77,
  -397.97, -62.67, -405.17, -57.42, -406.24, -60.37,
  -410.44, -64.54, -401.8, -70.95, -396.46, -67.1,
  -391.25, -63.34, -382.67, -22.87, -393.58, -20.28,
  -415.28, -15.11, -420.87, -26.77, -433.79, -44.95,
  -441.42, -55.7, -425.53, -71.62, -413.84, -65.52,
  -398.59, -57.57, -367.99, -38.08, -378.55, -24.49,
  -390.76, -8.76, -440.94, -16.0, -436.85, -35.49,
  -431.68, -60.14, -387.21, -24.01, -377.59, -47.29,
  -371.58, -61.86, -399.17, -80.16, -407.57, -66.82,
  -418.64, -49.23, -384.39, -27.55, -396.48, -10.63,
  -406.0, 2.7, -434.11, -30.94, -430.96, -47.01,
  -427.38, -65.26, -406.59, -72.37, -388.76, -67.08,
  -373.73, -62.62, -379.46, -27.97, -379.46, -27.97,
] as const

// Keyframe B (captured directly from Quang Studio live Lottie frame 2)
const RAW_FRAME_B = [
  -382.34, -21.86,
  -382.34, -21.86, -415.45, -7.49, -426.1, -15.16,
  -439.05, -24.49, -427.15, -55.2, -411.93, -60.01,
  -397.2, -64.66, -383.75, -26.89, -393.79, -15.17,
  -403.53, -3.8, -430.52, -23.25, -428.24, -38.04,
  -425.49, -55.93, -401.6, -62.78, -395.99, -63.3,
  -392.85, -63.59, -386.14, -63.49, -380.8, -59.63,
  -375.59, -55.87, -382.2, -31.44, -393.11, -28.85,
  -414.81, -23.68, -368.23, -22.01, -381.15, -40.2,
  -388.79, -50.94, -407.94, -58.29, -410.97, -48.27,
  -414.63, -35.65, -398.77, -20.4, -388.58, -22.52,
  -381.49, -23.07, -407.89, -44.93, -403.8, -64.41,
  -398.63, -89.07, -376.71, -0.67, -367.09, -23.95,
  -361.08, -38.52, -407.8, -86.75, -416.2, -73.41,
  -427.28, -55.82, -385.05, -48.48, -397.13, -31.56,
  -406.65, -18.23, -434.58, -37.77, -431.43, -53.84,
  -427.85, -72.08, -395.65, -72.22, -377.83, -66.93,
  -362.8, -62.47, -383.79, -27.75, -383.79, -27.75,
] as const

// Keyframe C (captured directly from Quang Studio live Lottie frame 6)
const RAW_FRAME_C = [
  -385.31, -21.15,
  -385.31, -21.15, -414.95, -12.36, -425.61, -20.03,
  -438.56, -29.36, -429.93, -46.99, -414.71, -51.8,
  -399.98, -56.45, -383.76, -26.89, -393.81, -15.17,
  -403.55, -3.8, -418.64, -26.15, -416.37, -40.95,
  -413.62, -58.84, -403.14, -60.47, -400.41, -62.04,
  -400.44, -64.0, -392.89, -66.71, -387.55, -62.85,
  -382.34, -59.09, -393.53, -27.28, -404.44, -24.68,
  -426.14, -19.51, -369.44, -19.35, -382.36, -37.53,
  -389.99, -48.28, -415.01, -55.36, -418.06, -45.34,
  -421.74, -32.71, -398.62, -20.57, -388.4, -22.71,
  -381.29, -23.27, -406.59, -49.33, -402.5, -68.82,
  -397.33, -93.47, -378.98, 3.03, -369.36, -20.25,
  -363.34, -34.82, -404.08, -83.91, -412.48, -70.57,
  -423.55, -52.97, -385.05, -48.5, -397.13, -31.58,
  -406.65, -18.26, -432.49, -38.22, -429.34, -54.29,
  -425.76, -72.53, -397.54, -72.1, -379.72, -66.81,
  -364.68, -62.35, -385.69, -27.75, -385.69, -27.75,
] as const

export const SCRIBBLE_KEYFRAMES: readonly number[][] = [
  shiftFrame(RAW_FRAME_A),
  shiftFrame(RAW_FRAME_B),
  shiftFrame(RAW_FRAME_C),
] as const

export interface ScribbleMorphOptions {
  /** Continuous elapsed time (seconds) driving organic per-vertex wave flutter even when idle */
  timeSec?: number
  /** Amplitude (SVG units in 96x96 space) of living harmonic wave breathing */
  breathAmp?: number
  /** Radial expansion scale (>1 blooms loops outward on hover, <1 tightens on click) */
  radialScale?: number
  /** Harmonic wave phase offset (radians) so secondary silk thread weaves counter-phase */
  waveOffsetRad?: number
}

/**
 * Builds an interpolated SVG cubic-Bezier path string `d` at normalized loop phase [0..1),
 * morphing seamlessly across all extracted Lottie scribble keyframes while adding organic
 * per-vertex harmonic undulation so fine threads stay gracefully alive even when stationary.
 */
export function interpolateScribblePath(
  phase01: number,
  options: ScribbleMorphOptions = {}
): string {
  const safePhase = Number.isFinite(phase01) ? ((phase01 % 1) + 1) % 1 : 0
  const count = SCRIBBLE_KEYFRAMES.length
  const scaled = safePhase * count
  const idxA = Math.floor(scaled) % count
  const idxB = (idxA + 1) % count
  const rawT = scaled - Math.floor(scaled)
  // Smooth cosine easing for organic hand-drawn Lottie breathing
  const t = 0.5 - 0.5 * Math.cos(rawT * Math.PI)

  const a = SCRIBBLE_KEYFRAMES[idxA]
  const b = SCRIBBLE_KEYFRAMES[idxB]

  const timeSec = Number.isFinite(options.timeSec) ? (options.timeSec as number) : 0
  const breathAmp = Number.isFinite(options.breathAmp) ? (options.breathAmp as number) : 0
  const radialScale = Number.isFinite(options.radialScale) ? (options.radialScale as number) : 1
  const waveOffset = Number.isFinite(options.waveOffsetRad) ? (options.waveOffsetRad as number) : 0

  const point = (idx: number): string => {
    const rawX = a[idx] + (b[idx] - a[idx]) * t
    const rawY = a[idx + 1] + (b[idx + 1] - a[idx + 1]) * t

    let x = CENTER + (rawX - CENTER) * radialScale
    let y = CENTER + (rawY - CENTER) * radialScale

    if (breathAmp > 0) {
      const seg = idx * 0.17
      const wx = Math.sin(timeSec * 2.7 + seg * 1.45 + waveOffset) * breathAmp
      const wy = Math.cos(timeSec * 2.25 + seg * 1.15 - waveOffset) * breathAmp
      x += wx
      y += wy
    }

    return `${x.toFixed(2)},${y.toFixed(2)}`
  }

  let d = `M${point(0)}`
  for (let i = 2; i < a.length; i += 6) {
    d += ` C${point(i)} ${point(i + 2)} ${point(i + 4)}`
  }
  return d
}

export interface CursorKinematics {
  /** Gentle continuous breathing scale (active even when mouse is completely still) */
  breathScale: number
  /** Primary thread ambient rotation (degrees) */
  primaryRotateDeg: number
  /** Secondary counter-rotating ghost thread angle (degrees) */
  secondaryRotateDeg: number
  /** Directional stretch along pointer movement vector */
  stretchX: number
  /** Orthogonal squash preserving perceived area */
  squashY: number
  /** Movement heading angle (degrees) */
  velocityAngleDeg: number
  /** Normalized kinetic energy [0..1] combining speed, hover, press & scroll */
  energy: number
  /** Animated orbiting spark bead position inside 96x96 viewBox */
  sparkX: number
  sparkY: number
}

/**
 * Computes continuous creative cursor kinematics for both stationary (idle breathing,
 * counter-rotating threads, orbiting ink spark) and moving/interactive states.
 */
export function computeCursorKinematics(params: {
  timeSec: number
  vx: number
  vy: number
  isHovering: boolean
  isPressed: boolean
  scrollPulse?: number
}): CursorKinematics {
  const t = Number.isFinite(params.timeSec) ? params.timeSec : 0
  const vx = Number.isFinite(params.vx) ? params.vx : 0
  const vy = Number.isFinite(params.vy) ? params.vy : 0
  const scrollPulse = Number.isFinite(params.scrollPulse) ? Math.abs(params.scrollPulse as number) : 0

  const speed = Math.hypot(vx, vy)
  const speedNorm = Math.min(1, speed / 34)
  const scrollNorm = Math.min(0.6, scrollPulse / 25)
  const stateBoost = params.isPressed ? 0.55 : params.isHovering ? 0.32 : 0
  const energy = Number(Math.min(1, speedNorm * 0.72 + scrollNorm * 0.35 + stateBoost).toFixed(3))

  // Alive continuous breathing even when pointer is 100% still
  const idleWave = Math.sin(t * 2.15)
  const baseScale = params.isPressed ? 0.8 : params.isHovering ? 1.28 : 1.0
  const breathScale = Number((baseScale + idleWave * (params.isHovering ? 0.065 : 0.045)).toFixed(3))

  // Continuous slow graceful orbital thread drift (counter-rotating primary & ghost threads)
  const primaryRotateDeg = Number(((t * 14 + Math.sin(t * 1.4) * 16) % 360).toFixed(2))
  const secondaryRotateDeg = Number(((-t * 19 + Math.cos(t * 1.8) * 20) % 360).toFixed(2))

  // Subtle calligraphic stretch in direction of travel
  const stretchAmt = Math.min(0.24, speedNorm * 0.24)
  const stretchX = Number((1 + stretchAmt).toFixed(3))
  const squashY = Number((1 - stretchAmt * 0.48).toFixed(3))
  const velocityAngleDeg = speed > 0.4 ? Number(((Math.atan2(vy, vx) * 180) / Math.PI).toFixed(2)) : 0

  // Delicate orbiting ink-spark bead tracing a living Lissajous loop around the knot
  const orbitRadius = params.isHovering ? 34 : 29
  const sparkX = Number((CENTER + Math.cos(t * 2.9) * orbitRadius * 0.88).toFixed(2))
  const sparkY = Number((CENTER + Math.sin(t * 4.35 + 0.6) * orbitRadius * 0.76).toFixed(2))

  return {
    breathScale,
    primaryRotateDeg,
    secondaryRotateDeg,
    stretchX,
    squashY,
    velocityAngleDeg,
    energy,
    sparkX,
    sparkY,
  }
}

/**
 * Advances the trailing cursor position toward the pointer smoothly using exponential smoothing.
 */
export function stepCursorFollower(
  current: { x: number; y: number },
  target: { x: number; y: number },
  lerp = 0.24
): { x: number; y: number; settled: boolean } {
  const safeLerp = Math.max(0.05, Math.min(1, lerp))
  const nextX = current.x + (target.x - current.x) * safeLerp
  const nextY = current.y + (target.y - current.y) * safeLerp
  const settled = Math.hypot(target.x - nextX, target.y - nextY) < 0.2
  return {
    x: Number(nextX.toFixed(2)),
    y: Number(nextY.toFixed(2)),
    settled,
  }
}
