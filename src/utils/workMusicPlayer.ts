export const MAX_WORK_TRACKS = 35
export const WORK_PLAYLIST_STORAGE_KEY = 'brinta_work_shop_yt_playlist_v2'

export interface WorkMusicTrack {
  videoId: string
  title: string
  artist: string
  coverUrl: string
  duration?: string
}

export interface StoredWorkPlaylist {
  sourceLabel: string
  playlistId?: string
  updatedAt: string
  tracks: WorkMusicTrack[]
}

export interface FilteredTrackMatch {
  track: WorkMusicTrack
  index: number
}

export type ImportedPlaylistResult =
  | { kind: 'private-liked'; playlistId: 'LL' | 'WL' }
  | { kind: 'playlist-id'; playlistId: string }
  | { kind: 'tracks'; tracks: WorkMusicTrack[] }
  | { kind: 'invalid'; message: string }

const VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/
const PLAYLIST_ID_REGEX = /^(PL|OLAK5uy_|RD|UU|FL|LL|WL)[A-Za-z0-9_-]*$/

export function isValidYouTubeVideoId(value: string): boolean {
  return VIDEO_ID_REGEX.test(value.trim())
}

export function getYouTubeCoverUrl(videoId: string): string {
  const clean = videoId.trim()
  return `https://i.ytimg.com/vi/${encodeURIComponent(clean)}/hqdefault.jpg`
}

export function getYouTubeWatchUrl(videoId: string, playlistId?: string): string {
  const clean = videoId.trim()
  const base = `https://www.youtube.com/watch?v=${encodeURIComponent(clean)}`
  return playlistId ? `${base}&list=${encodeURIComponent(playlistId.trim())}` : base
}

export function extractYouTubePlaylistId(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  // Direct playlist ID pasted without URL
  if (!trimmed.includes(' ') && !trimmed.includes('\n') && PLAYLIST_ID_REGEX.test(trimmed)) {
    if (trimmed === 'LL' || trimmed === 'WL' || trimmed.length >= 10) {
      return trimmed
    }
  }

  const listMatch = trimmed.match(/[?&]list=([A-Za-z0-9_-]+)/)
  if (listMatch && listMatch[1]) {
    const candidate = listMatch[1]
    if (candidate === 'LL' || candidate === 'WL' || candidate.length >= 10) {
      return candidate
    }
  }

  return null
}

export function isPrivateLikedPlaylistId(playlistId: string | null | undefined): playlistId is 'LL' | 'WL' {
  return playlistId === 'LL' || playlistId === 'WL'
}

