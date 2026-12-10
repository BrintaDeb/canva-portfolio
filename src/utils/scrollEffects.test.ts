import test from 'node:test'
import assert from 'node:assert/strict'
import {
  clamp,
  computeParallaxOffset,
  computeSectionProgress,
  computeSectionTransitionState,
  computeSpotlightPercent,
} from './scrollEffects'

test('clamp constrains numbers within bounds', () => {
  assert.equal(clamp(-5, 0, 1), 0)
  assert.equal(clamp(0.4, 0, 1), 0.4)
  assert.equal(clamp(99, 0, 1), 1)
})

test('computeSectionProgress spans 0 below viewport to 1 above viewport', () => {
  assert.equal(computeSectionProgress(900, 600, 900), 0)
  assert.equal(computeSectionProgress(-600, 600, 900), 1)
  const mid = computeSectionProgress(150, 600, 900)
  assert.equal(mid, 0.5)
})

test('computeSectionTransitionState waits below viewport and smoothly transitions when entering', () => {
  const below = computeSectionTransitionState(1200, 700, 900)
  assert.equal(below.inView, false)
  assert.equal(below.shouldReveal, false)
  assert.equal(below.opacity, 0)
  assert.equal(below.slideY, 44)

  const entering = computeSectionTransitionState(780, 700, 900)
  assert.equal(entering.inView, true)
  assert.equal(entering.shouldReveal, true)
  assert.ok(entering.opacity > 0 && entering.opacity < 1)
  assert.ok(entering.slideY > 0 && entering.slideY < 44)

  const settled = computeSectionTransitionState(120, 700, 900)
  assert.equal(settled.inView, true)
  assert.equal(settled.shouldReveal, true)
  assert.equal(settled.opacity, 1)
  assert.equal(settled.slideY, 0)
})

test('computeSectionTransitionState guarantees reveal for scrolled-past sections and handles zero viewport safely', () => {
  const passed = computeSectionTransitionState(-950, 600, 900)
  assert.equal(passed.inView, false)
  assert.equal(passed.shouldReveal, true)
  assert.equal(passed.opacity, 1)
  assert.equal(passed.slideY, 0)

  const zeroVh = computeSectionTransitionState(0, 0, 0)
  assert.equal(zeroVh.shouldReveal, true)
  assert.ok(Number.isFinite(zeroVh.progress))
})

test('computeParallaxOffset stays centered at 0.5 progress and bounded at extremes', () => {
  assert.equal(computeParallaxOffset(0.5, 0.6, 40), 0)
  assert.ok(computeParallaxOffset(1, 0.5, 40) > 0)
  assert.ok(computeParallaxOffset(0, 0.5, 40) < 0)
  assert.ok(Math.abs(computeParallaxOffset(1, 5, 40)) <= 60)
})

test('computeSpotlightPercent clamps cursor coordinates to 0..100%', () => {
  const center = computeSpotlightPercent(250, 200, 100, 100, 300, 200)
  assert.deepEqual(center, { x: 50, y: 50 })

  const outOfBounds = computeSpotlightPercent(-100, 900, 0, 0, 400, 400)
  assert.deepEqual(outOfBounds, { x: 0, y: 100 })
})
