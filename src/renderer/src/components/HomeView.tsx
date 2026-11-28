import { useState } from 'react'
import type { JSX } from 'react'
import type { Library } from '@shared/types'
import { Cover } from './Cover'
import { DownloadIcon, LinkIcon, MusicIcon, PlayIcon, SpotifyIcon, YoutubeIcon } from './Icons'
import { formatTotalDuration } from '../lib/format'
import { useI18n } from '../lib/i18n'

interface HomeViewProps {
  library: Library
  onAdd: (url: string) => void
  onOpenPlaylist: (id: string) => void
  onPlayPlaylist: (id: string) => void
}

export function HomeView({ library, onAdd, onOpenPlaylist, onPlayPlaylist }: HomeViewProps): JSX.Element {
  const { t } = useI18n()
  const [url, setUrl] = useState('')

  function submit(): void {
    if (!url.trim()) return
    onAdd(url.trim())
    setUrl('')
  }

  return (
    <div>
      <section className="hero">
        <div className="eyebrow">{t('home.eyebrow')}</div>
        <h1>{t('home.title')}</h1>
        <p>{t('home.desc')}</p>

        <div className="link-bar">
          <div className="link-input-wrap">
            <LinkIcon size={17} />
            <input
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') submit()
              }}
              placeholder="https://open.spotify.com/playlist/... veya https://youtube.com/playlist?list=..."
              spellCheck={false}
            />
          </div>
          <button className="btn btn-primary btn-lg" onClick={submit} disabled={!url.trim()}>
            {t('home.readLink')}
          </button>
        </div>

        <div className="hero-hints">
          <span>
            <SpotifyIcon size={13} /> {t('home.hintSpotify')}
          </span>
          <span>
            <YoutubeIcon size={13} /> {t('home.hintYoutube')}
          </span>
          <span>
            <DownloadIcon size={13} /> {t('home.hintAuto')}
          </span>
        </div>
      </section>

      {library.playlists.length > 0 ? (
        <section className="section">
          <div className="section-head">
            <div>
              <div className="section-title">{t('home.yourPlaylists')}</div>
              <div className="section-sub">
                {t('home.playlistCount', { count: library.playlists.length })}
              </div>
            </div>
          </div>
          <div className="card-grid">
            {library.playlists.map((playlist) => {
              const tracks = playlist.trackIds
                .map((id) => library.tracks[id])
                .filter((track): track is NonNullable<typeof track> => Boolean(track))
              const duration = tracks.reduce((sum, track) => sum + (track.durationMs || 0), 0)
              const readyCount = tracks.filter((track) => track.status === 'ready').length
              return (
                <button
                  key={playlist.id}
                  className="card"
                  onClick={() => onOpenPlaylist(playlist.id)}
                >
                  <div style={{ position: 'relative' }}>
                    <Cover
                      size="card"
                      alt={playlist.name}
                      src={
                        playlist.coverPath ? window.xen.mediaUrl('playlist', playlist.id) : undefined
                      }
                    />
                    <span
                      className="card-play"
                      onClick={(event) => {
                        event.stopPropagation()
                        onPlayPlaylist(playlist.id)
                      }}
                      role="button"
                      tabIndex={-1}
                      title={t('home.play')}
                    >
                      <PlayIcon size={17} />
                    </span>
                  </div>
                  <div className="card-title">{playlist.name}</div>
                  <div className="card-sub">
                    {t('home.cardSub', {
                      count: tracks.length,
                      duration: formatTotalDuration(duration)
                    })}
                    {readyCount < tracks.length
                      ? t('home.cardPending', { count: tracks.length - readyCount })
                      : ''}
                  </div>
                </button>
              )
            })}
          </div>
        </section>
      ) : (
        <section className="section">
          <div className="section-head">
            <div>
              <div className="section-title">{t('home.howTitle')}</div>
              <div className="section-sub">{t('home.howSub')}</div>
            </div>
          </div>
          <div className="feature-grid">
            <div className="feature">
              <div className="feature-icon">
                <LinkIcon size={18} />
              </div>
              <h3>{t('home.step1')}</h3>
              <p>{t('home.step1Desc')}</p>
            </div>
            <div className="feature">
              <div className="feature-icon">
                <DownloadIcon size={18} />
              </div>
              <h3>{t('home.step2')}</h3>
              <p>{t('home.step2Desc')}</p>
            </div>
            <div className="feature">
              <div className="feature-icon">
                <MusicIcon size={18} />
              </div>
              <h3>{t('home.step3')}</h3>
              <p>{t('home.step3Desc')}</p>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