export function extractYouTubeVideoIds(input: string, maxCount = MAX_WORK_TRACKS): string[] {
  const cap = Math.max(1, Math.min(maxCount, MAX_WORK_TRACKS))
  const seen = new Set<string>()
  const result: string[] = []

  const addId = (candidate: string) => {
    const clean = candidate.trim()
    if (!isValidYouTubeVideoId(clean) || seen.has(clean) || result.length >= cap) return
    seen.add(clean)
    result.push(clean)
  }

  // Match standard watch URLs, music.youtube.com, youtu.be, embed, and shorts
  const urlPattern =
    /(?:youtube\.com\/(?:watch\?[^\s"']*?v=|embed\/|shorts\/)|music\.youtube\.com\/watch\?[^\s"']*?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/gi
  let match: RegExpExecArray | null
  while ((match = urlPattern.exec(input)) !== null) {
    addId(match[1])
    if (result.length >= cap) return result
  }

  // Also parse line-by-line for Google Takeout "Liked videos.csv" (first column is Video ID) or bare IDs
  const lines = input.split(/\r?\n/)
  for (const rawLine of lines) {
    if (result.length >= cap) break
    const line = rawLine.trim()
    if (!line) continue

    // Skip CSV header rows
    if (/^video\s*id\b/i.test(line)) continue

    // CSV first column: `dQw4w9WgXcQ,2026-01-01...` or quoted `"dQw4w9WgXcQ",...`
    const firstCell = line.split(',')[0]?.replace(/^["']|["']$/g, '').trim() || ''
    if (isValidYouTubeVideoId(firstCell)) {
      addId(firstCell)
    }
  }

  return result
}

export function normalizeTracks(
  tracks: Array<Partial<WorkMusicTrack> & { videoId: string }>,
  maxCount = MAX_WORK_TRACKS
): WorkMusicTrack[] {
  const cap = Math.max(1, Math.min(maxCount, MAX_WORK_TRACKS))
  const seen = new Set<string>()
  const normalized: WorkMusicTrack[] = []

  for (const item of tracks) {
    if (normalized.length >= cap) break
    const videoId = String(item.videoId || '').trim()
    if (!isValidYouTubeVideoId(videoId) || seen.has(videoId)) continue
    seen.add(videoId)

    const title = (item.title || '').trim() || `YouTube Track (${videoId})`
    const artist = (item.artist || '').trim() || 'YouTube'
    const coverUrl =
      item.coverUrl && /^https?:\/\//i.test(item.coverUrl.trim())
        ? item.coverUrl.trim()
        : getYouTubeCoverUrl(videoId)
    const duration =
      typeof item.duration === 'string' && item.duration.trim()
        ? item.duration.trim()
        : undefined

    normalized.push({
      videoId,
      title,
      artist,
      coverUrl,
      ...(duration ? { duration } : {}),
    })
  }

  return normalized
}

export function parseImportedPlaylistPayload(
  raw: string,
  maxCount = MAX_WORK_TRACKS
): ImportedPlaylistResult {
  const trimmed = raw.trim()
  if (!trimmed) {
    return {
      kind: 'invalid',
      message: 'Paste a public/unlisted YouTube playlist link, YouTube song links, or a Takeout CSV/JSON export.',
    }
  }

  // 1. Check JSON array or StoredWorkPlaylist JSON first
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed)
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.tracks)
          ? parsed.tracks
          : null

      if (list) {
        const extracted = list
          .map((entry: any) => {
            if (typeof entry === 'string') {
              const ids = extractYouTubeVideoIds(entry, 1)
              return ids[0] ? { videoId: ids[0] } : null
            }
            if (entry && typeof entry === 'object') {
              const rawId = String(entry.videoId || entry.id || '')
              const id = isValidYouTubeVideoId(rawId)
                ? rawId
                : extractYouTubeVideoIds(String(entry.url || ''), 1)[0] || ''
              if (!id) return null
              return {
                videoId: id,
                title: typeof entry.title === 'string' ? entry.title : undefined,
                artist: typeof entry.artist === 'string'
                  ? entry.artist
                  : typeof entry.author === 'string'
                    ? entry.author
                    : undefined,
                coverUrl: typeof entry.coverUrl === 'string'
                  ? entry.coverUrl
                  : typeof entry.thumbnail === 'string'
                    ? entry.thumbnail
                    : undefined,
                duration: typeof entry.duration === 'string' ? entry.duration : undefined,
              }
            }
            return null
          })
          .filter(Boolean) as Array<Partial<WorkMusicTrack> & { videoId: string }>

        const tracks = normalizeTracks(extracted, maxCount)
        if (tracks.length > 0) {
          return { kind: 'tracks', tracks }
        }
      }
    } catch {
      // Fall through to URL/CSV parser
    }
  }

  // 2. Check if a single playlist URL / playlist ID was pasted
  const nonEmptyLines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  if (nonEmptyLines.length === 1) {
    const playlistId = extractYouTubePlaylistId(nonEmptyLines[0])
    if (playlistId) {
      if (isPrivateLikedPlaylistId(playlistId)) {
        return { kind: 'private-liked', playlistId }
      }
      return { kind: 'playlist-id', playlistId }
    }
  }

  // 3. Extract individual video IDs from URLs or Google Takeout CSV
  const videoIds = extractYouTubeVideoIds(trimmed, maxCount)
  if (videoIds.length > 0) {
    return {
      kind: 'tracks',
      tracks: normalizeTracks(
        videoIds.map((videoId) => ({ videoId })),
        maxCount
      ),
    }
  }

  // 4. Fallback check for playlist link embedded in multi-line text
  const embeddedPlaylist = extractYouTubePlaylistId(trimmed)
  if (embeddedPlaylist) {
    if (isPrivateLikedPlaylistId(embeddedPlaylist)) {
      return { kind: 'private-liked', playlistId: embeddedPlaylist }
    }
    return { kind: 'playlist-id', playlistId: embeddedPlaylist }
  }

  return {
    kind: 'invalid',
    message: 'No valid YouTube playlist or video links found. Paste a ?list=PL... URL, song URLs, or Takeout CSV.',
  }
}

export function stepTrackIndex(currentIndex: number, delta: number, total: number): number {
  if (total <= 0) return 0
  const normalized = ((currentIndex + delta) % total + total) % total
  return normalized
}

export function pickNextTrackIndex(
  currentIndex: number,
  delta: number,
  total: number,
  shuffle: boolean,
  randomVal = Math.random()
): number {
  if (total <= 0) return 0
  if (total === 1) return 0
  if (!shuffle) {
    return stepTrackIndex(currentIndex, delta, total)
  }
  const safeRand = Number.isFinite(randomVal) ? Math.min(Math.max(randomVal, 0), 0.999999) : 0
  const offset = 1 + Math.floor(safeRand * (total - 1))
  return (currentIndex + offset) % total
}

export function formatTrackPosition(index: number, total: number): string {
  if (total <= 0) return `00 / ${String(MAX_WORK_TRACKS).padStart(2, '0')}`
  const clamped = Math.min(Math.max(index, 0), total - 1)
  return `${String(clamped + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`
}

export function formatDurationSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00'
  const whole = Math.floor(seconds)
  const hrs = Math.floor(whole / 3600)
  const mins = Math.floor((whole % 3600) / 60)
  const secs = whole % 60
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  return `${mins}:${String(secs).padStart(2, '0')}`
}

