/**
 * Glass3DTilt.js
 * Pointer-driven 3D perspective & frosted glass glare (automatically skips touch-only mobile devices
 * so Android & iOS stay 60fps with zero stuck hover transforms).
 */
export function initGlass3DTilt(selector = '.js-glass-3d', maxTilt = 5) {
  if (typeof window === 'undefined') return
  if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return

  const cards = document.querySelectorAll(selector)
  cards.forEach((card) => {
    const el = card
    if (el.dataset.tiltBound === '1') return
    el.dataset.tiltBound = '1'

    el.addEventListener(
      'mousemove',
      (e) => {
        const rect = el.getBoundingClientRect()
        const px = (e.clientX - rect.left) / Math.max(rect.width, 1)
        const py = (e.clientY - rect.top) / Math.max(rect.height, 1)
        const rx = (0.5 - py) * maxTilt
        const ry = (px - 0.5) * maxTilt

        el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
        el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
        el.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`
      },
      { passive: true }
    )

    el.addEventListener('mouseleave', () => {
      el.style.transform = ''
    })
  })
}
export default initGlass3DTilt
