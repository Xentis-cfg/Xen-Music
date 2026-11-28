import type { ResolvedLink, TrackMeta } from '../shared/types'

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

interface SpotifyTrackEntry {
  uri?: string
  title?: string
  name?: string
  subtitle?: string
  duration?: number
}

interface SpotifyEntity {
  type?: string
  uri?: string
  id?: string
  name?: string
  title?: string
  subtitle?: string
  duration?: number
  artists?: Array<{ name?: string }>
  trackList?: SpotifyTrackEntry[]
  coverArt?: { sources?: Array<{ url?: string }> }
  visualIdentity?: { image?: Array<{ url?: string }> }
}

const SPOTIFY_URL_RE =
  /(?:open\.spotify\.com|spotify\.com)\/(?:intl-[a-zA-Z-]+\/)?(track|album|playlist|artist|episode|show)\/([a-zA-Z0-9]+)/
const SPOTIFY_URI_RE = /^spotify:(track|album|playlist|artist|episode|show):([a-zA-Z0-9]+)$/

export function isSpotifyLink(input: string): boolean {
  const value = input.trim()
  return SPOTIFY_URL_RE.test(value) || SPOTIFY_URI_RE.test(value)
}

function parseSpotifyTarget(input: string): { type: string; id: string } | null {
  const value = input.trim()
  const uriMatch = value.match(SPOTIFY_URI_RE)
  if (uriMatch) return { type: uriMatch[1], id: uriMatch[2] }
  const urlMatch = value.match(SPOTIFY_URL_RE)
  if (urlMatch) return { type: urlMatch[1], id: urlMatch[2] }
  return null
}

function pickCover(entity: SpotifyEntity): string | undefined {
  return (
    entity.coverArt?.sources?.[0]?.url ??
    entity.visualIdentity?.image?.[0]?.url ??
    undefined
  )
}

function artistsFrom(entity: SpotifyEntity): string {
  if (Array.isArray(entity.artists) && entity.artists.length > 0) {
    const names = entity.artists.map((artist) => artist?.name).filter(Boolean)
    if (names.length > 0) return names.join(', ')
  }
  return entity.subtitle?.trim() || 'Bilinmeyen sanatci'
}

export function spotifyTrackId(uri?: string, fallbackId?: string): string {
  if (uri?.startsWith('spotify:track:')) return `sp:${uri.slice('spotify:track:'.length)}`
  if (fallbackId) return `sp:${fallbackId}`
  return `sp:${Math.random().toString(36).slice(2)}`
}

async function fetchEmbedHtml(type: string, id: string): Promise<string> {
  const url = `https://open.spotify.com/embed/${type}/${id}`
  const response = await fetch(url, {
    headers: {
      'user-agent': USER_AGENT,
      'accept-language': 'en-US,en;q=0.9',
      accept: 'text/html,application/xhtml+xml'
    }
  })
  if (response.status === 404) {
    throw new Error(
      'Spotify icerigi bulunamadi. Link herkese acik mi? Ozel (private) listeler desteklenmiyor.'
    )
  }
  if (!response.ok) {
    throw new Error(`Spotify sayfasi yuklenemedi (HTTP ${response.status}).`)
  }
  return response.text()
}

function extractNextData(html: string): unknown {
  const match = html.match(/<script[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)
  if (!match) return null
  try {
    return JSON.parse(match[1])
  } catch {
    return null
  }
}

export async function resolveSpotify(input: string): Promise<ResolvedLink> {
  const target = parseSpotifyTarget(input)
  if (!target) throw new Error('Gecerli bir Spotify linki degil.')

  const html = await fetchEmbedHtml(target.type, target.id)
  const data = extractNextData(html) as
    | {
        props?: {
          pageProps?: {
            state?: { data?: { entity?: SpotifyEntity } }
          }
        }
      }
    | null

  const entity = data?.props?.pageProps?.state?.data?.entity
  if (!entity) {
    throw new Error(
      'Spotify bilgileri okunamadi. Link herkese acik mi? Ozel listeler ve bazi bolgesel icerikler desteklenmiyor.'
    )
  }

  const cover = pickCover(entity)
  const entityType = entity.type || target.type
  const title = entity.title || entity.name || 'Adsiz'
  const artist = artistsFrom(entity)

  if (Array.isArray(entity.trackList) && entity.trackList.length > 0) {
    const seen = new Set<string>()
    const tracks: TrackMeta[] = []

    for (const item of entity.trackList) {
      const itemTitle = (item.title || item.name || '').trim()
      if (!itemTitle) continue
      const id = spotifyTrackId(item.uri)
      if (seen.has(id)) continue
      seen.add(id)
      const itemArtist = item.subtitle?.trim() || artist
      tracks.push({
        id,
        title: itemTitle,
        artist: itemArtist,
        album: entityType === 'album' ? title : undefined,
        durationMs: Math.max(0, Math.round(item.duration ?? 0)),
        provider: 'spotify',
        coverUrl: cover,
        sourceUrl:
          entityType === 'playlist' || entityType === 'album'
            ? undefined
            : `https://open.spotify.com/track/${item.uri?.split(':').pop()}`
      })
    }

    if (tracks.length === 0) throw new Error('Listede okunabilir sarki bulunamadi.')

    return {
      kind: entityType === 'album' ? 'album' : 'playlist',
      provider: 'spotify',
      title,
      artist,
      coverUrl: cover,
      sourceUrl: input.trim(),
      tracks,
      truncated: entity.trackList.length >= 100
    }
  }

  const id = spotifyTrackId(entity.uri, entity.id || target.id)
  const track: TrackMeta = {
    id,
    title,
    artist,
    durationMs: Math.max(0, Math.round(entity.duration ?? 0)),
    provider: 'spotify',
    coverUrl: cover,
    sourceUrl: input.trim()
  }

  return {
    kind: 'track',
    provider: 'spotify',
    title,
    artist,
    coverUrl: cover,
    sourceUrl: input.trim(),
    tracks: [track]
  }
}
