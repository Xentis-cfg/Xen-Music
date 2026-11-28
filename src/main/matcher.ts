import type { TrackMeta } from '../shared/types'
import { runYtdlpJson } from './ytdlp'

interface SearchEntry {
  id?: string
  title?: string
  duration?: number | null
  uploader?: string
  channel?: string
  view_count?: number
}

interface SearchResult {
  entries?: SearchEntry[]
}

const TR_FOLD: Record<string, string> = {
  ı: 'i',
  İ: 'i',
  ş: 's',
  Ş: 's',
  ğ: 'g',
  Ğ: 'g',
  ü: 'u',
  Ü: 'u',
  ö: 'o',
  Ö: 'o',
  ç: 'c',
  Ç: 'c',
  â: 'a',
  î: 'i',
  û: 'u'
}

const NOISE_WORDS = new Set([
  'official',
  'music',
  'video',
  'audio',
  'lyrics',
  'lyric',
  'hd',
  'hq',
  '4k',
  '8k',
  'mv',
  'visualizer',
  'visualiser',
  'explicit',
  'remaster',
  'remastered',
  'edit',
  'version',
  'the',
  'a',
  'and',
  've',
  'feat',
  'ft',
  'prod',
  'topic'
])

const BAD_WORDS = new Set([
  'cover',
  'karaoke',
  'instrumental',
  'nightcore',
  'slowed',
  'reverb',
  'sped',
  'speed',
  'remix',
  'mashup',
  'reaction',
  'tutorial',
  'lesson',
  '8d',
  'bass',
  'loop',
  '1',
  'hour',
  'saat'
])

function fold(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ıİşŞğĞüÜöÖçÇâîû]/g, (char) => TR_FOLD[char] ?? char)
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function tokenize(text: string): string[] {
  return fold(text)
    .split(' ')
    .filter((token) => token.length > 1 || /^[0-9]$/.test(token))
}

function meaningful(tokens: string[]): string[] {
  return tokens.filter((token) => !NOISE_WORDS.has(token))
}

function overlapScore(expected: string[], actual: string[]): number {
  if (expected.length === 0) return 0
  const actualSet = new Set(actual)
  let hits = 0
  for (const token of expected) {
    if (actualSet.has(token)) hits += 1
  }
  return hits / expected.length
}

interface Scored {
  entry: SearchEntry
  score: number
}

function scoreEntry(entry: SearchEntry, expectedTitle: string[], expectedArtist: string[], durationMs: number): number {
  const titleTokens = tokenize(entry.title || '')
  const uploaderTokens = tokenize(`${entry.uploader || ''} ${entry.channel || ''}`)
  const allTokens = [...titleTokens, ...uploaderTokens]

  const titleScore = overlapScore(expectedTitle, allTokens)
  const artistScore = overlapScore(expectedArtist, allTokens)
  const combined = overlapScore([...expectedTitle, ...expectedArtist], allTokens)

  let score = 0.55 * titleScore + 0.2 * artistScore + 0.15 * combined

  const badHits = titleTokens.filter((token) => BAD_WORDS.has(token)).length
  score -= badHits * 0.28

  if (expectedTitle.some((token) => BAD_WORDS.has(token))) score += badHits * 0.2

  const candidateDuration = (entry.duration ?? 0) * 1000
  if (durationMs > 0 && candidateDuration > 0) {
    const diff = Math.abs(candidateDuration - durationMs)
    if (diff <= 4000) score += 0.2
    else if (diff <= 15000) score += 0.12
    else if (diff <= 45000) score += 0.03
    else score -= Math.min(0.25, diff / 240_000)
  } else {
    score += 0.03
  }

  if (candidateDuration > 15 * 60 * 1000) score -= 0.25
  return score
}

export async function findBestMatch(track: TrackMeta): Promise<SearchEntry | null> {
  const query = [track.artist, track.title].filter(Boolean).join(' ')
  const result = await runYtdlpJson<SearchResult>(
    ['-J', '--flat-playlist', '--no-warnings', `ytsearch8:${query}`],
    { timeoutMs: 90_000 }
  )

  const entries = (result.entries ?? []).filter((entry) => entry && entry.id)
  if (entries.length === 0) return null

  const expectedTitle = meaningful(tokenize(track.title))
  const expectedArtist = meaningful(tokenize(track.artist))

  let best: Scored | null = null
  for (const entry of entries) {
    const score = scoreEntry(entry, expectedTitle, expectedArtist, track.durationMs)
    if (!best || score > best.score) best = { entry, score }
  }

  if (!best) return null
  return best.entry
}

export function youtubeThumb(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
}
