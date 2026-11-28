import { app, BrowserWindow, dialog, ipcMain, screen, session, shell } from 'electron'
import { existsSync, statSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import type { AddPlaylistPayload, Library, TrackMeta, YtdlpStatus } from '../shared/types'
import { coversDir, defaultMusicDir, ensureDirs } from './paths'
import {
  createPlaylist,
  deletePlaylist,
  deleteTrack,
  getLibrary,
  isManagedPath,
  loadLibrary,
  onLibraryChanged,
  removeTrackFromPlaylist,
  renamePlaylist,
  setPlaylistCover,
  notifyLibraryChanged,
  updateSettings
} from './library'
import { cleanupTemp, cancelDownload, downloadEvents, enqueue } from './downloader'
import { isFfmpegReady, getYtdlpStatus, onYtdlpStatus, prepareTools, reinstallYtdlp } from './ytdlp'
import { isSpotifyLink, resolveSpotify } from './spotify'
import { isYoutubeLink, resolveYoutube } from './youtube'
import { handleMediaProtocol, registerMediaScheme } from './protocol'
import { fetchImageToFile, sanitizeFile } from './util'

registerMediaScheme()

const APP_ID = 'com.xen.music'
const isDev = !app.isPackaged
const MAX_TRACKS_PER_REQUEST = 2000
const MAX_URL_LENGTH = 2048

const PROD_CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: xen-media: https:",
  "media-src 'self' xen-media: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "form-action 'none'",
  "base-uri 'none'",
  "object-src 'none'",
  "frame-src 'none'"
].join('; ')

if (isDev && process.env.XEN_DEBUG_PORT) {
  app.commandLine.appendSwitch('remote-debugging-port', process.env.XEN_DEBUG_PORT)
}

let mainWindow: BrowserWindow | null = null

function broadcast(channel: string, payload: unknown): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload)
  }
}

function assertSender(event: Electron.IpcMainInvokeEvent): void {
  if (!mainWindow || mainWindow.isDestroyed() || event.sender !== mainWindow.webContents) {
    throw new Error('Yetkisiz istek.')
  }
}

function asString(value: unknown, max = MAX_URL_LENGTH): string {
  if (typeof value !== 'string') throw new Error('Gecersiz parametre.')
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > max) throw new Error('Gecersiz parametre.')
  return trimmed
}

function asId(value: unknown): string {
  return asString(value, 200)
}

function asIdList(value: unknown): string[] {
  if (!Array.isArray(value)) throw new Error('Gecersiz parametre.')
  if (value.length > MAX_TRACKS_PER_REQUEST) throw new Error('Cok fazla sarki.')
  return value.filter(
    (item): item is string => typeof item === 'string' && item.length > 0 && item.length <= 200
  )
}

function httpUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > MAX_URL_LENGTH) return undefined
  return /^https?:\/\//i.test(value) ? value : undefined
}

function optionalText(value: unknown, max: number): string | undefined {
  return typeof value === 'string' ? value.slice(0, max) : undefined
}

function sanitizeTrackMeta(value: unknown): TrackMeta {
  if (!value || typeof value !== 'object') throw new Error('Gecersiz sarki.')
  const input = value as Record<string, unknown>
  const provider = input.provider === 'spotify' || input.provider === 'youtube' ? input.provider : null
  if (!provider) throw new Error('Gecersiz kaynak.')
  const duration =
    typeof input.durationMs === 'number' && Number.isFinite(input.durationMs) && input.durationMs >= 0
      ? Math.min(input.durationMs, 86_400_000)
      : 0
  return {
    id: asId(input.id),
    title: optionalText(input.title, 300) || 'Bilinmeyen',
    artist: optionalText(input.artist, 300) || '',
    album: optionalText(input.album, 300),
    durationMs: duration,
    provider,
    sourceUrl: httpUrl(input.sourceUrl),
    videoId: optionalText(input.videoId, 64),
    matchedTitle: optionalText(input.matchedTitle, 300),
    coverUrl: httpUrl(input.coverUrl)
  }
}

