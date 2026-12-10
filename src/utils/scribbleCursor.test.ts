import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SCRIBBLE_KEYFRAMES,
  computeCursorKinematics,
  interpolateScribblePath,
  stepCursorFollower,
} from './scribbleCursor'

test('SCRIBBLE_KEYFRAMES all share identical cubic-Bezier segment counts inside 96x96 viewport', () => {
  assert.equal(SCRIBBLE_KEYFRAMES.length, 3)
  const expectedLen = SCRIBBLE_KEYFRAMES[0].length
  assert.equal((expectedLen - 2) % 6, 0)
  for (const frame of SCRIBBLE_KEYFRAMES) {
    assert.equal(frame.length, expectedLen)
    for (const coord of frame) {
      assert.ok(Number.isFinite(coord))
      assert.ok(coord >= -15 && coord <= 115, `Coordinate out of safe 96x96 bounds: ${coord}`)
    }
  }
})

test('interpolateScribblePath produces valid continuous SVG paths and animates organically when idle', () => {
  const p0 = interpolateScribblePath(0)
  const pMid = interpolateScribblePath(0.45)
  const pWrap = interpolateScribblePath(1)
  const pNeg = interpolateScribblePath(-0.25)

  assert.ok(p0.startsWith('M'))
  assert.ok(p0.includes(' C'))
  assert.equal(p0, pWrap)
  assert.notEqual(p0, pMid)
  assert.ok(pNeg.startsWith('M') && !pNeg.includes('NaN'))

  // Even at identical phase, harmonic breathing keeps threads alive while stationary
  const idleA = interpolateScribblePath(0.2, { timeSec: 0.5, breathAmp: 2.2 })
  const idleB = interpolateScribblePath(0.2, { timeSec: 1.4, breathAmp: 2.2 })
  assert.notEqual(idleA, idleB)

  // Secondary counter-phase thread produces a distinct woven contour
  const primary = interpolateScribblePath(0.3, { timeSec: 1.0, breathAmp: 2.0, waveOffsetRad: 0 })
  const secondary = interpolateScribblePath(0.3, { timeSec: 1.0, breathAmp: 2.0, waveOffsetRad: Math.PI })
  assert.notEqual(primary, secondary)
})

test('computeCursorKinematics keeps cursor animated when stationary and reacts kinetically to motion and hover', () => {
  const idle1 = computeCursorKinematics({ timeSec: 0.2, vx: 0, vy: 0, isHovering: false, isPressed: false })
  const idle2 = computeCursorKinematics({ timeSec: 1.1, vx: 0, vy: 0, isHovering: false, isPressed: false })

  assert.notEqual(idle1.primaryRotateDeg, idle2.primaryRotateDeg)
  assert.notEqual(idle1.secondaryRotateDeg, idle2.secondaryRotateDeg)
  assert.notEqual(idle1.sparkX, idle2.sparkX)
  assert.equal(idle1.stretchX, 1)

  const moving = computeCursorKinematics({ timeSec: 1.1, vx: 28, vy: 0, isHovering: false, isPressed: false })
  assert.ok(moving.stretchX > 1.1)
  assert.ok(moving.squashY < 1)
  assert.ok(moving.energy > idle2.energy)

  const hovering = computeCursorKinematics({ timeSec: 1.1, vx: 0, vy: 0, isHovering: true, isPressed: false })
  const pressed = computeCursorKinematics({ timeSec: 1.1, vx: 0, vy: 0, isHovering: true, isPressed: true })
  assert.ok(hovering.breathScale > idle2.breathScale)
  assert.ok(pressed.breathScale < hovering.breathScale)
})

test('stepCursorFollower converges smoothly toward target without overshoot', () => {
  let pos = { x: 0, y: 0 }
  const target = { x: 200, y: 120 }
  for (let i = 0; i < 40; i++) {
    const next = stepCursorFollower(pos, target, 0.24)
    pos = { x: next.x, y: next.y }
  }
  const finalStep = stepCursorFollower(pos, target, 0.24)
  assert.equal(finalStep.settled, true)
  assert.ok(Math.abs(finalStep.x - target.x) < 0.5)
  assert.ok(Math.abs(finalStep.y - target.y) < 0.5)
})
