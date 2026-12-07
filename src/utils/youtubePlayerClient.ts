import {
  MAX_WORK_TRACKS,
  getYouTubeCoverUrl,
  normalizeTracks,
  type WorkMusicTrack,
} from './workMusicPlayer'

declare global {
  interface Window {
    YT?: any
    onYouTubeIframeAPIReady?: () => void
  }
}

let ytApiPromise: Promise<any> | null = null

/**
 * Loads the official YouTube IFrame Player API once on demand.
 */
export function loadYouTubeIframeAPI(): Promise<any> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('YouTube Player API requires a browser window.'))
  }

  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT)
  }

  if (ytApiPromise) return ytApiPromise

  ytApiPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src*="youtube.com/iframe_api"]'
    )

    const prevReady = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') {
        try {
          prevReady()
        } catch {}
      }
      if (window.YT && window.YT.Player) {
        resolve(window.YT)
      }
    }

    const timeout = window.setTimeout(() => {
      if (window.YT && window.YT.Player) {
        resolve(window.YT)
      } else {
        ytApiPromise = null
        reject(new Error('Timed out loading YouTube Player API.'))
      }
    }, 12000)

    const origResolve = resolve
    resolve = ((yt: any) => {
      window.clearTimeout(timeout)
      origResolve(yt)
    }) as typeof resolve

    if (!existingScript) {
      const script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.async = true
      script.onerror = () => {
        window.clearTimeout(timeout)
        ytApiPromise = null
        reject(new Error('Failed to load YouTube Player API script.'))
      }
      document.head.appendChild(script)
    }
  })

  return ytApiPromise
}

/**
 * Fetches exact YouTube song title, channel/artist name, and exact cover art
 * for a single videoId via CORS-enabled noembed.com oEmbed endpoint.
 */
export async function fetchTrackMetadata(videoId: string): Promise<WorkMusicTrack> {
  const fallback: WorkMusicTrack = {
    videoId,
    title: `YouTube Track (${videoId})`,
    artist: 'YouTube',
    coverUrl: getYouTubeCoverUrl(videoId),
  }

  try {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 5500)
    const res = await fetch(
      `https://noembed.com/embed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}`,
      { signal: controller.signal }
    )
    window.clearTimeout(timer)
    if (!res.ok) return fallback
    const data = await res.json()
    if (!data || data.error) return fallback

    return {
      videoId,
      title: typeof data.title === 'string' && data.title.trim() ? data.title.trim() : fallback.title,
      artist:
        typeof data.author_name === 'string' && data.author_name.trim()
          ? data.author_name.trim()
          : fallback.artist,
      coverUrl:
        typeof data.thumbnail_url === 'string' && /^https?:\/\//i.test(data.thumbnail_url)
          ? data.thumbnail_url
          : fallback.coverUrl,
    }
  } catch {
    return fallback
  }
}

/**
 * Hydrates exact titles and cover thumbnails for up to 35 tracks with bounded concurrency.
 */
export async function hydrateTracksMetadata(
  tracks: WorkMusicTrack[],
  onProgress?: (completed: number, total: number) => void
): Promise<WorkMusicTrack[]> {
  const capped = normalizeTracks(tracks, MAX_WORK_TRACKS)
  const results = new Array<WorkMusicTrack>(capped.length)
  let completed = 0
  let cursor = 0
  const concurrency = 5

  const worker = async () => {
    while (cursor < capped.length) {
      const idx = cursor++
      const item = capped[idx]
      const needsFetch =
        !item.title ||
        item.title.startsWith('YouTube Track (') ||
        item.artist === 'YouTube'

      results[idx] = needsFetch ? await fetchTrackMetadata(item.videoId) : item
      completed++
      onProgress?.(completed, capped.length)
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, capped.length) }, () => worker())
  await Promise.all(workers)
  return results
}

/**
 * Extracts up to 35 video IDs from a public or unlisted YouTube playlist (`PL...`)
 * directly in the browser using YouTube's official IFrame Player API.
 */
export async function resolvePublicYouTubePlaylistIds(
  playlistId: string,
  maxTracks = MAX_WORK_TRACKS
): Promise<string[]> {
  const YT = await loadYouTubeIframeAPI()

  return new Promise((resolve, reject) => {
    const host = document.createElement('div')
    host.style.position = 'fixed'
    host.style.left = '-9999px'
    host.style.top = '-9999px'
    host.style.width = '240px'
    host.style.height = '135px'
    host.style.pointerEvents = 'none'
    host.setAttribute('aria-hidden', 'true')
    document.body.appendChild(host)

    const mount = document.createElement('div')
    host.appendChild(mount)

    let settled = false
    let player: any = null

    const cleanup = () => {
      try {
        player?.destroy?.()
      } catch {}
      host.remove()
    }

    const finish = (ids: string[]) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      cleanup()
      resolve(ids.slice(0, Math.min(maxTracks, MAX_WORK_TRACKS)))
    }

    const fail = (message: string) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      cleanup()
      reject(new Error(message))
    }

    const timer = window.setTimeout(() => {
      try {
        const list = player?.getPlaylist?.()
        if (Array.isArray(list) && list.length > 0) {
          finish(list)
          return
        }
      } catch {}
      fail('Could not read tracks from this playlist. Make sure it is set to Public or Unlisted on YouTube.')
    }, 10000)

    try {
      player = new YT.Player(mount, {
        width: '240',
        height: '135',
        playerVars: {
          listType: 'playlist',
          list: playlistId,
          autoplay: 0,
          controls: 0,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (e: any) => {
            try {
              const immediate = e.target?.getPlaylist?.()
              if (Array.isArray(immediate) && immediate.length > 0) {
                finish(immediate)
                return
              }
              e.target?.cuePlaylist?.({ listType: 'playlist', list: playlistId })
            } catch {}
          },
          onStateChange: (e: any) => {
            try {
              const list = e.target?.getPlaylist?.()
              if (Array.isArray(list) && list.length > 0) {
                finish(list)
              }
            } catch {}
          },
          onError: () => {
            fail('YouTube could not load this playlist. Confirm the playlist is Public or Unlisted.')
          },
        },
      })
    } catch {
      fail('Unable to initialize the YouTube playlist reader.')
    }
  })
}
