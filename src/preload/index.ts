import { contextBridge, ipcRenderer } from 'electron'
import type {
  AddPlaylistPayload,
  AppInit,
  DownloadUpdate,
  Library,
  Playlist,
  ResolvedLink,
  Settings,
  YtdlpStatus
} from '../shared/types'

function subscribe<T>(channel: string, callback: (payload: T) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, payload: T): void => callback(payload)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const api = {
  init: (): Promise<AppInit> => ipcRenderer.invoke('app:init'),
  resolveLink: (url: string): Promise<ResolvedLink> => ipcRenderer.invoke('link:resolve', url),

  addPlaylist: (payload: AddPlaylistPayload): Promise<Playlist> =>
    ipcRenderer.invoke('playlist:add', payload),
  deletePlaylist: (id: string): Promise<boolean> => ipcRenderer.invoke('playlist:delete', id),
  renamePlaylist: (id: string, name: string): Promise<boolean> =>
    ipcRenderer.invoke('playlist:rename', id, name),
  removeTrackFromPlaylist: (playlistId: string, trackId: string): Promise<boolean> =>
    ipcRenderer.invoke('playlist:remove-track', playlistId, trackId),

  downloadTracks: (trackIds: string[]): Promise<boolean> =>
    ipcRenderer.invoke('track:download', trackIds),
  cancelDownload: (trackId: string): Promise<boolean> => ipcRenderer.invoke('track:cancel', trackId),
  deleteTrack: (trackId: string): Promise<boolean> => ipcRenderer.invoke('track:delete', trackId),
  revealTrack: (trackId: string): Promise<boolean> => ipcRenderer.invoke('track:reveal', trackId),

  updateSettings: (patch: Partial<Settings>): Promise<Settings> =>
    ipcRenderer.invoke('settings:update', patch),
  chooseDownloadDir: (): Promise<Settings | null> => ipcRenderer.invoke('settings:choose-dir'),
  openMusicDir: (): Promise<boolean> => ipcRenderer.invoke('shell:open-music-dir'),
  openExternal: (url: string): Promise<boolean> => ipcRenderer.invoke('shell:open-external', url),
  reinstallYtdlp: (): Promise<YtdlpStatus> => ipcRenderer.invoke('ytdlp:reinstall'),

  onLibraryChanged: (callback: (library: Library) => void): (() => void) =>
    subscribe('library:changed', callback),
  onDownloadUpdate: (callback: (update: DownloadUpdate) => void): (() => void) =>
    subscribe('download:update', callback),
  onYtdlpStatus: (callback: (status: YtdlpStatus) => void): (() => void) =>
    subscribe('ytdlp:status', callback),

  mediaUrl: (kind: 'track' | 'cover' | 'playlist', id: string): string =>
    `xen-media://media/${kind}/${encodeURIComponent(id)}`
}

export type XenApi = typeof api

contextBridge.exposeInMainWorld('xen', api)
