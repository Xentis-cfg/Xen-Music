import { app } from 'electron'
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { coversDir, defaultMusicDir, ensureDirs, isInsideDir, libraryFile, tmpDir } from './paths'
import type { Library, Playlist, Settings, Track, TrackMeta } from '../shared/types'

type Listener = (library: Library) => void

let library: Library | null = null
let saveTimer: NodeJS.Timeout | null = null
const listeners = new Set<Listener>()

function defaultSettings(): Settings {
  return {
    downloadDir: defaultMusicDir(),
    format: 'mp3',
    quality: '320',
    autoDownload: true,
    lang: app.getLocale().toLowerCase().startsWith('tr') ? 'tr' : 'en'
  }
}

function createEmptyLibrary(): Library {
  return { version: 1, playlists: [], tracks: {}, settings: defaultSettings() }
}

export function getLibrary(): Library {
  if (!library) loadLibrary()
  return library as Library
}

export function loadLibrary(): Library {
  const file = libraryFile()
  try {
    if (existsSync(file)) {
      const raw = JSON.parse(readFileSync(file, 'utf-8')) as Partial<Library>
      library = {
        version: 1,
        playlists: Array.isArray(raw.playlists) ? raw.playlists : [],
        tracks: raw.tracks && typeof raw.tracks === 'object' ? raw.tracks : {},
        settings: { ...defaultSettings(), ...(raw.settings ?? {}) }
      }
    } else {
      library = createEmptyLibrary()
    }
  } catch (error) {
    console.error('[library] okunamadi, yeni kutuphane olusturuluyor', error)
    library = createEmptyLibrary()
  }

  ensureDirs(getLibrary().settings.downloadDir)

  // Downloads cannot survive an app restart; put them back in the queue.
  let normalized = false
  for (const track of Object.values(getLibrary().tracks)) {
    if (track.status === 'searching' || track.status === 'downloading' || track.status === 'processing') {
      track.status = 'queued'
      track.progress = 0
      normalized = true
    }
  }
  if (normalized) console.log('[library] yarim kalan indirmeler kuyruga alindi')

  saveLibrary(true)
  return getLibrary()
}

export function onLibraryChanged(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function notifyLibraryChanged(): void {
  notify()
}

function notify(): void {
  const snapshot = getLibrary()
  for (const listener of listeners) {
    try {
      listener(snapshot)
    } catch {
      /* ignore */
    }
  }
}

export function saveLibrary(immediate = false): void {
  if (!library) return
  const persist = (): void => {
    if (!library) return
    const file = libraryFile()
    const tmp = `${file}.tmp`
    try {
      writeFileSync(tmp, JSON.stringify(library, null, 2), 'utf-8')
      renameSync(tmp, file)
    } catch (error) {
      console.error('[library] kaydedilemedi', error)
    }
  }

  if (immediate) {
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = null
    }
    persist()
    return
  }

  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveTimer = null
    persist()
  }, 250)
}

export function updateSettings(patch: Partial<Settings>): Settings {
  const lib = getLibrary()
  lib.settings = { ...lib.settings, ...patch }
  if (lib.settings.downloadDir) ensureDirs(lib.settings.downloadDir)
  saveLibrary()
  notify()
  return lib.settings
}

export function findTrack(id: string): Track | undefined {
  return getLibrary().tracks[id]
}

export function upsertTrack(meta: TrackMeta): Track {
  const lib = getLibrary()
  const existing = lib.tracks[meta.id]
  if (existing) {
    existing.title = meta.title || existing.title
    existing.artist = meta.artist || existing.artist
    existing.album = meta.album ?? existing.album
    if (meta.durationMs > 0) existing.durationMs = meta.durationMs
    if (meta.videoId && !existing.videoId) existing.videoId = meta.videoId
    if (meta.coverUrl && !existing.coverUrl) existing.coverUrl = meta.coverUrl
    return existing
  }

  const track: Track = {
    ...meta,
    status: 'queued',
    progress: 0,
    addedAt: Date.now()
  }
  lib.tracks[meta.id] = track
  return track
}

export function updateTrack(id: string, patch: Partial<Track>): Track | undefined {
  const lib = getLibrary()
  const track = lib.tracks[id]
  if (!track) return undefined
  Object.assign(track, patch)
  saveLibrary()
  return track
}

export function createPlaylist(payload: {
  name: string
  description?: string
  sourceUrl?: string
  coverUrl?: string
  tracks: TrackMeta[]
}): Playlist {
  const lib = getLibrary()
  const trackIds: string[] = []
  for (const meta of payload.tracks) {
    const track = upsertTrack(meta)
    if (!trackIds.includes(track.id)) trackIds.push(track.id)
  }

  const playlist: Playlist = {
    id: `pl_${randomUUID()}`,
    name: payload.name.trim() || 'Yeni Liste',
    description: payload.description,
    sourceUrl: payload.sourceUrl,
    coverUrl: payload.coverUrl,
    trackIds,
    createdAt: Date.now()
  }

  lib.playlists.unshift(playlist)
  saveLibrary(true)
  notify()
  return playlist
}

export function deletePlaylist(id: string): void {
  const lib = getLibrary()
  lib.playlists = lib.playlists.filter((playlist) => playlist.id !== id)
  saveLibrary(true)
  notify()
}

export function renamePlaylist(id: string, name: string): void {
  const lib = getLibrary()
  const playlist = lib.playlists.find((item) => item.id === id)
  if (playlist) playlist.name = name.trim() || playlist.name
  saveLibrary()
  notify()
}

export function removeTrackFromPlaylist(playlistId: string, trackId: string): void {
  const lib = getLibrary()
  const playlist = lib.playlists.find((item) => item.id === playlistId)
  if (!playlist) return
  playlist.trackIds = playlist.trackIds.filter((id) => id !== trackId)
  saveLibrary()
  notify()
}

export function setPlaylistCover(playlistId: string, coverPath: string): void {
  const lib = getLibrary()
  const playlist = lib.playlists.find((item) => item.id === playlistId)
  if (!playlist) return
  playlist.coverPath = coverPath
  saveLibrary()
}

/** True only for paths the app itself manages, so a tampered library cannot delete arbitrary files. */
export function isManagedPath(target: string): boolean {
  const lib = getLibrary()
  return [lib.settings.downloadDir, coversDir(), tmpDir()].some((dir) => isInsideDir(target, dir))
}

/** Deletes a track from the library and from every playlist, plus its files. */
export function deleteTrack(id: string): void {
  const lib = getLibrary()
  const track = lib.tracks[id]
  if (!track) return

  for (const playlist of lib.playlists) {
    playlist.trackIds = playlist.trackIds.filter((trackId) => trackId !== id)
  }
  delete lib.tracks[id]

  for (const file of [track.filePath, track.coverPath]) {
    if (!file || !isManagedPath(file)) continue
    try {
      if (existsSync(file)) rmSync(file, { force: true })
    } catch {
      /* ignore */
    }
  }

  saveLibrary()
  notify()
}
