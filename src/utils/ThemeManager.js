import Emitter from './Emitter'

class ThemeManager {
  constructor() {
    this.currentTheme = 'minimalglass'
    this.themes = [
      {
        id: 'minimalglass',
        name: 'Minimal Glass',
        tagline: 'Faint sketch canvas & 3D frosted glass',
        primary: '#f4f2ed',
        secondary: '#111111',
        accent: '#ff5a45',
        badge: 'Studio',
        isDark: false,
      },
      {
        id: 'obsidian',
        name: 'Obsidian Glass',
        tagline: 'Dark slate frosted glass',
        primary: '#0f0f10',
        secondary: '#f4f2ed',
        accent: '#ff5a45',
        badge: 'Dark',
        isDark: true,
      },
      {
        id: 'monochrome',
        name: 'Pure Mono',
        tagline: 'Cool monochrome glass',
        primary: '#f5f5f7',
        secondary: '#0a0a0a',
        accent: '#111111',
        badge: 'Mono',
        isDark: false,
      },
    ]

    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('bd_theme_v4')
        if (saved && this.themes.some((t) => t.id === saved)) {
          this.currentTheme = saved
        }
      } catch (_) {}

      this.applyTheme(this.currentTheme, false)
    }
  }

  cycleTheme() {
    const currentIndex = this.themes.findIndex((t) => t.id === this.currentTheme)
    const nextIndex = (currentIndex + 1) % this.themes.length
    const nextTheme = this.themes[nextIndex]
    this.applyTheme(nextTheme.id, true)
    return nextTheme
  }

  applyTheme(themeId, emitEvents = true) {
    if (typeof document === 'undefined') return
    const theme = this.themes.find((t) => t.id === themeId) || this.themes[0]
    this.currentTheme = theme.id

    const html = document.documentElement
    html.setAttribute('data-theme', theme.id)

    if (theme.isDark) {
      html.classList.add('theme-is-dark')
      html.classList.remove('theme-is-light', 'theme-contrasted')
    } else {
      html.classList.add('theme-is-light', 'theme-contrasted')
      html.classList.remove('theme-is-dark')
    }

    try {
      localStorage.setItem('bd_theme_v4', theme.id)
    } catch (_) {}

    const metaThemeColor = document.querySelector('meta[name="theme-color"]')
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', theme.primary)
    }

    if (emitEvents) {
      Emitter.emit('contrastchange', theme.isDark ? 'dark' : 'contrasted')
      Emitter.emit('themechange', theme)
      window.dispatchEvent(
        new CustomEvent('theme:change', {
          detail: { theme: theme.id, themeData: theme, isDark: theme.isDark },
        })
      )
    }
  }

  setTheme(themeId) {
    this.applyTheme(themeId, true)
  }

  getTheme() {
    return this.currentTheme
  }

  getCurrentThemeData() {
    return this.themes.find((t) => t.id === this.currentTheme) || this.themes[0]
  }

  getThemes() {
    return this.themes
  }
}

export const themeManager = new ThemeManager()
export default themeManager
