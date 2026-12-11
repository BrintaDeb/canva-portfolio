export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export interface SectionTransitionState {
  inView: boolean
  shouldReveal: boolean
  progress: number
  slideY: number
  opacity: number
}

/**
 * Computes normalized visibility progress [0, 1] as a section traverses the viewport.
 */
export function computeSectionProgress(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number
): number {
  const safeVh = Math.max(viewportHeight, 1)
  const totalTravel = safeVh + Math.max(rectHeight, 1)
  const traveled = safeVh - rectTop
  return clamp(traveled / totalTravel, 0, 1)
}

/**
 * Pure helper computing smooth fade-and-slide section transition state.
 * Guarantees `shouldReveal` is true once a section reaches or passes the reveal line
 * (including fast scrolls or anchor jumps past the section), so sections never stay hidden.
 */
export function computeSectionTransitionState(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number,
  revealThresholdRatio = 0.94,
  maxSlidePx = 44
): SectionTransitionState {
  const safeVh = Math.max(viewportHeight, 1)
  const safeHeight = Math.max(rectHeight, 1)
  const rectBottom = rectTop + safeHeight
  const triggerY = safeVh * clamp(revealThresholdRatio, 0.1, 1)

  const inView = rectTop < safeVh && rectBottom > 0
  const shouldReveal = rectTop <= triggerY

  // Entrance ratio [0, 1] across the lower ~38% of the viewport into settled reading band
  const enterStart = safeVh * 1.02
  const enterEnd = safeVh * 0.64
  const entranceT = clamp((enterStart - rectTop) / Math.max(enterStart - enterEnd, 1), 0, 1)
  // Smooth cubic ease-out for fluid arrival
  const eased = 1 - Math.pow(1 - entranceT, 3)

  const progress = computeSectionProgress(rectTop, safeHeight, safeVh)
  const slideY = Number(((1 - eased) * maxSlidePx).toFixed(2))
  const opacity = Number(clamp(eased, 0, 1).toFixed(3))

  return {
    inView,
    shouldReveal,
    progress: Number(progress.toFixed(4)),
    slideY,
    opacity,
  }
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
 * Initializes editorial section fade-and-slide transitions, hover spotlights,
 * smooth scroll-linked parallax planes, and scroll-triggered reveal choreography.
 */
export function initSectionChoreography(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {}
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const cleanups: Array<() => void> = []

  // 0. Smooth Fade & Slide Section Transitions across all major portfolio bands
  const sectionTargets = Array.from(
    document.querySelectorAll<HTMLElement>(
      'main > section:not(#hero), main > .a-separator, main > .editorial-ribbon, footer.site-foot'
    )
  )

  if (sectionTargets.length > 0) {
    const settleTimers = new WeakMap<HTMLElement, number>()

    const revealSection = (el: HTMLElement, immediate = false) => {
      if (el.classList.contains('is-section-in')) return
      el.classList.add('is-section-in')
      if (immediate || prefersReduced) {
        el.classList.add('is-section-settled')
        return
      }
      const existing = settleTimers.get(el)
      if (existing) window.clearTimeout(existing)
      const timer = window.setTimeout(() => {
        el.classList.add('is-section-settled')
      }, 940)
      settleTimers.set(el, timer)
    }

    sectionTargets.forEach((el) => {
      const isSeparator =
        el.classList.contains('a-separator') || el.classList.contains('editorial-ribbon')
      if (!el.hasAttribute('data-section-transition')) {
        el.setAttribute('data-section-transition', isSeparator ? 'fade-glide' : 'fade-slide')
      }
    })

    if (prefersReduced || !('IntersectionObserver' in window)) {
      sectionTargets.forEach((el) => revealSection(el, true))
    } else {
      const pendingSections = new Set<HTMLElement>()

      const sectionObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const target = entry.target as HTMLElement
            const vh = window.innerHeight || 900
            const state = computeSectionTransitionState(
              entry.boundingClientRect.top,
              entry.boundingClientRect.height,
              vh
            )
            if (entry.isIntersecting || state.shouldReveal) {
              revealSection(target)
              pendingSections.delete(target)
              sectionObserver.unobserve(target)
            }
          })
        },
        { threshold: 0.01, rootMargin: '0px 0px -4% 0px' }
      )

      const syncSectionsInView = (immediate = false) => {
        const vh = window.innerHeight || 900
        for (const el of Array.from(pendingSections)) {
          const rect = el.getBoundingClientRect()
          const state = computeSectionTransitionState(rect.top, rect.height, vh)
          if (state.shouldReveal) {
            revealSection(el, immediate)
            pendingSections.delete(el)
            sectionObserver.unobserve(el)
          }
        }
      }

      sectionTargets.forEach((el) => {
        const rect = el.getBoundingClientRect()
        const state = computeSectionTransitionState(rect.top, rect.height, window.innerHeight || 900)
        if (state.shouldReveal) {
          revealSection(el, true)
        } else {
          pendingSections.add(el)
          sectionObserver.observe(el)
        }
      })

      let secRaf = false
      const onScrollCheck = () => {
        if (pendingSections.size === 0 || secRaf) return
        secRaf = true
        requestAnimationFrame(() => {
          secRaf = false
          syncSectionsInView(false)
        })
      }

      const onHashChange = () => {
        window.setTimeout(() => syncSectionsInView(false), 80)
      }

      window.addEventListener('scroll', onScrollCheck, { passive: true })
      window.addEventListener('resize', onScrollCheck, { passive: true })
      window.addEventListener('hashchange', onHashChange, { passive: true })

      cleanups.push(() => {
        sectionObserver.disconnect()
        window.removeEventListener('scroll', onScrollCheck)
        window.removeEventListener('resize', onScrollCheck)
        window.removeEventListener('hashchange', onHashChange)
      })
    }
  }

  // 1. Scroll-reveal editorial sub-items with immediate fallback visibility
  const revealItems = Array.from(
    document.querySelectorAll<HTMLElement>('[data-reveal]')
  )

  if (prefersReduced || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('is-revealed'))
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting || entry.boundingClientRect.top <= (window.innerHeight || 900) * 0.96) {
            entry.target.classList.add('is-revealed')
            revealObserver.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.04, rootMargin: '0px 0px -30px 0px' }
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
