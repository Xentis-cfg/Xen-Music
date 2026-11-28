import { useEffect, useState } from 'react'
import type { JSX } from 'react'
import type { Library, Playlist } from '@shared/types'
import type { PlayerApi } from '../lib/usePlayer'
import { Cover } from './Cover'
import { TrackRow } from './TrackRow'
import {
  AlertIcon,
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  FolderIcon,
  MusicIcon,
  PlayIcon,
  SpinnerIcon,
  SpotifyIcon,
  TrashIcon,
  YoutubeIcon
} from './Icons'
import { formatTotalDuration } from '../lib/format'
import { useI18n } from '../lib/i18n'

interface PlaylistViewProps {
  playlist: Playlist
  library: Library
  player: PlayerApi
  search: string
  onPlay: (trackId?: string) => void
  onDownloadAll: () => void
  onRename: (name: string) => void
  onDelete: () => void
  onRemoveTrack: (trackId: string) => void
  onDeleteTrack: (trackId: string) => void
  onDownloadTrack: (trackId: string) => void
  onCancelTrack: (trackId: string) => void
  onRevealTrack: (trackId: string) => void
}

export function PlaylistView({
  playlist,
  library,
  player,
  search,
  onPlay,
  onDownloadAll,
  onRename,
  onDelete,
  onRemoveTrack,
  onDeleteTrack,
  onDownloadTrack,
  onCancelTrack,
  onRevealTrack
}: PlaylistViewProps): JSX.Element {
  const { t } = useI18n()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(playlist.name)

  useEffect(() => {
    setEditing(false)
    setDraft(playlist.name)
  }, [playlist.id, playlist.name])

  const tracks = playlist.trackIds
    .map((id) => library.tracks[id])
    .filter((track): track is NonNullable<typeof track> => Boolean(track))

  const readyCount = tracks.filter((track) => track.status === 'ready').length
  const totalDuration = tracks.reduce((sum, track) => sum + (track.durationMs || 0), 0)
  const query = search.trim().toLowerCase()
  const visible = query
    ? tracks.filter(
        (track) =>
          track.title.toLowerCase().includes(query) || track.artist.toLowerCase().includes(query)
      )
    : tracks

  const provider = tracks[0]?.provider

  return (
    <div>
      <header className="playlist-header">
        <Cover
          size="lg"
          alt={playlist.name}
          src={playlist.coverPath ? window.xen.mediaUrl('playlist', playlist.id) : undefined}
        />
        <div className="playlist-header-info">
          <div className="eyebrow" style={{ marginBottom: 4 }}>
            {provider === 'youtube' ? t('playlist.youtubeList') : t('playlist.spotifyList')}
          </div>

          {editing ? (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '6px 0 10px' }}>
              <input
                className="input"
                autoFocus
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    onRename(draft)
                    setEditing(false)
                  }
                  if (event.key === 'Escape') setEditing(false)
                }}
                style={{ fontSize: 22, height: 46, maxWidth: 460 }}
              />
              <button
                className="btn btn-primary"
                onClick={() => {
                  onRename(draft)
                  setEditing(false)
                }}
              >
                <CheckIcon size={15} /> {t('playlist.save')}
              </button>
              <button className="btn btn-ghost" onClick={() => setEditing(false)}>
                <CloseIcon size={15} />
              </button>
            </div>
          ) : (
            <h1
              className="playlist-title"
              onDoubleClick={() => setEditing(true)}
              title={t('playlist.renameHint')}
            >
              {playlist.name}
            </h1>
          )}

          <div className="playlist-meta">
            {provider === 'spotify' ? (
              <span className="badge badge-spotify">
                <SpotifyIcon size={11} /> Spotify
              </span>
            ) : provider === 'youtube' ? (
              <span className="badge badge-youtube">
                <YoutubeIcon size={11} /> YouTube
              </span>
            ) : null}
            <span>{t('playlist.songCount', { count: tracks.length })}</span>
            <span className="dot" />
            <span>{formatTotalDuration(totalDuration)}</span>
            <span className="dot" />
            <span style={{ color: readyCount === tracks.length ? 'var(--success)' : undefined }}>
              {t('playlist.downloaded', { ready: readyCount, total: tracks.length })}
            </span>
            {playlist.sourceUrl && (
              <>
                <span className="dot" />
                <button
                  className="btn btn-ghost"
                  style={{ height: 22, padding: '0 6px', fontSize: 12 }}
                  onClick={() => void window.xen.openExternal(playlist.sourceUrl!)}
                >
                  {t('playlist.openSource')}
                </button>
              </>
            )}
          </div>

          <div className="playlist-actions">
            <button className="btn btn-primary btn-lg" onClick={() => onPlay()} disabled={tracks.length === 0}>
              <PlayIcon size={17} /> {t('playlist.play')}
            </button>
            <button
              className="btn btn-soft"
              onClick={onDownloadAll}
              disabled={readyCount === tracks.length}
            >
              {readyCount === tracks.length ? (
                <>
                  <CheckIcon size={15} /> {t('playlist.allDownloaded')}
                </>
              ) : (
                <>
                  <DownloadIcon size={15} />{' '}
                  {t('playlist.downloadRest', { count: tracks.length - readyCount })}
                </>
              )}
            </button>
            <button
              className="btn-icon"
              onClick={() => setEditing(true)}
              title={t('playlist.rename')}
            >
              <MusicIcon size={17} />
            </button>
            <button className="btn-icon danger" onClick={onDelete} title={t('playlist.delete')}>
              <TrashIcon size={17} />
            </button>
          </div>
        </div>
      </header>

      {tracks.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">
            <MusicIcon size={26} />
          </div>
          <h3>{t('playlist.empty')}</h3>
          <p>{t('playlist.emptyDesc')}</p>
        </div>
      ) : (
        <>
          <div className="track-head">
            <span style={{ textAlign: 'center' }}>#</span>
            <span>{t('playlist.colSong')}</span>
            <span>{t('playlist.colAlbum')}</span>
            <span>{t('playlist.colStatus')}</span>
            <span style={{ textAlign: 'right' }}>{t('playlist.colDuration')}</span>
          </div>
          <div className="tracklist">
            {visible.map((track, index) => (
              <TrackRow
                key={track.id}
                track={track}
                index={index}
                isCurrent={player.currentId === track.id}
                isPlaying={player.isPlaying}
                onPlay={() => onPlay(track.id)}
                onDownload={() => onDownloadTrack(track.id)}
                onCancel={() => onCancelTrack(track.id)}
                onReveal={() => onRevealTrack(track.id)}
                onDelete={() => onDeleteTrack(track.id)}
                onRemoveFromPlaylist={() => onRemoveTrack(track.id)}
              />
            ))}
            {visible.length === 0 && (
              <div className="empty" style={{ padding: '36px 20px' }}>
                <div className="empty-icon" style={{ width: 44, height: 44 }}>
                  <AlertIcon size={20} />
                </div>
                <h3>{t('playlist.noMatch')}</h3>
                <p>{t('playlist.noMatchDesc')}</p>
              </div>
            )}
          </div>
        </>
      )}

      {player.queue.length > 0 && player.currentId && (
        <div className="hint" style={{ marginTop: 18 }}>
          {player.isPlaying ? <SpinnerIcon size={12} /> : <PlayIcon size={12} />}
          <span>{t('playlist.queueInfo', { count: player.queue.length })}</span>
        </div>
      )}

      {readyCount === 0 && tracks.length > 0 && (
        <div className="banner info" style={{ marginTop: 18 }}>
          <FolderIcon size={16} />
          <span className="banner-text">{t('playlist.notDownloaded')}</span>
        </div>
      )}
    </div>
  )
}
