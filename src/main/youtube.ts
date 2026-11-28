import type { ResolvedLink, TrackMeta } from '../shared/types'
import { runYtdlpJson } from './ytdlp'

const YOUTUBE_HOST_RE = /^(https?:\/\/)?(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i

interface YtEntry {
  id?: string
  _type?: string
  title?: string
  track?: string
  artist?: string
  uploader?: string
  channel?: string
  duration?: number | null
  webpage_url?: string
  url?: string
  thumbnails?: Array<{ url?: string; preference?: number }>
  thumbnail?: string
  entries?: YtEntry[]
}

export function isYoutubeLink(input: string): boolean {
  const value = input.trim()
  if (!YOUTUBE_HOST_RE.test(value)) return false
  try {
    const url = new URL(value.startsWith('http') ? value : `https://${value}`)
    return /youtube\.com$|youtu\.be$/i.test(url.hostname.replace(/^(www|m|music)\./, ''))
  } catch {
    return false
  }
}

function normalizeYoutubeUrl(input: string): string {
  const value = input.trim()
  return value.startsWith('http') ? value : `https://${value}`
}

export function youtubeVideoId(input: string): string | null {
  try {
    const url = new URL(normalizeYoutubeUrl(input))
    if (/youtu\.be$/i.test(url.hostname)) {
      const id = url.pathname.replace(/^\//, '').split('/')[0]
      return id || null
    }
    const v = url.searchParams.get('v')
    if (v) return v
    const shorts = url.pathname.match(/\/shorts\/([a-zA-Z0-9_-]+)/)
    if (shorts) return shorts[1]
    const live = url.pathname.match(/\/live\/([a-zA-Z0-9_-]+)/)
    if (live) return live[1]
    return null
  } catch {
    return null
  }
}

function thumbnailFor(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
}

function bestThumbnail(entry: YtEntry): string | undefined {
  if (entry.thumbnail) return entry.thumbnail
  const list = entry.thumbnails?.filter((thumb) => thumb.url) ?? []
  if (list.length > 0) return list[list.length - 1]?.url
  if (entry.id) return thumbnailFor(entry.id)
  return undefined
}

function cleanTitle(title: string): string {
  return title
    .replace(/\s*[\(\[](official\s*(music\s*)?video|official\s*audio|lyric(s)?\s*video|audio|video|hd|hq|4k)[\)\]]/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function splitArtistTitle(raw: string): { artist: string; title: string } {
  const cleaned = cleanTitle(raw)
  const dash = cleaned.match(/^(.{2,60}?)\s[-–—]\s(.{2,120})$/)
  if (dash) return { artist: dash[1].trim(), title: dash[2].trim() }
  return { artist: '', title: cleaned }
}

export async function resolveYoutube(input: string): Promise<ResolvedLink> {
  const url = normalizeYoutubeUrl(input)
  const data = await runYtdlpJson<YtEntry>(['-J', '--flat-playlist', '--no-warnings', url], {
    timeoutMs: 120_000
  })

  const isPlaylist =
    data._type === 'playlist' ||
    (Array.isArray(data.entries) && data.entries.length > 0 && !data.id?.match(/^[a-zA-Z0-9_-]{11}$/))

  if (isPlaylist) {
    const entries = (data.entries ?? []).filter((entry) => entry && entry.id)
    if (entries.length === 0) throw new Error('Listede video bulunamadi.')

    const tracks: TrackMeta[] = entries.map((entry) => {
      const parsed = splitArtistTitle(entry.track || entry.title || 'Adsiz')
      return {
        id: `yt:${entry.id}`,
        title: parsed.title,
        artist: entry.artist || entry.uploader || entry.channel || parsed.artist || 'YouTube',
        durationMs: Math.max(0, Math.round((entry.duration ?? 0) * 1000)),
        provider: 'youtube',
        videoId: entry.id,
        coverUrl: bestThumbnail(entry),
        sourceUrl: `https://www.youtube.com/watch?v=${entry.id}`
      }
    })

    return {
      kind: 'playlist',
      provider: 'youtube',
      title: data.title || 'YouTube Listesi',
      coverUrl: tracks[0]?.coverUrl,
      sourceUrl: url,
      tracks
    }
  }

  const videoId = data.id ?? youtubeVideoId(url)
  if (!videoId) throw new Error('YouTube video kimligi okunamadi.')
  const parsed = splitArtistTitle(data.track || data.title || 'Adsiz')

  const track: TrackMeta = {
    id: `yt:${videoId}`,
    title: parsed.title,
    artist: data.artist || data.uploader || data.channel || parsed.artist || 'YouTube',
    durationMs: Math.max(0, Math.round((data.duration ?? 0) * 1000)),
    provider: 'youtube',
    videoId,
    coverUrl: bestThumbnail(data) || thumbnailFor(videoId),
    sourceUrl: url
  }

  return {
    kind: 'track',
    provider: 'youtube',
    title: track.title,
    artist: track.artist,
    coverUrl: track.coverUrl,
    sourceUrl: url,
    tracks: [track]
  }
}