export function filterTracksByQuery(
  tracks: WorkMusicTrack[],
  query: string
): FilteredTrackMatch[] {
  const needle = query.trim().toLowerCase()
  if (!needle) {
    return tracks.map((track, index) => ({ track, index }))
  }
  const matches: FilteredTrackMatch[] = []
  for (let i = 0; i < tracks.length; i++) {
    const track = tracks[i]
    if (
      track.title.toLowerCase().includes(needle) ||
      track.artist.toLowerCase().includes(needle)
    ) {
      matches.push({ track, index: i })
    }
  }
  return matches
}

export function parseStoredPlaylist(raw: string | null): StoredWorkPlaylist | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.tracks)) return null
    const tracks = normalizeTracks(parsed.tracks, MAX_WORK_TRACKS)
    if (tracks.length === 0) return null
    return {
      sourceLabel: typeof parsed.sourceLabel === 'string' && parsed.sourceLabel.trim()
        ? parsed.sourceLabel.trim()
        : 'Synced YouTube Playlist',
      playlistId: typeof parsed.playlistId === 'string' ? parsed.playlistId : undefined,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
      tracks,
    }
  } catch {
    return null
  }
}

export const WORK_VOLUME_STORAGE_KEY = 'brinta_work_shop_volume_v1'
export const WORK_VISUALIZER_STYLE_STORAGE_KEY = 'brinta_work_shop_viz_style_v1'

export type VisualizerStyle = 'bars' | 'wave' | 'pulse'

export const VISUALIZER_STYLES: readonly VisualizerStyle[] = ['bars', 'wave', 'pulse'] as const

export const VISUALIZER_STYLE_LABELS: Record<VisualizerStyle, string> = {
  bars: 'Spectrum',
  wave: 'Wave',
  pulse: 'Prism',
}

export function isVisualizerStyle(value: unknown): value is VisualizerStyle {
  return value === 'bars' || value === 'wave' || value === 'pulse'
}

export function cycleVisualizerStyle(current: VisualizerStyle): VisualizerStyle {
  const idx = VISUALIZER_STYLES.indexOf(current)
  return VISUALIZER_STYLES[(idx + 1) % VISUALIZER_STYLES.length]
}

export function parseDurationLabel(label?: string): number {
  if (!label || typeof label !== 'string') return 0
  const parts = label
    .trim()
    .split(':')
    .map((segment) => Number(segment))
  if (parts.length < 2 || parts.length > 3) return 0
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0
  if (parts.length === 2) {
    return Math.floor(parts[0] * 60 + parts[1])
  }
  return Math.floor(parts[0] * 3600 + parts[1] * 60 + parts[2])
}

export interface TrackProgressSnapshot {
  clampedCurrent: number
  safeDuration: number
  remainingSec: number
  percent: number
}

export function computeTrackProgress(
  currentSec: number,
  durationSec: number
): TrackProgressSnapshot {
  const safeDuration = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0
  if (safeDuration <= 0) {
    return {
      clampedCurrent: 0,
      safeDuration: 0,
      remainingSec: 0,
      percent: 0,
    }
  }
  const safeCur = Number.isFinite(currentSec) ? currentSec : 0
  const clampedCurrent = Math.min(Math.max(safeCur, 0), safeDuration)
  const remainingSec = Math.max(0, safeDuration - clampedCurrent)
  const percent = Number(((clampedCurrent / safeDuration) * 100).toFixed(1))
  return {
    clampedCurrent,
    safeDuration,
    remainingSec,
    percent: Math.min(100, Math.max(0, percent)),
  }
}

export function clampVolume(value: number, fallback = 80): number {
  if (!Number.isFinite(value)) return Math.min(100, Math.max(0, Math.round(fallback)))
  return Math.min(100, Math.max(0, Math.round(value)))
}

export interface MuteToggleResult {
  isMuted: boolean
  volume: number
  lastNonZeroVolume: number
}

export function resolveMuteToggle(
  isMuted: boolean,
  currentVolume: number,
  lastNonZeroVolume: number
): MuteToggleResult {
  const safeCur = clampVolume(currentVolume, 80)
  const safeLast = Math.max(10, clampVolume(lastNonZeroVolume, 80))

  if (!isMuted && safeCur > 0) {
    return {
      isMuted: true,
      volume: 0,
      lastNonZeroVolume: safeCur,
    }
  }

  const restored = safeCur > 0 ? safeCur : safeLast
  return {
    isMuted: false,
    volume: restored,
    lastNonZeroVolume: restored,
  }
}

