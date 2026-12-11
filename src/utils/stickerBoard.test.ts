import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ADS_CHANNEL_PRESETS,
  AI_CHAT_RESPONSES,
  SEO_AUDIT_PRESETS,
  STICKER_CAPABILITIES,
  computeStickerDragTilt,
  computeStickerSheen,
  evaluateStickerDrop,
  getAdsChannelPreset,
  nextAiChatStep,
  nextSeoAuditPreset,
} from './stickerBoard'

test('STICKER_CAPABILITIES defines all 6 exact capability stickers including SEO Management and Meta & Google Ads', () => {
  assert.equal(STICKER_CAPABILITIES.length, 6)
  const ids = STICKER_CAPABILITIES.map((s) => s.id)
  assert.deepEqual(ids, [
    'product-thinking',
    'interaction-ux',
    'ai-assisted',
    'seo-management',
    'meta-google-ads',
    'brand-design',
  ])
  assert.deepEqual(
    STICKER_CAPABILITIES.map((s) => s.indexCode),
    ['01', '02', '03', '04', '05', '06']
  )
  for (const cap of STICKER_CAPABILITIES) {
    assert.ok(cap.editorialTag.length > 3)
    assert.equal(cap.services.length, 3)
    for (const svc of cap.services) {
      assert.ok(svc.trim().length > 2)
    }
  }
})

test('evaluateStickerDrop snaps inside threshold and computes proximity smoothly', () => {
  const exact = evaluateStickerDrop({ x: 200, y: 150 }, { x: 200, y: 150 }, 140)
  assert.equal(exact.snapped, true)
  assert.equal(exact.distance, 0)
  assert.equal(exact.proximity, 1)

  const near = evaluateStickerDrop({ x: 280, y: 150 }, { x: 200, y: 150 }, 140)
  assert.equal(near.snapped, true)
  assert.ok(near.proximity > 0.5 && near.proximity < 1)

  const far = evaluateStickerDrop({ x: 520, y: 400 }, { x: 200, y: 150 }, 140)
  assert.equal(far.snapped, false)
  assert.equal(far.proximity, 0)
})

test('computeStickerDragTilt bounds dynamic drag rotation around base angle', () => {
  assert.equal(computeStickerDragTilt(-4, 0), -4)
  assert.equal(computeStickerDragTilt(0, 100, 10), 10)
  assert.equal(computeStickerDragTilt(0, -100, 10), -10)
  assert.ok(computeStickerDragTilt(2, 10, 10) > 2)
})

test('computeStickerSheen clamps foil highlight coordinates and subtle 3D tilt', () => {
  const center = computeStickerSheen(0.5, 0.5)
  assert.deepEqual(center, { sheenX: 50, sheenY: 50, tiltX: 0, tiltY: 0 })

  const topLeft = computeStickerSheen(-0.5, -0.5)
  assert.deepEqual(topLeft, { sheenX: 0, sheenY: 0, tiltX: 5, tiltY: -6 })

  const bottomRight = computeStickerSheen(1.5, 1.5)
  assert.deepEqual(bottomRight, { sheenX: 100, sheenY: 100, tiltX: -5, tiltY: 6 })
})

test('nextAiChatStep, nextSeoAuditPreset, and getAdsChannelPreset return valid presets', () => {
  const first = nextAiChatStep(0)
  assert.equal(first.index, 1)
  assert.equal(first.status, AI_CHAT_RESPONSES[1].status)

  const wrap = nextAiChatStep(AI_CHAT_RESPONSES.length - 1)
  assert.equal(wrap.index, 0)

  const seoNext = nextSeoAuditPreset(0)
  assert.equal(seoNext.index, 1)
  assert.equal(seoNext.focusLabel, SEO_AUDIT_PRESETS[1].focusLabel)
  assert.equal(nextSeoAuditPreset(SEO_AUDIT_PRESETS.length - 1).index, 0)

  const googleAds = getAdsChannelPreset('google')
  assert.equal(googleAds.id, 'google')
  assert.equal(googleAds.label, 'Google Ads')
  assert.equal(getAdsChannelPreset('unknown').id, ADS_CHANNEL_PRESETS[0].id)
})
