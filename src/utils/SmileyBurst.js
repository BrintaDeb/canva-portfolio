import Emitter from './Emitter'

/**
 * Interactive floating smiley particle burst engine for bento sections.
 */
export default class SmileyBurst {
  constructor(sectionEl, canvasEl, cellSelector, options = {}) {
    this.el = sectionEl
    this.canvas = canvasEl
    this.ctx = canvasEl ? canvasEl.getContext('2d') : null
    this.cellSelector = cellSelector
    this.countRange = options.countRange || [2, 5]
    this.throttleMs = options.throttleMs ?? 120
    this.smileys = []
    this.lastThrow = 0
    this.isTicking = false
    this.bounding = { left: 0, top: 0, width: 0, height: 0 }

    if (!this.el || !this.canvas || !this.ctx) return

    this.mainImg = new Image(100, 100)
    this.mainImg.src = '/images/asset-smiley--main.svg'

    this.contrastedImg = new Image(100, 100)
    this.contrastedImg.src = '/images/asset-smiley--contrasted.svg'

    this.onTick = this.onTick.bind(this)
    this.setSize = this.setSize.bind(this)

    this.setSize()
    this.bindEvents()
  }

  setSize() {
    if (!this.el || !this.canvas) return
    const nextW = this.el.clientWidth
    const nextH = this.el.clientHeight
    this.bounding.width = nextW
    this.bounding.height = nextH
    if (this.canvas.width !== nextW || this.canvas.height !== nextH) {
      this.canvas.width = nextW
      this.canvas.height = nextH
    }
  }

  bindEvents() {
    Emitter.on('resize', this.setSize, this)

    const cells = this.el.querySelectorAll(this.cellSelector)
    cells.forEach((cell) => {
      const trigger = () => this.throwFromCell(cell)
      cell.addEventListener('mouseenter', trigger, { passive: true })
      cell.addEventListener('touchstart', trigger, { passive: true })
      cell.addEventListener('click', trigger, { passive: true })
    })
  }

  throwFromCell(cell) {
    const now = Date.now()
    if (now - this.lastThrow < this.throttleMs) return
    this.lastThrow = now

    this.setSize()
    const cellRect = cell.getBoundingClientRect()
    const elRect = this.el.getBoundingClientRect()

    const [minCount, maxCount] = this.countRange
    const count = minCount + Math.floor(Math.random() * (maxCount - minCount + 1))

    for (let i = 0; i < count; i++) {
      const size = 20 + Math.random() * 18
      const x = cellRect.left - elRect.left + Math.random() * cellRect.width
      const y = cellRect.top - elRect.top + Math.random() * Math.max(40, cellRect.height * 0.65)

      this.smileys.push({
        x,
        y,
        size,
        vx: (Math.random() - 0.5) * 9,
        vy: -Math.random() * 6 - 2.5,
        gravity: 0.24,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.16,
        opacity: 1,
        useMain: i % 2 === 0,
      })
    }

    if (!this.isTicking) {
      this.isTicking = true
      Emitter.on('tick', this.onTick, this)
    }
  }

  onTick() {
    if (!this.ctx || !this.canvas) return

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)

    if (this.smileys.length === 0) {
      this.isTicking = false
      Emitter.off('tick', this.onTick, this)
      return
    }

    const isDark = document.documentElement.classList.contains('theme-is-dark')

    for (let i = this.smileys.length - 1; i >= 0; i--) {
      const s = this.smileys[i]
      s.x += s.vx
      s.y += s.vy
      s.vy += s.gravity
      s.rotation += s.rotationSpeed
      s.opacity -= 0.014

      if (s.opacity <= 0) {
        this.smileys.splice(i, 1)
        continue
      }

      const img = isDark
        ? s.useMain
          ? this.contrastedImg
          : this.mainImg
        : this.mainImg

      this.ctx.save()
      this.ctx.globalAlpha = Math.max(0, s.opacity)
      this.ctx.translate(s.x, s.y)
      this.ctx.rotate(s.rotation)
      this.ctx.drawImage(img, -s.size / 2, -s.size / 2, s.size, s.size)
      this.ctx.restore()
    }
  }
}
