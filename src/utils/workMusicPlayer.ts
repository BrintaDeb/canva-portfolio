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
