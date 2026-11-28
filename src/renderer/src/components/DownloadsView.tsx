import { useState } from 'react'
import type { JSX } from 'react'
import type { Library, Track } from '@shared/types'
import type { PlayerApi } from '../lib/usePlayer'
import { useI18n } from '../lib/i18n'
import { TrackRow } from './TrackRow'
import { DownloadIcon, SpinnerIcon } from './Icons'

type Filter = 'all' | 'busy' | 'ready' | 'error'

interface DownloadsViewProps {
  library: Library
  player: PlayerApi
  search: string
  onDownloadAll: () => void
  onPlayTrack: (trackId: string) => void
  onDownloadTrack: (trackId: string) => void
  onCancelTrack: (trackId: string) => void
  onRevealTrack: (trackId: string) => void
  onDeleteTrack: (trackId: string) => void
}

const BUSY = ['searching', 'downloading', 'processing']

export function DownloadsView({
  library,
  player,
  search,
  onDownloadAll,
  onPlayTrack,
  onDownloadTrack,
  onCancelTrack,
  onRevealTrack,
  onDeleteTrack
}: DownloadsViewProps): JSX.Element {
  const { t } = useI18n()
  const [filter, setFilter] = useState<Filter>('all')
  const all = Object.values(library.tracks).sort((a, b) => b.addedAt - a.addedAt)

  const busy = all.filter((track) => BUSY.includes(track.status))
  const ready = all.filter((track) => track.status === 'ready')
  const errors = all.filter((track) => track.status === 'error')
  const queued = all.filter((track) => track.status === 'queued')

  const filteredBase: Track[] =
    filter === 'busy'
      ? [...queued, ...busy]
      : filter === 'ready'
        ? ready
        : filter === 'error'
          ? errors
          : all

  const query = search.trim().toLowerCase()
  const filtered = query
    ? filteredBase.filter(
        (track) =>
          track.title.toLowerCase().includes(query) || track.artist.toLowerCase().includes(query)
      )
    : filteredBase

  const pending = all.filter((track) => track.status !== 'ready')

  return (
    <div>
      <header style={{ marginBottom: 18 }}>
        <div className="eyebrow">{t('downloads.eyebrow')}</div>
        <h1 style={{ margin: '4px 0 8px', fontSize: 30, letterSpacing: '-0.02em', fontFamily: 'var(--mono)' }}>{t('downloads.title')}</h1>
        <div className="playlist-meta">
          <span>{t('downloads.songCount', { count: all.length })}</span>
          <span className="dot" />
          <span>{t('downloads.ready', { count: ready.length })}</span>
          <span className="dot" />
          <span>{t('downloads.pending', { count: busy.length + queued.length })}</span>
          {errors.length > 0 && (
            <>
              <span className="dot" />
              <span style={{ color: 'var(--danger)' }}>
                {t('downloads.errors', { count: errors.length })}
              </span>
            </>
          )}
        </div>
        <div className="playlist-actions">
          <button className="btn btn-primary" onClick={onDownloadAll} disabled={pending.length === 0}>
            {busy.length > 0 ? <SpinnerIcon size={15} /> : <DownloadIcon size={15} />}
            {busy.length > 0
              ? t('downloads.downloading')
              : t('downloads.downloadPending', { count: pending.length })}
          </button>
        </div>
      </header>

      <div className="filter-chips">
        <button className={`chip ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
          {t('downloads.filterAll', { count: all.length })}
        </button>
        <button
          className={`chip ${filter === 'busy' ? 'active' : ''}`}
          onClick={() => setFilter('busy')}
        >
          {t('downloads.filterBusy', { count: busy.length + queued.length })}
        </button>
        <button
          className={`chip ${filter === 'ready' ? 'active' : ''}`}
          onClick={() => setFilter('ready')}
        >
          {t('downloads.filterReady', { count: ready.length })}
        </button>
        <button
          className={`chip ${filter === 'error' ? 'active' : ''}`}
          onClick={() => setFilter('error')}
        >
          {t('downloads.filterError', { count: errors.length })}
        </button>
      </div>

      <div className="track-head">
        <span style={{ textAlign: 'center' }}>#</span>
        <span>{t('playlist.colSong')}</span>
        <span>{t('playlist.colAlbum')}</span>
        <span>{t('playlist.colStatus')}</span>
        <span style={{ textAlign: 'right' }}>{t('playlist.colDuration')}</span>
      </div>

      <div className="tracklist">
        {filtered.map((track, index) => (
          <TrackRow
            key={track.id}
            track={track}
            index={index}
            isCurrent={player.currentId === track.id}
            isPlaying={player.isPlaying}
            onPlay={() => onPlayTrack(track.id)}
            onDownload={() => onDownloadTrack(track.id)}
            onCancel={() => onCancelTrack(track.id)}
            onReveal={() => onRevealTrack(track.id)}
            onDelete={() => onDeleteTrack(track.id)}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="empty">
          <div className="empty-icon">
            <DownloadIcon size={24} />
          </div>
          <h3>{t('downloads.empty')}</h3>
          <p>{t('downloads.emptyDesc')}</p>
        </div>
      )}
    </div>
  )
}
