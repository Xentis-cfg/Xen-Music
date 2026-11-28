import type { JSX } from 'react'
import type { Library, YtdlpStatus } from '@shared/types'
import { Cover } from './Cover'
import {
  DownloadIcon,
  HomeIcon,
  PlusIcon,
  SettingsIcon,
  SpinnerIcon
} from './Icons'
import { formatBytes } from '../lib/format'
import { useI18n } from '../lib/i18n'

export type View =
  | { name: 'home' }
  | { name: 'playlist'; id: string }
  | { name: 'downloads' }
  | { name: 'settings' }

interface SidebarProps {
  library: Library
  view: View
  ytdlp: YtdlpStatus
  onNavigate: (view: View) => void
  onAdd: () => void
}

export function Sidebar({ library, view, ytdlp, onNavigate, onAdd }: SidebarProps): JSX.Element {
  const { t } = useI18n()
  const tracks = Object.values(library.tracks)
  const busy = tracks.filter((track) =>
    ['searching', 'downloading', 'processing'].includes(track.status)
  ).length
  const ready = tracks.filter((track) => track.status === 'ready')
  const totalBytes = ready.reduce((sum, track) => sum + (track.sizeBytes ?? 0), 0)
  const errors = tracks.filter((track) => track.status === 'error').length

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">X</div>
        <div>
          <div className="brand-text">XEN</div>
          <div className="brand-sub">music</div>
        </div>
      </div>

      <button className="btn btn-primary sidebar-add" onClick={onAdd}>
        <PlusIcon size={16} />
        {t('nav.addPlaylist')}
      </button>

      <nav className="nav">
        <button
          className={`nav-item ${view.name === 'home' ? 'active' : ''}`}
          onClick={() => onNavigate({ name: 'home' })}
        >
          <HomeIcon size={17} />
          {t('nav.home')}
        </button>
        <button
          className={`nav-item ${view.name === 'downloads' ? 'active' : ''}`}
          onClick={() => onNavigate({ name: 'downloads' })}
        >
          <DownloadIcon size={17} />
          {t('nav.downloads')}
          {busy > 0 ? (
            <span className="nav-badge">{busy}</span>
          ) : errors > 0 ? (
            <span className="nav-badge" style={{ color: '#fca5a5' }}>
              {errors}
            </span>
          ) : null}
        </button>
        <button
          className={`nav-item ${view.name === 'settings' ? 'active' : ''}`}
          onClick={() => onNavigate({ name: 'settings' })}
        >
          <SettingsIcon size={17} />
          {t('nav.settings')}
        </button>
      </nav>

      <div className="sidebar-section">
        <div className="sidebar-section-head">
          <span>{t('nav.playlists')}</span>
          <span>{library.playlists.length}</span>
        </div>
        <div className="playlist-nav">
          {library.playlists.length === 0 && (
            <div style={{ padding: '10px 12px', fontSize: 12, color: 'var(--muted-2)' }}>
              {t('nav.noPlaylists')}
            </div>
          )}
          {library.playlists.map((playlist) => {
            const isActive = view.name === 'playlist' && view.id === playlist.id
            const readyCount = playlist.trackIds.filter(
              (id) => library.tracks[id]?.status === 'ready'
            ).length
            return (
              <button
                key={playlist.id}
                className={`playlist-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => onNavigate({ name: 'playlist', id: playlist.id })}
              >
                <Cover
                  size="sm"
                  alt={playlist.name}
                  src={playlist.coverPath ? window.xen.mediaUrl('playlist', playlist.id) : undefined}
                />
                <span className="playlist-nav-info">
                  <span className="playlist-nav-name">{playlist.name}</span>
                  <span className="playlist-nav-sub">
                    {t('nav.playlistSub', {
                      count: playlist.trackIds.length,
                      ready: readyCount
                    })}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="sidebar-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {ytdlp.state === 'ready' ? (
            <>
              <span style={{ color: 'var(--success)' }}>●</span> yt-dlp {ytdlp.version}
            </>
          ) : ytdlp.state === 'downloading' ? (
            <>
              <SpinnerIcon size={12} />{' '}
              {t('nav.ytdlpDownloading', { progress: ytdlp.progress ?? 0 })}
            </>
          ) : ytdlp.state === 'error' ? (
            <span style={{ color: 'var(--danger)' }}>● {t('nav.ytdlpMissing')}</span>
          ) : (
            <>
              <SpinnerIcon size={12} /> {t('nav.ytdlpPreparing')}
            </>
          )}
        </div>
        <div className="storage-bar">
          <span style={{ width: `${Math.min(100, (ready.length / Math.max(1, tracks.length)) * 100)}%` }} />
        </div>
        <div>{t('nav.storage', { count: ready.length, size: formatBytes(totalBytes) })}</div>
      </div>
    </aside>
  )
}
