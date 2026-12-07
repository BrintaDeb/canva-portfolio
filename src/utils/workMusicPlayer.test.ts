import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_WORK_TRACKS,
  extractYouTubePlaylistId,
  extractYouTubeVideoIds,
  formatTrackPosition,
  getYouTubeCoverUrl,
  isPrivateLikedPlaylistId,
  normalizeTracks,
  parseImportedPlaylistPayload,
  parseStoredPlaylist,
  stepTrackIndex,
} from './workMusicPlayer'

test('detects YouTube private Liked Videos playlist (list=LL) and Watch Later (list=WL)', () => {
  const llId = extractYouTubePlaylistId('https://www.youtube.com/playlist?list=LL')
  assert.equal(llId, 'LL')
  assert.equal(isPrivateLikedPlaylistId(llId), true)

  const parsed = parseImportedPlaylistPayload('https://www.youtube.com/playlist?list=LL')
  assert.deepEqual(parsed, { kind: 'private-liked', playlistId: 'LL' })

  const wlParsed = parseImportedPlaylistPayload('https://music.youtube.com/playlist?list=WL')
  assert.deepEqual(wlParsed, { kind: 'private-liked', playlistId: 'WL' })
})

test('extracts public or unlisted YouTube playlist IDs cleanly', () => {
  const url = 'https://www.youtube.com/playlist?list=PL4fGSI1pDJn69On1f-8NAvX_CYlx7QyZc'
  assert.equal(
    extractYouTubePlaylistId(url),
    'PL4fGSI1pDJn69On1f-8NAvX_CYlx7QyZc'
  )
  assert.deepEqual(parseImportedPlaylistPayload(url), {
    kind: 'playlist-id',
    playlistId: 'PL4fGSI1pDJn69On1f-8NAvX_CYlx7QyZc',
  })
})

test('caps extracted video IDs strictly at 35 tracks and deduplicates preserving order', () => {
  const urls: string[] = []
  for (let i = 0; i < 45; i++) {
    const id = `track${String(i).padStart(6, '0')}` // 11 chars
    urls.push(`https://www.youtube.com/watch?v=${id}`)
  }
  // Add a duplicate of the first track
  urls.push('https://youtu.be/track000000')

  const ids = extractYouTubeVideoIds(urls.join('\n'))
  assert.equal(ids.length, MAX_WORK_TRACKS)
  assert.equal(ids[0], 'track000000')
  assert.equal(ids[34], 'track000034')
})

test('parses Google Takeout Liked videos CSV and generates exact YouTube hqdefault cover URLs', () => {
  const csv = [
    'Video ID,Playlist Video Creation Timestamp',
    'dQw4w9WgXcQ,2026-01-12T10:00:00+00:00',
    'kJQP7kiw5Fk,2026-01-11T09:15:00+00:00',
    '"9bZkp7q19f0",2026-01-10T08:30:00+00:00',
  ].join('\n')

  const parsed = parseImportedPlaylistPayload(csv)
  assert.equal(parsed.kind, 'tracks')
  if (parsed.kind === 'tracks') {
    assert.equal(parsed.tracks.length, 3)
    assert.equal(parsed.tracks[0].videoId, 'dQw4w9WgXcQ')
    assert.equal(parsed.tracks[0].coverUrl, getYouTubeCoverUrl('dQw4w9WgXcQ'))
    assert.equal(parsed.tracks[2].videoId, '9bZkp7q19f0')
  }
})

test('parses JSON playlist export preserving exact song names, artists, and covers up to 35', () => {
  const payload = JSON.stringify([
    {
      videoId: 'dQw4w9WgXcQ',
      title: 'Exact Song Title',
      artist: 'Exact Artist',
      coverUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    },
  ])
  const parsed = parseImportedPlaylistPayload(payload)
  assert.equal(parsed.kind, 'tracks')
  if (parsed.kind === 'tracks') {
    assert.equal(parsed.tracks.length, 1)
    assert.equal(parsed.tracks[0].title, 'Exact Song Title')
    assert.equal(parsed.tracks[0].artist, 'Exact Artist')
    assert.equal(parsed.tracks[0].coverUrl, 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg')
  }
})

test('rejects empty or invalid playlist input cleanly', () => {
  assert.equal(parseImportedPlaylistPayload('').kind, 'invalid')
  assert.equal(parseImportedPlaylistPayload('not a youtube link').kind, 'invalid')
})

test('wraps track index circularly and formats tabular track position', () => {
  assert.equal(stepTrackIndex(0, -1, 35), 34)
  assert.equal(stepTrackIndex(34, 1, 35), 0)
  assert.equal(stepTrackIndex(12, 1, 35), 13)
  assert.equal(stepTrackIndex(0, 1, 0), 0)

  assert.equal(formatTrackPosition(0, 35), '01 / 35')
  assert.equal(formatTrackPosition(34, 35), '35 / 35')
  assert.equal(formatTrackPosition(0, 0), '00 / 35')
})

test('normalizes stored playlist payloads safely and drops malformed entries', () => {
  const good = normalizeTracks([
    { videoId: 'bad', title: 'Invalid' },
    { videoId: 'dQw4w9WgXcQ', title: 'Valid Song', artist: 'Artist' },
  ])
  assert.equal(good.length, 1)
  assert.equal(good[0].coverUrl, 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg')

  const restored = parseStoredPlaylist(
    JSON.stringify({
      sourceLabel: 'Liked Songs',
      updatedAt: '2026-12-07T00:00:00Z',
      tracks: good,
    })
  )
  assert.ok(restored)
  assert.equal(restored?.tracks.length, 1)
  assert.equal(parseStoredPlaylist('corrupted-json'), null)
})
