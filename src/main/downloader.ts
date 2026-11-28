import { EventEmitter } from 'node:events'
import { copyFileSync, existsSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { DownloadUpdate, TrackStatus } from '../shared/types'
import { coversDir, ensureDirs, tmpDir } from './paths'
import { getLibrary, notifyLibraryChanged, saveLibrary, updateTrack } from './library'
import { findBestMatch } from './matcher'
import { getFfmpegDir, isFfmpegReady, listTmpFiles, prepareTools, runYtdlp } from './ytdlp'
import { friendlyDownloadError, sanitizeFile } from './util'

export const downloadEvents = new EventEmitter()

const queue: string[] = []
const cancelled = new Set<string>()
let active = 0
const MAX_CONCURRENT = 2

function emit(trackId: string, status: TrackStatus, progress: number, error?: string): void {
  updateTrack(trackId, { status, progress, ...(error ? { error } : {}) })
  const update: DownloadUpdate = { trackId, status, progress, error }
  downloadEvents.emit('update', update)
}

export function enqueue(trackIds: string[]): void {
  const lib = getLibrary()
  for (const id of trackIds) {
    const track = lib.tracks[id]
    if (!track) continue
    if (track.status === 'ready') continue
    if (['searching', 'downloading', 'processing'].includes(track.status)) continue
    if (queue.includes(id)) continue
    queue.push(id)
    if (track.status === 'error') updateTrack(id, { status: 'queued', progress: 0, error: undefined })
  }
  pump()
}

function pump(): void {
  while (active < MAX_CONCURRENT && queue.length > 0) {
    const id = queue.shift()
    if (!id) break
    active += 1
    void downloadOne(id)
      .catch((error) => {
        const message = friendlyDownloadError(error instanceof Error ? error.message : String(error))
        emit(id, 'error', 0, message)
      })
      .finally(() => {
        active -= 1
        pump()
      })
  }
}

export function cancelDownload(trackId: string): void {
  cancelled.add(trackId)
  const index = queue.indexOf(trackId)
  if (index >= 0) queue.splice(index, 1)
  emit(trackId, 'queued', 0)
}

const VIDEO_ID = /^[A-Za-z0-9_-]{1,32}$/

function uniqueAudioPath(dir: string, base: string, videoId: string): string {
  const safeBase = base.slice(0, 90) || 'track'
  const suffix = videoId.slice(-4).replace(/[^A-Za-z0-9_-]/g, '')
  let candidate = join(dir, `${safeBase}.mp3`)
  if (!existsSync(candidate)) return candidate
  candidate = join(dir, `${safeBase} (${suffix}).mp3`)
  let counter = 2
  while (existsSync(candidate)) {
    candidate = join(dir, `${safeBase.slice(0, 84)} (${suffix}-${counter}).mp3`)
    counter += 1
  }
  return candidate
}

async function downloadOne(trackId: string): Promise<void> {
  await prepareTools()
  const lib = getLibrary()
  const track = lib.tracks[trackId]
  if (!track) return
  const settings = lib.settings
  ensureDirs(settings.downloadDir)

  let videoId = track.videoId

  // 1) Find a matching YouTube video when the source was Spotify.
  if (!videoId) {
    emit(trackId, 'searching', 0)
    const match = await findBestMatch(track)
    if (!match?.id) throw new Error('YouTube uzerinde eslesen sarki bulunamadi')
    videoId = match.id
    updateTrack(trackId, { videoId, matchedTitle: match.title })
    saveLibrary(true)
  }

  if (cancelled.has(trackId)) {
    cancelled.delete(trackId)
    return
  }

  if (!VIDEO_ID.test(videoId)) throw new Error('Gecersiz video kimligi')

  emit(trackId, 'downloading', 0)

  const base = `xen-${sanitizeFile(track.id, 'track').replace(/\s/g, '_')}`
  for (const leftover of listTmpFiles(base)) {
    try {
      rmSync(join(tmpDir(), leftover), { force: true })
    } catch {
      /* ignore */
    }
  }

  const args = [
    `https://www.youtube.com/watch?v=${videoId}`,
    '--no-playlist',
    '--newline',
    '--no-warnings',
    '--no-mtime',
    '--retries',
    '3',
    '--fragment-retries',
    '3',
    '-f',
    'bestaudio/best',
    '-x',
    '--audio-format',
    'mp3',
    '--audio-quality',
    `${settings.quality}K`,
    '--write-thumbnail',
    '--convert-thumbnails',
    'jpg',
    '--embed-thumbnail',
    '--add-metadata',
    '-o',
    join(tmpDir(), `${base}.%(ext)s`)
  ]

  if (isFfmpegReady()) args.push('--ffmpeg-location', getFfmpegDir())

  let lastEmit = 0
  await runYtdlp(args, {
    timeoutMs: 20 * 60 * 1000,
    onLine: (line) => {
      const progressMatch = line.match(/\[download\]\s+(\d{1,3}(?:\.\d+)?)%/)
      if (progressMatch) {
        const progress = Math.min(99, Math.round(Number(progressMatch[1])))
        const now = Date.now()
        if (now - lastEmit > 120 || progress >= 99) {
          lastEmit = now
          emit(trackId, 'downloading', progress)
        }
        return
      }
      if (
        line.includes('[ExtractAudio]') ||
        line.includes('[Metadata]') ||
        line.includes('[ThumbnailsConvertor]') ||
        line.includes('[EmbedThumbnail]')
      ) {
        emit(trackId, 'processing', 99)
      }
    }
  })

  if (cancelled.has(trackId)) {
    cancelled.delete(trackId)
    for (const leftover of listTmpFiles(base)) {
      try {
        rmSync(join(tmpDir(), leftover), { force: true })
      } catch {
        /* ignore */
      }
    }
    return
  }

  const files = listTmpFiles(base)
  const audioFile = files.find((file) => file.toLowerCase().endsWith('.mp3'))
  if (!audioFile) throw new Error('Ses dosyasi olusturulamadi (ffmpeg hatasi olabilir)')

  const sourcePath = join(tmpDir(), audioFile)
  if (statSync(sourcePath).size < 10_000) throw new Error('Indirilen dosya cok kucuk, tekrar dene')

  const targetPath = uniqueAudioPath(
    settings.downloadDir,
    `${sanitizeFile(track.artist, 'Sanatci')} - ${sanitizeFile(track.title, 'Sarki')}`,
    videoId
  )

  renameSync(sourcePath, targetPath)

  let coverPath: string | undefined
  const imageFile = files.find((file) => /\.(jpg|jpeg|png|webp)$/i.test(file))
  if (imageFile) {
    const coverTarget = join(coversDir(), `${sanitizeFile(track.id, 'cover').replace(/\s/g, '_')}.jpg`)
    try {
      copyFileSync(join(tmpDir(), imageFile), coverTarget)
      coverPath = coverTarget
    } catch {
      /* ignore */
    }
  }

  for (const leftover of listTmpFiles(base)) {
    try {
      rmSync(join(tmpDir(), leftover), { force: true })
    } catch {
      /* ignore */
    }
  }

  updateTrack(trackId, {
    status: 'ready',
    progress: 100,
    filePath: targetPath,
    coverPath,
    videoId,
    sizeBytes: statSync(targetPath).size,
    error: undefined
  })
  saveLibrary(true)
  const update: DownloadUpdate = { trackId, status: 'ready', progress: 100 }
  downloadEvents.emit('update', update)
  notifyLibraryChanged()
}

/** Removes orphaned temporary files from interrupted downloads. */
export function cleanupTemp(): void {
  try {
    for (const file of readdirSync(tmpDir())) {
      try {
        rmSync(join(tmpDir(), file), { force: true, recursive: true })
      } catch {
        /* ignore */
      }
    }
  } catch {
    /* ignore */
  }
}
