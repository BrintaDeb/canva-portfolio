import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FOOTER_INK_OPTIONS,
  FOOTER_SOCIAL_HANDLES,
  RAINBOW_SPECTRUM,
  blendRgbStrings,
  computeLetterWave,
  computeScrollRingOffset,
  formatKolkataTime,
  generatePowderSplash,
  generateRealisticSmearStroke,
  generateSplashParticles,
  getFooterInkColors,
  sampleSpectrumRgb,
  stepPowderParticle,
} from './interactiveDesign'
import { computeWaterRipple } from './Glass3DTilt.js'

test('RAINBOW_SPECTRUM provides 8 distinct editorial rainbow stops', () => {
  assert.equal(RAINBOW_SPECTRUM.length, 8)
  const uniqueHex = new Set(RAINBOW_SPECTRUM.map((s) => s.hex))
  assert.equal(uniqueHex.size, 8)
})

test('computeLetterWave produces strongest lift on active letter and decays with distance', () => {
  const peak = computeLetterWave(4, 4, 9)
  const neighbor = computeLetterWave(4, 5, 9)
  const far = computeLetterWave(4, 0, 9)
  const idle = computeLetterWave(-1, 4, 9)

  assert.equal(peak.liftY, -11)
  assert.equal(peak.rotateDeg, 0)
  assert.ok(neighbor.liftY < 0 && neighbor.liftY > peak.liftY)
  assert.ok(neighbor.rotateDeg > 0)
  assert.equal(far.liftY, 0)
  assert.equal(idle.scale, 1)
})

test('generatePowderSplash creates realistic 3-layer dry powder burst (plumes, smears, specks)', () => {
  const paletteRgbs = RAINBOW_SPECTRUM.map((s) => s.rgb)
  const entry = generatePowderSplash(240, 110, 8, -2, '224, 62, 45', paletteRgbs, 'entry', 7)
  const trail = generatePowderSplash(240, 110, 8, -2, '224, 62, 45', paletteRgbs, 'trail', 7)

  assert.equal(entry.plumes.length, 12)
  assert.equal(entry.smears.length, 16)
  assert.equal(entry.specks.length, 42)
  assert.ok(trail.plumes.length < entry.plumes.length)
  assert.ok(entry.smears.every((s) => s.stretch >= 1.7 && s.gravity === 0))
  assert.ok(entry.plumes.every((p) => p.maxRadius > p.radius && p.drag < 0.95))
  assert.ok(entry.specks.every((sp) => sp.radius >= 0.75 && sp.radius <= 2.9))
})

test('stepPowderParticle applies air drag deceleration, plume expansion, and eventual fade-out', () => {
  const paletteRgbs = RAINBOW_SPECTRUM.map((s) => s.rgb)
  const { plumes } = generatePowderSplash(100, 100, 5, 0, '2, 132, 199', paletteRgbs, 'entry', 3)
  const plume = { ...plumes[0] }
  const initialSpeed = Math.abs(plume.vx)
  const initialRadius = plume.radius

  const aliveAfter1 = stepPowderParticle(plume)
  assert.equal(aliveAfter1, true)
  assert.ok(plume.radius > initialRadius, 'plume should expand in air')
  assert.ok(Math.abs(plume.vx) <= initialSpeed, 'air drag should decelerate horizontal velocity')

  let alive = true
  let frames = 0
  while (alive && frames < 400) {
    alive = stepPowderParticle(plume)
    frames += 1
  }
  assert.equal(alive, false, 'powder plume must fade cleanly to transparent')
})

test('generateSplashParticles creates deterministic droplets from palette colors', () => {
  const palette = ['#E03E2D', '#0284C7', '#059669']
  const a = generateSplashParticles(120, 80, 18, palette, 42)
  const b = generateSplashParticles(120, 80, 18, palette, 42)

  assert.equal(a.length, 18)
  assert.deepEqual(a, b)
  assert.equal(a[0].x, 120)
  assert.equal(a[0].y, 80)
  assert.ok(a.every((p) => palette.includes(p.color) && p.radius >= 2.5))
})

test('getFooterInkColors resolves every footer ink option cleanly', () => {
  assert.equal(FOOTER_INK_OPTIONS.length, 5)
  assert.equal(getFooterInkColors('rainbow').length, 8)
  assert.equal(getFooterInkColors('cerulean')[0], '#0284C7')
})

