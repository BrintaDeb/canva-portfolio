import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_WORK_TRACKS,
  clampVolume,
  computeTrackProgress,
  computeVisualizerLevels,
  cycleVisualizerStyle,
  extractYouTubePlaylistId,
  extractYouTubeVideoIds,
  filterTracksByQuery,
  formatDurationSeconds,
  formatTrackPosition,
  getYouTubeCoverUrl,
  getYouTubeWatchUrl,
  isPrivateLikedPlaylistId,
  isValidYouTubeVideoId,
  normalizeTracks,
  parseDurationLabel,
  parseImportedPlaylistPayload,
  parseStoredPlaylist,
  pickNextTrackIndex,
  resolveMuteToggle,
  resolveShopPlaybackTransition,
  stepTrackIndex,
} from './workMusicPlayer'
import { WORK_PLAYLIST_CONFIG, WORK_PLAYLIST_TRACKS } from '../data/workPlaylist'
import { MAX_PANEL_TILT_DEG, computeSubtlePanelTilt } from './Glass3DTilt.js'

test('baked Work Shop playlist contains all 35 exact unique playable tracks from PLAZBcMMkgx1s', () => {
  assert.equal(WORK_PLAYLIST_CONFIG.publicPlaylistId, 'PLAZBcMMkgx1s')
  assert.equal(WORK_PLAYLIST_TRACKS.length, 35)
  const uniqueIds = new Set(WORK_PLAYLIST_TRACKS.map((t) => t.videoId))
  assert.equal(uniqueIds.size, 35)

  for (const track of WORK_PLAYLIST_TRACKS) {
    assert.equal(isValidYouTubeVideoId(track.videoId), true, `Invalid ID: ${track.videoId}`)
    assert.ok(track.title.trim().length > 0)
    assert.ok(track.artist.trim().length > 0)
    assert.ok(track.duration && track.duration.includes(':'))
    assert.equal(track.coverUrl, getYouTubeCoverUrl(track.videoId))
  }

  assert.equal(WORK_PLAYLIST_TRACKS[0].videoId, 'MsMLaKj-As8')
  assert.equal(WORK_PLAYLIST_TRACKS[0].title, 'TAKETHAT (Elcee the Alchemist Remix)')
  assert.equal(WORK_PLAYLIST_TRACKS[34].videoId, 'r_393ODauyU')
  assert.equal(WORK_PLAYLIST_TRACKS[34].title, 'El Pistolero')
})

test('detects YouTube private Liked Videos playlist (list=LL) and Watch Later (list=WL)', () => {
  const llId = extractYouTubePlaylistId('https://www.youtube.com/playlist?list=LL')
  assert.equal(llId, 'LL')
  assert.equal(isPrivateLikedPlaylistId(llId), true)

  const parsed = parseImportedPlaylistPayload('https://www.youtube.com/playlist?list=LL')
  assert.deepEqual(parsed, { kind: 'private-liked', playlistId: 'LL' })

  const wlParsed = parseImportedPlaylistPayload('https://music.youtube.com/playlist?list=WL')
  assert.deepEqual(wlParsed, { kind: 'private-liked', playlistId: 'WL' })
})

test('extracts public or unlisted YouTube playlist IDs cleanly including PLAZBcMMkgx1s', () => {
  const url = 'https://youtube.com/playlist?list=PLAZBcMMkgx1s&si=Ra5MZKGA-wJfjAL4'
  assert.equal(extractYouTubePlaylistId(url), 'PLAZBcMMkgx1s')
  assert.deepEqual(parseImportedPlaylistPayload(url), {
    kind: 'playlist-id',
    playlistId: 'PLAZBcMMkgx1s',
  })
})

