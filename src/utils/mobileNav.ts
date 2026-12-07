/**
 * Pure navigation & mobile drawer state helpers.
 * Decoupled from DOM so mobile menu routing, overlay visibility, and viewport rules
 * can be deterministically unit-tested.
 */

export type ActivePageId = 'home' | 'about' | 'work' | 'services' | 'contact'

export interface MobileNavItem {
  id: string
  index: string
  label: string
  href: string
  glyph: '↗' | '→'
  isAnchor: boolean
  isCurrent: boolean
}

export interface OverlayVisibilityState {
  mobileNavOpen: boolean
  lightboxOpen: boolean
  resumeOpen: boolean
  proposalOpen: boolean
  quoteOpen: boolean
  musicDrawerOpen?: boolean
}

export type AnchorAction =
  | { type: 'scroll-top' }
  | { type: 'scroll-hash'; hash: string }
  | { type: 'navigate'; href: string }

export const MOBILE_NAV_BREAKPOINT = 768

/**
 * Builds page-aware navigation links for the mobile drawer so same-page sections
 * scroll smoothly without full page reloads, while cross-page routes stay clean.
 */
export function buildMobileNavLinks(activePage: ActivePageId | string = 'home'): MobileNavItem[] {
  const isHome = activePage === 'home'

  return [
    {
      id: 'home',
      index: '01',
      label: 'Overview',
      href: isHome ? '#hero' : '/',
      glyph: isHome ? '→' : '↗',
      isAnchor: isHome,
      isCurrent: activePage === 'home',
    },
    {
      id: 'about',
      index: '02',
      label: 'About',
      href: isHome ? '#about' : '/about',
      glyph: isHome ? '→' : '↗',
      isAnchor: isHome,
      isCurrent: activePage === 'about',
    },
    {
      id: 'work',
      index: '03',
      label: 'Work Archive',
      href: '/work',
      glyph: '↗',
      isAnchor: false,
      isCurrent: activePage === 'work',
    },
    {
      id: 'process',
      index: '04',
      label: '7-Day Process',
      href: isHome ? '#process' : '/#process',
      glyph: '→',
      isAnchor: true,
      isCurrent: false,
    },
    {
      id: 'services',
      index: '05',
      label: 'Services',
      href: isHome ? '#services' : '/#services',
      glyph: '→',
      isAnchor: true,
      isCurrent: activePage === 'services',
    },
    {
      id: 'contact',
      index: '06',
      label: 'Contact',
      href: isHome ? '#contact' : '/#contact',
      glyph: '→',
      isAnchor: true,
      isCurrent: activePage === 'contact',
    },
  ]
}

/**
 * Resolves how a navigation click should behave given the target href and current pathname.
 */
export function resolveNavAction(href: string, currentPathname: string): AnchorAction {
  const cleanHref = (href || '').trim()
  const cleanPath = (currentPathname || '/').replace(/\/+$/, '') || '/'

  if (!cleanHref) return { type: 'scroll-top' }

  if (cleanHref === '#hero' || cleanHref === '#top') {
    return { type: 'scroll-top' }
  }

  if (cleanHref.startsWith('#')) {
    return { type: 'scroll-hash', hash: cleanHref }
  }

  if (cleanHref.includes('#')) {
    const [pathPart, hashPart] = cleanHref.split('#')
    const targetPath = (pathPart || '/').replace(/\/+$/, '') || '/'
    if (targetPath === cleanPath && hashPart) {
      return hashPart === 'hero' || hashPart === 'top'
        ? { type: 'scroll-top' }
        : { type: 'scroll-hash', hash: `#${hashPart}` }
    }
    return { type: 'navigate', href: cleanHref }
  }

  const normalizedHrefPath = cleanHref.replace(/\/+$/, '') || '/'
  if (normalizedHrefPath === cleanPath) {
    return { type: 'scroll-top' }
  }

  return { type: 'navigate', href: cleanHref }
}

/**
 * Returns true if the bottom Spotlight Dock should be hidden because any modal
 * or the mobile navigation drawer is currently open.
 */
export function shouldHideSpotlightDock(state: OverlayVisibilityState): boolean {
  return Boolean(
    state.mobileNavOpen ||
      state.lightboxOpen ||
      state.resumeOpen ||
      state.proposalOpen ||
      state.quoteOpen ||
      state.musicDrawerOpen
  )
}

/**
 * Returns true when viewport width crosses back into desktop navigation mode
 * so an open mobile drawer automatically dismisses and unlocks scroll.
 */
export function shouldCloseDrawerOnViewport(
  viewportWidth: number,
  breakpoint: number = MOBILE_NAV_BREAKPOINT
): boolean {
  return viewportWidth >= breakpoint
}