test('blendRgbStrings and sampleSpectrumRgb mix pigments smoothly without NaN or out-of-range values', () => {
  assert.equal(blendRgbStrings('200, 100, 0', '100, 200, 100', 0), '200, 100, 0')
  assert.equal(blendRgbStrings('200, 100, 0', '100, 200, 100', 0.5), '150, 150, 50')
  assert.equal(blendRgbStrings('200, 100, 0', '100, 200, 100', 1), '100, 200, 100')
  assert.equal(blendRgbStrings('200, 100, 0', '100, 200, 100', 2), '100, 200, 100')

  const midSpectrum = sampleSpectrumRgb(0.5)
  const parts = midSpectrum.split(',').map((n) => Number(n.trim()))
  assert.equal(parts.length, 3)
  assert.ok(parts.every((n) => Number.isFinite(n) && n >= 0 && n <= 255))
  assert.equal(sampleSpectrumRgb(-0.5), sampleSpectrumRgb(RAINBOW_SPECTRUM.length - 0.5))
})

test('generateRealisticSmearStroke computes speed-reactive dabs, ridge filaments, and carried pigment', () => {
  const tiny = generateRealisticSmearStroke(50, 50, 50.5, 50.5, '224, 62, 45', '2, 132, 199', 1)
  assert.equal(tiny.dabs.length, 0)
  assert.equal(tiny.filaments.length, 0)

  const slow = generateRealisticSmearStroke(100, 100, 112, 100, '224, 62, 45', '249, 115, 22', 9)
  const fast = generateRealisticSmearStroke(100, 100, 175, 100, '224, 62, 45', '2, 132, 199', 9)

  assert.ok(slow.dabs.length >= 2)
  assert.equal(slow.filaments.length, 6)
  assert.ok(slow.grains.length >= 6)
  assert.ok(fast.dabs.length > slow.dabs.length, 'longer stroke should interpolate more dabs')
  assert.ok(
    fast.dabs[0].radiusX / fast.dabs[0].radiusY > slow.dabs[0].radiusX / slow.dabs[0].radiusY,
    'faster smear should stretch more anisotropically along movement direction'
  )
  assert.notEqual(fast.carriedRgb, '224, 62, 45', 'pigment carry-over should blend toward target colour')
  assert.notEqual(fast.carriedRgb, '2, 132, 199', 'pigment carry-over should retain previous hue')
})

test('formatKolkataTime returns IST formatted time string', () => {
  const sample = new Date('2026-12-09T12:00:00Z')
  const result = formatKolkataTime(sample)
  assert.match(result, /05:30\s*PM\s*IST/i)
})

test('computeScrollRingOffset clamps scroll progress between 0 and 1', () => {
  const circ = 125.66
  assert.equal(computeScrollRingOffset(0, circ), 125.66)
  assert.equal(computeScrollRingOffset(0.5, circ), 62.83)
  assert.equal(computeScrollRingOffset(1, circ), 0)
  assert.equal(computeScrollRingOffset(1.8, circ), 0)
  assert.equal(computeScrollRingOffset(-0.4, circ), 125.66)
})

test('FOOTER_SOCIAL_HANDLES includes all real social redirect buttons with valid links', () => {
  assert.equal(FOOTER_SOCIAL_HANDLES.length, 5)
  const ids = FOOTER_SOCIAL_HANDLES.map((h) => h.id)
  assert.deepEqual(ids, ['instagram', 'linkedin', 'youtube', 'whatsapp', 'email'])
  for (const item of FOOTER_SOCIAL_HANDLES) {
    assert.ok(item.platform.length > 0)
    assert.ok(item.handle.length > 0)
    assert.ok(item.ctaLabel.length > 0)
    assert.ok(
      item.href.startsWith('https://') || item.href.startsWith('mailto:'),
      `Invalid social href: ${item.href}`
    )
  }
})

test('computeWaterRipple clamps ripple origin inside panel and bounds diameter cleanly', () => {
  const inside = computeWaterRipple(80, 60, 320, 220)
  assert.equal(inside.x, 80)
  assert.equal(inside.y, 60)
  assert.ok(inside.diameter >= 140 && inside.diameter <= 540)

  const outOfBounds = computeWaterRipple(-40, 999, 300, 200)
  assert.equal(outOfBounds.x, 0)
  assert.equal(outOfBounds.y, 200)
  assert.ok(outOfBounds.diameter >= 140 && outOfBounds.diameter <= 540)
})