function sanitizePlaylistPayload(payload: unknown): AddPlaylistPayload {
  if (!payload || typeof payload !== 'object') throw new Error('Gecersiz istek.')
  const input = payload as Record<string, unknown>
  if (!Array.isArray(input.tracks) || input.tracks.length === 0) {
    throw new Error('Eklenecek sarki bulunamadi.')
  }
  if (input.tracks.length > MAX_TRACKS_PER_REQUEST) throw new Error('Cok fazla sarki.')
  return {
    name: optionalText(input.name, 200) || 'Yeni Liste',
    description: optionalText(input.description, 500),
    sourceUrl: httpUrl(input.sourceUrl),
    coverUrl: httpUrl(input.coverUrl),
    tracks: input.tracks.map(sanitizeTrackMeta),
    download: input.download === true
  }
}

function sanitizeSettingsPatch(patch: unknown): Partial<Library['settings']> {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new Error('Gecersiz ayar.')
  const input = patch as Record<string, unknown>
  const next: Partial<Library['settings']> = {}
  if ('quality' in input) {
    if (input.quality !== '320' && input.quality !== '256' && input.quality !== '192') {
      throw new Error('Gecersiz kalite.')
    }
    next.quality = input.quality
  }
  if ('format' in input) {
    if (input.format !== 'mp3') throw new Error('Gecersiz format.')
    next.format = 'mp3'
  }
  if ('autoDownload' in input) {
    if (typeof input.autoDownload !== 'boolean') throw new Error('Gecersiz ayar.')
    next.autoDownload = input.autoDownload
  }
  if ('downloadDir' in input) {
    const dir = asString(input.downloadDir, 1024)
    if (!isAbsolute(dir)) throw new Error('Gecersiz klasor.')
    next.downloadDir = dir
  }
  if ('lang' in input) {
    if (input.lang !== 'tr' && input.lang !== 'en') throw new Error('Gecersiz dil.')
    next.lang = input.lang
  }
  return next
}

async function attachPlaylistCover(playlistId: string, coverUrl?: string): Promise<void> {
  if (!coverUrl) return
  const filePath = join(coversDir(), `${sanitizeFile(playlistId, 'playlist')}.jpg`)
  const ok = await fetchImageToFile(coverUrl, filePath)
  if (ok) {
    setPlaylistCover(playlistId, filePath)
    notifyLibraryChanged()
  }
}

function applySecurityPolicies(): void {
  const defaultSession = session.defaultSession
  defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
  defaultSession.setPermissionCheckHandler(() => false)
  if (!isDev) {
    defaultSession.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [PROD_CSP]
        }
      })
    })
  }
}

