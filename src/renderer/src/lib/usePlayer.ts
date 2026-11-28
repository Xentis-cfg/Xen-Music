import { useCallback, useEffect, useRef, useState } from 'react'
import type { Track } from '@shared/types'

export type RepeatMode = 'off' | 'all' | 'one'

export interface PlayerApi {
  queue: string[]
  index: number
  currentId: string | null
  isPlaying: boolean
  currentTime: number
  duration: number
  volume: number
  shuffle: boolean
  repeat: RepeatMode
  playQueue: (ids: string[], startIndex?: number) => void
  toggle: () => void
  next: () => void
  prev: () => void
  seek: (seconds: number) => void
  setVolume: (value: number) => void
  toggleShuffle: () => void
  cycleRepeat: () => void
}

const volumeKey = 'xen.volume'
const shuffleKey = 'xen.shuffle'
const repeatKey = 'xen.repeat'

export function usePlayer(
  tracks: Record<string, Track>,
  requestDownload: (trackId: string) => void
): PlayerApi {
  const [audio] = useState(() => {
    const element = new Audio()
    element.preload = 'auto'
    return element
  })

  const [queue, setQueue] = useState<string[]>([])
  const [index, setIndex] = useState(-1)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolumeState] = useState(() => {
    const stored = Number(localStorage.getItem(volumeKey))
    return Number.isFinite(stored) && stored >= 0 && stored <= 1 ? stored : 0.8
  })
  const [shuffle, setShuffle] = useState(() => localStorage.getItem(shuffleKey) === '1')
  const [repeat, setRepeat] = useState<RepeatMode>(() => {
    const stored = localStorage.getItem(repeatKey)
    return stored === 'off' || stored === 'all' || stored === 'one' ? stored : 'all'
  })

  const tracksRef = useRef(tracks)
  tracksRef.current = tracks
  const queueRef = useRef(queue)
  queueRef.current = queue
  const indexRef = useRef(index)
  indexRef.current = index
  const shuffleRef = useRef(shuffle)
  shuffleRef.current = shuffle
  const repeatRef = useRef(repeat)
  repeatRef.current = repeat
  const desiredRef = useRef(false)
  const loadedIdRef = useRef<string | null>(null)
  const requestedRef = useRef<string | null>(null)
  const requestRef = useRef(requestDownload)
  requestRef.current = requestDownload

  const currentId = index >= 0 && index < queue.length ? queue[index] : null

  const stepIndex = useCallback((from: number, delta: 1 | -1): number => {
    const list = queueRef.current
    const length = list.length
    if (length === 0) return -1
    if (shuffleRef.current && delta > 0) {
      if (length === 1) return 0
      let candidate = from
      let guard = 0
      while (candidate === from && guard < 32) {
        candidate = Math.floor(Math.random() * length)
        guard += 1
      }
      return candidate
    }
    const next = from + delta
    if (next < 0) return repeatRef.current === 'off' ? 0 : length - 1
    if (next >= length) return repeatRef.current === 'off' ? -1 : 0
    return next
  }, [])

  const advance = useCallback(
    (delta: 1 | -1): void => {
      const list = queueRef.current
      if (list.length === 0) return
      let cursor = stepIndex(indexRef.current, delta)
      let guard = 0
      while (cursor >= 0 && guard <= list.length) {
        const track = tracksRef.current[list[cursor]]
        if (track?.status === 'ready') break
        if (track) requestRef.current(list[cursor])
        cursor = stepIndex(cursor, delta)
        guard += 1
      }
      if (cursor < 0 || guard > list.length) {
        desiredRef.current = false
        audio.pause()
        setIsPlaying(false)
        return
      }
      desiredRef.current = true
      setIndex(cursor)
    },
    [audio, stepIndex]
  )

  const next = useCallback(() => advance(1), [advance])
  const prev = useCallback(() => {
    if (audio.currentTime > 4) {
      audio.currentTime = 0
      setCurrentTime(0)
      return
    }
    advance(-1)
  }, [advance, audio])

  const toggle = useCallback(() => {
    if (indexRef.current < 0 && queueRef.current.length > 0) {
      desiredRef.current = true
      setIndex(0)
      return
    }
    if (!loadedIdRef.current) return
    if (audio.paused) {
      desiredRef.current = true
      void audio.play().catch(() => setIsPlaying(false))
    } else {
      desiredRef.current = false
      audio.pause()
    }
  }, [audio])

  const playQueue = useCallback((ids: string[], startIndex = 0): void => {
    const list = ids.filter(Boolean)
    if (list.length === 0) return
    const safeStart = Math.max(0, Math.min(list.length - 1, startIndex))
    queueRef.current = list
    setQueue(list)
    desiredRef.current = true
    setIndex(safeStart)
  }, [])

  const seek = useCallback(
    (seconds: number): void => {
      if (!Number.isFinite(seconds)) return
      audio.currentTime = Math.max(0, seconds)
      setCurrentTime(audio.currentTime)
    },
    [audio]
  )

  const setVolume = useCallback((value: number): void => {
    const clamped = Math.max(0, Math.min(1, value))
    setVolumeState(clamped)
    localStorage.setItem(volumeKey, String(clamped))
  }, [])

  const toggleShuffle = useCallback(() => {
    setShuffle((previous) => {
      localStorage.setItem(shuffleKey, previous ? '0' : '1')
      return !previous
    })
  }, [])

  const cycleRepeat = useCallback(() => {
    setRepeat((previous) => {
      const order: RepeatMode[] = ['off', 'all', 'one']
      const nextMode = order[(order.indexOf(previous) + 1) % order.length]
      localStorage.setItem(repeatKey, nextMode)
      return nextMode
    })
  }, [])

  // Sync the <audio> element with the selected queue item.
  useEffect(() => {
    if (index < 0) return
    const id = queue[index]
    if (!id) return
    const track = tracks[id]
    if (!track) return
    if (track.status !== 'ready') {
      if (requestedRef.current !== id && (track.status === 'queued' || track.status === 'error')) {
        requestedRef.current = id
        requestRef.current(id)
      }
      if (!audio.paused) audio.pause()
      return
    }
    requestedRef.current = null
    if (loadedIdRef.current !== id) {
      loadedIdRef.current = id
      audio.src = `xen-media://media/track/${encodeURIComponent(id)}`
      audio.currentTime = 0
      setCurrentTime(0)
      setDuration(track.durationMs > 0 ? track.durationMs / 1000 : 0)
    }
    if (desiredRef.current && audio.paused) {
      void audio.play().catch(() => {
        desiredRef.current = false
        setIsPlaying(false)
      })
    }
  }, [audio, index, queue, tracks])

  useEffect(() => {
    audio.volume = volume
  }, [audio, volume])

  useEffect(() => {
    const onPlay = (): void => setIsPlaying(true)
    const onPause = (): void => setIsPlaying(false)
    const onTime = (): void => setCurrentTime(audio.currentTime)
    const onDuration = (): void => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration)
    }
    const onEnded = (): void => {
      if (repeatRef.current === 'one') {
        audio.currentTime = 0
        void audio.play().catch(() => setIsPlaying(false))
        return
      }
      advance(1)
    }
    const onError = (): void => {
      if (!audio.src) return
      setIsPlaying(false)
      const id = loadedIdRef.current
      const track = id ? tracksRef.current[id] : undefined
      console.warn('[player] ses dosyasi okunamadi', track?.title, audio.error?.message)
    }

    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('loadedmetadata', onDuration)
    audio.addEventListener('durationchange', onDuration)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('error', onError)
    return () => {
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('loadedmetadata', onDuration)
      audio.removeEventListener('durationchange', onDuration)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('error', onError)
    }
  }, [advance, audio])

  // Keep the OS media overlay in sync.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    if (!currentId) return
    const track = tracks[currentId]
    if (!track) return
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.album ?? 'Xen Music',
        artwork: track.coverPath
          ? [
              {
                src: `xen-media://media/cover/${encodeURIComponent(currentId)}`,
                sizes: '320x320',
                type: 'image/jpeg'
              }
            ]
          : []
      })
    } catch {
      /* ignore */
    }
  }, [currentId, tracks])

  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused'
  }, [isPlaying])

  useEffect(() => {
    if (!('mediaSession' in navigator) || !navigator.mediaSession.setPositionState) return
    if (!Number.isFinite(duration) || duration <= 0) return
    try {
      navigator.mediaSession.setPositionState({
        duration,
        position: Math.max(0, Math.min(currentTime, duration)),
        playbackRate: 1
      })
    } catch {
      /* ignore */
    }
  }, [currentTime, duration])

  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const handlers: Array<[MediaSessionAction, MediaSessionActionHandler]> = [
      ['play', () => toggle()],
      ['pause', () => toggle()],
      ['nexttrack', () => next()],
      ['previoustrack', () => prev()],
      [
        'seekto',
        (details) => {
          if (typeof details.seekTime === 'number') seek(details.seekTime)
        }
      ]
    ]
    for (const [action, handler] of handlers) {
      try {
        navigator.mediaSession.setActionHandler(action, handler)
      } catch {
        /* ignore */
      }
    }
    return () => {
      for (const [action] of handlers) {
        try {
          navigator.mediaSession.setActionHandler(action, null)
        } catch {
          /* ignore */
        }
      }
    }
  }, [next, prev, seek, toggle])

  return {
    queue,
    index,
    currentId,
    isPlaying,
    currentTime,
    duration,
    volume,
    shuffle,
    repeat,
    playQueue,
    toggle,
    next,
    prev,
    seek,
    setVolume,
    toggleShuffle,
    cycleRepeat
  }
}
