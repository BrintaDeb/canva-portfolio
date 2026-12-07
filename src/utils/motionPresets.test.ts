import test from 'node:test'
import assert from 'node:assert/strict'
import {
  EDITORIAL_EASE,
  computeStaggerDelay,
  resolveRevealMotion,
} from './motionPresets.ts'

test('computeStaggerDelay scales monotonically and caps cleanly at maxDelay', () => {
  assert.equal(computeStaggerDelay(0, 0.08, 0), 0)
  assert.equal(computeStaggerDelay(2, 0.08, 0.05), 0.21)
  assert.equal(computeStaggerDelay(20, 0.08, 0, 0.48), 0.48)
  assert.equal(computeStaggerDelay(-3, 0.1, 0.04), 0.04)
})

test('resolveRevealMotion returns subtle editorial fadeUp defaults', () => {
  const cfg = resolveRevealMotion()
  assert.deepEqual(cfg.initial, { opacity: 0, y: 20 })
  assert.deepEqual(cfg.whileInView, { opacity: 1, y: 0 })
  assert.deepEqual(cfg.transition, {
    duration: 0.65,
    delay: 0,
    ease: EDITORIAL_EASE,
  })
  assert.equal(cfg.viewport.once, true)
})

test('resolveRevealMotion supports slide and scale variants with bounded distance', () => {
  const left = resolveRevealMotion({ variant: 'slideLeft', distance: 999 })
  assert.deepEqual(left.initial, { opacity: 0, x: 48 })
  assert.deepEqual(left.whileInView, { opacity: 1, x: 0 })

  const scale = resolveRevealMotion({ variant: 'scaleUp', distance: 20 })
  assert.deepEqual(scale.initial, { opacity: 0, y: 12, scale: 0.98 })
  assert.deepEqual(scale.whileInView, { opacity: 1, y: 0, scale: 1 })
})

test('resolveRevealMotion disables motion offsets when reducedMotion is true', () => {
  const reduced = resolveRevealMotion({
    variant: 'fadeUp',
    delay: 0.3,
    reducedMotion: true,
  })
  assert.equal(reduced.initial.opacity, 1)
  assert.equal(reduced.initial.y, 0)
  assert.equal(reduced.transition.delay, 0)
  assert.equal(reduced.transition.duration, 0.01)
})
