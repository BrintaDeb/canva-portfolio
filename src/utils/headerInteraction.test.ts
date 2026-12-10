import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computeMagneticOffset,
  computeNavGliderMetrics,
  computeScrollProgressRatio,
  resolveActiveSectionId,
} from './headerInteraction'

test('computeMagneticOffset centers at zero and bounds displacement within maxShift', () => {
  const rect = { left: 100, top: 20, width: 120, height: 44 }
  assert.deepEqual(computeMagneticOffset(160, 42, rect, 6), { tx: 0, ty: 0 })

  const farRight = computeMagneticOffset(500, 42, rect, 6)
  assert.equal(farRight.tx, 6)
  assert.equal(farRight.ty, 0)

  const topLeft = computeMagneticOffset(0, -100, rect, 5)
  assert.equal(topLeft.tx, -5)
  assert.ok(topLeft.ty < 0 && topLeft.ty >= -5)
})

test('computeNavGliderMetrics computes accurate relative coordinates inside nav container', () => {
  const navRect = { left: 300, top: 10, width: 500, height: 44 }
  const linkRect = { left: 425.4, top: 16, width: 68.25, height: 32 }
  const metrics = computeNavGliderMetrics(linkRect, navRect)
  assert.equal(metrics.x, 125.4)
  assert.equal(metrics.width, 68.3)
})

test('computeScrollProgressRatio clamps progress cleanly between 0 and 1', () => {
  assert.equal(computeScrollProgressRatio(-20, 4000, 900), 0)
  assert.equal(computeScrollProgressRatio(0, 4000, 900), 0)
  assert.equal(computeScrollProgressRatio(1550, 4000, 900), 0.5)
  assert.equal(computeScrollProgressRatio(9000, 4000, 900), 1)
})

test('resolveActiveSectionId selects the matching viewport section cleanly', () => {
  const sections = [
    { id: 'home', top: 0, bottom: 900 },
    { id: 'about', top: 900, bottom: 1800 },
    { id: 'work', top: 1800, bottom: 2700 },
    { id: 'contact', top: 2700, bottom: 3500 },
  ]
  assert.equal(resolveActiveSectionId(sections, 240), 'home')
  assert.equal(resolveActiveSectionId(sections, 1100), 'about')
  assert.equal(resolveActiveSectionId(sections, 2150), 'work')
  assert.equal(resolveActiveSectionId(sections, 4000), 'contact')
  assert.equal(resolveActiveSectionId([], 200, 'work'), 'work')
})
