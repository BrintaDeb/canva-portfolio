import { MAX_WORK_TRACKS, type WorkMusicTrack } from '../utils/workMusicPlayer'

/**
 * Work Shop YouTube Playlist Configuration
 *
 * YouTube's `list=LL` ("Liked videos") playlist is strictly private to the
 * signed-in Google account and cannot be read anonymously.
 *
 * To embed your exact last 35 liked songs for every portfolio visitor:
 * 1. Open https://www.youtube.com/playlist?list=LL while signed into YouTube.
 * 2. Copy your last 35 liked songs into a Public or Unlisted playlist (`list=PL...`)
 *    or export them via Google Takeout ("Liked videos.csv").
 * 3. Paste that playlist link (or CSV/links) into the Work Shop player's Sync drawer,
 *    or share the Public/Unlisted `list=PL...` URL to bake all 35 exact tracks here.
 */
export const WORK_PLAYLIST_CONFIG = {
  sourceUrl: 'https://www.youtube.com/playlist?list=LL',
  publicPlaylistId: '',
  maxTracks: MAX_WORK_TRACKS,
} as const

export const WORK_PLAYLIST_TRACKS: WorkMusicTrack[] = []
