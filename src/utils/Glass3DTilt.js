/**
 * Glass3DTilt.js
 * Liquid Water-Glass panel controller:
 * - Ultra-subtle pointer-driven micro-tilt (capped <= 1.4deg) on hover-capable desktops
 * - Pointer-tracked luminous water reflection (--mx, --my, --water-angle)
 * - Tactile expanding water surface ripple rings on hover entry, gentle sweep, and mobile touch tap
 * - Automatically skips 3D tilt on touch/coarse-pointer devices while preserving responsive touch ripples
 */
export const MAX_PANEL_TILT_DEG = 1.4
export const DEFAULT_PANEL_TILT_DEG = 1.15

/**
 * Pure helper computing capped subtle tilt angles from normalized [0..1] pointer coordinates.
 */
export function computeSubtlePanelTilt(px, py, maxTilt = DEFAULT_PANEL_TILT_DEG) {
  const safePx = Number.isFinite(px) ? Math.min(1, Math.max(0, px)) : 0.5
  const safePy = Number.isFinite(py) ? Math.min(1, Math.max(0, py)) : 0.5
  const cappedMax = Number.isFinite(maxTilt)
    ? Math.min(Math.max(maxTilt, 0), MAX_PANEL_TILT_DEG)
    : DEFAULT_PANEL_TILT_DEG

  const rx = Number(((0.5 - safePy) * cappedMax).toFixed(2))
  const ry = Number(((safePx - 0.5) * cappedMax).toFixed(2))
  return { rx, ry, cappedMax }
}

/**
 * Pure helper computing water ripple ring geometry clamped neatly inside panel bounds.
 */
export function computeWaterRipple(x, y, width, height) {
  const safeW = Number.isFinite(width) && width > 0 ? width : 240
  const safeH = Number.isFinite(height) && height > 0 ? height : 180
  const clampedX = Number.isFinite(x) ? Math.min(safeW, Math.max(0, x)) : safeW * 0.5
  const clampedY = Number.isFinite(y) ? Math.min(safeH, Math.max(0, y)) : safeH * 0.5
  const maxSpan = Math.hypot(
    Math.max(clampedX, safeW - clampedX),
    Math.max(clampedY, safeH - clampedY)
  )
  const diameter = Math.round(Math.min(Math.max(maxSpan * 1.45, 140), 540))
  return {
    x: Number(clampedX.toFixed(1)),
    y: Number(clampedY.toFixed(1)),
    diameter,
  }
}

function ensureRippleLayer(el) {
  let layer = el.querySelector(':scope > .water-ripple-layer')
  if (!layer) {
    layer = document.createElement('span')
    layer.className = 'water-ripple-layer'
    layer.setAttribute('aria-hidden', 'true')
    el.prepend(layer)
  }
  return layer
}

function spawnWaterRipple(el, clientX, clientY, variant = 'soft') {
  const rect = el.getBoundingClientRect()
  if (rect.width < 20 || rect.height < 20) return
  const layer = ensureRippleLayer(el)

  // Keep DOM lean: max 3 concurrent ripples per panel
  while (layer.children.length >= 3) {
    layer.firstElementChild?.remove()
  }

  const { x, y, diameter } = computeWaterRipple(
    clientX - rect.left,
    clientY - rect.top,
    rect.width,
    rect.height
  )

  const ring = document.createElement('span')
  ring.className = `water-ripple water-ripple--${variant}`
  ring.style.left = `${x}px`
  ring.style.top = `${y}px`
  ring.style.width = `${diameter}px`
  ring.style.height = `${diameter}px`

  layer.appendChild(ring)
  ring.addEventListener(
    'animationend',
    () => {
      ring.remove()
    },
    { once: true }
  )
  // Safety cleanup if tab was backgrounded
  window.setTimeout(() => {
    if (ring.isConnected) ring.remove()
  }, 1400)
}

export function initGlass3DTilt(selector = '.js-glass-3d', maxTilt = DEFAULT_PANEL_TILT_DEG) {
  if (typeof window === 'undefined') return
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const isTouchDevice = window.matchMedia('(hover: none), (pointer: coarse)').matches

  const effectiveTilt = Math.min(
    Number.isFinite(maxTilt) ? Math.max(maxTilt, 0) : DEFAULT_PANEL_TILT_DEG,
    MAX_PANEL_TILT_DEG
  )

  const cards = document.querySelectorAll(selector)
  cards.forEach((card) => {
    const el = card
    if (el.dataset.tiltBound === '1') return
    el.dataset.tiltBound = '1'
    el.classList.add('has-water-panel')

    if (reducedMotion) return
    ensureRippleLayer(el)

    let lastRippleAt = 0

    // Crisp tactile water ripple on click or mobile touch tap
    el.addEventListener(
      'pointerdown',
      (e) => {
        const now = performance.now()
        if (now - lastRippleAt < 140) return
        lastRippleAt = now
        spawnWaterRipple(el, e.clientX, e.clientY, 'tap')
      },
      { passive: true }
    )

    // Desktop hover: subtle water refraction glow, micro-tilt, and soft entry/drift ripples
    if (isTouchDevice) return

    el.addEventListener(
      'pointerenter',
      (e) => {
        if (e.pointerType === 'touch') return
        const now = performance.now()
        if (now - lastRippleAt > 260) {
          lastRippleAt = now
          spawnWaterRipple(el, e.clientX, e.clientY, 'soft')
        }
      },
      { passive: true }
    )

    el.addEventListener(
      'mousemove',
      (e) => {
        const rect = el.getBoundingClientRect()
        const px = (e.clientX - rect.left) / Math.max(rect.width, 1)
        const py = (e.clientY - rect.top) / Math.max(rect.height, 1)
        const { rx, ry } = computeSubtlePanelTilt(px, py, effectiveTilt)
        const angle = (Math.atan2(py - 0.5, px - 0.5) * 180) / Math.PI + 125

        el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
        el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
        el.style.setProperty('--water-angle', `${angle.toFixed(1)}deg`)
        el.style.transform = `perspective(1600px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-1.5px)`
      },
      { passive: true }
    )

    el.addEventListener('mouseleave', () => {
      el.style.transform = ''
    })
  })
}

export default initGlass3DTilt