/**
 * Generates normalized [0.06..1.0] spectral band heights for the drawer audio visualizer.
 * Scales smoothly with playback energy (volumeRatio when playing, ~0 when paused/muted)
 * so volume changes and playback state visibly drive the acoustic response.
 */
export function computeVisualizerLevels(
  barCount: number,
  timeSec: number,
  energy: number,
  trackSeed = 0
): number[] {
  const count = Math.max(4, Math.min(64, Math.floor(barCount)))
  const safeEnergy = Number.isFinite(energy) ? Math.min(1, Math.max(0, energy)) : 0
  const t = Number.isFinite(timeSec) ? timeSec : 0
  const seedOffset = (trackSeed % 37) * 0.73
  const levels: number[] = new Array(count)

  // Subtle macro beat envelope (~118 BPM feel)
  const beatPulse = 0.5 + 0.5 * Math.sin(t * 6.2 + seedOffset)
  const subPulse = 0.5 + 0.5 * Math.sin(t * 3.1 - seedOffset * 0.5)

  for (let i = 0; i < count; i++) {
    const norm = count > 1 ? i / (count - 1) : 0.5
    // Natural musical frequency roll-off: punchy lows/mids, agile airy highs
    const contour = 0.72 + 0.36 * Math.sin(norm * Math.PI) - norm * 0.14
    const waveA = 0.5 + 0.5 * Math.sin(t * (4.1 + norm * 3.4) + i * 0.62 + seedOffset)
    const waveB = 0.5 + 0.5 * Math.cos(t * (2.6 + (1 - norm) * 2.8) - i * 0.41 + seedOffset * 1.4)
    const shimmer = 0.5 + 0.5 * Math.sin(t * 9.3 + i * 1.27 + seedOffset)

    const idleBreath = 0.11 + 0.065 * (0.5 + 0.5 * Math.sin(t * 1.6 + i * 0.48)) * contour
    const activeRaw =
      (waveA * 0.44 + waveB * 0.32 + shimmer * 0.24) *
      (0.68 + 0.32 * (norm < 0.35 ? beatPulse : subPulse)) *
      contour

    const blended = idleBreath + safeEnergy * Math.max(0.12, activeRaw) * 0.86
    levels[i] = Number(Math.min(1, Math.max(0.06, blended)).toFixed(4))
  }

  return levels
}

export const WORK_AUTOPLAY_SESSION_KEY = 'brinta_work_shop_autoplay_v1'

export type ShopPlaybackEvent =
  | 'enter-shop'
  | 'exit-shop'
  | 'open-full-shop'
  | 'manual-toggle'

export interface ShopPlaybackState {
  inShop: boolean
  isPlaying: boolean
  manuallyPausedInShop: boolean
  hasTriggeredFirstTrack: boolean
}

export interface ShopPlaybackDecision {
  command: 'play-first' | 'pause' | 'toggle' | 'none'
  nextState: ShopPlaybackState
}

/**
 * Pure state machine governing Work Shop auto-play (Track #1) on enter / Full Shop open
 * and auto-pause when leaving the shop section or navigating away.
 */
export function resolveShopPlaybackTransition(
  state: ShopPlaybackState,
  event: ShopPlaybackEvent
): ShopPlaybackDecision {
  if (event === 'open-full-shop') {
    return {
      command: 'play-first',
      nextState: {
        inShop: true,
        isPlaying: true,
        manuallyPausedInShop: false,
        hasTriggeredFirstTrack: true,
      },
    }
  }

  if (event === 'enter-shop') {
    if (!state.isPlaying && !state.manuallyPausedInShop) {
      return {
        command: 'play-first',
        nextState: {
          inShop: true,
          isPlaying: true,
          manuallyPausedInShop: false,
          hasTriggeredFirstTrack: true,
        },
      }
    }
    return {
      command: 'none',
      nextState: {
        ...state,
        inShop: true,
      },
    }
  }

  if (event === 'exit-shop') {
    const shouldPause = state.isPlaying
    return {
      command: shouldPause ? 'pause' : 'none',
      nextState: {
        ...state,
        inShop: false,
        isPlaying: false,
        manuallyPausedInShop: false,
      },
    }
  }

  // manual-toggle
  const nextPlaying = !state.isPlaying
  return {
    command: 'toggle',
    nextState: {
      ...state,
      isPlaying: nextPlaying,
      manuallyPausedInShop: state.inShop ? !nextPlaying : false,
    },
  }
}
