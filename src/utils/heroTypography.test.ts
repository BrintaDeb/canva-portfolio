import test from 'node:test'
import assert from 'node:assert/strict'
import {
  HERO_MANTRAS,
  HERO_WORD_SLOTS,
  computeGlyphMagnet,
  cycleVisualMode,
  cycleWordIndex,
  resolveMantraWords,
} from './heroTypography'

test('cycleWordIndex wraps cleanly across option lengths', () => {
  assert.equal(cycleWordIndex(0, 4), 1)
  assert.equal(cycleWordIndex(3, 4), 0)
  assert.equal(cycleWordIndex(0, 0), 0)
})

test('cycleVisualMode rotates through editorial typography modes', () => {
  assert.equal(cycleVisualMode('editorial'), 'kinetic-outline')
  assert.equal(cycleVisualMode('kinetic-outline'), 'serif-contrast')
  assert.equal(cycleVisualMode('serif-contrast'), 'editorial')
})

test('resolveMantraWords resolves valid words for every preset', () => {
  for (const preset of HERO_MANTRAS) {
    const words = resolveMantraWords(preset.indices)
    for (const slot of HERO_WORD_SLOTS) {
      assert.ok(slot.options.includes(words[slot.id]))
    }
  }
})

test('computeGlyphMagnet returns zero outside radius and bounded lift inside', () => {
  const far = computeGlyphMagnet(500, 500, 100, 100, 170)
  assert.equal(far.tx, 0)
  assert.equal(far.ty, 0)
  assert.equal(far.scale, 1)
  assert.equal(far.intensity, 0)

  const near = computeGlyphMagnet(120, 100, 100, 100, 170)
  assert.ok(near.intensity > 0.5)
  assert.ok(near.scale > 1 && near.scale <= 1.09)
  assert.ok(near.ty < 0, 'glyph lifts upward near cursor')
})
