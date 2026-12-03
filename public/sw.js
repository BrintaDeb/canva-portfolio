/**
 * Service Worker: brinta-portfolio-v1
 * Enables 1-click PWA offline installation with sub-100ms loading speeds.
 * Uses Cache-First with Stale-While-Revalidate for static assets and fonts,
 * and Network-First with Cache fallback for navigation routes.
 */

const CACHE_NAME = 'brinta-portfolio-v4'

const PRECACHE_ASSETS = [
  '/',
  '/work',
  '/about',
  '/offline.html',
  '/site.webmanifest',
  '/fonts/PPEditorialNew-Regular.woff2',
  '/fonts/PPEditorialNew-Ultralight.woff2',
  '/fonts/PPFraktionMono-Regular.woff2',
  '/fonts/PPFraktionMono-Bold.woff2',
  '/fonts/Bigger-Display.woff2',
  '/fonts/PlusJakartaSans-Variable.woff2',
  '/images/loading-logo.png',
  '/images/bg-sketch-pattern.jpg',
  '/images/chars/char-boy-center.png',
  '/images/chars/boy-head-badge.png',
  '/icons/favicon.svg',
  '/icons/web-app-manifest-192x192.png',
  '/icons/web-app-manifest-512x512.png',
  '/assets/media/youandme_preview.webp',
  '/assets/media/saffron_sage_preview.png',
  '/assets/media/burger_food_preview.png',
]

// 1. Install Event: Pre-cache critical application shell assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(PRECACHE_ASSETS).catch((err) => {
          console.warn('Some assets failed to precache:', err)
        })
      })
      .then(() => self.skipWaiting())
  )
})

// 2. Activate Event: Clean up old cache versions and claim clients immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name))
        )
      })
      .then(() => self.clients.claim())
  )
})

// 3. Fetch Event: Intercept network requests with optimal offline strategies
self.addEventListener('fetch', (event) => {
  const request = event.request

  // Only handle GET requests
  if (request.method !== 'GET') return

  const url = new URL(request.url)

  // A. Navigation requests (HTML pages)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone()
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseClone)
            })
          }
          return networkResponse
        })
        .catch(async () => {
          // Network failed: return cached page or fallback offline shell
          const cachedResponse = await caches.match(request)
          if (cachedResponse) return cachedResponse

          const cachedRoot = await caches.match('/')
          if (cachedRoot) return cachedRoot

          const fallback = await caches.match('/offline.html')
          if (fallback) return fallback

          return new Response('Offline mode engaged.', {
            status: 503,
            statusText: 'Service Unavailable',
            headers: new Headers({ 'Content-Type': 'text/plain' }),
          })
        })
    )
    return
  }

  // B. Fonts and Static Assets: Cache-First with background revalidation
  if (
    url.pathname.startsWith('/fonts/') ||
    url.pathname.endsWith('.woff2') ||
    url.pathname.endsWith('.woff') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.webp') ||
    url.pathname.endsWith('.jpg') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.js')
  ) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          // Stale-While-Revalidate: fetch in background to refresh cache
          fetch(request)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.status === 200) {
                caches.open(CACHE_NAME).then((cache) => {
                  cache.put(request, networkResponse)
                })
              }
            })
            .catch(() => {})
          return cachedResponse
        }

        // Not in cache: fetch from network and store
        return fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const responseClone = networkResponse.clone()
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, responseClone)
              })
            }
            return networkResponse
          })
          .catch(() => {
            // If image fails, return a 1x1 transparent SVG or empty response
            if (request.destination === 'image') {
              return new Response(
                '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect fill="#160000" width="100" height="100"/></svg>',
                { headers: { 'Content-Type': 'image/svg+xml' } }
              )
            }
          })
      })
    )
    return
  }

  // C. Default handler: Network first, cache fallback
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        return networkResponse
      })
      .catch(() => {
        return caches.match(request)
      })
  )
})