function createWindow(): void {
  const workArea = screen.getPrimaryDisplay().workAreaSize
  const width = Math.min(1320, Math.max(900, workArea.width - 60))
  const height = Math.min(860, Math.max(620, workArea.height - 60))
  const iconPath = app.isPackaged
    ? join(process.resourcesPath, 'icon.ico')
    : join(__dirname, '../../build/icon.ico')

  mainWindow = new BrowserWindow({
    width,
    height,
    minWidth: 900,
    minHeight: 600,
    center: true,
    show: false,
    backgroundColor: '#0a0a0a',
    title: 'Xen Music',
    autoHideMenuBar: true,
    icon: existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      webSecurity: true,
      spellcheck: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (isDev && devUrl) {
    void mainWindow.loadURL(devUrl)
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function registerIpc(): void {
  ipcMain.handle('app:init', (event) => {
    assertSender(event)
    return {
      library: getLibrary(),
      ytdlp: getYtdlpStatus(),
      ffmpegReady: isFfmpegReady(),
      platform: process.platform
    }
  })

  ipcMain.handle('link:resolve', async (event, url: unknown) => {
    assertSender(event)
    const trimmed = asString(url)
    if (isSpotifyLink(trimmed)) return resolveSpotify(trimmed)
    if (isYoutubeLink(trimmed)) return resolveYoutube(trimmed)
    throw new Error(
      'Desteklenmeyen link. Spotify (open.spotify.com) veya YouTube (youtube.com / youtu.be) linki yapistir.'
    )
  })

  ipcMain.handle('playlist:add', async (event, payload: unknown) => {
    assertSender(event)
    const input = sanitizePlaylistPayload(payload)
    const playlist = createPlaylist({
      name: input.name,
      description: input.description,
      sourceUrl: input.sourceUrl,
      coverUrl: input.coverUrl,
      tracks: input.tracks
    })

    if (input.coverUrl) {
      void attachPlaylistCover(playlist.id, input.coverUrl)
    }

    const shouldDownload = input.download || getLibrary().settings.autoDownload
    if (shouldDownload) {
      const pending = playlist.trackIds.filter((id) => getLibrary().tracks[id]?.status !== 'ready')
      enqueue(pending)
    }

    return playlist
  })

  ipcMain.handle('playlist:delete', (event, id: unknown) => {
    assertSender(event)
    deletePlaylist(asId(id))
    return true
  })

  ipcMain.handle('playlist:rename', (event, id: unknown, name: unknown) => {
    assertSender(event)
    renamePlaylist(asId(id), asString(name, 200))
    return true
  })

  ipcMain.handle('playlist:remove-track', (event, playlistId: unknown, trackId: unknown) => {
    assertSender(event)
    removeTrackFromPlaylist(asId(playlistId), asId(trackId))
    return true
  })

  ipcMain.handle('track:download', (event, trackIds: unknown) => {
    assertSender(event)
    enqueue(asIdList(trackIds))
    return true
  })

  ipcMain.handle('track:cancel', (event, trackId: unknown) => {
    assertSender(event)
    cancelDownload(asId(trackId))
    return true
  })

  ipcMain.handle('track:delete', (event, trackId: unknown) => {
    assertSender(event)
    deleteTrack(asId(trackId))
    return true
  })

  ipcMain.handle('track:reveal', (event, trackId: unknown) => {
    assertSender(event)
    const track = getLibrary().tracks[asId(trackId)]
    if (track?.filePath && isManagedPath(track.filePath) && existsSync(track.filePath)) {
      shell.showItemInFolder(track.filePath)
    }
    return true
  })

  ipcMain.handle('settings:update', (event, patch: unknown) => {
    assertSender(event)
    return updateSettings(sanitizeSettingsPatch(patch))
  })

  ipcMain.handle('settings:choose-dir', async (event) => {
    assertSender(event)
    const options: Electron.OpenDialogOptions = {
      title: 'Muzik klasoru sec',
      defaultPath: getLibrary().settings.downloadDir || defaultMusicDir(),
      properties: ['openDirectory', 'createDirectory']
    }
    const result = mainWindow
      ? await dialog.showOpenDialog(mainWindow, options)
      : await dialog.showOpenDialog(options)
    if (result.canceled || result.filePaths.length === 0) return null
    const dir = result.filePaths[0]
    ensureDirs(dir)
    return updateSettings({ downloadDir: dir })
  })

  ipcMain.handle('shell:open-music-dir', async (event) => {
    assertSender(event)
    const dir = getLibrary().settings.downloadDir
    ensureDirs(dir)
    if (!existsSync(dir) || !statSync(dir).isDirectory()) return false
    await shell.openPath(dir)
    return true
  })

  ipcMain.handle('shell:open-external', async (event, url: unknown) => {
    assertSender(event)
    const target = httpUrl(url)
    if (!target) return false
    await shell.openExternal(target)
    return true
  })

  ipcMain.handle('ytdlp:reinstall', async (event) => {
    assertSender(event)
    return reinstallYtdlp()
  })
}

app.on('web-contents-created', (_event, contents) => {
  contents.on('will-attach-webview', (event) => {
    event.preventDefault()
  })
  contents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  const blockNavigation = (event: Electron.Event, url: string): void => {
    const devUrl = process.env['ELECTRON_RENDERER_URL']
    if (isDev && devUrl && url.startsWith(devUrl)) return
    event.preventDefault()
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url)
  }
  contents.on('will-navigate', blockNavigation)
  contents.on('will-redirect', blockNavigation)
})

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })

  app.whenReady().then(async () => {
    app.setAppUserModelId(APP_ID)
    app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')
    applySecurityPolicies()
    loadLibrary()
    ensureDirs(getLibrary().settings.downloadDir)
    cleanupTemp()

    handleMediaProtocol()
    registerIpc()

    onLibraryChanged((library) => broadcast('library:changed', library))
    downloadEvents.on('update', (update) => broadcast('download:update', update))
    onYtdlpStatus((status) => broadcast('ytdlp:status', status))

    createWindow()

    prepareTools().catch((error) => {
      console.error('[ytdlp] hazirlanamadi', error)
    })

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
