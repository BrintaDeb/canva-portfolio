import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FOOTER_COLOR_THEMES,
  computeContrastRatio,
  computeGlyphWave,
  formatKolkataStudioTime,
  hexToRgb,
  interpolateHexColor,
  rgbToHex,
  stepFooterThemeIndex,
} from './footerPalette.ts'

test('every curated footer theme maintains high contrast (>= 7:1) with dark ink', () => {
  assert.ok(FOOTER_COLOR_THEMES.length >= 4)
  for (const theme of FOOTER_COLOR_THEMES) {
    const ratio = computeContrastRatio(theme.bg, theme.ink)
    assert.ok(
      ratio >= 7,
      `Expected contrast ratio >= 7 for ${theme.id} (${theme.bg} on ${theme.ink}), got ${ratio}`
    )
    assert.equal(theme.smearColors.length, 3)
  }
})

test('hexToRgb, rgbToHex, and interpolateHexColor blend endpoints and midpoints accurately', () => {
  assert.deepEqual(hexToRgb('#E3FF7A'), { r: 227, g: 255, b: 122 })
  assert.equal(rgbToHex({ r: 227, g: 255, b: 122 }), '#E3FF7A')
  assert.equal(interpolateHexColor('#000000', '#FFFFFF', 0), '#000000')
  assert.equal(interpolateHexColor('#000000', '#FFFFFF', 1), '#FFFFFF')
  assert.equal(interpolateHexColor('#000000', '#FFFFFF', 0.5), '#808080')
  assert.equal(interpolateHexColor('#E3FF7A', '#8AE4FF', -0.5), '#E3FF7A')
  assert.equal(interpolateHexColor('#E3FF7A', '#8AE4FF', 1.8), '#8AE4FF')
})

test('stepFooterThemeIndex wraps cleanly forward and backward', () => {
  const len = FOOTER_COLOR_THEMES.length
  assert.equal(stepFooterThemeIndex(0, 1), 1)
  assert.equal(stepFooterThemeIndex(len - 1, 1), 0)
  assert.equal(stepFooterThemeIndex(0, -1), len - 1)
})

test('computeGlyphWave lifts hovered letter highest and creates neighbor ripple', () => {
  assert.deepEqual(computeGlyphWave(2, null), { translateY: 0, rotateDeg: 0, scaleY: 1 })
  const center = computeGlyphWave(2, 2)
  const leftNeighbor = computeGlyphWave(1, 2)
  const rightNeighbor = computeGlyphWave(3, 2)
  const far = computeGlyphWave(5, 2)

  assert.ok(center.translateY < leftNeighbor.translateY)
  assert.ok(leftNeighbor.translateY < far.translateY)
  assert.equal(far.translateY, 0)
  assert.ok(leftNeighbor.rotateDeg < 0 && rightNeighbor.rotateDeg > 0)
})

test('formatKolkataStudioTime returns a non-empty uppercase time string', () => {
  const formatted = formatKolkataStudioTime(new Date('2026-12-11T09:30:00Z'))
  assert.ok(formatted.length >= 3)
  assert.equal(formatted, formatted.toUpperCase())
})