test('caps extracted video IDs strictly at 35 tracks and deduplicates preserving order', () => {
  const urls: string[] = []
  for (let i = 0; i < 45; i++) {
    const id = `track${String(i).padStart(6, '0')}` // 11 chars
    urls.push(`https://www.youtube.com/watch?v=${id}`)
  }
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

test('parses JSON playlist export preserving exact song names, artists, durations, and covers', () => {
  const payload = JSON.stringify([
    {
      videoId: 'MsMLaKj-As8',
      title: 'TAKETHAT (Elcee the Alchemist Remix)',
      artist: 'GR!DR',
      duration: '2:49',
      coverUrl: 'https://i.ytimg.com/vi/MsMLaKj-As8/hqdefault.jpg',
    },
  ])
  const parsed = parseImportedPlaylistPayload(payload)
  assert.equal(parsed.kind, 'tracks')
  if (parsed.kind === 'tracks') {
    assert.equal(parsed.tracks.length, 1)
    assert.equal(parsed.tracks[0].title, 'TAKETHAT (Elcee the Alchemist Remix)')
    assert.equal(parsed.tracks[0].artist, 'GR!DR')
    assert.equal(parsed.tracks[0].duration, '2:49')
  }
})

test('filters tracks by title or artist preserving original queue indices', () => {
  const skrillexMatches = filterTracksByQuery(WORK_PLAYLIST_TRACKS, 'skrillex')
  assert.ok(skrillexMatches.length >= 5)
  assert.equal(skrillexMatches[0].index, 2) // Naisha - CONTRABAND (feat. Skrillex...)

  const emptyMatches = filterTracksByQuery(WORK_PLAYLIST_TRACKS, '   ')
  assert.equal(emptyMatches.length, 35)
  assert.equal(emptyMatches[34].index, 34)
})

test('formats playback seconds and YouTube watch URLs cleanly', () => {
  assert.equal(formatDurationSeconds(0), '0:00')
  assert.equal(formatDurationSeconds(-5), '0:00')
  assert.equal(formatDurationSeconds(169), '2:49')
  assert.equal(formatDurationSeconds(3392), '56:32')
  assert.equal(formatDurationSeconds(3665), '1:01:05')
  assert.equal(
    getYouTubeWatchUrl('MsMLaKj-As8', 'PLAZBcMMkgx1s'),
    'https://www.youtube.com/watch?v=MsMLaKj-As8&list=PLAZBcMMkgx1s'
  )
})

test('wraps track index circularly and avoids immediate repeat when shuffling', () => {
  assert.equal(stepTrackIndex(0, -1, 35), 34)
  assert.equal(stepTrackIndex(34, 1, 35), 0)
  assert.equal(stepTrackIndex(12, 1, 35), 13)
  assert.equal(stepTrackIndex(0, 1, 0), 0)

  assert.equal(pickNextTrackIndex(5, 1, 35, false), 6)
  const shuffled = pickNextTrackIndex(5, 1, 35, true, 0.5)
  assert.notEqual(shuffled, 5)
  assert.ok(shuffled >= 0 && shuffled < 35)

  assert.equal(formatTrackPosition(0, 35), '01 / 35')
  assert.equal(formatTrackPosition(34, 35), '35 / 35')
  assert.equal(formatTrackPosition(0, 0), '00 / 35')
})

test('normalizes stored playlist payloads safely and drops malformed entries', () => {
  const good = normalizeTracks([
    { videoId: 'bad', title: 'Invalid' },
    { videoId: 'dQw4w9WgXcQ', title: 'Valid Song', artist: 'Artist', duration: '3:32' },
  ])
  assert.equal(good.length, 1)
  assert.equal(good[0].duration, '3:32')
  assert.equal(good[0].coverUrl, 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg')

  const restored = parseStoredPlaylist(
    JSON.stringify({
      sourceLabel: 'Website · Brinta Deb',
      updatedAt: '2026-12-07T00:00:00Z',
      tracks: good,
    })
  )
  assert.ok(restored)
  assert.equal(restored?.tracks.length, 1)
  assert.equal(parseStoredPlaylist('corrupted-json'), null)
  assert.equal(parseImportedPlaylistPayload('').kind, 'invalid')
})

test('parses duration labels and computes accurate track progress snapshots', () => {
  assert.equal(parseDurationLabel('2:49'), 169)
  assert.equal(parseDurationLabel('1:02:05'), 3725)
  assert.equal(parseDurationLabel('invalid'), 0)
  assert.equal(parseDurationLabel(undefined), 0)

  const mid = computeTrackProgress(84.5, 169)
  assert.equal(mid.clampedCurrent, 84.5)
  assert.equal(mid.remainingSec, 84.5)
  assert.equal(mid.percent, 50)

  const over = computeTrackProgress(999, 169)
  assert.equal(over.clampedCurrent, 169)
  assert.equal(over.remainingSec, 0)
  assert.equal(over.percent, 100)

  const empty = computeTrackProgress(10, 0)
  assert.equal(empty.percent, 0)
  assert.equal(empty.remainingSec, 0)
})

test('clamps volume and preserves last non-zero level across mute toggles', () => {
  assert.equal(clampVolume(-10), 0)
  assert.equal(clampVolume(142), 100)
  assert.equal(clampVolume(63.6), 64)
  assert.equal(clampVolume(Number.NaN, 75), 75)

  const muted = resolveMuteToggle(false, 65, 80)
  assert.deepEqual(muted, { isMuted: true, volume: 0, lastNonZeroVolume: 65 })

  const unmuted = resolveMuteToggle(true, 0, muted.lastNonZeroVolume)
  assert.deepEqual(unmuted, { isMuted: false, volume: 65, lastNonZeroVolume: 65 })
})

test('cycles visualizer styles and scales visualizer bar amplitudes with playback energy', () => {
  assert.equal(cycleVisualizerStyle('bars'), 'wave')
  assert.equal(cycleVisualizerStyle('wave'), 'pulse')
  assert.equal(cycleVisualizerStyle('pulse'), 'bars')

  const idle = computeVisualizerLevels(24, 1.5, 0, 0)
  const active = computeVisualizerLevels(24, 1.5, 0.9, 0)
  assert.equal(idle.length, 24)
  assert.equal(active.length, 24)

  const idleAvg = idle.reduce((a, b) => a + b, 0) / idle.length
  const activeAvg = active.reduce((a, b) => a + b, 0) / active.length
  assert.ok(idleAvg < 0.2, `Expected calm idle visualizer baseline, got ${idleAvg}`)
  assert.ok(activeAvg > idleAvg * 2.2, `Expected energetic active visualizer, got ${activeAvg}`)
  for (const val of active) {
    assert.ok(val >= 0.06 && val <= 1)
  }
})

test('caps Glass3DTilt angles strictly to subtle micro-tilt range even if larger value requested', () => {
  const corner = computeSubtlePanelTilt(1, 0, 10)
  assert.equal(corner.cappedMax, MAX_PANEL_TILT_DEG)
  assert.ok(Math.abs(corner.rx) <= MAX_PANEL_TILT_DEG / 2 + 0.01)
  assert.ok(Math.abs(corner.ry) <= MAX_PANEL_TILT_DEG / 2 + 0.01)

  const center = computeSubtlePanelTilt(0.5, 0.5, 1.2)
  assert.equal(center.rx, 0)
  assert.equal(center.ry, 0)
})

test('resolveShopPlaybackTransition auto-plays track #1 on enter/full-shop and auto-pauses on exit', () => {
  const initial = {
    inShop: false,
    isPlaying: false,
    manuallyPausedInShop: false,
    hasTriggeredFirstTrack: false,
  }

  // Scrolling into shop starts track #1
  const entered = resolveShopPlaybackTransition(initial, 'enter-shop')
  assert.equal(entered.command, 'play-first')
  assert.equal(entered.nextState.inShop, true)
  assert.equal(entered.nextState.isPlaying, true)
  assert.equal(entered.nextState.hasTriggeredFirstTrack, true)

  // Manual pause while inside shop suppresses re-triggering until user exits
  const manualPause = resolveShopPlaybackTransition(entered.nextState, 'manual-toggle')
  assert.equal(manualPause.command, 'toggle')
  assert.equal(manualPause.nextState.isPlaying, false)
  assert.equal(manualPause.nextState.manuallyPausedInShop, true)

  const stayInside = resolveShopPlaybackTransition(manualPause.nextState, 'enter-shop')
  assert.equal(stayInside.command, 'none')

  // Exiting shop clears manual pause lock
  const exitedAfterManual = resolveShopPlaybackTransition(manualPause.nextState, 'exit-shop')
  assert.equal(exitedAfterManual.command, 'none')
  assert.equal(exitedAfterManual.nextState.manuallyPausedInShop, false)

  // Exiting while playing automatically pauses playback
  const exitedWhilePlaying = resolveShopPlaybackTransition(entered.nextState, 'exit-shop')
  assert.equal(exitedWhilePlaying.command, 'pause')
  assert.equal(exitedWhilePlaying.nextState.isPlaying, false)
  assert.equal(exitedWhilePlaying.nextState.inShop, false)

  // Re-entering shop plays track #1 again
  const reentered = resolveShopPlaybackTransition(exitedWhilePlaying.nextState, 'enter-shop')
  assert.equal(reentered.command, 'play-first')
  assert.equal(reentered.nextState.isPlaying, true)

  // Opening Full Shop always enforces playing track #1
  const fullShop = resolveShopPlaybackTransition(manualPause.nextState, 'open-full-shop')
  assert.equal(fullShop.command, 'play-first')
  assert.equal(fullShop.nextState.isPlaying, true)
  assert.equal(fullShop.nextState.manuallyPausedInShop, false)
})
