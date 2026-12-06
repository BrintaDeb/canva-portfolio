export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * Computes normalized visibility progress [0, 1] as a section traverses the viewport.
 */
export function computeSectionProgress(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number
): number {
  const totalTravel = viewportHeight + Math.max(rectHeight, 1)
  const traveled = viewportHeight - rectTop
  return clamp(traveled / totalTravel, 0, 1)
}

/**
 * Maps section progress [0, 1] and parallax depth multiplier to a bounded Y translation in px.
 */
export function computeParallaxOffset(
  progress: number,
  depth: number,
  maxShiftPx = 56
): number {
  const centered = (clamp(progress, 0, 1) - 0.5) * 2 // [-1, 1]
  const raw = centered * depth * maxShiftPx
  return Number(clamp(raw, -maxShiftPx * 1.5, maxShiftPx * 1.5).toFixed(2))
}

/**
 * Computes clamped percentage coordinates [0, 100] for cursor-driven ambient spotlights.
 */
export function computeSpotlightPercent(
  clientX: number,
  clientY: number,
  rectLeft: number,
  rectTop: number,
  rectWidth: number,
  rectHeight: number
): { x: number; y: number } {
  const w = Math.max(rectWidth, 1)
  const h = Math.max(rectHeight, 1)
  const x = clamp(((clientX - rectLeft) / w) * 100, 0, 100)
  const y = clamp(((clientY - rectTop) / h) * 100, 0, 100)
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  }
}

/**
 * Initializes editorial section hover spotlights, smooth scroll-linked parallax planes,
 * scroll-triggered reveal choreography, and sibling focus dimming across the page.
 */
export function initSectionChoreography(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {}
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const cleanups: Array<() => void> = []

  // 1. Scroll-reveal sections & editorial items with immediate fallback visibility
  const revealItems = Array.from(
    document.querySelectorAll<HTMLElement>('[data-reveal]')
  )

  if (prefersReduced || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('is-revealed'))
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed')
            revealObserver.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    )

    revealItems.forEach((el) => {
      const rect = el.getBoundingClientRect()
      if (rect.top < window.innerHeight * 0.96) {
        el.classList.add('is-revealed')
      } else {
        revealObserver.observe(el)
      }
    })

    cleanups.push(() => revealObserver.disconnect())
  }

  // 2. Section hover-tracked ambient surface spotlight + active hover elevation class
  const hoverSections = Array.from(
    document.querySelectorAll<HTMLElement>('[data-hover-section]')
  )

  if (!window.matchMedia('(hover: none)').matches) {
    hoverSections.forEach((sec) => {
      const onMove = (e: MouseEvent) => {
        const rect = sec.getBoundingClientRect()
        const { x, y } = computeSpotlightPercent(
          e.clientX,
          e.clientY,
          rect.left,
          rect.top,
          rect.width,
          rect.height
        )
        sec.style.setProperty('--section-mx', `${x}%`)
        sec.style.setProperty('--section-my', `${y}%`)
      }
      const onEnter = () => sec.classList.add('is-section-hovered')
      const onLeave = () => sec.classList.remove('is-section-hovered')

      sec.addEventListener('mousemove', onMove, { passive: true })
      sec.addEventListener('mouseenter', onEnter, { passive: true })
      sec.addEventListener('mouseleave', onLeave, { passive: true })

      cleanups.push(() => {
        sec.removeEventListener('mousemove', onMove)
        sec.removeEventListener('mouseenter', onEnter)
        sec.removeEventListener('mouseleave', onLeave)
      })
    })
  }

  // 3. Continuous scroll-linked multi-plane parallax & subtle scroll progress CSS vars
  const parallaxNodes = Array.from(
    document.querySelectorAll<HTMLElement>('[data-parallax]')
  )
  const scrollSections = Array.from(
    document.querySelectorAll<HTMLElement>('[data-scroll-section]')
  )

  if (!prefersReduced && (parallaxNodes.length > 0 || scrollSections.length > 0)) {
    let rafPending = false

    const updateParallax = () => {
      rafPending = false
      const vh = window.innerHeight || 900

      for (const sec of scrollSections) {
        const rect = sec.getBoundingClientRect()
        if (rect.bottom < -120 || rect.top > vh + 120) continue
        const p = computeSectionProgress(rect.top, rect.height, vh)
        sec.style.setProperty('--scroll-p', p.toFixed(4))
      }

      for (const node of parallaxNodes) {
        const depth = parseFloat(node.dataset.parallax || '0.3')
        const host = node.closest<HTMLElement>('section') || node
        const rect = host.getBoundingClientRect()
        if (rect.bottom < -150 || rect.top > vh + 150) continue
        const p = computeSectionProgress(rect.top, rect.height, vh)
        const offset = computeParallaxOffset(p, depth, 44)
        node.style.setProperty('--parallax-y', `${offset}px`)
      }
    }

    const onScroll = () => {
      if (!rafPending) {
        rafPending = true
        requestAnimationFrame(updateParallax)
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    updateParallax()

    cleanups.push(() => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    })
  }

  return () => {
    cleanups.forEach((fn) => fn())
  }
}
