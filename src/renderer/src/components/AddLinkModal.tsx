import { useEffect, useMemo, useRef, useState } from 'react'
import type { JSX } from 'react'
import type { Playlist, ResolvedLink } from '@shared/types'
import { Cover } from './Cover'
import {
  AlertIcon,
  CheckIcon,
  CloseIcon,
  LinkIcon,
  SpinnerIcon,
  SpotifyIcon,
  YoutubeIcon
} from './Icons'
import { formatTotalDuration } from '../lib/format'
import { useI18n } from '../lib/i18n'

interface AddLinkModalProps {
  open: boolean
  initialUrl?: string
  autoDownloadDefault: boolean
  onClose: () => void
  onAdded: (playlist: Playlist, count: number) => void
  onError: (message: string) => void
}

type Phase = 'idle' | 'loading' | 'preview'

function errorText(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error)
  return raw
    .replace(/^Error invoking remote method '[^']+':\s*/i, '')
    .replace(/^Error:\s*/i, '')
    .trim()
}

export function AddLinkModal({
  open,
  initialUrl,
  autoDownloadDefault,
  onClose,
  onAdded,
  onError
}: AddLinkModalProps): JSX.Element | null {
  const { t } = useI18n()
  const [url, setUrl] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [resolved, setResolved] = useState<ResolvedLink | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [name, setName] = useState('')
  const [download, setDownload] = useState(autoDownloadDefault)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const resolvingRef = useRef(false)

  useEffect(() => {
    if (!open) {
      resolvingRef.current = false
      return
    }
    setUrl(initialUrl ?? '')
    setResolved(null)
    setSelected(new Set())
    setName('')
    setError(null)
    setSaving(false)
    setDownload(autoDownloadDefault)

    if (initialUrl && !resolvingRef.current) {
      resolvingRef.current = true
      setPhase('loading')
      void resolve(initialUrl)
    } else if (!initialUrl) {
      setPhase('idle')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialUrl])

  const selectedTracks = useMemo(() => {
    if (!resolved) return []
    return resolved.tracks.filter((track) => selected.has(track.id))
  }, [resolved, selected])

  const totalDurationMs = selectedTracks.reduce((sum, track) => sum + (track.durationMs || 0), 0)

  async function resolve(target?: string): Promise<void> {
    const value = (target ?? url).trim()
    if (!value) {
      setError(t('add.needLink'))
      return
    }
    resolvingRef.current = true
    setPhase('loading')
    setError(null)
    try {
      const result = await window.xen.resolveLink(value)
      setResolved(result)
      setSelected(new Set(result.tracks.map((track) => track.id)))
      setName(result.kind === 'track' ? result.title : result.title)
      setPhase('preview')
    } catch (caught) {
      setError(errorText(caught))
      setPhase('idle')
    } finally {
      resolvingRef.current = false
    }
  }

  async function handleAdd(): Promise<void> {
    if (!resolved || selectedTracks.length === 0 || saving) return
    setSaving(true)
    try {
      const playlist = await window.xen.addPlaylist({
        name: name.trim() || resolved.title,
        sourceUrl: resolved.sourceUrl,
        coverUrl: resolved.coverUrl,
        description: resolved.artist,
        tracks: selectedTracks,
        download
      })
      onAdded(playlist, selectedTracks.length)
      onClose()
    } catch (caught) {
      const message = errorText(caught)
      setError(message)
      onError(message)
    } finally {
      setSaving(false)
    }
  }

  function toggleTrack(id: string): void {
    setSelected((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  if (!open) return null

  const allSelected = Boolean(resolved) && selected.size === resolved!.tracks.length

  return (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose()
      }}
    >
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-head">
          <div className="modal-title">
            {phase === 'preview' ? t('add.review') : t('add.title')}
          </div>
          <button className="btn-icon" onClick={onClose} disabled={saving} title={t('add.close')}>
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="modal-body">
          {phase !== 'preview' && (
            <>
              <div className="field">
                <label className="label" htmlFor="xen-link">
                  {t('add.linkLabel')}
                </label>
                <input
                  id="xen-link"
                  className="input"
                  autoFocus
                  placeholder="https://open.spotify.com/playlist/...  veya  https://youtu.be/..."
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') void resolve()
                  }}
                  disabled={phase === 'loading'}
                  spellCheck={false}
                />
                <div className="hint">
                  <LinkIcon size={13} />
                  <span>{t('add.linkHint')}</span>
                </div>
              </div>

              {error && (
                <div className="banner error" style={{ marginBottom: 0 }}>
                  <AlertIcon size={16} />
                  <span className="banner-text">{error}</span>
                </div>
              )}

              {phase === 'loading' && (
                <div className="banner info" style={{ marginBottom: 0, marginTop: 14 }}>
                  <SpinnerIcon size={16} />
                  <span className="banner-text">{t('add.reading')}</span>
                </div>
              )}
            </>
          )}

          {phase === 'preview' && resolved && (
            <>
              <div className="preview">
                <Cover size="md" alt={resolved.title} src={resolved.coverUrl} />
                <div className="preview-info">
                  <div className="preview-title">{resolved.title}</div>
                  <div className="preview-sub">
                    {resolved.kind === 'track'
                      ? t('add.single')
                      : t('add.trackSummary', {
                          count: resolved.tracks.length,
                          duration: formatTotalDuration(
                            resolved.tracks.reduce((sum, track) => sum + (track.durationMs || 0), 0)
                          )
                        })}
                  </div>
                  <div style={{ marginTop: 10 }}>
                    <span className={`badge ${resolved.provider === 'spotify' ? 'badge-spotify' : 'badge-youtube'}`}>
                      {resolved.provider === 'spotify' ? <SpotifyIcon size={12} /> : <YoutubeIcon size={12} />}
                      {resolved.provider === 'spotify' ? 'Spotify' : 'YouTube'}
                    </span>
                  </div>
                </div>
              </div>

              {resolved.provider === 'spotify' && (
                <div className="hint" style={{ marginBottom: 14, marginTop: -6 }}>
                  <AlertIcon size={13} />
                  <span>{t('add.spotifyNote')}</span>
                </div>
              )}

              {resolved.truncated && (
                <div className="banner" style={{ marginBottom: 14 }}>
                  <AlertIcon size={16} />
                  <span className="banner-text">{t('add.truncated')}</span>
                </div>
              )}

              <div className="field">
                <label className="label" htmlFor="xen-name">
                  {t('add.nameLabel')}
                </label>
                <input
                  id="xen-name"
                  className="input"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={t('add.namePlaceholder')}
                />
              </div>

              <div className="label" style={{ marginBottom: 7 }}>
                {t('add.songsSelected', {
                  selected: selected.size,
                  total: resolved.tracks.length
                })}
              </div>
              <div className="preview-list">
                {resolved.tracks.map((track, index) => {
                  const isSelected = selected.has(track.id)
                  return (
                    <div
                      key={`${track.id}-${index}`}
                      className="preview-item"
                      onClick={() => toggleTrack(track.id)}
                    >
                      <span className={`checkbox ${isSelected ? 'checked' : ''}`}>
                        <CheckIcon size={12} />
                      </span>
                      <span className="preview-item-title">{track.title}</span>
                      <span className="preview-item-artist">{track.artist}</span>
                    </div>
                  )
                })}
              </div>
              <div className="preview-summary">
                <span>
                  {t('add.selectedSummary', {
                    count: selected.size,
                    duration: formatTotalDuration(totalDurationMs)
                  })}
                </span>
                <button
                  className="btn btn-ghost"
                  style={{ height: 26, padding: '0 8px', fontSize: 12 }}
                  onClick={() => {
                    if (allSelected) setSelected(new Set())
                    else setSelected(new Set(resolved.tracks.map((track) => track.id)))
                  }}
                >
                  {allSelected ? t('add.clearSelection') : t('add.selectAll')}
                </button>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  marginTop: 18,
                  paddingTop: 16,
                  borderTop: '1px solid var(--border)'
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 550 }}>{t('add.downloadNow')}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted-2)' }}>
                    {t('add.downloadNowDesc')}
                  </div>
                </div>
                <button
                  className={`switch ${download ? 'on' : ''}`}
                  onClick={() => setDownload((value) => !value)}
                  aria-pressed={download}
                />
              </div>

              {error && (
                <div className="banner error" style={{ marginTop: 14, marginBottom: 0 }}>
                  <AlertIcon size={16} />
                  <span className="banner-text">{error}</span>
                </div>
              )}
            </>
          )}
        </div>

        <div className="modal-foot">
          {phase === 'preview' ? (
            <button className="btn btn-ghost" onClick={() => setPhase('idle')} disabled={saving}>
              {t('add.back')}
            </button>
          ) : (
            <span />
          )}
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-soft" onClick={onClose} disabled={saving}>
              {t('add.cancel')}
            </button>
            {phase === 'preview' ? (
              <button
                className="btn btn-primary"
                onClick={() => void handleAdd()}
                disabled={saving || selected.size === 0}
              >
                {saving ? <SpinnerIcon size={15} /> : <CheckIcon size={15} />}
                {saving
                  ? t('add.adding')
                  : selected.size > 0
                    ? t('add.addPlaylistCount', { count: selected.size })
                    : t('add.addPlaylist')}
              </button>
            ) : (
              <button
                className="btn btn-primary"
                onClick={() => void resolve()}
                disabled={phase === 'loading' || !url.trim()}
              >
                {phase === 'loading' ? <SpinnerIcon size={15} /> : <LinkIcon size={15} />}
                {phase === 'loading' ? t('add.readingShort') : t('add.readLink')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
