import { useCallback, useEffect, useRef, useState } from 'react'
import type { JSX } from 'react'
import type { Library, Playlist, Settings, YtdlpStatus } from '@shared/types'
import { AddLinkModal } from './components/AddLinkModal'
import { ConfirmDialog, type ConfirmOptions } from './components/ConfirmDialog'
import { DownloadsView } from './components/DownloadsView'
import { HomeView } from './components/HomeView'
import { AlertIcon, MusicIcon, PlusIcon, RefreshIcon, SearchIcon, SpinnerIcon } from './components/Icons'
import { LangSwitch } from './components/LangSwitch'
import { PlayerBar } from './components/PlayerBar'
import { PlaylistView } from './components/PlaylistView'
import { SettingsView } from './components/SettingsView'
import { Sidebar, type View } from './components/Sidebar'
import { Toasts, type ToastItem, type ToastKind } from './components/Toasts'
import { msg, setLang, useI18n } from './lib/i18n'
import { usePlayer } from './lib/usePlayer'

function errorText(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error)
  return raw
    .replace(/^Error invoking remote method '[^']+':\s*/i, '')
    .replace(/^Error:\s*/i, '')
    .trim()
}

export default function App(): JSX.Element {
  const { t } = useI18n()
  const [library, setLibrary] = useState<Library | null>(null)
  const [ytdlp, setYtdlp] = useState<YtdlpStatus>({ state: 'checking' })
  const [ffmpegReady, setFfmpegReady] = useState(false)
  const [view, setView] = useState<View>({ name: 'home' })
  const [search, setSearch] = useState('')
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [addOpen, setAddOpen] = useState(false)
  const [addInitialUrl, setAddInitialUrl] = useState<string | undefined>(undefined)
  const [confirm, setConfirm] = useState<ConfirmOptions | null>(null)

  const toastSeq = useRef(0)
  const libraryRef = useRef<Library | null>(null)
  libraryRef.current = library

  const pushToast = useCallback((message: string, kind: ToastKind = 'info'): void => {
    toastSeq.current += 1
    const id = toastSeq.current
    setToasts((previous) => [...previous.slice(-3), { id, kind, message }])
  }, [])

  const dismissToast = useCallback((id: number): void => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id))
  }, [])

  const requestDownload = useCallback((trackId: string): void => {
    void window.xen.downloadTracks([trackId])
  }, [])

  const player = usePlayer(library?.tracks ?? {}, requestDownload)
  const playerRef = useRef(player)
  playerRef.current = player

  // Bootstrap + subscriptions
  useEffect(() => {
    let alive = true
    void window.xen
      .init()
      .then((data) => {
        if (!alive) return
        setLang(data.library.settings.lang)
        setLibrary(data.library)
        setYtdlp(data.ytdlp)
        setFfmpegReady(data.ffmpegReady)
      })
      .catch((error) => {
        if (!alive) return
        pushToast(msg('app.bootError', { error: errorText(error) }), 'error')
      })

    const offLibrary = window.xen.onLibraryChanged((next) => setLibrary(next))
    const offDownload = window.xen.onDownloadUpdate((update) => {
      setLibrary((previous) => {
        if (!previous) return previous
        const track = previous.tracks[update.trackId]
        if (!track) return previous
        return {
          ...previous,
          tracks: {
            ...previous.tracks,
            [update.trackId]: {
              ...track,
              status: update.status,
              progress: update.progress,
              error: update.error
            }
          }
        }
      })
    })
    const offYtdlp = window.xen.onYtdlpStatus((status) => setYtdlp(status))

    return () => {
      alive = false
      offLibrary()
      offDownload()
      offYtdlp()
    }
  }, [pushToast])

  const openAdd = useCallback((url?: string): void => {
    setAddInitialUrl(url)
    setAddOpen(true)
  }, [])

  const closeAdd = useCallback((): void => {
    setAddOpen(false)
    setAddInitialUrl(undefined)
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null
      const typing =
        Boolean(target) &&
        (target!.tagName === 'INPUT' ||
          target!.tagName === 'TEXTAREA' ||
          target!.tagName === 'SELECT' ||
          target!.isContentEditable)

      if (event.key === 'Escape' && addOpen) {
        closeAdd()
        return
      }
      if (event.ctrlKey && event.key.toLowerCase() === 'l') {
        event.preventDefault()
        openAdd()
        return
      }
      if (typing) return
      if (event.code === 'Space') {
        event.preventDefault()
        playerRef.current.toggle()
      } else if (event.ctrlKey && event.key === 'ArrowRight') {
        event.preventDefault()
        playerRef.current.next()
      } else if (event.ctrlKey && event.key === 'ArrowLeft') {
        event.preventDefault()
        playerRef.current.prev()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [addOpen, closeAdd, openAdd])

  const playPlaylist = useCallback(
    (playlistId: string, trackId?: string): void => {
      const current = libraryRef.current
      if (!current) return
      const playlist = current.playlists.find((item) => item.id === playlistId)
      if (!playlist) return
      const ids = playlist.trackIds.filter((id) => current.tracks[id])
      if (ids.length === 0) return

      let start = 0
      if (trackId) {
        if (playerRef.current.currentId === trackId) {
          playerRef.current.toggle()
          return
        }
        const found = ids.indexOf(trackId)
        start = found >= 0 ? found : 0
      } else {
        const firstReady = ids.findIndex((id) => current.tracks[id]?.status === 'ready')
        start = firstReady >= 0 ? firstReady : 0
      }
      playerRef.current.playQueue(ids, start)
    },
    []
  )

  const playSingleTrack = useCallback((trackId: string): void => {
    const current = libraryRef.current
    if (!current) return
    const ordered = Object.values(current.tracks)
      .sort((a, b) => a.addedAt - b.addedAt)
      .map((track) => track.id)
    const start = ordered.indexOf(trackId)
    playerRef.current.playQueue(ordered, start >= 0 ? start : 0)
  }, [])

  const handleAdded = useCallback(
    (playlist: Playlist, count: number): void => {
      setView({ name: 'playlist', id: playlist.id })
      pushToast(msg('app.added', { name: playlist.name, count }), 'success')
    },
    [pushToast]
  )

  const handleDeletePlaylist = useCallback(
    (playlist: Playlist): void => {
      setConfirm({
        title: msg('app.deletePlaylistTitle', { name: playlist.name }),
        message: msg('app.deletePlaylistDesc'),
        confirmLabel: msg('app.deletePlaylistConfirm'),
        danger: true,
        onConfirm: () => {
          void window.xen
            .deletePlaylist(playlist.id)
            .then(() => {
              setView({ name: 'home' })
              pushToast(msg('app.playlistDeleted'), 'success')
            })
            .catch((error) => pushToast(errorText(error), 'error'))
        }
      })
    },
    [pushToast]
  )

  const handleRename = useCallback(
    (playlist: Playlist, name: string): void => {
      const trimmed = name.trim()
      if (!trimmed || trimmed === playlist.name) return
      void window.xen
        .renamePlaylist(playlist.id, trimmed)
        .catch((error) => pushToast(errorText(error), 'error'))
    },
    [pushToast]
  )

  const handleDeleteTrack = useCallback(
    (title: string, trackId: string): void => {
      setConfirm({
        title: msg('app.deleteTrackTitle', { name: title }),
        message: msg('app.deleteTrackDesc'),
        confirmLabel: msg('app.deleteConfirm'),
        danger: true,
        onConfirm: () => {
          void window.xen
            .deleteTrack(trackId)
            .then(() => pushToast(msg('app.trackDeleted'), 'success'))
            .catch((error) => pushToast(errorText(error), 'error'))
        }
      })
    },
    [pushToast]
  )

  const handleDownload = useCallback(
    (ids: string[]): void => {
      const unique = Array.from(new Set(ids))
      if (unique.length === 0) return
      void window.xen
        .downloadTracks(unique)
        .then(() => {
          if (unique.length > 1) {
            pushToast(msg('app.queued', { count: unique.length }), 'info')
          }
        })
        .catch((error) => pushToast(errorText(error), 'error'))
    },
    [pushToast]
  )

  const updateSettings = useCallback(
    (patch: Partial<Settings>): void => {
      void window.xen
        .updateSettings(patch)
        .then((settings) => {
          setLibrary((previous) => (previous ? { ...previous, settings } : previous))
          pushToast(msg('app.settingsSaved'), 'success')
        })
        .catch((error) => pushToast(errorText(error), 'error'))
    },
    [pushToast]
  )

  const chooseDir = useCallback((): void => {
    void window.xen
      .chooseDownloadDir()
      .then((settings) => {
        if (!settings) return
        setLibrary((previous) => (previous ? { ...previous, settings } : previous))
        pushToast(msg('app.dirUpdated'), 'success')
      })
      .catch((error) => pushToast(errorText(error), 'error'))
  }, [pushToast])

  const reinstall = useCallback((): void => {
    pushToast(msg('app.reinstalling'), 'info')
    void window.xen
      .reinstallYtdlp()
      .then((status) => {
        setYtdlp(status)
        if (status.state === 'ready') pushToast(msg('app.ytdlpReady'), 'success')
        else pushToast(status.error ?? msg('app.ytdlpFailed'), 'error')
      })
      .catch((error) => pushToast(errorText(error), 'error'))
  }, [pushToast])

  if (!library) {
    return (
      <div
        style={{
          height: '100vh',
          display: 'grid',
          placeItems: 'center',
          color: 'var(--muted)',
          gap: 14
        }}
      >
        <div style={{ display: 'grid', placeItems: 'center', gap: 14 }}>
          <div className="brand-mark" style={{ width: 46, height: 46, fontSize: 22 }}>
            X
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <SpinnerIcon size={14} /> {t('app.loading')}
          </div>
        </div>
      </div>
    )
  }

  const playlist =
    view.name === 'playlist' ? library.playlists.find((item) => item.id === view.id) : undefined
  const allTracks = Object.values(library.tracks)
  const pendingIds = allTracks.filter((track) => track.status !== 'ready').map((track) => track.id)

  const placeholder =
    view.name === 'playlist'
      ? t('app.searchPlaylist')
      : view.name === 'downloads'
        ? t('app.searchDownloads')
        : t('app.searchLibrary')

  return (
    <div className="app">
      <Sidebar library={library} view={view} ytdlp={ytdlp} onNavigate={setView} onAdd={() => openAdd()} />

      <main className="main">
        <div className="main-inner">
          <div className="topbar">
            <div className="topbar-search">
              <SearchIcon size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={placeholder}
                spellCheck={false}
              />
            </div>
            <div className="topbar-spacer" />
            <span className="muted" style={{ fontSize: 11.5, display: 'flex', gap: 6 }}>
              <span className="kbd">Ctrl</span>
              <span className="kbd">L</span>
              {t('app.newPlaylist')}
            </span>
            <LangSwitch />
            <button className="btn btn-soft" onClick={() => openAdd()}>
              <PlusIcon size={15} /> {t('app.addLink')}
            </button>
          </div>

          {ytdlp.state === 'error' && (
            <div className="banner error">
              <AlertIcon size={16} />
              <span className="banner-text">{ytdlp.error ?? t('app.ytdlpMissing')}</span>
              <button className="btn btn-soft" onClick={reinstall}>
                <RefreshIcon size={14} /> {t('app.reinstall')}
              </button>
            </div>
          )}

          {view.name === 'home' && (
            <HomeView
              library={library}
              onAdd={(url) => openAdd(url)}
              onOpenPlaylist={(id) => setView({ name: 'playlist', id })}
              onPlayPlaylist={(id) => playPlaylist(id)}
            />
          )}

          {view.name === 'playlist' &&
            (playlist ? (
              <PlaylistView
                playlist={playlist}
                library={library}
                player={player}
                search={search}
                onPlay={(trackId) => playPlaylist(playlist.id, trackId)}
                onDownloadAll={() =>
                  handleDownload(
                    playlist.trackIds.filter((id) => library.tracks[id]?.status !== 'ready')
                  )
                }
                onRename={(name) => handleRename(playlist, name)}
                onDelete={() => handleDeletePlaylist(playlist)}
                onRemoveTrack={(trackId) =>
                  void window.xen.removeTrackFromPlaylist(playlist.id, trackId)
                }
                onDeleteTrack={(trackId) =>
                  handleDeleteTrack(library.tracks[trackId]?.title ?? msg('app.song'), trackId)
                }
                onDownloadTrack={(trackId) => handleDownload([trackId])}
                onCancelTrack={(trackId) => void window.xen.cancelDownload(trackId)}
                onRevealTrack={(trackId) => void window.xen.revealTrack(trackId)}
              />
            ) : (
              <div className="empty">
                <div className="empty-icon">
                  <MusicIcon size={24} />
                </div>
                <h3>{t('app.playlistMissing')}</h3>
                <p>{t('app.playlistMissingDesc')}</p>
                <button className="btn btn-soft" onClick={() => setView({ name: 'home' })}>
                  {t('app.backHome')}
                </button>
              </div>
            ))}

          {view.name === 'downloads' && (
            <DownloadsView
              library={library}
              player={player}
              search={search}
              onDownloadAll={() => handleDownload(pendingIds)}
              onPlayTrack={playSingleTrack}
              onDownloadTrack={(trackId) => handleDownload([trackId])}
              onCancelTrack={(trackId) => void window.xen.cancelDownload(trackId)}
              onRevealTrack={(trackId) => void window.xen.revealTrack(trackId)}
              onDeleteTrack={(trackId) =>
                handleDeleteTrack(library.tracks[trackId]?.title ?? msg('app.song'), trackId)
              }
            />
          )}

          {view.name === 'settings' && (
            <SettingsView
              library={library}
              ytdlp={ytdlp}
              ffmpegReady={ffmpegReady}
              onUpdateSettings={updateSettings}
              onChooseDir={chooseDir}
              onOpenDir={() => void window.xen.openMusicDir()}
              onReinstall={reinstall}
            />
          )}
        </div>
      </main>

      <PlayerBar player={player} tracks={library.tracks} />

      <AddLinkModal
        open={addOpen}
        initialUrl={addInitialUrl}
        autoDownloadDefault={library.settings.autoDownload}
        onClose={closeAdd}
        onAdded={handleAdded}
        onError={(message) => pushToast(message, 'error')}
      />

      <Toasts toasts={toasts} onDismiss={dismissToast} />

      <ConfirmDialog options={confirm} onClose={() => setConfirm(null)} />
    </div>
  )
}
