import type { JSX } from 'react'
import type { Track } from '@shared/types'
import { formatDuration } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { Cover } from './Cover'
import {
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  FolderIcon,
  PauseIcon,
  PlayIcon,
  SpinnerIcon,
  TrashIcon
} from './Icons'

interface TrackRowProps {
  track: Track
  index: number
  isCurrent: boolean
  isPlaying: boolean
  onPlay: () => void
  onDownload: () => void
  onCancel: () => void
  onReveal: () => void
  onDelete: () => void
  onRemoveFromPlaylist?: () => void
}

function StatusCell({ track }: { track: Track }): JSX.Element | null {
  const { t } = useI18n()

  if (track.status === 'ready') {
    return (
      <span className="status-pill success" title={track.filePath}>
        <CheckIcon size={12} />
        {t('track.ready')}
      </span>
    )
  }
  if (track.status === 'error') {
    return (
      <span className="status-pill error" title={track.error}>
        {t('track.error')}
      </span>
    )
  }
  if (track.status === 'queued') {
    return <span className="status-pill">{t('track.queued')}</span>
  }
  if (track.status === 'searching') {
    return (
      <span className="status-pill busy">
        <SpinnerIcon size={12} />
        {t('track.searching')}
      </span>
    )
  }
  if (track.status === 'processing') {
    return (
      <span className="status-pill busy">
        <SpinnerIcon size={12} />
        {t('track.processing')}
      </span>
    )
  }
  return (
    <span className="status-pill busy">
      <SpinnerIcon size={12} />
      {t('track.progress', { progress: Math.round(track.progress) })}
    </span>
  )
}

export function TrackRow({
  track,
  index,
  isCurrent,
  isPlaying,
  onPlay,
  onDownload,
  onCancel,
  onReveal,
  onDelete,
  onRemoveFromPlaylist
}: TrackRowProps): JSX.Element {
  const { t } = useI18n()
  const busy = ['searching', 'downloading', 'processing'].includes(track.status)
  const ready = track.status === 'ready'

  return (
    <div
      className={`track ${isCurrent ? 'is-current' : ''}`}
      onDoubleClick={onPlay}
      title={track.error ?? track.title}
    >
      <button
        className="track-index"
        onClick={onPlay}
        title={ready ? t('track.play') : t('track.downloadPlay')}
        style={{ background: 'none', border: 'none', padding: 0 }}
      >
        <span className="track-num">{index + 1}</span>
        <span className="track-play">
          {isCurrent && isPlaying ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
        </span>
      </button>

      <div className="track-main" onClick={onPlay} style={{ cursor: 'pointer' }}>
        <Cover
          size="md"
          alt={track.title}
          src={track.coverPath ? window.xen.mediaUrl('cover', track.id) : undefined}
        />
        <div className="track-info">
          <div className="track-name">{track.title}</div>
          <div className="track-artist">{track.artist}</div>
        </div>
      </div>

      <div className="track-album">{track.album ?? '—'}</div>

      <div className="track-status">
        <StatusCell track={track} />
      </div>

      <div className="track-end">
        <span className="track-time">{formatDuration(track.durationMs)}</span>
        <div className="track-actions">
          {track.status === 'error' && (
            <button className="btn-icon" onClick={onDownload} title={t('track.retry')}>
              <DownloadIcon size={15} />
            </button>
          )}
          {busy && (
            <button className="btn-icon danger" onClick={onCancel} title={t('track.cancel')}>
              <CloseIcon size={15} />
            </button>
          )}
          {!busy && !ready && track.status !== 'error' && (
            <button className="btn-icon" onClick={onDownload} title={t('track.download')}>
              <DownloadIcon size={15} />
            </button>
          )}
          {ready && (
            <button className="btn-icon" onClick={onReveal} title={t('track.reveal')}>
              <FolderIcon size={15} />
            </button>
          )}
          {onRemoveFromPlaylist && (
            <button className="btn-icon" onClick={onRemoveFromPlaylist} title={t('track.remove')}>
              <CloseIcon size={15} />
            </button>
          )}
          <button className="btn-icon danger" onClick={onDelete} title={t('track.delete')}>
            <TrashIcon size={15} />
          </button>
        </div>
      </div>

      {busy && track.status === 'downloading' && (
        <div className="track-progress">
          <span style={{ width: `${Math.max(2, track.progress)}%` }} />
        </div>
      )}
    </div>
  )
}
