export type Provider = 'spotify' | 'youtube'

export type TrackStatus = 'queued' | 'searching' | 'downloading' | 'processing' | 'ready' | 'error'

export interface TrackMeta {
  /** Stable unique id, e.g. "sp:3h5T5..." or "yt:dQw4w9WgXcQ" */
  id: string
  title: string
  artist: string
  album?: string
  durationMs: number
  provider: Provider
  /** Original link (for single tracks) */
  sourceUrl?: string
  /** YouTube video id once matched */
  videoId?: string
  /** Title of the matched YouTube video, for transparency */
  matchedTitle?: string
  coverUrl?: string
}

export interface Track extends TrackMeta {
  status: TrackStatus
  progress: number
  filePath?: string
  coverPath?: string
  sizeBytes?: number
  error?: string
  addedAt: number
}

export interface Playlist {
  id: string
  name: string
  description?: string
  sourceUrl?: string
  coverUrl?: string
  coverPath?: string
  trackIds: string[]
  createdAt: number
}

export interface Settings {
  downloadDir: string
  format: 'mp3'
  quality: '320' | '256' | '192'
  autoDownload: boolean
  lang: 'tr' | 'en'
}

export interface Library {
  version: number
  playlists: Playlist[]
  tracks: Record<string, Track>
  settings: Settings
}

export interface ResolvedLink {
  kind: 'playlist' | 'album' | 'track'
  provider: Provider
  title: string
  artist?: string
  coverUrl?: string
  sourceUrl: string
  tracks: TrackMeta[]
  /** Set when Spotify page was capped by the embed */
  truncated?: boolean
}

export interface YtdlpStatus {
  state: 'checking' | 'downloading' | 'ready' | 'error'
  version?: string
  error?: string
  progress?: number
}

export interface DownloadUpdate {
  trackId: string
  status: TrackStatus
  progress: number
  error?: string
}

export interface AppInit {
  library: Library
  ytdlp: YtdlpStatus
  ffmpegReady: boolean
  platform: NodeJS.Platform
}

export interface AddPlaylistPayload {
  name: string
  sourceUrl?: string
  coverUrl?: string
  description?: string
  tracks: TrackMeta[]
  download: boolean
}
