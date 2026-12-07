import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildMobileNavLinks,
  resolveNavAction,
  shouldHideSpotlightDock,
  shouldCloseDrawerOnViewport,
} from './mobileNav'

test('buildMobileNavLinks marks home active and uses in-page anchors on home', () => {
  const links = buildMobileNavLinks('home')
  assert.equal(links.length, 6)
  assert.equal(links[0].id, 'home')
  assert.equal(links[0].isCurrent, true)
  assert.equal(links[0].href, '#hero')
  assert.equal(links[1].href, '#about')
  assert.equal(links[2].href, '/work')
  assert.equal(links[3].href, '#process')
  assert.equal(links[4].href, '#services')
  assert.equal(links[5].href, '#contact')
})

test('buildMobileNavLinks marks work active and routes home sections via root hashes', () => {
  const links = buildMobileNavLinks('work')
  const workItem = links.find((l) => l.id === 'work')
  const homeItem = links.find((l) => l.id === 'home')
  const servicesItem = links.find((l) => l.id === 'services')

  assert.equal(workItem?.isCurrent, true)
  assert.equal(homeItem?.isCurrent, false)
  assert.equal(homeItem?.href, '/')
  assert.equal(servicesItem?.href, '/#services')
})

test('resolveNavAction handles same-page anchors, same-page top scroll, and cross-page links', () => {
  assert.deepEqual(resolveNavAction('#hero', '/'), { type: 'scroll-top' })
  assert.deepEqual(resolveNavAction('#services', '/'), { type: 'scroll-hash', hash: '#services' })
  assert.deepEqual(resolveNavAction('/#contact', '/'), { type: 'scroll-hash', hash: '#contact' })
  assert.deepEqual(resolveNavAction('/#contact', '/work'), { type: 'navigate', href: '/#contact' })
  assert.deepEqual(resolveNavAction('/work', '/work'), { type: 'scroll-top' })
  assert.deepEqual(resolveNavAction('/work', '/'), { type: 'navigate', href: '/work' })
})

test('shouldHideSpotlightDock hides dock when mobile drawer or any modal is open', () => {
  assert.equal(
    shouldHideSpotlightDock({
      mobileNavOpen: false,
      lightboxOpen: false,
      resumeOpen: false,
      proposalOpen: false,
      quoteOpen: false,
    }),
    false
  )
  assert.equal(
    shouldHideSpotlightDock({
      mobileNavOpen: true,
      lightboxOpen: false,
      resumeOpen: false,
      proposalOpen: false,
      quoteOpen: false,
    }),
    true
  )
  assert.equal(
    shouldHideSpotlightDock({
      mobileNavOpen: false,
      lightboxOpen: false,
      resumeOpen: false,
      proposalOpen: false,
      quoteOpen: true,
    }),
    true
  )
  assert.equal(
    shouldHideSpotlightDock({
      mobileNavOpen: false,
      lightboxOpen: false,
      resumeOpen: false,
      proposalOpen: false,
      quoteOpen: false,
      musicDrawerOpen: true,
    }),
    true
  )
})

test('shouldCloseDrawerOnViewport closes drawer at or above tablet-sm breakpoint', () => {
  assert.equal(shouldCloseDrawerOnViewport(390), false)
  assert.equal(shouldCloseDrawerOnViewport(767), false)
  assert.equal(shouldCloseDrawerOnViewport(768), true)
  assert.equal(shouldCloseDrawerOnViewport(1440), true)
})
