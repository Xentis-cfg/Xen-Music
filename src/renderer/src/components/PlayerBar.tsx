import type { JSX } from 'react'
import type { Track } from '@shared/types'
import type { PlayerApi } from '../lib/usePlayer'
import { formatClock } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { Cover } from './Cover'
import {
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  RepeatIcon,
  RepeatOneIcon,
  ShuffleIcon,
  VolumeIcon,
  VolumeMuteIcon
} from './Icons'

interface PlayerBarProps {
  player: PlayerApi
  tracks: Record<string, Track>
}

export function PlayerBar({ player, tracks }: PlayerBarProps): JSX.Element {
  const { t } = useI18n()
  const current = player.currentId ? tracks[player.currentId] : undefined
  const duration = player.duration > 0 ? player.duration : (current?.durationMs ?? 0) / 1000
  const progress = duration > 0 ? Math.min(100, (player.currentTime / duration) * 100) : 0
  const volumePercent = player.volume * 100

  return (
    <footer className="player">
      <div className="player-left">
        {current ? (
          <>
            <Cover
              size="md"
              className="player-cover"
              alt={current.title}
              src={
                current.coverPath
                  ? window.xen.mediaUrl('cover', current.id)
                  : undefined
              }
            />
            <div className="player-meta">
              <div className="player-title">{current.title}</div>
              <div className="player-artist">{current.artist}</div>
            </div>
          </>
        ) : (
          <div className="player-meta">
            <div className="player-title muted">{t('player.none')}</div>
            <div className="player-artist">{t('player.noneDesc')}</div>
          </div>
        )}
      </div>

      <div className="player-center">
        <div className="player-controls">
          <button
            className={`icon-btn ${player.shuffle ? 'on' : ''}`}
            onClick={player.toggleShuffle}
            title={t('player.shuffle')}
          >
            <ShuffleIcon size={17} />
          </button>
          <button className="icon-btn" onClick={player.prev} title={t('player.prev')}>
            <PrevIcon size={18} />
          </button>
          <button
            className="play-btn"
            onClick={player.toggle}
            disabled={!current}
            title={player.isPlaying ? t('player.pause') : t('player.play')}
          >
            {player.isPlaying ? <PauseIcon size={19} /> : <PlayIcon size={19} />}
          </button>
          <button className="icon-btn" onClick={player.next} title={t('player.next')}>
            <NextIcon size={18} />
          </button>
          <button
            className={`icon-btn ${player.repeat !== 'off' ? 'active' : ''}`}
            onClick={player.cycleRepeat}
            title={
              player.repeat === 'one'
                ? t('player.repeatOne')
                : player.repeat === 'all'
                  ? t('player.repeatAll')
                  : t('player.repeatOff')
            }
          >
            {player.repeat === 'one' ? <RepeatOneIcon size={17} /> : <RepeatIcon size={17} />}
          </button>
        </div>

        <div className="seek-row">
          <span className="time">{formatClock(player.currentTime)}</span>
          <input
            className="range filled"
            type="range"
            min={0}
            max={duration || 0.1}
            step={0.1}
            value={Math.min(player.currentTime, duration || 0)}
            style={{ ['--fill' as string]: `${progress}%` }}
            onChange={(event) => player.seek(Number(event.target.value))}
            disabled={!current}
          />
          <span className="time">{formatClock(duration)}</span>
        </div>
      </div>

      <div className="player-right">
        <button
          className="icon-btn"
          onClick={() => player.setVolume(player.volume > 0 ? 0 : 0.8)}
          title={player.volume > 0 ? t('player.mute') : t('player.unmute')}
        >
          {player.volume > 0 ? <VolumeIcon size={18} /> : <VolumeMuteIcon size={18} />}
        </button>
        <input
          className="range filled volume-slider"
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={player.volume}
          style={{ ['--fill' as string]: `${volumePercent}%` }}
          onChange={(event) => player.setVolume(Number(event.target.value))}
          title={t('player.volume')}
        />
      </div>
    </footer>
  )
}
