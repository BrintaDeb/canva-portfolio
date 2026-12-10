/**
 * Pure interaction math and scroll-spy helpers for the creative SiteHead navigation bar.
 */

export interface BoxRect {
  left: number
  top: number
  width: number
  height: number
}

export interface MagneticOffset {
  tx: number
  ty: number
}

export interface NavGliderMetrics {
  x: number
  width: number
}

export interface SectionMeasure {
  id: string
  top: number
  bottom: number
}

/**
 * Computes a smooth, bounded magnetic pull offset in pixels toward a pointer position.
 */
export function computeMagneticOffset(
  cursorX: number,
  cursorY: number,
  rect: BoxRect,
  maxShift = 6
): MagneticOffset {
  const safeMax = Number.isFinite(maxShift) && maxShift > 0 ? maxShift : 0
  if (
    safeMax === 0 ||
    !Number.isFinite(cursorX) ||
    !Number.isFinite(cursorY) ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height) ||
    rect.width <= 0 ||
    rect.height <= 0
  ) {
    return { tx: 0, ty: 0 }
  }

  const cx = rect.left + rect.width * 0.5
  const cy = rect.top + rect.height * 0.5
  const nx = Math.max(-1, Math.min(1, (cursorX - cx) / (rect.width * 0.5)))
  const ny = Math.max(-1, Math.min(1, (cursorY - cy) / (rect.height * 0.5)))

  return {
    tx: Number((nx * safeMax).toFixed(2)),
    ty: Number((ny * safeMax * 0.65).toFixed(2)),
  }
}

/**
 * Computes relative X offset and width for the fluid nav glider bar inside <nav>.
 */
export function computeNavGliderMetrics(linkRect: BoxRect, navRect: BoxRect): NavGliderMetrics {
  const x = Number.isFinite(linkRect.left - navRect.left)
    ? Math.max(0, linkRect.left - navRect.left)
    : 0
  const width = Number.isFinite(linkRect.width) && linkRect.width > 0 ? linkRect.width : 0
  return {
    x: Number(x.toFixed(1)),
    width: Number(width.toFixed(1)),
  }
}

/**
 * Clamps page scroll progress neatly to [0, 1] for the header spectrum progress hairline.
 */
export function computeScrollProgressRatio(
  scrollY: number,
  scrollHeight: number,
  innerHeight: number
): number {
  const maxScroll = Math.max(1, scrollHeight - innerHeight)
  const raw = (Number.isFinite(scrollY) ? scrollY : 0) / maxScroll
  return Number(Math.max(0, Math.min(1, raw)).toFixed(4))
}

/**
 * Resolves which top-level navigation section is active for a given viewport focal line.
 */
export function resolveActiveSectionId(
  sections: SectionMeasure[],
  focalY: number,
  fallbackId = 'home'
): string {
  if (!Array.isArray(sections) || sections.length === 0) return fallbackId

  for (const section of sections) {
    if (focalY >= section.top && focalY < section.bottom) {
      return section.id
    }
  }

  if (focalY < sections[0].top) return sections[0].id
  return sections[sections.length - 1].id
}
