import type { JSX } from 'react'
import type { Library, Settings, YtdlpStatus } from '@shared/types'
import {
  AlertIcon,
  CheckIcon,
  DownloadIcon,
  FolderIcon,
  RefreshIcon,
  SpinnerIcon
} from './Icons'
import { formatBytes } from '../lib/format'
import { useI18n } from '../lib/i18n'

interface SettingsViewProps {
  library: Library
  ytdlp: YtdlpStatus
  ffmpegReady: boolean
  onUpdateSettings: (patch: Partial<Settings>) => void
  onChooseDir: () => void
  onOpenDir: () => void
  onReinstall: () => void
}

export function SettingsView({
  library,
  ytdlp,
  ffmpegReady,
  onUpdateSettings,
  onChooseDir,
  onOpenDir,
  onReinstall
}: SettingsViewProps): JSX.Element {
  const { t } = useI18n()
  const { settings } = library
  const tracks = Object.values(library.tracks)
  const ready = tracks.filter((track) => track.status === 'ready')
  const totalBytes = ready.reduce((sum, track) => sum + (track.sizeBytes ?? 0), 0)

  return (
    <div>
      <header style={{ marginBottom: 22 }}>
        <div className="eyebrow">{t('settings.eyebrow')}</div>
        <h1 style={{ margin: '4px 0 8px', fontSize: 30, letterSpacing: '-0.02em', fontFamily: 'var(--mono)' }}>{t('settings.title')}</h1>
        <div className="playlist-meta">
          <span>Xen Music 0.1.0</span>
          <span className="dot" />
          <span>{t('settings.summary', { count: ready.length, size: formatBytes(totalBytes) })}</span>
        </div>
      </header>

      <section className="settings-card">
        <h2>{t('settings.download')}</h2>

        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-name">{t('settings.musicFolder')}</div>
            <div className="setting-desc">{settings.downloadDir}</div>
          </div>
          <div className="setting-control">
            <button className="btn btn-soft" onClick={onOpenDir}>
              <FolderIcon size={15} /> {t('settings.open')}
            </button>
            <button className="btn btn-soft" onClick={onChooseDir}>
              {t('settings.change')}
            </button>
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-name">{t('settings.quality')}</div>
            <div className="setting-desc">{t('settings.qualityDesc')}</div>
          </div>
          <div className="setting-control">
            <select
              className="select"
              value={settings.quality}
              onChange={(event) =>
                onUpdateSettings({ quality: event.target.value as Settings['quality'] })
              }
            >
              <option value="320">MP3 · 320 kbps</option>
              <option value="256">MP3 · 256 kbps</option>
              <option value="192">MP3 · 192 kbps</option>
            </select>
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-name">{t('settings.autoDownload')}</div>
            <div className="setting-desc">{t('settings.autoDownloadDesc')}</div>
          </div>
          <div className="setting-control">
            <button
              className={`switch ${settings.autoDownload ? 'on' : ''}`}
              onClick={() => onUpdateSettings({ autoDownload: !settings.autoDownload })}
              aria-pressed={settings.autoDownload}
            />
          </div>
        </div>
      </section>

      <section className="settings-card">
        <h2>{t('settings.tools')}</h2>

        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-name">yt-dlp</div>
            <div className="setting-desc">
              {ytdlp.state === 'ready'
                ? t('settings.readyVersion', { version: ytdlp.version ?? '' })
                : ytdlp.state === 'downloading'
                  ? t('settings.downloadingProgress', { progress: ytdlp.progress ?? 0 })
                  : ytdlp.state === 'error'
                    ? ytdlp.error
                    : t('settings.checking')}
            </div>
            {ytdlp.state === 'error' && (
              <div className="hint" style={{ color: 'var(--danger)' }}>
                <AlertIcon size={13} />
                <span>{t('settings.ytdlpBroken')}</span>
              </div>
            )}
          </div>
          <div className="setting-control">
            <button className="btn btn-soft" onClick={onReinstall} disabled={ytdlp.state === 'downloading'}>
              {ytdlp.state === 'downloading' ? <SpinnerIcon size={15} /> : <RefreshIcon size={15} />}
              {t('app.reinstall')}
            </button>
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-name">ffmpeg</div>
            <div className="setting-desc">
              {ffmpegReady ? t('settings.ffmpegReady') : t('settings.ffmpegMissing')}
            </div>
          </div>
          <div className="setting-control">
            {ffmpegReady ? (
              <span className="status-pill success">
                <CheckIcon size={12} /> {t('settings.ready')}
              </span>
            ) : (
              <span className="status-pill error">{t('settings.missing')}</span>
            )}
          </div>
        </div>
      </section>

      <section className="settings-card">
        <h2>{t('settings.info')}</h2>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-name">{t('settings.howTitle')}</div>
            <div className="setting-desc">{t('settings.howDesc')}</div>
          </div>
        </div>
        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-name">{t('settings.library')}</div>
            <div className="setting-desc">
              {t('settings.libraryDesc', {
                playlists: library.playlists.length,
                tracks: tracks.length
              })}
            </div>
          </div>
          <div className="setting-control">
            <span className="status-pill">
              <DownloadIcon size={12} /> {formatBytes(totalBytes)}
            </span>
          </div>
        </div>
      </section>
    </div>
  )
}
